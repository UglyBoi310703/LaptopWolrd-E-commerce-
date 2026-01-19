import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsDateString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateInvoiceItemDto } from './create-invoice.dto';

export class UpdateInvoiceDto {
  @ApiPropertyOptional({
    description: 'Ngày phát hành hóa đơn (YYYY-MM-DD)',
    example: '2024-01-25',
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

  @ApiPropertyOptional({ description: 'Tên khách hàng', example: 'Nguyễn Văn A' })
  @IsOptional()
  @IsString()
  customer_name?: string;

  @ApiPropertyOptional({ description: 'SĐT khách hàng', example: '0912345678' })
  @IsOptional()
  @IsString()
  customer_phone?: string;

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

  @ApiPropertyOptional({
    description: 'Danh sách sản phẩm trong hóa đơn (nếu cập nhật)',
    type: [CreateInvoiceItemDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items?: CreateInvoiceItemDto[];
}

