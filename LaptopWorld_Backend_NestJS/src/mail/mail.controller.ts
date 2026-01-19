import { Controller, Post, Body, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { MailService } from './mail.service';

@ApiTags('mail-test')
@Controller('mail-test')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Post('test-verification')
  @ApiOperation({ summary: 'Test gửi email verification' })
  async testVerificationEmail(
    @Body() body: { email: string; name?: string },
  ) {
    const token = 'test-token-123456';
    await this.mailService.sendVerificationEmail(
      body.email,
      body.name || 'Test User',
      token,
    );
    return {
      success: true,
      message: `Email verification đã được gửi đến ${body.email}`,
      token: token, // Trả về token để test
    };
  }

  @Post('test-otp')
  @ApiOperation({ summary: 'Test gửi OTP qua email' })
  async testOtpEmail(@Body() body: { email: string; name?: string }) {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await this.mailService.sendPasswordResetOtp(
      body.email,
      body.name || 'Test User',
      otp,
    );
    return {
      success: true,
      message: `OTP đã được gửi đến ${body.email}`,
      otp: otp, // Trả về OTP để test (trong production không nên trả về)
    };
  }

  @Get('check-config')
  @ApiOperation({ summary: 'Kiểm tra cấu hình mail' })
  checkConfig() {
    return {
      success: true,
      config: {
        MAIL_HOST: process.env.MAIL_HOST || 'smtp.gmail.com',
        MAIL_PORT: process.env.MAIL_PORT || '587',
        MAIL_USER: process.env.MAIL_USER || 'Not configured',
        MAIL_PASSWORD: process.env.MAIL_PASSWORD ? '***configured***' : 'Not configured',
        MAIL_FROM_NAME: process.env.MAIL_FROM_NAME || 'ElectroShop',
        FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
      },
      note: 'Kiểm tra các biến môi trường trong file .env',
    };
  }
}

