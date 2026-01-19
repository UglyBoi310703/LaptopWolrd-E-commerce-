import {
  Controller,
  Get,
  Put,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UpdateStoreInfoDto } from './dto/update-store-info.dto';
import { CreatePolicyDto } from './dto/create-policy.dto';
import { UpdatePolicyDto } from './dto/update-policy.dto';
import { UpdateSMTPConfigDto } from './dto/update-smtp-config.dto';
import { QueryPolicyDto } from './dto/query-policy.dto';
import { TestSMTPConfigDto } from './dto/test-smtp-config.dto';

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // ==================================================================
  // STORE INFO ENDPOINTS
  // ==================================================================

  @Get('store-info')
  @ApiOperation({ summary: 'Lấy thông tin cửa hàng' })
  @ApiResponse({ status: 200, description: 'Thành công' })
  async getStoreInfo() {
    const data = await this.settingsService.getStoreInfo();
    return {
      success: true,
      data,
    };
  }

  @Put('store-info')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cập nhật thông tin cửa hàng (Admin only)' })
  @ApiResponse({ status: 200, description: 'Cập nhật thành công' })
  async updateStoreInfo(@Body() dto: UpdateStoreInfoDto) {
    const data = await this.settingsService.updateStoreInfo(dto);
    return {
      success: true,
      message: 'Cập nhật thông tin cửa hàng thành công',
      data,
    };
  }

  // ==================================================================
  // POLICY ENDPOINTS
  // ==================================================================

  @Post('policies')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tạo chính sách mới (Admin only)' })
  @ApiResponse({ status: 201, description: 'Tạo thành công' })
  async createPolicy(@Body() dto: CreatePolicyDto) {
    const data = await this.settingsService.createPolicy(dto);
    return {
      success: true,
      message: 'Tạo chính sách thành công',
      data,
    };
  }

  @Get('policies')
  @ApiOperation({ summary: 'Lấy danh sách chính sách' })
  @ApiResponse({ status: 200, description: 'Thành công' })
  async findAllPolicies(@Query() queryDto: QueryPolicyDto) {
    const data = await this.settingsService.findAllPolicies(queryDto);
    return {
      success: true,
      data,
    };
  }

  @Get('policies/:identifier')
  @ApiOperation({ summary: 'Lấy chi tiết chính sách theo ID hoặc slug' })
  @ApiResponse({ status: 200, description: 'Thành công' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy' })
  async findOnePolicy(@Param('identifier') identifier: string) {
    // Kiểm tra nếu identifier là số thì tìm theo ID, ngược lại tìm theo slug
    const isNumeric = /^\d+$/.test(identifier);
    const data = isNumeric
      ? await this.settingsService.findOnePolicy(parseInt(identifier, 10))
      : await this.settingsService.findOnePolicyBySlug(identifier);
    return {
      success: true,
      data,
    };
  }

  @Patch('policies/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cập nhật chính sách (Admin only)' })
  @ApiResponse({ status: 200, description: 'Cập nhật thành công' })
  async updatePolicy(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePolicyDto,
  ) {
    const data = await this.settingsService.updatePolicy(id, dto);
    return {
      success: true,
      message: 'Cập nhật chính sách thành công',
      data,
    };
  }
  @Patch('policies/:id/active')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cập nhật trạng thái chính sách (Admin only)' })
  @ApiResponse({ status: 200, description: 'Cập nhật thành công' })
  async updatePolicyActive(
    @Param('id', ParseIntPipe) id: number,
    @Body() isActive: boolean,
  ) {
    await this.settingsService.updatePolicy(id, { is_active: isActive });
    return {
      success: true,
      message: 'Cập nhật trạng thái chính sách thành công', 
    };
  }
  
  @Delete('policies/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa chính sách (Admin only)' })
  @ApiResponse({ status: 204, description: 'Xóa thành công' })
  async deletePolicy(@Param('id', ParseIntPipe) id: number) {
    await this.settingsService.deletePolicy(id);
  }

  // ==================================================================
  // SMTP CONFIG ENDPOINTS (chỉ có 1 record)
  // ==================================================================

  @Get('smtp-config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lấy cấu hình SMTP (Admin only)' })
  @ApiResponse({ status: 200, description: 'Thành công' })
  async getSMTPConfig() {
    const data = await this.settingsService.getSMTPConfig();
    return {
      success: true,
      data,
    };
  }
  @Patch('smtp-config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cập nhật cấu hình SMTP (Admin only)' })
  @ApiResponse({ status: 200, description: 'Cập nhật thành công' })
  async updateSMTPConfig(@Body() dto: UpdateSMTPConfigDto) {
    const data = await this.settingsService.updateSMTPConfig(dto);
    return {
      success: true,
      message: 'Cập nhật cấu hình SMTP thành công',
      data,
    };
  }

  @Post('smtp-config/test')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Test cấu hình SMTP (Admin only)',
    description: 'Gửi email test để kiểm tra cấu hình SMTP. Có thể test với cấu hình đã lưu hoặc cấu hình mới trong request body.'
  })
  @ApiResponse({ status: 200, description: 'Gửi email test thành công' })
  @ApiResponse({ status: 400, description: 'Lỗi cấu hình SMTP hoặc không thể gửi email' })
  async testSMTPConfig(@Body() dto: TestSMTPConfigDto) {
    const result = await this.settingsService.testSMTPConfig(dto);
    return {
      success: result.success,
      message: result.message,
    };
  }
}
