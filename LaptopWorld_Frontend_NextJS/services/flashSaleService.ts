/**
 * Flash Sale Service v2.0.0
 * Updated to match backend API structure (Simplified)
 * 
 * Key changes from v1.1:
 * - Removed quantity_limit, quantity_sold tracking
 * - Removed max_per_customer limit
 * - Removed purchase limit checking
 * - Simplified: Only need flash_sale_price and time period
 */

import { apiClient } from "./apiClient";
import {
  FlashSaleResponseDto,
  CreateFlashSaleDto,
  UpdateFlashSaleDto,
  AddProductToFlashSaleDto,
  UpdateFlashSaleProductDto,
  QueryFlashSalesDto,
  PaginatedResponse,
  FlashSaleStatsDto,
} from "@/types/api";

export const flashSaleService = {
  // ==================== Public Methods ====================

  /**
   * Get ongoing flash sales
   * GET /flash-sales
   */
  getOngoingFlashSales: async (
    params?: Omit<QueryFlashSalesDto, 'status'>
  ): Promise<any> => {
    return apiClient.get<any>(
      "/flash-sales",
      params  
    );
  },

  /**
   * Get upcoming flash sales
   * GET /flash-sales/upcoming
   */
  getUpcomingFlashSales: async (
    params?: Omit<QueryFlashSalesDto, 'status'>
  ): Promise<any> => {
    return apiClient.get<any>(
      "/flash-sales/upcoming",
      params
    );
  },

  /**
   * Get flash sale details by ID (with products)
   * GET /flash-sales/:flash_sale_id
   */
  getFlashSaleById: async (flash_sale_id: number): Promise<any> => {
    return apiClient.get<any>(`/flash-sales/${flash_sale_id}`);
  },

  // ==================== Admin Methods ====================

  /**
   * Get all flash sales (Admin only)
   * GET /admin/flash-sales?status=ONGOING&page=1&limit=10
   */
  adminGetFlashSales: async (
    params?: QueryFlashSalesDto
  ): Promise<any> => {
    return apiClient.get<any>(
      "/admin/flash-sales",
      params
    );
  },

  /**
   * Get flash sale details (Admin only)
   * GET /admin/flash-sales/:flash_sale_id
   */
  adminGetFlashSaleById: async (
    flash_sale_id: number
  ): Promise<any> => {
    return apiClient.get<any>(
      `/admin/flash-sales/${flash_sale_id}`
    );
  },

  /**
   * Create flash sale (Admin only)
   * POST /admin/flash-sales
   * 
   * @example
   * ```ts
   * const data = {
   *   name: "Flash Sale Laptop Gaming",
   *   description: "Giảm giá cực sốc",
   *   start_time: "2024-12-10T00:00:00.000Z",
   *   end_time: "2024-12-10T23:59:59.999Z"
   * };
   * const flashSale = await flashSaleService.createFlashSale(data);
   * ```
   */
  createFlashSale: async (
    data: CreateFlashSaleDto
  ): Promise<any> => {
    return apiClient.post<any>("/admin/flash-sales", data);
  },

  /**
   * Update flash sale (Admin only)
   * PATCH /admin/flash-sales/:flash_sale_id
   * 
   * @example
   * ```ts
   * // Update name and description
   * await flashSaleService.updateFlashSale(flash_sale_id, {
   *   name: "Flash Sale Updated",
   *   description: "New description"
   * });
   * 
   * // Cancel flash sale
   * await flashSaleService.updateFlashSale(flash_sale_id, {
   *   status: "CANCELLED"
   * });
   * ```
   */
  updateFlashSale: async (
    flash_sale_id: number,
    data: UpdateFlashSaleDto
  ): Promise<any> => {
    return apiClient.patch<any>(
      `/admin/flash-sales/${flash_sale_id}`,
      data
    );
  },

  /**
   * Delete flash sale (Admin only)
   * DELETE /admin/flash-sales/:id
   * 
   * NOTE: Chỉ xóa được khi chưa có đơn hàng
   */
  deleteFlashSale: async (flash_sale_id: number): Promise<void> => {
    return apiClient.delete(`/admin/flash-sales/${flash_sale_id}`);
  },

  /**
   * Add product to flash sale (Admin only)
   * POST /admin/flash-sales/:flash_sale_id/products
   * 
   * @example
   * ```ts
   * const productData = {
   *   product_id: 5,
   *   flash_sale_price: 15000000, // Phải < giá gốc
   * };
   * await flashSaleService.addProductToFlashSale(flash_sale_id, productData);
   * ```
   */
  addProductToFlashSale: async (
    flash_sale_id: number,
    data: AddProductToFlashSaleDto
  ): Promise<any> => {
    return apiClient.post<any>(
      `/admin/flash-sales/${flash_sale_id}/products`,
      data
    );
  },

  /**
   * Update product in flash sale (Admin only)
   * PATCH /admin/flash-sales/:flash_sale_id/products/:product_id
   * 
   * @example
   * ```ts
   * // Update price only
   * await flashSaleService.updateFlashSaleProduct(
   *   flash_sale_id,
   *   product_id,
   *   {
   *     flash_sale_price: 14000000
   *   }
   * );
   * ```
   */
  updateFlashSaleProduct: async (
    flash_sale_id: number,
    product_id: number,
    data: UpdateFlashSaleProductDto
  ): Promise<any> => {
    return apiClient.patch<any>(
      `/admin/flash-sales/${flash_sale_id}/products/${product_id}`,
      data
    );
  },

  /**
   * Remove product from flash sale (Admin only)
   * DELETE /admin/flash-sales/:flash_sale_id/products/:product_id
   * 
   * NOTE: Chỉ xóa được khi chưa có đơn hàng cho sản phẩm này
   */
  removeProductFromFlashSale: async (
    flash_sale_id: number,
    product_id: number
  ): Promise<void> => {
    return apiClient.delete(
      `/admin/flash-sales/${flash_sale_id}/products/${product_id}`
    );
  },

  /**
   * Get flash sale statistics (Admin only)
   * GET /admin/flash-sales/:flash_sale_id/stats
   */
  getFlashSaleStats: async (
    flash_sale_id: number
  ): Promise<any> => {
    return apiClient.get<any>(
      `/admin/flash-sales/${flash_sale_id}/stats`
    );
  },

  // ==================== Helper Methods ====================


  /**
   * Format datetime for API (ISO 8601)
   * Helper để convert từ datetime-local input sang ISO 8601 UTC
   * 
   * @example
   * ```ts
   * // From datetime-local input: "2024-12-10T07:00" (local time GMT+7)
   * const isoTime = flashSaleService.formatDateTime("2024-12-10T07:00");
   * // Returns: "2024-12-10T00:00:00.000Z" (UTC)
   * ```
   */
  formatDateTime: (datetimeLocal: string): string => {
    if (!datetimeLocal) return "";
    // datetime-local input is treated as local time, convert to UTC ISO string
    const date = new Date(datetimeLocal);
    return date.toISOString();
  },

  /**
   * Parse ISO datetime to local datetime-local format
   * Helper để convert từ ISO 8601 UTC sang datetime-local input (local time)
   * 
   * @example
   * ```ts
   * // From API: "2024-12-10T00:00:00.000Z" (UTC)
   * const localTime = flashSaleService.parseDateTime("2024-12-10T00:00:00.000Z");
   * // Returns: "2024-12-10T07:00" (local time GMT+7)
   * ```
   */
  parseDateTime: (isoString: string): string => {
    if (!isoString) return "";
    // Parse UTC ISO string and convert to local time for datetime-local input
    const date = new Date(isoString);
    
    // Get local date components
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    // Format as YYYY-MM-DDTHH:mm for datetime-local input
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  },

  /**
   * Calculate discount percentage
   * 
   * @example
   * ```ts
   * const discount = flashSaleService.calculateDiscount(20000000, 15000000);
   * // Returns: 25 (%)
   * ```
   */
  calculateDiscount: (originalPrice: number, flashSalePrice: number): number => {
    return Math.round(((originalPrice - flashSalePrice) / originalPrice) * 100);
  },

  /**
   * Validate flash sale price
   * 
   * @example
   * ```ts
   * const isValid = flashSaleService.validatePrice(20000000, 15000000);
   * // Returns: true (flash price < original price)
   * ```
   */
  validatePrice: (originalPrice: number, flashSalePrice: number): boolean => {
    return flashSalePrice > 0 && flashSalePrice < originalPrice;
  },

  /**
   * Get status badge color
   * Helper cho UI
   */
  getStatusColor: (status: string): string => {
    const colors: Record<string, string> = {
      UPCOMING: "blue",
      ONGOING: "green",
      ENDED: "gray",
      CANCELLED: "red",
    };
    return colors[status] || "gray";
  },

  /**
   * Get status label in Vietnamese
   * Helper cho UI
   */
  getStatusLabel: (status: string): string => {
    const labels: Record<string, string> = {
      UPCOMING: "Sắp diễn ra",
      ONGOING: "Đang diễn ra",
      ENDED: "Đã kết thúc",
      CANCELLED: "Đã hủy",
    };
    return labels[status] || status;
  },

  /**
   * Check if flash sale is editable
   * Flash Sale chỉ edit được khi status = UPCOMING hoặc ONGOING
   */
  isEditable: (status: string): boolean => {
    return status === "UPCOMING" || status === "ONGOING";
  },

  /**
   * Check if products can be added/removed
   * Chỉ add/remove products được khi status = UPCOMING
   * Khi ONGOING, chỉ có thể cập nhật giá
   */
  canManageProducts: (status: string): boolean => {
    return status === "UPCOMING";
  },
};

// ==================== Types Export ====================

export type {
  FlashSaleResponseDto,
  CreateFlashSaleDto,
  UpdateFlashSaleDto,
  AddProductToFlashSaleDto,
  UpdateFlashSaleProductDto,
  QueryFlashSalesDto,
  FlashSaleStatsDto,
};