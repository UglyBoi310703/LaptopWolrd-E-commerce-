import {
    IsNotEmpty,
    IsNumber,
    IsInt,
    Min,
    IsPositive,
  } from 'class-validator';
  import { Type } from 'class-transformer';
  import { ApiProperty } from '@nestjs/swagger';
  
  export class AddProductToFlashSaleDto {
    @ApiProperty({
      description: 'ID của sản phẩm cần thêm vào Flash Sale',
      example: 1,
      type: Number,
    })
    @IsNumber()
    @IsNotEmpty({ message: 'Product ID không được để trống' })
    @Type(() => Number)
    product_id: number;

    @ApiProperty({
      description: 'Giá bán trong Flash Sale (phải nhỏ hơn giá bán thường)',
      example: 299000.50,
      type: Number,
      minimum: 0,
    })
    @IsNumber(
      { maxDecimalPlaces: 2 },
      { message: 'Giá Flash Sale phải là số với tối đa 2 chữ số thập phân' },
    )
    @IsPositive({ message: 'Giá Flash Sale phải lớn hơn 0' })
    @Type(() => Number)
    @IsNotEmpty({ message: 'Giá Flash Sale không được để trống' })
    @Min(0, { message: 'Giá Flash Sale phải lớn hơn 0' })
    flash_sale_price: number;
  }