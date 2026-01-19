import { PartialType } from '@nestjs/mapped-types';
import { AddProductToFlashSaleDto } from './add-flash-sale-product.dto';

export class UpdateFlashSaleProductDto extends PartialType(
  AddProductToFlashSaleDto,
) {}