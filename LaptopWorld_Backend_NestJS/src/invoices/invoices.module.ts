import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvoicesService } from './invoices.service';
import { InvoicesController } from './invoices.controller';
import { Invoice } from './entities/invoice.entity';
import { InvoiceItem } from './entities/invoice-item.entity';
import { Serial } from '../serials/entities/serial.entity';
import { Product } from '../products/entities/product.entity';
import { User } from '../users/entities/user.entity';
import { Order } from '../orders/entities/order.entity';
import { OrderItem } from '../orders/entities/order-item.entity';
import { WarehouseIssue } from '../warehouses/entities/warehouse-issue.entity';
import { WarehouseIssueItem } from '../warehouses/entities/warehouse-issue-item.entity';
import { ProductsModule } from '../products/products.module';
import { WarehousesModule } from '../warehouses/warehouses.module';
import { SerialsModule } from '../serials/serials.module';
import { PdfService } from '../common/utils/pdf.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Invoice,
      InvoiceItem,
      Serial,
      Product,
      User,
      Order,
      OrderItem,
      WarehouseIssue,
      WarehouseIssueItem,
    ]),
    ProductsModule,
    WarehousesModule,
    SerialsModule,
  ],
  controllers: [InvoicesController],
  providers: [InvoicesService, PdfService],
  exports: [InvoicesService],
})
export class InvoicesModule {}

