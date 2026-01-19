import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { WarehouseReceipt, ReceiptStatus, ReceiptType } from './entities/warehouse-receipt.entity';
import { WarehouseReceiptItem } from './entities/warehouse-receipt-item.entity';
import { WarehouseIssue, IssueStatus, IssueType } from './entities/warehouse-issue.entity';
import { WarehouseIssueItem } from './entities/warehouse-issue-item.entity';
import { CreateWarehouseReceiptDto } from './dto/create-warehouse-receipt.dto';
import { CreateWarehouseIssueDto } from './dto/create-warehouse-issue.dto';
import { UpdateWarehouseReceiptDto } from './dto/update-warehouse-receipt.dto';
import { UpdateWarehouseIssueDto } from './dto/update-warehouse-issue.dto';
import { Serial, SerialStatus } from '../serials/entities/serial.entity';
import { Product } from '../products/entities/product.entity';
import { Invoice, InvoiceStatus, InvoiceType } from '../invoices/entities/invoice.entity';
import { Order } from '../orders/entities/order.entity';
import { OrderStatus } from '../common/enums/order-status.enum';
import { OrderStatusHistory } from '../orders/entities/order-status-history.entity';
import { PaymentMethod } from '../common/enums/payment-method.enum';
import { SerialsService } from '../serials/serials.service';
import { ProductsService } from '../products/products.service';
import { PdfService } from '../common/utils/pdf.service';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { FilterWarehouseReceiptDto } from './dto/filter-warehouse-receipt.dto';
import { FilterWarehouseIssueDto } from './dto/filter-warehouse-issue.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class WarehousesService {
  constructor(
    @InjectRepository(WarehouseReceipt)
    private readonly receiptRepository: Repository<WarehouseReceipt>,
    @InjectRepository(WarehouseReceiptItem)
    private readonly receiptItemRepository: Repository<WarehouseReceiptItem>,
    @InjectRepository(WarehouseIssue)
    private readonly issueRepository: Repository<WarehouseIssue>,
    @InjectRepository(WarehouseIssueItem)
    private readonly issueItemRepository: Repository<WarehouseIssueItem>,
    @InjectRepository(Serial)
    private readonly serialRepository: Repository<Serial>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderStatusHistory)
    private readonly orderStatusHistoryRepository: Repository<OrderStatusHistory>,
    private readonly serialsService: SerialsService,
    private readonly productsService: ProductsService,
    private readonly dataSource: DataSource,
    private readonly pdfService: PdfService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Tạo mã phiếu nhập tự động
   */
  private generateReceiptCode(): string {
    const timestamp = Date.now();
    return `PN-${timestamp}`;
  }

  /**
   * Tạo mã phiếu xuất tự động
   */
  private generateIssueCode(): string {
    const timestamp = Date.now();
    return `PX-${timestamp}`;
  }

  /**
   * Validate ràng buộc nghiệp vụ theo issue_type khi tạo/cập nhật
   */
  private async validateIssueTypeConstraints(
    issueType: IssueType,
    invoiceId: number | null | undefined,
    destination: string | null | undefined,
    serials: Serial[],
    queryRunner?: any,
  ): Promise<void> {
    const manager = queryRunner?.manager || this.dataSource.manager;

    switch (issueType) {
      case IssueType.SALE:
        // SALE: BẮT BUỘC phải có invoice_id, không được có destination, serial phải IN_STOCK
        if (!invoiceId) {
          throw new BadRequestException(
            'Phiếu xuất loại SALE bắt buộc phải có invoice_id',
          );
        }

        // Kiểm tra invoice tồn tại
        const invoice = await manager.findOne(Invoice, {
          where: { invoice_id: invoiceId },
        });
        if (!invoice) {
          throw new NotFoundException(`Invoice ID ${invoiceId} không tồn tại`);
        }

        // Kiểm tra invoice không được là CANCELLED
        if (invoice.status === InvoiceStatus.CANCELLED) {
          throw new BadRequestException(
            `Không thể tạo phiếu xuất SALE với invoice ở trạng thái ${invoice.status}. Invoice đã bị hủy`,
          );
        }

        if (destination) {
          throw new BadRequestException(
            'Phiếu xuất loại SALE không được có destination',
          );
        }

        // Validate serial status
        for (const serial of serials) {
          if (serial.status !== SerialStatus.IN_STOCK) {
            throw new BadRequestException(
              `Phiếu xuất loại SALE chỉ chấp nhận serial ở trạng thái IN_STOCK. Serial ${serial.serial_number} (ID: ${serial.serial_id}) đang ở trạng thái ${serial.status}`,
            );
          }
        }
        break;

      case IssueType.WARRANTY:
        // WARRANTY: KHÔNG được có invoice_id, serial phải SOLD
        if (invoiceId) {
          throw new BadRequestException(
            'Phiếu xuất loại WARRANTY không được có invoice_id',
          );
        }

        // Validate serial status
        for (const serial of serials) {
          if (serial.status !== SerialStatus.SOLD) {
            throw new BadRequestException(
              `Phiếu xuất loại WARRANTY chỉ chấp nhận serial ở trạng thái SOLD. Serial ${serial.serial_number} (ID: ${serial.serial_id}) đang ở trạng thái ${serial.status}`,
            );
          }
        }
        break;

      case IssueType.RETURN:
        // RETURN: KHÔNG được có invoice_id, serial phải RETURNED
        if (invoiceId) {
          throw new BadRequestException(
            'Phiếu xuất loại RETURN không được có invoice_id',
          );
        }

        // Validate serial status
        for (const serial of serials) {
          if (serial.status !== SerialStatus.RETURNED) {
            throw new BadRequestException(
              `Phiếu xuất loại RETURN chỉ chấp nhận serial ở trạng thái RETURNED. Serial ${serial.serial_number} (ID: ${serial.serial_id}) đang ở trạng thái ${serial.status}`,
            );
          }
        }
        break;

      case IssueType.TRANSFER:
        // TRANSFER: KHÔNG được có invoice_id, BẮT BUỘC phải có destination, serial phải IN_STOCK
        if (invoiceId) {
          throw new BadRequestException(
            'Phiếu xuất loại TRANSFER không được có invoice_id',
          );
        }

        if (!destination || destination.trim() === '') {
          throw new BadRequestException(
            'Phiếu xuất loại TRANSFER bắt buộc phải có destination',
          );
        }

        // Validate serial status
        for (const serial of serials) {
          if (serial.status !== SerialStatus.IN_STOCK) {
            throw new BadRequestException(
              `Phiếu xuất loại TRANSFER chỉ chấp nhận serial ở trạng thái IN_STOCK. Serial ${serial.serial_number} (ID: ${serial.serial_id}) đang ở trạng thái ${serial.status}`,
            );
          }
        }
        break;

      case IssueType.OTHER:
        // OTHER: KHÔNG được có invoice_id, không bắt buộc destination, serial phải IN_STOCK
        if (invoiceId) {
          throw new BadRequestException(
            'Phiếu xuất loại OTHER không được có invoice_id',
          );
        }

        // Validate serial status
        for (const serial of serials) {
          if (serial.status !== SerialStatus.IN_STOCK) {
            throw new BadRequestException(
              `Phiếu xuất loại OTHER chỉ chấp nhận serial ở trạng thái IN_STOCK. Serial ${serial.serial_number} (ID: ${serial.serial_id}) đang ở trạng thái ${serial.status}`,
            );
          }
        }
        break;
    }
  }

  /**
   * Tạo phiếu nhập kho
   */
  async createReceipt(
    createDto: CreateWarehouseReceiptDto,
    userId: number,
  ): Promise<WarehouseReceipt> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Xác định receipt_type (mặc định PURCHASE)
      const receiptType = createDto.receipt_type || ReceiptType.PURCHASE;

      // Tạo phiếu nhập
      const receipt = this.receiptRepository.create({
        receipt_code: this.generateReceiptCode(),
        receipt_date: new Date(createDto.receipt_date),
        status: ReceiptStatus.DRAFT,
        receipt_type: receiptType,
        supplier_name: createDto.supplier_name,
        notes: createDto.notes,
        created_by: userId,
      });

      const savedReceipt = await queryRunner.manager.save(receipt);

      // Kiểm tra và tạo receipt items
      if (!createDto.items || createDto.items.length === 0) {
        throw new BadRequestException('Phiếu nhập kho phải có ít nhất 1 item');
      }

      // Flatten danh sách serials từ tất cả items
      const allSerials: Array<{
        product_id: number;
        serial_number: string;
        unit_price?: number;
      }> = [];

      for (const itemDto of createDto.items) {
        // Kiểm tra product tồn tại
        const product = await queryRunner.manager.findOne(Product, {
          where: { product_id: itemDto.product_id },
        });

        if (!product) {
          throw new NotFoundException(
            `Sản phẩm ID ${itemDto.product_id} không tồn tại`,
          );
        }

        // Kiểm tra item có serial_numbers không
        if (!itemDto.serial_numbers || itemDto.serial_numbers.length === 0) {
          throw new BadRequestException(
            `Sản phẩm ID ${itemDto.product_id} phải có ít nhất 1 serial number`,
          );
        }

        // Thêm serials vào danh sách tổng (tất cả serials trong item có cùng unit_price)
        for (const serialNumber of itemDto.serial_numbers) {
          allSerials.push({
            product_id: itemDto.product_id,
            serial_number: serialNumber,
            unit_price: itemDto.unit_price,
          });
        }
      }

      // Lấy danh sách serial numbers để kiểm tra
      const serialNumbers = allSerials.map((s) => s.serial_number);

      // 1. Kiểm tra serial trùng trong danh sách items
      const duplicateSerials = serialNumbers.filter(
        (serial, index) => serialNumbers.indexOf(serial) !== index,
      );
      if (duplicateSerials.length > 0) {
        throw new BadRequestException(
          `Các serial sau bị trùng trong phiếu nhập: ${[...new Set(duplicateSerials)].join(', ')}`,
        );
      }

      // Xử lý theo receipt_type
      if (receiptType === ReceiptType.CUSTOMER_RETURN) {
        // CUSTOMER_RETURN: Kiểm tra serial tồn tại, status = RETURNED, và thuộc phiếu xuất kho ứng với đơn hàng bị hủy
        
        // Bước 1: Kiểm tra serial có tồn tại trong hệ thống không
        const existingSerials = await queryRunner.manager.find(Serial, {
          where: { serial_number: In(serialNumbers) },
          relations: ['receipt_item'],
        });

        if (existingSerials.length !== serialNumbers.length) {
          const foundNumbers = existingSerials.map((s) => s.serial_number);
          const missingNumbers = serialNumbers.filter((n) => !foundNumbers.includes(n));
          throw new NotFoundException(
            `Các serial sau không tồn tại trong hệ thống: ${missingNumbers.join(', ')}`,
          );
        }

        // Bước 2: Kiểm tra serial có status = RETURNED
        for (const serial of existingSerials) {
          if (serial.status !== SerialStatus.RETURNED) {
            throw new BadRequestException(
              `Phiếu nhập loại CUSTOMER_RETURN chỉ chấp nhận serial ở trạng thái RETURNED. Serial ${serial.serial_number} (ID: ${serial.serial_id}) đang ở trạng thái ${serial.status}`,
            );
          }
        }

        // Bước 3: Tìm phiếu xuất kho (WarehouseIssue) có chứa serial này
        // Tìm WarehouseIssueItem có serial_id này (mỗi item liên kết với 1 WarehouseIssue)
        const issueItems = await queryRunner.manager.find(WarehouseIssueItem, {
          where: { serial_id: In(existingSerials.map((s) => s.serial_id)) },
          relations: ['issue'],
        });

        if (issueItems.length === 0) {
          throw new BadRequestException(
            `Các serial không thuộc phiếu xuất kho nào. Chỉ có thể nhập lại các serial có status RETURNED thuộc phiếu xuất kho ứng với đơn hàng bị hủy.`,
          );
        }

        // Bước 4: Lọc các phiếu xuất kho có issue_type = SALE và có invoice_id
        // (Serial được xuất bán với issue_type = SALE, sau đó đơn hàng bị hủy → serial status = RETURNED)
        const saleIssueInvoiceIds = issueItems
          .filter((item) => item.issue?.issue_type === IssueType.SALE && item.issue?.invoice_id)
          .map((item) => item.issue!.invoice_id!)
          .filter((id, index, arr) => arr.indexOf(id) === index); // Remove duplicates

        if (saleIssueInvoiceIds.length === 0) {
          throw new BadRequestException(
            `Các serial không thuộc phiếu xuất kho loại SALE. Chỉ có thể nhập lại các serial có status RETURNED thuộc phiếu xuất kho ứng với đơn hàng bị hủy.`,
          );
        }

        // Bước 5: Tìm các invoice và order liên quan để kiểm tra đơn hàng có bị hủy không
        const invoices = await queryRunner.manager.find(Invoice, {
          where: { invoice_id: In(saleIssueInvoiceIds) },
          relations: ['order'],
        });

        // Tạo map invoice_id -> order status để tra cứu nhanh
        const invoiceOrderMap = new Map<number, OrderStatus | null>();
        invoices.forEach((invoice) => {
          invoiceOrderMap.set(invoice.invoice_id, invoice.order?.status || null);
        });

        // Nhóm issue items theo serial_id để kiểm tra từng serial
        const serialIssueMap = new Map<number, WarehouseIssueItem[]>();
        issueItems.forEach((item) => {
          const items = serialIssueMap.get(item.serial_id) || [];
          items.push(item);
          serialIssueMap.set(item.serial_id, items);
        });

        // Bước 6: Kiểm tra từng serial có thuộc phiếu xuất kho ứng với đơn hàng bị hủy không
        for (const serial of existingSerials) {
          const items = serialIssueMap.get(serial.serial_id) || [];
          // Tìm phiếu xuất kho có issue_type = SALE và invoice có order CANCELLED
          const belongsToCancelledOrder = items.some((item) => {
            const issue = item.issue;
            // Phiếu xuất kho phải là loại SALE và có invoice_id
            if (!issue || issue.issue_type !== IssueType.SALE || !issue.invoice_id) {
              return false;
            }
            // Kiểm tra order của invoice có status = CANCELLED
            const orderStatus = invoiceOrderMap.get(issue.invoice_id);
            return orderStatus === OrderStatus.CANCELLED;
          });

          if (!belongsToCancelledOrder) {
            throw new BadRequestException(
              `Serial ${serial.serial_number} (ID: ${serial.serial_id}) không thuộc phiếu xuất kho ứng với đơn hàng bị hủy. Chỉ có thể nhập lại các serial có status RETURNED thuộc phiếu xuất kho ứng với đơn hàng bị hủy.`,
            );
          }
        }

        // Kiểm tra serial đã tồn tại trong các receipt items khác (chưa completed) - loại trừ receipt hiện tại
        // Với CUSTOMER_RETURN, chỉ reject nếu serial đang được dùng trong receipt khác chưa completed
        // Cho phép nếu serial đã được dùng trong receipt đã completed (vì đây là nhập lại serial đã có)
        const existingReceiptItems = await queryRunner.manager.find(
          WarehouseReceiptItem,
          {
            where: { serial_number: In(serialNumbers) },
            relations: ['receipt'],
          },
        );

        const itemsFromOtherReceipts = existingReceiptItems.filter(
          (item) => item.receipt_id !== savedReceipt.receipt_id && item.receipt.status !== ReceiptStatus.COMPLETED,
        );

        if (itemsFromOtherReceipts.length > 0) {
          const existingNumbers = itemsFromOtherReceipts.map(
            (item) => item.serial_number,
          );
          throw new BadRequestException(
            `Các serial sau đã được sử dụng trong phiếu nhập khác (chưa hoàn tất): ${existingNumbers.join(', ')}`,
          );
        }
      } else {
        // PURCHASE: Serial không được tồn tại (tạo mới)
        // 2. Kiểm tra serial đã tồn tại trong hệ thống (Serial entity)
        const existingSerials = await queryRunner.manager.find(Serial, {
          where: { serial_number: In(serialNumbers) },
        });

        if (existingSerials.length > 0) {
          const existingNumbers = existingSerials.map((s) => s.serial_number);
          throw new BadRequestException(
            `Các serial sau đã tồn tại trong hệ thống: ${existingNumbers.join(', ')}`,
          );
        }

        // 3. Kiểm tra serial đã tồn tại trong các receipt items khác (chưa completed)
        const existingReceiptItems = await queryRunner.manager.find(
          WarehouseReceiptItem,
          {
            where: { serial_number: In(serialNumbers) },
            relations: ['receipt'],
          },
        );

        // Lọc các receipt items thuộc receipt khác (không phải receipt hiện tại)
        const itemsFromOtherReceipts = existingReceiptItems.filter(
          (item) => item.receipt_id !== savedReceipt.receipt_id,
        );

        if (itemsFromOtherReceipts.length > 0) {
          const existingNumbers = itemsFromOtherReceipts.map(
            (item) => item.serial_number,
          );
          throw new BadRequestException(
            `Các serial sau đã được sử dụng trong phiếu nhập khác: ${existingNumbers.join(', ')}`,
          );
        }
      }

      // Tạo receipt items (chưa tạo Serial entity - chỉ khi COMPLETED mới tạo)
      // KHÔNG lưu manufacture_date theo nguyên tắc nghiệp vụ mới
      const receiptItems: WarehouseReceiptItem[] = [];
      for (const serialData of allSerials) {
        const receiptItem = this.receiptItemRepository.create({
          receipt_id: savedReceipt.receipt_id,
          product_id: serialData.product_id,
          serial_number: serialData.serial_number,
          unit_price: serialData.unit_price,
          // manufacture_date không được lưu nữa
        });

        receiptItems.push(receiptItem);
      }

      // Lưu receipt items
      const savedReceiptItems = await queryRunner.manager.save(
        WarehouseReceiptItem,
        receiptItems,
      );

      await queryRunner.commitTransaction();

      // Load lại với relations để đảm bảo dữ liệu nhất quán
      const finalReceipt = await this.receiptRepository.findOne({
        where: { receipt_id: savedReceipt.receipt_id },
        relations: ['items', 'items.product', 'creator'],
      });

      if (!finalReceipt) {
        throw new NotFoundException('Phiếu nhập kho không tồn tại');
      }

      return finalReceipt;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Xác nhận phiếu nhập kho và tạo Serial entities
   * Khi xác nhận, hệ thống sẽ tạo các Serial từ receipt items đã có
   */
  async confirmReceipt(receiptId: number): Promise<WarehouseReceipt> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const receipt = await queryRunner.manager.findOne(WarehouseReceipt, {
        where: { receipt_id: receiptId },
        relations: ['items'],
      });

      if (!receipt) {
        throw new NotFoundException('Phiếu nhập kho không tồn tại');
      }

      if (receipt.status !== ReceiptStatus.DRAFT) {
        throw new BadRequestException(
          `Chỉ có thể xác nhận phiếu nhập ở trạng thái DRAFT. Trạng thái hiện tại: ${receipt.status}`,
        );
      }

      if (!receipt.items || receipt.items.length === 0) {
        throw new BadRequestException(
          'Phiếu nhập kho phải có ít nhất 1 item để xác nhận',
        );
      }

      // Kiểm tra lại serial không trùng (phòng trường hợp có thay đổi sau khi tạo)
      const serialNumbers = receipt.items.map((item) => item.serial_number);

      // Xử lý theo receipt_type
      if (receipt.receipt_type === ReceiptType.CUSTOMER_RETURN) {
        // CUSTOMER_RETURN: Cập nhật status của Serial từ RETURNED → IN_STOCK
        const existingSerials = await queryRunner.manager.find(Serial, {
          where: { serial_number: In(serialNumbers) },
        });

        if (existingSerials.length !== serialNumbers.length) {
          const foundNumbers = existingSerials.map((s) => s.serial_number);
          const missingNumbers = serialNumbers.filter((n) => !foundNumbers.includes(n));
          throw new NotFoundException(
            `Các serial sau không tồn tại trong hệ thống: ${missingNumbers.join(', ')}`,
          );
        }

        // Kiểm tra serial có status = RETURNED
        for (const serial of existingSerials) {
          if (serial.status !== SerialStatus.RETURNED) {
            throw new BadRequestException(
              `Phiếu nhập loại CUSTOMER_RETURN chỉ chấp nhận serial ở trạng thái RETURNED. Serial ${serial.serial_number} (ID: ${serial.serial_id}) đang ở trạng thái ${serial.status}`,
            );
          }
        }

        // Kiểm tra serial đã tồn tại trong các receipt items khác (chưa completed)
        const existingReceiptItems = await queryRunner.manager.find(
          WarehouseReceiptItem,
          {
            where: { serial_number: In(serialNumbers) },
            relations: ['receipt'],
          },
        );

        // Lọc các receipt items thuộc receipt khác (không phải receipt hiện tại) và receipt đó chưa completed
        const itemsFromOtherReceipts = existingReceiptItems.filter(
          (item) => item.receipt_id !== receipt.receipt_id && item.receipt.status !== ReceiptStatus.COMPLETED,
        );

        if (itemsFromOtherReceipts.length > 0) {
          const existingNumbers = itemsFromOtherReceipts.map(
            (item) => item.serial_number,
          );
          throw new BadRequestException(
            `Các serial sau đã được sử dụng trong phiếu nhập khác: ${existingNumbers.join(', ')}`,
          );
        }

        // Cập nhật status từ RETURNED → IN_STOCK
        for (const serial of existingSerials) {
          serial.status = SerialStatus.IN_STOCK;
          await queryRunner.manager.save(serial);
        }
      } else {
        // PURCHASE: Tạo Serial mới
        // 1. Kiểm tra serial đã tồn tại trong hệ thống (Serial entity)
        const existingSerials = await queryRunner.manager.find(Serial, {
          where: { serial_number: In(serialNumbers) },
        });

        if (existingSerials.length > 0) {
          const existingNumbers = existingSerials.map((s) => s.serial_number);
          throw new BadRequestException(
            `Các serial sau đã tồn tại trong hệ thống: ${existingNumbers.join(', ')}`,
          );
        }

        // 2. Kiểm tra serial đã tồn tại trong các receipt items khác (chưa completed)
        const existingReceiptItems = await queryRunner.manager.find(
          WarehouseReceiptItem,
          {
            where: { serial_number: In(serialNumbers) },
            relations: ['receipt'],
          },
        );

        // Lọc các receipt items thuộc receipt khác (không phải receipt hiện tại)
        const itemsFromOtherReceipts = existingReceiptItems.filter(
          (item) => item.receipt_id !== receipt.receipt_id,
        );

        if (itemsFromOtherReceipts.length > 0) {
          const existingNumbers = itemsFromOtherReceipts.map(
            (item) => item.serial_number,
          );
          throw new BadRequestException(
            `Các serial sau đã được sử dụng trong phiếu nhập khác: ${existingNumbers.join(', ')}`,
          );
        }

        // Tạo Serial entities từ receipt items
        const serialsToCreate: Serial[] = [];

        for (const receiptItem of receipt.items) {
          // Khi nhập kho, chỉ lưu serial_number
          // warranty_status mặc định là NOT_ACTIVATED
          // warranty_end, last_warranty_check_at sẽ được cập nhật từ Warranty Demo API khi kích hoạt bảo hành
          const serial = this.serialRepository.create({
            serial_number: receiptItem.serial_number,
            product_id: receiptItem.product_id,
            receipt_item_id: receiptItem.receipt_item_id,
            status: SerialStatus.IN_STOCK,
            warranty_status: 'NOT_ACTIVATED',
            // warranty_end: undefined (sẽ được cập nhật từ Warranty Demo API)
            // last_warranty_check_at: undefined (sẽ được cập nhật khi kiểm tra bảo hành)
          });

          serialsToCreate.push(serial);
        }

        // Lưu serials
        await queryRunner.manager.save(Serial, serialsToCreate);
      }

      // Cập nhật trạng thái phiếu nhập
      receipt.status = ReceiptStatus.COMPLETED;
      const updatedReceipt = await queryRunner.manager.save(receipt);

      // Load lại với relations
      const finalReceipt = await queryRunner.manager.findOne(
        WarehouseReceipt,
        {
          where: { receipt_id: receiptId },
          relations: ['items', 'items.product', 'items.serial', 'creator'],
        },
      );

      if (!finalReceipt) {
        throw new NotFoundException('Phiếu nhập kho không tồn tại');
      }

      await queryRunner.commitTransaction();

      // Sync stock quantity sau khi commit (tránh lock timeout)
      const uniqueProductIds = [
        ...new Set(receipt.items.map((item) => item.product_id)),
      ];
      for (const productId of uniqueProductIds) {
        try {
          await this.productsService.syncStockQuantity(productId);
        } catch (error) {
          // Log error nhưng không throw để không ảnh hưởng đến kết quả chính
          console.error(`Failed to sync stock quantity for product ${productId}:`, error);
        }
      }

      return finalReceipt;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Tạo phiếu xuất kho
   */
  async createIssue(
    createDto: CreateWarehouseIssueDto,
    userId: number,
  ): Promise<WarehouseIssue> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Kiểm tra và tạo issue items
      if (!createDto.items || createDto.items.length === 0) {
        throw new BadRequestException('Phiếu xuất kho phải có ít nhất 1 item');
      }

      // Flatten danh sách serials từ tất cả items
      const allSerialIds: number[] = [];
      for (const itemDto of createDto.items) {
        // Kiểm tra item có serial_ids không
        if (!itemDto.serial_ids || itemDto.serial_ids.length === 0) {
          throw new BadRequestException(
            `Sản phẩm ID ${itemDto.product_id} phải có ít nhất 1 serial`,
          );
        }

        // Kiểm tra serial trùng trong danh sách
        const duplicateSerials = itemDto.serial_ids.filter(
          (id, index) => itemDto.serial_ids.indexOf(id) !== index,
        );
        if (duplicateSerials.length > 0) {
          throw new BadRequestException(
            `Sản phẩm ID ${itemDto.product_id} có serial IDs trùng: ${duplicateSerials.join(', ')}`,
          );
        }

        allSerialIds.push(...itemDto.serial_ids);
      }

      // Kiểm tra serial trùng giữa các sản phẩm
      const duplicateSerials = allSerialIds.filter(
        (id, index) => allSerialIds.indexOf(id) !== index,
      );
      if (duplicateSerials.length > 0) {
        throw new BadRequestException(
          `Các serial IDs sau bị trùng trong phiếu xuất: ${[...new Set(duplicateSerials)].join(', ')}`,
        );
      }

      // Kiểm tra các serial có thể xuất không
      const serials = await queryRunner.manager.find(Serial, {
        where: { serial_id: In(allSerialIds) },
        relations: ['product', 'receipt_item'],
      });

      if (serials.length !== allSerialIds.length) {
        const foundIds = serials.map((s) => s.serial_id);
        const missingIds = allSerialIds.filter((id) => !foundIds.includes(id));
        throw new NotFoundException(
          `Các serial IDs sau không tồn tại: ${missingIds.join(', ')}`,
        );
      }

      // Kiểm tra serial thuộc đúng sản phẩm
      for (const itemDto of createDto.items) {
        for (const serialId of itemDto.serial_ids) {
          const serial = serials.find((s) => s.serial_id === serialId);
          if (!serial) continue;

          if (serial.product_id !== itemDto.product_id) {
            throw new BadRequestException(
              `Serial ID ${serialId} (${serial.serial_number}) không thuộc sản phẩm ID ${itemDto.product_id}`,
            );
          }
        }
      }

      // Validate ràng buộc theo issue_type
      await this.validateIssueTypeConstraints(
        createDto.issue_type,
        createDto.invoice_id,
        createDto.destination,
        serials,
        queryRunner,
      );

      // Lấy thông tin invoice nếu có invoice_id để lấy recipient
      let recipient: string | undefined;
      let invoice: Invoice | null = null;
      if (createDto.invoice_id) {
        invoice = await queryRunner.manager.findOne(Invoice, {
          where: { invoice_id: createDto.invoice_id },
        });
        if (invoice) {
          // Nếu issue_type = SALE, recipient = "tên người mua hàng + số điện thoại"
          if (createDto.issue_type === IssueType.SALE) {
            recipient = `${invoice.customer_name} ${invoice.customer_phone}`;
          } else {
            recipient = invoice.customer_name;
          }
        }
      }

      // Tạo phiếu xuất
      const issue = this.issueRepository.create({
        issue_code: this.generateIssueCode(),
        issue_date: new Date(createDto.issue_date),
        status: IssueStatus.DRAFT,
        issue_type: createDto.issue_type,
        invoice_id: createDto.invoice_id ?? (null as any),
        destination: createDto.destination,
        recipient: recipient,
        notes: createDto.notes,
        created_by: userId,
      });

      const savedIssue = await queryRunner.manager.save(issue);

      // Tạo các items
      const items: WarehouseIssueItem[] = [];
      for (const itemDto of createDto.items) {
        for (const serialId of itemDto.serial_ids) {
          const serial = serials.find((s) => s.serial_id === serialId);
          if (!serial) continue;

          // Lấy unit_price từ serial.receipt_item.unit_price
          const unitPrice = serial.receipt_item?.unit_price ?? undefined;

          const item = this.issueItemRepository.create({
            issue_id: savedIssue.issue_id,
            product_id: itemDto.product_id,
            serial_id: serialId,
            unit_price: unitPrice,
          });

          items.push(item);
        }
      }

      await queryRunner.manager.save(WarehouseIssueItem, items);
      savedIssue.items = items;

      // Biến để lưu thông tin order cần gửi thông báo sau khi commit
      let orderInfoForNotification: { userId: number; orderId: number; orderCode: string } | null = null;

      // Nếu issue_type = SALE, tự động confirmIssue (chuyển Order PROCESSING → SHIPPING)
      if (createDto.issue_type === IssueType.SALE && createDto.invoice_id) {
        // Validate ràng buộc theo issue_type
        await this.validateIssueTypeConstraints(
          createDto.issue_type,
          createDto.invoice_id,
          createDto.destination,
          serials,
          queryRunner,
        );

        // Xử lý Order status transition
        // Sử dụng invoice đã lấy ở trên, nếu chưa có thì fetch lại
        if (!invoice && createDto.invoice_id) {
          invoice = await queryRunner.manager.findOne(Invoice, {
            where: { invoice_id: createDto.invoice_id },
          });
        }

        // Xử lý cho POS invoice: chuyển serials về SOLD ngay
        if (invoice && invoice.invoice_type === InvoiceType.POS) {
          for (const serial of serials) {
            serial.status = SerialStatus.SOLD;
            await queryRunner.manager.save(serial);
          }

          // Cập nhật trạng thái phiếu xuất thành COMPLETED
          savedIssue.status = IssueStatus.COMPLETED;
          await queryRunner.manager.save(savedIssue);
        } else {
          // Xử lý cho ONLINE invoice (có order)
          let order: Order | null = null;
          if (invoice && invoice.order_id) {
            order = await queryRunner.manager.findOne(Order, {
              where: { order_id: invoice.order_id },
            });

            if (order && order.status !== OrderStatus.PROCESSING) {
              throw new BadRequestException(
                `Order phải ở trạng thái PROCESSING để xuất kho. Trạng thái hiện tại: ${order.status}`,
              );
            }
          }

          // Cập nhật trạng thái serial theo payment_method của Order
          if (order) {
            for (const serial of serials) {
              if (order.payment_method === PaymentMethod.VNPAY) {
                // VNPay: IN_STOCK → SOLD (đã thu tiền, bán luôn)
                serial.status = SerialStatus.SOLD;
              } else {
                // COD: IN_STOCK → EXPORTED (chưa thu tiền, chỉ xuất kho)
                serial.status = SerialStatus.EXPORTED;
              }
              await queryRunner.manager.save(serial);
            }

            // Cập nhật Order status: PROCESSING → SHIPPING
            order.status = OrderStatus.SHIPPING;
            await queryRunner.manager.save(order);

            // Ghi order_status_history
            const history = queryRunner.manager.create(OrderStatusHistory, {
              order_id: order.order_id,
              from_status: OrderStatus.PROCESSING,
              to_status: OrderStatus.SHIPPING,
              changed_by_user_id: userId,
              note: `Xuất kho giao hàng - Phiếu xuất #${savedIssue.issue_code}`,
            });
            await queryRunner.manager.save(history);

            // Lưu thông tin order để gửi thông báo sau khi commit
            orderInfoForNotification = {
              userId: order.user_id,
              orderId: order.order_id,
              orderCode: order.order_code,
            };
          }

          // Cập nhật trạng thái phiếu xuất thành COMPLETED
          savedIssue.status = IssueStatus.COMPLETED;
          await queryRunner.manager.save(savedIssue);
        }
      }

      await queryRunner.commitTransaction();

      // Gửi thông báo cho khách hàng khi đơn hàng chuyển sang SHIPPING (tự động confirm)
      if (orderInfoForNotification) {
        try {
          await this.notificationsService.createOrderNotificationForUser(
            orderInfoForNotification.userId,
            orderInfoForNotification.orderId,
            orderInfoForNotification.orderCode,
            OrderStatus.SHIPPING,
          );
        } catch (error) {
          // Log error nhưng không throw để không ảnh hưởng đến kết quả chính
          console.error(`Failed to send shipping notification to user ${orderInfoForNotification.userId}:`, error);
        }
      }

      // Sync stock quantity sau khi commit (nếu đã confirm)
      if (createDto.issue_type === IssueType.SALE && savedIssue.status === IssueStatus.COMPLETED) {
        const uniqueProductIds = [
          ...new Set(savedIssue.items.map((item) => item.product_id)),
        ];
        for (const productId of uniqueProductIds) {
          try {
            await this.productsService.syncStockQuantity(productId);
          } catch (error) {
            console.error(`Failed to sync stock quantity for product ${productId}:`, error);
          }
        }
      }

      return savedIssue;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Xác nhận phiếu xuất kho
   */
  async confirmIssue(issueId: number): Promise<WarehouseIssue> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const issue = await queryRunner.manager.findOne(WarehouseIssue, {
        where: { issue_id: issueId },
        relations: ['items'],
      });

      if (!issue) {
        throw new NotFoundException('Phiếu xuất kho không tồn tại');
      }

      if (issue.status !== IssueStatus.DRAFT) {
        throw new BadRequestException(
          `Chỉ có thể xác nhận phiếu xuất ở trạng thái DRAFT. Trạng thái hiện tại: ${issue.status}`,
        );
      }

      if (!issue.items || issue.items.length === 0) {
        throw new BadRequestException(
          'Phiếu xuất kho phải có ít nhất 1 item để xác nhận',
        );
      }

      // Lấy serials để validate
      const serialIds = issue.items.map((item) => item.serial_id);
      const serials = await queryRunner.manager.find(Serial, {
        where: { serial_id: In(serialIds) },
      });

      if (serials.length !== serialIds.length) {
        throw new NotFoundException('Một số serial không tồn tại');
      }

      // Validate ràng buộc theo issue_type trước khi confirm
      await this.validateIssueTypeConstraints(
        issue.issue_type,
        issue.invoice_id,
        issue.destination,
        serials,
        queryRunner,
      );

      // Xử lý Order status transition khi issue_type = SALE và có invoice_id
      let order: Order | null = null;
      if (issue.issue_type === IssueType.SALE && issue.invoice_id) {
        // Tìm Order từ Invoice
        const invoice = await queryRunner.manager.findOne(Invoice, {
          where: { invoice_id: issue.invoice_id },
        });

        if (invoice && invoice.order_id) {
          order = await queryRunner.manager.findOne(Order, {
            where: { order_id: invoice.order_id },
          });

          if (order && order.status !== OrderStatus.PROCESSING) {
            throw new BadRequestException(
              `Order phải ở trạng thái PROCESSING để xuất kho. Trạng thái hiện tại: ${order.status}`,
            );
          }
        }
      }

      // Cập nhật trạng thái serial (tùy theo loại xuất)
      for (const item of issue.items) {
        const serial = serials.find((s) => s.serial_id === item.serial_id);
        if (!serial) continue;

        // Cập nhật trạng thái serial theo issue_type
        // Tuân thủ nguyên tắc: Serial status chỉ được thay đổi qua WarehouseIssue
        if (issue.issue_type === IssueType.SALE) {
          // SALE: Xử lý theo payment_method của Order
          if (order && order.payment_method === PaymentMethod.VNPAY) {
            // VNPay: IN_STOCK → SOLD (đã thu tiền, bán luôn)
            serial.status = SerialStatus.SOLD;
          } else {
            // COD: IN_STOCK → EXPORTED (chưa thu tiền, chỉ xuất kho)
            // EXPORTED → SOLD sẽ được xử lý khi order chuyển sang COMPLETED
            serial.status = SerialStatus.EXPORTED;
          }
        } else if (issue.issue_type === IssueType.WARRANTY) {
          // WARRANTY: SOLD → UNDER_WARRANTY
          serial.status = SerialStatus.UNDER_WARRANTY;
        } else if (issue.issue_type === IssueType.RETURN) {
          // RETURN: Serial đã ở RETURNED, chỉ cần xác nhận (không đổi status)
          // Không cần làm gì vì serial đã ở RETURNED
        } else if (issue.issue_type === IssueType.TRANSFER) {
          // TRANSFER: IN_STOCK → EXPORTED
          serial.status = SerialStatus.EXPORTED;
        } else if (issue.issue_type === IssueType.OTHER) {
          // OTHER: Giữ nguyên IN_STOCK (hoặc có thể set EXPORTED tùy nghiệp vụ)
          // Để nguyên IN_STOCK theo mặc định
        }

        if (issue.issue_type !== IssueType.RETURN) {
          await queryRunner.manager.save(serial);
        }
      }

      // Cập nhật Order status: PROCESSING → SHIPPING (nếu issue_type = SALE)
      let orderUserId: number | null = null;
      let orderCode: string | null = null;
      let orderId: number | null = null;
      if (issue.issue_type === IssueType.SALE && order && order.status === OrderStatus.PROCESSING) {
        order.status = OrderStatus.SHIPPING;
        orderUserId = order.user_id;
        orderCode = order.order_code;
        orderId = order.order_id;
        await queryRunner.manager.save(order);

        // Ghi order_status_history
        const history = queryRunner.manager.create(OrderStatusHistory, {
          order_id: order.order_id,
          from_status: OrderStatus.PROCESSING,
          to_status: OrderStatus.SHIPPING,
          changed_by_user_id: null, // Có thể thêm user_id nếu cần
          note: `Xuất kho giao hàng - Phiếu xuất #${issue.issue_code}`,
        });
        await queryRunner.manager.save(history);
      }

      // Cập nhật trạng thái phiếu xuất
      issue.status = IssueStatus.COMPLETED;
      const updatedIssue = await queryRunner.manager.save(issue);

      // Lấy danh sách product IDs cần sync
      const uniqueProductIds = [
        ...new Set(issue.items.map((item) => item.product_id)),
      ];

      await queryRunner.commitTransaction();

      // Gửi thông báo cho khách hàng khi đơn hàng chuyển sang SHIPPING
      if (orderUserId && orderCode && orderId) {
        try {
          await this.notificationsService.createOrderNotificationForUser(
            orderUserId,
            orderId,
            orderCode,
            OrderStatus.SHIPPING,
          );
        } catch (error) {
          // Log error nhưng không throw để không ảnh hưởng đến kết quả chính
          console.error(`Failed to send shipping notification to user ${orderUserId}:`, error);
        }
      }

      // Sync stock quantity sau khi commit (tránh lock timeout)
      for (const productId of uniqueProductIds) {
        try {
          await this.productsService.syncStockQuantity(productId);
        } catch (error) {
          // Log error nhưng không throw để không ảnh hưởng đến kết quả chính
          console.error(`Failed to sync stock quantity for product ${productId}:`, error);
        }
      }

      return updatedIssue;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Lấy danh sách phiếu nhập
   */
  async findAllReceipts(
    filter: FilterWarehouseReceiptDto = new FilterWarehouseReceiptDto(),
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 20 } = pagination;
    const queryBuilder = this.receiptRepository
      .createQueryBuilder('receipt')
      .leftJoinAndSelect('receipt.items', 'items')
      .leftJoinAndSelect('items.product', 'product')
      .leftJoinAndSelect('receipt.creator', 'creator');

    // Filter by status
    if (filter.status) {
      queryBuilder.andWhere('receipt.status = :status', { status: filter.status });
    }

    // Filter by date range
    if (filter.startDate && filter.endDate) {
      // Có cả 2: lấy trong khoảng
      queryBuilder.andWhere('receipt.receipt_date >= :startDate', {
        startDate: filter.startDate,
      });
      queryBuilder.andWhere('receipt.receipt_date <= :endDate', {
        endDate: filter.endDate,
      });
    } else if (filter.startDate) {
      // Chỉ có startDate: từ ngày đó về sau
      queryBuilder.andWhere('receipt.receipt_date >= :startDate', {
        startDate: filter.startDate,
      });
    } else if (filter.endDate) {
      // Chỉ có endDate: từ ngày đó đổ về trước
      queryBuilder.andWhere('receipt.receipt_date <= :endDate', {
        endDate: filter.endDate,
      });
    }

    queryBuilder.orderBy('receipt.created_at', 'DESC');
    queryBuilder.skip((page - 1) * limit);
    queryBuilder.take(limit);

    const [items, total] = await queryBuilder.getManyAndCount();

    return {
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Lấy chi tiết phiếu nhập
   */
  async findReceiptById(id: number): Promise<WarehouseReceipt> {
    const receipt = await this.receiptRepository.findOne({
      where: { receipt_id: id },
      relations: ['items', 'items.product', 'creator'],
    });

    if (!receipt) {
      throw new NotFoundException('Phiếu nhập kho không tồn tại');
    }

    return receipt;
  }

  /**
   * Lấy danh sách phiếu xuất
   */
  async findAllIssues(
    filter: FilterWarehouseIssueDto = new FilterWarehouseIssueDto(),
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 20 } = pagination;
    const queryBuilder = this.issueRepository
      .createQueryBuilder('issue')
      .leftJoinAndSelect('issue.items', 'items')
      .leftJoinAndSelect('items.product', 'product')
      .leftJoinAndSelect('items.serial', 'serial')
      .leftJoinAndSelect('issue.creator', 'creator');

    // Filter by status
    if (filter.status) {
      queryBuilder.andWhere('issue.status = :status', { status: filter.status });
    }

    // Filter by date range
    if (filter.startDate && filter.endDate) {
      // Có cả 2: lấy trong khoảng
      queryBuilder.andWhere('issue.issue_date >= :startDate', {
        startDate: filter.startDate,
      });
      queryBuilder.andWhere('issue.issue_date <= :endDate', {
        endDate: filter.endDate,
      });
    } else if (filter.startDate) {
      // Chỉ có startDate: từ ngày đó về sau
      queryBuilder.andWhere('issue.issue_date >= :startDate', {
        startDate: filter.startDate,
      });
    } else if (filter.endDate) {
      // Chỉ có endDate: từ ngày đó đổ về trước
      queryBuilder.andWhere('issue.issue_date <= :endDate', {
        endDate: filter.endDate,
      });
    }

    queryBuilder.orderBy('issue.created_at', 'DESC');
    queryBuilder.skip((page - 1) * limit);
    queryBuilder.take(limit);

    const [items, total] = await queryBuilder.getManyAndCount();

    return {
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Lấy chi tiết phiếu xuất
   */
  async findIssueById(id: number): Promise<WarehouseIssue> {
    const issue = await this.issueRepository.findOne({
      where: { issue_id: id },
      relations: ['items', 'items.product', 'items.serial', 'creator'],
    });

    if (!issue) {
      throw new NotFoundException('Phiếu xuất kho không tồn tại');
    }

    return issue;
  }

  /**
   * Generate PDF cho phiếu nhập kho
   */
  async generateReceiptPDF(receiptId: number): Promise<Buffer> {
    const receipt = await this.receiptRepository.findOne({
      where: { receipt_id: receiptId },
      relations: [
        'items',
        'items.product',
        'items.serial',
        'creator',
        'responsible_user',
      ],
    });

    if (!receipt) {
      throw new NotFoundException('Phiếu nhập kho không tồn tại');
    }

    // Sử dụng hàm PDF phù hợp dựa trên receipt_type
    if (receipt.receipt_type === ReceiptType.CUSTOMER_RETURN) {
      // Với CUSTOMER_RETURN, cần lấy thông tin đơn hàng từ serials
      // Serial -> WarehouseIssueItem -> WarehouseIssue (SALE) -> Invoice -> Order
      const serialNumbers = receipt.items.map((item) => item.serial_number);
      
      // Tìm các Serial entities
      const serials = await this.serialRepository.find({
        where: { serial_number: In(serialNumbers) },
      });

      if (serials.length > 0) {
        // Tìm WarehouseIssueItem có serial_id này
        const issueItems = await this.issueItemRepository.find({
          where: { serial_id: In(serials.map((s) => s.serial_id)) },
          relations: ['issue'],
        });

        // Lấy invoice_ids từ các issue có issue_type = SALE
        const saleIssueInvoiceIds = issueItems
          .filter((item) => item.issue?.issue_type === IssueType.SALE && item.issue?.invoice_id)
          .map((item) => item.issue!.invoice_id!)
          .filter((id, index, arr) => arr.indexOf(id) === index);

        if (saleIssueInvoiceIds.length > 0) {
          // Tìm các Invoice và Order
          const invoices = await this.invoiceRepository.find({
            where: { invoice_id: In(saleIssueInvoiceIds) },
            relations: ['order'],
          });

          // Lấy danh sách order codes (có thể có nhiều đơn hàng)
          const orderCodes = invoices
            .filter((inv) => inv.order && inv.order.status === OrderStatus.CANCELLED)
            .map((inv) => inv.order!.order_code)
            .filter((code, index, arr) => arr.indexOf(code) === index); // Remove duplicates

          // Gán order codes vào receipt object để truyền vào PDF
          (receipt as any).order_codes = orderCodes;
        }
      }

      return await this.pdfService.generateWarehouseReceiptCustomerReturn(receipt);
    } else {
      return await this.pdfService.generateWarehouseReceipt(receipt);
    }
  }

  /**
   * Generate PDF cho phiếu xuất kho
   */
  async generateIssuePDF(issueId: number): Promise<Buffer> {
    const issue = await this.issueRepository.findOne({
      where: { issue_id: issueId },
      relations: [
        'items',
        'items.product',
        'items.serial',
        'creator',
        'responsible_user',
      ],
    });

    if (!issue) {
      throw new NotFoundException('Phiếu xuất kho không tồn tại');
    }

    return await this.pdfService.generateWarehouseIssue(issue);
  }

  /**
   * Cập nhật phiếu nhập kho (chỉ khi status = DRAFT)
   */
  async updateReceipt(
    receiptId: number,
    updateDto: UpdateWarehouseReceiptDto,
  ): Promise<WarehouseReceipt> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const receipt = await queryRunner.manager.findOne(WarehouseReceipt, {
        where: { receipt_id: receiptId },
        relations: ['items'],
      });

      if (!receipt) {
        throw new NotFoundException('Phiếu nhập kho không tồn tại');
      }

      if (receipt.status !== ReceiptStatus.DRAFT) {
        throw new BadRequestException(
          'Chỉ có thể chỉnh sửa phiếu nhập ở trạng thái DRAFT',
        );
      }

      // Xác định receipt_type (nếu có cập nhật, dùng giá trị mới, nếu không dùng giá trị cũ)
      const receiptType = updateDto.receipt_type !== undefined ? updateDto.receipt_type : receipt.receipt_type;

      // Cập nhật các trường cơ bản
      if (updateDto.receipt_date !== undefined) {
        receipt.receipt_date = new Date(updateDto.receipt_date);
      }
      if (updateDto.receipt_type !== undefined) {
        receipt.receipt_type = updateDto.receipt_type;
      }
      if (updateDto.supplier_name !== undefined) {
        receipt.supplier_name = updateDto.supplier_name;
      }
      if (updateDto.notes !== undefined) {
        receipt.notes = updateDto.notes;
      }
      if (updateDto.responsible_user_id !== undefined) {
        receipt.responsible_user_id = updateDto.responsible_user_id;
      }

      // Nếu có cập nhật items
      if (updateDto.items !== undefined) {
        if (updateDto.items.length === 0) {
          throw new BadRequestException(
            'Phiếu nhập kho phải có ít nhất 1 item',
          );
        }

        // Xóa các items cũ
        await queryRunner.manager.delete(WarehouseReceiptItem, {
          receipt_id: receiptId,
        });

        // Flatten danh sách serials từ tất cả items
        const allSerials: Array<{
          product_id: number;
          serial_number: string;
          unit_price?: number;
        }> = [];

        for (const itemDto of updateDto.items) {
          // Kiểm tra product tồn tại
          const product = await queryRunner.manager.findOne(Product, {
            where: { product_id: itemDto.product_id },
          });

          if (!product) {
            throw new NotFoundException(
              `Sản phẩm ID ${itemDto.product_id} không tồn tại`,
            );
          }

          // Kiểm tra item có serial_numbers không
          if (!itemDto.serial_numbers || itemDto.serial_numbers.length === 0) {
            throw new BadRequestException(
              `Sản phẩm ID ${itemDto.product_id} phải có ít nhất 1 serial number`,
            );
          }

          // Thêm serials vào danh sách tổng (tất cả serials trong item có cùng unit_price)
          for (const serialNumber of itemDto.serial_numbers) {
            allSerials.push({
              product_id: itemDto.product_id,
              serial_number: serialNumber,
              unit_price: itemDto.unit_price,
            });
          }
        }

        // Lấy danh sách serial numbers để kiểm tra
        const serialNumbers = allSerials.map((s) => s.serial_number);

        // 1. Kiểm tra serial trùng trong danh sách items
        const duplicateSerials = serialNumbers.filter(
          (serial, index) => serialNumbers.indexOf(serial) !== index,
        );
        if (duplicateSerials.length > 0) {
          throw new BadRequestException(
            `Các serial sau bị trùng trong phiếu nhập: ${[...new Set(duplicateSerials)].join(', ')}`,
          );
        }

        // Xử lý theo receipt_type
        if (receiptType === ReceiptType.CUSTOMER_RETURN) {
          // CUSTOMER_RETURN: Serial phải đã tồn tại với status = RETURNED và thuộc đơn hàng bị hủy
          const existingSerials = await queryRunner.manager.find(Serial, {
            where: { serial_number: In(serialNumbers) },
            relations: ['receipt_item'],
          });

          if (existingSerials.length !== serialNumbers.length) {
            const foundNumbers = existingSerials.map((s) => s.serial_number);
            const missingNumbers = serialNumbers.filter((n) => !foundNumbers.includes(n));
            throw new NotFoundException(
              `Các serial sau không tồn tại trong hệ thống: ${missingNumbers.join(', ')}`,
            );
          }

          // Kiểm tra serial có status = RETURNED
          for (const serial of existingSerials) {
            if (serial.status !== SerialStatus.RETURNED) {
              throw new BadRequestException(
                `Phiếu nhập loại CUSTOMER_RETURN chỉ chấp nhận serial ở trạng thái RETURNED. Serial ${serial.serial_number} (ID: ${serial.serial_id}) đang ở trạng thái ${serial.status}`,
              );
            }
          }

          // Kiểm tra serial thuộc phiếu xuất kho ứng với đơn hàng bị hủy
          // Bước 1: Tìm phiếu xuất kho (WarehouseIssue) có chứa serial này
          const issueItems = await queryRunner.manager.find(WarehouseIssueItem, {
            where: { serial_id: In(existingSerials.map((s) => s.serial_id)) },
            relations: ['issue'],
          });

          if (issueItems.length === 0) {
            throw new BadRequestException(
              `Các serial không thuộc phiếu xuất kho nào. Chỉ có thể nhập lại các serial có status RETURNED thuộc phiếu xuất kho ứng với đơn hàng bị hủy.`,
            );
          }

          // Bước 2: Lọc các phiếu xuất kho có issue_type = SALE và có invoice_id
          // (Serial được xuất bán với issue_type = SALE, sau đó đơn hàng bị hủy → serial status = RETURNED)
          const saleIssueInvoiceIds = issueItems
            .filter((item) => item.issue?.issue_type === IssueType.SALE && item.issue?.invoice_id)
            .map((item) => item.issue!.invoice_id!)
            .filter((id, index, arr) => arr.indexOf(id) === index); // Remove duplicates

          if (saleIssueInvoiceIds.length === 0) {
            throw new BadRequestException(
              `Các serial không thuộc phiếu xuất kho loại SALE. Chỉ có thể nhập lại các serial có status RETURNED thuộc phiếu xuất kho ứng với đơn hàng bị hủy.`,
            );
          }

          // Bước 3: Tìm các invoice và order liên quan để kiểm tra đơn hàng có bị hủy không
          const invoices = await queryRunner.manager.find(Invoice, {
            where: { invoice_id: In(saleIssueInvoiceIds) },
            relations: ['order'],
          });

          // Tạo map invoice_id -> order status để tra cứu nhanh
          const invoiceOrderMap = new Map<number, OrderStatus | null>();
          invoices.forEach((invoice) => {
            invoiceOrderMap.set(invoice.invoice_id, invoice.order?.status || null);
          });

          // Nhóm issue items theo serial_id để kiểm tra từng serial
          const serialIssueMap = new Map<number, WarehouseIssueItem[]>();
          issueItems.forEach((item) => {
            const items = serialIssueMap.get(item.serial_id) || [];
            items.push(item);
            serialIssueMap.set(item.serial_id, items);
          });

          // Bước 4: Kiểm tra từng serial có thuộc phiếu xuất kho ứng với đơn hàng bị hủy không
          for (const serial of existingSerials) {
            const items = serialIssueMap.get(serial.serial_id) || [];
            // Tìm phiếu xuất kho có issue_type = SALE và invoice có order CANCELLED
            const belongsToCancelledOrder = items.some((item) => {
              const issue = item.issue;
              // Phiếu xuất kho phải là loại SALE và có invoice_id
              if (!issue || issue.issue_type !== IssueType.SALE || !issue.invoice_id) {
                return false;
              }
              // Kiểm tra order của invoice có status = CANCELLED
              const orderStatus = invoiceOrderMap.get(issue.invoice_id);
              return orderStatus === OrderStatus.CANCELLED;
            });

            if (!belongsToCancelledOrder) {
              throw new BadRequestException(
                `Serial ${serial.serial_number} (ID: ${serial.serial_id}) không thuộc phiếu xuất kho ứng với đơn hàng bị hủy. Chỉ có thể nhập lại các serial có status RETURNED thuộc phiếu xuất kho ứng với đơn hàng bị hủy.`,
              );
            }
          }

          // Kiểm tra serial đã tồn tại trong các receipt items khác (chưa completed) - loại trừ receipt hiện tại
          const existingReceiptItems = await queryRunner.manager.find(
            WarehouseReceiptItem,
            {
              where: { serial_number: In(serialNumbers) },
              relations: ['receipt'],
            },
          );

          const itemsFromOtherReceipts = existingReceiptItems.filter(
            (item) => item.receipt_id !== receiptId && item.receipt.status !== ReceiptStatus.COMPLETED,
          );

          if (itemsFromOtherReceipts.length > 0) {
            const existingNumbers = itemsFromOtherReceipts.map(
              (item) => item.serial_number,
            );
            throw new BadRequestException(
              `Các serial sau đã được sử dụng trong phiếu nhập khác: ${existingNumbers.join(', ')}`,
            );
          }
        } else {
          // PURCHASE: Serial không được tồn tại (tạo mới)
          // 2. Kiểm tra serial đã tồn tại trong hệ thống (Serial entity)
          const existingSerials = await queryRunner.manager.find(Serial, {
            where: { serial_number: In(serialNumbers) },
          });

          if (existingSerials.length > 0) {
            const existingNumbers = existingSerials.map((s) => s.serial_number);
            throw new BadRequestException(
              `Các serial sau đã tồn tại trong hệ thống: ${existingNumbers.join(', ')}`,
            );
          }

          // 3. Kiểm tra serial đã tồn tại trong các receipt items khác (chưa completed)
          const existingReceiptItems = await queryRunner.manager.find(
            WarehouseReceiptItem,
            {
              where: { serial_number: In(serialNumbers) },
              relations: ['receipt'],
            },
          );

          // Lọc các receipt items thuộc receipt khác (không phải receipt hiện tại)
          const itemsFromOtherReceipts = existingReceiptItems.filter(
            (item) => item.receipt_id !== receiptId,
          );

          if (itemsFromOtherReceipts.length > 0) {
            const existingNumbers = itemsFromOtherReceipts.map(
              (item) => item.serial_number,
            );
            throw new BadRequestException(
              `Các serial sau đã được sử dụng trong phiếu nhập khác: ${existingNumbers.join(', ')}`,
            );
          }
        }

        // Tạo receipt items mới
        // KHÔNG lưu manufacture_date theo nguyên tắc nghiệp vụ mới
        const receiptItems: WarehouseReceiptItem[] = [];
        for (const serialData of allSerials) {
          const receiptItem = this.receiptItemRepository.create({
            receipt_id: receiptId,
            product_id: serialData.product_id,
            serial_number: serialData.serial_number,
            unit_price: serialData.unit_price,
            // manufacture_date không được lưu nữa
          });

          receiptItems.push(receiptItem);
        }

        // Lưu receipt items mới
        await queryRunner.manager.save(WarehouseReceiptItem, receiptItems);
      }

      // Lưu receipt đã cập nhật
      const updatedReceipt = await queryRunner.manager.save(receipt);

      // Load lại với relations
      const finalReceipt = await queryRunner.manager.findOne(
        WarehouseReceipt,
        {
          where: { receipt_id: receiptId },
          relations: ['items', 'items.product', 'creator'],
        },
      );

      if (!finalReceipt) {
        throw new NotFoundException('Phiếu nhập kho không tồn tại');
      }

      await queryRunner.commitTransaction();
      return finalReceipt;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Cập nhật phiếu xuất kho (chỉ khi status = DRAFT)
   */
  async updateIssue(
    issueId: number,
    updateDto: UpdateWarehouseIssueDto,
  ): Promise<WarehouseIssue> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const issue = await queryRunner.manager.findOne(WarehouseIssue, {
        where: { issue_id: issueId },
        relations: ['items'],
      });

      if (!issue) {
        throw new NotFoundException('Phiếu xuất kho không tồn tại');
      }

      if (issue.status !== IssueStatus.DRAFT) {
        throw new BadRequestException(
          'Chỉ có thể chỉnh sửa phiếu xuất ở trạng thái DRAFT',
        );
      }

      // Xác định issue_type và invoice_id để validate (sử dụng giá trị mới nếu có, còn không dùng giá trị cũ)
      const finalIssueType =
        updateDto.issue_type !== undefined
          ? updateDto.issue_type
          : issue.issue_type;
      const finalInvoiceId =
        updateDto.invoice_id !== undefined
          ? updateDto.invoice_id
          : issue.invoice_id ?? null;
      const finalDestination =
        updateDto.destination !== undefined
          ? updateDto.destination
          : issue.destination ?? null;

      // Cập nhật các trường cơ bản
      if (updateDto.issue_date !== undefined) {
        issue.issue_date = new Date(updateDto.issue_date);
      }
      if (updateDto.issue_type !== undefined) {
        issue.issue_type = updateDto.issue_type;
      }
      if (updateDto.invoice_id !== undefined) {
        issue.invoice_id = updateDto.invoice_id ?? (null as any);
      }
      if (updateDto.destination !== undefined) {
        issue.destination = updateDto.destination;
      }
      if (updateDto.notes !== undefined) {
        issue.notes = updateDto.notes;
      }
      if (updateDto.responsible_user_id !== undefined) {
        issue.responsible_user_id = updateDto.responsible_user_id;
      }

      // Cập nhật recipient nếu có thay đổi về issue_type hoặc invoice_id
      // Nếu issue_type = SALE và có invoice_id, recipient = "tên người mua hàng + số điện thoại"
      const shouldUpdateRecipient = 
        updateDto.issue_type !== undefined || 
        updateDto.invoice_id !== undefined;
      
      if (shouldUpdateRecipient) {
        const invoiceIdToUse = updateDto.invoice_id !== undefined 
          ? updateDto.invoice_id 
          : issue.invoice_id;
        
        if (invoiceIdToUse) {
          const invoice = await queryRunner.manager.findOne(Invoice, {
            where: { invoice_id: invoiceIdToUse },
          });
          if (invoice) {
            // Nếu issue_type = SALE, recipient = "tên người mua hàng + số điện thoại"
            if (finalIssueType === IssueType.SALE) {
              issue.recipient = `${invoice.customer_name} ${invoice.customer_phone}`;
            } else {
              issue.recipient = invoice.customer_name;
            }
          }
        } else if (updateDto.invoice_id === null) {
          // Nếu xóa invoice_id, xóa recipient
          issue.recipient = undefined;
        }
      }

      // Nếu có cập nhật items
      if (updateDto.items !== undefined) {
        if (updateDto.items.length === 0) {
          throw new BadRequestException(
            'Phiếu xuất kho phải có ít nhất 1 item',
          );
        }

        // Xóa các items cũ
        await queryRunner.manager.delete(WarehouseIssueItem, {
          issue_id: issueId,
        });

        // Flatten danh sách serials từ tất cả items
        const allSerialIds: number[] = [];
        for (const itemDto of updateDto.items) {
          // Kiểm tra item có serial_ids không
          if (!itemDto.serial_ids || itemDto.serial_ids.length === 0) {
            throw new BadRequestException(
              `Sản phẩm ID ${itemDto.product_id} phải có ít nhất 1 serial`,
            );
          }

          // Kiểm tra serial trùng trong danh sách
          const duplicateSerials = itemDto.serial_ids.filter(
            (id, index) => itemDto.serial_ids.indexOf(id) !== index,
          );
          if (duplicateSerials.length > 0) {
            throw new BadRequestException(
              `Sản phẩm ID ${itemDto.product_id} có serial IDs trùng: ${duplicateSerials.join(', ')}`,
            );
          }

          allSerialIds.push(...itemDto.serial_ids);
        }

        // Kiểm tra serial trùng giữa các sản phẩm
        const duplicateSerials = allSerialIds.filter(
          (id, index) => allSerialIds.indexOf(id) !== index,
        );
        if (duplicateSerials.length > 0) {
          throw new BadRequestException(
            `Các serial IDs sau bị trùng trong phiếu xuất: ${[...new Set(duplicateSerials)].join(', ')}`,
          );
        }

        // Kiểm tra các serial có thể xuất không
        const serials = await queryRunner.manager.find(Serial, {
          where: { serial_id: In(allSerialIds) },
          relations: ['product', 'receipt_item'],
        });

        if (serials.length !== allSerialIds.length) {
          const foundIds = serials.map((s) => s.serial_id);
          const missingIds = allSerialIds.filter((id) => !foundIds.includes(id));
          throw new NotFoundException(
            `Các serial IDs sau không tồn tại: ${missingIds.join(', ')}`,
          );
        }

        // Kiểm tra serial thuộc đúng sản phẩm
        for (const itemDto of updateDto.items) {
          for (const serialId of itemDto.serial_ids) {
            const serial = serials.find((s) => s.serial_id === serialId);
            if (!serial) continue;

            if (serial.product_id !== itemDto.product_id) {
              throw new BadRequestException(
                `Serial ID ${serialId} (${serial.serial_number}) không thuộc sản phẩm ID ${itemDto.product_id}`,
              );
            }
          }
        }

        // Validate ràng buộc theo issue_type (với items mới)
        await this.validateIssueTypeConstraints(
          finalIssueType,
          finalInvoiceId,
          finalDestination,
          serials,
          queryRunner,
        );

        // Tạo các items mới
        const items: WarehouseIssueItem[] = [];
        for (const itemDto of updateDto.items) {
          for (const serialId of itemDto.serial_ids) {
            const serial = serials.find((s) => s.serial_id === serialId);
            if (!serial) continue;

            // Lấy unit_price từ serial.receipt_item.unit_price
            const unitPrice = serial.receipt_item?.unit_price ?? undefined;

            const item = this.issueItemRepository.create({
              issue_id: issueId,
              product_id: itemDto.product_id,
              serial_id: serialId,
              unit_price: unitPrice,
            });

            items.push(item);
          }
        }

        await queryRunner.manager.save(WarehouseIssueItem, items);
      } else {
        // Nếu không cập nhật items, vẫn cần validate với items hiện tại và issue_type/invoice_id mới (nếu có thay đổi)
        if (
          updateDto.issue_type !== undefined ||
          updateDto.invoice_id !== undefined ||
          updateDto.destination !== undefined
        ) {
          // Lấy serials hiện tại
          const currentSerials = await queryRunner.manager.find(Serial, {
            where: {
              serial_id: In(issue.items.map((item) => item.serial_id)),
            },
          });

          // Validate với cấu hình mới
          await this.validateIssueTypeConstraints(
            finalIssueType,
            finalInvoiceId,
            finalDestination,
            currentSerials,
            queryRunner,
          );
        }
      }

      // Lưu issue đã cập nhật
      const updatedIssue = await queryRunner.manager.save(issue);

      // Load lại với relations
      const finalIssue = await queryRunner.manager.findOne(WarehouseIssue, {
        where: { issue_id: issueId },
        relations: ['items', 'items.product', 'items.serial', 'creator'],
      });

      if (!finalIssue) {
        throw new NotFoundException('Phiếu xuất kho không tồn tại');
      }

      await queryRunner.commitTransaction();
      return finalIssue;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Hủy phiếu nhập kho (chỉ khi status = DRAFT)
   */
  async cancelReceipt(receiptId: number): Promise<WarehouseReceipt> {
    const receipt = await this.receiptRepository.findOne({
      where: { receipt_id: receiptId },
      relations: ['items', 'items.product', 'creator'],
    });

    if (!receipt) {
      throw new NotFoundException('Phiếu nhập kho không tồn tại');
    }

    if (receipt.status !== ReceiptStatus.DRAFT) {
      throw new BadRequestException(
        'Chỉ có thể hủy phiếu nhập ở trạng thái DRAFT',
      );
    }

    receipt.status = ReceiptStatus.CANCELLED;
    const cancelledReceipt = await this.receiptRepository.save(receipt);

    return cancelledReceipt;
  }

  /**
   * Hủy phiếu xuất kho (chỉ khi status = DRAFT)
   */
  async cancelIssue(issueId: number): Promise<WarehouseIssue> {
    const issue = await this.issueRepository.findOne({
      where: { issue_id: issueId },
      relations: ['items', 'items.product', 'items.serial', 'creator'],
    });

    if (!issue) {
      throw new NotFoundException('Phiếu xuất kho không tồn tại');
    }

    if (issue.status !== IssueStatus.DRAFT) {
      throw new BadRequestException(
        'Chỉ có thể hủy phiếu xuất ở trạng thái DRAFT',
      );
    }

    issue.status = IssueStatus.CANCELLED;
    const cancelledIssue = await this.issueRepository.save(issue);

    return cancelledIssue;
  }

  /**
   * Lấy danh sách inventory (tồn kho) với filter
   */
  async getInventory(filter: {
    search?: string;
    status?: 'all' | 'in-stock' | 'low-stock' | 'out-of-stock';
  }) {
    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.brand', 'brand')
      .where('product.is_active = :isActive', { isActive: true });

    // Filter by search
    if (filter.search) {
      const searchTerm = `%${filter.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(product.product_name) LIKE :search OR LOWER(product.sku) LIKE :search OR LOWER(category.name) LIKE :search)',
        { search: searchTerm },
      );
    }

    const products = await queryBuilder.getMany();

    // Lấy tất cả product IDs để query serials
    const productIds = products.map((p) => p.product_id);

    // Lấy tất cả serials có status IN_STOCK với receipt_item để lấy unit_price
    const inStockSerials = await this.serialRepository.find({
      where: {
        product_id: In(productIds),
        status: SerialStatus.IN_STOCK,
      },
      relations: ['receipt_item'],
    });

    // Nhóm serials theo product_id và tính tổng giá trị
    const productCostMap = new Map<number, number>();
    inStockSerials.forEach((serial) => {
      const productId = serial.product_id;
      const unitPrice = Number(serial.receipt_item?.unit_price || 0);
      const currentCost = productCostMap.get(productId) || 0;
      productCostMap.set(productId, currentCost + unitPrice);
    });

    // Map products to inventory format
    const reorderLevel = 10; // Giá trị mặc định cho mức đặt hàng lại (dùng để filter low-stock)
    const inventoryItems = products.map((product) => {
      const totalStock = product.stock_quantity || 0;
      // Chỉ có 2 status: in-stock (stock > 0) và out-of-stock (stock = 0)
      // Low-stock cũng thuộc in-stock
      const status: 'in-stock' | 'out-of-stock' = totalStock === 0 ? 'out-of-stock' : 'in-stock';

      // Tính tổng giá trị từ các serial IN_STOCK
      const totalCost = productCostMap.get(product.product_id) || 0;

      return {
        id: product.product_id,
        productName: product.product_name,
        sku: product.sku,
        category: product.category?.name || 'Chưa phân loại',
        status,
        totalStock,
        sold_count: product.sold_count || 0,
        cost: totalCost,
        warehouseLocations: [], // Hệ thống hiện tại không có warehouse locations riêng
      };
    });

    // Filter by status after mapping
    if (filter.status && filter.status !== 'all') {
      if (filter.status === 'low-stock') {
        // Filter low-stock: những sản phẩm có stock > 0 và <= reorderLevel (nhưng status vẫn là in-stock)
        return inventoryItems.filter(
          (item) => item.status === 'in-stock' && item.totalStock > 0 && item.totalStock <= reorderLevel,
        );
      }
      return inventoryItems.filter((item) => item.status === filter.status);
    }

    return inventoryItems;
  }

  /**
   * Lấy thống kê inventory
   */
  async getInventoryStats() {
    const products = await this.productRepository.find({
      where: { is_active: true },
      relations: ['category'],
    });

    const reorderLevel = 10; // Giá trị mặc định
    let inStockCount = 0;
    let lowStockCount = 0; // Sản phẩm sắp hết (nhưng vẫn thuộc in-stock)
    let outOfStockCount = 0;

    products.forEach((product) => {
      const totalStock = product.stock_quantity || 0;
      if (totalStock === 0) {
        outOfStockCount++;
      } else {
        // Tất cả sản phẩm có stock > 0 đều thuộc in-stock
        inStockCount++;
        // Nhưng vẫn đếm riêng low-stock để thống kê
        if (totalStock <= reorderLevel) {
          lowStockCount++;
        }
      }
    });

    return {
      all: products.length,
      'in-stock': inStockCount, // Bao gồm cả low-stock
      'low-stock': lowStockCount, // Sản phẩm sắp hết (subset của in-stock)
      'out-of-stock': outOfStockCount,
    };
  }
}

