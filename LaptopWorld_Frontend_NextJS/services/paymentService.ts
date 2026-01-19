/**
 * Payment Service
 * Handles payment operations
 * Updated to match backend API structure
 */

import { apiClient } from "./apiClient";
import { PaymentResponseDto, PaymentStatus, ProcessPaymentDto, UpdatePaymentStatusDto } from "@/types/api";

export const paymentService = {
  /**
   * Get payment details for an order
   * GET /payments/:order_id
   */
  getPayment: async (orderId: number): Promise<PaymentResponseDto> => {
    return apiClient.get<PaymentResponseDto>(`/payments/${orderId}`);
  },
  /**
   * Update payment status
   * PATCH /payments/:id/status
   */
  changePaymentStatus: async (id: number | string, data: UpdatePaymentStatusDto): Promise<PaymentResponseDto> => {
    return apiClient.patch<PaymentResponseDto>(`/payments/${id}/status`, data);
  },
  /**
   * Process online payment (for card/banking)
   * POST /payments/:order_id/process
   */
  processPayment: async (
    orderId: number,
    data: ProcessPaymentDto
  ): Promise<PaymentResponseDto> => {
    return apiClient.post<PaymentResponseDto>(`/payments/${orderId}/process`, data);
  },


  /**
   * Get payment status for an order
   * GET /payments/:order_id/status
   */
  getPaymentStatus: async (orderId: number): Promise<PaymentResponseDto> => {
    return apiClient.get<PaymentResponseDto>(`/payments/${orderId}/status`);
  },
};
