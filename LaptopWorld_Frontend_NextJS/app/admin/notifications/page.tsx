"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
    Bell,
    AlertCircle,
    CheckCircle,
    Package,
    CreditCard,
    Star,
    User,
    Trash2,
    Check,
    RotateCcw,
    Search,
    Filter,
    X,
    Loader2,
} from "lucide-react";
import { notificationService } from "@/services/notificationService";
import { NotificationResponseDto, NotificationType } from "@/types/api";
import { toast } from "sonner";
import { PaginationControls } from "@/components/ui/pagination-controls";

const notificationTypeConfig: Record<NotificationType, { label: string; color: string; icon: any }> = {
    order: { label: "Đơn hàng", color: "bg-blue-100 text-blue-800", icon: Package },
    payment: { label: "Thanh toán", color: "bg-green-100 text-green-800", icon: CreditCard },
    system: { label: "Hệ thống", color: "bg-purple-100 text-purple-800", icon: Bell },
    review: { label: "Đánh giá", color: "bg-yellow-100 text-yellow-800", icon: Star },
    promotion: { label: "Khuyến mãi", color: "bg-pink-100 text-pink-800", icon: Star },
};

export default function AdminNotifications() {
    const authorized = useRequireRole("ADMIN");
    const router = useRouter();
    const [notifications, setNotifications] = useState<NotificationResponseDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [typeFilter, setTypeFilter] = useState<NotificationType | "all">("all");
    const [readFilter, setReadFilter] = useState<"all" | "unread" | "read">("all");
    const [selectedNotifications, setSelectedNotifications] = useState<number[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [unreadCount, setUnreadCount] = useState(0);
    const limit = 10;

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const params: any = {
                page,
                limit,
            };
            
            // Add is_read filter if not "all"
            if (readFilter !== "all") {
                params.is_read = readFilter === "read";
            }
            
            const response = await notificationService.getNotifications(params);
            setNotifications(response.items || []);
            setTotal(response.total || 0);
            setTotalPages(response.totalPages || 1);
            
            // Always fetch total unread count separately to get accurate stats
            // (not affected by current filter)
            try {
                const unreadCountData = await notificationService.getUnreadCount();
                setUnreadCount(unreadCountData);
            } catch (error) {
                // Fallback to metadata if API fails
                setUnreadCount(response.unread_count || 0);
            }
        } catch (error: any) {
            console.error("Error fetching notifications:", error);
            toast.error(error?.message || "Không thể tải thông báo");
            setNotifications([]);
            setTotal(0);
            setTotalPages(1);
            setUnreadCount(0);
        } finally {
            setLoading(false);
        }
    };

    // Reset page to 1 when filters change
    useEffect(() => {
        if (authorized) {
            setPage(1);
        }
    }, [authorized, readFilter, typeFilter, searchQuery]);

    // Fetch notifications when page or readFilter change (readFilter is server-side)
    useEffect(() => {
        if (authorized) {
            fetchNotifications();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authorized, page, readFilter]);

    const filteredNotifications = useMemo(() => {
        return notifications.filter((notif) => {
            const matchesSearch =
                notif.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                notif.message.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesType = typeFilter === "all" || notif.type === typeFilter;
            const matchesRead =
                readFilter === "all" ||
                (readFilter === "unread" && !notif.is_read) ||
                (readFilter === "read" && notif.is_read);

            return matchesSearch && matchesType && matchesRead;
        });
    }, [notifications, searchQuery, typeFilter, readFilter]);

    if (!authorized) {
        return null;
    }

    const handleMarkAsRead = async (id: number) => {
        try {
            const notification = notifications.find((n) => n.notification_id === id);
            const wasUnread = notification && !notification.is_read;
            
            await notificationService.markAsRead(id);
            setNotifications(
                notifications.map((n) => (n.notification_id === id ? { ...n, is_read: true } : n))
            );
            
            // Update unread count if notification was unread
            if (wasUnread) {
                setUnreadCount((prev) => Math.max(0, prev - 1));
            }
            
            toast.success("Đã đánh dấu đã đọc");
        } catch (error: any) {
            toast.error(error?.message || "Không thể đánh dấu đã đọc");
        }
    };

    const handleMarkAsUnread = (id: number) => {
        // Note: API might not support marking as unread, so we just update local state
        // If API supports it, we should call the API here
        const notification = notifications.find((n) => n.notification_id === id);
        const wasRead = notification && notification.is_read;
        
        setNotifications(
            notifications.map((n) => (n.notification_id === id ? { ...n, is_read: false } : n))
        );
        
        // Update unread count if notification was read
        if (wasRead) {
            setUnreadCount((prev) => prev + 1);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            const notification = notifications.find((n) => n.notification_id === id);
            const wasUnread = notification && !notification.is_read;
            
            await notificationService.deleteNotification(id);
            setNotifications(notifications.filter((n) => n.notification_id !== id));
            setSelectedNotifications(selectedNotifications.filter((s) => s !== id));
            
            // Update stats
            setTotal((prev) => Math.max(0, prev - 1));
            if (wasUnread) {
                setUnreadCount((prev) => Math.max(0, prev - 1));
            }
            
            toast.success("Đã xóa thông báo");
        } catch (error: any) {
            toast.error(error?.message || "Không thể xóa thông báo");
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await notificationService.markAllAsRead();
            setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
            setUnreadCount(0);
            toast.success("Đã đánh dấu tất cả đã đọc");
        } catch (error: any) {
            toast.error(error?.message || "Không thể đánh dấu tất cả đã đọc");
        }
    };

    const handleDeleteSelected = async () => {
        try {
            // Count unread notifications in selection
            const selectedUnreadCount = notifications.filter(
                (n) => selectedNotifications.includes(n.notification_id) && !n.is_read
            ).length;
            
            // Delete all selected notifications
            await Promise.all(
                selectedNotifications.map((id) => notificationService.deleteNotification(id))
            );
            setNotifications(
                notifications.filter((n) => !selectedNotifications.includes(n.notification_id))
            );
            
            // Update stats
            const deletedCount = selectedNotifications.length;
            setTotal((prev) => Math.max(0, prev - deletedCount));
            setUnreadCount((prev) => Math.max(0, prev - selectedUnreadCount));
            
            setSelectedNotifications([]);
            toast.success(`Đã xóa ${deletedCount} thông báo`);
        } catch (error: any) {
            toast.error(error?.message || "Không thể xóa thông báo");
        }
    };

    const toggleSelectNotification = (id: number) => {
        setSelectedNotifications((prev) =>
            prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
        );
    };

    const toggleSelectAll = () => {
        if (selectedNotifications.length === filteredNotifications.length && filteredNotifications.length > 0) {
            setSelectedNotifications([]);
        } else {
            setSelectedNotifications(filteredNotifications.map((n) => n.notification_id));
        }
    };

    return (
        <AdminLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-2">
                            <Bell className="w-8 h-8" />
                            Thông báo
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            {unreadCount > 0
                                ? `Bạn có ${unreadCount} thông báo chưa đọc`
                                : "Tất cả thông báo đã được đọc"}
                        </p>
                    </div>
                    {unreadCount > 0 && (
                        <Button onClick={handleMarkAllAsRead} className="gap-2">
                            <Check className="w-4 h-4" />
                            Đánh dấu tất cả đã đọc
                        </Button>
                    )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <Card className=" border-l-4 border-l-blue-500">
                        <CardContent className="p-4">
                            <p className="text-xs text-muted-foreground">Tổng số</p>
                            <p className="text-2xl font-bold mt-1">
                                {total}
                            </p>
                        </CardContent>
                    </Card>
                    <Card className="border-l-4 border-l-red-500">
                        <CardContent className="p-4">
                            <p className="text-xs text-muted-foreground">Chưa đọc</p>
                            <p className="text-2xl font-bold mt-1 text-red-600">
                                {unreadCount}
                            </p>
                        </CardContent>
                    </Card>
                    <Card className="border-l-4 border-l-green-500">
                        <CardContent className="p-4">
                            <p className="text-xs text-muted-foreground">Đã đọc</p>
                            <p className="text-2xl font-bold mt-1">
                                {total - unreadCount}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Filters */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Filter className="w-5 h-5" />
                            Bộ lọc
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex gap-2 flex-wrap">
                            <div className="flex-1 min-w-[250px] relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    placeholder="Tìm kiếm thông báo..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                            <select
                                value={typeFilter}
                                onChange={(e) =>
                                    setTypeFilter(e.target.value as NotificationType | "all")
                                }
                                className="px-3 py-2 border rounded-md text-sm"
                            >
                                <option value="all">Tất cả loại</option>
                                {Object.entries(notificationTypeConfig).map(
                                    ([key, value]) => (
                                        <option key={key} value={key}>
                                            {value.label}
                                        </option>
                                    )
                                )}
                            </select>
                            <select
                                value={readFilter}
                                onChange={(e) =>
                                    setReadFilter(e.target.value as "all" | "unread" | "read")
                                }
                                className="px-3 py-2 border rounded-md text-sm"
                            >
                                <option value="all">Tất cả</option>
                                <option value="unread">Chưa đọc</option>
                                <option value="read">Đã đọc</option>
                            </select>
                            {(searchQuery || typeFilter !== "all" || readFilter !== "all") && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setSearchQuery("");
                                        setTypeFilter("all");
                                        setReadFilter("all");
                                    }}
                                >
                                    <RotateCcw className="w-4 h-4" />
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Bulk Actions */}
                {selectedNotifications.length > 0 && (
                    <Card className="border-blue-200 bg-blue-50">
                        <CardContent className="p-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={
                                        selectedNotifications.length ===
                                        filteredNotifications.length && filteredNotifications.length > 0
                                    }
                                    onChange={toggleSelectAll}
                                    className="w-4 h-4 rounded"
                                />
                                <span className="text-sm font-medium">
                                    Đã chọn {selectedNotifications.length} thông báo
                                </span>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setSelectedNotifications([])}
                                >
                                    Hủy chọn
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button size="sm" variant="destructive" className="gap-2">
                                            <Trash2 className="w-4 h-4" />
                                            Xóa
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogTitle>Xóa thông báo</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Bạn có chắc chắn muốn xóa {selectedNotifications.length}{" "}
                                            thông báo này? Hành động này không thể hoàn tác.
                                        </AlertDialogDescription>
                                        <div className="flex gap-2 justify-end">
                                            <AlertDialogCancel>Hủy</AlertDialogCancel>
                                            <AlertDialogAction
                                                onClick={handleDeleteSelected}
                                                className="bg-red-600 hover:bg-red-700"
                                            >
                                                Xóa
                                            </AlertDialogAction>
                                        </div>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Notifications List */}
                {loading ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground mb-4" />
                            <p className="text-muted-foreground">Đang tải thông báo...</p>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <div className="space-y-3">
                            {filteredNotifications.length === 0 ? (
                                <Card>
                                    <CardContent className="flex flex-col items-center justify-center py-12">
                                        <Bell className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
                                        <p className="text-muted-foreground">
                                            {notifications.length === 0
                                                ? "Không có thông báo nào"
                                                : "Không tìm thấy thông báo phù hợp"}
                                        </p>
                                    </CardContent>
                                </Card>
                            ) : (
                                filteredNotifications.map((notif) => {
                                return (
                                    <Card
                                        key={notif.notification_id}
                                        className={`transition ${notif.is_read ? "opacity-60" : "border-l-4 border-l-blue-500"
                                            } hover:shadow-md`}
                                    >
                                        <CardContent className="p-4">
                                            <div className="flex gap-4">
                                                {/* Checkbox */}
                                                <input
                                                    type="checkbox"
                                                    checked={selectedNotifications.includes(notif.notification_id)}
                                                    onChange={() => toggleSelectNotification(notif.notification_id)}
                                                    className="w-4 h-4 rounded mt-1"
                                                />

                                                {/* Content */}
                                                <div className="flex-1 cursor-pointer" onClick={() => {
                                                    if (!notif.is_read) {
                                                        handleMarkAsRead(notif.notification_id);
                                                    }
                                                    if (notif.link_url) {
                                                        // Normalize URL to ensure it's an absolute path
                                                        let normalizedUrl = notif.link_url.trim();
                                                        if (!normalizedUrl.startsWith('/')) {
                                                            normalizedUrl = `/${normalizedUrl}`;
                                                        }
                                                        // Remove any duplicate slashes (except at the start)
                                                        normalizedUrl = normalizedUrl.replace(/([^:]\/)\/+/g, '$1');
                                                        router.push(normalizedUrl);
                                                    }
                                                }}>
                                                    <div className="flex items-start justify-between mb-2">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <h3 className="font-semibold text-base">
                                                                {notif.title}
                                                            </h3>
                                                            <Badge
                                                                className={
                                                                    notificationTypeConfig[notif.type]?.color || "bg-gray-100 text-gray-800"
                                                                }
                                                            >
                                                                {notificationTypeConfig[notif.type]?.label || notif.type}
                                                            </Badge>
                                                            {!notif.is_read && (
                                                                <div className="w-2 h-2 rounded-full bg-blue-500" />
                                                            )}
                                                        </div>
                                                        <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                                                            {new Date(notif.created_at).toLocaleString(
                                                                "vi-VN"
                                                            )}
                                                        </span>
                                                    </div>

                                                    <p className="text-sm text-muted-foreground mb-3">
                                                        {notif.message}
                                                    </p>

                                                    {notif.link_url && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                if (!notif.is_read) {
                                                                    handleMarkAsRead(notif.notification_id);
                                                                }
                                                                // Normalize URL to ensure it's an absolute path
                                                                let normalizedUrl = notif.link_url!.trim();
                                                                if (!normalizedUrl.startsWith('/')) {
                                                                    normalizedUrl = `/${normalizedUrl}`;
                                                                }
                                                                // Remove any duplicate slashes (except at the start)
                                                                normalizedUrl = normalizedUrl.replace(/([^:]\/)\/+/g, '$1');
                                                                router.push(normalizedUrl);
                                                            }}
                                                        >
                                                            Xem chi tiết
                                                        </Button>
                                                    )}
                                                </div>

                                                {/* Actions */}
                                                <div className="flex gap-2">
                                                    {!notif.is_read && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleMarkAsRead(notif.notification_id)}
                                                            title="Đánh dấu đã đọc"
                                                        >
                                                            <Check className="w-4 h-4" />
                                                        </Button>
                                                    )}
                                                    {notif.is_read && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleMarkAsUnread(notif.notification_id)}
                                                            title="Đánh dấu chưa đọc"
                                                        >
                                                            <RotateCcw className="w-4 h-4" />
                                                        </Button>
                                                    )}
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-red-600 hover:text-red-700"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogTitle>
                                                                Xóa thông báo
                                                            </AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Bạn có chắc chắn muốn xóa thông báo này?
                                                                Hành động này không thể hoàn tác.
                                                            </AlertDialogDescription>
                                                            <div className="flex gap-2 justify-end">
                                                                <AlertDialogCancel>
                                                                    Hủy
                                                                </AlertDialogCancel>
                                                                <AlertDialogAction
                                                                    onClick={() => handleDelete(notif.notification_id)}
                                                                    className="bg-red-600 hover:bg-red-700"
                                                                >
                                                                    Xóa
                                                                </AlertDialogAction>
                                                            </div>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })
                            )}
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="mt-6">
                                <PaginationControls
                                    page={page}
                                    totalPages={totalPages}
                                    total={total}
                                    limit={limit}
                                    onPageChange={setPage}
                                    loading={loading}
                                />
                            </div>
                        )}
                    </>
                )}
            </div>
        </AdminLayout>
    );
}
