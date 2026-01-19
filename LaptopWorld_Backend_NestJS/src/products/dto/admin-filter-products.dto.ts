import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';
import { IsNumber, IsOptional, IsString, IsBoolean, Min } from 'class-validator';

export class AdminFilterProductsDto {
    @ApiPropertyOptional({ description: 'Search by product name or SKU' })
    @IsOptional()
    @IsString()
    search?: string;

    @ApiPropertyOptional({ description: 'Filter by category ID' })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    categoryId?: number;

    @ApiPropertyOptional({ description: 'Filter by brand ID' })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    brandId?: number;

    @ApiPropertyOptional({ description: 'Filter by product status (true=active, false=inactive)' })
    @IsOptional()
    @Transform(({ obj }) => {
        // Handle both is_active and isActive from query params
        const value = obj.is_active !== undefined ? obj.is_active : obj.isActive;
        if (value === 'true' || value === true) return true;
        if (value === 'false' || value === false) return false;
        return undefined;
    }, { toClassOnly: true })
    @IsBoolean()
    isActive?: boolean;

    @ApiPropertyOptional({ description: 'Filter by featured status' })
    @IsOptional()
    @Transform(({ obj }) => {
        // Handle both is_featured and isFeatured from query params
        const value = obj.is_featured !== undefined ? obj.is_featured : obj.isFeatured;
        if (value === 'true' || value === true) return true;
        if (value === 'false' || value === false) return false;
        return undefined;
    }, { toClassOnly: true })
    @IsBoolean()
    isFeatured?: boolean;

    @ApiPropertyOptional({ description: 'Minimum price' })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    minPrice?: number;

    @ApiPropertyOptional({ description: 'Maximum price' })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    maxPrice?: number;

    @ApiPropertyOptional({ description: 'Sort by field (name, price, created_at, sold_count, view_count)' })
    @IsOptional()
    @IsString()
    sortBy?: string;

    @ApiPropertyOptional({ description: 'Sort order (asc, desc)' })
    @IsOptional()
    @IsString()
    sortOrder?: 'asc' | 'desc';
}
