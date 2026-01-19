import { IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { FlashSaleStatus } from '../entities/flash-sale.entity';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class QueryFlashSaleDto {
  @ApiPropertyOptional({
    description: 'Số trang (bắt đầu từ 1)',
    example: 1,
    type: Number,
    minimum: 1,
    default: 1,
  })
  @IsInt()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Số lượng kết quả mỗi trang',
    example: 10,
    type: Number,
    minimum: 1,
    maximum: 100,
    default: 10,
  })
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Lọc theo trạng thái Flash Sale',
    enum: FlashSaleStatus,
    example: FlashSaleStatus.ONGOING,
  })
  @IsEnum(FlashSaleStatus)
  @IsOptional()
  status?: FlashSaleStatus;

  @ApiPropertyOptional({
    description: 'Tìm kiếm theo tên Flash Sale',
    example: 'Flash Sale',
  })
  @IsOptional()
  search?: string;
}