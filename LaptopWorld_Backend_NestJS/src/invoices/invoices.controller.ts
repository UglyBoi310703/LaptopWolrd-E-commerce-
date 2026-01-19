import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Patch,
  UseGuards,
  Res,
  Query,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { CreatePosInvoiceDto } from './dto/create-pos-invoice.dto';
import { CreateInvoiceFromOrderDto } from './dto/create-invoice-from-order.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { UpdateInvoiceStatusDto } from './dto/update-invoice-status.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { PaymentMethod } from '../common/enums/payment-method.enum';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { FilterInvoiceDto } from './dto/filter-invoice.dto';

@ApiTags('invoices')
@Controller('invoices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  /**
   * Tạo hóa đơn POS (bán trực tiếp tại cửa hàng)
   */
  @Post('pos')
  createPosInvoice(@Body() createDto: CreatePosInvoiceDto) {
    return this.invoicesService.createPosInvoice(createDto);
  }

  /**
   * Tạo hóa đơn từ Order online (sau khi admin xác nhận và gán serial)
   */
  @Post('from-order')
  createFromOrder(@Body() createDto: CreateInvoiceFromOrderDto) {
    return this.invoicesService.createFromOrder(createDto);
  }

  /**
   * DEPRECATED: Sử dụng POST /pos thay thế
   */
  @Post()
  create(@Body() createInvoiceDto: CreateInvoiceDto) {
    return this.invoicesService.create(createInvoiceDto);
  }

  @Get()
  findAll(
    @Query() filter: FilterInvoiceDto,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.invoicesService.findAll(filter, pagination);
  }

  /**
   * Lấy danh sách hóa đơn POS ở trạng thái DRAFT
   */
  @Get('pos/draft')
  findPosDraftInvoices() {
    return this.invoicesService.findPosDraftInvoices();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.invoicesService.findOne(+id);
  }

  @Get('serial/:serialId')
  findBySerial(@Param('serialId') serialId: string) {
    return this.invoicesService.findBySerial(+serialId);
  }

  @Put(':id')
  updateInvoice(
    @Param('id') id: string,
    @Body() updateDto: UpdateInvoiceDto,
  ) {
    return this.invoicesService.updateInvoice(+id, updateDto);
  }

  /**
   * Cập nhật trạng thái hóa đơn
   */
  @Patch(':id/status')
  updateInvoiceStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateInvoiceStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.invoicesService.updateInvoiceStatus(+id, updateStatusDto, user.user_id);
  }

  /**
   * Đánh dấu hóa đơn POS là đã thanh toán và kích hoạt bảo hành
   */
  @Post('pos/:id/paid')
  markPosInvoiceAsPaid(
    @Param('id') id: string,
    @Body('payment_method') payment_method: PaymentMethod,
    @CurrentUser() user: any,
  ) {
    return this.invoicesService.markPosInvoiceAsPaid(+id, payment_method, user.user_id);
  }

  /**
   * Hủy hóa đơn
   */
  @Post(':id/cancel')
  cancelInvoice(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.invoicesService.cancelInvoice(+id, user.user_id);
  }

  @Get(':id/pdf')
  async downloadPDF(@Param('id') id: string, @Res() res: Response) {
    const pdfBuffer = await this.invoicesService.generatePDF(+id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="invoice-${id}.pdf"`,
    );
    res.send(pdfBuffer);
  }
}

