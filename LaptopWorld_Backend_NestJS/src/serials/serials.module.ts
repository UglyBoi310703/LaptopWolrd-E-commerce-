import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SerialsService } from './serials.service';
import { SerialsController } from './serials.controller';
import { Serial } from './entities/serial.entity';
import { Product } from '../products/entities/product.entity';
import { WarrantyDemoModule } from '../common/services/warranty-demo.module';

@Module({
  imports: [TypeOrmModule.forFeature([Serial, Product]), WarrantyDemoModule],
  controllers: [SerialsController],
  providers: [SerialsService],
  exports: [SerialsService],
})
export class SerialsModule {}

