import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
  Request,
  Res,
  Query,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { WarehousesService } from './warehouses.service';
import { CreateWarehouseReceiptDto } from './dto/create-warehouse-receipt.dto';
import { CreateWarehouseIssueDto } from './dto/create-warehouse-issue.dto';
import { UpdateWarehouseReceiptDto } from './dto/update-warehouse-receipt.dto';
import { UpdateWarehouseIssueDto } from './dto/update-warehouse-issue.dto';
import { FilterInventoryDto } from './dto/filter-inventory.dto';
import { FilterWarehouseReceiptDto } from './dto/filter-warehouse-receipt.dto';
import { FilterWarehouseIssueDto } from './dto/filter-warehouse-issue.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@ApiTags('warehouses')
@Controller('warehouses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class WarehousesController {
  constructor(private readonly warehousesService: WarehousesService) {}

  // ========== PHIẾU NHẬP KHO ==========
  @Post('receipts')
  createReceipt(
    @Body() createDto: CreateWarehouseReceiptDto,
    @Request() req: any,
  ) {
    return this.warehousesService.createReceipt(createDto, req.user.user_id);
  }

  @Get('receipts')
  findAllReceipts(
    @Query() filter: FilterWarehouseReceiptDto,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.warehousesService.findAllReceipts(filter, pagination);
  }

  @Get('receipts/:id')
  findReceiptById(@Param('id') id: string) {
    return this.warehousesService.findReceiptById(+id);
  }

  @Post('receipts/:id/confirm')
  confirmReceipt(@Param('id') id: string) {
    return this.warehousesService.confirmReceipt(+id);
  }

  @Put('receipts/:id')
  updateReceipt(
    @Param('id') id: string,
    @Body() updateDto: UpdateWarehouseReceiptDto,
  ) {
    return this.warehousesService.updateReceipt(+id, updateDto);
  }

  @Delete('receipts/:id')
  cancelReceipt(@Param('id') id: string) {
    return this.warehousesService.cancelReceipt(+id);
  }

  // ========== PHIẾU XUẤT KHO ==========
  @Post('issues')
  createIssue(
    @Body() createDto: CreateWarehouseIssueDto,
    @Request() req: any,
  ) {
    return this.warehousesService.createIssue(createDto, req.user.user_id);
  }

  @Get('issues')
  findAllIssues(
    @Query() filter: FilterWarehouseIssueDto,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.warehousesService.findAllIssues(filter, pagination);
  }

  @Get('issues/:id')
  findIssueById(@Param('id') id: string) {
    return this.warehousesService.findIssueById(+id);
  }

  @Post('issues/:id/confirm')
  confirmIssue(@Param('id') id: string) {
    return this.warehousesService.confirmIssue(+id);
  }

  @Put('issues/:id')
  updateIssue(
    @Param('id') id: string,
    @Body() updateDto: UpdateWarehouseIssueDto,
  ) {
    return this.warehousesService.updateIssue(+id, updateDto);
  }

  @Delete('issues/:id')
  cancelIssue(@Param('id') id: string) {
    return this.warehousesService.cancelIssue(+id);
  }

  @Get('receipts/:id/pdf')
  async downloadReceiptPDF(@Param('id') id: string, @Res() res: Response) {
    const pdfBuffer = await this.warehousesService.generateReceiptPDF(+id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="receipt-${id}.pdf"`,
    );
    res.send(pdfBuffer);
  }

  @Get('issues/:id/pdf')
  async downloadIssuePDF(@Param('id') id: string, @Res() res: Response) {
    const pdfBuffer = await this.warehousesService.generateIssuePDF(+id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="issue-${id}.pdf"`,
    );
    res.send(pdfBuffer);
  }

  // ========== INVENTORY (TỒN KHO) ==========
  @Get('inventory')
  @ApiOperation({ summary: 'Lấy danh sách tồn kho sản phẩm' })
  getInventory(@Query() filter: FilterInventoryDto) {
    return this.warehousesService.getInventory({
      search: filter.search,
      status: filter.status || 'all',
    });
  }

  @Get('inventory/stats')
  @ApiOperation({ summary: 'Lấy thống kê tồn kho' })
  getInventoryStats() {
    return this.warehousesService.getInventoryStats();
  }
}

