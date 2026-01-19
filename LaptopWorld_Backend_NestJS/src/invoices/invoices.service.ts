import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Invoice, InvoiceStatus, InvoiceType } from './entities/invoice.entity';
import { InvoiceItem } from './entities/invoice-item.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { CreatePosInvoiceDto } from './dto/create-pos-invoice.dto';
import { CreateInvoiceFromOrderDto } from './dto/create-invoice-from-order.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { UpdateInvoiceStatusDto } from './dto/update-invoice-status.dto';
import { Serial, SerialStatus } from '../serials/entities/serial.entity';
import { Product } from '../products/entities/product.entity';
import { User } from '../users/entities/user.entity';
import { Order } from '../orders/entities/order.entity';
import { OrderItem } from '../orders/entities/order-item.entity';
import { OrderStatus } from '../common/enums/order-status.enum';
import { ProductsService } from '../products/products.service';
import { PdfService } from '../common/utils/pdf.service';
import { WarehousesService } from '../warehouses/warehouses.service';
import { WarehouseIssue, IssueType, IssueStatus } from '../warehouses/entities/warehouse-issue.entity';
import { WarehouseIssueItem } from '../warehouses/entities/warehouse-issue-item.entity';
import { SerialsService } from '../serials/serials.service';
import { In } from 'typeorm';
import { PaymentMethod } from '../common/enums/payment-method.enum';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { FilterInvoiceDto } from './dto/filter-invoice.dto';

@Injectable()
export class InvoicesService {
  constructor(
    @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,
    @InjectRepository(InvoiceItem)
    private readonly invoiceItemRepository: Repository<InvoiceItem>,
    @InjectRepository(Serial)
    private readonly serialRepository: Repository<Serial>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    private readonly productsService: ProductsService,
    private readonly warehousesService: WarehousesService,
    private readonly serialsService: SerialsService,
    private readonly dataSource: DataSource,
    private readonly pdfService: PdfService,
  ) {}

  /**
   * Tạo mã hóa đơn tự động
   */
  private generateInvoiceCode(): string {
    const timestamp = Date.now();
    return `HD-${timestamp}`;
  }

  /**
   * Tạo hóa đơn bán hàng POS (bán trực tiếp tại cửa hàng)
   * Invoice chỉ là chứng từ tài chính, không chứa serial.
   * Serial sẽ được chọn khi tạo WarehouseIssue từ Invoice.
   */
  async createPosInvoice(createDto: CreatePosInvoiceDto): Promise<Invoice> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Kiểm tra customer tồn tại (nếu có customer_id)
      let customerId: number | null = null;
      if (createDto.customer_id) {
        const customer = await queryRunner.manager.findOne(User, {
          where: { user_id: createDto.customer_id },
        });

        if (!customer) {
          throw new NotFoundException('Khách hàng không tồn tại');
        }
        customerId = createDto.customer_id;
      }

      // Kiểm tra products tồn tại và tính tổng tiền
      let totalAmount = 0;
      for (const itemDto of createDto.items) {
        const product = await queryRunner.manager.findOne(Product, {
          where: { product_id: itemDto.product_id },
        });

        if (!product) {
          throw new NotFoundException(
            `Sản phẩm ID ${itemDto.product_id} không tồn tại`,
          );
        }

        const itemTotal =
          (itemDto.unit_price - (itemDto.discount_amount || 0)) * itemDto.quantity;
        totalAmount += itemTotal;
      }

      // Tính thuế
      const taxRate = createDto.tax_rate || 0;
      const taxAmount = (totalAmount * taxRate) / 100;
      const finalAmount = totalAmount + taxAmount;

      // Tạo hóa đơn POS
      const invoice = new Invoice();
      invoice.invoice_code = this.generateInvoiceCode();
      invoice.invoice_date = createDto.invoice_date
        ? new Date(createDto.invoice_date)
        : new Date();
      invoice.status = InvoiceStatus.DRAFT; // Tạo ở trạng thái DRAFT
      invoice.invoice_type = InvoiceType.POS;
      invoice.order_id = null as any;
      invoice.customer_id = customerId ?? (null as any);
      invoice.customer_name = createDto.customer_name;
      invoice.customer_phone = createDto.customer_phone;
      invoice.customer_address = createDto.customer_address;
      invoice.customer_tax_code = createDto.customer_tax_code;
      invoice.total_amount = totalAmount;
      invoice.tax_amount = taxAmount;
      invoice.final_amount = finalAmount;
      invoice.notes = createDto.notes;

      const savedInvoice = await queryRunner.manager.save(Invoice, invoice);

      // Tạo InvoiceItems - chỉ product_id + quantity + price, KHÔNG có serial_id
      const items: InvoiceItem[] = [];
      for (const itemDto of createDto.items) {
        const unitPrice = itemDto.unit_price;
        const discountAmount = itemDto.discount_amount || 0;
        const finalPrice = (unitPrice - discountAmount) * itemDto.quantity;

        const item = new InvoiceItem();
        item.invoice_id = savedInvoice.invoice_id;
        item.product_id = itemDto.product_id;
        item.quantity = itemDto.quantity;
        item.unit_price = unitPrice;
        item.discount_amount = discountAmount * itemDto.quantity; // Tổng discount
        item.final_price = finalPrice;
        item.notes = itemDto.notes;

        items.push(item);
      }

