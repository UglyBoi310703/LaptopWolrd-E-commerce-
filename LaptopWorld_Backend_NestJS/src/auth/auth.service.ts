import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { PasswordUtil } from '../common/utils/password.util';
import * as crypto from 'crypto';
import { UserRole } from 'common/enums/user-role.enum';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
  ) { }

  async register(dto: RegisterDto) {
    // Tạo user với isEmailVerified = false
    const emailVerifyToken = crypto.randomBytes(32).toString('hex');
    const emailVerifyExpires = new Date();
    emailVerifyExpires.setHours(emailVerifyExpires.getHours() + 24); // 24h expiry

    const user = await this.usersService.create({
      full_name: dto.full_name,
      email: dto.email,
      password: dto.password,
      isEmailVerified: false,
      email_verify_token: emailVerifyToken,
      email_verify_expires: emailVerifyExpires,
    });

    // Gửi email verification
    await this.mailService.sendVerificationEmail(
      user.email,
      user.full_name,
      emailVerifyToken,
    );

    // KHÔNG tạo token và cookie - user phải verify email trước
    return {
      message: 'Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.',
      user: {
        user_id: user.user_id,
        email: user.email,
        full_name: user.full_name,
        is_email_verified: false,
      },
    };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }
    if (user.is_banned) {
      throw new UnauthorizedException('Tài khoản đã bị khóa');
    }
    
    // Kiểm tra email đã verify chưa (chỉ áp dụng cho login bằng email/password)
    if (!user.is_email_verified && user.role === UserRole.USER) {
      throw new UnauthorizedException('Vui lòng xác thực email trước khi đăng nhập');
    }

    const matches = await PasswordUtil.compare(dto.password, user.password);
    if (!matches) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }
    
    const tokens = await this.generateTokens({
      sub: user.user_id.toString(),
      email: user.email,
      role: user.role,
    });
    await this.usersService.storeRefreshToken(user.user_id, tokens.refreshToken);
    return {
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      user: {
        user_id: user.user_id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        is_email_verified: user.is_email_verified,
      },
    };
  }

  async refreshTokens(userId: number, refreshToken: string) {
    const user = await this.usersService.findOne(userId);

    if (!user.refresh_token) {
      throw new UnauthorizedException('No active session found');
    }

    const matches = await PasswordUtil.compare(
      refreshToken,
      user.refresh_token,
    );

    if (!matches) {
      // Refresh token mismatch - potential security breach
      await this.usersService.logAuditTrail(
        userId,
        'TOKEN_MISMATCH',
        'Invalid refresh token attempt',
      );
      await this.usersService.clearRefreshToken(userId);
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Generate new tokens (refresh token rotation)
    const tokens = await this.generateTokens({
      sub: user.user_id.toString(),
      email: user.email,
      role: user.role,
    });

    // Store new refresh token
    await this.usersService.storeRefreshToken(
      user.user_id,
      tokens.refreshToken,
    );

    // Log token refresh
    await this.usersService.logAuditTrail(
      userId,
      'TOKEN_REFRESH',
      'Access token refreshed',
    );

    return tokens;
  }

  async logout(userId: number, ipAddress?: string, userAgent?: string) {
    // Clear refresh token to invalidate current session
    await this.usersService.clearRefreshToken(userId);

    // Log audit trail
    await this.usersService.logAuditTrail(
      userId,
      'LOGOUT',
      'User logged out',
      ipAddress,
      userAgent,
    );

    return {
      success: true,
      message: 'Logged out successfully',
      timestamp: new Date().toISOString(),
    };
  }

  async logoutAllDevices(
    userId: number,
    ipAddress?: string,
    userAgent?: string,
  ) {
    // Clear all refresh tokens for the user (logout from all devices)
    await this.usersService.clearRefreshToken(userId);

    // Log audit trail
    await this.usersService.logAuditTrail(
      userId,
      'LOGOUT_ALL',
      'User logged out from all devices',
      ipAddress,
      userAgent,
    );

    return {
      success: true,
      message: 'Logged out from all devices',
      timestamp: new Date().toISOString(),
    };
  }

  private async generateTokens(payload: JwtPayload) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('auth.accessTokenSecret'),
        expiresIn: this.configService.get<string>('auth.accessTokenExpiresIn'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('auth.refreshTokenSecret'),
        expiresIn: this.configService.get<string>('auth.refreshTokenExpiresIn'),
      }),
    ]);
    return { accessToken, refreshToken };
  }

  getAccessTokenExpiresIn(): number {
    const expiresIn = this.configService.get<string>('auth.accessTokenExpiresIn') || '1h';
    return this.parseExpiresIn(expiresIn);
  }

  getRefreshTokenExpiresIn(): number {
    const expiresIn = this.configService.get<string>('auth.refreshTokenExpiresIn') || '7d';
    return this.parseExpiresIn(expiresIn);
  }

  private parseExpiresIn(expiresIn: string): number {
    if (typeof expiresIn === 'number') {
      return expiresIn;
    }

    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) {
      return 3600; // Default 1 hour
    }

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 3600;
      case 'd':
        return value * 86400;
      default:
        return 3600;
    }
  }

  async verifyEmail(token: string) {
    const user = await this.usersService.findByEmailVerifyToken(token);
    if (!user) {
      throw new BadRequestException('Token xác thực không hợp lệ hoặc đã hết hạn');
    }

    if (user.email_verify_expires && new Date() > user.email_verify_expires) {
      throw new BadRequestException('Token xác thực đã hết hạn. Vui lòng yêu cầu gửi lại email xác thực.');
    }

    // Cập nhật is_email_verified = true và xóa token
    await this.usersService.update(user.user_id, {
      is_email_verified: true,
      email_verify_token: null as any,
      email_verify_expires: null as any,
    });

    return {
      message: 'Email đã được xác thực thành công',
      user: {
        user_id: user.user_id,
        email: user.email,
        full_name: user.full_name,
      },
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      // Không tiết lộ email có tồn tại hay không (security best practice)
      return {
        message: 'Nếu email tồn tại, chúng tôi đã gửi mã OTP đến email của bạn.',
      };
    }

    // Tạo OTP 6 số
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date();
    otpExpires.setMinutes(otpExpires.getMinutes() + 5); // 5 phút

    // Lưu OTP vào database
    await this.usersService.update(user.user_id, {
      password_reset_otp: otp,
      password_reset_otp_expires: otpExpires,
    });

    // Gửi OTP qua email
    await this.mailService.sendPasswordResetOtp(user.email, user.full_name, otp);

    return {
      message: 'Mã OTP đã được gửi đến email của bạn. Vui lòng kiểm tra email.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new NotFoundException('Email không tồn tại');
    }

    // Kiểm tra OTP
    if (!user.password_reset_otp) {
      throw new BadRequestException('Mã OTP không tồn tại. Vui lòng yêu cầu gửi lại OTP.');
    }

    if (user.password_reset_otp !== dto.otp) {
      throw new BadRequestException('Mã OTP không đúng');
    }

    // Kiểm tra OTP hết hạn
    if (!user.password_reset_otp_expires || new Date() > user.password_reset_otp_expires) {
      throw new BadRequestException('Mã OTP đã hết hạn. Vui lòng yêu cầu gửi lại.');
    }

    // Hash mật khẩu mới
    const saltRounds = this.configService.get<number>('auth.bcryptSaltRounds') ?? 12;
    const hashedPassword = await PasswordUtil.hash(dto.newPassword, saltRounds);

    // Cập nhật mật khẩu và đánh dấu email đã verify
    await this.usersService.update(user.user_id, {
      password: hashedPassword,
      password_reset_otp: null as any,
      password_reset_otp_expires: null as any,
      is_email_verified: true, // Tự động verify email sau khi đổi mật khẩu
    });

    return {
      message: 'Đặt lại mật khẩu thành công. Email của bạn đã được xác thực.',
    };
  }

  // Google login removed
}