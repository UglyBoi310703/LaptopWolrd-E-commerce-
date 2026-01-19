import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsBoolean,
  Min,
  IsObject,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProductImageDto } from './product-image.dto';
export class CreateProductDto {
  @ApiProperty({ description: 'Product name', example: 'iPhone 15 Pro Max' })
  @IsString()
  @IsNotEmpty()
  product_name: string;

  @ApiProperty({ description: 'URL friendly slug for product', example: 'iphone-15-pro-max' })
  @IsString()
  @IsNotEmpty()
  slug: string;

  @ApiProperty({ description: 'Unique product SKU code', example: 'IPH15PM256' })
  @IsString()
  @IsNotEmpty()
  sku: string;

  @ApiPropertyOptional({ 
    description: 'Brand ID (nullable nếu không có brand)', 
    example: 1,
    nullable: true 
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  brand_id?: number | null;

  @ApiProperty({ description: 'Category ID', example: 1 })
  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  category_id: number;

  @ApiProperty({ description: 'Original price before discount', example: 29990000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  original_price: number;

  @ApiProperty({ description: 'Selling price (can be discounted)', example: 27990000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  selling_price: number;

  @ApiPropertyOptional({ 
    description: 'Stock quantity - DEPRECATED: Tồn kho được tính tự động từ serials. Không cần nhập khi tạo sản phẩm mới.', 
    example: 0,
    deprecated: true
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  stock_quantity?: number;

  @ApiPropertyOptional({ 
    description: 'Short product description (max 500 chars)',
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
    default: false,
    example: false 
  })
  @IsOptional()
  @IsBoolean()
  is_featured?: boolean;

  @ApiPropertyOptional({ 
    description: 'Whether product is active', 
    default: true,
    example: true 
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  // ═══════════════════════════════════════════════════════════
  // IMAGES - QUAN TRỌNG: Array of Objects (không phải array of strings)
  // ═══════════════════════════════════════════════════════════
  
  @ApiProperty({ 
    type: [ProductImageDto],
    description: 'Array of image objects from Cloudinary. Phải có ít nhất 1 ảnh.',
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
  @IsArray()
  @ArrayMinSize(1, { message: 'Product must have at least 1 image' })
  @ValidateNested({ each: true })
  @Type(() => ProductImageDto)
  images: ProductImageDto[];
}