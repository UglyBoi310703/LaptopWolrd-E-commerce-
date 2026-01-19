/**
 * Warranty Service
 * Handles warranty activation and management operations
 */

import { apiClient } from "./apiClient";
import {
  WarrantyResponseDto,
  ActivateWarrantyDto,
  WarrantyStatusResponseDto,
  WarrantyFiltersDto,
  PaginatedResponse,
  CheckWarrantyResultDto,
  SendWarrantyDto,
} from "@/types/api";

export const warrantyService = {
  /**
   * Activate warranty for a serial
   * POST /api/warranties/activate
   */
  activateWarranty: async (data: ActivateWarrantyDto): Promise<WarrantyResponseDto> => {
    return apiClient.post<WarrantyResponseDto>("/warranties/activate", data);
  },

  /**
   * Get all warranties with filters
   * GET /api/warranties
   */
  getWarranties: async (filters?: WarrantyFiltersDto): Promise<PaginatedResponse<WarrantyResponseDto>> => {
    return apiClient.get<PaginatedResponse<WarrantyResponseDto>>("/warranties", filters);
  },

  /**
   * Get warranty by ID
   * GET /api/warranties/:id
   */
  getWarrantyById: async (id: number): Promise<WarrantyResponseDto> => {
    return apiClient.get<WarrantyResponseDto>(`/warranties/${id}`);
  },

  /**
   * Get warranty by serial ID
   * GET /api/warranties/serial/:serialId
   */
  getWarrantyBySerial: async (serialId: number): Promise<WarrantyResponseDto> => {
    return apiClient.get<WarrantyResponseDto>(`/warranties/serial/${serialId}`);
  },

  /**
   * Get warranty status
   * GET /api/warranties/:id/status
   */
  getWarrantyStatus: async (id: number): Promise<WarrantyStatusResponseDto> => {
    return apiClient.get<WarrantyStatusResponseDto>(`/warranties/${id}/status`);
  },

  /**
   * Cancel warranty
   * PATCH /api/warranties/:id/cancel
   */
  cancelWarranty: async (id: number): Promise<WarrantyResponseDto> => {
    return apiClient.patch<WarrantyResponseDto>(`/warranties/${id}/cancel`, {});
  },

  /**
   * Check warranty status from brand system
   * POST /api/warranties/:id/check
   */
  checkWarranty: async (id: number): Promise<CheckWarrantyResultDto> => {
    return apiClient.post<CheckWarrantyResultDto>(`/warranties/${id}/check`, {});
  },

  /**
   * Send warranty to brand (create warehouse issue)
   * POST /api/warranties/:id/send
   */
  sendWarranty: async (id: number, data?: SendWarrantyDto): Promise<WarrantyResponseDto> => {
    return apiClient.post<WarrantyResponseDto>(`/warranties/${id}/send`, data || {});
  },

  /**
   * Check warranty result from brand system
   * POST /api/warranties/:id/check-result
   */
  checkWarrantyResult: async (id: number): Promise<CheckWarrantyResultDto> => {
    return apiClient.post<CheckWarrantyResultDto>(`/warranties/${id}/check-result`, {});
  },
};

