import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsDateString,
  IsOptional,
  IsNumber,
  Min,
} from 'class-validator';

/**
 * DTO để tạo Invoice từ Order
 * Invoice chỉ là chứng từ tài chính, không chứa serial.
 * Serial sẽ được chọn khi tạo WarehouseIssue từ Invoice.
 */
export class CreateInvoiceFromOrderDto {
  @ApiProperty({
    description: 'Order ID cần tạo hóa đơn',
    example: 1,
  })
  @IsNumber()
  @IsNotEmpty()
  order_id: number;

  @ApiPropertyOptional({
    description: 'Ngày phát hành hóa đơn (YYYY-MM-DD). Mặc định = hôm nay',
    example: '2024-01-25',
  })
  @IsOptional()
  @IsDateString()
  invoice_date?: string;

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
}

