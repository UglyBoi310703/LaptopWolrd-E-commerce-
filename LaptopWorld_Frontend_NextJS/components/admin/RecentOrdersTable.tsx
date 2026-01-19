"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, Loader2 } from "lucide-react";
import { orderService } from "@/services/orderService";
import { OrderResponseDto, OrderStatus } from "@/types/api";

interface RecentOrder {
  id: string;
  customer: string;
  products: string;
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  date: string;
  orderId: number;
}

const statusConfig = {
  pending: { label: "Chờ xử lý", variant: "outline",color: "bg-yellow-100 text-yellow-800"  },
  processing: { label: "Đang xử lý", variant: "secondary",color: "bg-blue-100 text-blue-800"  },
  shipped: { label: "Đang giao", variant: "default",color: "bg-indigo-100 text-indigo-800"  },
  delivered: { label: "Đã giao", variant: "default",color: "bg-green-100 text-green-800"  },
  cancelled: { label: "Đã hủy", variant: "destructive",color: "bg-red-100 text-red-800"  },
};

const mapApiStatusToComponentStatus = (apiStatus: OrderStatus): 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' => {
  const statusMap: Record<OrderStatus, 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'> = {
    'PENDING': 'pending',
    'PROCESSING': 'processing',
    'SHIPPING': 'shipped',
    'COMPLETED': 'delivered',
    'CANCELLED': 'cancelled',
  };
  return statusMap[apiStatus] || 'pending';
};

export const RecentOrdersTable = () => {
  const router = useRouter();
  const [orders, setOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await orderService.getAllOrders({
          page: 1,
          limit: 5,
        });

        console.log("Recent orders response:", response);

        // Handle different response structures - support both response.items and response.data.items
        const ordersData = response.items || response.data?.items || [];
        
        if (!Array.isArray(ordersData)) {
          console.warn("Orders data is not an array:", ordersData);
          setOrders([]);
          return;
        }

        // Transform OrderResponseDto[] to RecentOrder[]
        const transformedOrders: RecentOrder[] = ordersData.map((order: OrderResponseDto) => {
          // Extract product names from order items - handle missing items array
          const items = order.items || [];
          const productNames = items
            .map(item => item.product?.product_name || item.product_name || 'Sản phẩm không xác định')
            .slice(0, 3) // Limit to first 3 products
            .join(', ');
          
          const moreProductsCount = items.length - 3;
          const productsText = moreProductsCount > 0 
            ? `${productNames} và ${moreProductsCount} sản phẩm khác`
            : productNames || 'Không có sản phẩm';

          return {
            id: order.order_code || `#${order.order_id}`,
            customer: order.recipient_name || 'Không có tên',
            products: productsText,
            total: typeof order.total_amount === 'string' ? parseFloat(order.total_amount) : order.total_amount,
            status: mapApiStatusToComponentStatus(order.status),
            date: new Date(order.created_at).toLocaleDateString('vi-VN'),
            orderId: order.order_id,
          };
        });

        setOrders(transformedOrders);
      } catch (err: any) {
        console.error('Error fetching recent orders:', err);
        setError(err.message || 'Không thể tải dữ liệu đơn hàng');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const handleViewOrder = (orderId: number) => {
    router.push(`/admin/orders/${orderId}`);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg md:text-xl">Đơn hàng gần đây</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-accent" />
            <p className="text-muted-foreground">Đang tải dữ liệu...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg md:text-xl">Đơn hàng gần đây</CardTitle>
        </CardHeader>
        <CardContent className="py-12">
          <p className="text-center text-destructive">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (orders.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg md:text-xl">Đơn hàng gần đây</CardTitle>
        </CardHeader>
        <CardContent className="py-12">
          <p className="text-center text-muted-foreground">Chưa có đơn hàng nào</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg md:text-xl">Đơn hàng gần đây</CardTitle>
      </CardHeader>
      <CardContent className="p-0 md:p-6 md:pt-0">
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
                  Sản phẩm
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Tổng tiền
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Trạng thái
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Ngày
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4 font-medium">{order.id}</td>
                  <td className="py-3 px-4">{order.customer}</td>
                  <td className="py-3 px-4 text-sm text-muted-foreground max-w-xs truncate">
                    {order.products}
                  </td>
                  <td className="py-3 px-4 font-semibold">{formatCurrency(order.total)}</td>
                  <td className="py-3 px-4">
                    <Badge variant={statusConfig[order.status].variant as "outline" | "secondary" | "default" | "destructive"} className={statusConfig[order.status].color}>
                      {statusConfig[order.status].label}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground">{order.date}</td>
                  <td className="py-3 px-4 text-right">
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => handleViewOrder(order.orderId)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3 p-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="border rounded-lg p-4 space-y-3 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-base">{order.id}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">{order.customer}</p>
                </div>
                <Badge variant={statusConfig[order.status].variant as "outline" | "secondary" | "default" | "destructive"} className={statusConfig[order.status].color}>
                  {statusConfig[order.status].label}
                </Badge>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground line-clamp-2">{order.products}</p>
                <p className="text-base font-bold text-accent">{formatCurrency(order.total)}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-xs text-muted-foreground">{order.date}</span>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => handleViewOrder(order.orderId)}
                >
                  <Eye className="w-4 h-4 mr-1" />
                  Chi tiết
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
