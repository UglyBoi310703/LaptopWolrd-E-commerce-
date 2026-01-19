import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule } from '@nestjs/config'; // ← BẮT BUỘC PHẢI CÓ
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { MailModule } from '../mail/mail.module';
import { JwtStrategy } from './strategies/jwt.strategy';
import { RefreshTokenStrategy } from './strategies/refresh-token.strategy';
import { CartModule } from '../cart/cart.module';
import { RtGuard } from './guards/rt.guard';

@Module({
  imports: [
    ConfigModule, 
    UsersModule,
    MailModule,
    PassportModule,
    JwtModule.register({}),
    CartModule
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, RefreshTokenStrategy, RtGuard],
  exports: [AuthService], 
})
export class AuthModule { }