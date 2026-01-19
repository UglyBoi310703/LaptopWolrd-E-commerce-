import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class WsJwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(WsJwtAuthGuard.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client: Socket = context.switchToWs().getClient();

    try {
      // Nếu user đã được xác thực trong handleConnection, cho phép
      const existingUser = (client as any).user;
      if (existingUser && existingUser.user_id) {
        this.logger.debug(
          `✅ User ${existingUser.user_id} already authenticated (socket: ${client.id})`,
        );
        return true;
      }

      // Nếu chưa có user, thực hiện xác thực
      const token = this.extractTokenFromClient(client);

      if (!token) {
        this.logger.warn(`❌ No token provided for client ${client.id}`);
        throw new UnauthorizedException('Token không được cung cấp');
      }

      this.logger.debug(`🔐 Verifying token for client ${client.id}`);

      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>('auth.accessTokenSecret'),
      });

      // Gán user vào client để sử dụng sau này
      (client as any).user = {
        ...payload,
        user_id: parseInt(payload.sub, 10),
      };

      this.logger.log(
        `✅ Client ${client.id} authenticated as user ${(client as any).user.user_id}`,
      );

      return true;
    } catch (error) {
      this.logger.error(
        `❌ Authentication failed for client ${client.id}: ${error.message}`,
      );

      // Gửi error event về client
      if (error.name === 'TokenExpiredError') {
        client.emit('error', {
          message: 'Token đã hết hạn, vui lòng đăng nhập lại',
          code: 'TOKEN_EXPIRED',
        });
      } else if (error.name === 'JsonWebTokenError') {
        client.emit('error', {
          message: 'Token không hợp lệ',
          code: 'INVALID_TOKEN',
        });
      } else {
        client.emit('error', {
          message: 'Xác thực thất bại',
          code: 'AUTH_FAILED',
        });
      }

      throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn');
    }
  }

  /**
   * Trích xuất token từ client
   */
  private extractTokenFromClient(client: Socket): string | null {
    this.logger.debug(`🔍 Extracting token for client ${client.id}`);

    // 1. Ưu tiên: Lấy token từ cookie (httpOnly)
    const cookieHeader = client.handshake?.headers?.cookie;
    if (cookieHeader) {
      this.logger.debug(
        `🍪 Cookie header found: ${cookieHeader.substring(0, 50)}...`,
      );
      const cookies = cookieHeader.split(';').map((c: string) => c.trim());
      for (const cookie of cookies) {
        const [name, ...rest] = cookie.split('=');
        if (name === 'access_token' && rest.length > 0) {
          const token = decodeURIComponent(rest.join('='));
          this.logger.debug(`✅ Token found in cookie (length: ${token.length})`);
          return token;
        }
      }
      this.logger.debug('⚠️ access_token cookie not found');
    } else {
      this.logger.debug('⚠️ No cookie header found');
    }

    // 2. Fallback 1: Lấy token từ Authorization header
    const authHeader = client.handshake?.headers?.authorization;
    if (authHeader) {
      this.logger.debug(
        `🔑 Authorization header found: ${authHeader.substring(0, 20)}...`,
      );
      if (authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        this.logger.debug(
          `✅ Token found in Authorization header (length: ${token.length})`,
        );
        return token;
      }
    }

    // 3. Fallback 2: Lấy token từ auth object (socket.io handshake.auth)
    const authToken = client.handshake?.auth?.token;
    if (authToken) {
      this.logger.debug(
        `✅ Token found in handshake.auth (length: ${authToken.length})`,
      );
      return authToken;
    }

    // 4. Fallback 3: Lấy từ query parameter
    const queryToken = client.handshake?.query?.token;
    if (queryToken) {
      this.logger.debug(
        `✅ Token found in query params (length: ${(queryToken as string).length})`,
      );
      return queryToken as string;
    }

    this.logger.warn(
      '❌ No token found in any location (cookie, header, auth, query)',
    );
    return null;
  }
}