      await queryRunner.manager.save(InvoiceItem, items);
      savedInvoice.items = items;

      await queryRunner.commitTransaction();

      return savedInvoice;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Lấy danh sách hóa đơn
   */
  async findAll(
    filter: FilterInvoiceDto = new FilterInvoiceDto(),
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 20 } = pagination;
    const queryBuilder = this.invoiceRepository
      .createQueryBuilder('invoice')
      .leftJoinAndSelect('invoice.items', 'items')
      .leftJoinAndSelect('items.product', 'product')
      .leftJoinAndSelect('invoice.customer', 'customer')
      .leftJoinAndSelect('invoice.order', 'order')
      .leftJoinAndSelect('invoice.warehouseIssues', 'warehouseIssues');

    // Filter by status
    if (filter.status) {
      queryBuilder.andWhere('invoice.status = :status', { status: filter.status });
    }

    // Filter by invoice_type
    if (filter.invoice_type) {
      queryBuilder.andWhere('invoice.invoice_type = :invoice_type', { 
        invoice_type: filter.invoice_type 
      });
    }

    // Filter by date range
    if (filter.startDate && filter.endDate) {
      // Có cả 2: lấy trong khoảng
      queryBuilder.andWhere('invoice.invoice_date >= :startDate', {
        startDate: filter.startDate,
      });
      queryBuilder.andWhere('invoice.invoice_date <= :endDate', {
        endDate: filter.endDate,
      });
    } else if (filter.startDate) {
      // Chỉ có startDate: từ ngày đó về sau
      queryBuilder.andWhere('invoice.invoice_date >= :startDate', {
        startDate: filter.startDate,
      });
    } else if (filter.endDate) {
      // Chỉ có endDate: từ ngày đó đổ về trước
      queryBuilder.andWhere('invoice.invoice_date <= :endDate', {
        endDate: filter.endDate,
      });
    }

    queryBuilder.orderBy('invoice.created_at', 'DESC');
    queryBuilder.skip((page - 1) * limit);
    queryBuilder.take(limit);

    const [invoices, total] = await queryBuilder.getManyAndCount();
    
    // Thêm warehouse_issue_ids vào response
    const items = invoices.map(invoice => ({
      ...invoice,
      warehouse_issue_ids: invoice.warehouseIssues?.map(issue => issue.issue_id) || [],
    }));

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
   * Lấy danh sách hóa đơn POS ở trạng thái DRAFT
   */
  async findPosDraftInvoices(): Promise<any[]> {
    const invoices = await this.invoiceRepository.find({
      where: {
        invoice_type: InvoiceType.POS,
        status: InvoiceStatus.DRAFT,
      },
      relations: ['items', 'items.product', 'customer', 'order', 'warehouseIssues'],
      order: { created_at: 'DESC' },
    });
    
    // Thêm warehouse_issue_ids vào response
    return invoices.map(invoice => ({
      ...invoice,
      warehouse_issue_ids: invoice.warehouseIssues?.map(issue => issue.issue_id) || [],
    }));
  }

  /**
   * Lấy chi tiết hóa đơn
   */
  async findOne(id: number): Promise<any> {
    const invoice = await this.invoiceRepository.findOne({
      where: { invoice_id: id },
      relations: ['items', 'items.product', 'customer', 'order', 'warehouseIssues'],
    });

    if (!invoice) {
      throw new NotFoundException('Hóa đơn không tồn tại');
    }

    // Thêm warehouse_issue_ids vào response
    return {
      ...invoice,
      warehouse_issue_ids: invoice.warehouseIssues?.map(issue => issue.issue_id) || [],
    };
  }

  /**
   * DEPRECATED: Invoice không còn chứa serial_id
   * Để tìm Invoice theo serial, cần tìm qua WarehouseIssue
   */
  async findBySerial(serialId: number): Promise<Invoice | null> {
    // Tìm WarehouseIssueItem chứa serial này
    const warehouseIssueItem = await this.dataSource.manager.findOne(
      WarehouseIssueItem,
      {
        where: { serial_id: serialId },
        relations: ['issue', 'issue.invoice'],
      },
    );

    return warehouseIssueItem?.issue?.invoice || null;
  }

