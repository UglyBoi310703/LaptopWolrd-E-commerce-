import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CreateUserDto } from './dto/create-user.dto';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  // Public endpoint - seed admin
  @Post('seed/admin')
  async seedAdmin() {
    const adminDto: CreateUserDto = {
      full_name: 'Admin User',
      email: 'admin@electroshop.com',
      password: 'Admin@123456',
      isEmailVerified: false,
    };
    const admin = await this.usersService.create(adminDto, UserRole.ADMIN);
    return { success: true, message: 'Admin account created', data: this.sanitize(admin) };
  }

  // Protected endpoints - require JWT authentication
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getProfile(@CurrentUser() user) {
    const entity = await this.usersService.findOne(user.user_id);
    return this.sanitize(entity);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('me/profile')
  async updateProfile(@CurrentUser() user, @Body() dto: UpdateProfileDto) {
    const entity = await this.usersService.updateProfile(user.user_id, dto);
    return this.sanitize(entity);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('me/avatar')
  async updateAvatar(@CurrentUser() user, @Body() body: { avatar_url: string, avatar_public_id: string }) {
    const entity = await this.usersService.updateAvatar(user.user_id, body.avatar_url, body.avatar_public_id);
    return {
      success: true,
      message: 'Cập nhật avatar thành công',
      data: this.sanitize(entity)
    };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('me/password')
  changePassword(@CurrentUser() user, @Body() dto: ChangePasswordDto) {
    return this.usersService.changePassword(user.user_id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get()
  async findAll() {
    const users = await this.usersService.findAll();
    return users.map((user) => this.sanitize(user));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id/ban')
  async ban(@Param('id') id: string) {
    const user = await this.usersService.banUser(+id);
    return this.sanitize(user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id/unban')
  async unban(@Param('id') id: string) {
    const user = await this.usersService.unbanUser(+id);
    return this.sanitize(user);
  }

  private sanitize(user) {
    const { password, refreshToken, ...rest } = user;
    return rest;
  }
}
