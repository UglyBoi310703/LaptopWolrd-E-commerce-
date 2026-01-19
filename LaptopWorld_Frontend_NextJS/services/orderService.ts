/**
 * Order Service
 * Handles order-related operations
 * Updated to match backend API structure
 */

import { apiClient } from "./apiClient";
import {
  OrderResponseDto,
  CreateOrderDto,
  UpdateOrderStatusDto,
  OrderStatus,
  PaginatedResponse,
  PaginationQueryDto,
} from "@/types/api";

export interface OrderStatusHistory {
  order_status_history_id: number;
  order_id: number;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  changed_by_user_id: number;
  changed_by_user_name: string;
  note: string | null;
  created_at: string;
}

export const orderService = {
  /**
   * Get current user's orders with optional status filter and pagination
   * 
   * Examples:
   * - Get all orders: getOrders(1, 10) or getOrders(1, 10, undefined)
   * - Filter by status: getOrders(1, 10, 'PENDING')
   * - Filter completed orders: getOrders(1, 10, 'COMPLETED')
   * - Filter cancelled orders: getOrders(1, 10, 'CANCELLED')
   * - With pagination: getOrders(2, 20, 'PROCESSING')
   * 
   * API endpoints:
   * - GET /api/orders/me (all orders)
   * - GET /api/orders/me?status=PENDING
   * - GET /api/orders/me?status=COMPLETED
   * - GET /api/orders/me?status=CANCELLED
   * - GET /api/orders/me?status=PROCESSING&page=1&limit=10
   */
  getOrders: async (
    page: number = 1,
    limit: number = 10,
    status?: OrderStatus
  ): Promise<PaginatedResponse<OrderResponseDto>> => {
    const query: Record<string, any> = { page, limit };
    if (status) {
      query.status = status;
    }
    const response = await apiClient.get<any>("/orders/me", query);

    // Handle nested response structure: { success, data: { success, data: { items, total, page, limit, totalPages } } }
    if (response.success && response.data) {
      // Check if data has nested structure
      if (response.data.success && response.data.data) {
        const paginatedData = response.data.data;
        if (Array.isArray(paginatedData.items)) {
          return {
            data: paginatedData.items,
            items: paginatedData.items,
            total: paginatedData.total || paginatedData.items.length,
            page: paginatedData.page || page,
            limit: paginatedData.limit || limit,
            totalPages: paginatedData.totalPages || Math.ceil((paginatedData.total || paginatedData.items.length) / (paginatedData.limit || limit)),
          };
        }
      }
      // Check if data is paginated response directly
      if (response.data.items && Array.isArray(response.data.items)) {
        return {
          data: response.data.items,
          items: response.data.items,
          total: response.data.total || response.data.items.length,
          page: response.data.page || page,
          limit: response.data.limit || limit,
          totalPages: response.data.totalPages || Math.ceil((response.data.total || response.data.items.length) / (response.data.limit || limit)),
        };
      }
      // Check if data is array directly (fallback for backward compatibility)
      if (Array.isArray(response.data)) {
        return {
          data: response.data,
          items: response.data,
          total: response.data.length,
          page,
          limit,
          totalPages: Math.ceil(response.data.length / limit),
        };
      }
    }

    // Nếu response là array trực tiếp (fallback for backward compatibility)
    if (Array.isArray(response)) {
      return {
        data: response,
        items: response,
        total: response.length,
        page,
        limit,
        totalPages: Math.ceil(response.length / limit),
      };
    }

    return {
      data: [],
      items: [],
      total: 0,
      page,
      limit,
      totalPages: 0,
    };
  },

  /**
   * Get order details by ID
   * GET /orders/:order_id
   */
  getOrderDetails: async (order_id: number): Promise<OrderResponseDto> => {
    const response = await apiClient.get<any>(`/orders/${order_id}`);

    // Unwrap response nếu có wrapper
    if (response.success && response.data) {
      return response.data;
    }

    return response;
  },

  /**
   * Create new order
   * POST /orders
   */
  createOrder: async (data: CreateOrderDto): Promise<OrderResponseDto> => {
    try {
      console.log("Sending order creation request:", data);
      const response = await apiClient.post<any>("/orders", data);
      console.log("Order creation response:", response);

      // Unwrap response nếu có wrapper
      if (response.success && response.data) {
        return response.data;
      }

      return response;
    } catch (error: any) {
      console.error("Error in createOrder service:", error);
      // Re-throw with context
      throw error;
    }
  },

  /**
   * Cancel order
   * POST /orders/:id/cancel
   */
  cancelOrder: async (orderId: number, reason: string): Promise<OrderResponseDto> => {
    const response = await apiClient.post<any>(`/orders/${orderId}/cancel`, { reason });

    // Unwrap response nếu có wrapper
    if (response.success && response.data) {
      return response.data;
    }

    return response;
  },

  /**
   * Get order status history
   * GET /orders/:id/status-history
   */
  getOrderStatusHistory: async (orderId: number): Promise<OrderStatusHistory[]> => {
    const response = await apiClient.get<any>(`/orders/${orderId}/status-history`);

    // Unwrap response nếu có wrapper
    if (response.success && response.data) {
      return response.data;
    }

    if (Array.isArray(response)) {
      return response;
    }

    return [];
  },

  /**
   * Update order status (Admin only)
   * PATCH /orders/:order_id/status
   * @deprecated Use confirmOrder or completeOrder instead
   */
  updateOrderStatus: async (
    orderId: number,
    data: UpdateOrderStatusDto
  ): Promise<OrderResponseDto> => {
    const response = await apiClient.patch<any>(`/orders/${orderId}/status`, data);

    // Unwrap response nếu có wrapper
    if (response.success && response.data) {
      return response.data;
    }

    return response;
  },

  /**
   * Confirm order (PENDING → PROCESSING)
   * POST /api/orders/:id/confirm
   */
  confirmOrder: async (orderId: number): Promise<OrderResponseDto> => {
    const response = await apiClient.post<any>(`/orders/${orderId}/confirm`, {});

    // Unwrap response nếu có wrapper
    if (response.success && response.data) {
      return response.data;
    }

    return response;
  },

  /**
   * Complete order (SHIPPING → COMPLETED)
   * POST /api/orders/:id/complete
   */
  completeOrder: async (orderId: number): Promise<OrderResponseDto> => {
    const response = await apiClient.post<any>(`/orders/${orderId}/complete`, {});

    // Unwrap response nếu có wrapper
    if (response.success && response.data) {
      return response.data;
    }

    return response;
  },

  /**
   * Update order payment method
   * PATCH /api/orders/:id/payment_method
   */
  updatePaymentMethod: async (
    orderId: number,
    paymentMethod: string
  ): Promise<OrderResponseDto> => {
    const response = await apiClient.patch<any>(
      `/orders/${orderId}/payment_method`,
      { payment_method: paymentMethod }
    );

    // Unwrap response nếu có wrapper
    if (response.success && response.data) {
      return response.data;
    }

    return response;
  },

  // ==================== Admin Methods ====================

  /**
   * Get all orders (Admin only)
   * GET /orders?page=1&limit=10&status=pending&user_id=1
   */
  getAllOrders: async (
    pagination?: PaginationQueryDto & {
      status?: OrderStatus;
      user_id?: number;
    }
  ): Promise<PaginatedResponse<OrderResponseDto>> => {
    const response = await apiClient.get<any>("/orders", pagination);

    // Backend trả về: { success: true, data: { items: [], total, page, limit, totalPages } }
    // Unwrap để trả về đúng PaginatedResponse
    if (response.success && response.data) {
      return response.data;
    }

    // Nếu đã là PaginatedResponse (không có wrapper)
    if (response.items) {
      return response;
    }

    // Fallback
    return response;
  },
};
