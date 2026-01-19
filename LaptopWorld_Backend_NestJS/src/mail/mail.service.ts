// src/mail/mail.service.ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { SettingsService } from '../settings/settings.service';

@Injectable()
export class MailService {
  constructor(
    private readonly settingsService: SettingsService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Lấy cấu hình SMTP từ database, nếu không có thì lấy từ .env
   */
  private async getSMTPConfig(): Promise<{
    host: string;
    port: number;
    secure: boolean;
    auth: {
      user: string;
      pass: string;
    };
    from: string;
  }> {
    try {
      // Ưu tiên lấy từ database
      const dbConfig = await this.settingsService.getSMTPConfig();

      // Kiểm tra xem config trong database có đầy đủ và đang active không
      if (
        dbConfig &&
        dbConfig.is_active &&
        dbConfig.host &&
        dbConfig.port &&
        dbConfig.user &&
        dbConfig.password
      ) {
        const fromEmail = dbConfig.from_email || dbConfig.user;
        const fromName = dbConfig.from_name || 'ElectroShop';
        const from = fromName ? `${fromName} <${fromEmail}>` : fromEmail;

        return {
          host: dbConfig.host,
          port: dbConfig.port,
          secure: dbConfig.secure,
          auth: {
            user: dbConfig.user,
            pass: dbConfig.password,
          },
          from,
        };
      }
    } catch (error) {
      // Nếu có lỗi khi lấy từ database, fallback về .env
      console.warn('Không thể lấy SMTP config từ database, sử dụng config từ .env:', error.message);
    }

    // Fallback về .env nếu database không có hoặc không active
    const fromName = this.configService.get<string>('mail.from_name') || 'ElectroShop';
    const fromEmail = this.configService.get<string>('mail.user') || '';
    const from = fromName ? `${fromName} <${fromEmail}>` : fromEmail;

    return {
      host: this.configService.get<string>('mail.host') || 'smtp.gmail.com',
      port: this.configService.get<number>('mail.port') || 587,
      secure: false,
      auth: {
        user: this.configService.get<string>('mail.user') || '',
        pass: this.configService.get<string>('mail.password') || '',
      },
      from,
    };
  }

  /**
   * Tạo transporter động từ SMTP config
   */
  private async createTransporter() {
    const smtpConfig = await this.getSMTPConfig();

    return nodemailer.createTransport({
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.secure,
      auth: smtpConfig.auth,
    });
  }

  async sendVerificationEmail(email: string, name: string, token: string) {
    const url = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/verify-email?token=${token}`;
    const smtpConfig = await this.getSMTPConfig();
    const transporter = await this.createTransporter();

    await transporter.sendMail({
      from: smtpConfig.from,
      to: email,
      subject: 'Xác thực email tài khoản ElectroShop',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Xác thực email của bạn</h2>
          <p>Xin chào <strong>${name}</strong>,</p>
          <p>Cảm ơn bạn đã đăng ký tài khoản tại ElectroShop. Vui lòng click vào link bên dưới để xác thực email của bạn:</p>
          <p style="margin: 30px 0;">
            <a href="${url}" style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Xác thực email
            </a>
          </p>
          <p>Hoặc copy link sau vào trình duyệt:</p>
          <p style="word-break: break-all; color: #666;">${url}</p>
          <p><strong>Lưu ý:</strong> Link này sẽ hết hạn sau 24 giờ.</p>
          <p>Nếu bạn không đăng ký tài khoản này, vui lòng bỏ qua email này.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px;">© ${new Date().getFullYear()} ElectroShop. All rights reserved.</p>
        </div>
      `,
    });
  }

  async sendPasswordResetOtp(email: string, name: string, otp: string) {
    const smtpConfig = await this.getSMTPConfig();
    const transporter = await this.createTransporter();

    await transporter.sendMail({
      from: smtpConfig.from,
      to: email,
      subject: 'Đặt lại mật khẩu - ElectroShop',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Đặt lại mật khẩu</h2>
          <p>Xin chào <strong>${name}</strong>,</p>
          <p>Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Mã OTP của bạn là:</p>
          <div style="background-color: #f5f5f5; border: 2px dashed #007bff; padding: 20px; text-align: center; margin: 30px 0;">
            <h1 style="color: #007bff; font-size: 36px; letter-spacing: 5px; margin: 0;">${otp}</h1>
          </div>
          <p><strong>Lưu ý:</strong> Mã OTP này sẽ hết hạn sau 5 phút.</p>
          <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này và đảm bảo tài khoản của bạn được bảo mật.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px;">© ${new Date().getFullYear()} ElectroShop. All rights reserved.</p>
        </div>
      `,
    });
  }
}