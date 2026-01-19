import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { CreateVNPayPaymentDto } from './dto/create-vnpay-payment.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.paymentsService.findAll();
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  updateStatus(@Param('id') id: string, @Body() dto: UpdatePaymentDto) {
    return this.paymentsService.updateStatus(id, dto.status);
  }

  @Post('vnpay/create-payment-url')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Tạo URL thanh toán VNPay' })
  async createVNPayPaymentUrl(
    @CurrentUser() user,
    @Body() dto: CreateVNPayPaymentDto,
    @Req() req: Request,
  ) {
    // ✅ FIX: Chuyển IPv6 ::1 thành IPv4 127.0.0.1
    let ipAddress = (req.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      req.socket.remoteAddress ||
      '127.0.0.1';
    
    // Chuyển IPv6 localhost thành IPv4
    if (ipAddress === '::1' || ipAddress === '::ffff:127.0.0.1') {
      ipAddress = '127.0.0.1';
    }
  
    // Backend tự lấy tất cả thông tin từ order_id, frontend chỉ cần truyền order_id
    return this.paymentsService.createVNPayPaymentUrl(
      dto.order_id,
      user.user_id,
      ipAddress,
    );
  }

  @Get('vnpay-ipn')
  @ApiOperation({ summary: 'IPN callback từ VNPay (không cần auth)' })
  async vnpayIpn(@Query() params: any, @Req() req: Request, @Res() res: Response) {
    // Pass both parsed params and raw URL for verification
    const rawUrl = req.url || req.originalUrl || '';
    const result = await this.paymentsService.handleVNPayIpn(params, rawUrl);
    res.status(200).json(result);
  }

  @Get('vnpay-return')
  @ApiOperation({ summary: 'Return URL từ VNPay sau khi thanh toán' })
  async vnpayReturn(@Query() params: any, @Req() req: Request) {
    // Pass both parsed params and raw URL for verification
    const rawUrl = req.url || req.originalUrl || '';
    return this.paymentsService.handleVNPayReturn(params, rawUrl);
  }

  @Get('vnpay/config-check')
  @ApiOperation({ summary: 'Kiểm tra cấu hình VNPay (debug endpoint)' })
  async checkVNPayConfig() {
    return this.paymentsService.checkVNPayConfig();
  }
}
