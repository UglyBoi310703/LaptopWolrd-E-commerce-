import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProductImageDto {
  @ApiProperty({ description: 'Image URL from Cloudinary', example: 'https://res.cloudinary.com/demo/image/upload/v123/products/abc.jpg' })
  @IsString()
  @IsNotEmpty()
  image_url: string;

  @ApiProperty({ description: 'Image public ID from Cloudinary', example: 'products/abc123' })
  @IsString()
  @IsNotEmpty()
  image_public_id: string;

  @ApiPropertyOptional({ description: 'Whether this is the primary image', default: false })
  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;
}