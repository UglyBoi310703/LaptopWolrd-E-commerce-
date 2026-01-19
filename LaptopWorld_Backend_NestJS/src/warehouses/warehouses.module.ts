import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WarehousesService } from './warehouses.service';
import { WarehousesController } from './warehouses.controller';
import { WarehouseReceipt } from './entities/warehouse-receipt.entity';
import { WarehouseReceiptItem } from './entities/warehouse-receipt-item.entity';
import { WarehouseIssue } from './entities/warehouse-issue.entity';
import { WarehouseIssueItem } from './entities/warehouse-issue-item.entity';
import { Serial } from '../serials/entities/serial.entity';
import { Product } from '../products/entities/product.entity';
import { Invoice } from '../invoices/entities/invoice.entity';
import { Order } from '../orders/entities/order.entity';
import { OrderStatusHistory } from '../orders/entities/order-status-history.entity';
import { SerialsModule } from '../serials/serials.module';
import { ProductsModule } from '../products/products.module';
import { PdfService } from '../common/utils/pdf.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WarehouseReceipt,
      WarehouseReceiptItem,
      WarehouseIssue,
      WarehouseIssueItem,
      Serial,
      Product,
      Invoice,
      Order,
      OrderStatusHistory,
    ]),
    SerialsModule,
    ProductsModule,
    NotificationsModule,
  ],
  controllers: [WarehousesController],
  providers: [WarehousesService, PdfService],
  exports: [WarehousesService],
})
export class WarehousesModule {}

