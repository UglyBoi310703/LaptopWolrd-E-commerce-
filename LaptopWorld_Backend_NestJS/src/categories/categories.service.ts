import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Category } from './entities/category.entity';
import { Brand } from '../brands/entities/brand.entity';
import { UploadService } from '../upload/upload.service';
import { ProductsService } from '../products/products.service';
import { FlashSalesService } from '../flash-sales/flash-sales.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { FilterCategoryDto } from './dto/filter-category.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Brand)
    private readonly brandRepository: Repository<Brand>,
    private readonly uploadService: UploadService,
    private readonly productsService: ProductsService,
    private readonly flashSalesService: FlashSalesService,
  ) { }

  private generateSlug(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async create(dto: CreateCategoryDto) {
    const category = this.categoryRepository.create({
      name: dto.name,
      slug: dto.slug || this.generateSlug(dto.name),
      description: dto.description,
      parent_id: dto.parentId ? parseInt(dto.parentId) : undefined,
      is_active: dto.is_active !== undefined ? dto.is_active : true,
      image_url: dto.image_url || dto.img_url, // Support both image_url and img_url
      image_public_id: dto.image_public_id,
    });

    if (dto.brand_ids && dto.brand_ids.length > 0) {
      const brands = await this.brandRepository.find({
        where: { brand_id: In(dto.brand_ids) }
      });
      category.brands = brands;
    }

    return this.categoryRepository.save(category);
  }

  async findAll(
    filter: FilterCategoryDto = new FilterCategoryDto(),
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 20 } = pagination;
    const query = this.categoryRepository
      .createQueryBuilder('category')
      .leftJoinAndSelect('category.parent', 'parent')
      .leftJoinAndSelect('category.children', 'children')
      .leftJoinAndSelect('category.brands', 'brands')
      .leftJoinAndSelect('category.products', 'products', 'products.is_active = :isActive', { isActive: true })
      .leftJoinAndSelect('products.images', 'productImages')
      .leftJoinAndSelect('products.reviews', 'productReviews')
      .leftJoinAndSelect('products.brand', 'productBrand');

    // Filter by keyword (search in name or description)
    if (filter.keyword) {
      query.andWhere(
        '(category.name LIKE :keyword OR category.description LIKE :keyword)',
        { keyword: `%${filter.keyword}%` }
      );
    }

    // Filter by is_active status
    if (filter.is_active !== undefined) {
      query.andWhere('category.is_active = :is_active', {
        is_active: filter.is_active,
      });
    }

    query.skip((page - 1) * limit).take(limit);

    const [items, total] = await query.getManyAndCount();

    // Thu thập tất cả product IDs từ tất cả categories để sync stock quantity
    const allProductIds: number[] = [];
    items.forEach(item => {
      if (item.products && item.products.length > 0) {
        allProductIds.push(...item.products.map(p => p.product_id));
      }
    });
    
    // Sync stock quantity cho tất cả products (nếu có)
    if (allProductIds.length > 0) {
      await this.productsService.syncStockQuantityForProducts(allProductIds);
    }

    // Add product count to each category using COUNT query and filter active products
    // Đồng thời thêm available_quantity cho products
    const itemsWithCount = await Promise.all(
      items.map(async (item) => {
        const result = await this.categoryRepository
          .createQueryBuilder('category')
          .leftJoin('category.products', 'product')
          .where('category.category_id = :id', { id: item.category_id })
          .andWhere('product.is_active = :isActive', { isActive: true })
          .select('COUNT(product.product_id)', 'count')
          .getRawOne();
        
        // Thêm available_quantity và Flash Sale info cho products trong category
        let productsWithAvailableQuantity = item.products;
        if (item.products && item.products.length > 0) {
          // Lấy tất cả product IDs để kiểm tra Flash Sale
          const productIds = item.products.map(p => p.product_id);
          
          // Kiểm tra Flash Sale cho tất cả sản phẩm (song song để tối ưu)
          const flashSalePromises = productIds.map(productId =>
            this.flashSalesService.findActiveFlashSaleProduct(productId)
          );
          const flashSaleResults = await Promise.all(flashSalePromises);
          
          // Tạo map để tra cứu nhanh
          const flashSaleMap = new Map();
          productIds.forEach((productId, index) => {
            if (flashSaleResults[index]) {
              flashSaleMap.set(productId, flashSaleResults[index]);
            }
          });
          
          productsWithAvailableQuantity = item.products.map(product => {
            const availableQuantity = Math.max(0, product.stock_quantity - product.reserved_quantity);
            const activeFlashSale = flashSaleMap.get(product.product_id);
            
            return {
              ...product,
              available_quantity: availableQuantity,
              ...(activeFlashSale && {
                flash_sale_price: activeFlashSale.flashSaleProduct.flash_sale_price,
                is_flash_sale: true,
              }),
            } as any;
          });
        }
        
        return {
          ...item,
          products: productsWithAvailableQuantity,
          product_count: parseInt(result?.count || 0, 10),
        };
      })
    );

    return {
      success: true,
      data: {
        items: itemsWithCount,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const category = await this.categoryRepository.findOne({
      where: { category_id: id },
      relations: ['parent', 'children', 'brands', 'products', 'products.images', 'products.brand'],
    });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Filter only active products
    if (category.products) {
      category.products = category.products.filter(product => product.is_active === true);
      
      // Sync stock quantity và thêm available_quantity cho products
      if (category.products.length > 0) {
        const productIds = category.products.map(p => p.product_id);
        await this.productsService.syncStockQuantityForProducts(productIds);
        
        // Reload category để có stock_quantity và reserved_quantity mới nhất
        const reloadedCategory = await this.categoryRepository.findOne({
          where: { category_id: id },
          relations: ['parent', 'children', 'brands', 'products', 'products.images', 'products.brand'],
        });
        
        if (reloadedCategory && reloadedCategory.products) {
          // Lấy tất cả product IDs để kiểm tra Flash Sale
          const productIds = reloadedCategory.products
            .filter(product => product.is_active === true)
            .map(p => p.product_id);
          
          // Kiểm tra Flash Sale cho tất cả sản phẩm (song song để tối ưu)
          const flashSalePromises = productIds.map(productId =>
            this.flashSalesService.findActiveFlashSaleProduct(productId)
          );
          const flashSaleResults = await Promise.all(flashSalePromises);
          
          // Tạo map để tra cứu nhanh
          const flashSaleMap = new Map();
          productIds.forEach((productId, index) => {
            if (flashSaleResults[index]) {
              flashSaleMap.set(productId, flashSaleResults[index]);
            }
          });
          
          // Filter active products và thêm available_quantity + Flash Sale info
          category.products = reloadedCategory.products
            .filter(product => product.is_active === true)
            .map(product => {
              const availableQuantity = Math.max(0, product.stock_quantity - product.reserved_quantity);
              const activeFlashSale = flashSaleMap.get(product.product_id);
              
              return {
                ...product,
                available_quantity: availableQuantity,
                ...(activeFlashSale && {
                  flash_sale_price: activeFlashSale.flashSaleProduct.flash_sale_price,
                  is_flash_sale: true,
                }),
              } as any;
            });
        } else {
          // Fallback: tính available_quantity và Flash Sale từ products hiện có
          const productIds = category.products.map(p => p.product_id);
          
          // Kiểm tra Flash Sale cho tất cả sản phẩm
          const flashSalePromises = productIds.map(productId =>
            this.flashSalesService.findActiveFlashSaleProduct(productId)
          );
          const flashSaleResults = await Promise.all(flashSalePromises);
          
          // Tạo map để tra cứu nhanh
          const flashSaleMap = new Map();
          productIds.forEach((productId, index) => {
            if (flashSaleResults[index]) {
              flashSaleMap.set(productId, flashSaleResults[index]);
            }
          });
          
          category.products = category.products.map(product => {
            const availableQuantity = Math.max(0, product.stock_quantity - product.reserved_quantity);
            const activeFlashSale = flashSaleMap.get(product.product_id);
            
            return {
              ...product,
              available_quantity: availableQuantity,
              ...(activeFlashSale && {
                flash_sale_price: activeFlashSale.flashSaleProduct.flash_sale_price,
                is_flash_sale: true,
              }),
            } as any;
          });
        }
      }
    }

    // Get product count using SQL
    const result = await this.categoryRepository
      .createQueryBuilder('category')
      .leftJoin('category.products', 'product')
      .where('category.category_id = :id', { id })
      .andWhere('product.is_active = :isActive', { isActive: true })
      .select('COUNT(product.product_id)', 'count')
      .getRawOne();

    return {
      ...category,
      product_count: parseInt(result?.count || 0, 10),
    };
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const category = await this.categoryRepository.findOne({
      where: { category_id: id },
    });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Update name and slug
    if (dto.name !== undefined) {
      category.name = dto.name;
      // Auto-generate slug if not provided
      if (!dto.slug) {
        category.slug = this.generateSlug(dto.name);
      }
    }
    if (dto.slug !== undefined) category.slug = dto.slug;
    if (dto.description !== undefined) category.description = dto.description;
    if (dto.parentId !== undefined) category.parent_id = dto.parentId ? parseInt(dto.parentId) : undefined;
    if (dto.is_active !== undefined) category.is_active = dto.is_active;

    // Handle image update (support both image_url and img_url)
    const newImageUrl = dto.image_url || (dto as any).img_url;
    if (newImageUrl !== undefined) {
      // Delete old image from Cloudinary if exists
      if (category.image_public_id) {
        await this.uploadService.deleteImage(category.image_public_id);
      }
      category.image_url = newImageUrl;
      category.image_public_id = dto.image_public_id || undefined; 
    }

    // Handle brand_ids update
    if (dto.brand_ids !== undefined) {
      if (dto.brand_ids.length > 0) {
        const brands = await this.brandRepository.find({
          where: { brand_id: In(dto.brand_ids) }
        });
        category.brands = brands;
      } else {
        category.brands = [];
      }
    }

    return this.categoryRepository.save(category);
  }

  async remove(id: number) {
    const category = await this.categoryRepository.findOne({
      where: { category_id: id },
    });
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return this.categoryRepository.remove(category);
  }

}