import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as nodemailer from 'nodemailer';
import { StoreInfo } from './entities/store-info.entity';
import { Policy } from './entities/policy.entity';
import { SMTPConfig } from './entities/smtp-config.entity';
import { UpdateStoreInfoDto } from './dto/update-store-info.dto';
import { CreatePolicyDto } from './dto/create-policy.dto';
import { UpdatePolicyDto } from './dto/update-policy.dto';
import { CreateSMTPConfigDto } from './dto/create-smtp-config.dto';
import { UpdateSMTPConfigDto } from './dto/update-smtp-config.dto';
import { QueryPolicyDto } from './dto/query-policy.dto';
import { TestSMTPConfigDto } from './dto/test-smtp-config.dto';

@Injectable()
export class SettingsService {
    constructor(
    @InjectRepository(StoreInfo)
    private readonly storeInfoRepository: Repository<StoreInfo>,
    @InjectRepository(Policy)
    private readonly policyRepository: Repository<Policy>,
    @InjectRepository(SMTPConfig)
    private readonly smtpConfigRepository: Repository<SMTPConfig>,
  ) {}

  // ==================================================================
  // STORE INFO METHODS
  // ==================================================================

  async getStoreInfo(): Promise<StoreInfo> {
    let storeInfo = await this.storeInfoRepository.findOne({
      where: {},
      order: { store_info_id: 'DESC' },
    });

    if (!storeInfo) {
      // Tạo thông tin cửa hàng mặc định nếu chưa có
      storeInfo = this.storeInfoRepository.create({
        name: 'ElectroShop',
        description: 'Cửa hàng điện tử uy tín',
        email: 'support@electroshop.com',
        logo_desktop_tablet_url: '',
        logo_mobile_url: '',
        logo_footer_url: '',
      });
      storeInfo = await this.storeInfoRepository.save(storeInfo);
    }

    return storeInfo;
  }

  async updateStoreInfo(dto: UpdateStoreInfoDto): Promise<StoreInfo> {
    let storeInfo = await this.storeInfoRepository.findOne({
      where: {},
      order: { store_info_id: 'DESC' },
    });

    if (!storeInfo) {
      storeInfo = this.storeInfoRepository.create(dto);
    } else {
      Object.assign(storeInfo, dto);
    }

    return await this.storeInfoRepository.save(storeInfo);
  }

  // ==================================================================
  // POLICY METHODS
  // ==================================================================

  async createPolicy(dto: CreatePolicyDto): Promise<Policy> {
    const policy = this.policyRepository.create({
      ...dto,
      is_active: dto.is_active ?? true,
      order: dto.order ?? 0,
    });
    return await this.policyRepository.save(policy);
  }

  async findAllPolicies(queryDto?: QueryPolicyDto): Promise<Policy[]> {
    const queryBuilder = this.policyRepository.createQueryBuilder('policy');

    if (queryDto?.is_active !== undefined) {
      queryBuilder.andWhere('policy.is_active = :is_active', {
        is_active: queryDto.is_active,
      });
    }

    queryBuilder.orderBy('policy.order', 'ASC').addOrderBy('policy.created_at', 'DESC');

    return await queryBuilder.getMany();
  }

  async findOnePolicy(id: number): Promise<Policy> {
    const policy = await this.policyRepository.findOne({ where: { policy_id: id } });
    if (!policy) {
      throw new NotFoundException('Không tìm thấy chính sách');
    }
    return policy;
  }

  async findOnePolicyBySlug(slug: string): Promise<Policy> {
    const policy = await this.policyRepository.findOne({ where: { slug } });
    if (!policy) {
      throw new NotFoundException('Không tìm thấy chính sách');
    }
    return policy;
  }

  async updatePolicy(id: number, dto: UpdatePolicyDto): Promise<Policy> {
    const policy = await this.findOnePolicy(id);
    Object.assign(policy, dto);
    return await this.policyRepository.save(policy);
  }

  async deletePolicy(id: number): Promise<void> {
    const policy = await this.findOnePolicy(id);
    await this.policyRepository.remove(policy);
  }

  // ==================================================================
  // SMTP CONFIG METHODS (Singleton - chỉ 1 record)
  // ==================================================================

