/**
 * Serial Service
 * Handles serial number management operations
 */

import { apiClient } from "./apiClient";
import {
  SerialResponseDto,
  CreateSerialDto,
  UpdateSerialDto,
  PaginatedResponse,
  PaginationQueryDto,
  WarrantyHistoryResponseDto,
  SerialStatus,
} from "@/types/api";

export const serialService = {
  /**
   * Create a new serial
   * POST /api/serials
   */
  createSerial: async (data: CreateSerialDto): Promise<SerialResponseDto> => {
    return apiClient.post<SerialResponseDto>("/serials", data);
  },

  changeSerialStatus: async (id: number, status: SerialStatus): Promise<SerialResponseDto> => {
    return apiClient.patch<SerialResponseDto>(`/serials/${id}/status`, { status });
  },
  /**
   * Get serial by ID
   * GET /api/serials/:id
   */
  getSerialById: async (id: number): Promise<SerialResponseDto> => {
    const response = await apiClient.get<{ success: boolean; timestamp: string; data: SerialResponseDto } | SerialResponseDto>(`/serials/${id}`);
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already SerialResponseDto format
    return response as SerialResponseDto;
  },

  /**
   * Find serial by serial number
   * GET /api/serials/serial-number/:serialNumber
   */
  getSerialByNumber: async (serialNumber: string): Promise<SerialResponseDto> => {
    return apiClient.get<SerialResponseDto>(`/serials/serial-number/${encodeURIComponent(serialNumber)}`);
  },

  /**
   * Get serials by product ID
   * GET /api/serials/product/:productId
   */
  getSerialsByProduct: async (
    productId: number,
    query?: PaginationQueryDto & { status?: string }
  ): Promise<PaginatedResponse<SerialResponseDto>> => {
    const response = await apiClient.get<{ success: boolean; timestamp: string; data: SerialResponseDto[] } | PaginatedResponse<SerialResponseDto>>(
      `/serials/product/${productId}`,
      query
    );
    
    // Unwrap response if it has wrapper (similar to invoice API)
    if ((response as any).success && (response as any).data) {
      const data = (response as any).data;
      const items = Array.isArray(data) ? data : [];
      return {
        data: items,
        items: items,
        total: items.length,
        page: query?.page || 1,
        limit: query?.limit || 10,
        totalPages: Math.ceil(items.length / (query?.limit || 10)),
      };
    }
    
    // If already PaginatedResponse format
    if ((response as any).items) {
      return response as PaginatedResponse<SerialResponseDto>;
    }
    
    // Fallback: treat as array or empty
    if (Array.isArray(response)) {
      return {
        data: response,
        items: response,
        total: response.length,
        page: query?.page || 1,
        limit: query?.limit || 10,
        totalPages: Math.ceil(response.length / (query?.limit || 10)),
      };
    }
    
    return {
      data: [],
      items: [],
      total: 0,
      page: query?.page || 1,
      limit: query?.limit || 10,
      totalPages: 0,
    };
  },

  /**
   * Update serial
   * PATCH /api/serials/:id
   */
  updateSerial: async (id: number, data: UpdateSerialDto): Promise<SerialResponseDto> => {
    return apiClient.patch<SerialResponseDto>(`/serials/${id}`, data);
  },

  /**
   * Check warranty status (calls Warranty Demo API)
   * GET /api/serials/:id/check-warranty
   * Updates mirror fields from Warranty Demo API response
   */
  checkWarranty: async (id: number): Promise<SerialResponseDto> => {
    const response = await apiClient.get<{ success: boolean; timestamp: string; data: SerialResponseDto } | SerialResponseDto>(`/serials/${id}/check-warranty`);
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already SerialResponseDto format
    return response as SerialResponseDto;
  },

  /**
   * Get warranty history with claims
   * GET /api/serials/:id/warranty-history
   * Returns warranty status, history, and all claims
   */
  getWarrantyHistory: async (id: number): Promise<WarrantyHistoryResponseDto> => {
    const response = await apiClient.get<{ success: boolean; timestamp: string; data: WarrantyHistoryResponseDto } | WarrantyHistoryResponseDto>(`/serials/${id}/warranty-history`);
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already WarrantyHistoryResponseDto format
    return response as WarrantyHistoryResponseDto;
  },

  /**
   * Receive warranty (calls Warranty Demo API)
   * POST https://nxozhqsrmzwycqdnxntd.supabase.co/functions/v1/warranty-receive
   * Sends warranty claim to brand system
   */
  receiveWarranty: async (serialNumber: string, note: string): Promise<any> => {
    const WARRANTY_API_URL = "https://nxozhqsrmzwycqdnxntd.supabase.co/functions/v1/warranty-receive";
    
    const response = await fetch(WARRANTY_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        serial_number: serialNumber,
        note: note,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(errorData.message || errorData.error || "Không thể tiếp nhận bảo hành");
      throw error;
    }

    return response.json();
  },

  /**
   * Get all serials with filters
   * GET /api/serials
   */
  getSerials: async (
    query?: PaginationQueryDto & { status?: string; product_id?: number; search?: string }
  ): Promise<PaginatedResponse<SerialResponseDto>> => {
    const response = await apiClient.get<any>(
      "/serials",
      query
    );
    
    // Handle nested wrapper structure: { success, timestamp, data: { success, data: { items, total, page, limit, totalPages } } }
    if ((response as any).success && (response as any).data) {
      const outerData = (response as any).data;
      
      // Check if inner data is PaginatedResponse (nested structure)
      if (outerData && typeof outerData === 'object' && !Array.isArray(outerData)) {
        // Check for nested structure: outerData.data contains PaginatedResponse
        if (outerData.data && typeof outerData.data === 'object' && !Array.isArray(outerData.data)) {
          const innerData = outerData.data;
          if (innerData.items !== undefined) {
            // Nested PaginatedResponse: { success, data: { success, data: { items, total, ... } } }
            return {
              data: innerData.items || [],
              items: innerData.items || [],
              total: innerData.total || 0,
              page: innerData.page || query?.page || 1,
              limit: innerData.limit || query?.limit || 10,
              totalPages: innerData.totalPages || 1,
            };
          }
        }
        
        // Check if outerData itself is PaginatedResponse
        if (outerData.items !== undefined) {
          return {
            data: outerData.items || [],
            items: outerData.items || [],
            total: outerData.total || 0,
            page: outerData.page || query?.page || 1,
            limit: outerData.limit || query?.limit || 10,
            totalPages: outerData.totalPages || 1,
          };
        }
        
        // outerData is an array (old format)
        if (Array.isArray(outerData)) {
          return {
            data: outerData,
            items: outerData,
            total: outerData.length,
            page: query?.page || 1,
            limit: query?.limit || 10,
            totalPages: Math.ceil(outerData.length / (query?.limit || 10)),
          };
        }
      }
    }
    
    // If already PaginatedResponse format (no wrapper)
    if ((response as any).items !== undefined) {
      return {
        data: (response as any).items || [],
        items: (response as any).items || [],
        total: (response as any).total || 0,
        page: (response as any).page || query?.page || 1,
        limit: (response as any).limit || query?.limit || 10,
        totalPages: (response as any).totalPages || 1,
      };
    }
    
    // Fallback: treat as array or empty
    if (Array.isArray(response)) {
      return {
        data: response,
        items: response,
        total: response.length,
        page: query?.page || 1,
        limit: query?.limit || 10,
        totalPages: Math.ceil(response.length / (query?.limit || 10)),
      };
    }
    
    return {
      data: [],
      items: [],
      total: 0,
      page: query?.page || 1,
      limit: query?.limit || 10,
      totalPages: 0,
    };
  },
};

