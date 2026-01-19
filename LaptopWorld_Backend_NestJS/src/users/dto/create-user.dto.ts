import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  MinLength,
  IsString,
  IsBoolean,
  IsOptional,
} from 'class-validator';
import { IsVietnamPhoneNumber } from '../../common/validators/vietnam-phone.validator';

export class CreateUserDto {
  @ApiProperty({ example: 'Nguyễn Văn A' })
  @IsNotEmpty({ message: 'Họ tên không được để trống' })
  full_name: string;

  @ApiProperty({ example: 'user@example.com' })
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email: string;

  @ApiProperty({ example: 'password123', required: false })
  password?: string;

  @ApiPropertyOptional({ example: '0912345678' })
  @IsOptional()
  @IsString()
  @IsVietnamPhoneNumber()
  phone_number?: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  isEmailVerified: boolean;

  @ApiProperty({ example: null, required: false })
  avatar_url?: string;

  @ApiProperty({ example: null, required: false })
  email_verify_token?: string;

  @ApiProperty({ example: null, required: false })
  email_verify_expires?: Date;
}