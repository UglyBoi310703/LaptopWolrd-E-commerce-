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
import { CreateInvoiceItemDto } from './create-invoice.dto';

export class CreatePosInvoiceDto {
  @ApiProperty({
    description: 'Ngày phát hành hóa đơn (YYYY-MM-DD). Mặc định = hôm nay',
    example: '2024-01-25',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  invoice_date?: string;

  @ApiPropertyOptional({
    description: 'Customer ID (User ID). Nếu không có, để null (khách vãng lai)',
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  customer_id?: number | null;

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
    description: 'Danh sách sản phẩm trong hóa đơn (chỉ product_id + quantity + price, không chứa serial)',
    type: [CreateInvoiceItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items: CreateInvoiceItemDto[];
}

