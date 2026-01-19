/**
 * Admin Service
 * Handles admin-specific operations like customer management
 * Updated to match backend API structure
 */

import { apiClient } from "./apiClient";
import {
  AdminCustomerResponseDto,
  ApiSuccessResponse,
  PaginatedResponse,
  PaginationQueryDto,
} from "@/types/api";

export const adminService = {
  /**
   * Get all customers (Admin only)
   * GET /admin/customers?page=1&limit=10
   * Note: This endpoint might not exist in the API docs, but we'll create it
   * If it doesn't exist, we can use /users endpoint with admin role
   */
  getCustomers: async (
    pagination?: PaginationQueryDto & {
      search?: string;
      is_banned?: boolean;
      is_verified?: boolean;
    }
  ): Promise<any> => {  // ← Trả về mảng luôn!
    const response = await apiClient.get<any>(
      "/users",  // hoặc "/admin/customers" nếu có
      pagination
    );
    console.log(response); // ← Trả về thẳng data
    return response.data;
  },
  /**
   * Get customer details by ID (Admin only)
   * GET /admin/users/:id
   */
  getCustomerById: async (customerId: number): Promise<AdminCustomerResponseDto> => {
    return apiClient.get<AdminCustomerResponseDto>(`/admin/users/${customerId}`);
  },

  /**
   * Ban/Unban customer (Admin only)
   * PATCH /admin/users/:id/ban
   */
  banCustomer: async (customerId: number, isBanned: boolean): Promise<void> => {
    await apiClient.patch(`/users/${customerId}/ban`, { is_banned: isBanned });
  },
  unbanCustomer: async (customerId: number): Promise<void> => {
    await apiClient.patch(`/users/${customerId}/unban`, { is_banned: false });
  },
};

