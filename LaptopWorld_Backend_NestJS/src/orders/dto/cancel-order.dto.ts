import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CancelOrderDto {
  @ApiProperty({
    description: 'Lý do hủy đơn hàng',
    example: 'Khách hàng yêu cầu hủy đơn hàng',
    maxLength: 500,
  })
  @IsString({ message: 'Lý do hủy đơn hàng phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Lý do hủy đơn hàng không được để trống' })
  @MaxLength(500, { message: 'Lý do hủy đơn hàng không được vượt quá 500 ký tự' })
  reason: string;
}

