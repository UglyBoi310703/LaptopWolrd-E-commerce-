import { PartialType } from '@nestjs/mapped-types';
import { CreateFlashSaleDto } from './create-flash-sale.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { FlashSaleStatus } from '../entities/flash-sale.entity';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateFlashSaleDto extends PartialType(CreateFlashSaleDto) {
  @ApiPropertyOptional({
    description: 'Trạng thái Flash Sale',
    enum: FlashSaleStatus,
    example: FlashSaleStatus.ONGOING,
  })
  @IsEnum(FlashSaleStatus, { message: 'Trạng thái không hợp lệ' })
  @IsOptional()
  status?: FlashSaleStatus;
}