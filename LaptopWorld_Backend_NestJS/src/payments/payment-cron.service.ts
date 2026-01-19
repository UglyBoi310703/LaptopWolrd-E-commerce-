import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, DataSource } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Payment } from './entities/payment.entity';
import { Order } from '../orders/entities/order.entity';
import { PaymentMethod } from '../common/enums/payment-method.enum';
import { PaymentStatus } from '../common/enums/payment-status.enum';
import { OrderStatus } from '../common/enums/order-status.enum';
import { OrderStatusHistory } from '../orders/entities/order-status-history.entity';
import { ProductsService } from '../products/products.service';
import { Invoice, InvoiceStatus } from '../invoices/entities/invoice.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';

@Injectable()
export class PaymentCronService {
  private readonly logger = new Logger(PaymentCronService.name);

  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderStatusHistory)
    private readonly orderStatusHistoryRepository: Repository<OrderStatusHistory>,
    @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,
    private readonly productsService: ProductsService,
    private readonly dataSource: DataSource,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Kiểm tra và hủy các đơn hàng VNPay đã quá 15 phút chưa thanh toán
   * Chạy mỗi phút
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async cancelExpiredVNPayOrders() {
    this.logger.log('Bắt đầu kiểm tra các đơn hàng VNPay quá 15 phút...');

    try {
      // Tính thời điểm 15 phút trước
      const fifteenMinutesAgo = new Date();
      fifteenMinutesAgo.setMinutes(fifteenMinutesAgo.getMinutes() - 15);

      // Tìm các payment VNPay đang PENDING và được tạo hơn 15 phút trước
      const expiredPayments = await this.paymentRepository.find({
        where: {
          method: PaymentMethod.VNPAY,
          status: PaymentStatus.PENDING,
          created_at: LessThan(fifteenMinutesAgo),
        },
        relations: ['order', 'order.items', 'order.items.product'],
      });

      if (expiredPayments.length === 0) {
        this.logger.log('Không có đơn hàng VNPay nào quá 15 phút cần hủy');
        return;
      }

      this.logger.log(`Tìm thấy ${expiredPayments.length} đơn hàng VNPay quá 15 phút cần hủy`);

      // Xử lý từng payment
      for (const payment of expiredPayments) {
        const order = payment.order;

        // Chỉ xử lý nếu order đang ở trạng thái PENDING
        if (order.status !== OrderStatus.PENDING) {
          this.logger.warn(
            `Đơn hàng ${order.order_code} không ở trạng thái PENDING (${order.status}), bỏ qua`,
          );
          continue;
        }

        await this.cancelExpiredOrder(payment, order);
      }

      this.logger.log(`Hoàn thành xử lý ${expiredPayments.length} đơn hàng VNPay quá hạn`);
    } catch (error) {
      this.logger.error('Lỗi khi xử lý hủy đơn hàng VNPay quá hạn:', error);
    }
  }

  /**
   * Hủy một đơn hàng đã quá hạn
   */
  private async cancelExpiredOrder(payment: Payment, order: Order) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      this.logger.log(`Đang hủy đơn hàng ${order.order_code} (order_id: ${order.order_id})`);

      const previousStatus = order.status;
      const cancelReason = 'Timeout - Quá 15 phút chưa thanh toán VNPay';

      // 1. Cập nhật payment status = FAILED
      payment.status = PaymentStatus.FAILED;
      await queryRunner.manager.save(payment);

      // 2. Cập nhật order status = CANCELLED
      order.status = OrderStatus.CANCELLED;
      order.cancel_reason = cancelReason;
      await queryRunner.manager.save(order);

      // 3. Unreserve quantity cho tất cả sản phẩm trong order
      if (order.items && order.items.length > 0) {
        for (const item of order.items) {
          await this.productsService.unreserveQuantity(
            item.product.product_id,
            item.quantity,
            queryRunner,
          );
        }
      }

      // 4. Cập nhật invoice status -> CANCELLED nếu có
      const invoice = await queryRunner.manager.findOne(Invoice, {
        where: { order_id: order.order_id },
      });

      if (invoice && invoice.status !== InvoiceStatus.CANCELLED) {
        invoice.status = InvoiceStatus.CANCELLED;
        await queryRunner.manager.save(invoice);
      }

      // 5. Ghi lịch sử thay đổi trạng thái
      const history = queryRunner.manager.create(OrderStatusHistory, {
        order_id: order.order_id,
        from_status: previousStatus,
        to_status: OrderStatus.CANCELLED,
        changed_by_user_id: null, // Tự động hủy bởi system
        note: cancelReason,
      });
      await queryRunner.manager.save(history);

      await queryRunner.commitTransaction();

      this.logger.log(
        `Đã hủy thành công đơn hàng ${order.order_code} (order_id: ${order.order_id})`,
      );

      // Gửi thông báo real-time cho user
      try {
        await this.notificationsService.create(
          order.user_id,
          'Đơn hàng đã bị hủy',
          `Đơn hàng ${order.order_code} của bạn đã bị hủy do quá 15 phút chưa thanh toán qua VNPay.`,
          NotificationType.ORDER,
          order.order_id,
          `/orders/${order.order_id}`,
        );
        this.logger.log(`Đã gửi thông báo cho user ${order.user_id} về đơn hàng ${order.order_code}`);
      } catch (error) {
        this.logger.error(`Lỗi khi gửi thông báo cho user ${order.user_id}:`, error);
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Lỗi khi hủy đơn hàng ${order.order_code} (order_id: ${order.order_id}):`,
        error,
      );
    } finally {
      await queryRunner.release();
    }
  }
}

