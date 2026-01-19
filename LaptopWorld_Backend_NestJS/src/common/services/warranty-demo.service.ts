import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

export interface WarrantyActivateResponse {
  serial_number: string;
  warranty_status: 'ACTIVE' | 'EXPIRED';
  warranty_start: string; // YYYY-MM-DD
  warranty_end: string; // YYYY-MM-DD
}

export interface WarrantyClaim {
  claim_id: string;
  received_at: string; // ISO datetime string
  decision: 'PENDING' | 'APPROVED' | 'REJECTED' | null;
  reject_reason: string | null;
  note: string | null;
  result_note: string | null;
  created_at: string; // ISO datetime string
  updated_at: string; // ISO datetime string
}

/**
 * Response từ GET /warranty-check (chỉ kiểm tra trạng thái bảo hành)
 */
export interface WarrantyCheckResponse {
  success: boolean;
  serial_number: string;
  warranty_status: 'NOT_ACTIVATED' | 'ACTIVE' | 'EXPIRED';
  warranty_start: string | null;
  warranty_end: string | null;
  current_decision: 'APPROVED' | 'REJECTED' | null;
  error?: string; // Chỉ có khi success = false
}

/**
 * Response từ GET /warranty-history (lịch sử claims)
 */
export interface WarrantyHistoryResponse {
  success: boolean;
  serial_number: string;
  warranty_status: 'NOT_ACTIVATED' | 'ACTIVE' | 'EXPIRED';
  warranty_start: string | null;
  warranty_end: string | null;
  claims: WarrantyClaim[];
  total_claims: number;
  error?: string; // Chỉ có khi success = false
}

@Injectable()
export class WarrantyDemoService {
  private readonly logger = new Logger(WarrantyDemoService.name);
  private readonly baseUrl: string;
  private readonly httpClient: AxiosInstance;

  constructor(private readonly configService: ConfigService) {
    // Base URL từ config hoặc default
    this.baseUrl =
      this.configService.get<string>('warrantyDemo.baseUrl') ||
      'https://nxozhqsrmzwycqdnxntd.supabase.co/functions/v1';

    this.httpClient = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Kích hoạt bảo hành khi bán hàng
   * POST /warranty-activate
   */
  async activateWarranty(
    serialNumber: string,
    soldAt: string, // YYYY-MM-DD
  ): Promise<WarrantyActivateResponse> {
    try {
      const response = await this.httpClient.post<WarrantyActivateResponse>(
        '/warranty-activate',
        {
          serial_number: serialNumber,
          sold_at: soldAt,
        },
      );

      this.logger.log(
        `Warranty activated for serial ${serialNumber}: ${response.data.warranty_status}`,
      );
      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to activate warranty for serial ${serialNumber}:`,
        error.response?.data || error.message,
      );
      throw error;
    }
  }

  /**
   * Kiểm tra trạng thái bảo hành (chỉ trạng thái cơ bản, không có claims)
   * GET /warranty-check?serial={serial_number}
   */
  async checkWarranty(
    serialNumber: string,
  ): Promise<WarrantyCheckResponse> {
    try {
      const response = await this.httpClient.get<WarrantyCheckResponse>(
        '/warranty-check',
        {
          params: {
            serial: serialNumber,
          },
        },
      );

      // Kiểm tra response có success field (trường hợp API trả về 200 nhưng success = false)
      if (response.data.success === false) {
        const errorMessage = response.data.error || 'Unknown error';
        this.logger.error(
          `Warranty check failed for serial ${serialNumber}: ${errorMessage}`,
        );
        throw new Error(errorMessage);
      }

      // Đảm bảo success = true (response hợp lệ)
      if (response.data.success !== true) {
        this.logger.warn(
          `Unexpected response format for serial ${serialNumber}: missing or invalid success field`,
        );
        // Vẫn trả về response nếu có dữ liệu cơ bản
      }

      this.logger.log(
        `Warranty checked for serial ${serialNumber}: ${response.data.warranty_status}`,
      );
      return response.data;
    } catch (error) {
      // Xử lý HTTP errors (400, 404, etc.)
      if (error.response) {
        const status = error.response.status;
        const errorData = error.response.data;
        
        if (status === 404) {
          const errorMessage = errorData?.error || `Serial number not found: ${serialNumber}`;
          this.logger.warn(
            `Serial number not found in warranty system: ${serialNumber}`,
          );
          throw new Error(errorMessage);
        } else if (status === 400) {
          const errorMessage = errorData?.error || 'Invalid request';
          this.logger.error(
            `Bad request when checking warranty for serial ${serialNumber}: ${errorMessage}`,
          );
          throw new Error(errorMessage);
        }
      }

      // Nếu đã throw error ở trên (từ success = false), không log lại
      if (error.message) {
        throw error;
      }

      this.logger.error(
        `Failed to check warranty for serial ${serialNumber}:`,
        error.response?.data || error.message,
      );
      throw error;
    }
  }

  /**
   * Lấy lịch sử bảo hành (bao gồm claims)
   * GET /warranty-history?serial={serial_number}
   */
  async getWarrantyHistory(
    serialNumber: string,
  ): Promise<WarrantyHistoryResponse> {
    try {
      const response = await this.httpClient.get<WarrantyHistoryResponse>(
        '/warranty-history',
        {
          params: {
            serial: serialNumber,
          },
        },
      );

      // Kiểm tra response có success field
      if (response.data.success === false) {
        const errorMessage = response.data.error || 'Unknown error';
        this.logger.error(
          `Warranty history check failed for serial ${serialNumber}: ${errorMessage}`,
        );
        throw new Error(errorMessage);
      }

      // Đảm bảo success = true (response hợp lệ)
      if (response.data.success !== true) {
        this.logger.warn(
          `Unexpected response format for serial ${serialNumber}: missing or invalid success field`,
        );
      }

      this.logger.log(
        `Warranty history retrieved for serial ${serialNumber}: ${response.data.total_claims || 0} claims`,
      );
      return response.data;
    } catch (error) {
      // Xử lý HTTP errors (400, 404, etc.)
      if (error.response) {
        const status = error.response.status;
        const errorData = error.response.data;
        
        if (status === 404) {
          const errorMessage = errorData?.error || `Serial number not found: ${serialNumber}`;
          this.logger.warn(
            `Serial number not found in warranty system: ${serialNumber}`,
          );
          throw new Error(errorMessage);
        } else if (status === 400) {
          const errorMessage = errorData?.error || 'Invalid request';
          this.logger.error(
            `Bad request when getting warranty history for serial ${serialNumber}: ${errorMessage}`,
          );
          throw new Error(errorMessage);
        }
      }

      // Nếu đã throw error ở trên (từ success = false), không log lại
      if (error.message) {
        throw error;
      }

      this.logger.error(
        `Failed to get warranty history for serial ${serialNumber}:`,
        error.response?.data || error.message,
      );
      throw error;
    }
  }
}

