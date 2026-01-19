import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsIn, IsNumber, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { SerialStatus } from '../entities/serial.entity';

export class FilterSerialDto {
  @ApiPropertyOptional({
    enum: { ...SerialStatus, ALL: 'ALL' },
    description: 'Lọc theo trạng thái serial. Sử dụng "ALL" để lấy tất cả serials',
  })
  @IsOptional()
  @IsIn([...Object.values(SerialStatus), 'ALL'])
  status?: SerialStatus | 'ALL';

  @ApiPropertyOptional({
    description: 'Lọc theo product_id',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  product_id?: number;

  @ApiPropertyOptional({
    description: 'Tìm kiếm theo serial_number hoặc tên sản phẩm',
    example: 'SN123456789',
  })
  @IsOptional()
  @IsString()
  search?: string;
}

