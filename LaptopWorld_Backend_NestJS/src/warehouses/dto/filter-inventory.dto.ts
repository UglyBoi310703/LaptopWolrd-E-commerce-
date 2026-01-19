import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum } from 'class-validator';

export enum InventoryStatus {
  ALL = 'all',
  IN_STOCK = 'in-stock',
  LOW_STOCK = 'low-stock',
  OUT_OF_STOCK = 'out-of-stock',
}

export class FilterInventoryDto {
  @ApiPropertyOptional({
    description: 'Tìm kiếm theo tên sản phẩm, SKU hoặc danh mục',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: InventoryStatus,
    description: 'Lọc theo trạng thái tồn kho',
    default: InventoryStatus.ALL,
  })
  @IsOptional()
  @IsEnum(InventoryStatus)
  status?: InventoryStatus;
}

