import { Body, Controller, Post, UseGuards, Res, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags, ApiQuery } from '@nestjs/swagger';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtAuthGuard } from 'common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RtGuard } from './guards/rt.guard';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ClientIp, UserAgent } from './decorators/client-info.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Post('register')
  async register(@Body() dto: RegisterDto, @Res() res: Response) {
    const result = await this.authService.register(dto);
    // Không set cookies vì user chưa verify email
    return res.status(201).json({
      success: true,
      data: result,
    });
  }

  @Post('login')
  async login(@Body() dto: LoginDto, @Res() res: Response) {
    const result = await this.authService.login(dto);
    this.setAuthCookies(res, result.access_token, result.refresh_token, result.user.role);
    return res.json({
      success: true,
      data: result,
    });
  }

  @Get('verify-email')
  @ApiQuery({ name: 'token', required: true, description: 'Email verification token' })
  async verifyEmail(@Query('token') token: string, @Res() res: Response) {
    const result = await this.authService.verifyEmail(token);
    return res.json({
      success: true,
      data: result,
    });
  }

  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto, @Res() res: Response) {
    const result = await this.authService.forgotPassword(dto);
    return res.json({
      success: true,
      data: result,
    });
  }

  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto, @Res() res: Response) {
    const result = await this.authService.resetPassword(dto);
    return res.json({
      success: true,
      data: result,
    });
  }

  @ApiBody({ type: RefreshTokenDto })
  @UseGuards(RtGuard)
  @Post('refresh-token')
  async refresh(@CurrentUser() user, @Res() res: Response) {
    try {
      // Refresh tokens with token rotation
      const tokens = await this.authService.refreshTokens(
        user.user_id,
        user.refreshToken,
      );

      // Set new tokens in HTTP-only cookies
      const refreshTokenExpiry = this.authService.getRefreshTokenExpiresIn();
      const accessTokenExpiry = this.authService.getAccessTokenExpiresIn();

      res.cookie('access_token', tokens.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: accessTokenExpiry * 1000,
        path: '/',
      });

      res.cookie('refresh_token', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: refreshTokenExpiry * 1000,
        path: '/',
      });

      return res.status(200).json({
        success: true,
        data: {
          access_token: tokens.accessToken,
          refresh_token: tokens.refreshToken,
          expires_in: accessTokenExpiry,
        },
        message: 'Token refreshed successfully',
      });
    } catch (error) {
      return res.status(401).json({
        success: false,
        error: error.message || 'Token refresh failed',
      });
    }
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(
    @CurrentUser() user,
    @Res() res: Response,
    @ClientIp() ipAddress: string,
    @UserAgent() userAgent: string,
  ) {
    try {
      // Invalidate current session
      const result = await this.authService.logout(user.user_id, ipAddress, userAgent);

      // Clear ALL auth cookies
      this.clearAuthCookies(res);

      // Return success response
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: 'Logout failed',
      });
    }
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout-all-devices')
  async logoutAllDevices(
    @CurrentUser() user,
    @Res() res: Response,
    @ClientIp() ipAddress: string,
    @UserAgent() userAgent: string,
  ) {
    try {
      // Invalidate ALL sessions across all devices
      const result = await this.authService.logoutAllDevices(
        user.user_id,
        ipAddress,
        userAgent,
      );

      // Clear ALL auth cookies
      this.clearAuthCookies(res);

      // Return success response
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: 'Logout all devices failed',
      });
    }
  }

  private setAuthCookies(res: Response, accessToken: string, refreshToken: string, role: string) {
    const accessTokenExpiry = this.authService.getAccessTokenExpiresIn();
    const refreshTokenExpiry = this.authService.getRefreshTokenExpiresIn();

    res.cookie('access_token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: accessTokenExpiry * 1000, // Convert to milliseconds
      path: '/',
    });

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: refreshTokenExpiry * 1000, // Convert to milliseconds
      path: '/',
    });

    res.cookie('role', role, {
      httpOnly: false, // Allow client-side access to role
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: accessTokenExpiry * 1000,
      path: '/',
    });
  }

  private clearAuthCookies(res: Response) {
    // Clear all authentication related cookies
    res.clearCookie('access_token', {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });

    res.clearCookie('refresh_token', {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });

    res.clearCookie('role', {
      path: '/',
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
  }
}