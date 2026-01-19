/**
 * Brand Service
 * Handles brand-related operations
 * Updated to match actual backend API response structure (Dec 2025)
 */

import { apiClient } from "./apiClient";
import {
  BrandResponseDto,
  CreateBrandDto,
  UpdateBrandDto,
} from "@/types/api";

// Định nghĩa kiểu paginated thực tế từ backend (chỉ có total, không có page/limit/totalPages)
interface BrandPaginatedResponse {
  data: BrandResponseDto[];
  total: number;
  message?: string;
}

// Kiểu full response từ API
interface ApiBrandListResponse {
  success: true;
  timestamp: string;
  data: BrandPaginatedResponse;
}

export const brandService = {
  /**
   * Get all brands with optional filters
   * GET /brands?page=1&limit=10&is_active=true&search=...
   * Actual response: { success: true, data: { data: [...], total: number, message?: string } }
   */
  getBrands: async (
    queryParams?: { is_active?: boolean; search?: string }
  ): Promise<BrandPaginatedResponse> => {
    const response = await apiClient.get<ApiBrandListResponse>("/brands", queryParams);
    // Trả về phần data bên trong (chứa data[], total, message)
    return response.data;
  },

  /**
   * Get brand details by ID
   * GET /brands/:id
   * Giả định response: { success: true, data: BrandResponseDto }
   */
  getBrandById: async (id: number): Promise<BrandResponseDto> => {
    const response = await apiClient.get<any>(`/brands/${id}`);
    // Backend trả về { success, timestamp, data: { data: Brand } }
    return response.data?.data;
  },

  /**
   * Get brand by slug
   * GET /brands/:slug
   * Giả định response tương tự getById
   */
  getBrandBySlug: async (slug: string): Promise<BrandResponseDto> => {
    const response = await apiClient.get<any>(`/brands/${slug}`);
    return response.data?.data?.data;
  },

  // ==================== Admin Methods ====================

  /**
   * Create brand (Admin only)
   * POST /brands
   */
  createBrand: async (data: CreateBrandDto): Promise<BrandResponseDto> => {
    const response = await apiClient.post<{ success: true; data: BrandResponseDto }>("/brands", data);
    return response.data;
  },

  /**
   * Update brand (Admin only)
   * PATCH /brands/:id
   */
  updateBrand: async (
    brandId: number,
    data: UpdateBrandDto
  ): Promise<BrandResponseDto> => {
    const response = await apiClient.patch<{ success: true; data: BrandResponseDto }>(`/brands/${brandId}`, data);
    return response.data;
  },

  /**
   * Delete brand (Admin only)
   * DELETE /brands/:id
   */
  deleteBrand: async (brandId: number): Promise<void> => {
    await apiClient.delete(`/brands/${brandId}`);
  },
};