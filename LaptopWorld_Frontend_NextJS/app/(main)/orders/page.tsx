"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import { AuthGuard } from "@/components/AuthGuard";
import { orderService } from "@/services/orderService";
import { Order, OrderStatus } from "@/types/order";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Package, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { OrderResponseDto } from "@/types/api";

function OrdersContent() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await orderService.getOrders(1, 50); // Get up to 50 orders
      
      // Map OrderResponseDto[] to Order[] format
      const mappedOrders: Order[] = response.data.map((item) => {
        const mapApiStatusToOrderStatus = (status: string): OrderStatus => {
          const upperStatus = status.toUpperCase();
          if (upperStatus === "COMPLETED") return "DELIVERED";
          if (["PENDING", "PROCESSING", "SHIPPING", "DELIVERED", "CANCELLED"].includes(upperStatus)) {
            return upperStatus as OrderStatus;
          }
          return "PENDING";
        };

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
          status: mapApiStatusToOrderStatus(item.status),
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
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách đơn hàng",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: OrderStatus | string) => {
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatCurrency = (amount: number | string) => {
    const numAmount = typeof amount === "string" ? parseFloat(amount) : amount;
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(numAmount);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Đơn hàng của tôi</h1>
          <div className="text-sm text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Trang chủ</Link> / <span className="text-foreground">Đơn hàng</span>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Đang tải...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12 bg-background rounded-lg border">
            <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Chưa có đơn hàng nào</h2>
            <p className="text-muted-foreground mb-6">
              Bạn chưa có đơn hàng nào. Hãy mua sắm ngay!
            </p>
            <Link href="/">
              <Button>Mua sắm ngay</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-background rounded-lg border p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-lg">
                        Đơn hàng {order.orderNumber}
                      </h3>
                      {getStatusBadge(order.status)}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Đặt ngày: {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground mb-1">Tổng tiền</p>
                    <p className="text-xl font-bold text-primary">
                      {formatCurrency(order.totalAmount)}
                    </p>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="space-y-3 mb-4">
                    {order.items.slice(0, 2).map((item) => (
                      <div key={item.id} className="flex items-center gap-3">
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="w-16 h-16 object-cover rounded"
                        />
                        <div className="flex-1">
                          <p className="font-medium">{item.productName}</p>
                          <p className="text-sm text-muted-foreground">
                            Số lượng: {item.quantity}
                          </p>
                        </div>
                        <p className="font-semibold">
                          {formatCurrency(item.price * item.quantity)}
                        </p>
                      </div>
                    ))}
                    {order.items.length > 2 && (
                      <p className="text-sm text-muted-foreground text-center">
                        Và {order.items.length - 2} sản phẩm khác
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Link href={`/orders/${order.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4 mr-2" />
                        Xem chi tiết
                      </Button>
                    </Link>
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

export default function OrdersPage() {
  return (
    <AuthGuard requiredRole="CUSTOMER">
      <OrdersContent />
    </AuthGuard>
  );
}
