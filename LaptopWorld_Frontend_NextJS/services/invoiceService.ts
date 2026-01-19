/**
 * Invoice Service
 * Handles invoice operations (POS and from Order)
 */

import { apiClient } from "./apiClient";
import {
  InvoiceResponseDto,
  CreateInvoicePosDto,
  CreateInvoiceFromOrderDto,
  InvoiceFiltersDto,
  InvoiceStatus,
  PaginatedResponse,
} from "@/types/api";

export const invoiceService = {
  /**
   * Create POS invoice (bán trực tiếp)
   * POST /api/invoices/pos
   */
  createPosInvoice: async (data: CreateInvoicePosDto): Promise<InvoiceResponseDto> => {
    return apiClient.post<InvoiceResponseDto>("/invoices/pos", data);
  },

  /**
   * Create invoice from order
   * POST /api/invoices/from-order
   */
  createInvoiceFromOrder: async (data: CreateInvoiceFromOrderDto): Promise<InvoiceResponseDto> => {
    return apiClient.post<InvoiceResponseDto>("/invoices/from-order", data);
  },

  /**
   * Get all invoices with filters
   * GET /api/invoices
   */
  getInvoices: async (filters?: InvoiceFiltersDto): Promise<PaginatedResponse<InvoiceResponseDto>> => {
    const response = await apiClient.get<any>("/invoices", filters);
    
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
              page: innerData.page || filters?.page || 1,
              limit: innerData.limit || filters?.limit || 10,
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
            page: outerData.page || filters?.page || 1,
            limit: outerData.limit || filters?.limit || 10,
            totalPages: outerData.totalPages || 1,
          };
        }
        
        // outerData is an array (old format)
        if (Array.isArray(outerData)) {
          return {
            data: outerData,
            items: outerData,
            total: outerData.length,
            page: filters?.page || 1,
            limit: filters?.limit || 10,
            totalPages: Math.ceil(outerData.length / (filters?.limit || 10)),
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
        page: (response as any).page || filters?.page || 1,
        limit: (response as any).limit || filters?.limit || 10,
        totalPages: (response as any).totalPages || 1,
      };
    }
    
    // Fallback: treat as array
    return {
      data: Array.isArray(response) ? response : [],
      items: Array.isArray(response) ? response : [],
      total: Array.isArray(response) ? response.length : 0,
      page: filters?.page || 1,
      limit: filters?.limit || 10,
      totalPages: 1,
    };
  },

  /**
   * Get invoice by ID
   * GET /api/invoices/:id
   */
  getInvoiceById: async (id: number): Promise<InvoiceResponseDto> => {
    const response = await apiClient.get<{ success: boolean; timestamp: string; data: InvoiceResponseDto } | InvoiceResponseDto>(`/invoices/${id}`);
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already InvoiceResponseDto format
    return response as InvoiceResponseDto;
  },

  /**
   * Get invoice by serial ID
   * GET /api/invoices/serial/:serialId
   */
  getInvoiceBySerial: async (serialId: number): Promise<InvoiceResponseDto> => {
    return apiClient.get<InvoiceResponseDto>(`/invoices/serial/${serialId}`);
  },

  /**
   * Update invoice (only when DRAFT)
   * PUT /api/invoices/:id
   */
  updateInvoice: async (id: number, data: CreateInvoicePosDto | CreateInvoiceFromOrderDto): Promise<InvoiceResponseDto> => {
    const response = await apiClient.put<{ success: boolean; timestamp: string; data: InvoiceResponseDto }>(`/invoices/${id}`, data);
    return (response as any).data || response;
  },

  /**
   * Update invoice status
   * PATCH /api/invoices/:id/status
   */
  updateInvoiceStatus: async (id: number, status: InvoiceStatus): Promise<InvoiceResponseDto> => {
    const response = await apiClient.patch<{ success: boolean; timestamp: string; data: InvoiceResponseDto } | InvoiceResponseDto>(
      `/invoices/${id}/status`,
      { status }
    );
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already InvoiceResponseDto format
    return response as InvoiceResponseDto;
  },

  /**
   * Cancel invoice
   * POST /api/invoices/:id/cancel
   */
  cancelInvoice: async (id: number): Promise<InvoiceResponseDto> => {
    const response = await apiClient.post<{ success: boolean; timestamp: string; data: InvoiceResponseDto } | InvoiceResponseDto>(
      `/invoices/${id}/cancel`,
      {}
    );
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already InvoiceResponseDto format
    return response as InvoiceResponseDto;
  },

  /**
   * Pay POS invoice (mark as paid and activate warranty)
   * POST /api/invoices/pos/:id/paid
   */
  payPosInvoice: async (id: number, paymentMethod: 'CASH' | 'BANK_TRANSFER'): Promise<InvoiceResponseDto> => {
    const response = await apiClient.post<{ success: boolean; timestamp: string; data: InvoiceResponseDto } | InvoiceResponseDto>(
      `/invoices/pos/${id}/paid`,
      { payment_method: paymentMethod }
    );
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already InvoiceResponseDto format
    return response as InvoiceResponseDto;
  },

  /**
   * Get draft POS invoice
   * GET /api/invoices/pos/draft
   */
  getDraftPosInvoice: async (): Promise<InvoiceResponseDto | null> => {
    try {
      const response = await apiClient.get<{ success: boolean; timestamp: string; data: InvoiceResponseDto[] }>("/invoices/pos/draft");
      
      // Unwrap response if it has wrapper
      if (response.success && response.data && response.data.length > 0) {
        return response.data[0]; // Return first draft invoice
      }
      
      return null;
    } catch (error: any) {
      // If no draft invoice found, return null instead of throwing
      if (error?.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  /**
   * Export invoice PDF
   * GET /api/invoices/:id/pdf
   */
  exportInvoicePDF: async (id: number): Promise<Blob> => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/invoices/${id}/pdf`, {
      method: "GET",
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error("Không thể xuất PDF");
    }
    return response.blob();
  },
};

