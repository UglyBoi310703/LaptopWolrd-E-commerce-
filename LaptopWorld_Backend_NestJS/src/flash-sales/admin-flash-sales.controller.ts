import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    UseGuards,
    HttpCode,
    HttpStatus,
  } from '@nestjs/common';
  import { FlashSalesService } from './flash-sales.service';
  import { CreateFlashSaleDto } from './dto/create-flash-sale.dto';
  import { UpdateFlashSaleDto } from './dto/update-flash-sale.dto';
  import { AddProductToFlashSaleDto } from './dto/add-flash-sale-product.dto';  
  import { UpdateFlashSaleProductDto } from './dto/update-flash-sale-product.dto';
  import { JwtAuthGuard } from 'common/guards/jwt-auth.guard';
  import { RolesGuard } from 'common/guards/roles.guard';
  import { Roles } from 'common/decorators/roles.decorator';
  import { QueryFlashSaleDto } from './dto/query-flash-sale.dto';
  import { UserRole } from 'common/enums/user-role.enum';
  import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
  
  @ApiTags('admin/flash-sales')
  @Controller('admin/flash-sales')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  export class AdminFlashSalesController {
    constructor(private readonly flashSalesService: FlashSalesService) {}
  
    /**
     * Tạo Flash Sale mới
     * POST /admin/flash-sales
     */
    @Post()
    @ApiOperation({ summary: 'Tạo Flash Sale mới' })
    @ApiResponse({ status: 201, description: 'Tạo Flash Sale thành công' })
    @ApiResponse({ status: 400, description: 'Dữ liệu không hợp lệ' })
    @ApiBody({ type: CreateFlashSaleDto })
    async create(@Body() createFlashSaleDto: CreateFlashSaleDto) {
      const flashSale = await this.flashSalesService.create(createFlashSaleDto);
      return {
        message: 'Tạo Flash Sale thành công',
        data: flashSale,
      };
    }
  
    /**
     * Lấy danh sách Flash Sale với phân trang
     * GET /admin/flash-sales?page=1&limit=10&status=ONGOING
     */
    @Get()
    @ApiOperation({ summary: 'Lấy danh sách Flash Sale với phân trang' })
    @ApiResponse({ status: 200, description: 'Lấy danh sách thành công' })
    async findAll(@Query() queryDto: QueryFlashSaleDto) {
      return await this.flashSalesService.findAll(queryDto);
    }
  
    /**
     * Lấy chi tiết Flash Sale
     * GET /admin/flash-sales/:id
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
  
    /**
     * Cập nhật Flash Sale
     * PATCH /admin/flash-sales/:id
     */
    @Patch(':id')
    @ApiOperation({ summary: 'Cập nhật Flash Sale' })
    @ApiParam({ name: 'id', type: Number, description: 'ID của Flash Sale' })
    @ApiResponse({ status: 200, description: 'Cập nhật thành công' })
    @ApiResponse({ status: 404, description: 'Không tìm thấy Flash Sale' })
    @ApiBody({ type: UpdateFlashSaleDto })
    async update(
      @Param('id') id: number,
      @Body() updateFlashSaleDto: UpdateFlashSaleDto,
    ) {
      const flashSale = await this.flashSalesService.update(id, updateFlashSaleDto);
      return {
        message: 'Cập nhật Flash Sale thành công',
        data: flashSale,
      };
    }
  
    /**
     * Xóa Flash Sale (soft delete)
     * DELETE /admin/flash-sales/:id
     */
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Xóa Flash Sale (soft delete)' })
    @ApiParam({ name: 'id', type: Number, description: 'ID của Flash Sale' })
    @ApiResponse({ status: 204, description: 'Xóa thành công' })
    @ApiResponse({ status: 404, description: 'Không tìm thấy Flash Sale' })
    async remove(@Param('id') id: number) {
      await this.flashSalesService.remove(id);
    }
  
    /**
     * Thêm sản phẩm vào Flash Sale
     * POST /admin/flash-sales/:id/products
     */
    @Post(':id/products')
    @ApiOperation({ summary: 'Thêm sản phẩm vào Flash Sale' })
    @ApiParam({ name: 'id', type: Number, description: 'ID của Flash Sale' })
    @ApiResponse({ status: 201, description: 'Thêm sản phẩm thành công' })
    @ApiResponse({ status: 400, description: 'Dữ liệu không hợp lệ hoặc Flash Sale đang diễn ra' })
    @ApiResponse({ status: 404, description: 'Không tìm thấy Flash Sale hoặc sản phẩm' })
    @ApiBody({ type: AddProductToFlashSaleDto })
    async addProduct(
      @Param('id') id: number,
      @Body() addProductDto: AddProductToFlashSaleDto,
    ) {
      const flashSaleProduct = await this.flashSalesService.addProduct(
        id,
        addProductDto,
      );
      return {
        message: 'Thêm sản phẩm vào Flash Sale thành công',
        data: flashSaleProduct,
      };
    }
    /**
     * chỉnh sửa sản phẩm trong Flash Sale
     * PATCH /admin/flash-sales/:id/products/:product_id
     */
    @Patch(':id/products/:productId')
    @ApiOperation({ summary: 'Chỉnh sửa sản phẩm trong Flash Sale' })
    @ApiParam({ name: 'id', type: Number, description: 'ID của Flash Sale' })
    @ApiParam({ name: 'productId', type: Number, description: 'ID của sản phẩm' })
    @ApiResponse({ status: 200, description: 'Cập nhật sản phẩm thành công' })
    @ApiResponse({ status: 404, description: 'Không tìm thấy Flash Sale hoặc sản phẩm' })
    @ApiBody({ type: UpdateFlashSaleProductDto })
    async updateProduct(
      @Param('id') id: number,
    @Param('productId') productId: number,
      @Body() updateProductDto: UpdateFlashSaleProductDto,
    ) {
      const flashSaleProduct = await this.flashSalesService.updateProduct(id, productId, updateProductDto);
      return {
        message: 'Chỉnh sửa sản phẩm trong Flash Sale thành công',
        data: flashSaleProduct,
      };
    }
    /**
     * Xóa sản phẩm khỏi Flash Sale
     * DELETE /admin/flash-sales/:id/products/:product_id
     */
    @Delete(':id/products/:product_id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Xóa sản phẩm khỏi Flash Sale' })
    @ApiParam({ name: 'id', type: Number, description: 'ID của Flash Sale' })
    @ApiParam({ name: 'product_id', type: Number, description: 'ID của sản phẩm' })
    @ApiResponse({ status: 204, description: 'Xóa sản phẩm thành công' })
    @ApiResponse({ status: 400, description: 'Flash Sale đang diễn ra hoặc sản phẩm đã có đơn hàng' })
    @ApiResponse({ status: 404, description: 'Không tìm thấy Flash Sale hoặc sản phẩm' })
    async removeProduct(
      @Param('id') id: number,
      @Param('product_id') productId: number,
    ) {
      await this.flashSalesService.removeProduct(id, +productId);
    }
  
    /**
     * Cập nhật trạng thái Flash Sale thủ công
     * POST /admin/flash-sales/update-statuses/:id
     */
    @Post('update-statuses/:id')
    @ApiOperation({ summary: 'Cập nhật trạng thái Flash Sale thủ công' })
    @ApiParam({ name: 'id', type: Number, description: 'ID của Flash Sale' })
    @ApiResponse({ status: 200, description: 'Cập nhật trạng thái thành công' })
    @ApiResponse({ status: 404, description: 'Không tìm thấy Flash Sale' })
    async updateStatuses(@Param('id') id: number) {
      await this.flashSalesService.updateFlashSaleStatus(id);   
      return {
        message: 'Cập nhật trạng thái Flash Sale thành công',
      };
    }
  }