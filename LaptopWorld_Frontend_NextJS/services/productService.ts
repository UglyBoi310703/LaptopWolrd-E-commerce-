/**
 * Product Service
 * Handles all product-related API calls
 * Updated to match backend API structure
 */

import { apiClient } from "./apiClient";
import {
  ProductResponseDto,
  CreateProductDto,
  UpdateProductDto,
  FilterProductsDto,
  PaginationQueryDto,
  PaginatedResponse,
  ProductImage,
} from "@/types/api";

export interface ProductFilters extends FilterProductsDto, PaginationQueryDto {}

export interface AdminProductFilters extends PaginationQueryDto {
  search?: string;
  categoryId?: number;
  isActive?: boolean;
  isFeatured?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'created_at' | 'sold_count' | 'view_count' | 'selling_price' | 'product_name';
  sortOrder?: 'asc' | 'desc';
}

export const productService = {
  /**
   * Get list of products with pagination and filters
   * GET /products?page=1&limit=10&category_id=1&sort_by=popularity&sort_order=desc
   */
  getProducts: async (filters?: ProductFilters): Promise<any> => {
    const response = await apiClient.get<any>("/products", filters);
    return response.data;
  },
  /**
   * Get product details by ID
   * GET /products/:id
   */
  getProductFeatured: async (): Promise<any> => {
    const response = await apiClient.get<any>("/products/featured");
    return response.data;
  },

  getProductById: async (id: number | string): Promise<ProductResponseDto> => {
    const response = await apiClient.get<any>(`/products/${id}`);
    return response.data;
  },

  getProductBySlug: async (slug: string): Promise<ProductResponseDto> => {
    const response = await apiClient.get<any>(`/products/slug/${slug}`);
    return response.data;
  },

  /**
   * Search products by keyword
   * GET /products/search/by-keyword?keyword=iphone
   */
  searchProducts: async (keyword: string): Promise<ProductResponseDto[]> => {
    const response = await apiClient.get<ProductResponseDto[]>(
      `/products/search/by-keyword?keyword=${encodeURIComponent(keyword)}`
    );
    return Array.isArray(response) ? response : [];
  },

  /**
   * Get featured products
   * GET /products?is_featured=true&limit=8
   */
  getFeaturedProducts: async (limit: number = 8): Promise<ProductResponseDto[]> => {
    const response = await apiClient.get<PaginatedResponse<ProductResponseDto>>("/products", {
      is_featured: true,
      limit,
      page: 1,
    });
    return response.items || [];
  },

  /**
   * Get products by category
   * GET /products?category_id=1&page=1&limit=10
   */
  getProductsByCategory: async (
    categoryId: number,
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResponse<ProductResponseDto>> => {
    return apiClient.get<PaginatedResponse<ProductResponseDto>>("/products", {
      category_id: categoryId,
      page,
      limit,
    });
  },

  /**
   * Get products by brand
   * GET /products?brand_id=1&page=1&limit=10
   */
  getProductsByBrand: async (
    brandId: number,
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResponse<ProductResponseDto>> => {
    return apiClient.get<PaginatedResponse<ProductResponseDto>>("/products", {
      brand_id: brandId,
      page,
      limit,
    });
  },

  // ==================== Admin Methods ====================

  /**
   * Get all products for admin with advanced filters
   * GET /products/admin/all?isActive=true&isFeatured=false&search=Galaxy&categoryId=1&minPrice=5000000&maxPrice=20000000&sortBy=sold_count&sortOrder=desc
   */
  getAdminProducts: async (filters?: AdminProductFilters): Promise<PaginatedResponse<ProductResponseDto>> => {
    // Map filter names to API parameter names
    const queryParams: Record<string, any> = {
      page: filters?.page || 1,
      limit: filters?.limit || 10,
    };

    if (filters?.search) queryParams.search = filters.search;
    if (filters?.categoryId) queryParams.categoryId = filters.categoryId;
    if (filters?.isActive !== undefined) queryParams.isActive = filters.isActive;
    if (filters?.isFeatured !== undefined) queryParams.isFeatured = filters.isFeatured;
    if (filters?.minPrice !== undefined) queryParams.minPrice = filters.minPrice;
    if (filters?.maxPrice !== undefined) queryParams.maxPrice = filters.maxPrice;
    if (filters?.sortBy) queryParams.sortBy = filters.sortBy;
    if (filters?.sortOrder) queryParams.sortOrder = filters.sortOrder;

    return apiClient.get<PaginatedResponse<ProductResponseDto>>("/products/admin/all", queryParams);
  },

  /**
   * Create new product (Admin only)
   * POST /products
   */
  createProduct: async (data: CreateProductDto): Promise<ProductResponseDto> => {
    return apiClient.post<ProductResponseDto>("/products", data);
  },

  /**
   * Update product (Admin only)
   * PATCH /products/:id
   */
  updateProduct: async (
    productId: number,
    data: UpdateProductDto
  ): Promise<ProductResponseDto> => {
    return apiClient.patch<ProductResponseDto>(`/products/${productId}`, data);
  },

  /**
   * Delete product (Admin only)
   * DELETE /products/:id
   */
  deleteProduct: async (productId: number): Promise<void> => {
    await apiClient.delete(`/products/${productId}`);
  },

  /**
   * Upload product images (Admin only)
   * POST /products/:id/images
   * or POST /products/images
   */
  uploadProductImages: async (
    productId: number,
    images: { file: File; is_primary: boolean }[]
  ): Promise<ProductImage[]> => {
    const formData = new FormData();
    images.forEach((img, index) => {
      formData.append(`images`, img.file);
      formData.append(`is_primary_${index}`, String(img.is_primary));
    });
    formData.append("product_id", String(productId));

    // Try different endpoints
    const endpoints = [
      `/products/${productId}/images`,
      `/products/images`,
      `/products/${productId}/upload-images`,
    ];

    for (const endpoint of endpoints) {
      try {
        const response = await apiClient.post<ProductImage[]>(endpoint, formData);
        return Array.isArray(response) ? response : [];
      } catch (error) {
        // Try next endpoint
        continue;
      }
    }

    throw new Error("Không tìm thấy endpoint upload ảnh sản phẩm");
  },
};
