import { IsString, IsOptional, IsUrl, IsNumber, IsArray, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateBrandDto {
    @ApiProperty()
    @IsString()
    brand_name: string;

    @ApiProperty()
    @IsString()
    slug: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ description: 'Whether brand is active', default: true })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    is_active?: boolean;

    @ApiPropertyOptional({ description: 'Brand image URL (from Cloudinary)' })
    @IsOptional()
    @IsString()
    image_url?: string;
  
    @ApiPropertyOptional({ description: 'Brand image public ID (from Cloudinary)' })
    @IsOptional()
    @IsString()
    image_public_id?: string;

 
}
