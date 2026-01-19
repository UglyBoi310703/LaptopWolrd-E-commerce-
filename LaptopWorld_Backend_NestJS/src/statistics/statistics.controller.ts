// src/statistics/statistics.controller.ts
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { StatisticsService } from './statistics.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { DashboardResponseDto } from './dto/statistics-filter.dto';

@ApiTags('statistics')
@Controller('statistics')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get('dashboard')
  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Lấy thống kê dashboard',
    description: 'Lấy toàn bộ dữ liệu thống kê cho dashboard admin, bao gồm: tổng quan thống kê, doanh thu theo tháng, thống kê theo danh mục, đơn hàng gần đây và sản phẩm sắp hết hàng. Chỉ ADMIN mới có quyền truy cập.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lấy dữ liệu thống kê thành công',
    type: DashboardResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Chưa đăng nhập hoặc token không hợp lệ',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Không có quyền ADMIN',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal Server Error',
  })
  async getDashboardStats() {
    return this.statisticsService.getDashboardStats();
  }
}