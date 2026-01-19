"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AccountLayout from "@/components/customer/AccountLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Package, Eye, ChevronLeft, Loader2, Filter, ArrowLeft } from "lucide-react";
import { Order, OrderStatus as OrderStatusType } from "@/types/order";
import { orderService } from "@/services/orderService";
import { OrderResponseDto, OrderStatus } from "@/types/api";
import { useToast } from "@/hooks/use-toast";
import { PaginationControls } from "@/components/ui/pagination-controls";

const statusConfig: Record<OrderStatusType, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDING: { label: "Đang xử lý", variant: "secondary" },
  PROCESSING: { label: "Đã xác nhận", variant: "default" },
  SHIPPING: { label: "Đang giao", variant: "default" },
  DELIVERED: { label: "Hoàn thành", variant: "default" },
  CANCELLED: { label: "Đã hủy", variant: "destructive" },
};

type FilterStatus = OrderStatusType | "ALL";

const filterOptions: { value: FilterStatus; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ xác nhận" },
  { value: "PROCESSING", label: "Đã xác nhận" },
  { value: "SHIPPING", label: "Đang giao" },
  { value: "DELIVERED", label: "Đã giao" },
  { value: "CANCELLED", label: "Đã hủy" },
];

const getStatusBadge = (status: OrderStatusType | string) => {
  const statusConfig: Record<string, { label: string; variant: "outline" | "secondary" | "destructive"; color: string }> = {
    PENDING: { label: "Chờ xác nhận", variant: "outline", color: "bg-yellow-100 text-yellow-800" },
    PROCESSING: { label: "Đang xử lý", variant: "secondary", color: "bg-indigo-100 text-indigo-800" },
    SHIPPING: { label: "Đang giao", variant: "secondary", color: "bg-indigo-100 text-indigo-800" },
    DELIVERED: { label: "Đã giao", variant: "secondary", color: "bg-green-100 text-green-800" },
    COMPLETED: { label: "Đã giao", variant: "secondary", color: "bg-green-100 text-green-800" }, // Map COMPLETED to DELIVERED
    CANCELLED: { label: "Đã hủy", variant: "destructive", color: "bg-red-100 text-red-800" },
  };

  const upperStatus = (status || "").toUpperCase();
  const config = statusConfig[upperStatus] || statusConfig.PENDING;
  return <Badge variant={config.variant} className={config.color}>{config.label}</Badge>;
};

