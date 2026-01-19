import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository, In } from 'typeorm';
import { Product } from './entities/product.entity';
import { ProductImage } from './entities/product-image.entity';
import { UploadService } from '../upload/upload.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Category } from '../categories/entities/category.entity';
import { FilterProductsDto } from './dto/filter-products.dto';
import { AdminFilterProductsDto } from './dto/admin-filter-products.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { CartItem } from '../cart/entities/cart-item.entity';
import { OrderItem } from '../orders/entities/order-item.entity';
import { Review } from '../reviews/entities/review.entity';
import { FlashSaleProduct } from '../flash-sales/entities/flash-sale-product.entity';
import { FlashSale, FlashSaleStatus } from '../flash-sales/entities/flash-sale.entity';
import { Serial, SerialStatus } from '../serials/entities/serial.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductImage)
    private readonly productImageRepository: Repository<ProductImage>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(CartItem)
    private readonly cartItemRepository: Repository<CartItem>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,
    @InjectRepository(FlashSaleProduct)
    private readonly flashSaleProductRepository: Repository<FlashSaleProduct>,
    @InjectRepository(FlashSale)
    private readonly flashSaleRepository: Repository<FlashSale>,
    @InjectRepository(Serial)
    private readonly serialRepository: Repository<Serial>,
    private readonly uploadService: UploadService,
  ) { }
  async create(dto: CreateProductDto) {
    const category = await this.categoryRepository.findOne({
      where: { category_id: +dto.category_id },
    });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Check if SKU already exists
    const existingProduct = await this.productRepository.findOne({
      where: { sku: dto.sku },
    });
    if (existingProduct) {
      throw new BadRequestException(`Product with SKU '${dto.sku}' already exists`);
    }
  
    const { images, category_id, ...productData } = dto;
  
    // Validate and normalize images - auto-set first image as primary if none is marked
    if (images && images.length > 0) {
      const primaryCount = images.filter(img => img.is_primary === true).length;
      
      if (primaryCount === 0) {
        // Auto-set first image as primary if none is marked
        images[0].is_primary = true;
      } else if (primaryCount > 1) {
        // If multiple primary, keep only the first one as primary
        let foundFirst = false;
        images.forEach(img => {
          if (img.is_primary && !foundFirst) {
            foundFirst = true;
          } else if (img.is_primary && foundFirst) {
            img.is_primary = false;
          }
        });
      }
    }
  
    // Create and save product first to get product_id
    // Stock quantity được tính tự động từ serials, mặc định = 0 khi tạo mới
    const product = this.productRepository.create({
      ...productData,
      category: category,
      category_id: category.category_id,
      brand_id: productData.brand_id ?? undefined,
      stock_quantity: productData.stock_quantity ?? 0, // Mặc định = 0, sẽ được tính từ serials
    });
    const savedProduct = await this.productRepository.save(product);
  
    // Create and save product images with product_id
    if (images && images.length > 0) {
      // Validate all images have required fields
      for (const img of images) {
        if (!img.image_url || img.image_url.trim() === '') {
          throw new BadRequestException('All images must have a valid image_url');
        }
      }

      const productImages = images.map((imageDto) =>
        this.productImageRepository.create({
          image_url: imageDto.image_url,
          image_public_id: imageDto.image_public_id,
          product_id: savedProduct.product_id,
          is_primary: imageDto.is_primary ?? false,
        })
      );
      await this.productImageRepository.save(productImages);
    }
  
    // Reload product with images to return complete data
    return this.productRepository.findOne({
      where: { product_id: savedProduct.product_id },
      relations: ['category', 'images', 'reviews', 'brand'],
    });
  }

  async update(id: number, dto: UpdateProductDto) {
    const product = await this.findOne(id);

    // Handle category update if provided
    if (dto.category_id) {
      const category = await this.categoryRepository.findOne({
        where: { category_id: dto.category_id },
      });
      if (!category) {
        throw new NotFoundException('Category not found');
      }
      product.category = category;
      product.category_id = dto.category_id;
    }

    // Update basic fields
    if (dto.product_name !== undefined) product.product_name = dto.product_name;
    if (dto.slug !== undefined) product.slug = dto.slug;
    if (dto.sku !== undefined) {
      // Check if SKU already exists for another product
      const existingProduct = await this.productRepository.findOne({
        where: { sku: dto.sku },
      });
      if (existingProduct && existingProduct.product_id !== id) {
        throw new BadRequestException(`Product with SKU '${dto.sku}' already exists`);
      }
      product.sku = dto.sku;
    }
    if (dto.brand_id !== undefined) {
      product.brand_id = dto.brand_id ?? null as any;
    }
    if (dto.original_price !== undefined) product.original_price = dto.original_price;
    if (dto.selling_price !== undefined) product.selling_price = dto.selling_price;
    // Stock quantity được tính tự động từ serials, không cập nhật thủ công
    // if (dto.stock_quantity !== undefined) product.stock_quantity = dto.stock_quantity;
    if (dto.short_description !== undefined) product.short_description = dto.short_description;
    if (dto.full_description !== undefined) product.full_description = dto.full_description;
    if (dto.specifications !== undefined) product.specifications = dto.specifications;
    if (dto.is_featured !== undefined) product.is_featured = dto.is_featured;
    if (dto.is_active !== undefined) product.is_active = dto.is_active;

    // Save product first
    const updatedProduct = await this.productRepository.save(product);

   // Handle images update if provided (after saving product)
if (dto.images && dto.images.length > 0) {    
  // Validate that at least one image is provided
  

  // Validate all images have required fields
  for (const img of dto.images) {
    if (!img.image_url || img.image_url.trim() === '') {
      throw new BadRequestException('All images must have a valid image_url');
    }
  }

  // Get old images to delete from Cloudinary
  const oldImages = await this.productImageRepository.find({ where: { product_id: id } });

  // Delete all old images for this product
  await this.productImageRepository.delete({ product_id: id });

  // Delete old images from Cloudinary
  for (const oldImage of oldImages) {
    if (oldImage.image_public_id) {
      await this.uploadService.deleteImage(oldImage.image_public_id);
    }
  }

  // Create and save new images
  const newImages = dto.images.map((imageDto) =>
    this.productImageRepository.create({
      image_url: imageDto.image_url,
      image_public_id: imageDto.image_public_id,
      product_id: id,
      is_primary: imageDto.is_primary ?? false,
    })
  );
  await this.productImageRepository.save(newImages);

  // Reload product with new images
  const productWithImages = await this.productRepository.findOne({
    where: { product_id: id },
    relations: ['category', 'images', 'reviews', 'brand'],
  });
  return productWithImages;
}
  }

  async findAll(
    filter: FilterProductsDto = new FilterProductsDto(),
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 20 } = pagination;
    const query = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.brand', 'brand')
      .leftJoinAndSelect('product.images', 'images')
      .where('product.is_active = :isActive', { isActive: true });

    // Search by keyword (product name or SKU)
    if (filter.keyword) {
      query.andWhere(
        '(product.product_name LIKE :keyword OR product.sku LIKE :keyword)',
        { keyword: `%${filter.keyword}%` }
      );
    }

    // Filter by category
    if (filter.category_id) {
      query.andWhere('product.category_id = :categoryId', {
        categoryId: filter.category_id,
      });
    }

    // Filter by multiple brands
    if (filter.brand_ids) {
      const brandIdArray = filter.brand_ids
        .split(',')
        .map(id => parseInt(id.trim(), 10))
        .filter(id => !isNaN(id));

      if (brandIdArray.length > 0) {
        query.andWhere('product.brand_id IN (:...brandIdArray)', {
          brandIdArray,
        });
      }
    }

    // Filter by price range
    if (filter.min_price !== undefined) {
      query.andWhere('product.selling_price >= :minPrice', { minPrice: filter.min_price });
    }
    if (filter.max_price !== undefined) {
      query.andWhere('product.selling_price <= :maxPrice', { maxPrice: filter.max_price });
    }

    // Pagination
    query.skip((page - 1) * limit).take(limit);
    query.orderBy('product.created_at', 'DESC');

    const [items, total] = await query.getManyAndCount();
    
    // Tính tồn kho động cho tất cả sản phẩm
    await this.syncStockQuantityForProducts(items.map(p => p.product_id));
    
    // Reload để lấy stock_quantity mới nhất
    const reloadedItems = await this.productRepository.find({
      where: { product_id: In(items.map(p => p.product_id)) },
      relations: ['category', 'images', 'reviews', 'brand'],
    });
    
    // Áp dụng giá flashsale cho danh sách sản phẩm (batch - tối ưu hiệu năng)
    const itemsWithFlashSale = await this.applyFlashSalePrices(reloadedItems);
    
    return {
      success: true,
      data: itemsWithFlashSale,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findFeatured(
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 20 } = pagination;
    const query = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.brand', 'brand')
      .leftJoinAndSelect('product.images', 'images')
      .leftJoinAndSelect('product.reviews', 'productReviews')
      .where('product.is_active = :isActive', { isActive: true })
      .andWhere('product.is_featured = :isFeatured', { isFeatured: true })
      .orderBy('product.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await query.getManyAndCount();
    
    // Tính tồn kho động cho tất cả sản phẩm
    await this.syncStockQuantityForProducts(items.map(p => p.product_id));
    
    // Reload để lấy stock_quantity mới nhất
    const reloadedItems = await this.productRepository.find({
      where: { product_id: In(items.map(p => p.product_id)) },
      relations: ['category', 'images', 'reviews', 'brand'],
    });
    
    const itemsWithFlashSale = await this.applyFlashSalePrices(reloadedItems);

    return {
      success: true,
      data: itemsWithFlashSale,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number) {
    const product = await this.productRepository.findOne({
      where: { product_id: id },
      relations: ['category', 'images', 'reviews', 'brand'],
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    // Tính tồn kho động từ serials
    await this.syncStockQuantity(product.product_id);
    // Reload để lấy stock_quantity mới nhất
    const updatedProduct = await this.productRepository.findOne({
      where: { product_id: id },
      relations: ['category', 'images', 'reviews', 'brand'],
    });
    return this.applyFlashSalePrice(updatedProduct as Product);
  }

  async findBySlug(slug: string) {
    const product = await this.productRepository.findOne({
      where: { slug, is_active: true },
      relations: ['category', 'images', 'reviews', 'brand'],
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    // Tính tồn kho động từ serials
    await this.syncStockQuantity(product.product_id);
    // Reload để lấy stock_quantity mới nhất
    const updatedProduct = await this.productRepository.findOne({
      where: { slug, is_active: true },
      relations: ['category', 'images', 'reviews', 'brand'],
    });
    return this.applyFlashSalePrice(updatedProduct as Product);
  }

  async findAllForAdmin(
    filter: AdminFilterProductsDto = new AdminFilterProductsDto(),
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 20 } = pagination;
    const { sortBy = 'created_at', sortOrder = 'desc' } = filter;

    const query = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.brand', 'brand')
      .leftJoinAndSelect('product.images', 'images');

    // Search by name or SKU
    if (filter.search) {
      query.andWhere(
        '(product.product_name LIKE :search OR product.sku LIKE :search)',
        { search: `%${filter.search}%` }
      );
    }

    // Filter by category
    if (filter.categoryId) {
      query.andWhere('product.category_id = :categoryId', {
        categoryId: filter.categoryId,
      });
    }

    // Filter by brand
    if (filter.brandId) {
      query.andWhere('product.brand_id = :brandId', {
        brandId: filter.brandId,
      });
    }

    // Filter by status
    if (filter.isActive !== undefined) {
      query.andWhere('product.is_active = :isActive', {
        isActive: filter.isActive,
      });
    }

    // Filter by featured
    if (filter.isFeatured !== undefined) {
      query.andWhere('product.is_featured = :isFeatured', {
        isFeatured: filter.isFeatured,
      });
    }

    // Filter by price range
    if (filter.minPrice !== undefined) {
      query.andWhere('product.selling_price >= :minPrice', {
        minPrice: filter.minPrice,
      });
    }

    if (filter.maxPrice !== undefined) {
      query.andWhere('product.selling_price <= :maxPrice', {
        maxPrice: filter.maxPrice,
      });
    }

    // Sort
    const sortField = this.mapSortField(sortBy);
    query.orderBy(`product.${sortField}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');

    // Pagination
    query.skip((page - 1) * limit).take(limit);

    const [items, total] = await query.getManyAndCount();
    
    // Tính tồn kho động cho tất cả sản phẩm
    await this.syncStockQuantityForProducts(items.map(p => p.product_id));
    
    // Reload để lấy stock_quantity mới nhất
    const reloadedItems = await this.productRepository.find({
      where: { product_id: In(items.map(p => p.product_id)) },
      relations: ['category', 'images', 'reviews', 'brand'],
    });
    
    // Áp dụng giá flashsale cho danh sách sản phẩm (batch - tối ưu hiệu năng)
    const itemsWithFlashSale = await this.applyFlashSalePrices(reloadedItems);
    
    return {
      success: true,
      data: {
        items: itemsWithFlashSale,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private mapSortField(field: string): string {
    const fieldMap = {
      name: 'product_name',
      price: 'selling_price',
      created_at: 'created_at',
      sold_count: 'sold_count',
      view_count: 'view_count',
    };
    return fieldMap[field] || 'created_at';
  }

  /**
   * Lấy giá flashsale cho một sản phẩm (dùng cho single product)
   */
  private async getActiveFlashSaleInfo(productId: number): Promise<{ price: number; flash_sale_id: number } | null> {
    const now = new Date();
    const flashSaleProduct = await this.flashSaleProductRepository
      .createQueryBuilder('fsp')
      .innerJoin('fsp.flashSale', 'fs')
      .where('fsp.product_id = :productId', { productId })
      .andWhere('fs.status = :status', { status: FlashSaleStatus.ONGOING })
      .andWhere('fs.is_active = :isActive', { isActive: true })
      .andWhere('fs.start_time <= :now', { now })
      .andWhere('fs.end_time > :now', { now })
      .getOne();

    return flashSaleProduct ? {
      price: Number(flashSaleProduct.flash_sale_price),
      flash_sale_id: flashSaleProduct.flash_sale_id
    } : null;
  }

  /**
   * Lấy tất cả giá flashsale cho danh sách sản phẩm (tối ưu cho batch)
   */
  private async getActiveFlashSalePrices(productIds: number[]): Promise<Map<number, { price: number; flash_sale_id: number }>> {
    if (productIds.length === 0) {
      return new Map();
    }

    const now = new Date();
    const flashSaleProducts = await this.flashSaleProductRepository
      .createQueryBuilder('fsp')
      .innerJoin('fsp.flashSale', 'fs')
      .where('fsp.product_id IN (:...productIds)', { productIds })
      .andWhere('fs.status = :status', { status: FlashSaleStatus.ONGOING })
      .andWhere('fs.is_active = :isActive', { isActive: true })
      .andWhere('fs.start_time <= :now', { now })
      .andWhere('fs.end_time > :now', { now })
      .getMany();

    const priceMap = new Map<number, { price: number; flash_sale_id: number }>();
    flashSaleProducts.forEach(fsp => {
      priceMap.set(fsp.product_id, {
        price: Number(fsp.flash_sale_price),
        flash_sale_id: fsp.flash_sale_id
      });
    });

    return priceMap;
  }

  /**
   * Áp dụng giá flashsale vào sản phẩm nếu có (single product)
   */
  private async applyFlashSalePrice(product: Product): Promise<any> {
    const flashSaleInfo = await this.getActiveFlashSaleInfo(product.product_id);
    const productData = { ...product };
    
    // Tính available_quantity
    const available_quantity = Math.max(0, product.stock_quantity - product.reserved_quantity);
    
    if (flashSaleInfo !== null) {
      // Nếu có flashsale, chỉ thêm flash_sale_price, giữ nguyên selling_price từ database
      return {
        ...productData,
        // selling_price và original_price giữ nguyên từ database
        is_flash_sale: true,
        flash_sale_price: flashSaleInfo.price,
        flash_sale_id: flashSaleInfo.flash_sale_id,
        available_quantity,
      };
    }
    
    return {
      ...productData,
      is_flash_sale: false,
      available_quantity,
    };
  }

  /**
   * Áp dụng giá flashsale vào danh sách sản phẩm (batch - tối ưu hiệu năng)
   */
  private async applyFlashSalePrices(products: Product[]): Promise<any[]> {
    if (products.length === 0) {
      return [];
    }

    const productIds = products.map(p => p.product_id);
    const flashSalePriceMap = await this.getActiveFlashSalePrices(productIds);

    return products.map(product => {
      const flashSaleInfo = flashSalePriceMap.get(product.product_id);
      const productData = { ...product };
      
      // Tính available_quantity
      const available_quantity = Math.max(0, product.stock_quantity - product.reserved_quantity);
      
      if (flashSaleInfo !== undefined) {
        return {
          ...productData,
          // selling_price và original_price giữ nguyên từ database
          is_flash_sale: true,
          flash_sale_price: flashSaleInfo.price,
          flash_sale_id: flashSaleInfo.flash_sale_id,
          available_quantity,
        };
      }
      
      return {
        ...productData,
        is_flash_sale: false,
        available_quantity,
      };
    });
  }

  async remove(id: number) {
    const product = await this.productRepository.findOne({
      where: { product_id: id },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Get all images to delete from Cloudinary
    const images = await this.productImageRepository.find({ where: { product_id: id } });

    // Delete related data in order (from dependent to parent)
    // 1. Delete from cart_items
    await this.cartItemRepository.delete({ product: { product_id: id } });

    // 2. Delete from order_items
    await this.orderItemRepository.delete({ product: { product_id: id } });

    // 3. Delete from reviews
    await this.reviewRepository.delete({ product_id: id });

    // 4. Delete from product_images
    await this.productImageRepository.delete({ product_id: id });

    // 5. Delete images from Cloudinary
    for (const image of images) {
      if (image.image_public_id) {
        await this.uploadService.deleteImage(image.image_public_id);
      }
    }
  }

    // 6. Finally delete the product
  async search(keyword: string, pagination: PaginationQueryDto = new PaginationQueryDto()) {
      const { page = 1, limit = 20 } = pagination;

      const query = this.productRepository
        .createQueryBuilder('product')
        .leftJoinAndSelect('product.category', 'category')
        .leftJoinAndSelect('product.brand', 'brand')
        .leftJoinAndSelect('product.images', 'images')
        .where('product.is_active = :isActive', { isActive: true })
        .andWhere(
          '(product.product_name LIKE :keyword OR product.sku LIKE :keyword)',
          { keyword: `%${keyword}%` }
        )
        .orderBy('product.created_at', 'DESC')
        .skip((page - 1) * limit)
        .take(limit);

      const [items, total] = await query.getManyAndCount();
      
      // Tính tồn kho động cho tất cả sản phẩm
      await this.syncStockQuantityForProducts(items.map(p => p.product_id));
      
      // Reload để lấy stock_quantity mới nhất
      const reloadedItems = await this.productRepository.find({
        where: { product_id: In(items.map(p => p.product_id)) },
        relations: ['category', 'images', 'reviews', 'brand'],
      });
      
      // Áp dụng giá flashsale cho danh sách sản phẩm (batch - tối ưu hiệu năng)
      const itemsWithFlashSale = await this.applyFlashSalePrices(reloadedItems);
      
      return {
        success: true,
        data: {
          items: itemsWithFlashSale,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    }
  
  /**
   * Tính tồn kho động từ số serial có status = IN_STOCK
   * @param productId - Product ID cần sync
   */
  async syncStockQuantity(productId: number): Promise<void> {
    const inStockCount = await this.serialRepository.count({
      where: {
        product_id: productId,
        status: SerialStatus.IN_STOCK,
      },
    });

    await this.productRepository.update(
      { product_id: productId },
      { stock_quantity: inStockCount },
    );
  }

  /**
   * Tính tồn kho động cho nhiều sản phẩm cùng lúc (tối ưu hiệu năng)
   */
  async syncStockQuantityForProducts(productIds: number[]): Promise<void> {
    if (productIds.length === 0) return;

    // Đếm số serial IN_STOCK cho từng product
    const stockCounts = await this.serialRepository
      .createQueryBuilder('serial')
      .select('serial.product_id', 'product_id')
      .addSelect('COUNT(*)', 'count')
      .where('serial.product_id IN (:...productIds)', { productIds })
      .andWhere('serial.status = :status', { status: SerialStatus.IN_STOCK })
      .groupBy('serial.product_id')
      .getRawMany();

    // Tạo map product_id -> count
    const stockMap = new Map<number, number>();
    stockCounts.forEach((item: any) => {
      stockMap.set(item.product_id, parseInt(item.count, 10));
    });

    // Cập nhật stock_quantity cho từng product
    for (const productId of productIds) {
      const count = stockMap.get(productId) || 0;
      await this.productRepository.update(
        { product_id: productId },
        { stock_quantity: count },
      );
    }
  }

  /**
   * DEPRECATED: Tồn kho được tính tự động từ serials
   * Giữ lại để tương thích ngược, nhưng sẽ sync lại từ serials
   */
  async decreaseInventory(productId: number, quantity: number) {
    // Sync stock từ serials trước
    await this.syncStockQuantity(productId);
    const product = await this.productRepository.findOne({
      where: { product_id: productId },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    if (product.stock_quantity < quantity) {
      throw new BadRequestException('Insufficient inventory');
    }
    // Không cập nhật thủ công, để hệ thống tự sync từ serials
  }

  /**
   * DEPRECATED: Tồn kho được tính tự động từ serials
   * Giữ lại để tương thích ngược, nhưng sẽ sync lại từ serials
   */
  async increaseInventory(productId: number, quantity: number) {
    // Sync stock từ serials
    await this.syncStockQuantity(productId);
  }

  /**
   * Tính số lượng đã bán động từ số serial có status = SOLD
   * @param productId - Product ID cần sync
   * @param queryRunner - Optional queryRunner nếu đang trong transaction
   */
  async syncSoldCount(
    productId: number,
    queryRunner?: any,
  ): Promise<void> {
    const soldCount = await (queryRunner?.manager || this.serialRepository).count({
      where: {
        product_id: productId,
        status: SerialStatus.SOLD,
      },
    });

    const repository = queryRunner?.manager?.getRepository(Product) || this.productRepository;
    await repository.update(
      { product_id: productId },
      { sold_count: soldCount },
    );
  }

  /**
   * DEPRECATED: sold_count được tính tự động từ serials có status SOLD
   * Giữ lại để tương thích ngược, nhưng sẽ sync lại từ serials
   */
  async increaseSoldCount(productId: number, quantity: number) {
    // Sync sold_count từ serials
    await this.syncSoldCount(productId);
  }

  /**
   * Kiểm tra và tăng reserved_quantity khi tạo order
   * @param productId - Product ID
   * @param quantity - Số lượng cần reserve
   * @param queryRunner - Optional queryRunner nếu đang trong transaction
   * @throws BadRequestException nếu không đủ available_quantity
   */
  async reserveQuantity(
    productId: number,
    quantity: number,
    queryRunner?: any,
  ): Promise<void> {
    const repository = queryRunner?.manager?.getRepository(Product) || this.productRepository;
    
    // Sync stock từ serials trước
    await this.syncStockQuantity(productId);
    
    const product = await repository.findOne({
      where: { product_id: productId },
    });
    
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Kiểm tra available_quantity
    const availableQuantity = product.stock_quantity - product.reserved_quantity;
    if (availableQuantity < quantity) {
      throw new BadRequestException(
        `Không đủ số lượng sản phẩm. Có sẵn: ${availableQuantity}, yêu cầu: ${quantity}`,
      );
    }

    // Tăng reserved_quantity
    await repository.increment(
      { product_id: productId },
      'reserved_quantity',
      quantity,
    );
  }

  /**
   * Giảm reserved_quantity khi hủy order
   * @param productId - Product ID
   * @param quantity - Số lượng cần unreserve
   * @param queryRunner - Optional queryRunner nếu đang trong transaction
   */
  async unreserveQuantity(
    productId: number,
    quantity: number,
    queryRunner?: any,
  ): Promise<void> {
    const repository = queryRunner?.manager?.getRepository(Product) || this.productRepository;
    
    const product = await repository.findOne({
      where: { product_id: productId },
    });
    
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Giảm reserved_quantity (không cho phép âm)
    const newReservedQuantity = Math.max(0, product.reserved_quantity - quantity);
    await repository.update(
      { product_id: productId },
      { reserved_quantity: newReservedQuantity },
    );
  }

  /**
   * Lấy available_quantity của sản phẩm
   * @param productId - Product ID
   * @returns available_quantity = stock_quantity - reserved_quantity
   */
  async getAvailableQuantity(productId: number): Promise<number> {
    await this.syncStockQuantity(productId);
    const product = await this.productRepository.findOne({
      where: { product_id: productId },
    });
    
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    
    return Math.max(0, product.stock_quantity - product.reserved_quantity);
  }
}
