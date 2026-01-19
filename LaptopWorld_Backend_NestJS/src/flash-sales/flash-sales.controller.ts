import {
    Controller,
    Get,
    Param,
  } from '@nestjs/common';
  import { FlashSalesService } from './flash-sales.service';
  import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
  
  @ApiTags('flash-sales')
  @Controller('flash-sales')
  export class FlashSalesController {
    constructor(private readonly flashSalesService: FlashSalesService) {}
  
    /**
     * Lấy danh sách Flash Sale đang diễn ra
     * GET /flash-sales
     */
    @Get()
    @ApiOperation({ summary: 'Lấy danh sách Flash Sale đang diễn ra' })
    @ApiResponse({ status: 200, description: 'Lấy danh sách thành công' })
    async getOngoingFlashSales() {
      const flashSales = await this.flashSalesService.getOngoingFlashSales();
      return {
        message: 'Lấy danh sách Flash Sale đang diễn ra thành công',
        data: flashSales,
      };
    }
  
    /**
     * Lấy danh sách Flash Sale sắp diễn ra
     * GET /flash-sales/upcoming
     */
    @Get('upcoming')
    @ApiOperation({ summary: 'Lấy danh sách Flash Sale sắp diễn ra' })
    @ApiResponse({ status: 200, description: 'Lấy danh sách thành công' })
    async getUpcomingFlashSales() {
      const flashSales = await this.flashSalesService.getUpcomingFlashSales();
      return {
        message: 'Lấy danh sách Flash Sale sắp diễn ra thành công',
        data: flashSales,
      };
    }
  
    /**
     * Lấy chi tiết Flash Sale
     * GET /flash-sales/:id
     */
    @Get(':id')
    @ApiOperation({ summary: 'Lấy chi tiết Flash Sale' })
    @ApiParam({ name: 'id', type: Number, description: 'ID của Flash Sale' })
    @ApiResponse({ status: 200, description: 'Lấy chi tiết thành công' })
    @ApiResponse({ status: 404, description: 'Không tìm thấy Flash Sale' })
    async findOne(@Param('id') id: number) {
      const flashSale = await this.flashSalesService.findOne(id);
      return {
        data: flashSale,
      };
    }
  }