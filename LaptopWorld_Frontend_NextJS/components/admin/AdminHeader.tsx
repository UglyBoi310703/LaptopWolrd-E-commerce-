"use client";

import { Button } from "@/components/ui/button";
import { Menu, Bell, User, LogOut, Settings, Package, CreditCard, Star, Trash2, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { notificationService } from "@/services/notificationService";
import { NotificationResponseDto, NotificationType } from "@/types/api";
import { toast } from "sonner";

interface AdminHeaderProps {
  onMenuClick: () => void;
}

export const AdminHeader = ({ onMenuClick }: AdminHeaderProps) => {
  const { user, logout, isLoggedIn } = useAuth();
  const { unreadCount: contextUnreadCount, markAsRead: contextMarkAsRead } = useNotifications();
  const router = useRouter();
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const prevUnreadCountRef = useRef(contextUnreadCount);
  
  // Use unreadCount from context for real-time updates
  const unreadCount = contextUnreadCount;

  const notificationTypeIcons: Record<NotificationType, typeof Package> = {
    order: Package,
    payment: CreditCard,
    system: Bell,
    review: Star,
    promotion: Star,
  };

  const notificationTypeColors: Record<NotificationType, string> = {
    order: "bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800",
    payment: "bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800",
    system: "bg-purple-50 dark:bg-purple-950 border-purple-200 dark:border-purple-800",
    review: "bg-yellow-50 dark:bg-yellow-950 border-yellow-200 dark:border-yellow-800",
    promotion: "bg-pink-50 dark:bg-pink-950 border-pink-200 dark:border-pink-800",
  };

  useEffect(() => {
    if (isLoggedIn) {
      fetchNotifications();
    }
  }, [isLoggedIn]);

  // Listen to real-time notifications from WebSocket
  // Refresh popover when new notifications arrive (unreadCount increases)
  useEffect(() => {
    if (!isLoggedIn) return;

    // Only refresh if:
    // 1. Popover is open
    // 2. Unread count increased (new notification arrived)
    const unreadCountIncreased = contextUnreadCount > prevUnreadCountRef.current;
    
    if (isNotificationOpen && unreadCountIncreased) {
      fetchNotifications();
    }
    
    // Update ref for next comparison
    prevUnreadCountRef.current = contextUnreadCount;
  }, [contextUnreadCount, isLoggedIn, isNotificationOpen]);

  const fetchNotifications = async () => {
    if (!isLoggedIn) {
      setNotifications([]);
      return;
    }
    try {
      setLoading(true);
      const response = await notificationService.getNotifications({
        page: 1,
        limit: 5, // Only get latest 5 for popover
      });
      setNotifications(response.items || []);
      // Note: unreadCount is managed by NotificationContext for real-time updates
    } catch (error: any) {
      console.error("Error fetching notifications:", error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId: number, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    try {
      // Use context markAsRead which handles WebSocket sync
      await contextMarkAsRead(notificationId);
      // Update local state for popover
      setNotifications(notifications.map(n => 
        n.notification_id === notificationId ? { ...n, is_read: true } : n
      ));
    } catch (error: any) {
      toast.error(error?.message || "Không thể đánh dấu đã đọc");
    }
  };

  const handleDelete = async (notificationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notificationService.deleteNotification(notificationId);
      setNotifications(notifications.filter(n => n.notification_id !== notificationId));
      // Note: unreadCount is managed by NotificationContext, it will update automatically via WebSocket
      toast.success("Đã xóa thông báo");
    } catch (error: any) {
      toast.error(error?.message || "Không thể xóa thông báo");
    }
  };

  const handleNotificationClick = (notification: NotificationResponseDto) => {
    if (!notification.is_read) {
      handleMarkAsRead(notification.notification_id);
    }
    if (notification.link_url) {
      // Normalize URL to ensure it's an absolute path
      // Remove duplicate leading slashes and ensure it starts with /
      let normalizedUrl = notification.link_url.trim();
      if (!normalizedUrl.startsWith('/')) {
        normalizedUrl = `/${normalizedUrl}`;
      }
      // Remove any duplicate slashes (except at the start)
      normalizedUrl = normalizedUrl.replace(/([^:]\/)\/+/g, '$1');
      router.push(normalizedUrl);
      setIsNotificationOpen(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      // Redirect to login page after logout
      router.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);
      // Even if logout fails, redirect to login
      router.replace("/login");
    }
  };

  return (
    <header className="h-16 border-b bg-card sticky top-0 z-30">
      <div className="h-full px-4 md:px-6 flex items-center justify-between">
        {/* Left side */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onMenuClick}
            className="lg:hidden"
          >
            <Menu className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-lg md:text-xl font-bold">Dashboard</h1>
            <p className="text-xs text-muted-foreground hidden md:block">
              Chào mừng trở lại!
            </p>
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2 md:gap-3">
          {/* Notifications */}
          <Popover 
            open={isNotificationOpen} 
            onOpenChange={(open) => {
              setIsNotificationOpen(open);
              if (open && isLoggedIn) {
                fetchNotifications();
              }
            }}
          >
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 flex bg-red-500 items-center justify-center p-0 text-[10px]">
                    {unreadCount}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-96 p-0" align="end">
              <div className="p-4 bg-secondary/50 border-b flex justify-between items-center">
                <p className="font-semibold text-foreground">Thông báo Admin</p>
                <span className="text-xs text-muted-foreground">
                  {unreadCount} chưa đọc
                </span>
              </div>
              <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-muted-foreground">Không có thông báo nào</p>
                  </div>
                ) : (
                  notifications.map((notification) => {
                    const IconComponent = notificationTypeIcons[notification.type] || Bell;
                    const colorClass = notificationTypeColors[notification.type] || "bg-gray-50 dark:bg-gray-950 border-gray-200 dark:border-gray-800";
                    return (
                      <div
                        key={notification.notification_id}
                        onClick={() => handleNotificationClick(notification)}
                        className={`p-3 rounded-md border transition-opacity cursor-pointer ${colorClass} ${notification.is_read ? "opacity-60" : "opacity-100"
                          } ${!notification.is_read ? "border-l-4" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 flex-1">
                            <IconComponent className="w-4 h-4 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-foreground">{notification.title}</p>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {notification.message}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {new Date(notification.created_at).toLocaleString("vi-VN")}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={(e) => handleDelete(notification.notification_id, e)}
                            className="text-muted-foreground hover:text-foreground flex-shrink-0"
                            title="Xóa thông báo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <Separator />
              <div className="p-2">
                <Button
                  variant="ghost"
                  className="w-full text-sm text-primary"
                  onClick={() => {
                    router.push("/admin/notifications");
                    setIsNotificationOpen(false);
                  }}
                >
                  Xem tất cả thông báo
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user?.avatar_url} alt={user?.name || user?.full_name || "Admin"} />
                  <AvatarFallback className="bg-accent text-accent-foreground">
                    {user?.name ? user.name[0].toUpperCase() : user?.full_name ? user.full_name[0].toUpperCase() : "A"}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="flex flex-col">
                <span className="font-semibold">{user?.name || user?.full_name || "Admin"}</span>
                <span className="text-xs text-muted-foreground font-normal">{user?.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <User className="mr-2 h-4 w-4" />
                Hồ sơ cá nhân
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Settings className="mr-2 h-4 w-4" />
                Cài đặt tài khoản
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-destructive cursor-pointer">
                <LogOut className="mr-2 h-4 w-4" />
                Đăng xuất
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};
