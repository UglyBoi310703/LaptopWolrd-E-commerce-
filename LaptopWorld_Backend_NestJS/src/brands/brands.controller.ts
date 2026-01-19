import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards, Query, Patch } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { BrandsService } from './brands.service';
import { Brand } from './entities/brand.entity';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('brands')
@Controller('brands')
export class BrandsController {
    constructor(private readonly brandsService: BrandsService) { }

    @Get()
    async findAll(@Query() pagination: PaginationQueryDto): Promise<{ data?: Brand[]; message?: string, total?: number }>{
        const data = await this.brandsService.findAll(pagination);
        return {data:data.data, message: data.message, total: data.total };
    }

    @Get('slug/:slug')
    async findBySlug(@Param('slug') slug: string): Promise<{ success: boolean; data?: Brand; message?: string }> {
        const data = await this.brandsService.findBySlug(slug);
        if (!data.success) {
            return { success: false, message: data.message };
        }
        return { success: true, data: data.data, message: data.message };
    }

    @Get(':id')
    async findById(@Param('id') id: number): Promise<{ data?: Brand; message?: string }> {
        const data = await this.brandsService.findById(+id);
        return { data: data.data, message: data.message };
    }

    @ApiBearerAuth()
    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    async create(@Body() createBrandDto: CreateBrandDto): Promise<{ success: boolean; data: Brand; message: string }> {
        const data = await this.brandsService.create(createBrandDto);
        return { success: true, data, message: 'Thêm thương hiệu thành công' };
    }

    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @Patch(':id')
    async update(@Param('id') id: string, @Body() dto: UpdateBrandDto): Promise<{ success: boolean; message: string }> {
        await this.brandsService.update(+id, dto);
        return { success: true, message: 'Cập nhật thương hiệu thành công' };
    }

    @ApiBearerAuth()
    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    async remove(@Param('id') id: number): Promise<{ success: boolean; message: string }> {
        await this.brandsService.remove(id);
        return { success: true, message: 'Xóa thương hiệu thành công' };
    }
}
