import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { PaymentMethod } from '../../common/enums/payment-method.enum';

export class UpdateOrderPaymentMethodDto {
  @ApiProperty({
    description: 'Phương thức thanh toán mới',
    enum: PaymentMethod,
    example: PaymentMethod.COD,
  })
  @IsEnum(PaymentMethod, { message: 'Phương thức thanh toán không hợp lệ' })
  @IsNotEmpty({ message: 'Phương thức thanh toán không được để trống' })
  payment_method: PaymentMethod;
}

