/**
 * Warehouse Service
 * Handles warehouse receipt and issue operations
 */

import { apiClient } from "./apiClient";
import {
  WarehouseReceiptResponseDto,
  CreateWarehouseReceiptDto,
  ConfirmWarehouseReceiptDto,
  WarehouseIssueResponseDto,
  CreateWarehouseIssueDto,
  PaginatedResponse,
  PaginationQueryDto,
  InventoryItemResponseDto,
  InventoryStatsResponseDto,
  InventoryQueryDto,
} from "@/types/api";

export const warehouseService = {
  // ==================== Receipt Operations ====================

  /**
   * Create warehouse receipt
   * POST /api/warehouses/receipts
   * Returns: { success, timestamp, data: WarehouseReceiptResponseDto }
   */
  createReceipt: async (data: CreateWarehouseReceiptDto): Promise<WarehouseReceiptResponseDto> => {
    const response = await apiClient.post<{ success: boolean; timestamp: string; data: WarehouseReceiptResponseDto } | WarehouseReceiptResponseDto>("/warehouses/receipts", data);
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already WarehouseReceiptResponseDto format
    return response as WarehouseReceiptResponseDto;
  },

  /**
   * Get all warehouse receipts
   * GET /api/warehouses/receipts?page=1&limit=10
   * Returns: { success, timestamp, data: { success, data: { items, total, page, limit, totalPages } } }
   */
  getReceipts: async (
    query?: PaginationQueryDto & { status?: string; startDate?: string; endDate?: string }
  ): Promise<{ data: WarehouseReceiptResponseDto[]; total?: number; totalPages?: number }> => {
    const response = await apiClient.get<any>("/warehouses/receipts", query);
    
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
              total: innerData.total || 0,
              totalPages: innerData.totalPages || 1,
            };
          }
        }
        
        // Check if outerData itself is PaginatedResponse
        if (outerData.items !== undefined) {
          return {
            data: outerData.items || [],
            total: outerData.total || 0,
            totalPages: outerData.totalPages || 1,
          };
        }
        
        // outerData is an array
        if (Array.isArray(outerData)) {
          return {
            data: outerData,
            total: outerData.length,
            totalPages: 1,
          };
        }
      }
    }
    
    // If already PaginatedResponse format (no wrapper)
    if ((response as any).items !== undefined) {
      return {
        data: (response as any).items || [],
        total: (response as any).total || 0,
        totalPages: (response as any).totalPages || 1,
      };
    }
    
    // Fallback: treat as array
    return {
      data: Array.isArray(response) ? response : [],
      total: Array.isArray(response) ? response.length : 0,
      totalPages: 1,
    };
  },

  /**
   * Get warehouse receipt by ID
   * GET /api/warehouses/receipts/:id
   * Returns: { success, timestamp, data: WarehouseReceiptResponseDto }
   */
  getReceiptById: async (id: number): Promise<WarehouseReceiptResponseDto> => {
    const response = await apiClient.get<{ success: boolean; timestamp: string; data: WarehouseReceiptResponseDto }>(`/warehouses/receipts/${id}`);
    return (response as any).data || response;
  },

  /**
   * Update warehouse receipt (only when DRAFT)
   * PUT /api/warehouses/receipts/:id
   */
  updateReceipt: async (id: number, data: CreateWarehouseReceiptDto): Promise<WarehouseReceiptResponseDto> => {
    const response = await apiClient.put<{ success: boolean; timestamp: string; data: WarehouseReceiptResponseDto }>(`/warehouses/receipts/${id}`, data);
    return (response as any).data || response;
  },

  /**
   * Confirm warehouse receipt and create serials
   * POST /api/warehouses/receipts/:id/confirm
   */
  confirmReceipt: async (id: number, data: ConfirmWarehouseReceiptDto = {}): Promise<WarehouseReceiptResponseDto> => {
    return apiClient.post<WarehouseReceiptResponseDto>(`/warehouses/receipts/${id}/confirm`, data);
  },

  /**
   * Export receipt PDF
   * GET /api/warehouses/receipts/:id/pdf
   */
  exportReceiptPDF: async (id: number): Promise<Blob> => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/warehouses/receipts/${id}/pdf`, {
      method: "GET",
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error("Không thể xuất PDF");
    }
    return response.blob();
  },

  // ==================== Issue Operations ====================

  /**
   * Create warehouse issue
   * POST /api/warehouses/issues
   * Returns: { success, timestamp, data: WarehouseIssueResponseDto }
   */
  createIssue: async (data: CreateWarehouseIssueDto): Promise<WarehouseIssueResponseDto> => {
    const response = await apiClient.post<{ success: boolean; timestamp: string; data: WarehouseIssueResponseDto } | WarehouseIssueResponseDto>("/warehouses/issues", data);
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already WarehouseIssueResponseDto format
    return response as WarehouseIssueResponseDto;
  },

  /**
   * Get all warehouse issues
   * GET /api/warehouses/issues?page=1&limit=10
   * Returns: { success, timestamp, data: { success, data: { items, total, page, limit, totalPages } } }
   */
  getIssues: async (
    query?: PaginationQueryDto & { status?: string; issue_type?: string; startDate?: string; endDate?: string }
  ): Promise<{ data: WarehouseIssueResponseDto[]; total?: number; totalPages?: number }> => {
    const response = await apiClient.get<any>("/warehouses/issues", query);
    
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
              total: innerData.total || 0,
              totalPages: innerData.totalPages || 1,
            };
          }
        }
        
        // Check if outerData itself is PaginatedResponse
        if (outerData.items !== undefined) {
          return {
            data: outerData.items || [],
            total: outerData.total || 0,
            totalPages: outerData.totalPages || 1,
          };
        }
        
        // outerData is an array
        if (Array.isArray(outerData)) {
          return {
            data: outerData,
            total: outerData.length,
            totalPages: 1,
          };
        }
      }
    }
    
    // If already PaginatedResponse format (no wrapper)
    if ((response as any).items !== undefined) {
      return {
        data: (response as any).items || [],
        total: (response as any).total || 0,
        totalPages: (response as any).totalPages || 1,
      };
    }
    
    // Fallback: treat as array
    return {
      data: Array.isArray(response) ? response : [],
      total: Array.isArray(response) ? response.length : 0,
      totalPages: 1,
    };
  },

  /**
   * Get warehouse issue by ID
   * GET /api/warehouses/issues/:id
   */
  getIssueById: async (id: number): Promise<WarehouseIssueResponseDto> => {
    const response = await apiClient.get<{ success: boolean; timestamp: string; data: WarehouseIssueResponseDto }>(`/warehouses/issues/${id}`);
    return (response as any).data || response;
  },

  /**
   * Update warehouse issue (only when DRAFT)
   * PUT /api/warehouses/issues/:id
   */
  updateIssue: async (id: number, data: CreateWarehouseIssueDto): Promise<WarehouseIssueResponseDto> => {
    const response = await apiClient.put<{ success: boolean; timestamp: string; data: WarehouseIssueResponseDto }>(`/warehouses/issues/${id}`, data);
    return (response as any).data || response;
  },

  /**
   * Confirm warehouse issue
   * POST /api/warehouses/issues/:id/confirm
   */
  confirmIssue: async (id: number): Promise<WarehouseIssueResponseDto> => {
    return apiClient.post<WarehouseIssueResponseDto>(`/warehouses/issues/${id}/confirm`, {});
  },

  /**
   * Export issue PDF
   * GET /api/warehouses/issues/:id/pdf
   */
  exportIssuePDF: async (id: number): Promise<Blob> => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/warehouses/issues/${id}/pdf`, {
      method: "GET",
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error("Không thể xuất PDF");
    }
    return response.blob();
  },

  // ==================== Inventory Operations ====================

  /**
   * Get inventory list
   * GET /api/warehouses/inventory
   * Returns: { success, timestamp, data: InventoryItemResponseDto[] }
   */
  getInventory: async (query?: InventoryQueryDto): Promise<InventoryItemResponseDto[]> => {
    const response = await apiClient.get<{ success: boolean; timestamp: string; data: InventoryItemResponseDto[] } | InventoryItemResponseDto[]>("/warehouses/inventory", query);
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already array format
    return Array.isArray(response) ? response : [];
  },

  /**
   * Get inventory statistics
   * GET /api/warehouses/inventory/stats
   * Returns: { success, timestamp, data: InventoryStatsResponseDto }
   */
  getInventoryStats: async (): Promise<InventoryStatsResponseDto> => {
    const response = await apiClient.get<{ success: boolean; timestamp: string; data: InventoryStatsResponseDto } | InventoryStatsResponseDto>("/warehouses/inventory/stats");
    
    // Unwrap response if it has wrapper
    if ((response as any).success && (response as any).data) {
      return (response as any).data;
    }
    
    // If already InventoryStatsResponseDto format
    return response as InventoryStatsResponseDto;
  },
};

