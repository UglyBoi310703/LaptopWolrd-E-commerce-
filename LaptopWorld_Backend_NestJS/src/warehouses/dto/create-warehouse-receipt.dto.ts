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
  IsEnum,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ReceiptType } from '../entities/warehouse-receipt.entity';

export class CreateWarehouseReceiptItemDto {
  @ApiProperty({ description: 'Product ID', example: 1 })
  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  product_id: number;

  @ApiProperty({
    description: 'Đơn giá nhập chung cho cả lô serial của sản phẩm này',
    example: 15000000,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  unit_price: number;

  @ApiProperty({
    description: 'Danh sách số serial cho sản phẩm này (tất cả có cùng unit_price)',
    type: [String],
    example: ['SN001', 'SN002', 'SN003'],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Mỗi item phải có ít nhất 1 serial number' })
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  serial_numbers: string[];
}

export class CreateWarehouseReceiptDto {
  @ApiProperty({
    description: 'Ngày nhập kho (YYYY-MM-DD)',
    example: '2024-01-15',
  })
  @IsDateString()
  @IsNotEmpty()
  receipt_date: string;

  @ApiPropertyOptional({
    description: 'Loại phiếu nhập kho',
    enum: ReceiptType,
    default: ReceiptType.PURCHASE,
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

  @ApiProperty({
    description: 'Danh sách sản phẩm và serials nhập kho',
    type: [CreateWarehouseReceiptItemDto],
    example: [
      {
        product_id: 1,
        unit_price: 15000000,
        serial_numbers: ['SN001', 'SN002', 'SN003'],
      },
    ],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Phiếu nhập kho phải có ít nhất 1 item' })
  @ValidateNested({ each: true })
  @Type(() => CreateWarehouseReceiptItemDto)
  items: CreateWarehouseReceiptItemDto[];
}

