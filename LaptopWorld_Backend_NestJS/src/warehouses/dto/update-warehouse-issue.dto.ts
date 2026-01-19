import { ApiPropertyOptional } from '@nestjs/swagger';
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
import { IssueType } from '../entities/warehouse-issue.entity';
import { CreateWarehouseIssueItemDto } from './create-warehouse-issue.dto';

export class UpdateWarehouseIssueDto {
  @ApiPropertyOptional({
    description: 'Ngày xuất kho (YYYY-MM-DD)',
    example: '2024-01-20',
  })
  @IsOptional()
  @IsDateString()
  issue_date?: string;

  @ApiPropertyOptional({
    description: 'Loại phiếu xuất (KHÔNG được sửa khi phiếu đã COMPLETED). Nếu issue_type = SALE, trường recipient sẽ tự động được điền từ invoice (tên người mua hàng + số điện thoại)',
    enum: IssueType,
  })
  @IsOptional()
  @IsEnum(IssueType)
  issue_type?: IssueType;

  @ApiPropertyOptional({
    description: 'Invoice ID (KHÔNG được sửa khi phiếu đã COMPLETED). Nếu issue_type = SALE, trường recipient sẽ tự động được điền từ invoice (tên người mua hàng + số điện thoại)',
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  invoice_id?: number;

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

  @ApiPropertyOptional({
    description: 'User ID của người chịu trách nhiệm',
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  responsible_user_id?: number;

  @ApiPropertyOptional({
    description: 'Danh sách sản phẩm và serials xuất kho (nếu cập nhật)',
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
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateWarehouseIssueItemDto)
  items?: CreateWarehouseIssueItemDto[];
}

