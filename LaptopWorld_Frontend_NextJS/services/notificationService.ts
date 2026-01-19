/**
 * Notification Service
 * Handles user notifications
 * Updated to match backend API structure from NOTIFICATIONS_API_DOCUMENTATION.md
 */

import { apiClient } from "./apiClient";
import {
  NotificationResponseDto,
  NotificationsListResponseDto,
  NotificationsApiResponse,
  UnreadCountApiResponse,
  PaginationQueryDto,
} from "@/types/api";

export const notificationService = {
  /**
   * Get user's notifications
   * GET /api/notifications?page=1&limit=20&is_read=false
   * 
   * Response: { success: true, data: [...], meta: { page, limit, total, unread_count } }
   */
  getNotifications: async (
    pagination?: PaginationQueryDto & { is_read?: boolean | string }
  ): Promise<NotificationsListResponseDto> => {
    // Convert boolean to string if needed
    const params: any = { ...pagination };
    if (params.is_read !== undefined && typeof params.is_read === 'boolean') {
      params.is_read = params.is_read.toString();
    }

    const response = await apiClient.get<NotificationsApiResponse>("/notifications", params);
    
    // Handle nested response structure: response.data.data contains the array
    const innerData = response?.data?.data;
    const innerMeta = response?.data?.meta;
    
    // Ensure data is always an array
    const items = Array.isArray(innerData) ? innerData : [];
    
    // Transform API response to match expected structure
    return {
      items: items,
      total: innerMeta?.total || 0,
      page: innerMeta?.page || 1,
      limit: innerMeta?.limit || 20,
      totalPages: innerMeta?.total ? Math.ceil(innerMeta.total / (innerMeta?.limit || 20)) : 0,
      unread_count: innerMeta?.unread_count || 0,
    };
  },

  /**
   * Get unread count
   * GET /api/notifications/unread-count
   * 
   * Response: { success: true, data: { unread_count: 15 } }
   */
  getUnreadCount: async (): Promise<number> => {
    const response = await apiClient.get<UnreadCountApiResponse>("/notifications/unread-count");
    return response.data?.unread_count || 0;
  },

  /**
   * Mark notification as read
   * PUT /api/notifications/:notificationId/read
   * 
   * Response: { success: true, message: "Đã đánh dấu đã đọc" }
   */
  markAsRead: async (notification_id: number): Promise<void> => {
    await apiClient.put(`/notifications/${notification_id}/read`, {});
  },

  /**
   * Mark all notifications as read
   * PUT /api/notifications/read-all
   * 
   * Response: { success: true, message: "Đã đánh dấu tất cả thông báo đã đọc" }
   */
  markAllAsRead: async (): Promise<void> => {
    await apiClient.put("/notifications/read-all", {});
  },

  /**
   * Delete a notification
   * DELETE /api/notifications/:notificationId
   * 
   * Response: { success: true, message: "Đã xóa thông báo" }
   */
  deleteNotification: async (notification_id: number): Promise<void> => {
    await apiClient.delete(`/notifications/${notification_id}`);
  },
};
