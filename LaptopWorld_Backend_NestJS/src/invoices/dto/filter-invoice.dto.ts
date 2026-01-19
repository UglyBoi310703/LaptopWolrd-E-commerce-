import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsDateString } from 'class-validator';
import { InvoiceStatus, InvoiceType } from '../entities/invoice.entity';

export class FilterInvoiceDto {
  @ApiPropertyOptional({
    enum: InvoiceStatus,
    description: 'Lọc theo trạng thái hóa đơn',
  })
  @IsOptional()
  @IsEnum(InvoiceStatus)
  status?: InvoiceStatus;

  @ApiPropertyOptional({
    enum: InvoiceType,
    description: 'Lọc theo loại hóa đơn (ONLINE hoặc POS)',
    example: InvoiceType.ONLINE,
  })
  @IsOptional()
  @IsEnum(InvoiceType)
  invoice_type?: InvoiceType;

  @ApiPropertyOptional({
    description: 'Ngày bắt đầu (YYYY-MM-DD). Nếu chỉ có startDate, lấy từ ngày đó về sau',
    example: '2024-01-01',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Ngày kết thúc (YYYY-MM-DD). Nếu chỉ có endDate, lấy từ ngày đó đổ về trước',
    example: '2024-12-31',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

