import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards, Inject, forwardRef } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { WsJwtAuthGuard } from '../common/guards/ws-jwt-auth.guard';
import { NotificationsService } from './notifications.service';
import { JwtPayload } from '../common/interfaces/jwt-payload.interface';

@WebSocketGateway({
  cors: {
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'http://localhost:3001', // Development/Testing
    ],
    credentials: true,
    methods: ['GET', 'POST'],
  },
  namespace: '/notifications',
  path: '/socket.io',
  transports: ['websocket', 'polling'], // Hỗ trợ cả websocket và polling
  pingTimeout: 60000, // 60 seconds
  pingInterval: 25000, // 25 seconds
})
export class NotificationsGateway 
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect 
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);
  private readonly userSockets = new Map<number, Set<string>>(); // Map user_id -> Set of socket IDs

  constructor(
    @Inject(forwardRef(() => NotificationsService))
    private readonly notificationsService: NotificationsService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Khởi tạo Gateway
   */
  afterInit(server: Server) {
    this.logger.log('🚀 WebSocket Gateway initialized');
    this.logger.log(`📡 Namespace: /notifications`);
    this.logger.log(`🌐 CORS Origins: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  }

  /**
   * Xử lý kết nối mới
   */
  async handleConnection(client: Socket) {
    this.logger.debug(`🔌 New connection attempt: ${client.id}`);

    try {
      // ✅ Xác thực token thủ công
      const token = this.extractToken(client);

      if (!token) {
        this.logger.warn(`❌ No token provided for client ${client.id}`);
        client.emit('error', {
          message: 'Token không được cung cấp',
          code: 'NO_TOKEN',
        });
        client.disconnect();
        return;
      }

      // Verify JWT token
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>('auth.accessTokenSecret'),
      });

      // Gán user info vào client
      (client as any).user = {
        user_id: parseInt(payload.sub, 10),
        email: payload.email,
        role: payload.role,
      };

      const userId = (client as any).user.user_id;

      // ✅ Kiểm tra user đã có kết nối trước đó chưa
      const existingSockets = this.userSockets.get(userId);
      if (existingSockets && existingSockets.size > 0) {
        this.logger.log(
          `🔄 User ${userId} reconnected, total connections: ${existingSockets.size + 1}`,
        );
      }

      // Lưu socket ID của user
      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      this.userSockets.get(userId)!.add(client.id);

      this.logger.log(
        `✅ User ${userId} connected successfully (socket: ${client.id})`,
      );
      this.logger.debug(`📊 Total online users: ${this.userSockets.size}`);

      // Gửi số lượng thông báo chưa đọc khi user kết nối
      const unreadCount = await this.notificationsService.getUnreadCount(userId);
      client.emit('unread_count', { unread_count: unreadCount });

      // Gửi event connection_success
      client.emit('connection_success', {
        user_id: userId,
        socket_id: client.id,
        unread_count: unreadCount,
        connected_at: new Date().toISOString(),
      });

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

      client.disconnect();
    }
  }

  /**
   * Xử lý ngắt kết nối
   */
  async handleDisconnect(client: Socket) {
    try {
      const user = (client as any).user;

      // ✅ Xử lý trường hợp client disconnect mà không có user info
      if (!user || !user.user_id) {
        this.logger.warn(
          `⚠️ Client ${client.id} disconnected without user info, cleaning up...`,
        );

        // Tìm và xóa socket khỏi tất cả users (prevent memory leak)
        for (const [userId, sockets] of this.userSockets.entries()) {
          if (sockets.has(client.id)) {
            sockets.delete(client.id);
            if (sockets.size === 0) {
              this.userSockets.delete(userId);
            }
            this.logger.log(
              `🧹 Cleaned up orphaned socket ${client.id} from user ${userId}`,
            );
            break;
          }
        }
        return;
      }

      const userId = user.user_id;
      const sockets = this.userSockets.get(userId);

      if (sockets) {
        sockets.delete(client.id);

        if (sockets.size === 0) {
          this.userSockets.delete(userId);
          this.logger.log(
            `👋 User ${userId} fully disconnected (last socket: ${client.id})`,
          );
        } else {
          this.logger.log(
            `🔌 User ${userId} disconnected one socket (${client.id}), remaining: ${sockets.size}`,
          );
        }
      }

      this.logger.debug(`📊 Total online users: ${this.userSockets.size}`);
    } catch (error) {
      this.logger.error(
        `❌ Error in handleDisconnect: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Trích xuất token từ client
   */
  private extractToken(client: Socket): string | null {
    // 1. Ưu tiên: Lấy token từ cookie (httpOnly)
    const cookieHeader = client.handshake?.headers?.cookie;
    if (cookieHeader) {
      const cookies = cookieHeader.split(';').map((c: string) => c.trim());
      for (const cookie of cookies) {
        const [name, ...rest] = cookie.split('=');
        if (name === 'access_token' && rest.length > 0) {
          const token = decodeURIComponent(rest.join('='));
          this.logger.debug(`🍪 Token found in cookie (length: ${token.length})`);
          return token;
        }
      }
    }

    // 2. Fallback 1: Lấy token từ Authorization header
    const authHeader = client.handshake?.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      this.logger.debug(
        `🔑 Token found in Authorization header (length: ${token.length})`,
      );
      return token;
    }

    // 3. Fallback 2: Lấy token từ auth object (socket.io handshake.auth)
    const authToken = client.handshake?.auth?.token;
    if (authToken) {
      this.logger.debug(
        `🎫 Token found in handshake.auth (length: ${authToken.length})`,
      );
      return authToken;
    }

    // 4. Fallback 3: Lấy từ query parameter
    const queryToken = client.handshake?.query?.token;
    if (queryToken) {
      this.logger.debug(
        `🔗 Token found in query params (length: ${queryToken.length})`,
      );
      return queryToken as string;
    }

    this.logger.warn(
      '❌ No token found in any location (cookie, header, auth, query)',
    );
    return null;
  }

  /**
   * Gửi thông báo real-time cho một user cụ thể
   */
  async sendNotificationToUser(userId: number, notification: any) {
    const sockets = this.userSockets.get(userId);

    if (sockets && sockets.size > 0) {
      sockets.forEach((socketId) => {
        this.server.to(socketId).emit('new_notification', notification);
      });
      this.logger.log(
        `📬 Sent notification to user ${userId} via ${sockets.size} socket(s)`,
      );
      return true;
    } else {
      this.logger.debug(
        `📭 User ${userId} is offline, notification saved to database only`,
      );
      return false;
    }
  }

  /**
   * Cập nhật số lượng thông báo chưa đọc cho user
   */
  async updateUnreadCount(userId: number) {
    const sockets = this.userSockets.get(userId);

    if (sockets && sockets.size > 0) {
      const unreadCount = await this.notificationsService.getUnreadCount(userId);
      sockets.forEach((socketId) => {
        this.server.to(socketId).emit('unread_count', { unread_count: unreadCount });
      });
      this.logger.debug(` Updated unread count for user ${userId}: ${unreadCount}`);
    }
  }

  /**
   * Broadcast thông báo cho tất cả users online
   */
  async broadcastToAll(event: string, data: any) {
    this.server.emit(event, data);
    this.logger.log(` Broadcasted '${event}' to all connected clients`);
  }

  /**
   * Lắng nghe khi client yêu cầu số lượng thông báo chưa đọc
   */
  @UseGuards(WsJwtAuthGuard)
  @SubscribeMessage('get_unread_count')
  async handleGetUnreadCount(@ConnectedSocket() client: Socket) {
    try {
      const user = (client as any).user;
      if (user && user.user_id) {
        const unreadCount = await this.notificationsService.getUnreadCount(
          user.user_id,
        );
        client.emit('unread_count', { unread_count: unreadCount });
        this.logger.debug(` Sent unread count to user ${user.user_id}: ${unreadCount}`);
      }
    } catch (error) {
      this.logger.error(`Error in handleGetUnreadCount: ${error.message}`);
      client.emit('error', {
        message: 'Không thể lấy số lượng thông báo chưa đọc',
        code: 'GET_UNREAD_COUNT_FAILED',
      });
    }
  }

  /**
   * Lắng nghe khi client đánh dấu thông báo đã đọc
   */
  @UseGuards(WsJwtAuthGuard)
  @SubscribeMessage('mark_as_read')
  async handleMarkAsRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { notification_id: number },
  ) {
    try {
      const user = (client as any).user;

      if (!user || !user.user_id) {
        client.emit('error', {
          message: 'Unauthorized',
          code: 'UNAUTHORIZED',
        });
        return;
      }

      if (!data.notification_id) {
        client.emit('error', {
          message: 'notification_id is required',
          code: 'INVALID_DATA',
        });
        return;
      }

      await this.notificationsService.markAsRead(
        data.notification_id,
        user.user_id,
      );
      await this.updateUnreadCount(user.user_id);

      client.emit('notification_read', {
        notification_id: data.notification_id,
        success: true,
      });

      this.logger.debug(
        `✓ User ${user.user_id} marked notification ${data.notification_id} as read`,
      );
    } catch (error) {
      this.logger.error(`Error in handleMarkAsRead: ${error.message}`);
      client.emit('error', {
        message: 'Không thể đánh dấu thông báo đã đọc',
        code: 'MARK_AS_READ_FAILED',
      });
    }
  }

  /**
   * Lắng nghe khi client đánh dấu tất cả thông báo đã đọc
   */
  @UseGuards(WsJwtAuthGuard)
  @SubscribeMessage('mark_all_as_read')
  async handleMarkAllAsRead(@ConnectedSocket() client: Socket) {
    try {
      const user = (client as any).user;

      if (!user || !user.user_id) {
        client.emit('error', {
          message: 'Unauthorized',
          code: 'UNAUTHORIZED',
        });
        return;
      }

      await this.notificationsService.markAllAsRead(user.user_id);
      await this.updateUnreadCount(user.user_id);

      client.emit('all_notifications_read', { success: true });

      this.logger.debug(` User ${user.user_id} marked all notifications as read`);
    } catch (error) {
      this.logger.error(`Error in handleMarkAllAsRead: ${error.message}`);
      client.emit('error', {
        message: 'Không thể đánh dấu tất cả thông báo đã đọc',
        code: 'MARK_ALL_AS_READ_FAILED',
      });
    }
  }

  /**
   * Ping/Pong để kiểm tra kết nối
   */
  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    client.emit('pong', { timestamp: Date.now() });
  }

  /**
   * Lấy thông tin debug (chỉ dùng trong development)
   */
  @SubscribeMessage('debug_info')
  handleDebugInfo(@ConnectedSocket() client: Socket) {
    if (process.env.NODE_ENV !== 'production') {
      const user = (client as any).user;
      client.emit('debug_info', {
        socket_id: client.id,
        user_id: user?.user_id,
        total_online_users: this.userSockets.size,
        user_socket_count: user?.user_id
          ? this.userSockets.get(user.user_id)?.size || 0
          : 0,
      });
    }
  }

  /**
   * Helper: Kiểm tra user có online không
   */
  isUserOnline(userId: number): boolean {
    const sockets = this.userSockets.get(userId);
    return sockets ? sockets.size > 0 : false;
  }

  /**
   * Helper: Lấy số lượng connections của user
   */
  getUserConnectionCount(userId: number): number {
    return this.userSockets.get(userId)?.size || 0;
  }

  /**
   * Helper: Lấy tổng số users online
   */
  getOnlineUsersCount(): number {
    return this.userSockets.size;
  }
}