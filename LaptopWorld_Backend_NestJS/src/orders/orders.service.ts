import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CartService } from '../cart/cart.service';
import { ProductsService } from '../products/products.service';
import { PaymentsService } from '../payments/payments.service';
import { FlashSalesService } from '../flash-sales/flash-sales.service';
import { InvoicesService } from '../invoices/invoices.service';
import { SerialsService } from '../serials/serials.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus } from '../common/enums/order-status.enum';
import { PaymentStatus } from '../common/enums/payment-status.enum';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { PaymentMethod } from '../common/enums/payment-method.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { FilterUserOrdersDto } from './dto/filter-user-orders.dto';
import { OrderStatusHistory } from './entities/order-status-history.entity';
import { Invoice, InvoiceStatus, InvoiceType } from '../invoices/entities/invoice.entity';
import { InvoiceItem } from '../invoices/entities/invoice-item.entity';
import { WarehouseIssue, IssueType, IssueStatus } from '../warehouses/entities/warehouse-issue.entity';
import { WarehouseIssueItem } from '../warehouses/entities/warehouse-issue-item.entity';
import { Serial, SerialStatus } from '../serials/entities/serial.entity';
import { Payment } from '../payments/entities/payment.entity';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    @InjectRepository(OrderStatusHistory)
    private readonly orderStatusHistoryRepository: Repository<OrderStatusHistory>,
    @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,
    @InjectRepository(InvoiceItem)
    private readonly invoiceItemRepository: Repository<InvoiceItem>,
    @InjectRepository(WarehouseIssue)
    private readonly warehouseIssueRepository: Repository<WarehouseIssue>,
    @InjectRepository(WarehouseIssueItem)
    private readonly warehouseIssueItemRepository: Repository<WarehouseIssueItem>,
    @InjectRepository(Serial)
    private readonly serialRepository: Repository<Serial>,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    private readonly cartService: CartService,
    private readonly productsService: ProductsService,
    private readonly paymentsService: PaymentsService,
    private readonly flashSalesService: FlashSalesService,
    private readonly invoicesService: InvoicesService,
    private readonly serialsService: SerialsService,
    private readonly dataSource: DataSource,
    private readonly notificationsService: NotificationsService,
  ) { }

  /**
   * Lấy payment mới nhất từ payments array và gán vào payment property để backward compatible
   */
  private getLatestPayment(order: Order): void {
    if (order.payments && order.payments.length > 0) {
      // Sắp xếp theo created_at DESC và lấy payment mới nhất
      const sortedPayments = [...order.payments].sort(
        (a, b) => b.created_at.getTime() - a.created_at.getTime(),
      );
      order.payment = sortedPayments[0];
    }
  }

  /**
   * Chuyển đổi Order entity thành plain object để tránh circular reference
   */
  private serializeOrder(order: Order): any {
    return {
      order_id: order.order_id,
      user_id: order.user_id,
      status: order.status,
      order_code: order.order_code,
      payment_method: order.payment_method,
      total_amount: order.total_amount,
      shipping_address: order.shipping_address,
      recipient_name: order.recipient_name,
      phone: order.phone,
      note: order.note,
      created_at: order.created_at,
      updated_at: order.updated_at,
      items: order.items?.map(item => ({
        order_item_id: item.order_item_id,
        product: item.product,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        // Không include order property để tránh circular reference
      })) || [],
    };
  }

  private async generateOrderCode(): Promise<string> {
    // Format: ODYYYYMMDDHHMMSS + 4 random chars
    const pad = (n: number) => n.toString().padStart(2, '0');
    const now = new Date();
    const base = [
      now.getFullYear(),
      pad(now.getMonth() + 1),
      pad(now.getDate()),
      pad(now.getHours()),
      pad(now.getMinutes()),
      pad(now.getSeconds()),
    ].join('');

    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const randomSuffix = Array.from({ length: 4 }, () =>
      chars.charAt(Math.floor(Math.random() * chars.length)),
    ).join('');

    const code = `OD${base}${randomSuffix}`;

    const existed = await this.orderRepository.findOne({
      where: { order_code: code },
      select: ['order_id'],
    });
    if (existed) {
      // Rare collision; regenerate
      return this.generateOrderCode();
    }
    return code;
  }

  async create(userId: number, dto: CreateOrderDto, ipAddress?: string) {
    try {
      const cart = await this.cartService.findCart(userId);
      if (!cart.items.length) {
        throw new BadRequestException('Cart is empty');
      }

      const paymentMethod = dto.payment_method ?? PaymentMethod.COD;

      const order = this.orderRepository.create({
      user_id: userId,
      status: OrderStatus.PENDING,
      order_code: await this.generateOrderCode(),
      payment_method: paymentMethod,
      shipping_address: dto.shipping_address,
      phone: dto.phone,
      recipient_name: dto.recipient_name,
        total_amount: 0,
        note: dto.note,
      });

      const orderItems: OrderItem[] = [];
      let total = 0;

      // Kiểm tra và áp dụng giá FlashSale

      // Kiểm tra available_quantity trước khi tạo order
      for (const item of cart.items) {
        const availableQuantity = await this.productsService.getAvailableQuantity(
          item.product.product_id,
        );
        if (availableQuantity < item.quantity) {
          throw new BadRequestException(
            `Sản phẩm "${item.product.product_name}" không đủ số lượng. Có sẵn: ${availableQuantity}, yêu cầu: ${item.quantity}`,
          );
        }
      }

      // Tính toán order items và total
      for (const item of cart.items) {
        // Kiểm tra xem sản phẩm có trong FlashSale đang diễn ra không
        const activeFlashSale = await this.flashSalesService.findActiveFlashSaleProduct(
          item.product.product_id,
        );

        let unitPrice = item.product.selling_price;
        if (activeFlashSale) {
          // Sử dụng giá FlashSale
          unitPrice = activeFlashSale.flashSaleProduct.flash_sale_price;
        }

        const orderItem = this.orderItemRepository.create({
          order,
          product: item.product,
          quantity: item.quantity,
          unitPrice: unitPrice,
        });
        total += item.quantity * Number(unitPrice);
        orderItems.push(orderItem);
      }

      order.total_amount = total;

      // Sử dụng transaction để đảm bảo tính nhất quán khi reserve quantity và tạo order
      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      let savedOrder: Order;
      try {
        // Reserve quantity cho tất cả sản phẩm trong transaction
        for (const item of cart.items) {
          await this.productsService.reserveQuantity(
            item.product.product_id,
            item.quantity,
            queryRunner,
          );
        }

        // Lưu order và items trong transaction
        savedOrder = await queryRunner.manager.save(order);
        const persistedItems: OrderItem[] = [];
        for (const orderItem of orderItems) {
          orderItem.order = savedOrder;
          persistedItems.push(await queryRunner.manager.save(orderItem));
        }
        savedOrder.items = persistedItems;

        await queryRunner.commitTransaction();

        // Reload order với items sau khi commit
        const orderWithItems = await this.orderRepository.findOne({
          where: { order_id: savedOrder.order_id },
          relations: ['items', 'items.product'],
        });
        if (orderWithItems) {
          savedOrder.items = orderWithItems.items;
        }

      } catch (error) {
        await queryRunner.rollbackTransaction();
        throw error;
      } finally {
        await queryRunner.release();
      }

      // Flash Sale chỉ cần áp dụng giá, không cần tracking đơn hàng

      // Tạo payment record
      try {
        await this.paymentsService.createPaymentRecord(savedOrder, savedOrder.payment_method);
      } catch (error) {
        console.error('Error creating payment record:', error);
        console.error('Error stack:', error.stack);
        throw new InternalServerErrorException(
          `Không thể tạo payment record: ${error.message || 'Unknown error'}`,
        );
      }

      // Xử lý VNPay - tạo URL thanh toán nếu là VNPay
      if (paymentMethod === PaymentMethod.VNPAY) {
        try {
          if (!ipAddress) {
            throw new BadRequestException('IP address is required for VNPay payment');
          }
          const paymentResult = await this.paymentsService.createVNPayPaymentUrl(
            savedOrder.order_id,
            userId,
            ipAddress,
          );
          
          await this.cartService.clearCart(userId);
          await this.recordStatusChange(savedOrder.order_id, null, savedOrder.status, userId);

          // Tạo response object không có circular reference
          const orderResponse = {
            ...this.serializeOrder(savedOrder),
            paymentUrl: paymentResult.paymentUrl,
            orderCode: paymentResult.orderCode,
          };

          return orderResponse;
        } catch (error) {
          // Log chi tiết lỗi để debug
          console.error('Error creating VNPay payment URL:', error);
          console.error('Error details:', {
            message: error.message,
            stack: error.stack,
            orderId: savedOrder.order_id,
            orderCode: savedOrder.order_code,
          });
          
          // Nếu là BadRequestException (thiếu config), throw ngay
          if (error instanceof BadRequestException) {
            throw error;
          }
          
          // Nếu là lỗi khác, throw InternalServerErrorException với thông báo rõ ràng
          throw new InternalServerErrorException(
            `Đã tạo đơn hàng nhưng không thể tạo URL thanh toán VNPay: ${error.message || 'Unknown error'}. Vui lòng kiểm tra cấu hình VNPay (VNPAY_TMN_CODE, VNPAY_SECRET_KEY, VNPAY_RETURN_URL hoặc CLOUDFLARE_TUNNEL_URL).`,
          );
        }
      }

      // Đối với COD hoặc các phương thức khác
      try {
        await this.cartService.clearCart(userId);
      } catch (error) {
        console.error('Error clearing cart:', error);
        // Không throw vì order đã được tạo thành công
      }

      try {
        await this.recordStatusChange(savedOrder.order_id, null, savedOrder.status, userId);
      } catch (error) {
        console.error('Error recording status change:', error);
        // Không throw vì order đã được tạo thành công
      }

      // Tạo thông báo cho user và admin về đơn hàng mới
      try {
        await this.notificationsService.createOrderNotificationForUser(
          userId,
          savedOrder.order_id,
          savedOrder.order_code,
          savedOrder.status,
        );
        await this.notificationsService.createOrderNotificationForAdmins(
          savedOrder.order_id,
          savedOrder.order_code,
          userId,
          savedOrder.total_amount,
        );
      } catch (error) {
        console.error('Error creating order notifications:', error);
        // Không throw vì order đã được tạo thành công
      }

      // Reload order để đảm bảo có đầy đủ relations và tránh circular reference
      try {
        const finalOrder = await this.orderRepository.findOne({
          where: { order_id: savedOrder.order_id },
          relations: ['items', 'items.product'],
          // Không load payment relation để tránh circular reference
        });

        if (finalOrder) {
          return this.serializeOrder(finalOrder);
        }

        // Fallback nếu không reload được
        return this.serializeOrder(savedOrder);
      } catch (error) {
        console.error('Error reloading order:', error);
        // Nếu reload thất bại, trả về savedOrder nhưng loại bỏ các relations có thể gây circular reference
        return this.serializeOrder(savedOrder);
      }
    } catch (error) {
      console.error('Error in create order:', error);
      console.error('Error stack:', error.stack);
      // Re-throw để exception filter xử lý
      throw error;
    }
  }

  findAll(pagination: PaginationQueryDto = new PaginationQueryDto()) {
    const { page = 1, limit = 20 } = pagination;
    return this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.user', 'user')
      .leftJoinAndSelect('order.items', 'items')
      .leftJoinAndSelect('items.product', 'product')
      .leftJoinAndSelect('order.payments', 'payments')
      .leftJoinAndSelect('order.invoice', 'invoice')
      .orderBy('order.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount()
      .then(([items, total]) => {
        // Lấy payment mới nhất cho mỗi order
        items.forEach((order) => this.getLatestPayment(order));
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
      });
  }

  findByUser(userId: number, filter: FilterUserOrdersDto = new FilterUserOrdersDto()) {
    const { page = 1, limit = 20, status } = filter;
    const queryBuilder = this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.items', 'items')
      .leftJoinAndSelect('items.product', 'product')
      .leftJoinAndSelect('product.images', 'productImages')
      .leftJoinAndSelect('order.payments', 'payments')
      .where('order.user_id = :userId', { userId });

    // Filter by status
    if (status) {
      queryBuilder.andWhere('order.status = :status', { status });
    }

    return queryBuilder
      .orderBy('order.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount()
      .then(([items, total]) => {
        // Lấy payment mới nhất cho mỗi order
        items.forEach((order) => this.getLatestPayment(order));
        
        // Format response để thêm main_image vào mỗi product
        const formattedItems = items.map((order) => ({
          ...order,
          items: order.items?.map((item) => ({
            ...item,
            product: item.product
              ? {
                  ...item.product,
                  main_image: item.product.images?.find((img) => img.is_primary)?.image_url || 
                              item.product.images?.[0]?.image_url || 
                              null,
                }
              : null,
          })) || [],
        }));

        return {
          success: true,
          data: {
            items: formattedItems,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
          },
        };
      });
  }

  async findOne(orderId: number, userId?: number, role?: UserRole) {
    const order = await this.orderRepository.findOne({
      where: { order_id: orderId },
      relations: ['user', 'items', 'items.product', 'payments', 'invoice'],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (userId && role !== UserRole.ADMIN && order.user.user_id !== userId) {
      throw new ForbiddenException();
    }
    // Lấy payment mới nhất và gán vào payment property để backward compatible
    this.getLatestPayment(order);
    return order;
  }

  /**
   * Xác nhận đơn hàng (PENDING → PROCESSING)
   * Tự động tạo Invoice (ISSUED) với product_id + quantity
   */
  async confirmOrder(orderId: number, changedByUserId?: number, note?: string | null) {
    console.log('[DEBUG] confirmOrder - START');
    console.log('[DEBUG] orderId:', orderId);
    
    const order = await this.findOne(orderId);
    console.log('[DEBUG] order found:', { order_id: order.order_id, status: order.status });
    
    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        `Chỉ có thể xác nhận đơn hàng ở trạng thái PENDING. Trạng thái hiện tại: ${order.status}`,
      );
    }
  
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
  
    try {
      // Kiểm tra xem đã có Invoice cho order này chưa
      const existingInvoice = await queryRunner.manager.findOne(Invoice, {
        where: { order_id: orderId },
      });
      
      console.log('[DEBUG] existingInvoice check:', existingInvoice ? { invoice_id: existingInvoice.invoice_id, order_id: existingInvoice.order_id } : 'null');
      
      let createdInvoiceId: number | null = null;
      
      if (!existingInvoice) {
        // Kiểm tra payment status để quyết định invoice status
        // Nếu VNPAY đã thanh toán (SUCCESS) thì invoice status = PAID, ngược lại = ISSUED
        let invoiceStatus = InvoiceStatus.ISSUED;
        if (order.payment_method === PaymentMethod.VNPAY) {
          // Lấy payment mới nhất
          const latestPayment = order.payments && order.payments.length > 0
            ? order.payments.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())[0]
            : order.payment; // Fallback cho backward compatibility
          
          if (latestPayment && latestPayment.status === PaymentStatus.SUCCESS) {
            invoiceStatus = InvoiceStatus.PAID;
            console.log('[DEBUG] VNPay payment is SUCCESS, setting invoice status to PAID');
          }
        }
        
        // Sử dụng helper method từ InvoicesService để tạo invoice
        // Method này đã xử lý tất cả logic tạo invoice và đảm bảo order_id được lưu
        console.log('[DEBUG] Creating invoice using InvoicesService helper...');
        const savedInvoice = await this.invoicesService.createInvoiceFromOrderInTransaction(
          queryRunner.manager,
          orderId,
          {
            tax_rate: 0, // Hiện tại mặc định không thuế
            notes: order.note || undefined,
            invoice_status: invoiceStatus, // Set invoice status dựa trên payment status
          },
        );
        createdInvoiceId = savedInvoice.invoice_id;
        console.log('[DEBUG] Invoice created:', {
          invoice_id: savedInvoice.invoice_id,
          order_id: savedInvoice.order_id,
          invoice_code: savedInvoice.invoice_code,
          status: savedInvoice.status,
        });
      }
  
      // Cập nhật trạng thái order: PENDING → PROCESSING
      order.status = OrderStatus.PROCESSING;
      const savedOrder = await queryRunner.manager.save(order);
  
      // Ghi lịch sử thay đổi trạng thái
      const history = queryRunner.manager.create(OrderStatusHistory, {
        order_id: orderId,
        from_status: OrderStatus.PENDING,
        to_status: OrderStatus.PROCESSING,
        changed_by_user_id: changedByUserId,
        note: note,
      });
      await queryRunner.manager.save(history);
  
      console.log('[DEBUG] Before commit - checking invoice from database...');
      
      // Query bằng invoice_id nếu có, hoặc query bằng order_id
      let invoiceBeforeCommit: Invoice | null = null;
      
      if (createdInvoiceId) {
        // Query bằng invoice_id đã tạo
        invoiceBeforeCommit = await queryRunner.manager.findOne(Invoice, {
          where: { invoice_id: createdInvoiceId },
          select: ['invoice_id', 'order_id', 'invoice_code'],
        });
        console.log('[DEBUG] Found invoice by invoice_id:', invoiceBeforeCommit);
      }
      
      // Nếu không tìm thấy, thử query bằng order_id
      if (!invoiceBeforeCommit) {
        invoiceBeforeCommit = await queryRunner.manager.findOne(Invoice, {
          where: { order_id: orderId },
          select: ['invoice_id', 'order_id', 'invoice_code'],
        });
        console.log('[DEBUG] Found invoice by order_id:', invoiceBeforeCommit);
      }
      
      // Nếu tìm thấy invoice nhưng order_id null, update lại
      if (invoiceBeforeCommit && !invoiceBeforeCommit.order_id) {
        console.log('[DEBUG] invoiceBeforeCommit.order_id is null, updating with raw query...');
        const updateResult = await queryRunner.manager.query(
          `UPDATE invoices SET order_id = ? WHERE invoice_id = ?`,
          [orderId, invoiceBeforeCommit.invoice_id],
        );
        console.log('[DEBUG] Update result:', updateResult);
        
        // Reload để verify
        const reloaded = await queryRunner.manager.findOne(Invoice, {
          where: { invoice_id: invoiceBeforeCommit.invoice_id },
          select: ['invoice_id', 'order_id'],
        });
        console.log('[DEBUG] Reloaded after update:', reloaded);
      }
  
      await queryRunner.commitTransaction();
      
      console.log('[DEBUG] After commit - checking invoice from database...');
      const invoiceAfterCommit = await this.invoiceRepository.findOne({
        where: { order_id: orderId },
        select: ['invoice_id', 'order_id', 'invoice_code'],
      });
      console.log('[DEBUG] invoiceAfterCommit:', invoiceAfterCommit);
      
      // Nếu sau khi commit vẫn null, update lại một lần nữa (ngoài transaction)
      if (invoiceAfterCommit && !invoiceAfterCommit.order_id) {
        console.log('[DEBUG] invoiceAfterCommit.order_id is still null, updating again...');
        await this.invoiceRepository.query(
          `UPDATE invoices SET order_id = ? WHERE invoice_id = ?`,
          [orderId, invoiceAfterCommit.invoice_id],
        );
        console.log('[DEBUG] Updated order_id after commit');
      }
      
      // Tạo thông báo cho user về việc xác nhận đơn hàng
      try {
        await this.notificationsService.createOrderNotificationForUser(
          order.user_id,
          orderId,
          order.order_code,
          OrderStatus.PROCESSING,
        );
      } catch (error) {
        console.error('Error creating order confirmation notification:', error);
        // Không throw để không ảnh hưởng đến flow chính
      }
      
      console.log('[DEBUG] confirmOrder - END');
  
      return savedOrder;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Hoàn tất đơn hàng (SHIPPING → COMPLETED)
   * COD: Serial EXPORTED → SOLD, Invoice ISSUED → PAID
   * VNPay: Invoice ISSUED → PAID (Serial đã SOLD ở bước xuất kho)
   * Kích hoạt warranty cho tất cả serials
   */
  async completeOrder(orderId: number, changedByUserId?: number, note?: string | null) {
    const order = await this.findOne(orderId);
    
    if (order.status !== OrderStatus.SHIPPING) {
      throw new BadRequestException(
        `Chỉ có thể hoàn tất đơn hàng ở trạng thái SHIPPING. Trạng thái hiện tại: ${order.status}`,
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Kiểm tra Order có Invoice chưa
      const invoice = await queryRunner.manager.findOne(Invoice, {
        where: { order_id: orderId },
      });

      if (!invoice) {
        throw new BadRequestException(
          'Order phải có Invoice trước khi hoàn tất.',
        );
      }

      // Tìm WarehouseIssue liên quan đến Invoice này
      const warehouseIssue = await queryRunner.manager.findOne(WarehouseIssue, {
        where: { invoice_id: invoice.invoice_id },
        relations: ['items'],
      });

      if (!warehouseIssue || !warehouseIssue.items || warehouseIssue.items.length === 0) {
        throw new BadRequestException(
          'Invoice phải có WarehouseIssue (phiếu xuất) trước khi hoàn tất đơn hàng.',
        );
      }

      // Lấy serials từ WarehouseIssue items
      const serialIds = warehouseIssue.items.map((item) => item.serial_id);
      const serials = await queryRunner.manager.find(Serial, {
        where: { serial_id: In(serialIds) },
      });

      if (serials.length !== serialIds.length) {
        const foundIds = serials.map((s) => s.serial_id);
        const missingIds = serialIds.filter((id) => !foundIds.includes(id));
        throw new NotFoundException(
          `Các serial IDs sau không tồn tại: ${missingIds.join(', ')}`,
        );
      }

      // Chuyển serials: EXPORTED → SOLD (chỉ cho COD, VNPay đã SOLD rồi)
      if (order.payment_method === PaymentMethod.COD) {
        // COD: EXPORTED → SOLD
        for (const serial of serials) {
          if (serial.status === SerialStatus.EXPORTED) {
            serial.status = SerialStatus.SOLD;
            await queryRunner.manager.save(serial);
          } else if (serial.status !== SerialStatus.SOLD) {
            console.warn(
              `Serial ${serial.serial_number} (ID: ${serial.serial_id}) không ở trạng thái EXPORTED khi hoàn tất Order COD. Trạng thái hiện tại: ${serial.status}`,
            );
          }
        }
      } else if (order.payment_method === PaymentMethod.VNPAY) {
        // VNPay: Đã SOLD ở bước xuất kho, chỉ cần kiểm tra
        for (const serial of serials) {
          if (serial.status !== SerialStatus.SOLD) {
            console.warn(
              `Serial ${serial.serial_number} (ID: ${serial.serial_id}) không ở trạng thái SOLD khi hoàn tất Order VNPay. Trạng thái hiện tại: ${serial.status}`,
            );
          }
        }
      }

      // Cập nhật Invoice status → PAID (nếu chưa PAID)
      if (invoice.status !== InvoiceStatus.PAID) {
        invoice.status = InvoiceStatus.PAID;
        await queryRunner.manager.save(invoice);
      }

      // Cập nhật Payment status → SUCCESS cho COD (khi hoàn tất đơn hàng)
      if (order.payment_method === PaymentMethod.COD) {
        // Lấy payment mới nhất
        let latestPayment = order.payments && order.payments.length > 0
          ? order.payments.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())[0]
          : order.payment; // Fallback cho backward compatibility

        if (!latestPayment) {
          // Nếu chưa load payment, query lại payment mới nhất
          const payments = await queryRunner.manager
            .createQueryBuilder(Payment, 'payment')
            .where('payment.order_id = :orderId', { orderId })
            .orderBy('payment.created_at', 'DESC')
            .getOne();
          
          latestPayment = payments || undefined;
        }

        if (latestPayment && latestPayment.status !== PaymentStatus.SUCCESS) {
          latestPayment.status = PaymentStatus.SUCCESS;
          await queryRunner.manager.save(latestPayment);
          console.log('[DEBUG] Updated COD payment status to SUCCESS');
        } else if (!latestPayment) {
          console.warn('[WARN] Payment not found for COD order:', orderId);
        }
      }

      // Giảm reserved_quantity vì sản phẩm đã được bán (không còn reserved nữa)
      if (order.items && order.items.length > 0) {
        for (const item of order.items) {
          await this.productsService.unreserveQuantity(
            item.product.product_id,
            item.quantity,
            queryRunner,
          );
        }
      }

      // Cập nhật trạng thái order: SHIPPING → COMPLETED
      order.status = OrderStatus.COMPLETED;
      const saved = await queryRunner.manager.save(order);

      // Ghi order_status_history
      const history = queryRunner.manager.create(OrderStatusHistory, {
        order_id: orderId,
        from_status: OrderStatus.SHIPPING,
        to_status: OrderStatus.COMPLETED,
        changed_by_user_id: changedByUserId,
        note: note,
      });
      await queryRunner.manager.save(history);

      await queryRunner.commitTransaction();

      // Tạo thông báo cho user về việc hoàn tất đơn hàng
      try {
        await this.notificationsService.createOrderNotificationForUser(
          order.user_id,
          orderId,
          order.order_code,
          OrderStatus.COMPLETED,
        );
      } catch (error) {
        console.error('Error creating order completion notification:', error);
        // Không throw để không ảnh hưởng đến flow chính
      }

      // Sync stock quantity và sold_count sau khi commit
      const uniqueProductIds = [
        ...new Set(serials.map((s) => s.product_id)),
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

      // Kiểm tra payment status trước khi kích hoạt bảo hành
      // Lấy payment mới nhất để kiểm tra status
      let latestPayment = order.payments && order.payments.length > 0
        ? order.payments.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())[0]
        : order.payment; // Fallback cho backward compatibility

      if (!latestPayment) {
        // Nếu chưa load payment, query lại payment mới nhất
        const payments = await this.paymentRepository
          .createQueryBuilder('payment')
          .where('payment.order_id = :orderId', { orderId })
          .orderBy('payment.created_at', 'DESC')
          .getOne();
        
        latestPayment = payments || undefined;
      }

      // Chỉ kích hoạt bảo hành khi payment status = SUCCESS
      if (!latestPayment) {
        console.warn(
          `[completeOrder] Payment not found for order ${orderId}, skipping warranty activation`,
        );
      } else if (latestPayment.status !== PaymentStatus.SUCCESS) {
        console.warn(
          `[completeOrder] Payment status is ${latestPayment.status}, not SUCCESS. Skipping warranty activation for order ${orderId}`,
        );
      } else {
        // Kích hoạt bảo hành cho tất cả serials (sau khi commit transaction)
        console.log(
          `[completeOrder] Payment status is SUCCESS, activating warranty for ${serials.length} serials in order ${orderId}`,
        );
        
        for (const serial of serials) {
          try {
            // Kiểm tra serial status trước khi kích hoạt
            if (serial.status !== SerialStatus.SOLD) {
              console.warn(
                `[completeOrder] Serial ${serial.serial_number} (ID: ${serial.serial_id}) is not SOLD (status: ${serial.status}), skipping warranty activation`,
              );
              continue;
            }

            console.log(
              `[completeOrder] Activating warranty for serial ${serial.serial_number} (ID: ${serial.serial_id})`,
            );
            
            await this.serialsService.activateWarranty(
              serial.serial_id,
              invoice.invoice_date, // sold_at = invoice_date
            );
            
            console.log(
              `[completeOrder] Successfully activated warranty for serial ${serial.serial_number} (ID: ${serial.serial_id})`,
            );
          } catch (error) {
            console.error(
              `[completeOrder] Failed to activate warranty for serial ${serial.serial_number} (ID: ${serial.serial_id}):`,
              error.message || error,
            );
            // Log thêm thông tin để debug
            if (error.stack) {
              console.error(`[completeOrder] Error stack:`, error.stack);
            }
          }
        }
      }

      return saved;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * @deprecated Sử dụng confirmOrder() và completeOrder() thay thế
   */
  

  async getStatusHistory(orderId: number, userId?: number, role?: UserRole) {
    // ensure access rights
    const order = await this.findOne(orderId, userId, role);
    const history = await this.orderStatusHistoryRepository.find({
      where: { order_id: order.order_id },
      relations: ['changed_by_user'],
      order: { created_at: 'ASC' },
    });
    
    // Format response để trả về tên người thay đổi
    return history.map((item) => ({
      order_status_history_id: item.order_status_history_id,
      order_id: item.order_id,
      from_status: item.from_status,
      to_status: item.to_status,
      changed_by_user_id: item.changed_by_user_id,
      changed_by_user_name: item.changed_by_user?.full_name || null,
      note: item.note,
      created_at: item.created_at,
    }));
  }

  async cancelOrder(
    orderId: number,
    userId: number,
    role: UserRole,
    reason: string,
  ) {
    const order = await this.findOne(
      orderId,
      role === UserRole.ADMIN ? undefined : userId,
      role,
    );
    
    // Kiểm tra quyền hủy đơn hàng
    // USER chỉ hủy được PENDING/PROCESSING
    // ADMIN có thể hủy PENDING/PROCESSING/SHIPPING
    const allowedStatusesForUser = [OrderStatus.PENDING, OrderStatus.PROCESSING];
    const allowedStatusesForAdmin = [
      OrderStatus.PENDING,
      OrderStatus.PROCESSING,
      OrderStatus.SHIPPING,
    ];
    
    const allowedStatuses =
      role === UserRole.ADMIN ? allowedStatusesForAdmin : allowedStatusesForUser;
    
    if (!allowedStatuses.includes(order.status)) {
      throw new BadRequestException(
        role === UserRole.ADMIN
          ? `Chỉ có thể hủy đơn hàng ở trạng thái PENDING, PROCESSING hoặc SHIPPING. Trạng thái hiện tại: ${order.status}`
          : `Chỉ có thể hủy đơn hàng ở trạng thái PENDING hoặc PROCESSING. Trạng thái hiện tại: ${order.status}`,
      );
    }

    const previous = order.status;
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Cập nhật trạng thái order
      order.cancel_reason = reason;
      order.status = OrderStatus.CANCELLED;
      const savedOrder = await queryRunner.manager.save(order);

      // Cập nhật payment status
      // VNPAY -> REFUNDED (chỉ khi PaymentStatus = SUCCESS), COD -> giữ nguyên PENDING
      // Query payment mới nhất từ transaction manager bằng order_id
      const payment = await queryRunner.manager
        .createQueryBuilder(Payment, 'payment')
        .where('payment.order_id = :orderId', { orderId })
        .orderBy('payment.created_at', 'DESC')
        .getOne();
      
      if (payment && order.payment_method === PaymentMethod.VNPAY) {
        // Chỉ đổi PaymentStatus thành REFUNDED khi PaymentStatus hiện tại là SUCCESS
        if (payment.status === PaymentStatus.SUCCESS) {
          payment.status = PaymentStatus.REFUNDED;
          await queryRunner.manager.save(payment);
        }
      }
      // COD giữ nguyên PENDING, không cần cập nhật

      // Unreserve quantity cho tất cả sản phẩm trong order
      if (order.items && order.items.length > 0) {
        for (const item of order.items) {
          await this.productsService.unreserveQuantity(
            item.product.product_id,
            item.quantity,
            queryRunner,
          );
        }
      }

      // Cập nhật invoice status -> CANCELLED
      const invoice = await queryRunner.manager.findOne(Invoice, {
        where: { order_id: orderId },
      });

      if (invoice && invoice.status !== InvoiceStatus.CANCELLED) {
        invoice.status = InvoiceStatus.CANCELLED;
        await queryRunner.manager.save(invoice);
      }

      // Nếu là ADMIN và có phiếu xuất kho, cập nhật serials status -> RETURNED
      if (role === UserRole.ADMIN && invoice) {
        const warehouseIssue = await queryRunner.manager.findOne(WarehouseIssue, {
          where: { invoice_id: invoice.invoice_id },
          relations: ['items'],
        });

        if (warehouseIssue && warehouseIssue.items && warehouseIssue.items.length > 0) {
          // Lấy tất cả serial_id từ warehouse issue items
          const serialIds = warehouseIssue.items.map((item) => item.serial_id);
          
          if (serialIds.length > 0) {
            // Cập nhật status của tất cả serials thành RETURNED
            const serials = await queryRunner.manager.find(Serial, {
              where: { serial_id: In(serialIds) },
            });

            for (const serial of serials) {
              serial.status = SerialStatus.RETURNED;
              await queryRunner.manager.save(serial);
            }
          }
        }
      }

      // Ghi lịch sử thay đổi trạng thái
      const history = queryRunner.manager.create(OrderStatusHistory, {
        order_id: orderId,
        from_status: previous,
        to_status: OrderStatus.CANCELLED,
        changed_by_user_id: userId,
        note: reason,
      });
      await queryRunner.manager.save(history);

      await queryRunner.commitTransaction();

      // Tạo thông báo cho bên còn lại về việc hủy đơn hàng
      // Nếu user hủy -> gửi thông báo cho admin
      // Nếu admin hủy -> gửi thông báo cho user
      try {
        if (role === UserRole.ADMIN) {
          // Admin hủy -> gửi thông báo cho user
          await this.notificationsService.createOrderCancellationNotificationForUser(
            order.user_id,
            orderId,
            order.order_code,
            reason,
          );
        } else {
          // User hủy -> gửi thông báo cho admin
          await this.notificationsService.createOrderCancellationNotificationForAdmins(
            orderId,
            order.order_code,
            reason,
          );
        }
      } catch (error) {
        console.error('Error creating order cancellation notifications:', error);
        // Không throw để không ảnh hưởng đến flow chính
      }

      // Flash Sale không cần tracking đơn hàng, chỉ cần áp dụng giá

      return savedOrder;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Thay đổi phương thức thanh toán của order
   * Tạo payment record mới, không xóa payment record cũ
   */
  async updatePaymentMethod(
    orderId: number,
    newPaymentMethod: PaymentMethod,
    userId: number,
    role: UserRole,
  ) {
    const order = await this.findOne(orderId, role === UserRole.ADMIN ? undefined : userId, role);

    // Kiểm tra nếu payment method không thay đổi
    if (order.payment_method === newPaymentMethod) {
      throw new BadRequestException(
        `Phương thức thanh toán hiện tại đã là ${newPaymentMethod}`,
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Cập nhật payment_method trong order
      order.payment_method = newPaymentMethod;
      await queryRunner.manager.save(order);

      // Tạo payment record mới (không xóa payment record cũ)
      const orderRef = queryRunner.manager.create(Order, { order_id: orderId });
      const newPayment = queryRunner.manager.create(Payment, {
        order: orderRef,
        method: newPaymentMethod,
        status:
          newPaymentMethod === PaymentMethod.COD
            ? PaymentStatus.PENDING
            : newPaymentMethod === PaymentMethod.VNPAY
              ? PaymentStatus.PENDING
              : PaymentStatus.SUCCESS,
        amount: order.total_amount,
      });
      await queryRunner.manager.save(newPayment);

      await queryRunner.commitTransaction();

      // Reload order với payments relation và lấy payment mới nhất
      const updatedOrder = await this.orderRepository.findOne({
        where: { order_id: orderId },
        relations: ['items', 'items.product', 'payments', 'user', 'flash_sale_orders', 'invoice'],
      });

      if (updatedOrder) {
        this.getLatestPayment(updatedOrder);
        return updatedOrder;
      }

      return order;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private assertValidTransition(current: OrderStatus, next: OrderStatus) {
    const allowed: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
      [OrderStatus.PROCESSING]: [OrderStatus.SHIPPING, OrderStatus.CANCELLED],
      [OrderStatus.SHIPPING]: [OrderStatus.COMPLETED],
      [OrderStatus.COMPLETED]: [],
      [OrderStatus.CANCELLED]: [],
    };
    if (!allowed[current].includes(next)) {
      throw new BadRequestException('Invalid status transition');
    }
  }

  private async recordStatusChange(
    order_id: number,
    from_status: OrderStatus | null,
    to_status: OrderStatus,
    changed_by_user_id?: number,
    note?: string | null,
  ) {
    const history = this.orderStatusHistoryRepository.create({
      order_id: order_id,
      from_status: from_status,
      to_status: to_status,
      changed_by_user_id: changed_by_user_id,
      note: note,
    });
    await this.orderStatusHistoryRepository.save(history);
  }
}
