import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { InvoiceStatus } from '../entities/invoice.entity';

export class UpdateInvoiceStatusDto {
  @ApiProperty({
    description: 'Trạng thái mới của hóa đơn',
    enum: InvoiceStatus,
    example: InvoiceStatus.ISSUED,
  })
  @IsEnum(InvoiceStatus)
  @IsNotEmpty()
  status: InvoiceStatus;
}

