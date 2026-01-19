import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ConflictException,
  } from '@nestjs/common';
  import { InjectRepository } from '@nestjs/typeorm';
  import { Repository, DataSource, LessThan, MoreThan, Between } from 'typeorm';
import { FlashSale, FlashSaleStatus } from './entities/flash-sale.entity';
import { FlashSaleProduct } from './entities/flash-sale-product.entity';
import { Product } from '../products/entities/product.entity';
import { User } from '../users/entities/user.entity';
  import { CreateFlashSaleDto } from './dto/create-flash-sale.dto';
  import { UpdateFlashSaleDto } from './dto/update-flash-sale.dto';
  import { AddProductToFlashSaleDto } from './dto/add-flash-sale-product.dto';
  import { UpdateFlashSaleProductDto } from './dto/update-flash-sale-product.dto';
  import { QueryFlashSaleDto } from './dto/query-flash-sale.dto';
  
  @Injectable()
  export class FlashSalesService {
    constructor(
        @InjectRepository(FlashSale)
        private flashSaleRepository: Repository<FlashSale>,
        @InjectRepository(FlashSaleProduct)
        private flashSaleProductRepository: Repository<FlashSaleProduct>,
        @InjectRepository(Product)
        private productRepository: Repository<Product>,
        private dataSource: DataSource,
      ) {}
    
      // ==================================================================
      // Helper: Chuẩn hóa response → luôn có flash_sale_id (không bao giờ có "id")
      // ==================================================================
      private mapFlashSale(entity: FlashSale) {
        return {
          flash_sale_id: entity.flash_sale_id,
          name: entity.name,
          description: entity.description,
          start_time: entity.start_time,
          end_time: entity.end_time,
          status: entity.status,
          is_active: entity.is_active,
          created_at: entity.created_at,
          updated_at: entity.updated_at,
          flashSaleProducts: entity.flashSaleProducts || [],
        };
      }

  /**
   * Lấy Flash Sale còn hoạt động, throw nếu không tồn tại.
   * Dùng cho các thao tác chỉnh sửa sản phẩm.
   */
  private async getFlashSaleOrThrow(flashSaleId: number): Promise<FlashSale> {
    const flashSale = await this.flashSaleRepository.findOne({
      where: { flash_sale_id: flashSaleId, is_active: true },
    });

    if (!flashSale) {
      throw new NotFoundException('Không tìm thấy Flash Sale');
    }

    return flashSale;
  }
    
      // ==================================================================
      // CREATE FLASH SALE
      // ==================================================================
      async create(createFlashSaleDto: CreateFlashSaleDto) {
        const { name, description, start_time, end_time, is_active } = createFlashSaleDto;
    
        const startTime = new Date(start_time);
        const endTime = new Date(end_time);
        const now = new Date();
    
        if (startTime >= endTime) {
          throw new BadRequestException('Thời gian bắt đầu phải trước thời gian kết thúc');
        }
        if (endTime <= now) {
          throw new BadRequestException('Thời gian kết thúc phải sau thời điểm hiện tại');
        }
    
        let status = FlashSaleStatus.UPCOMING;
        if (startTime <= now && endTime > now) {
          status = FlashSaleStatus.ONGOING;
        } else if (endTime <= now) {
          status = FlashSaleStatus.ENDED;
        }
    
        const flashSale = this.flashSaleRepository.create({
          name,
          description,
          start_time: startTime,
          end_time: endTime,
          status,
          is_active: is_active ?? true,
        });
    
        const saved = await this.flashSaleRepository.save(flashSale);
        return this.mapFlashSale(saved);
      }
    
      // ==================================================================
      // GET ALL (Admin)
      // ==================================================================
      async findAll(queryDto: QueryFlashSaleDto) {
        let { page = 1, limit = 10, status, search } = queryDto;
    
        page = Number(page) > 0 ? Number(page) : 1;
        limit = Number(limit) > 0 ? Number(limit) : 10;
        const skip = (page - 1) * limit;
    
        const qb = this.flashSaleRepository
          .createQueryBuilder('fs')
          .leftJoinAndSelect('fs.flashSaleProducts', 'fsp')
          .leftJoinAndSelect('fsp.product', 'product')
          .where('fs.is_active = true');
    
        if (status) {
          qb.andWhere('fs.status = :status', { status });
        }
        if (search) {
          qb.andWhere('fs.name ILIKE :search', { search: `%${search}%` });
        }
    
        qb.orderBy('fs.start_time', 'DESC')
          .skip(skip)
          .take(limit);
    
        const [entities, total] = await qb.getManyAndCount();
    
        return {
          data: entities.map((e) => this.mapFlashSale(e)),
          meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        };
      }
    
      // ==================================================================
      // GET ONE (Admin + Public)
      // ==================================================================
      async findOne(id: number) {
        const flashSale = await this.flashSaleRepository.findOne({
          where: { flash_sale_id: +id, is_active: true },
          relations: ['flashSaleProducts', 'flashSaleProducts.product'],
        });
    
        if (!flashSale) {
          throw new NotFoundException('Không tìm thấy Flash Sale');
        }
    
        return this.mapFlashSale(flashSale);
      }
    
      // ==================================================================
      // UPDATE FLASH SALE
      // ==================================================================
      async update(id: number, updateFlashSaleDto: UpdateFlashSaleDto) {
        const existing = await this.findOne(id); // đã có flash_sale_id
    
        const merged = this.flashSaleRepository.merge(
          { ...existing, flash_sale_id: id }, // bảo vệ ID
          updateFlashSaleDto as any,
        );
    
        if (updateFlashSaleDto.start_time || updateFlashSaleDto.end_time) {
          const startTime = updateFlashSaleDto.start_time
            ? new Date(updateFlashSaleDto.start_time)
            : merged.start_time;
          const endTime = updateFlashSaleDto.end_time
            ? new Date(updateFlashSaleDto.end_time)
            : merged.end_time;
    
          if (startTime >= endTime) {
            throw new BadRequestException('Thời gian bắt đầu phải trước thời gian kết thúc');
          }
        }
    
        const saved = await this.flashSaleRepository.save(merged);
        return this.mapFlashSale(saved);
      }
    
      // ==================================================================
      // ADD PRODUCT TO FLASH SALE
      // ==================================================================
  async addProduct(flashSaleId: number, dto: AddProductToFlashSaleDto) {
    const flashSale = await this.getFlashSaleOrThrow(flashSaleId);

    if (flashSale.status === FlashSaleStatus.ONGOING) {
      throw new BadRequestException(
        'Flash Sale đang diễn ra, không thể thêm sản phẩm mới',
      );
    }

    const exists = await this.flashSaleProductRepository.findOne({
      where: { flash_sale_id: flashSaleId, product_id: dto.product_id },
    });
    if (exists) {
      throw new ConflictException('Sản phẩm đã tồn tại trong Flash Sale');
    }

    const product = await this.productRepository.findOne({
      where: { product_id: dto.product_id },
    });
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }
    if (!product.is_active) {
      throw new BadRequestException('Sản phẩm đã ngừng kinh doanh');
    }
    if (dto.flash_sale_price >= product.selling_price) {
      throw new BadRequestException(
        'Giá Flash Sale phải nhỏ hơn giá bán hiện tại',
      );
    }

    const fsp = this.flashSaleProductRepository.create({
      flash_sale_id: flashSaleId,
      product_id: dto.product_id,
      flash_sale_price: dto.flash_sale_price,
    });

    await this.flashSaleProductRepository.save(fsp);
    return this.findOne(flashSaleId); // trả về Flash Sale cập nhật
  }
      
      // ==================================================================
      // UPDATE PRODUCT IN FLASH SALE
      // ==================================================================
  async updateProduct(
    flashSaleId: number,
    productId: number,
    updateProductDto: UpdateFlashSaleProductDto,
  ) {
        const flashSale = await this.getFlashSaleOrThrow(flashSaleId);
        const isOngoing = flashSale.status === FlashSaleStatus.ONGOING;
    
        if (isOngoing) {
          // Khi Flash Sale đang diễn ra, chỉ cho phép cập nhật giá
          const allowedFields = ['flash_sale_price'];
          for (const key of Object.keys(updateProductDto)) {
            if (!allowedFields.includes(key)) {
              delete (updateProductDto as any)[key];
            }
          }
        }
    
        const fsp = await this.flashSaleProductRepository.findOne({
      where: { flash_sale_id: flashSaleId, product_id: productId },
        });
        if (!fsp) {
          throw new NotFoundException('Sản phẩm không tồn tại trong Flash Sale');
        }

    await this.flashSaleProductRepository.update(
      fsp.flash_sale_product_id,
      updateProductDto,
    );
    return this.findOne(flashSaleId);
      }
      // ==================================================================
      // REMOVE PRODUCT FROM FLASH SALE
      // ==================================================================
  async removeProduct(flashSaleId: number, product_id: number) {
    const flashSale = await this.getFlashSaleOrThrow(flashSaleId);
    if (flashSale.status === FlashSaleStatus.ONGOING) {
      throw new BadRequestException(
        'Flash Sale đang diễn ra, không thể xóa sản phẩm',
      );
    }

    const fsp = await this.flashSaleProductRepository.findOne({
      where: { flash_sale_id: flashSaleId, product_id: product_id },
    });

    if (!fsp) {
      throw new NotFoundException('Sản phẩm không tồn tại trong Flash Sale');
    }

    await this.flashSaleProductRepository.remove(fsp);
  }
    
      // ==================================================================
      // PUBLIC: ONGOING FLASH SALES
      // ==================================================================
      async getOngoingFlashSales() {
        const now = new Date();
        const entities = await this.flashSaleRepository.find({
          where: {
            status: FlashSaleStatus.ONGOING,
            is_active: true,
            start_time: LessThan(now),
            end_time: MoreThan(now),
          },
          relations: ['flashSaleProducts', 'flashSaleProducts.product'],
        });
    
        return entities.map((e) => this.mapFlashSale(e));
      }
    
      // ==================================================================
      // PUBLIC: UPCOMING FLASH SALES
      // ==================================================================
      async getUpcomingFlashSales() {
        const now = new Date();
        const entities = await this.flashSaleRepository.find({
          where: {
            status: FlashSaleStatus.UPCOMING,
            is_active: true,
            start_time: MoreThan(now),
          },
          relations: ['flashSaleProducts', 'flashSaleProducts.product'],
        });
    
        return entities.map((e) => this.mapFlashSale(e));
      }
    
      // ==================================================================
      // DELETE (soft delete - set is_active = false)
      // ==================================================================
      async remove(id: number) {
        const flashSale = await this.findOne(id);
        flashSale.is_active = false;
        await this.flashSaleRepository.save(flashSale);
      }
    
      // ==================================================================
      // CRON: Cập nhật trạng thái tự động cho TẤT CẢ flash sales
      // ==================================================================
      async updateAllFlashSaleStatuses(): Promise<void> {
        const now = new Date();
    
        // UPCOMING → ONGOING: Flash sale đã bắt đầu nhưng chưa kết thúc
        await this.flashSaleRepository
          .createQueryBuilder()
          .update(FlashSale)
          .set({ status: FlashSaleStatus.ONGOING })
          .where('status = :status', { status: FlashSaleStatus.UPCOMING })
          .andWhere('start_time <= :now', { now })
          .andWhere('end_time > :now', { now })
          .andWhere('is_active = true')
          .execute();
    
        // ONGOING → ENDED: Flash sale đã kết thúc
        await this.flashSaleRepository
          .createQueryBuilder()
          .update(FlashSale)
          .set({ status: FlashSaleStatus.ENDED })
          .where('status = :status', { status: FlashSaleStatus.ONGOING })
          .andWhere('end_time <= :now', { now })
          .execute();

        // UPCOMING → ENDED: Flash sale đã quá hạn mà chưa bắt đầu (trường hợp đặc biệt)
        await this.flashSaleRepository
          .createQueryBuilder()
          .update(FlashSale)
          .set({ status: FlashSaleStatus.ENDED })
          .where('status = :status', { status: FlashSaleStatus.UPCOMING })
          .andWhere('end_time <= :now', { now })
          .andWhere('is_active = true')
          .execute();
      }

      // ==================================================================
      // Cập nhật trạng thái cho 1 flash sale cụ thể (dùng cho manual update)
      // ==================================================================
      async updateFlashSaleStatus(id: number): Promise<void> {
        const now = new Date();
        const flashSale = await this.flashSaleRepository.findOne({
          where: { flash_sale_id: id }
        });

        if (!flashSale) {
          throw new NotFoundException('Flash Sale not found');
        }

        // Xác định status mới dựa trên thời gian
        let newStatus = flashSale.status;
        if (flashSale.start_time <= now && flashSale.end_time > now) {
          newStatus = FlashSaleStatus.ONGOING;
        } else if (flashSale.end_time <= now) {
          newStatus = FlashSaleStatus.ENDED;
        } else if (flashSale.start_time > now) {
          newStatus = FlashSaleStatus.UPCOMING;
        }

        // Chỉ cập nhật nếu status thay đổi
        if (newStatus !== flashSale.status) {
          flashSale.status = newStatus;
          await this.flashSaleRepository.save(flashSale);
        }
      }
  
    /**
     * Tìm FlashSaleProduct đang diễn ra cho một product_id
     * Trả về null nếu không có FlashSale đang diễn ra cho sản phẩm này
     */
    async findActiveFlashSaleProduct(productId: number): Promise<{
      flashSaleProduct: FlashSaleProduct;
      flashSale: FlashSale;
    } | null> {
      const now = new Date();
      const flashSaleProduct = await this.flashSaleProductRepository
        .createQueryBuilder('fsp')
        .innerJoinAndSelect('fsp.flashSale', 'fs')
        .where('fsp.product_id = :productId', { productId })
        .andWhere('fs.status = :status', { status: FlashSaleStatus.ONGOING })
        .andWhere('fs.is_active = true')
        .andWhere('fs.start_time <= :now', { now })
        .andWhere('fs.end_time > :now', { now })
        .getOne();

      if (!flashSaleProduct) {
        return null;
      }

      return {
        flashSaleProduct,
        flashSale: flashSaleProduct.flashSale,
      };
    }
  
  }