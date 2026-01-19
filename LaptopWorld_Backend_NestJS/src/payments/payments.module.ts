import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { Payment } from './entities/payment.entity';
import { Order } from '../orders/entities/order.entity';
import { VNPayService } from './vnpay.service';
import { ProductsModule } from '../products/products.module';
import { InvoicesModule } from '../invoices/invoices.module';
import { PaymentCronService } from './payment-cron.service';
import { OrderStatusHistory } from '../orders/entities/order-status-history.entity';
import { Invoice } from '../invoices/entities/invoice.entity';
import { FlashSalesModule } from '../flash-sales/flash-sales.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, Order, OrderStatusHistory, Invoice]),
    ProductsModule,
    InvoicesModule,
    forwardRef(() => FlashSalesModule),
    NotificationsModule,
  ],
  providers: [PaymentsService, VNPayService, PaymentCronService],
  controllers: [PaymentsController],
  exports: [PaymentsService, VNPayService],
})
export class PaymentsModule {}
