import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { Category } from './entities/category.entity';
import { Brand } from '../brands/entities/brand.entity';
import { UploadModule } from '../upload/upload.module';
import { ProductsModule } from '../products/products.module';
import { FlashSalesModule } from '../flash-sales/flash-sales.module';

@Module({
  imports: [TypeOrmModule.forFeature([Category, Brand]), UploadModule, ProductsModule, FlashSalesModule],
  providers: [CategoriesService],
  controllers: [CategoriesController],
  exports: [CategoriesService],
})
export class CategoriesModule { }
