import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { SerialStatus } from '../entities/serial.entity';

export class UpdateSerialStatusDto {
  @ApiProperty({
    description: 'Trạng thái mới của serial',
    enum: SerialStatus,
    example: SerialStatus.SOLD,
  })
  @IsEnum(SerialStatus, {
    message: 'status phải là một trong các giá trị: IN_STOCK, EXPORTED, SOLD, RETURNED, UNDER_WARRANTY',
  })
  status: SerialStatus;
}

