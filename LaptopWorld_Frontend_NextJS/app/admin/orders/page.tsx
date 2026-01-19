"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ChevronDown, Eye, Filter, Loader2, Search } from "lucide-react";
import { orderService } from "@/services/orderService";
import { OrderResponseDto, OrderStatus, PaymentStatus } from "@/types/api";
import { toast } from "sonner";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";


type OrderStatusFilter = OrderStatus | "all";

interface StatusConfig {
    label: string;
    variant: "outline" | "secondary" | "default" | "destructive";
    color: string;
}

const statusConfig: Record<OrderStatus, StatusConfig> = {
    PENDING: { label: "Chờ xử lý", variant: "outline", color: "bg-yellow-100 text-yellow-800" },
    PROCESSING: { label: "Đã xác nhận", variant: "secondary", color: "bg-blue-100 text-blue-800" },
    SHIPPING: { label: "Đang giao", variant: "default", color: "bg-indigo-100 text-indigo-800" },
    COMPLETED: { label: "Đã giao", variant: "default", color: "bg-green-100 text-green-800" },
    CANCELLED: { label: "Đã hủy", variant: "destructive", color: "bg-red-100 text-red-800" },
};

const paymentStatusConfig: Record<
    PaymentStatus | "pending" | "success" | "failed" | "refunded" | string,
    { label: string; color: string }
> = {
    pending: { label: "Chưa thanh toán", color: "text-yellow-700" },
    success: { label: "Đã thanh toán", color: "text-green-600" },
    failed: { label: "Thanh toán thất bại", color: "text-red-600" },
    refunded: { label: "Đã hoàn tiền", color: "text-blue-600" },
};