export default function AccountOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<FilterStatus>("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 5;
  const { toast } = useToast();

  // Reset to page 1 when filter changes
  useEffect(() => {
    if (page !== 1) {
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFilter]);

  // Fetch orders when page or filter changes
  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, selectedFilter]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      // Convert OrderStatusType to OrderStatus (api) format
      const status: OrderStatus | undefined = selectedFilter === "ALL" 
        ? undefined 
        : (selectedFilter === "DELIVERED" ? "COMPLETED" : selectedFilter.toUpperCase() as OrderStatus);
      const response = await orderService.getOrders(page, limit, status);
      
      // Map OrderResponseDto[] to Order[] format
      const mappedOrders: Order[] = response.items.map((item) => {
        // Get primary image (is_primary: true) or first image
        const getProductImage = (images: any[]) => {
          if (!images || images.length === 0) return "/placeholder.svg";
          const primaryImage = images.find(img => img.is_primary);
          return primaryImage?.image_url || images[0]?.image_url || "/placeholder.svg";
        };

        return {
                  id: String(item.order_id),
                  orderNumber: item.order_code || `#${item.order_id}`,
                  userId: String(item.user_id),
                  status: (item.status === "COMPLETED" ? "DELIVERED" : item.status) as OrderStatusType,
          totalAmount: typeof item.total_amount === "string" ? parseFloat(item.total_amount) : item.total_amount,
          createdAt: item.created_at,
          updatedAt: item.updated_at,
          shippingAddress: {
            fullName: item.recipient_name,
            phone: item.phone,
            address: item.shipping_address,
            city: "",
            district: "",
            ward: "",
          },
          paymentMethod: item.payment_method,
          notes: item.note || undefined,
          items: item.items.map((orderItem) => {
            // Support nested product structure
            const productId = orderItem.product?.product_id || orderItem.product_id || orderItem.order_item_id || 0;
            const productName = orderItem.product?.product_name || orderItem.product_name || "Sản phẩm";
            const images = orderItem.product?.images || orderItem.images || [];
            const unitPrice = typeof orderItem.unitPrice === "string" ? parseFloat(orderItem.unitPrice) : orderItem.unitPrice;
            
            // Prioritize main_image from API if available, otherwise fall back to getProductImage
            const productImage = orderItem.product?.main_image || getProductImage(images);
            
            return {
              id: String(productId),
              productId: String(productId),
              productName: productName,
              quantity: orderItem.quantity,
              price: unitPrice,
              productImage: productImage,
            };
          }),
        };
      });
      
      setOrders(mappedOrders);
      setTotal(response.total);
      setTotalPages(response.totalPages);
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách đơn hàng",
        variant: "destructive",
      });
      console.error("Error fetching orders:", error);
      setOrders([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  // No need to filter client-side anymore since we filter on server
  const filteredOrders = orders;

  return (
    <AccountLayout>
      <div className="p-3 md:p-6 lg:p-8">
        <div className="flex items-center gap-2 md:gap-3 mb-4 md:mb-6 lg:hidden">
          <button
            onClick={() => router.push("/account")}
            className="hover:bg-red-500 hover:text-white p-2 rounded-lg transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
          </button>
          <h2 className="text-lg md:text-xl font-semibold text-foreground">
            Đơn hàng của tôi
          </h2>
        </div>

        <h2 className="hidden lg:block text-2xl font-semibold mb-6 text-foreground">
          Đơn hàng của tôi
        </h2>

        {/* Filter Section */}
        <div className="mb-4 md:mb-6">
          <div className="flex items-center gap-2 mb-3 md:mb-4">
            <Filter className="w-4 h-4 md:w-5 md:h-5 text-muted-foreground shrink-0" />
            <h3 className="text-sm md:text-base font-medium text-foreground">Lọc theo trạng thái</h3>
          </div>
          <Select
            value={selectedFilter}
            onValueChange={(value) => setSelectedFilter(value as FilterStatus)}
          >
            <SelectTrigger className="w-full md:w-[250px]">
              <SelectValue placeholder="Chọn trạng thái" />
            </SelectTrigger>
            <SelectContent>
              {filterOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3 md:space-y-4">
          {loading ? (
            <Card className="p-8 md:p-12 text-center">
              <Loader2 className="w-10 h-10 md:w-12 md:h-12 mx-auto mb-4 text-muted-foreground animate-spin" />
              <p className="text-sm md:text-base text-muted-foreground">Đang tải đơn hàng...</p>
            </Card>
          ) : filteredOrders.length === 0 ? (
            <Card className="p-8 md:p-12 text-center">
              <Package className="w-10 h-10 md:w-12 md:h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm md:text-base text-muted-foreground mb-4">
                {selectedFilter === "ALL" 
                  ? "Chưa có đơn hàng nào"
                  : `Không có đơn hàng với trạng thái "${filterOptions.find(opt => opt.value === selectedFilter)?.label}"`}
              </p>
              {selectedFilter !== "ALL" && (
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedFilter("ALL")}
                  className="mb-4"
                >
                  Xem tất cả đơn hàng
                </Button>
              )}
              {selectedFilter === "ALL" && (
                <Button asChild className="bg-accent hover:bg-accent/90">
                  <Link href="/">Bắt đầu mua sắm</Link>
                </Button>
              )}
            </Card>
          ) : (
            filteredOrders.map((order) => (
              <Card key={order.id} className="p-4 md:p-6">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 md:gap-4 mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-2">
                      <h3 className="font-semibold text-base md:text-lg truncate">
                        Đơn hàng {order.orderNumber}
                      </h3>
                      {getStatusBadge(order.status)}
                    </div>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      Đặt ngày: {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <Button 
                    asChild 
                    variant="outline" 
                    size="sm"
                    className="w-full md:w-auto md:gap-2 shrink-0"
                  >
                    <Link href={`/account/orders/${order.id}`}>
                      <Eye className="w-4 h-4" />
                      <span className="md:inline">Xem chi tiết</span>
                    </Link>
                  </Button>
                </div>

                {/* Order Items */}
                <div className="space-y-2 md:space-y-3 mb-4">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex gap-3 md:gap-4">
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="w-16 h-16 md:w-20 md:h-20 object-cover rounded-md border shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm md:text-base line-clamp-2 mb-1">
                          {item.productName}
                        </h4>
                        <p className="text-xs md:text-sm text-muted-foreground mb-1">
                          Số lượng: {item.quantity}
                        </p>
                        <p className="text-sm md:text-base font-medium text-accent">
                          {formatPrice(item.price)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total Amount */}
                <div className="border-t pt-3 md:pt-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs md:text-sm text-muted-foreground">Tổng tiền</p>
                    <p className="text-lg md:text-xl font-bold text-accent">
                      {formatPrice(order.totalAmount)}
                    </p>
                  </div>
                </div>
              </Card>
            ))
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6">
              <PaginationControls
                page={page}
                totalPages={totalPages}
                total={total}
                limit={limit}
                onPageChange={(newPage) => setPage(newPage)}
                loading={loading}
              />
            </div>
          )}
        </div>
      </div>
    </AccountLayout>
  );
}
