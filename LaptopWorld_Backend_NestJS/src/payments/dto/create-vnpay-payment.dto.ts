import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsNumber } from 'class-validator';

export class CreateVNPayPaymentDto {
  @ApiProperty({ 
    description: 'ID của đơn hàng cần thanh toán. Backend sẽ tự lấy tất cả thông tin từ order_id.',
    example: 123 
  })
  @IsNumber()
  @IsInt()
  @IsNotEmpty()
  order_id: number;
  
  // return_url đã được loại bỏ - backend sẽ tự lấy từ config
}

