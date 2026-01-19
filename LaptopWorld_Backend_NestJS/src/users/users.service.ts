import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { User } from './entities/user.entity';
import { PasswordUtil } from '../common/utils/password.util';
import { UserRole } from '../common/enums/user-role.enum';
import { Order } from '../orders/entities/order.entity';
import { OrderStatus } from '../common/enums/order-status.enum';
import { PaymentStatus } from '../common/enums/payment-status.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly configService: ConfigService,
  ) { }

  async create(dto: CreateUserDto, role: UserRole = UserRole.USER): Promise<User> {
    const existing = await this.usersRepository.findOne({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const saltRounds =
      this.configService.get<number>('auth.bcryptSaltRounds') ?? 12;
    const password = dto.password ? await PasswordUtil.hash(dto.password, saltRounds) : null;

    const userData: any = {
      full_name: dto.full_name || dto.email,
      email: dto.email,
      password,
      role,
      is_email_verified: dto.isEmailVerified ?? false,
    };

    if (dto.phone_number) userData.phone = dto.phone_number;
    if (dto.avatar_url) userData.avatar_url = dto.avatar_url;
    if (dto.email_verify_token) userData.email_verify_token = dto.email_verify_token;
    if (dto.email_verify_expires) userData.email_verify_expires = dto.email_verify_expires;

    const user = this.usersRepository.create(userData);
    const savedUser = await this.usersRepository.save(user);
    return (Array.isArray(savedUser) ? savedUser[0] : savedUser) as User;
  }

  async findAll() {
    const users = await this.usersRepository.find({
      relations: ['addresses'],
    });

    // Lấy thống kê đơn hàng theo user_id
    // Sử dụng subquery để lấy payment status mới nhất cho mỗi order
    const stats = await this.ordersRepository
      .createQueryBuilder('order')
      .select('order.user_id', 'user_id')
      .addSelect(
        'COUNT(DISTINCT order.order_id)',
        'total_orders',
      )
      .addSelect(
        `COALESCE(SUM(CASE 
            WHEN order.status = :completedStatus 
              AND (SELECT p.status FROM payments p WHERE p.order_id = order.order_id ORDER BY p.created_at DESC LIMIT 1) = :successStatus 
            THEN order.total_amount 
            ELSE 0 
          END), 0)`,
        'total_spent',
      )
      .setParameters({
        completedStatus: OrderStatus.COMPLETED,
        successStatus: PaymentStatus.SUCCESS,
      })
      .groupBy('order.user_id')
      .getRawMany();

    const statsMap = new Map<
      number,
      { total_orders: number; total_spent: number }
    >();

    for (const row of stats) {
      const userId = Number(row.user_id);
      statsMap.set(userId, {
        total_orders: Number(row.total_orders) || 0,
        total_spent: Number(row.total_spent) || 0,
      });
    }

    // Gắn thêm trường thống kê vào từng user
    return users.map((user) => {
      const userStats = statsMap.get(user.user_id) || {
        total_orders: 0,
        total_spent: 0,
      };

      return {
        ...user,
        total_orders: userStats.total_orders,
        total_spent: userStats.total_spent,
      } as any;
    });
  }

  findByEmail(email: string) {
    return this.usersRepository.findOne({
      where: { email },
      select: [
        'user_id',
        'email',
        'password',
        'full_name',
        'role',
        'is_banned',
        'refresh_token',
        'avatar_url',
        'is_email_verified',
        'password_reset_otp',
        'password_reset_otp_expires',
        ],
    });
  }

  findByEmailVerifyToken(token: string) {
    return this.usersRepository.findOne({
      where: { email_verify_token: token },
    });
  }

  async findOne(id: number) {
    const user = await this.usersRepository.findOne({
      where: { user_id: id },
      relations: ['addresses'],
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateProfile(id: number, dto: UpdateProfileDto) {
    const user = await this.findOne(id);

    if (dto.full_name) user.full_name = dto.full_name;
    if (dto.phone) user.phone = dto.phone;

    return this.usersRepository.save(user);
  }

  async updateAvatar(id: number, avatar_url: string, avatar_public_id: string) {
    const user = await this.findOne(id);
    user.avatar_url = avatar_url;
    user.avatar_public_id = avatar_public_id;
    return this.usersRepository.save(user);
  }

  async changePassword(id: number, dto: ChangePasswordDto) {
    const user = await this.findOne(id);
    const matches = await PasswordUtil.compare(dto.currentPassword, user.password);
    if (!matches) {
      throw new ConflictException('Current password is incorrect');
    }
    const saltRounds =
      this.configService.get<number>('auth.bcryptSaltRounds') ?? 12;
    user.password = await PasswordUtil.hash(dto.newPassword, saltRounds);
    return this.usersRepository.save(user);
  }

  async banUser(id: number) {
    const user = await this.findOne(id);
    user.is_banned = true;
    return this.usersRepository.save(user);
  }

  async unbanUser(id: number) {
    const user = await this.findOne(id);
    user.is_banned = false;
    return this.usersRepository.save(user);
  }

  async storeRefreshToken(userId: number, refreshToken: string) {
    const saltRounds =
      this.configService.get<number>('auth.bcryptSaltRounds') ?? 12;
    const hashed = await PasswordUtil.hash(refreshToken, saltRounds);
    await this.usersRepository.update(userId, { refresh_token: hashed } as any);
  }

  async clearRefreshToken(userId: number) {
    await this.usersRepository.update(
      userId,
      { refresh_token: null, last_login: new Date() } as any,
    );
  }

  async update(userId: number, updateData: Partial<User>) {
    await this.usersRepository.update(userId, updateData);
    return this.findOne(userId);
  }

  async logAuditTrail(
    userId: number,
    action: string,
    details: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    // TODO: Implement audit trail logging to database
    // This can be logged to a separate audit_logs table
    const auditLog = {
      timestamp: new Date().toISOString(),
      userId,
      action,
      details,
      ipAddress: ipAddress || 'unknown',
      userAgent: userAgent || 'unknown',
    };

    // Log to console for now (production should use database)
    console.log('[AUDIT LOG]', JSON.stringify(auditLog, null, 2));

    // In production, save to database:
    // await this.auditLogsRepository.save(auditLog);
  }
}
