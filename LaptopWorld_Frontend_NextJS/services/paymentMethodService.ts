/**
 * Payment Method Service
 * Handles payment method CRUD operations
 */

import { apiClient } from "./apiClient";
import {
  PaymentMethodResponseDto,
  CreatePaymentMethodDto,
  UpdatePaymentMethodDto,
} from "@/types/api";

export const paymentMethodService = {
  /**
   * Get all payment methods
   * GET /admin/payment-methods
   */
  getPaymentMethods: async (params?: {
    is_active?: boolean;
    search?: string;
  }): Promise<PaymentMethodResponseDto[]> => {
    const response = await apiClient.get<any>("/payment-methods", params);
    
    // Handle nested response structure
    if (Array.isArray(response)) {
      return response;
    }
    
    if (response?.data) {
      if (Array.isArray(response.data)) {
        return response.data;
      }
      if (response.data.items && Array.isArray(response.data.items)) {
        return response.data.items;
      }
    }
    
    return [];
  },

  /**
   * Get payment method by ID
   * GET /admin/payment-methods/:id
   */
  getPaymentMethodById: async (
    id: number
  ): Promise<PaymentMethodResponseDto> => {
    const response = await apiClient.get<any>(`/payment-methods/${id}`);
    return response.data || response;
  },

  /**
   * Create payment method (Admin only)
   * POST /admin/payment-methods
   */
  createPaymentMethod: async (
    data: CreatePaymentMethodDto
  ): Promise<PaymentMethodResponseDto> => {
    const response = await apiClient.post<any>("/payment-methods", data);
    return response.data || response;
  },

  /**
   * Update payment method (Admin only)
   * PATCH /admin/payment-methods/:id
   */
  updatePaymentMethod: async (
    id: number,
    data: UpdatePaymentMethodDto
  ): Promise<PaymentMethodResponseDto> => {
    const response = await apiClient.patch<any>(
      `/payment-methods/${id}`,
      data
    );
    return response.data || response;
  },

  /**
   * Delete payment method (Admin only)
   * DELETE /admin/payment-methods/:id
   */
  deletePaymentMethod: async (id: number): Promise<void> => {
    await apiClient.delete(`/payment-methods/${id}`);
  },
};

