import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { OrderStatusHistory } from './entities/order-status-history.entity';
import { CartModule } from '../cart/cart.module';
import { ProductsModule } from '../products/products.module';
import { PaymentsModule } from '../payments/payments.module';
import { UsersModule } from '../users/users.module';
import { FlashSalesModule } from '../flash-sales/flash-sales.module';
import { InvoicesModule } from '../invoices/invoices.module';
import { WarehousesModule } from '../warehouses/warehouses.module';
import { SerialsModule } from '../serials/serials.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Invoice } from '../invoices/entities/invoice.entity';
import { InvoiceItem } from '../invoices/entities/invoice-item.entity';
import { WarehouseIssue, IssueType, IssueStatus } from '../warehouses/entities/warehouse-issue.entity';
import { WarehouseIssueItem } from '../warehouses/entities/warehouse-issue-item.entity';
import { Serial, SerialStatus } from '../serials/entities/serial.entity';
import { Payment } from '../payments/entities/payment.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Order,
      OrderItem,
      OrderStatusHistory,
      Invoice,
      InvoiceItem,
      WarehouseIssue,
      WarehouseIssueItem,
      Serial,
      Payment,
    ]),
    forwardRef(() => CartModule),
    ProductsModule,
    PaymentsModule,
    UsersModule,
    FlashSalesModule,
    InvoicesModule,
    WarehousesModule,
    SerialsModule,
    NotificationsModule,
  ],
  providers: [OrdersService],
  controllers: [OrdersController],
  exports: [OrdersService],
})
export class OrdersModule {}
