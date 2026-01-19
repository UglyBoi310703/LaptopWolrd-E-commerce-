import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsDateString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsNumber,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateWarehouseReceiptItemDto } from './create-warehouse-receipt.dto';
import { ReceiptType } from '../entities/warehouse-receipt.entity';

export class UpdateWarehouseReceiptDto {
  @ApiPropertyOptional({
    description: 'Ngày nhập kho (YYYY-MM-DD)',
    example: '2024-01-15',
  })
  @IsOptional()
  @IsDateString()
  receipt_date?: string;

  @ApiPropertyOptional({
    description: 'Loại phiếu nhập kho',
    enum: ReceiptType,
    example: ReceiptType.PURCHASE,
  })
  @IsOptional()
  @IsEnum(ReceiptType)
  receipt_type?: ReceiptType;

  @ApiPropertyOptional({
    description: 'ID nhà cung cấp',
    example: 3,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  supplier_id?: number;

  @ApiPropertyOptional({
    description: 'Tên nhà cung cấp (nếu không có supplier_id)',
    example: 'Dell Vietnam',
  })
  @IsOptional()
  @IsString()
  supplier_name?: string;

  @ApiPropertyOptional({ description: 'Ghi chú cho phiếu nhập kho' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    description: 'User ID của người chịu trách nhiệm',
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  responsible_user_id?: number;

  @ApiPropertyOptional({
    description: 'Danh sách sản phẩm và serials nhập kho (nếu cập nhật)',
    type: [CreateWarehouseReceiptItemDto],
    example: [
      {
        product_id: 1,
        unit_price: 15000000,
        serial_numbers: ['SN001', 'SN002', 'SN003'],
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateWarehouseReceiptItemDto)
  items?: CreateWarehouseReceiptItemDto[];
}

