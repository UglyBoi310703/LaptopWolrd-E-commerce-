import { IsEmail, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UpdateSMTPConfigDto } from './update-smtp-config.dto';

export class TestSMTPConfigDto {
  @ApiProperty({
    description: 'Email address để gửi email test',
    example: 'test@example.com',
  })
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @IsNotEmpty({ message: 'Email là bắt buộc' })
  test_email: string;

  @ApiPropertyOptional({
    description: 'Cấu hình SMTP để test (nếu không có sẽ dùng cấu hình đã lưu)',
  })
  @IsOptional()
  smtp_config?: UpdateSMTPConfigDto;
}
