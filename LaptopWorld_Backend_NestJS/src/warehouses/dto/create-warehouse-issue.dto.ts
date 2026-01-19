import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsDateString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsNumber,
  IsEnum,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { IssueType } from '../entities/warehouse-issue.entity';

export class SerialPriceDto {
  @ApiProperty({ description: 'Serial ID', example: 1 })
  @IsNumber()
  @IsNotEmpty()
  serial_id: number;

  @ApiPropertyOptional({
    description: 'Đơn giá xuất cho serial này',
    example: 15000000,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  unit_price?: number;
}

export class CreateWarehouseIssueItemDto {
  @ApiProperty({ description: 'Product ID', example: 1 })
  @IsNumber()
  @IsNotEmpty()
  product_id: number;

  @ApiProperty({
    description: 'Danh sách Serial IDs cần xuất cho sản phẩm này',
    type: [Number],
    example: [1, 2, 3],
  })
  @IsArray()
  @IsNumber({}, { each: true })
  @IsNotEmpty()
  serial_ids: number[];

  @ApiPropertyOptional({
    description: 'Đơn giá xuất cho từng serial (map serial_id -> unit_price). Nếu không cung cấp, unit_price sẽ là null',
    type: [SerialPriceDto],
    example: [
      { serial_id: 1, unit_price: 15000000 },
      { serial_id: 2, unit_price: 15000000 },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SerialPriceDto)
  serial_prices?: SerialPriceDto[];
}

export class CreateWarehouseIssueDto {
  @ApiProperty({
    description: 'Ngày xuất kho (YYYY-MM-DD)',
    example: '2024-01-20',
  })
  @IsDateString()
  @IsNotEmpty()
  issue_date: string;

  @ApiProperty({
    description: 'Loại phiếu xuất. Nếu issue_type = SALE, trường recipient sẽ tự động được điền từ invoice (tên người mua hàng + số điện thoại)',
    enum: IssueType,
    default: IssueType.OTHER,
  })
  @IsEnum(IssueType)
  @IsNotEmpty()
  issue_type: IssueType;

  @ApiPropertyOptional({
    description: 'Invoice ID (BẮT BUỘC nếu issue_type = SALE). Nếu issue_type = SALE, trường recipient sẽ tự động được điền từ invoice (tên người mua hàng + số điện thoại)',
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  invoice_id?: number;

  @ApiPropertyOptional({
    description: 'Người nhận (nếu issue_type = SALE: "tên người mua hàng + số điện thoại" từ invoice)',
    example: 'Nguyễn Văn A, 0912345678',
  })
  @IsOptional()
  @IsString()
  recipient?: string;

  @ApiPropertyOptional({
    description: 'Địa điểm đích (BẮT BUỘC nếu issue_type = TRANSFER)',
    example: 'Kho Hà Nội',
  })
  @IsOptional()
  @IsString()
  destination?: string;

  @ApiPropertyOptional({ description: 'Ghi chú' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    description: 'Danh sách sản phẩm và serials xuất kho',
    type: [CreateWarehouseIssueItemDto],
    example: [
      {
        product_id: 1,
        serial_ids: [1, 2, 3],
        serial_prices: [
          { serial_id: 1, unit_price: 15000000 },
          { serial_id: 2, unit_price: 15000000 },
          { serial_id: 3, unit_price: 15000000 },
        ],
      },
      {
        product_id: 2,
        serial_ids: [10, 11],
        serial_prices: [
          { serial_id: 10, unit_price: 20000000 },
          { serial_id: 11, unit_price: 20000000 },
        ],
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateWarehouseIssueItemDto)
  items: CreateWarehouseIssueItemDto[];
}

