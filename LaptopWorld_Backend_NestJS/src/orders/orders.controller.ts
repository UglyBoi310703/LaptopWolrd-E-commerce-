import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { Request } from 'express';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { UpdateOrderPaymentMethodDto } from './dto/update-payment-method.dto';
import { FilterUserOrdersDto } from './dto/filter-user-orders.dto';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) { }

  @Get('me')
  @ApiOperation({ summary: 'Lấy danh sách đơn hàng của người dùng hiện tại' })
  @ApiResponse({ status: 200, description: 'Thành công' })
  myOrders(@CurrentUser() user, @Query() filter: FilterUserOrdersDto) {
    return this.ordersService.findByUser(user.user_id, filter);
  }

  @Post()
  async create(@CurrentUser() user, @Body() dto: CreateOrderDto, @Req() req: Request) {
    const ipAddress =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      req.socket.remoteAddress ||
      '127.0.0.1';
    
    return this.ordersService.create(user.user_id, dto, ipAddress);
  }

  @Get(':id')
  findOne(@CurrentUser() user, @Param('id') id: string) {
    return this.ordersService.findOne(+id, user.user_id, user.role);
  }

  @Post(':id/cancel')
  cancel(
    @CurrentUser() user,
    @Param('id') id: string,
    @Body() dto: CancelOrderDto,
  ) {
    return this.ordersService.cancelOrder(+id, user.user_id, user.role, dto.reason);
  }

  @Roles(UserRole.ADMIN)
  @Get()
  findAll(@Query() pagination: PaginationQueryDto) {
    return this.ordersService.findAll(pagination);
  }

  @Roles(UserRole.ADMIN)
  @Post(':id/confirm')
  confirmOrder(
    @CurrentUser() user,
    @Param('id') id: number,
  ) {
    return this.ordersService.confirmOrder(id, user.user_id);
  }

  @Roles(UserRole.ADMIN)
  @Post(':id/complete')
  completeOrder(
    @CurrentUser() user,
    @Param('id') id: number,
  ) {
    return this.ordersService.completeOrder(id, user.user_id);
  }

  @Get(':id/status-history')
  getStatusHistory(@CurrentUser() user, @Param('id') id: string) {
    return this.ordersService.getStatusHistory(+id, user.user_id, user.role);
  }

  @Patch(':id/payment_method')
  @ApiOperation({ summary: 'Thay đổi phương thức thanh toán của đơn hàng' })
  @ApiBody({ type: UpdateOrderPaymentMethodDto })
  @ApiResponse({ status: 200, description: 'Cập nhật phương thức thanh toán thành công' })
  @ApiResponse({ status: 400, description: 'Dữ liệu không hợp lệ' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  updatePaymentMethod(
    @CurrentUser() user,
    @Param('id') id: string,
    @Body() dto: UpdateOrderPaymentMethodDto,
  ) {
    return this.ordersService.updatePaymentMethod(+id, dto.payment_method, user.user_id, user.role);
  }
}
