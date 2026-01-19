import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Serial, SerialStatus } from './entities/serial.entity';
import { CreateSerialDto } from './dto/create-serial.dto';
import { Product } from '../products/entities/product.entity';
import { WarrantyDemoService } from '../common/services/warranty-demo.service';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { FilterSerialDto } from './dto/filter-serial.dto';

@Injectable()
export class SerialsService {
  constructor(
    @InjectRepository(Serial)
    private readonly serialRepository: Repository<Serial>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly warrantyDemoService: WarrantyDemoService,
  ) {}

  /**
   * Tạo serial mới khi nhập kho
   */
  async create(createSerialDto: CreateSerialDto): Promise<Serial> {
    // Kiểm tra serial number đã tồn tại chưa
    const existingSerial = await this.serialRepository.findOne({
      where: { serial_number: createSerialDto.serial_number },
    });

    if (existingSerial) {
      throw new BadRequestException(
        `Serial number ${createSerialDto.serial_number} đã tồn tại`,
      );
    }

    // Kiểm tra product tồn tại
    const product = await this.productRepository.findOne({
      where: { product_id: createSerialDto.product_id },
    });

    if (!product) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    const serial = this.serialRepository.create({
      serial_number: createSerialDto.serial_number,
      product_id: createSerialDto.product_id,
      status: createSerialDto.status || SerialStatus.IN_STOCK,
      notes: createSerialDto.notes,
      warranty_status: 'NOT_ACTIVATED', // Mặc định NOT_ACTIVATED khi nhập kho
    });

    return await this.serialRepository.save(serial);
  }

  /**
   * Tạo nhiều serial cùng lúc (khi nhập kho)
   */
  async createBatch(
    productId: number,
    serialNumbers: string[],
  ): Promise<Serial[]> {
    const product = await this.productRepository.findOne({
      where: { product_id: productId },
    });

    if (!product) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    // Kiểm tra các serial đã tồn tại
    const existingSerials = await this.serialRepository.find({
      where: { serial_number: In(serialNumbers) },
    });

    if (existingSerials.length > 0) {
      const existingNumbers = existingSerials.map((s) => s.serial_number);
      throw new BadRequestException(
        `Các serial sau đã tồn tại: ${existingNumbers.join(', ')}`,
      );
    }

    const serials = serialNumbers.map((serialNumber) =>
      this.serialRepository.create({
        serial_number: serialNumber,
        product_id: productId,
        status: SerialStatus.IN_STOCK,
        warranty_status: 'NOT_ACTIVATED', // Mặc định NOT_ACTIVATED khi nhập kho
      }),
    );

    return await this.serialRepository.save(serials);
  }

  /**
   * Lấy tất cả serials
   * @param status - SerialStatus hoặc 'ALL' để lấy tất cả
   */
  async findAll(
    filter: FilterSerialDto = new FilterSerialDto(),
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 20 } = pagination;
    const queryBuilder = this.serialRepository
      .createQueryBuilder('serial')
      .leftJoinAndSelect('serial.product', 'product');

    // Filter by status
    if (filter.status && filter.status !== 'ALL') {
      queryBuilder.andWhere('serial.status = :status', { status: filter.status });
    }

    // Filter by product_id
    if (filter.product_id) {
      queryBuilder.andWhere('serial.product_id = :productId', {
        productId: filter.product_id,
      });
    }

    // Search by serial_number or product name
    if (filter.search) {
      queryBuilder.andWhere(
        '(serial.serial_number LIKE :search OR product.product_name LIKE :search)',
        { search: `%${filter.search}%` },
      );
    }

    queryBuilder.orderBy('serial.created_at', 'DESC');
    queryBuilder.skip((page - 1) * limit);
    queryBuilder.take(limit);

    const [items, total] = await queryBuilder.getManyAndCount();