  async getSMTPConfig(): Promise<SMTPConfig> {
    let config = await this.smtpConfigRepository.findOne({
      where: {},
      order: { smtp_config_id: 'DESC' },
    });

    if (!config) {
      // Tạo cấu hình SMTP mặc định nếu chưa có
      config = this.smtpConfigRepository.create({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        user: '',
        password: '',
        from_email: '',
        from_name: 'ElectroShop',
        is_active: false,
      });
      config = await this.smtpConfigRepository.save(config);
    }

    return config;
  }

  async updateSMTPConfig(dto: UpdateSMTPConfigDto): Promise<SMTPConfig> {
    let config = await this.smtpConfigRepository.findOne({
      where: {},
      order: { smtp_config_id: 'DESC' },
    });

    if (!config) {
      // Tạo mới nếu chưa có
      config = this.smtpConfigRepository.create(dto);
    } else {
      // Cập nhật config hiện có
      Object.assign(config, dto);
    }

    return await this.smtpConfigRepository.save(config);
  }

  async testSMTPConfig(dto: TestSMTPConfigDto): Promise<{ success: boolean; message: string }> {
  // Luôn lấy config đã lưu trước
  const savedConfig = await this.getSMTPConfig();

  // Dùng config từ request (nếu có), nếu không thì dùng saved
  const config: SMTPConfig = {
    ...savedConfig,
    ...(dto.smtp_config || {}),
    // Ưu tiên password từ request (nếu có), nếu không thì dùng cái đã lưu
    password: dto.smtp_config?.password || savedConfig.password,
  };

  // Validate bắt buộc
  if (!config.host || !config.port || !config.user || !config.password) {
    throw new BadRequestException('Thiếu thông tin SMTP: host, user hoặc password');
  }

    try {
      // Tạo transporter với cấu hình SMTP
      const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure, // true for 465, false for other ports
        auth: {
          user: config.user,
          pass: config.password,
        },
      });

      // Verify connection
      await transporter.verify();

      // Gửi email test
      const fromEmail = config.from_email || config.user;
      const fromName = config.from_name || 'ElectroShop';
      const from = fromName ? `${fromName} <${fromEmail}>` : fromEmail;

      await transporter.sendMail({
        from,
        to: dto.test_email,
        subject: 'Test Email - Cấu hình SMTP ElectroShop',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Email Test SMTP Configuration</h2>
            <p>Xin chào,</p>
            <p>Đây là email test để kiểm tra cấu hình SMTP của bạn.</p>
            <p>Nếu bạn nhận được email này, có nghĩa là cấu hình SMTP của bạn đã hoạt động chính xác!</p>
            <div style="background-color: #f5f5f5; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="margin-top: 0; color: #007bff;">Thông tin cấu hình:</h3>
              <ul style="list-style: none; padding: 0;">
                <li><strong>Host:</strong> ${config.host}</li>
                <li><strong>Port:</strong> ${config.port}</li>
                <li><strong>Secure:</strong> ${config.secure ? 'Yes' : 'No'}</li>
                <li><strong>From Email:</strong> ${fromEmail}</li>
                <li><strong>From Name:</strong> ${fromName}</li>
              </ul>
            </div>
            <p style="color: #28a745; font-weight: bold;">✓ Cấu hình SMTP hoạt động tốt!</p>
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
            <p style="color: #999; font-size: 12px;">
              Email này được gửi tự động từ hệ thống ElectroShop để test cấu hình SMTP.
            </p>
            <p style="color: #999; font-size: 12px;">© ${new Date().getFullYear()} ElectroShop. All rights reserved.</p>
          </div>
        `,
        text: `
Email Test SMTP Configuration

Xin chào,

Đây là email test để kiểm tra cấu hình SMTP của bạn.

Nếu bạn nhận được email này, có nghĩa là cấu hình SMTP của bạn đã hoạt động chính xác!

Thông tin cấu hình:
- Host: ${config.host}
- Port: ${config.port}
- Secure: ${config.secure ? 'Yes' : 'No'}
- From Email: ${fromEmail}
- From Name: ${fromName}

✓ Cấu hình SMTP hoạt động tốt!

Email này được gửi tự động từ hệ thống ElectroShop để test cấu hình SMTP.
© ${new Date().getFullYear()} ElectroShop. All rights reserved.
        `,
      });

      return {
        success: true,
        message: `Email test đã được gửi thành công đến ${dto.test_email}`,
      };
    } catch (error) {
      throw new BadRequestException(
        `Không thể gửi email test: ${error.message || 'Lỗi không xác định'}`,
      );
    }
  }
}