export default function AdminOrders() {
    const authorized = useRequireRole("ADMIN");
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>("all");
    const [orders, setOrders] = useState<OrderResponseDto[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const limit = 10;

    const statusMap: Record<string, OrderStatus> = {
        "PENDING": "PENDING",
        "PROCESSING": "PROCESSING",
        "SHIPPING": "SHIPPING",
        "COMPLETED": "COMPLETED",
        "CANCELLED": "CANCELLED",
    };
    
    const normalizeStatus = (status?: string): OrderStatus => {
        if (!status) return "PENDING";
        return statusMap[status.toUpperCase() as keyof typeof statusMap] || "PENDING";
    };

    // Reset page to 1 when filters change
    useEffect(() => {
        if (authorized) {
            setPage(1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authorized, statusFilter]);

    // Load orders when page or filters change
    useEffect(() => {
        if (!authorized) return;
        
        const fetchOrders = async () => {
            setLoading(true);
            try {
                const response = await orderService.getAllOrders({
                    status: statusFilter === "all" ? undefined : (statusFilter as OrderStatus),
                    page,
                    limit,
                });

                // Handle different response structures
                const items = response.items || response.data?.items || [];
                const totalCount = response.total || response.data?.total || 0;
                const totalPagesCount = response.totalPages || response.data?.totalPages || 1;

                setOrders(items);
                setTotal(totalCount);
                setTotalPages(totalPagesCount);
            } catch (err: any) {
                console.error("Failed to load orders", err);
                toast.error(err?.message || "Không thể tải đơn hàng");
                setOrders([]);
            } finally {
                setLoading(false);
            }
        };
        fetchOrders();
    }, [authorized, statusFilter, page]);

    const filteredOrders = useMemo(() => {
        return orders.filter((order) => {
            const status = normalizeStatus(order.status);
            const matchesStatus = statusFilter === "all" || status === statusFilter;
            const orderCode = `ORD-${String(order.order_id || "").padStart(6, "0")}`;
            const matchesSearch =
                orderCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (order.recipient_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                (order.shipping_address || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                (order.phone || "").includes(searchQuery);

            return matchesStatus && matchesSearch;
        });
    }, [orders, searchQuery, statusFilter]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(amount);
    };

    const formatDate = (dateString: string | undefined) => {
        if (!dateString) return "";
        return new Date(dateString).toLocaleDateString("vi-VN", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const statusCounts = useMemo(() => {
        return {
            total: orders.length,
            pending: orders.filter((o) => normalizeStatus(o.status) === "PENDING").length,
            processing: orders.filter((o) => normalizeStatus(o.status) === "PROCESSING").length,
            shipping: orders.filter((o) => normalizeStatus(o.status) === "SHIPPING").length,
            completed: orders.filter((o) => normalizeStatus(o.status) === "COMPLETED").length,
            cancelled: orders.filter((o) => normalizeStatus(o.status) === "CANCELLED").length,
        };
    }, [orders]);
    
    if (!authorized) return null;

    return (
        <AdminLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                            Quản lý đơn hàng
                        </h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Quản lý tất cả đơn hàng của cửa hàng
                        </p>
                    </div>
                </div>

                {/* Stats Cards */}
           

                {/* Search and Filters */}
                <Card>
    <CardContent className="p-4 md:p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4">
            {/* Search */}
            <div className="md:col-span-8 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                    placeholder="Tìm kiếm mã đơn, khách hàng, địa chỉ hoặc SĐT..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-11"
                />
            </div>

            {/* Status Filter */}
            <div className="md:col-span-3">
                <Select
                    value={statusFilter}
                    onValueChange={(value) => setStatusFilter(value as OrderStatusFilter)}
                >
                    <SelectTrigger className="h-11">
                        <SelectValue placeholder="Trạng thái đơn hàng" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Tất cả đơn hàng</SelectItem>
                        <SelectItem value="PENDING">Chờ xử lý</SelectItem>
                        <SelectItem value="PROCESSING">Đã xác nhận</SelectItem>
                        <SelectItem value="SHIPPING">Đang giao</SelectItem>
                        <SelectItem value="COMPLETED">Đã giao</SelectItem>
                        <SelectItem value="CANCELLED">Đã hủy</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Clear Filters */}
            <div className="md:col-span-1">
                <Button
                    variant="outline"
                    className="w-full h-11"
                    onClick={() => {
                        setSearchQuery("");
                        setStatusFilter("all");
                        setPage(1); // Reset về trang 1 khi xóa filter
                    }}
                >
                    <Filter className="w-4 h-4 md:mr-0 mr-2" />
                    <span className="md:hidden">Xóa bộ lọc</span>
                </Button>
            </div>
        </div>

        {/* Results count */}
        <div className="mt-4 text-sm text-muted-foreground">
            {searchQuery ? (
                <>
                    Hiển thị{" "}
                    <span className="font-semibold text-foreground">
                        {filteredOrders.length}
                    </span>{" "}
                    đơn hàng phù hợp
                    {total > 0 && ` trong tổng số ${total} đơn hàng`}
                </>
            ) : (
                <>
                    Hiển thị{" "}
                    <span className="font-semibold text-foreground">
                        {orders.length}
                    </span>{" "}
                    đơn hàng
                    {total > 0 && ` trong tổng số ${total}`}
                </>
            )}
        </div>
    </CardContent>
</Card>

                {/* Orders Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Danh sách đơn hàng</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 md:p-6 md:pt-0">
                        {loading && (
                            <div className="flex items-center justify-center py-10 text-muted-foreground">
                                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                Đang tải đơn hàng...
                            </div>
                        )}

                        {!loading && filteredOrders.length === 0 && (
                            <div className="text-center py-8 text-muted-foreground">
                                Không tìm thấy đơn hàng nào
                            </div>
                        )}

                        {!loading && filteredOrders.length > 0 && (
                            <>
                                {/* Desktop Table View */}
                                <div className="hidden md:block overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b">
                                                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                                                    Mã đơn
                                                </th>
                                                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                                                    Khách hàng
                                                </th>
                                                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                                                    SĐT
                                                </th>
                                                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                                                    Tổng tiền
                                                </th>
                                                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                                                    Phương thức thanh toán
                                                </th>
                                                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                                                    Trạng thái thanh toán
                                                </th>
                                                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                                                    Trạng thái Order
                                                </th>
                                                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                                                    Thời gian tạo
                                                </th>
                                                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                                                    Thao tác
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredOrders.map((order) => {
                                             
                                                const status = normalizeStatus(order.status);
                                                const paymentStatus = (order.payment?.status?.toLowerCase() as PaymentStatus) || "PENDING";
                                                const paymentCfg = paymentStatusConfig[paymentStatus] || {
                                                    label: paymentStatus === "PENDING" ? "Chưa thanh toán" : paymentStatus === "SUCCESS" ? "Đã thanh toán" : paymentStatus === "FAILED" ? "Thanh toán thất bại" : paymentStatus === "REFUNDED" ? "Đã hoàn lại" : "Chưa cập nhật",
                                                    color: paymentStatus === "PENDING" ? "text-yellow-700" : paymentStatus === "SUCCESS" ? "text-green-600" : paymentStatus === "FAILED" ? "text-red-600" : paymentStatus === "REFUNDED" ? "text-blue-600" : "text-muted-foreground",
                                                };

                                                return (
                                                    <tr
                                                        key={order.order_id}
                                                        className="border-b hover:bg-muted/50 transition-colors"
                                                    >
                                                        <td className="py-3 px-4 font-semibold text-sm">
                                                            {order.order_code}
                                                        </td>
                                                        <td className="py-3 px-4">
                                                            <div className="flex flex-col">
                                                                <span className="font-medium text-sm">{order.recipient_name || "Khách lẻ"}</span>
                                                                <span className="text-xs text-muted-foreground">
                                                                    {order.shipping_address || "—"}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="py-3 px-4 text-sm">{order.phone || "—"}</td>
                                                        <td className="py-3 px-4 font-semibold text-right text-sm">
                                                            {formatCurrency(Number(order.total_amount) || 0)}
                                                        </td>
                                                        <td className="py-3 px-4">
                                                            <span className="text-sm">
                                                                {order.payment_method === "COD" ? "COD" : order.payment_method === "VNPAY" ? "VNPay" : order.payment_method === "MOMO" ? "MoMo" : "—"}
                                                            </span>
                                                        </td>
                                                        <td className="py-3 px-4">
                                                            <span className={`text-sm font-medium ${paymentCfg.color}`}>
                                                                {paymentCfg.label}
                                                            </span>
                                                        </td>
                                                        <td className="py-3 px-4">
                                                            <Badge variant={statusConfig[status].variant} className={statusConfig[status].color}>
                                                                {statusConfig[status].label}
                                                            </Badge>
                                                        </td>
                                                        <td className="py-3 px-4 text-sm text-muted-foreground">
                                                            {formatDate(order.created_at)}
                                                        </td>
                                                        <td className="py-3 px-4 text-right">
                                                            {status === "PENDING" && (
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => router.push(`/admin/orders/${order.order_id}`)}
                                                                >
                                                                    Xác nhận đơn
                                                                </Button>
                                                            )}
                                                            {status === "PROCESSING" && (
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => router.push(`/admin/orders/${order.order_id}`)}
                                                                >
                                                                    Xử lý đơn
                                                                </Button>
                                                            )}
                                                            {status === "SHIPPING" && (
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => router.push(`/admin/orders/${order.order_id}`)}
                                                                >
                                                                    Xử lý giao hàng
                                                                </Button>
                                                            )}
                                                            {(status === "COMPLETED" || status === "CANCELLED") && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    onClick={() => router.push(`/admin/orders/${order.order_id}`)}
                                                                >
                                                                    <Eye className="w-4 h-4 mr-1" />
                                                                    Xem
                                                                </Button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Mobile Card View */}
                                <div className="md:hidden space-y-3 p-4">
                                    {filteredOrders.map((order) => {
                                        const orderCode = `ORD-${String(order.order_id || "").padStart(6, "0")}`;
                                        const status = normalizeStatus(order.status);
                                        const paymentStatus = (order.payment?.status?.toLowerCase() as PaymentStatus) || "pending";
                                        const paymentCfg = paymentStatusConfig[paymentStatus] || {
                                            label: "Chưa cập nhật",
                                            color: "text-muted-foreground",
                                        };

                                        return (
                                            <div
                                                key={order.order_id}
                                                className="border rounded-lg p-4 space-y-3 hover:shadow-md transition-shadow"
                                            >
                                                <div className="flex items-start justify-between">
                                                    <div>
                                                        <p className="font-semibold text-base">{orderCode}</p>
                                                        <p className="text-sm text-muted-foreground mt-0.5">
                                                            {order.recipient_name || "Khách lẻ"}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">{order.phone || "—"}</p>
                                                    </div>
                                                    <Badge variant={statusConfig[status].variant}
                                                    className={statusConfig[status].color}
                                                    >
                                                        {statusConfig[status].label}
                                                            
                                                    </Badge>
                                                </div>

                                                <div className="space-y-1">
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-sm text-muted-foreground">Phương thức:</span>
                                                        <span className="text-sm font-medium">
                                                            {order.payment_method === "COD" ? "COD" : order.payment_method === "VNPAY" ? "VNPay" : order.payment_method === "MOMO" ? "MoMo" : "—"}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-sm text-muted-foreground">Thanh toán:</span>
                                                        <span className={`text-sm font-medium ${paymentCfg.color}`}>
                                                            {paymentCfg.label}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-sm text-muted-foreground">Tổng tiền:</span>
                                                        <span className="font-bold text-accent">
                                                            {formatCurrency(Number(order.total_amount) || 0)}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between pt-2 border-t">
                                                    <span className="text-xs text-muted-foreground">
                                                        {formatDate(order.created_at)}
                                                    </span>
                                                    {status === "PENDING" && (
                                                        <Button
                                                            size="sm"
                                                            onClick={() => router.push(`/admin/orders/${order.order_id}`)}
                                                        >
                                                            Xác nhận đơn
                                                        </Button>
                                                    )}
                                                    {status === "PROCESSING" && (
                                                        <Button
                                                            size="sm"
                                                            onClick={() => router.push(`/admin/orders/${order.order_id}`)}
                                                        >
                                                            Xử lý đơn
                                                        </Button>
                                                    )}
                                                    {status === "SHIPPING" && (
                                                        <Button
                                                            size="sm"
                                                            onClick={() => router.push(`/admin/orders/${order.order_id}`)}
                                                        >
                                                            Xử lý giao hàng
                                                        </Button>
                                                    )}
                                                    {(status === "COMPLETED" || status === "CANCELLED") && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => router.push(`/admin/orders/${order.order_id}`)}
                                                        >
                                                            <Eye className="w-4 h-4 mr-1" />
                                                            Xem
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                          {/* Pagination */}
                {!loading && total > 0 && (
                   
                   <PaginationControls
                       page={page}
                       totalPages={totalPages}
                       total={total}
                       limit={limit}
                       onPageChange={setPage}
                       loading={loading}
                   />
          
       )}
                    </CardContent>
                </Card>

              
            </div>
        </AdminLayout>
    );
}
