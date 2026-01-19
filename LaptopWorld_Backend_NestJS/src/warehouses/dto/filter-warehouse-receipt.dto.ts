import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsDateString } from 'class-validator';
import { ReceiptStatus } from '../entities/warehouse-receipt.entity';

export class FilterWarehouseReceiptDto {
  @ApiPropertyOptional({
    enum: ReceiptStatus,
    description: 'Lọc theo trạng thái phiếu nhập',
  })
  @IsOptional()
  @IsEnum(ReceiptStatus)
  status?: ReceiptStatus;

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