    return {
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Lấy serial theo ID
   */
  async findOne(id: number): Promise<Serial> {
    const serial = await this.serialRepository.findOne({
      where: { serial_id: id },
      relations: ['product'],
    });

    if (!serial) {
      throw new NotFoundException('Serial không tồn tại');
    }

    return serial;
  }

  /**
   * Lấy serial theo serial number
   */
  async findBySerialNumber(serialNumber: string): Promise<Serial> {
    const serial = await this.serialRepository.findOne({
      where: { serial_number: serialNumber },
      relations: ['product'],
    });

    if (!serial) {
      throw new NotFoundException('Serial không tồn tại');
    }

    return serial;
  }

  /**
   * Lấy danh sách serial theo product
   */
  async findByProduct(
    productId: number,
    status?: SerialStatus,
  ): Promise<Serial[]> {
    const where: any = { product_id: productId };
    if (status) {
      where.status = status;
    }

    return await this.serialRepository.find({
      where,
      relations: ['product'],
      order: { created_at: 'DESC' },
    });
  }

  /**
   * Cập nhật trạng thái serial
   */
  async updateStatus(
    id: number,
    status: SerialStatus,
  ): Promise<Serial> {
    const serial = await this.findOne(id);
    serial.status = status;
    return await this.serialRepository.save(serial);
  }

  /**
   * Kích hoạt bảo hành (gọi Warranty Demo API)
   * Sử dụng khi Invoice → PAID hoặc Order → COMPLETED
   */
  async activateWarranty(
    serialId: number,
    soldAt: Date | string, // Ngày bán (invoice_date hoặc order completed date)
  ): Promise<Serial> {
    const serial = await this.findOne(serialId);

    if (serial.status !== SerialStatus.SOLD) {
      throw new BadRequestException(
        `Serial ${serial.serial_number} phải ở trạng thái SOLD mới có thể kích hoạt bảo hành`,
      );
    }

    try {
      // Format soldAt thành YYYY-MM-DD
      // Xử lý cả trường hợp soldAt là Date hoặc string
      let soldAtStr: string;
      if (soldAt instanceof Date) {
        soldAtStr = soldAt.toISOString().split('T')[0];
      } else if (typeof soldAt === 'string') {
        // Nếu là string, có thể là ISO string hoặc date string
        // Chuyển thành Date rồi format lại
        const dateObj = new Date(soldAt);
        if (isNaN(dateObj.getTime())) {
          throw new BadRequestException(
            `Ngày bán không hợp lệ: ${soldAt}`,
          );
        }
        soldAtStr = dateObj.toISOString().split('T')[0];
      } else {
        throw new BadRequestException(
          `Ngày bán phải là Date hoặc string hợp lệ`,
        );
      }

      // Gọi Warranty Demo API
      const response = await this.warrantyDemoService.activateWarranty(
        serial.serial_number,
        soldAtStr,
      );

      // Cập nhật mirror fields từ response
      serial.warranty_status = response.warranty_status;
      serial.warranty_end = new Date(response.warranty_end);
      serial.last_warranty_check_at = new Date();

      return await this.serialRepository.save(serial);
    } catch (error) {
      // Log lỗi nhưng không throw để không block flow
      console.error(
        `Failed to activate warranty for serial ${serial.serial_number}:`,
        error,
      );
      // Có thể set warranty_status = 'NOT_ACTIVATED' nếu muốn
      throw error;
    }
  }

  /**
   * Kiểm tra trạng thái bảo hành (gọi Warranty Demo API - chỉ trạng thái cơ bản)
   * Cập nhật mirror fields từ response
   */
  async checkWarranty(serialId: number): Promise<Serial> {
    const serial = await this.findOne(serialId);

    try {
      // Gọi Warranty Demo API (chỉ lấy trạng thái cơ bản)
      const response = await this.warrantyDemoService.checkWarranty(
        serial.serial_number,
      );

      // Cập nhật mirror fields từ response
      serial.warranty_status = response.warranty_status;
      serial.warranty_end = response.warranty_end
        ? new Date(response.warranty_end)
        : undefined;
      serial.last_warranty_check_at = new Date();

     

      return await this.serialRepository.save(serial);
    } catch (error) {
      // Log lỗi nhưng không throw để không block flow
      console.error(
        `Failed to check warranty for serial ${serial.serial_number}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Lấy lịch sử bảo hành (bao gồm claims)
   * Cập nhật decision và reject_reason từ claim mới nhất (không phải PENDING)
   */
  async getWarrantyHistory(serialId: number) {
    const serial = await this.findOne(serialId);

    try {
      // Gọi Warranty Demo API để lấy lịch sử claims
      const response = await this.warrantyDemoService.getWarrantyHistory(
        serial.serial_number,
      );

      // Cập nhật mirror fields từ response
      serial.warranty_status = response.warranty_status;
      serial.warranty_end = response.warranty_end
        ? new Date(response.warranty_end)
        : undefined;
      serial.last_warranty_check_at = new Date();

      // Lưu serial để cập nhật mirror fields
      await this.serialRepository.save(serial);

      // Kiểm tra xem có claim nào đang PENDING không
      const hasPendingClaim = response.claims?.some(
        (claim) => claim.decision === 'PENDING',
      );

      // Trả về response với claims và trạng thái xử lý
      return {
        serial: serial,
        warranty_status: response.warranty_status,
        warranty_start: response.warranty_start,
        warranty_end: response.warranty_end,
        claims: response.claims,
        total_claims: response.total_claims,
        is_processing: hasPendingClaim, // true nếu có claim đang PENDING
      };
    } catch (error) {
      console.error(
        `Failed to get warranty history for serial ${serial.serial_number}:`,
        error,
      );
      throw error;
    }
  }
}

