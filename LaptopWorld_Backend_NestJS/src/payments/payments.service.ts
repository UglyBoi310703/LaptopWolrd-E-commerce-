import { Injectable, NotFoundException, BadRequestException, forwardRef, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Payment } from './entities/payment.entity';
import { PaymentMethod } from '../common/enums/payment-method.enum';
import { PaymentStatus } from '../common/enums/payment-status.enum';
import { Order } from '../orders/entities/order.entity';
import { VNPayService } from './vnpay.service';
import { OrderStatus } from '../common/enums/order-status.enum';
import { ProductsService } from '../products/products.service';
import { ConfigService } from '@nestjs/config';
import { InvoicesService } from '../invoices/invoices.service';
import { Invoice, InvoiceStatus } from '../invoices/entities/invoice.entity';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    private readonly vnpayService: VNPayService,
    private readonly configService: ConfigService,
    private readonly productsService: ProductsService,
    @Inject(forwardRef(() => InvoicesService))
    private readonly invoicesService: InvoicesService,
    private readonly dataSource: DataSource,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createPaymentRecord(order: Order, method: PaymentMethod) {
    // Đảm bảo order có order_id
    if (!order.order_id) {
      throw new Error('Order must have order_id before creating payment record');
    }

    const paymentStatus =
      method === PaymentMethod.COD
        ? PaymentStatus.PENDING
        : method === PaymentMethod.VNPAY
          ? PaymentStatus.PENDING
          : PaymentStatus.SUCCESS;

    // Với ManyToOne relationship, TypeORM sẽ tự động map order_id từ JoinColumn
    // Tạo payment với order reference - đảm bảo order có order_id
    const payment = this.paymentRepository.create({
      order: { order_id: order.order_id } as Order, // Chỉ cần order_id, TypeORM sẽ map
      method,
      status: paymentStatus,
      amount: order.total_amount,
    });

    // Save payment
    const savedPayment = await this.paymentRepository.save(payment);

    // Verify payment được tạo thành công và có order_id
    if (!savedPayment) {
      throw new Error('Failed to create payment record');
    }

    // Log để debug
    console.log('[Payment] Created payment record:', {
      paymentId: savedPayment.id,
      orderId: savedPayment.order?.order_id || 'missing',
      method: savedPayment.method,
      status: savedPayment.status,
    });

    return savedPayment;
  }

  findAll() {
    return this.paymentRepository.find({
      relations: ['order', 'order.user'],
    });
  }

  async updateStatus(paymentId: string, status: PaymentStatus, transactionId?: string) {
    const payment = await this.paymentRepository.findOne({
      where: { id: paymentId },
      relations: ['order', 'order.items', 'order.items.product'],
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    const previousStatus = payment.status;
    payment.status = status;
    payment.transactionId = transactionId;
    const saved = await this.paymentRepository.save(payment);

    // Khi thanh toán chuyển sang SUCCESS và đơn hàng đã COMPLETED
    // sold_count được tính tự động từ serials có status SOLD
    // Không cần tăng sold_count ở đây nữa

    return saved;
  }

  /**
   * Tạo URL thanh toán VNPay cho đơn hàng
   * Backend tự lấy tất cả thông tin từ order_id
   */
  async createVNPayPaymentUrl(
    order_id: number,
    userId: number,
    ipAddress: string,
  ) {
    const order = await this.orderRepository.findOne({
      where: { order_id: order_id, user_id: userId },
      relations: ['payments'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.payment_method !== PaymentMethod.VNPAY) {
      throw new BadRequestException('Order is not using VNPay payment method');
    }

    // Lấy payment mới nhất
    const latestPayment = order.payments && order.payments.length > 0
      ? order.payments.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())[0]
      : null;

    if (latestPayment && latestPayment.status === PaymentStatus.SUCCESS) {
      throw new BadRequestException('Order has already been paid');
    }

    // ✅ CRITICAL: vnp_OrderInfo must be Vietnamese without diacritics and no special characters
    // Format: "Thanh toan don hang" (no accents, no special chars)
    const orderInfo = `Thanh toan don hang ${order.order_code}`;
    
    // Backend tự lấy returnUrl từ config, không cần frontend truyền
    const paymentUrl = this.vnpayService.createPaymentUrl(
      order.order_id.toString(),
      order.order_code,
      Number(order.total_amount),
      orderInfo,
      ipAddress,
    );

    return {
      paymentUrl,
      orderCode: order.order_code,
    };
  }

  /**
   * Xử lý IPN callback từ VNPay
   */
  async handleVNPayIpn(params: any, rawUrl?: string) {
    try {
      const result = this.vnpayService.verifyCallback(params, rawUrl);

      // Tìm đơn hàng theo order code
      const order = await this.orderRepository.findOne({
        where: { order_code: result.orderCode },
        relations: ['payments'],
      });

      if (!order) {
        return {
          RspCode: '01',
          Message: 'Order not found',
        };
      }

      // Kiểm tra số tiền
      if (Number(order.total_amount) !== result.amount) {
        return {
          RspCode: '04',
          Message: 'Invalid amount',
        };
      }

      // Cập nhật trạng thái thanh toán
      if (result.isValid && result.isSuccess) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
          // Lưu trạng thái ban đầu để kiểm tra xem có thay đổi không
          const previousStatus = order.status;
          let statusChanged = false;

          // Lấy payment mới nhất và cập nhật trạng thái thành SUCCESS
          const latestPayment = order.payments && order.payments.length > 0
            ? order.payments.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())[0]
            : null;

          if (latestPayment) {
            latestPayment.status = PaymentStatus.SUCCESS;
            latestPayment.transactionId = result.transactionNo;
            await queryRunner.manager.save(latestPayment);
          }

          // Cập nhật trạng thái đơn hàng nếu đang ở PENDING
          if (order.status === OrderStatus.PENDING) {
            order.status = OrderStatus.PROCESSING;
            await queryRunner.manager.save(order);
            statusChanged = true;

            // Tự động tạo invoice với status PAID khi VNPay thanh toán thành công
            const existingInvoice = await queryRunner.manager.findOne(Invoice, {
              where: { order_id: order.order_id },
            });

            if (!existingInvoice) {
              console.log('[VNPay IPN] Creating invoice with PAID status...');
              await this.invoicesService.createInvoiceFromOrderInTransaction(
                queryRunner.manager,
                order.order_id,
                {
                  tax_rate: 0,
                  invoice_status: InvoiceStatus.PAID, // VNPay đã thanh toán → invoice PAID
                  notes: order.note || undefined,
                },
              );
              console.log('[VNPay IPN] Invoice created with PAID status');
            }
          }

          await queryRunner.commitTransaction();

          // Chỉ gửi thông báo khi trạng thái đơn hàng thực sự thay đổi từ PENDING sang PROCESSING
          if (statusChanged && previousStatus === OrderStatus.PENDING) {
            try {
              // Thông báo cho admin về thanh toán thành công
              await this.notificationsService.createOrderPaymentSuccessNotificationForAdmins(
                order.order_id,
                order.order_code,
                order.user_id,
                order.total_amount,
              );
              
              // Thông báo cho user về thanh toán thành công
              await this.notificationsService.createOrderNotificationForUser(
                order.user_id,
                order.order_id,
                order.order_code,
                OrderStatus.PROCESSING,
              );
            } catch (error) {
              // Log lỗi nhưng không throw để không ảnh hưởng đến flow chính
              console.error('[VNPay IPN] Error sending notifications:', error);
            }
          }

          return {
            RspCode: '00',
            Message: 'Success',
          };
        } catch (error) {
          await queryRunner.rollbackTransaction();
          console.error('[VNPay IPN] Error processing payment:', error);
          throw error;
        } finally {
          await queryRunner.release();
        }
      } else {
        // Thanh toán thất bại hoặc không hợp lệ
        const latestPayment = order.payments && order.payments.length > 0
          ? order.payments.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())[0]
          : null;

        if (latestPayment) {
          latestPayment.status = PaymentStatus.FAILED;
          latestPayment.transactionId = result.transactionNo;
          await this.paymentRepository.save(latestPayment);
        }

        return {
          RspCode: '07',
          Message: 'Transaction failed',
        };
      }
    } catch (error) {
      return {
        RspCode: '99',
        Message: error.message || 'Unknown error',
      };
    }
  }

  /**
   * Xử lý return URL từ VNPay (khi user quay lại từ VNPay)
   */
  async handleVNPayReturn(params: any, rawUrl?: string) {
    try {
      const result = this.vnpayService.verifyCallback(params, rawUrl);

      const order = await this.orderRepository.findOne({
        where: { order_code: result.orderCode },
        relations: ['payments', 'items', 'items.product'],
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      // Cập nhật trạng thái thanh toán khi thành công
      if (result.isValid && result.isSuccess) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
          // Lưu trạng thái ban đầu để kiểm tra xem có thay đổi không
          const previousStatus = order.status;
          let statusChanged = false;

          // Lấy payment mới nhất và cập nhật trạng thái thành SUCCESS
          const latestPayment = order.payments && order.payments.length > 0
            ? order.payments.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())[0]
            : null;

          if (latestPayment) {
            latestPayment.status = PaymentStatus.SUCCESS;
            latestPayment.transactionId = result.transactionNo;
            await queryRunner.manager.save(latestPayment);
          }

          // Cập nhật trạng thái đơn hàng nếu đang ở PENDING
          if (order.status === OrderStatus.PENDING) {
            order.status = OrderStatus.PROCESSING;
            await queryRunner.manager.save(order);
            statusChanged = true;

            // Tự động tạo invoice với status PAID khi VNPay thanh toán thành công
            const existingInvoice = await queryRunner.manager.findOne(Invoice, {
              where: { order_id: order.order_id },
            });

            if (!existingInvoice) {
              console.log('[VNPay Return] Creating invoice with PAID status...');
              await this.invoicesService.createInvoiceFromOrderInTransaction(
                queryRunner.manager,
                order.order_id,
                {
                  tax_rate: 0,
                  invoice_status: InvoiceStatus.PAID, // VNPay đã thanh toán → invoice PAID
                  notes: order.note || undefined,
                },
              );
              console.log('[VNPay Return] Invoice created with PAID status');
            }
          }

          await queryRunner.commitTransaction();

          // Chỉ gửi thông báo khi trạng thái đơn hàng thực sự thay đổi từ PENDING sang PROCESSING
          if (statusChanged && previousStatus === OrderStatus.PENDING) {
            try {
              // Thông báo cho admin về thanh toán thành công
              await this.notificationsService.createOrderPaymentSuccessNotificationForAdmins(
                order.order_id,
                order.order_code,
                order.user_id,
                order.total_amount,
              );
              
              // Thông báo cho user về thanh toán thành công
              await this.notificationsService.createOrderNotificationForUser(
                order.user_id,
                order.order_id,
                order.order_code,
                OrderStatus.PROCESSING,
              );
            } catch (error) {
              // Log lỗi nhưng không throw để không ảnh hưởng đến flow chính
              console.error('[VNPay Return] Error sending notifications:', error);
            }
          }
        } catch (error) {
          await queryRunner.rollbackTransaction();
          console.error('[VNPay Return] Error processing payment:', error);
          throw error;
        } finally {
          await queryRunner.release();
        }
      } else if (result.isValid && !result.isSuccess) {
        // Thanh toán thất bại
        const latestPayment = order.payments && order.payments.length > 0
          ? order.payments.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())[0]
          : null;

        if (latestPayment) {
          latestPayment.status = PaymentStatus.FAILED;
          latestPayment.transactionId = result.transactionNo;
          await this.paymentRepository.save(latestPayment);
        }
      }

      return {
        success: result.isValid && result.isSuccess,
        order,
        transactionNo: result.transactionNo,
        responseCode: result.responseCode,
        message: result.isValid && result.isSuccess
          ? 'Thanh toán thành công'
          : 'Thanh toán thất bại',
      };
    } catch (error) {
      throw new BadRequestException(error.message || 'Invalid payment response');
    }
  }

  /**
   * Kiểm tra cấu hình VNPay (debug endpoint)
   */
  checkVNPayConfig() {
    const vnpayConfig = this.configService.get('vnpay');
    const envVars = {
      VNPAY_TMN_CODE: process.env.VNPAY_TMN_CODE,
      VNPAY_SECRET_KEY: process.env.VNPAY_SECRET_KEY ? '***' + process.env.VNPAY_SECRET_KEY.slice(-4) : undefined,
      VNPAY_URL: process.env.VNPAY_URL,
      VNPAY_RETURN_URL: process.env.VNPAY_RETURN_URL,
      VNPAY_IPN_URL: process.env.VNPAY_IPN_URL,
      BASE_URL: process.env.BASE_URL,
      CLOUDFLARE_TUNNEL_URL: process.env.CLOUDFLARE_TUNNEL_URL,
    };

    const issues: string[] = [];
    const warnings: string[] = [];

    // Kiểm tra các biến bắt buộc
    if (!envVars.VNPAY_TMN_CODE) {
      issues.push('VNPAY_TMN_CODE is missing (BẮT BUỘC)');
    }
    if (!envVars.VNPAY_SECRET_KEY) {
      issues.push('VNPAY_SECRET_KEY is missing (BẮT BUỘC)');
    }

    // Kiểm tra return URL và IPN URL
    if (!envVars.VNPAY_RETURN_URL && !envVars.BASE_URL && !envVars.CLOUDFLARE_TUNNEL_URL) {
      issues.push('VNPAY_RETURN_URL hoặc BASE_URL/CLOUDFLARE_TUNNEL_URL is missing (BẮT BUỘC)');
    }

    if (!envVars.VNPAY_IPN_URL && !envVars.BASE_URL && !envVars.CLOUDFLARE_TUNNEL_URL) {
      issues.push('VNPAY_IPN_URL hoặc BASE_URL/CLOUDFLARE_TUNNEL_URL is missing (BẮT BUỘC)');
    }

    // Cảnh báo nếu dùng localhost cho production
    const hasTunnelUrl = !!(envVars.CLOUDFLARE_TUNNEL_URL || envVars.BASE_URL);
    const ipnUrlHasLocalhost = vnpayConfig?.ipnUrl?.includes('localhost');
    const returnUrlHasLocalhost = vnpayConfig?.returnUrl?.includes('localhost');
    
    // IPN URL BẮT BUỘC phải là public URL (VNPay server cần gọi được)
    if (ipnUrlHasLocalhost) {
      if (!hasTunnelUrl) {
        warnings.push('⚠️ ipnUrl đang sử dụng localhost. VNPay server không thể gọi được localhost từ internet.');
        warnings.push('📖 Hướng dẫn: Xem file SETUP_TUNNEL_FOR_VNPAY.md để setup Cloudflare Tunnel hoặc ngrok.');
        warnings.push('💡 Quick fix: Chạy "cloudflared tunnel --url http://localhost:5000" và thêm CLOUDFLARE_TUNNEL_URL vào .env');
      } else {
        warnings.push('⚠️ Đã set tunnel URL nhưng ipnUrl vẫn chứa localhost. Kiểm tra lại cấu hình hoặc restart app.');
        warnings.push(`💡 Tunnel URL đã set: ${envVars.CLOUDFLARE_TUNNEL_URL || envVars.BASE_URL}`);
        warnings.push('💡 ipnUrl hiện tại: ' + vnpayConfig?.ipnUrl);
      }
    }
    
    // Return URL có thể là localhost nếu đang test local, nhưng nếu đã set tunnel thì nên dùng tunnel URL
    if (returnUrlHasLocalhost && hasTunnelUrl) {
      warnings.push('💡 returnUrl đang dùng localhost nhưng đã set tunnel URL. Có thể muốn dùng tunnel URL cho returnUrl cũng.');
      warnings.push('💡 Nếu muốn frontend qua tunnel, không cần set FRONTEND_URL (tự động dùng tunnel URL).');
    } else if (returnUrlHasLocalhost && !hasTunnelUrl) {
      // Chỉ cảnh báo nhẹ vì returnUrl có thể là localhost khi test
      warnings.push('💡 returnUrl đang dùng localhost. Nếu test từ máy khác hoặc muốn production, nên dùng public URL.');
    }

    return {
      success: issues.length === 0,
      config: {
        tmnCode: vnpayConfig?.tmnCode || 'NOT SET',
        secretKey: vnpayConfig?.secretKey ? '***' + vnpayConfig.secretKey.slice(-4) : 'NOT SET',
        url: vnpayConfig?.url || 'NOT SET',
        returnUrl: vnpayConfig?.returnUrl || 'NOT SET',
        ipnUrl: vnpayConfig?.ipnUrl || 'NOT SET',
        baseUrl: vnpayConfig?.baseUrl || 'NOT SET',
      },
      environmentVariables: envVars,
      issues,
      warnings,
      recommendations: [
        '1. Đảm bảo VNPAY_TMN_CODE và VNPAY_SECRET_KEY được set trong .env',
        '2. Nếu đang dùng localhost, setup tunnel để expose server ra internet:',
        '   - Cloudflare Tunnel (khuyến nghị): Chạy "cloudflared tunnel --url http://localhost:5000"',
        '   - Sau đó thêm CLOUDFLARE_TUNNEL_URL vào .env',
        '   - Xem chi tiết trong file SETUP_TUNNEL_FOR_VNPAY.md',
        '3. Hoặc set BASE_URL (nếu có domain) hoặc VNPAY_RETURN_URL/VNPAY_IPN_URL trực tiếp',
        '4. Khởi động lại ứng dụng sau khi thay đổi .env',
        '5. Cấu hình IPN URL trên VNPay Sandbox Portal: https://sandbox.vnpayment.vn/',
      ],
    };
  }
}
