"use client";

import { createContext, useContext, useState, useEffect, ReactNode, useRef } from "react";
import { notificationService } from "@/services/notificationService";
import { NotificationResponseDto } from "@/types/api";
import { useAuth } from "./AuthContext";
import { createNotificationSocket } from "@/lib/websocket";
import { Socket } from "socket.io-client";
import { useToast } from "@/hooks/use-toast";

interface NotificationContextType {
  notifications: NotificationResponseDto[];
  unreadCount: number;
  loading: boolean;
  refreshNotifications: () => Promise<void>;
  markAsRead: (notificationId: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  isConnected: boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const [notifications, setNotifications] = useState<NotificationResponseDto[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const { isLoggedIn } = useAuth();
  const { toast } = useToast();
  const socketRef = useRef<Socket | null>(null);

  const fetchNotifications = async () => {
    if (!isLoggedIn) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      setLoading(true);
      const response = await notificationService.getNotifications({
        page: 1,
        limit: 20, // Match API default
        is_read: false, // Service will convert to string "false"
      });
      setNotifications(response.items || []);
      setUnreadCount(response.unread_count || 0);
    } catch (error: any) {
      console.error("Error fetching notifications:", error);
      // If error, keep current state or set to empty
      if (error?.statusCode === 401) {
        setNotifications([]);
        setUnreadCount(0);
      }
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: number) => {
    try {
      await notificationService.markAsRead(notificationId);
      // Update local state
      setNotifications((prev) =>
        prev.map((n) =>
          n.notification_id === notificationId ? { ...n, is_read: true } : n
        )
      );
      // Update unread count
      setUnreadCount((prev) => Math.max(0, prev - 1));
      // Emit to WebSocket
      if (socketRef.current?.connected) {
        socketRef.current.emit("mark_as_read", { notification_id: notificationId });
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
      throw error;
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      // Update local state
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      // Emit to WebSocket
      if (socketRef.current?.connected) {
        socketRef.current.emit("mark_all_as_read");
      }
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      throw error;
    }
  };

  // WebSocket connection management
  useEffect(() => {
    if (!isLoggedIn) {
      // Disconnect if logged out
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    // Only create WebSocket connection if we're in browser
    if (typeof window === "undefined") {
      return;
    }

    // Create WebSocket connection
    // Note: createNotificationSocket is synchronous (no need to get token)
    // Cookie httpOnly will be sent automatically with withCredentials: true
    let socket: Socket | null = null;
    
    // Setup socket event listeners function (defined before use)
    const setupSocketListeners = (socket: Socket) => {

      // Connection events
      socket.on("connect", () => {
        console.log("✅ WebSocket connected for notifications");
        setIsConnected(true);
        // Request unread count on connect
        socket.emit("get_unread_count");
      });

      socket.on("disconnect", (reason) => {
        console.log("❌ WebSocket disconnected:", reason);
        setIsConnected(false);
      });

      socket.on("connect_error", (error: any) => {
        console.error("WebSocket connection error:", error);
        console.error("Error details:", {
          message: error.message,
          type: error.type || "unknown",
          description: error.description || error.message,
        });
        setIsConnected(false);
        
        // For TransportError, it might be a server/network issue
        // Don't show error toast to user, just log it
        // The connection will retry automatically
        // If authentication fails, backend should handle it gracefully
        
        // If it's a persistent error, we'll rely on polling fallback
        if (error.type === "TransportError" || error.message?.includes("Transport")) {
          console.warn("⚠️ WebSocket transport error - using polling fallback");
        }
        
        // If unauthorized, token might be invalid
        if (error.message?.includes("Unauthorized") || error.message?.includes("401")) {
          console.error("❌ WebSocket authentication failed - token may be invalid or expired");
          console.error("   Check if cookie access_token exists and is valid");
        }
      });

      // Notification events
      socket.on("new_notification", (notification: NotificationResponseDto) => {
        console.log("📬 New notification received:", notification);
        
        // Add to notifications list (prepend)
        setNotifications((prev) => [notification, ...prev]);
        
        // Update unread count
        setUnreadCount((prev) => prev + 1);

        // Show toast notification
        toast({
          title: notification.title,
          description: notification.message,
          duration: 5000,
        });
      });

      socket.on("unread_count", (data: { unread_count: number }) => {
        console.log("📊 Unread count updated:", data.unread_count);
        setUnreadCount(data.unread_count);
      });

      socket.on("notification_read", (data: { notification_id: number }) => {
        console.log("✅ Notification marked as read:", data.notification_id);
        // Update local state
        setNotifications((prev) =>
          prev.map((n) =>
            n.notification_id === data.notification_id
              ? { ...n, is_read: true }
              : n
          )
        );
      });

      socket.on("all_notifications_read", () => {
        console.log("✅ All notifications marked as read");
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        setUnreadCount(0);
      });
    };
    
    // Create socket and setup listeners
    // ✅ Không cần truyền token - cookie httpOnly sẽ được gửi tự động
    // Server tự động lấy token từ cookie trong WebSocket handshake
    try {
      socket = createNotificationSocket();
      if (!socket) {
        console.error("Failed to create socket");
        setIsConnected(false);
        return;
      }
      
      socketRef.current = socket;
      
      // Setup event listeners after socket is created
      setupSocketListeners(socket);
    } catch (error) {
      console.error("Failed to create WebSocket connection:", error);
      setIsConnected(false);
      return;
    }

    // Cleanup on unmount or logout
    return () => {
      // Cleanup socket from ref (current socket)
      if (socketRef.current) {
        console.log("🧹 Cleaning up WebSocket connection");
        socketRef.current.removeAllListeners(); // Remove all event listeners
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
      // Also cleanup local socket variable if it exists
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
      }
    };
  }, [isLoggedIn, toast]);

  // Initial fetch and periodic refresh (as fallback)
  useEffect(() => {
    fetchNotifications();
    // Refresh notifications every 60 seconds as fallback (less frequent since we have WebSocket)
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        refreshNotifications: fetchNotifications,
        markAsRead,
        markAllAsRead,
        isConnected,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
};

























