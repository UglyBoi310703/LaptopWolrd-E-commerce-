import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsOptional,
  IsNumber,
  IsString,
  IsBoolean,
  Min,
  IsObject,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProductImageDto } from './product-image.dto';

export class UpdateProductDto {
  @ApiPropertyOptional({ description: 'Product name', example: 'iPhone 15 Pro Max' })
  @IsOptional()
  @IsString()
  product_name?: string;

  @ApiPropertyOptional({ description: 'URL friendly slug for product', example: 'iphone-15-pro-max' })
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiPropertyOptional({ description: 'Unique product SKU code', example: 'IPH15PM256' })
  @IsOptional()
  @IsString()
  sku?: string;

  @ApiPropertyOptional({ 
    description: 'Brand ID (nullable nếu không có brand)', 
    example: 1,
    nullable: true 
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  brand_id?: number | null;

  @ApiPropertyOptional({ description: 'Category ID', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  category_id?: number;

  @ApiPropertyOptional({ description: 'Original price before discount', example: 29990000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  original_price?: number;

  @ApiPropertyOptional({ description: 'Selling price (can be discounted)', example: 27990000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  selling_price?: number;

  @ApiPropertyOptional({ 
    description: 'Stock quantity - DEPRECATED: Tồn kho được tính tự động từ serials. Không nên cập nhật thủ công.', 
    example: 0,
    deprecated: true
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  stock_quantity?: number;

  @ApiPropertyOptional({ 
    description: 'Short product description',
    example: 'iPhone 15 Pro Max với chip A17 Pro mạnh mẽ' 
  })
  @IsOptional()
  @IsString()
  short_description?: string;

  @ApiPropertyOptional({ 
    description: 'Full detailed product description',
    example: 'Mô tả chi tiết về sản phẩm...' 
  })
  @IsOptional()
  @IsString()
  full_description?: string;

  @ApiPropertyOptional({ 
    description: 'Product specifications as JSON object',
    example: {
      screen: '6.7 inch',
      chip: 'A17 Pro',
      camera: '48MP'
    }
  })
  @IsOptional()
  @IsObject()
  specifications?: Record<string, any>;

  @ApiPropertyOptional({ 
    description: 'Whether product is featured',
    example: false 
  })
  @IsOptional()
  @IsBoolean()
  is_featured?: boolean;

  @ApiPropertyOptional({ 
    description: 'Whether product is active',
    example: true 
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  // ═══════════════════════════════════════════════════════════
  // IMAGES - QUAN TRỌNG: Array of Objects (không phải array of strings)
  // ═══════════════════════════════════════════════════════════
  
  @ApiPropertyOptional({ 
    type: [ProductImageDto],
    description: 'Array of image objects. Khi update, gửi toàn bộ images mới (bao gồm cả ảnh cũ giữ lại và ảnh mới). Backend sẽ tự động xóa ảnh cũ không còn trong list.',
    example: [
      {
        image_url: 'https://res.cloudinary.com/demo/image/upload/v123/ecommerce/products/abc.jpg',
        image_public_id: 'ecommerce/products/abc123',
        is_primary: true
      },
      {
        image_url: 'https://res.cloudinary.com/demo/image/upload/v123/ecommerce/products/def.jpg',
        image_public_id: 'ecommerce/products/def456',
        is_primary: false
      }
    ]
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Product must have at least 1 image' })
  @ValidateNested({ each: true })
  @Type(() => ProductImageDto)
  images?: ProductImageDto[];

  // NOTE: sold_count and view_count are NOT editable - they auto-increment based on orders and views
}