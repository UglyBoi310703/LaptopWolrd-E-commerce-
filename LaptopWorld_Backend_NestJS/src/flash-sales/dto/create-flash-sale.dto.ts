import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsDateString,
    IsBoolean,
    MaxLength,
    MinLength,
  } from 'class-validator';
  import { Type } from 'class-transformer';
  import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
  
  export class CreateFlashSaleDto {
    @ApiProperty({
      description: 'Tên chiến dịch Flash Sale',
      example: 'Flash Sale Tháng 12',
      minLength: 3,
      maxLength: 255,
    })
    @IsString()
    @IsNotEmpty({ message: 'Tên chiến dịch không được để trống' })
    @MinLength(3, { message: 'Tên chiến dịch phải có ít nhất 3 ký tự' })
    @MaxLength(255, { message: 'Tên chiến dịch không được vượt quá 255 ký tự' })
    name: string;

    @ApiPropertyOptional({
      description: 'Mô tả chi tiết về Flash Sale',
      example: 'Chương trình giảm giá lớn nhất trong năm',
      maxLength: 5000,
    })
    @IsString()
    @IsOptional()
    @MaxLength(5000, { message: 'Mô tả không được vượt quá 5000 ký tự' })
    description?: string;

    @ApiProperty({
      description: 'Thời gian bắt đầu Flash Sale (ISO 8601 format)',
      example: '2024-12-01T00:00:00.000Z',
    })
    @IsDateString({}, { message: 'Thời gian bắt đầu không hợp lệ' })
    @IsNotEmpty({ message: 'Thời gian bắt đầu không được để trống' })
    start_time: string;

    @ApiProperty({
      description: 'Thời gian kết thúc Flash Sale (ISO 8601 format)',
      example: '2024-12-31T23:59:59.000Z',
    })
    @IsDateString({}, { message: 'Thời gian kết thúc không hợp lệ' })
    @IsNotEmpty({ message: 'Thời gian kết thúc không được để trống' })
    end_time: string;

    @ApiPropertyOptional({
      description: 'Trạng thái hoạt động của Flash Sale',
      example: true,
      default: true,
    })
    @IsBoolean()
    @IsOptional()
    @Type(() => Boolean)
    is_active?: boolean;
  }