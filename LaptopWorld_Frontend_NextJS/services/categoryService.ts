/**
 * Category Service
 * Handles category and brand operations
 * Updated to match backend API structure
 */

import { apiClient } from "./apiClient";
import {
  CategoryResponseDto,
  CreateCategoryDto,
  UpdateCategoryDto,
  BrandResponseDto,
  PaginatedResponse,
  PaginationQueryDto,
  CategoryFilterDto,
} from "@/types/api";

export const categoryService = {
  /**
   * Get all categories
   * GET /categories?parent_id=1
   * Response structure: { success: true, data: { data: { items: [...], total, page, limit, totalPages } } }
   */
  getCategories: async (keyword?: string, is_active?: boolean | null, parentId?: number | null): Promise<CategoryResponseDto[]> => {
    const query: CategoryFilterDto = parentId ? { parent_id: parentId } : is_active !== null ? { is_active: is_active } : {};
    if (keyword) {
      query.keyword = keyword;
    }
    const response = await apiClient.get<any>("/categories", query);
      
    // Handle nested response structure: data.data.items
    if (Array.isArray(response)) {
      return response;
    }
    
    // Try to extract items from nested structure
    if (response?.items && Array.isArray(response.items)) {
      return response.items;
    }
    
    if (response?.data) {
      if (Array.isArray(response.data)) {
        return response.data;
      }
      if (response.data.items && Array.isArray(response.data.items)) {
        return response.data.items;
      }
      // Handle double nested: data.data.items
      if (response.data.data?.items && Array.isArray(response.data.data.items)) {
        return response.data.data.items;
      }
    }
    
    return [];
  },

  /**
   * Get category details with products
   * GET /categories/:id?page=1&limit=10
   */
  getCategoryById: async (
    id: number,
    pagination?: PaginationQueryDto
  ): Promise<CategoryResponseDto> => {
    const response = await apiClient.get<{ success: true; data: CategoryResponseDto }>(
      `/categories/${id}`,
      pagination
    );
    return response.data;  // ← QUAN TRỌNG: chỉ trả về phần data bên trong
  },

  /**
   * Get all brands
   * GET /brands?page=1&limit=10&is_active=true
   */
  getBrands: async (
    pagination?: PaginationQueryDto & { is_active?: boolean; search?: string }
  ): Promise<{ data: BrandResponseDto[]; total: number; message?: string }> => {
    const response = await apiClient.get<any>("/brands", pagination);
    return response.data; // ← Trả về response.data (chứa data[], total)
  },

  /**
   * Get brand details with products
   * GET /brands/:id
   */
  getBrandById: async (id: number): Promise<BrandResponseDto> => {
    return apiClient.get<BrandResponseDto>(`/brands/${id}`);
  },

  /**
   * Get brand by slug
   * GET /brands/:slug
   */
  getBrandBySlug: async (slug: string): Promise<BrandResponseDto> => {
    return apiClient.get<BrandResponseDto>(`/brands/${slug}`);
  },

  // ==================== Admin Methods ====================

  /**
   * Create category (Admin only)
   * POST /categories
   */
  createCategory: async (data: CreateCategoryDto): Promise<CategoryResponseDto> => {
    return apiClient.post<CategoryResponseDto>("/categories", data);
  },

  /**
   * Update category (Admin only)
   * PATCH /categories/:id
   */
  updateCategory: async (
    categoryId: number,
    data: UpdateCategoryDto
  ): Promise<CategoryResponseDto> => {
    return apiClient.patch<CategoryResponseDto>(`/categories/${categoryId}`, data);
  },

  /**
   * Delete category (Admin only)
   * DELETE /categories/:id
   */
  deleteCategory: async (categoryId: number): Promise<void> => {
    await apiClient.delete(`/categories/${categoryId}`);
  },
};
