import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { Product } from './entities/product.entity';
import { ProductImage } from './entities/product-image.entity';
import { Category } from '../categories/entities/category.entity';
import { Review } from 'reviews/entities/review.entity';
import { Brand } from 'brands/entities/brand.entity';
import { OrderItem } from 'orders/entities/order-item.entity';
import { CartItem } from 'cart/entities/cart-item.entity';
import { FlashSaleProduct } from '../flash-sales/entities/flash-sale-product.entity';
import { FlashSale } from '../flash-sales/entities/flash-sale.entity';
import { Serial } from '../serials/entities/serial.entity';
import { UploadModule } from '../upload/upload.module';


@Module({
  imports: [TypeOrmModule.forFeature([Product, ProductImage, Category, Review, Brand, OrderItem, CartItem, FlashSaleProduct, FlashSale, Serial]), UploadModule],
  providers: [ProductsService],
  controllers: [ProductsController],
  exports: [ProductsService],
})
export class ProductsModule { }
