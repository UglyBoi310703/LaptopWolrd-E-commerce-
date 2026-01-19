import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Brand } from './entities/brand.entity';
import { Category } from '../categories/entities/category.entity';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class BrandsService {
    constructor(
        @InjectRepository(Brand)
        private readonly brandRepository: Repository<Brand>,
        @InjectRepository(Category)
        private readonly categoryRepository: Repository<Category>,
    ) { }

    async create(createBrandDto: CreateBrandDto): Promise<Brand> {
        const brand = this.brandRepository.create({
            brand_name: createBrandDto.brand_name,
            slug: createBrandDto.slug,
            description: createBrandDto.description,
            is_active: createBrandDto.is_active !== undefined ? createBrandDto.is_active : true,
            image_url: createBrandDto.image_url,
            image_public_id:createBrandDto.image_public_id
        });

        return this.brandRepository.save(brand);
    }

    async findAll(pagination: PaginationQueryDto = new PaginationQueryDto()): Promise<{ success: boolean; data?: Brand[]; message?: string, total?: number }> {
        const { page = 1, limit = 20 } = pagination;
        const [items, total] = await this.brandRepository.findAndCount({

            relations: ['products', 'categories'],
            skip: (page - 1) * limit,
            take: limit,
        });
        return {
            success: true,
            data: items,
            message: 'Brands found successfully',
            total: total,
        };
    }

    async findById(id: number): Promise<{ success: boolean; data?: Brand, message?: string, total?: number }> {
        const brand = await this.brandRepository.findOne({
            where: { brand_id: id },
            relations: ['products', 'categories'],
        });
        if (!brand) return { success: false, message: 'Brand not found' };
        return { success: true, data: brand, message: 'Brand found successfully' };
    }

    async findBySlug(slug: string): Promise<{ success: boolean; data?: Brand, message?: string, total?: number }> {
        const brand = await this.brandRepository.findOne({
            where: { slug },
            relations: ['products', 'categories'],
        });
        if (!brand) return { success: false, message: 'Brand not found' };
        return { success: true, data: brand, message: 'Brand found successfully' };
    }

    async update(id: number, updateBrandDto: UpdateBrandDto): Promise<{ success: boolean; message: string, total?: number }> {
        const brandResult = await this.findById(id);
        if (!brandResult.success || !brandResult.data) {
            return { success: false, message: 'Brand not found' };
        }

        const brand = brandResult.data;
        if (updateBrandDto.brand_name) brand.brand_name = updateBrandDto.brand_name;
        if (updateBrandDto.slug) brand.slug = updateBrandDto.slug;
        if (updateBrandDto.description !== undefined) brand.description = updateBrandDto.description;
        if (updateBrandDto.image_url !== undefined) brand.image_url = updateBrandDto.image_url;
        if (updateBrandDto.image_public_id !== undefined) brand.image_public_id = updateBrandDto.image_public_id;
        if (updateBrandDto.is_active !== undefined) brand.is_active = updateBrandDto.is_active;

        await this.brandRepository.save(brand);
        return { success: true, message: 'Brand updated successfully', total: brand.products?.length || 0 };
    }

    async remove(id: number): Promise<void> {
        await this.brandRepository.delete(id);
    }
}
