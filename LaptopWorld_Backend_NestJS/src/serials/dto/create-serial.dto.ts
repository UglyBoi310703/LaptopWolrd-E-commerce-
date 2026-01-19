import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsDateString,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { SerialStatus } from '../entities/serial.entity';

export class CreateSerialDto {
  @ApiProperty({
    description: 'Serial number của laptop (duy nhất)',
    example: 'LAPTOP-2024-001234',
  })
  @IsString()
  @IsNotEmpty()
  serial_number: string;

  @ApiProperty({ description: 'Product ID', example: 1 })
  @IsNumber()
  @IsNotEmpty()
  product_id: number;

  @ApiProperty({
    description: 'Trạng thái serial',
    enum: SerialStatus,
    default: SerialStatus.IN_STOCK,
    required: false,
  })
  @IsOptional()
  @IsEnum(SerialStatus)
  status?: SerialStatus;

  @ApiProperty({ description: 'Ghi chú', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

