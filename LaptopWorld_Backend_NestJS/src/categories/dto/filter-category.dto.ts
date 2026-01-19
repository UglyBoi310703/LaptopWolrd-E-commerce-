import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';

export class FilterCategoryDto {
    @ApiPropertyOptional({ description: 'Search by category name or description' })
    @IsOptional()
    @IsString()
    keyword?: string;

    @ApiPropertyOptional({ description: 'Filter by active status', example: 'true', enum: ['true', 'false'] })
    @IsOptional()
    @Transform(({ obj }) => {
        // Handle both is_active and isActive from query params
        const value = obj.is_active !== undefined ? obj.is_active : obj.isActive;
        if (value === 'true' || value === true) return true;
        if (value === 'false' || value === false) return false;
        return undefined;
    }, { toClassOnly: true })
    @IsBoolean()
    is_active?: boolean;
}