  /**
   * Helper method: Tạo invoice từ order trong transaction hiện có
   * Không có validation về order status, có thể được gọi từ trong transaction khác
   */
  async createInvoiceFromOrderInTransaction(
    manager: EntityManager,
    orderId: number,
    options?: {
      invoice_date?: Date;
      tax_rate?: number;
      notes?: string;
      invoice_status?: InvoiceStatus; // Cho phép set invoice status (mặc định ISSUED)
    },
  ): Promise<Invoice> {
    // Load order đầy đủ để lấy thông tin items, product, user, payments
    const order = await manager.findOne(Order, {
      where: { order_id: orderId },
      relations: ['items', 'items.product', 'user', 'payments'],
    });

    if (!order) {
      throw new NotFoundException('Đơn hàng không tồn tại');
    }

    if (!order.items || order.items.length === 0) {
      throw new BadRequestException('Order không có items');
    }

    // Tính tổng tiền từ order items
    let totalAmount = 0;
    for (const orderItem of order.items) {
      const itemTotal = Number(orderItem.unitPrice) * orderItem.quantity;
      totalAmount += itemTotal;
    }

    // Tính thuế
    const taxRate = options?.tax_rate || 0;
    const taxAmount = (totalAmount * taxRate) / 100;
    const finalAmount = totalAmount + taxAmount;

    // Tạo hóa đơn từ Order - chỉ product_id + quantity, KHÔNG có serial
    // KHÔNG set relation order, chỉ set order_id trực tiếp để tránh xung đột với @Column
    const invoice = new Invoice();
    invoice.invoice_code = this.generateInvoiceCode();
    invoice.invoice_date = options?.invoice_date || new Date();
    invoice.status = options?.invoice_status || InvoiceStatus.ISSUED; // Cho phép set status từ bên ngoài
    invoice.invoice_type = InvoiceType.ONLINE;
    // KHÔNG set order_id ở đây, sẽ set sau bằng raw query
    invoice.customer_id = order.user_id;
    invoice.customer_name = order.recipient_name;
    invoice.customer_phone = order.phone;
    invoice.customer_address = order.shipping_address;
    invoice.customer_tax_code = undefined;
    invoice.total_amount = totalAmount;
    invoice.tax_amount = taxAmount;
    invoice.final_amount = finalAmount;
    invoice.payment_method = order.payment_method; // Lấy payment_method từ order
    // Lấy transactionId từ payment mới nhất
    const latestPayment = order.payments && order.payments.length > 0
      ? order.payments.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())[0]
      : order.payment; // Fallback cho backward compatibility
    invoice.payment_reference = latestPayment?.transactionId || undefined;
    invoice.notes = options?.notes || order.note || undefined;

    // Save invoice trước (không có order_id)
    const savedInvoice = await manager.save(Invoice, invoice);
    
    console.log('[DEBUG] Invoice saved (before update order_id):', {
      invoice_id: savedInvoice.invoice_id,
      order_id: savedInvoice.order_id,
    });

    // Sau đó update order_id bằng raw query để đảm bảo được lưu
    // (vì entity có cả @Column và @OneToOne cùng trỏ đến order_id gây xung đột)
    console.log('[DEBUG] Updating order_id with raw query...', {
      invoice_id: savedInvoice.invoice_id,
      order_id: orderId,
    });
    
    const updateResult = await manager.query(
      `UPDATE invoices SET order_id = ? WHERE invoice_id = ?`,
      [orderId, savedInvoice.invoice_id],
    );
    
    console.log('[DEBUG] Raw query update result:', updateResult);
    
    // Reload invoice từ database để verify order_id đã được lưu
    const reloadedInvoice = await manager.findOne(Invoice, {
      where: { invoice_id: savedInvoice.invoice_id },
      select: ['invoice_id', 'order_id', 'invoice_code'],
    });
    
    console.log('[DEBUG] Reloaded invoice after update:', reloadedInvoice);
    
    // Set order_id vào object để return
    if (reloadedInvoice && reloadedInvoice.order_id) {
      savedInvoice.order_id = reloadedInvoice.order_id;
    } else {
      savedInvoice.order_id = orderId;
      console.log('[WARN] Reloaded invoice order_id is null, setting directly');
    }
    
    console.log('[DEBUG] Invoice created with order_id:', {
      invoice_id: savedInvoice.invoice_id,
      order_id: savedInvoice.order_id,
      invoice_code: savedInvoice.invoice_code,
    });

    // Tạo InvoiceItems - chỉ product_id + quantity + price, KHÔNG có serial_id
    const items: InvoiceItem[] = [];
    for (const orderItem of order.items) {
      const unitPrice = Number(orderItem.unitPrice);
      const quantity = orderItem.quantity;
      const itemTotal = unitPrice * quantity;

      const item = new InvoiceItem();
      item.invoice_id = savedInvoice.invoice_id;
      item.product_id = orderItem.product.product_id;
      item.quantity = quantity;
      item.unit_price = unitPrice;
      item.discount_amount = 0;
      item.final_price = itemTotal;
      item.notes = undefined;

      items.push(item);
    }

    await manager.save(InvoiceItem, items);
    savedInvoice.items = items;

