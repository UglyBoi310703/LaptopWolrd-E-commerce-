import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsDateString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateInvoiceItemDto {
  @ApiProperty({ description: 'Product ID', example: 1 })
  @IsNumber()
  @IsNotEmpty()
  product_id: number;

  @ApiProperty({ description: 'Số lượng sản phẩm', example: 1 })
  @IsNumber()
  @Min(1)
  @IsNotEmpty()
  quantity: number;

  @ApiProperty({ description: 'Giá bán đơn vị', example: 20000000 })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  unit_price: number;

  @ApiPropertyOptional({
    description: 'Số tiền giảm giá',
    example: 500000,
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discount_amount?: number;

  @ApiPropertyOptional({ description: 'Ghi chú' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateInvoiceDto {
  @ApiProperty({
    description: 'Ngày phát hành hóa đơn (YYYY-MM-DD)',
    example: '2024-01-25',
  })
  @IsDateString()
  @IsNotEmpty()
  invoice_date: string;

  @ApiPropertyOptional({
    description: 'Order ID (nếu liên kết với Order)',
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  order_id?: number;

  @ApiProperty({ description: 'Customer ID (User ID)', example: 1 })
  @IsNumber()
  @IsNotEmpty()
  customer_id: number;

  @ApiProperty({ description: 'Tên khách hàng', example: 'Nguyễn Văn A' })
  @IsString()
  @IsNotEmpty()
  customer_name: string;

  @ApiProperty({ description: 'SĐT khách hàng', example: '0912345678' })
  @IsString()
  @IsNotEmpty()
  customer_phone: string;

  @ApiPropertyOptional({
    description: 'Địa chỉ khách hàng',
    example: '123 Đường ABC, Quận 1, TP.HCM',
  })
  @IsOptional()
  @IsString()
  customer_address?: string;

  @ApiPropertyOptional({
    description: 'Mã số thuế (nếu có)',
    example: '0123456789',
  })
  @IsOptional()
  @IsString()
  customer_tax_code?: string;

  @ApiPropertyOptional({
    description: 'Thuế VAT (%)',
    example: 10,
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  tax_rate?: number;

  @ApiPropertyOptional({ description: 'Ghi chú' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    description: 'Danh sách sản phẩm trong hóa đơn',
    type: [CreateInvoiceItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items: CreateInvoiceItemDto[];
}

