import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FlashSalesService } from './flash-sales.service';
import { FlashSalesCronService } from './flash-sale-cron.service';
import { AdminFlashSalesController } from './admin-flash-sales.controller';
import { FlashSalesController } from './flash-sales.controller';
import { FlashSale } from './entities/flash-sale.entity';
import { FlashSaleProduct } from './entities/flash-sale-product.entity';
import { Product } from '../products/entities/product.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FlashSale,
      FlashSaleProduct,
      Product,
    ]),
  ],
  controllers: [AdminFlashSalesController, FlashSalesController],
  providers: [FlashSalesService, FlashSalesCronService],
  exports: [FlashSalesService, FlashSalesCronService],
})
export class FlashSalesModule {}