"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import { AuthGuard } from "@/components/AuthGuard";
import { notificationService } from "@/services/notificationService";
import { NotificationResponseDto, NotificationType } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Bell,
  Package,
  Tag,
  AlertCircle,
  Check,
  Trash2,
  CheckCheck,
  Wifi,
  WifiOff
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNotifications } from "@/contexts/NotificationContext";

function NotificationsContent() {
  const [notifications, setNotifications] = useState<NotificationResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | NotificationType>('all');
  const router = useRouter();
  const { toast } = useToast();
  const { markAsRead: markAsReadContext, markAllAsRead: markAllAsReadContext, isConnected } = useNotifications();

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const data = await notificationService.getNotifications({
        page: 1,
        limit: 100, // Get more notifications for the page
      });
      // Ensure items is always an array
      const items = Array.isArray(data?.items) ? data.items : [];
      setNotifications(items);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      setNotifications([]);
      toast({
        title: "Lỗi",
        description: "Không thể tải thông báo",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId: number) => {
    try {
      await markAsReadContext(notificationId);
      const currentNotifications = Array.isArray(notifications) ? notifications : [];
      setNotifications(currentNotifications.map(n =>
        n.notification_id === notificationId ? { ...n, is_read: true } : n
      ));
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể đánh dấu đã đọc",
        variant: "destructive",
      });
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsReadContext();
      const currentNotifications = Array.isArray(notifications) ? notifications : [];
      setNotifications(currentNotifications.map(n => ({ ...n, is_read: true })));
      toast({
        title: "Thành công",
        description: "Đã đánh dấu tất cả là đã đọc",
      });
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể đánh dấu tất cả",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (notificationId: number) => {
    try {
      await notificationService.deleteNotification(notificationId);
      const currentNotifications = Array.isArray(notifications) ? notifications : [];
      setNotifications(currentNotifications.filter(n => n.notification_id !== notificationId));
      toast({
        title: "Thành công",
        description: "Đã xóa thông báo",
      });
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể xóa thông báo",
        variant: "destructive",
      });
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
    }
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case 'order':
        return <Package className="w-5 h-5 text-blue-500" />;
      case 'promotion':
        return <Tag className="w-5 h-5 text-green-500" />;
      case 'system':
        return <AlertCircle className="w-5 h-5 text-orange-500" />;
      case 'payment':
        return <Package className="w-5 h-5 text-green-500" />;
      case 'review':
        return <Bell className="w-5 h-5 text-yellow-500" />;
      default:
        return <Bell className="w-5 h-5 text-gray-500" />;
    }
  };

  const getNotificationTypeLabel = (type: NotificationType) => {
    switch (type) {
      case 'order':
        return 'Đơn hàng';
      case 'promotion':
        return 'Khuyến mãi';
      case 'system':
        return 'Hệ thống';
      case 'payment':
        return 'Thanh toán';
      case 'review':
        return 'Đánh giá';
      default:
        return 'Thông báo';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays < 7) return `${diffDays} ngày trước`;

    return date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  // Ensure notifications is always an array
  const notificationsArray = Array.isArray(notifications) ? notifications : [];
  
  const filteredNotifications = filter === 'all'
    ? notificationsArray
    : notificationsArray.filter(n => n.type === filter);

  const unreadCount = notificationsArray.filter(n => !n.is_read).length;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <h1 className="text-3xl font-bold">Thông báo</h1>
                {isConnected ? (
                  <div title="Đã kết nối real-time">
                    <Wifi className="w-5 h-5 text-green-500" />
                  </div>
                ) : (
                  <div title="Chưa kết nối real-time">
                    <WifiOff className="w-5 h-5 text-muted-foreground" />
                  </div>
                )}
              </div>
            </div>
            {unreadCount > 0 && (
              <Button onClick={handleMarkAllAsRead} variant="outline">
                <CheckCheck className="w-4 h-4 mr-2" />
                Đánh dấu tất cả đã đọc
              </Button>
            )}
          </div>

          {/* Filter Select */}
          <div className="flex items-center gap-2">
            <label htmlFor="filter-select" className="text-sm font-medium">
              Lọc theo:
            </label>
            <Select
              value={filter}
              onValueChange={(value) => setFilter(value as 'all' | NotificationType)}
            >
              <SelectTrigger id="filter-select" className="w-[220px]">
                <SelectValue placeholder="Chọn loại thông báo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  Tất cả {notificationsArray.length > 0 && `(${notificationsArray.length})`}
                </SelectItem>
                <SelectItem value="order">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    <span>Đơn hàng</span>
                    {notificationsArray.filter(n => n.type === 'order').length > 0 && (
                      <span className="text-muted-foreground">
                        ({notificationsArray.filter(n => n.type === 'order').length})
                      </span>
                    )}
                  </div>
                </SelectItem>
                <SelectItem value="promotion">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    <span>Khuyến mãi</span>
                    {notificationsArray.filter(n => n.type === 'promotion').length > 0 && (
                      <span className="text-muted-foreground">
                        ({notificationsArray.filter(n => n.type === 'promotion').length})
                      </span>
                    )}
                  </div>
                </SelectItem>
                <SelectItem value="system">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>Hệ thống</span>
                    {notificationsArray.filter(n => n.type === 'system').length > 0 && (
                      <span className="text-muted-foreground">
                        ({notificationsArray.filter(n => n.type === 'system').length})
                      </span>
                    )}
                  </div>
                </SelectItem>
                <SelectItem value="payment">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    <span>Thanh toán</span>
                    {notificationsArray.filter(n => n.type === 'payment').length > 0 && (
                      <span className="text-muted-foreground">
                        ({notificationsArray.filter(n => n.type === 'payment').length})
                      </span>
                    )}
                  </div>
                </SelectItem>
                <SelectItem value="review">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4" />
                    <span>Đánh giá</span>
                    {notificationsArray.filter(n => n.type === 'review').length > 0 && (
                      <span className="text-muted-foreground">
                        ({notificationsArray.filter(n => n.type === 'review').length})
                      </span>
                    )}
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Đang tải...</p>
          </div>
        ) : (filteredNotifications || []).length === 0 ? (
          <div className="text-center py-12 bg-background rounded-lg border">
            <Bell className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Chưa có thông báo nào</h2>
            <p className="text-muted-foreground">
              {filter === 'all'
                ? 'Bạn chưa có thông báo nào'
                : `Bạn chưa có thông báo ${getNotificationTypeLabel(filter as NotificationType)} nào`
              }
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {(filteredNotifications || []).map((notification) => (
              <div
                key={notification.notification_id}
                className={`bg-background rounded-lg border p-4 transition-all hover:shadow-md ${!notification.is_read ? 'border-l-4 border-l-primary bg-primary/5' : ''
                  }`}
              >
                <div className="flex gap-4">
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>

                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-semibold text-lg">
                        {notification.title}
                        {!notification.is_read && (
                          <Badge variant="secondary" className="ml-2 text-xs">
                            Mới
                          </Badge>
                        )}
                      </h3>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(notification.created_at)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {notification.message}
                    </p>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {getNotificationTypeLabel(notification.type)}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {!notification.is_read && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkAsRead(notification.notification_id);
                        }}
                        title="Đánh dấu đã đọc"
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                    )}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => e.stopPropagation()}
                          title="Xóa thông báo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
                          <AlertDialogDescription>
                            Bạn có chắc chắn muốn xóa thông báo này?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Hủy</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(notification.notification_id)}>
                            Xóa
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <AuthGuard requiredRole="CUSTOMER">
      <NotificationsContent />
    </AuthGuard>
  );
}