    return savedInvoice;
  }

  /**
   * DEPRECATED: Invoice từ Order được tạo tự động khi Order PENDING → PROCESSING
   * Method này giữ lại để tương thích ngược, nhưng sẽ copy product + quantity từ Order (không chọn serial)
   */
  async createFromOrder(createDto: CreateInvoiceFromOrderDto): Promise<Invoice> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Kiểm tra Order đã có Invoice chưa
      const existingInvoice = await queryRunner.manager.findOne(Invoice, {
        where: { order_id: createDto.order_id },
      });

      if (existingInvoice) {
        throw new BadRequestException('Đơn hàng đã có hóa đơn');
      }

      // Kiểm tra Order status (phải ở trạng thái có thể tạo hóa đơn)
      const order = await queryRunner.manager.findOne(Order, {
        where: { order_id: createDto.order_id },
      });

      if (!order) {
        throw new NotFoundException('Đơn hàng không tồn tại');
      }

      if (
        order.status === OrderStatus.CANCELLED ||
        order.status === OrderStatus.PENDING
      ) {
        throw new BadRequestException(
          `Không thể tạo hóa đơn cho đơn hàng ở trạng thái ${order.status}`,
        );
      }

      // Sử dụng helper method để tạo invoice
      const savedInvoice = await this.createInvoiceFromOrderInTransaction(
        queryRunner.manager,
        createDto.order_id,
        {
          invoice_date: createDto.invoice_date ? new Date(createDto.invoice_date) : undefined,
          tax_rate: createDto.tax_rate,
          notes: createDto.notes,
        },
      );

      // Lấy danh sách product IDs cần sync
      const orderWithItems = await queryRunner.manager.findOne(Order, {
        where: { order_id: createDto.order_id },
        relations: ['items', 'items.product'],
      });

      if (!orderWithItems || !orderWithItems.items) {
        throw new NotFoundException('Order không có items');
      }

      const uniqueProductIds = [
        ...new Set(orderWithItems.items.map((item) => item.product.product_id)),
      ];

      await queryRunner.commitTransaction();

      // Sync stock quantity sau khi commit (tránh lock timeout)
      for (const productId of uniqueProductIds) {
        try {
          await this.productsService.syncStockQuantity(productId);
        } catch (error) {
          // Log error nhưng không throw để không ảnh hưởng đến kết quả chính
          console.error(`Failed to sync stock quantity for product ${productId}:`, error);
        }
      }

      return savedInvoice;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * DEPRECATED: Sử dụng createPosInvoice() thay thế
   * Tạo hóa đơn bán hàng (giữ lại để tương thích ngược)
   */
  async create(createDto: CreateInvoiceDto): Promise<Invoice> {
    // Chuyển đổi CreateInvoiceDto thành CreatePosInvoiceDto
    const posDto: CreatePosInvoiceDto = {
      invoice_date: createDto.invoice_date,
      customer_name: createDto.customer_name,
      customer_phone: createDto.customer_phone,
      customer_address: createDto.customer_address,
      customer_tax_code: createDto.customer_tax_code,
      tax_rate: createDto.tax_rate,
      notes: createDto.notes,
      items: createDto.items,
    };

    return this.createPosInvoice(posDto);
  }

  /**
   * Cập nhật hóa đơn (chỉ khi status = DRAFT)
   */
  async updateInvoice(
    invoiceId: number,
    updateDto: UpdateInvoiceDto,
  ): Promise<Invoice> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const invoice = await queryRunner.manager.findOne(Invoice, {
        where: { invoice_id: invoiceId },
        relations: ['items', 'items.product'],
      });

      if (!invoice) {
        throw new NotFoundException('Hóa đơn không tồn tại');
      }

      if (invoice.status !== InvoiceStatus.DRAFT) {
        throw new BadRequestException(
          'Chỉ có thể chỉnh sửa hóa đơn ở trạng thái DRAFT',
        );
      }

      // Cập nhật các trường cơ bản
      if (updateDto.invoice_date !== undefined) {
        invoice.invoice_date = new Date(updateDto.invoice_date);
      }
      if (updateDto.customer_id !== undefined) {
        // Kiểm tra customer tồn tại (nếu có customer_id)
        if (updateDto.customer_id !== null) {
          const customer = await queryRunner.manager.findOne(User, {
            where: { user_id: updateDto.customer_id },
          });

          if (!customer) {
            throw new NotFoundException('Khách hàng không tồn tại');
          }
        }
        invoice.customer_id = updateDto.customer_id ?? (null as any);
      }
      if (updateDto.customer_name !== undefined) {
        invoice.customer_name = updateDto.customer_name;
      }
      if (updateDto.customer_phone !== undefined) {
        invoice.customer_phone = updateDto.customer_phone;
      }
      if (updateDto.customer_address !== undefined) {
        invoice.customer_address = updateDto.customer_address;
      }
      if (updateDto.customer_tax_code !== undefined) {
        invoice.customer_tax_code = updateDto.customer_tax_code;
      }
      if (updateDto.notes !== undefined) {
        invoice.notes = updateDto.notes;
      }

      // Nếu có cập nhật items
      if (updateDto.items !== undefined) {
        if (updateDto.items.length === 0) {
          throw new BadRequestException('Hóa đơn phải có ít nhất 1 item');
        }

        // Xóa các items cũ
        await queryRunner.manager.delete(InvoiceItem, {
          invoice_id: invoiceId,
        });

        // Kiểm tra products tồn tại và tính tổng tiền
        let totalAmount = 0;
        for (const itemDto of updateDto.items) {
          const product = await queryRunner.manager.findOne(Product, {
            where: { product_id: itemDto.product_id },
          });

          if (!product) {
            throw new NotFoundException(
              `Sản phẩm ID ${itemDto.product_id} không tồn tại`,
            );
          }

          const itemTotal =
            (itemDto.unit_price - (itemDto.discount_amount || 0)) * itemDto.quantity;
          totalAmount += itemTotal;
        }

        // Tính thuế
        const taxRate = updateDto.tax_rate !== undefined 
          ? updateDto.tax_rate 
          : (invoice.tax_amount / invoice.total_amount) * 100 || 0;
        const taxAmount = (totalAmount * taxRate) / 100;
        const finalAmount = totalAmount + taxAmount;

        // Cập nhật tổng tiền
        invoice.total_amount = totalAmount;
        invoice.tax_amount = taxAmount;
        invoice.final_amount = finalAmount;

        // Tạo các items mới - chỉ product_id + quantity + price
        const items: InvoiceItem[] = [];
        for (const itemDto of updateDto.items) {
          const unitPrice = itemDto.unit_price;
          const discountAmount = itemDto.discount_amount || 0;
          const quantity = itemDto.quantity;
          const finalPrice = (unitPrice - discountAmount) * quantity;

          const item = new InvoiceItem();
          item.invoice_id = invoiceId;
          item.product_id = itemDto.product_id;
          item.quantity = quantity;
          item.unit_price = unitPrice;
          item.discount_amount = discountAmount * quantity; // Tổng discount
          item.final_price = finalPrice;
          item.notes = itemDto.notes;

          items.push(item);
        }

        await queryRunner.manager.save(InvoiceItem, items);
        invoice.items = items;
      } else if (updateDto.tax_rate !== undefined) {
        // Nếu chỉ cập nhật tax_rate mà không cập nhật items
        const taxAmount = (invoice.total_amount * updateDto.tax_rate) / 100;
        invoice.tax_amount = taxAmount;
        invoice.final_amount = invoice.total_amount + taxAmount;
      }

      // Lưu hóa đơn đã cập nhật
      const updatedInvoice = await queryRunner.manager.save(invoice);

      // Load lại với relations
      const finalInvoice = await queryRunner.manager.findOne(Invoice, {
        where: { invoice_id: invoiceId },
        relations: [
          'items',
          'items.product',
          'customer',
          'order',
        ],
      });

      if (!finalInvoice) {
        throw new NotFoundException('Hóa đơn không tồn tại');
      }

      await queryRunner.commitTransaction();
      return finalInvoice;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Cập nhật trạng thái hóa đơn
   */
  async updateInvoiceStatus(
    invoiceId: number,
    updateStatusDto: UpdateInvoiceStatusDto,
    userId?: number,
  ): Promise<Invoice> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const invoice = await queryRunner.manager.findOne(Invoice, {
        where: { invoice_id: invoiceId },
        relations: ['items', 'items.product'],
      });

      if (!invoice) {
        throw new NotFoundException('Hóa đơn không tồn tại');
      }

      const oldStatus = invoice.status;
      const newStatus = updateStatusDto.status;

      // Nếu status không đổi, return luôn
      if (oldStatus === newStatus) {
        await queryRunner.commitTransaction();
        return invoice;
      }

      // Validation: Không cho phép chuyển từ CANCELLED hoặc PAID về DRAFT/ISSUED
      if (
        oldStatus === InvoiceStatus.CANCELLED ||
        oldStatus === InvoiceStatus.PAID
      ) {
        if (newStatus === InvoiceStatus.DRAFT || newStatus === InvoiceStatus.ISSUED) {
          throw new BadRequestException(
            `Không thể chuyển hóa đơn từ ${oldStatus} về ${newStatus}`,
          );
        }
      }

      // Xử lý chuyển trạng thái
      if (oldStatus === InvoiceStatus.DRAFT && newStatus === InvoiceStatus.ISSUED) {
        // DRAFT -> ISSUED: Chỉ cập nhật status
        if (!invoice.items || invoice.items.length === 0) {
          throw new BadRequestException(
            'Hóa đơn phải có ít nhất 1 item để phát hành',
          );
        }

        // Cập nhật trạng thái invoice
        invoice.status = newStatus;
        const updatedInvoice = await queryRunner.manager.save(invoice);

        await queryRunner.commitTransaction();

        // Load lại với relations
        const finalInvoice = await this.invoiceRepository.findOne({
          where: { invoice_id: invoiceId },
          relations: [
            'items',
            'items.product',
            'customer',
            'order',
          ],
        });

        return finalInvoice || updatedInvoice;
      } else if (
        oldStatus === InvoiceStatus.DRAFT &&
        newStatus === InvoiceStatus.CANCELLED
      ) {
        // DRAFT -> CANCELLED: Chỉ đổi status (giữ lại invoice_items để xem lịch sử)
        invoice.status = newStatus;
        const updatedInvoice = await queryRunner.manager.save(invoice);

        await queryRunner.commitTransaction();

        // Load lại với relations
        const finalInvoice = await this.invoiceRepository.findOne({
          where: { invoice_id: invoiceId },
          relations: [
            'items',
            'items.product',
            'customer',
            'order',
          ],
        });

        return finalInvoice || updatedInvoice;
      } else if (
        oldStatus === InvoiceStatus.DRAFT &&
        newStatus === InvoiceStatus.PAID
      ) {
        // DRAFT -> PAID: Chỉ cập nhật status
        if (!invoice.items || invoice.items.length === 0) {
          throw new BadRequestException('Hóa đơn không có items');
        }

        // Cập nhật trạng thái invoice
        invoice.status = newStatus;
        const updatedInvoice = await queryRunner.manager.save(invoice);

        await queryRunner.commitTransaction();

        // Load lại với relations
        const finalInvoice = await this.invoiceRepository.findOne({
          where: { invoice_id: invoiceId },
          relations: [
            'items',
            'items.product',
            'customer',
            'order',
          ],
        });

        return finalInvoice || updatedInvoice;
      } else if (
        oldStatus === InvoiceStatus.ISSUED &&
        newStatus === InvoiceStatus.PAID
      ) {
        // ISSUED -> PAID: 
        // 1. Tìm WarehouseIssue (phải tồn tại và ở DRAFT)
        // 2. Chọn serials từ Invoice items (product_id + quantity) và tạo WarehouseIssueItems
        // 3. Hoàn tất WarehouseIssue: Serial: IN_STOCK → EXPORTED → SOLD, chuyển WarehouseIssue DRAFT → COMPLETED
        // 4. Kích hoạt bảo hành (sau khi commit)
        if (!invoice.items || invoice.items.length === 0) {
          throw new BadRequestException('Hóa đơn không có items');
        }

        // Kiểm tra WarehouseIssue phải tồn tại (được tạo ở DRAFT -> ISSUED)
        const existingIssue = await queryRunner.manager.findOne(WarehouseIssue, {
          where: { invoice_id: invoiceId },
          relations: ['items'],
        });

        if (!existingIssue) {
          throw new BadRequestException(
            'Hóa đơn phải có WarehouseIssue (phiếu xuất) trước khi chuyển sang PAID',
          );
        }

        // Kiểm tra WarehouseIssue phải ở DRAFT và chưa có items
        if (existingIssue.status !== IssueStatus.DRAFT) {
          throw new BadRequestException(
            `WarehouseIssue phải ở trạng thái DRAFT để hoàn tất. Trạng thái hiện tại: ${existingIssue.status}`,
          );
        }

        // Nếu chưa có WarehouseIssueItems, chọn serials từ Invoice items
        if (!existingIssue.items || existingIssue.items.length === 0) {
          const selectedSerials: Serial[] = [];
          const issueItemsData: Array<{ product_id: number; serial_id: number }> = [];

          for (const invoiceItem of invoice.items) {
            // Lấy quantity serials IN_STOCK cho product này
            const availableSerials = await queryRunner.manager.find(Serial, {
              where: {
                product_id: invoiceItem.product_id,
                status: SerialStatus.IN_STOCK,
              },
              take: invoiceItem.quantity,
            });

            if (availableSerials.length < invoiceItem.quantity) {
              throw new BadRequestException(
                `Không đủ serial IN_STOCK cho sản phẩm ID ${invoiceItem.product_id}. Cần ${invoiceItem.quantity}, có ${availableSerials.length}`,
              );
            }

            selectedSerials.push(...availableSerials);
            for (const serial of availableSerials) {
              issueItemsData.push({
                product_id: invoiceItem.product_id,
                serial_id: serial.serial_id,
              });
            }
          }

          // Tạo WarehouseIssueItems
          const issueItems: WarehouseIssueItem[] = issueItemsData.map((data) =>
            queryRunner.manager.create(WarehouseIssueItem, {
              issue_id: existingIssue.issue_id,
              product_id: data.product_id,
              serial_id: data.serial_id,
            }),
          );

          await queryRunner.manager.save(WarehouseIssueItem, issueItems);
        }

        // Reload WarehouseIssue với items
        const reloadedIssue = await queryRunner.manager.findOne(WarehouseIssue, {
          where: { issue_id: existingIssue.issue_id },
          relations: ['items'],
        });

        if (!reloadedIssue || !reloadedIssue.items || reloadedIssue.items.length === 0) {
          throw new BadRequestException('WarehouseIssue không có items');
        }

        // Lấy serials từ WarehouseIssue items
        const serialIds = reloadedIssue.items.map((item) => item.serial_id);
        const serials = await queryRunner.manager.find(Serial, {
          where: { serial_id: In(serialIds) },
        });

        if (serials.length !== serialIds.length) {
          throw new NotFoundException('Một số serial không tồn tại');
        }

        // Hoàn tất WarehouseIssue: Serial: IN_STOCK → EXPORTED → SOLD
        for (const serial of serials) {
          if (serial.status === SerialStatus.IN_STOCK) {
            serial.status = SerialStatus.EXPORTED;
            await queryRunner.manager.save(serial);
            // Tiếp tục chuyển sang SOLD
            serial.status = SerialStatus.SOLD;
            await queryRunner.manager.save(serial);
          } else {
            throw new BadRequestException(
              `Serial ${serial.serial_number} phải ở trạng thái IN_STOCK. Trạng thái hiện tại: ${serial.status}`,
            );
          }
        }

        // Chuyển WarehouseIssue từ DRAFT → COMPLETED
        reloadedIssue.status = IssueStatus.COMPLETED;
        await queryRunner.manager.save(reloadedIssue);

        // Cập nhật trạng thái invoice
        invoice.status = newStatus;
        const updatedInvoice = await queryRunner.manager.save(invoice);

        await queryRunner.commitTransaction();

        // Sync stock quantity và sold_count sau khi commit
        const uniqueProductIds = [
          ...new Set(invoice.items.map((item) => item.product_id)),
        ];
        for (const productId of uniqueProductIds) {
          try {
            await this.productsService.syncStockQuantity(productId);
            await this.productsService.syncSoldCount(productId);
          } catch (error) {
            console.error(
              `Failed to sync stock quantity or sold count for product ${productId}:`,
              error,
            );
          }
        }

        // Kích hoạt bảo hành cho tất cả serials (sau khi commit transaction)
        for (const serial of serials) {
          try {
            await this.serialsService.activateWarranty(
              serial.serial_id,
              invoice.invoice_date, // sold_at = invoice_date
            );
          } catch (error) {
            console.error(
              `Failed to activate warranty for serial ${serial.serial_id}:`,
              error,
            );
          }
        }

        // Load lại với relations
        const finalInvoice = await this.invoiceRepository.findOne({
          where: { invoice_id: invoiceId },
          relations: [
            'items',
            'items.product',
            'customer',
            'order',
          ],
        });

        return finalInvoice || updatedInvoice;
      } else if (
        (oldStatus === InvoiceStatus.ISSUED ||
          oldStatus === InvoiceStatus.PAID) &&
        newStatus === InvoiceStatus.CANCELLED
      ) {
        // ISSUED/PAID -> CANCELLED: Hoàn trả serial từ WarehouseIssue
        // - EXPORTED → RETURNED (đã xuất kho nhưng chưa bán / hủy đơn)
        // - SOLD → RETURNED (đã bán nhưng đổi trả)
        if (!invoice.items || invoice.items.length === 0) {
          throw new BadRequestException('Hóa đơn không có items');
        }

        // Tìm WarehouseIssue liên quan
        const warehouseIssue = await queryRunner.manager.findOne(WarehouseIssue, {
          where: { invoice_id: invoiceId },
          relations: ['items'],
        });

        if (warehouseIssue && warehouseIssue.items && warehouseIssue.items.length > 0) {
          // Lấy serials từ WarehouseIssue items
          const serialIds = warehouseIssue.items.map((item) => item.serial_id);
          const serials = await queryRunner.manager.find(Serial, {
            where: { serial_id: In(serialIds) },
          });

          // Hoàn trả serial: EXPORTED → RETURNED hoặc SOLD → RETURNED
          for (const serial of serials) {
            if (serial.status === SerialStatus.EXPORTED) {
              // Đã xuất kho nhưng chưa bán → RETURNED
              serial.status = SerialStatus.RETURNED;
              await queryRunner.manager.save(serial);
            } else if (serial.status === SerialStatus.SOLD) {
              // Đã bán nhưng đổi trả → RETURNED
              serial.status = SerialStatus.RETURNED;
              await queryRunner.manager.save(serial);
            }
            // Nếu serial đã ở RETURNED hoặc status khác, không cần thay đổi
          }
        }

        // Cập nhật trạng thái invoice (giữ lại invoice_items để xem lịch sử)
        invoice.status = newStatus;
        const updatedInvoice = await queryRunner.manager.save(invoice);

        await queryRunner.commitTransaction();

        // Sync stock quantity và sold_count sau khi commit
        const uniqueProductIds = [
          ...new Set(invoice.items.map((item) => item.product_id)),
        ];
        for (const productId of uniqueProductIds) {
          try {
            await this.productsService.syncStockQuantity(productId);
            await this.productsService.syncSoldCount(productId);
          } catch (error) {
            console.error(
              `Failed to sync stock quantity or sold count for product ${productId}:`,
              error,
            );
          }
        }

        // Load lại với relations
        const finalInvoice = await this.invoiceRepository.findOne({
          where: { invoice_id: invoiceId },
          relations: [
            'items',
            'items.product',
            'customer',
            'order',
          ],
        });

        return finalInvoice || updatedInvoice;
      } else {
        throw new BadRequestException(
          `Không thể chuyển hóa đơn từ ${oldStatus} sang ${newStatus}`,
        );
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Hủy hóa đơn
   * - Xóa invoice và warehouseIssue liên quan
   * - Chuyển trạng thái các serial thuộc phiếu xuất về IN_STOCK
   */
  async cancelInvoice(invoiceId: number, userId?: number): Promise<{ message: string }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Kiểm tra invoice tồn tại
      const invoice = await queryRunner.manager.findOne(Invoice, {
        where: { invoice_id: invoiceId },
        relations: ['items', 'items.product'],
      });

      if (!invoice) {
        throw new NotFoundException('Hóa đơn không tồn tại');
      }

      // Tìm WarehouseIssue liên quan
      const warehouseIssue = await queryRunner.manager.findOne(WarehouseIssue, {
        where: { invoice_id: invoiceId },
        relations: ['items'],
      });

      // Nếu có warehouseIssue, xử lý serials
      if (warehouseIssue && warehouseIssue.items && warehouseIssue.items.length > 0) {
        // Lấy serials từ WarehouseIssue items
        const serialIds = warehouseIssue.items.map((item) => item.serial_id);
        const serials = await queryRunner.manager.find(Serial, {
          where: { serial_id: In(serialIds) },
        });

        // Chuyển serials về IN_STOCK
        for (const serial of serials) {
          serial.status = SerialStatus.IN_STOCK;
          await queryRunner.manager.save(serial);
        }

        // Xóa WarehouseIssueItems
        await queryRunner.manager.delete(WarehouseIssueItem, {
          issue_id: warehouseIssue.issue_id,
        });

        // Xóa WarehouseIssue
        await queryRunner.manager.delete(WarehouseIssue, {
          issue_id: warehouseIssue.issue_id,
        });
      }

      // Lấy danh sách product IDs để sync sau
      const uniqueProductIds = invoice.items
        ? [...new Set(invoice.items.map((item) => item.product_id))]
        : [];

      // Xóa InvoiceItems
      await queryRunner.manager.delete(InvoiceItem, {
        invoice_id: invoiceId,
      });

      // Xóa Invoice
      await queryRunner.manager.delete(Invoice, {
        invoice_id: invoiceId,
      });

      await queryRunner.commitTransaction();

      // Sync stock quantity và sold_count sau khi commit
      for (const productId of uniqueProductIds) {
        try {
          await this.productsService.syncStockQuantity(productId);
          await this.productsService.syncSoldCount(productId);
        } catch (error) {
          console.error(
            `Failed to sync stock quantity or sold count for product ${productId}:`,
            error,
          );
        }
      }

      return { message: 'Hóa đơn đã được hủy và xóa thành công' };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Đánh dấu hóa đơn POS là đã thanh toán và kích hoạt bảo hành
   * - Chuyển invoice status sang PAID
   * - Kích hoạt bảo hành cho các serial thuộc warehouse issue liên kết
   */
  async markPosInvoiceAsPaid(invoiceId: number, payment_method: PaymentMethod, userId?: number): Promise<Invoice> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Kiểm tra invoice tồn tại
      const invoice = await queryRunner.manager.findOne(Invoice, {
        where: { invoice_id: invoiceId },
        relations: ['items', 'items.product'],
      });

      if (!invoice) {
        throw new NotFoundException('Hóa đơn không tồn tại');
      }

      // Kiểm tra invoice là POS
      if (invoice.invoice_type !== InvoiceType.POS) {
        throw new BadRequestException(
          'Chỉ có thể đánh dấu thanh toán cho hóa đơn POS',
        );
      }

      // Kiểm tra invoice chưa ở trạng thái PAID
      if (invoice.status === InvoiceStatus.PAID) {
        await queryRunner.commitTransaction();
        return invoice;
      }

      // Kiểm tra invoice không được CANCELLED
      if (invoice.status === InvoiceStatus.CANCELLED) {
        throw new BadRequestException('Không thể đánh dấu thanh toán cho hóa đơn đã bị hủy');
      }

      // Tìm WarehouseIssue liên kết với invoice
      const warehouseIssue = await queryRunner.manager.findOne(WarehouseIssue, {
        where: { invoice_id: invoiceId },
        relations: ['items'],
      });

      if (!warehouseIssue) {
        throw new BadRequestException(
          'Hóa đơn phải có WarehouseIssue (phiếu xuất) liên kết',
        );
      }

      // Kiểm tra warehouse issue có items
      if (!warehouseIssue.items || warehouseIssue.items.length === 0) {
        throw new BadRequestException(
          'WarehouseIssue phải có items (serials) để kích hoạt bảo hành',
        );
      }

      // Lấy serials từ warehouse issue items
      const serialIds = warehouseIssue.items.map((item) => item.serial_id);
      const serials = await queryRunner.manager.find(Serial, {
        where: { serial_id: In(serialIds) },
      });

      if (serials.length !== serialIds.length) {
        throw new NotFoundException('Một số serial không tồn tại');
      }

      // Lưu payment_method từ request body vào invoice
      invoice.payment_method = payment_method;
    
      // Chuyển invoice status sang PAID
      invoice.status = InvoiceStatus.PAID;
      const updatedInvoice = await queryRunner.manager.save(invoice);

      await queryRunner.commitTransaction();

      // Sync stock quantity và sold_count sau khi commit
      const uniqueProductIds = [
        ...new Set(invoice.items.map((item) => item.product_id)),
      ];
      for (const productId of uniqueProductIds) {
        try {
          await this.productsService.syncStockQuantity(productId);
          await this.productsService.syncSoldCount(productId);
        } catch (error) {
          console.error(
            `Failed to sync stock quantity or sold count for product ${productId}:`,
            error,
          );
        }
      }

      // Kích hoạt bảo hành cho tất cả serials (sau khi commit transaction)
      for (const serial of serials) {
        try {
          await this.serialsService.activateWarranty(
            serial.serial_id,
            invoice.invoice_date, // sold_at = invoice_date
          );
        } catch (error) {
          console.error(
            `Failed to activate warranty for serial ${serial.serial_id}:`,
            error,
          );
        }
      }

      // Load lại với relations
      const finalInvoice = await this.invoiceRepository.findOne({
        where: { invoice_id: invoiceId },
        relations: [
          'items',
          'items.product',
          'customer',
          'order',
          'warehouseIssues',
        ],
      });

      return finalInvoice || updatedInvoice;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Generate PDF cho hóa đơn
   */
  async generatePDF(invoiceId: number): Promise<Buffer> {
    const invoice = await this.invoiceRepository.findOne({
      where: { invoice_id: invoiceId },
      relations: ['items', 'items.product', 'customer'],
    });

    if (!invoice) {
      throw new NotFoundException('Hóa đơn không tồn tại');
    }

    return await this.pdfService.generateRetailInvoice(invoice);
  }
}

