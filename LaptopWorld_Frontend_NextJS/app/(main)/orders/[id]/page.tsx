"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import { AuthGuard } from "@/components/AuthGuard";
import { orderService } from "@/services/orderService";
import { reviewService } from "@/services/reviewService";
import { OrderResponseDto, OrderStatus, PaymentStatus, ReviewResponseDto } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Package,
  MapPin,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  PackageCheck
} from "lucide-react";
import { Star } from "lucide-react";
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
import { useAuth } from "@/contexts/AuthContext";

function OrderDetailContent() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [order, setOrder] = useState<OrderResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user, isLoggedIn } = useAuth();
  const [reviewStates, setReviewStates] = useState<Record<number, {
    review?: ReviewResponseDto;
    submitting: boolean;
    loading: boolean;
    showForm?: boolean;
  }>>({});

  const canReviewStatus = (status?: string) => {
    const normalized = (status || "").toUpperCase();
    return normalized === "COMPLETED" || normalized === "DELIVERED";
  };

  useEffect(() => {
    if (id) {
      fetchOrder(id);
    }
  }, [id]);

  useEffect(() => {
    if (order && user && canReviewStatus(order.status)) {
      initReviewsForItems(order);
    }
  }, [order, user]);

  const fetchOrder = async (orderId: string) => {
    try {
      setLoading(true);
      const data = await orderService.getOrderDetails(Number(orderId));
      setOrder(data);
      if (user && canReviewStatus(data.status)) {
        initReviewsForItems(data);
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể tải thông tin đơn hàng",
        variant: "destructive",
      });
      router.push("/orders");
    } finally {
      setLoading(false);
    }
  };

  const initReviewsForItems = async (currentOrder: OrderResponseDto) => {
    if (!user) return;
    const productIds = currentOrder.items
      .map((item, index) => item.product?.product_id || item.product_id || item.order_item_id || index)
      .filter((id): id is number => typeof id === "number");

    const initialState: Record<number, {
      review?: ReviewResponseDto;
      submitting: boolean;
      loading: boolean;
      showForm?: boolean;
    }> = {};

    productIds.forEach((pid) => {
      initialState[pid] = {
        review: null,
        submitting: false,
        loading: true,
        showForm: false,
      };
    });

    setReviewStates(initialState);

    try {
      const res = await reviewService.getOrderReviews(currentOrder.order_id, { page: 1, limit: 100 });
      const items = res.items ?? [];

      const nextState: typeof initialState = { ...initialState };

      productIds.forEach((pid) => {
        const myReview = items.find((r) => r.product_id === pid);
        nextState[pid] = {
          ...nextState[pid],
          review: myReview,
          loading: false,
          showForm: !!myReview,
        };
      });

      setReviewStates(nextState);
    } catch {
      // fallback: mark loading false
      const nextState: typeof initialState = { ...initialState };
      productIds.forEach((pid) => {
        nextState[pid] = { ...nextState[pid], loading: false };
      });
      setReviewStates(nextState);
    }
  };

  const handleCancelOrder = async () => {
    if (!order) return;

    try {
      await orderService.updateOrderStatus(order.order_id, { status: "CANCELLED" });
      toast({
        title: "Thành công",
        description: "Đã hủy đơn hàng",
      });
      fetchOrder(String(order.order_id));
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể hủy đơn hàng",
        variant: "destructive",
      });
    }
  };

  const handleSubmitReview = async (productId: number) => {
    if (!order) return;
    if (!isLoggedIn || !user) {
      toast({
        title: "Vui lòng đăng nhập",
        description: "Bạn cần đăng nhập để gửi đánh giá",
        variant: "destructive",
      });
      return;
    }

    const currentState = reviewStates[productId];

    setReviewStates((prev) => ({
      ...prev,
      [productId]: { ...(prev[productId] || { review: null, loading: false }), submitting: true },
    }));

    try {
      let response: ReviewResponseDto;
      if (currentState?.review) {
        response = await reviewService.updateReview(currentState.review.review_id, { rating: currentState.review.rating, comment: currentState.review.comment });
        toast({
          title: "Đã cập nhật đánh giá",
        });
      } else {
        response = await reviewService.addReview({
          product_id: productId,
          order_id: order.order_id,
          rating: currentState.review.rating,
          comment: currentState.review.comment,
        });
        toast({
          title: "Đã gửi đánh giá",
        });
      }

      if (response.flagged || response.is_visible === false) {
        toast({
          title: "Đánh giá cần kiểm duyệt thêm",
          description: "Nội dung đang được xét duyệt, tạm thời chưa hiển thị.",
        });
      }

      setReviewStates((prev) => ({
        ...prev,
        [productId]: {
          ...(prev[productId] || { review: null, loading: false }),
          review: response,
          submitting: false,
        },
      }));
    } catch (error: any) {
      toast({
        title: "Không thể gửi đánh giá",
        description: error?.message || "Vui lòng thử lại",
        variant: "destructive",
      });
      setReviewStates((prev) => ({
        ...prev,
        [productId]: { ...(prev[productId] || { review: null, loading: false }), submitting: false },
      }));
    }
  };

  const getStatusConfig = (status: OrderStatus) => {
    const configs: Record<OrderStatus, { label: string; icon: any; color: string; bgColor: string; description?: string }> = {
      PENDING: {
        label: "Chờ xác nhận",
        icon: Clock,
        color: "text-yellow-500",
        bgColor: "bg-yellow-50 dark:bg-yellow-950/20",
        description: "Đơn hàng đang chờ xác nhận"
      },
      PROCESSING: {
        label: "Đang xử lý",
        icon: Package,
        color: "text-purple-500",
        bgColor: "bg-purple-50 dark:bg-purple-950/20",
        description: "Đơn hàng đang được xử lý"
      },
      SHIPPING: {
        label: "Đang giao",
        icon: Truck,
        color: "text-orange-500",
        bgColor: "bg-orange-50 dark:bg-orange-950/20",
        description: "Đơn hàng đang được vận chuyển"
      },
      COMPLETED: {
        label: "Đã giao",
        icon: PackageCheck,
        color: "text-green-500",
        bgColor: "bg-green-50 dark:bg-green-950/20",
        description: "Đơn hàng đã được giao thành công"
      },
      CANCELLED: {
        label: "Đã hủy",
        icon: XCircle,
        color: "text-red-500",
        bgColor: "bg-red-50 dark:bg-red-950/20",
        description: "Đơn hàng đã bị hủy"
      },
    };
    return configs[status];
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

  const canCancelOrder = order?.status === "PENDING" || order?.status === "PROCESSING";
  
  const getPaymentStatusConfig = (status?: string) => {
    const statusUpper = status?.toUpperCase();
    if (statusUpper === "SUCCESS") {
      return { label: "Đã thanh toán", color: "text-green-600" };
    } else if (statusUpper === "FAILED") {
      return { label: "Thanh toán thất bại", color: "text-red-600" };
    } else if (statusUpper === "REFUNDED") {
      return { label: "Đã hoàn lại", color: "text-blue-600" };
    }
    return { label: "Chưa thanh toán", color: "text-yellow-600" };
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
          <div className="text-center py-12">
            <p className="text-muted-foreground">Đang tải...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!order) {
    return null;
  }

  const statusConfig = getStatusConfig(order.status);
  const StatusIcon = statusConfig.icon;
  const canReview = canReviewStatus(order.status);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                Đơn hàng #{order.order_id}
              </h1>
              <p className="text-muted-foreground">
                Đặt ngày: {formatDate(order.created_at)}
              </p>
            </div>
            {canCancelOrder && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">Hủy đơn hàng</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Xác nhận hủy đơn hàng</AlertDialogTitle>
                    <AlertDialogDescription>
                      Bạn có chắc chắn muốn hủy đơn hàng này? Hành động này không thể hoàn tác.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Không</AlertDialogCancel>
                    <AlertDialogAction onClick={handleCancelOrder}>
                      Có, hủy đơn
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Current Status */}
            <div className="bg-background rounded-lg border p-6">
              <h2 className="text-xl font-semibold mb-4">Trạng thái đơn hàng</h2>
              <div className="flex items-center gap-3">
                <div className={`${statusConfig.bgColor} ${statusConfig.color} p-3 rounded-full`}>
                  <StatusIcon className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-semibold">{statusConfig.label}</p>
                  <p className="text-sm text-muted-foreground">{statusConfig.description}</p>
                </div>
              </div>
            </div>

            {/* Products */}
            <div className="bg-background rounded-lg border p-6">
              <h2 className="text-xl font-semibold mb-6">Sản phẩm</h2>

              <div className="space-y-4">
                {order.items.map((item, index) => {
                  // Support both old structure (flat) and new structure (nested product)
                  const productName = item.product?.product_name || item.product_name || "Sản phẩm";
                  const productId = item.product?.product_id || item.product_id || item.order_item_id || index;
                  const images = item.product?.images || item.images || [];
                  const unitPrice = typeof item.unitPrice === "string" ? parseFloat(item.unitPrice) : item.unitPrice;
                  const reviewState = reviewStates[productId] || {
                    review: null,
                    submitting: false,
                    loading: false,
                    showForm: false,
                  };
                  
                  return (
                    <div key={productId} className="pb-4 border-b last:border-0">
                      <div className="flex gap-4">
                        <div className="w-20 h-20 bg-muted rounded flex items-center justify-center flex-shrink-0">
                          {images && images[0] ? (
                            <img
                              src={images[0].image_url}
                              alt={productName}
                              className="w-full h-full object-cover rounded"
                            />
                          ) : (
                            <Package className="w-6 h-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold mb-1">{productName}</h3>
                          <p className="text-sm text-muted-foreground">
                            Số lượng: {item.quantity}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Đơn giá: {formatCurrency(unitPrice)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">
                            {formatCurrency(unitPrice * item.quantity)}
                          </p>
                        </div>
                      </div>

                      {canReview && (
                        <div className="mt-3 bg-muted/30 rounded-lg p-3 space-y-2">
                          {!reviewState.review && !reviewState.showForm ? (
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-sm text-muted-foreground">
                                Bạn chưa đánh giá sản phẩm này
                              </p>
                              <Button
                                size="sm"
                                onClick={() =>
                                  setReviewStates((prev) => ({
                                    ...prev,
                                    [productId]: {
                                      ...(prev[productId] || { review: null, submitting: false, loading: false }),
                                      showForm: true,
                                    },
                                  }))
                                }
                              >
                                Đánh giá ngay
                              </Button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2">
                                {[...Array(5)].map((_, starIdx) => {
                                  const value = starIdx + 1;
                                  return (
                                    <button
                                      key={value}
                                      type="button"
                                      className="focus:outline-none"
                                      onClick={() =>
                                        setReviewStates((prev) => ({
                                          ...prev,
                                          [productId]: {
                                            ...(prev[productId] || { review: null, submitting: false, loading: false }),
                                            rating: value,
                                            showForm: true,
                                          },
                                        }))
                                      }
                                      disabled={reviewState.loading}
                                    >
                                      <Star
                                        className={`w-5 h-5 ${
                                          value <= (reviewState.review?.rating || 0) ? "text-yellow-400" : "text-gray-300"
                                        }`}
                                        fill={value <= (reviewState.review?.rating || 0) ? "currentColor" : "none"}
                                        strokeWidth={1.5}
                                      />
                                    </button>
                                  );
                                })}
                                <span className="text-xs text-muted-foreground">
                                  {reviewState.review?.review_id ? "Bạn đã đánh giá" : "Đánh giá sản phẩm"}
                                </span>
                              </div>

                              <Textarea
                                value={reviewState.review?.comment}
                                disabled={reviewState.loading}
                                onChange={(e) =>
                                  setReviewStates((prev) => ({
                                    ...prev,
                                    [productId]: {
                                      ...(prev[productId] || { review: null, submitting: false, loading: false }),
                                      comment: e.target.value,
                                      showForm: true,
                                    },
                                  }))
                                }
                                placeholder="Chia sẻ cảm nhận của bạn về sản phẩm"
                                rows={3}
                              />

                              <div className="flex items-center gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleSubmitReview(reviewState.review?.review_id)}
                                  disabled={reviewState.submitting || reviewState.loading}
                                >
                                  {reviewState.submitting ? "Đang gửi..." : "Cập nhật"}
                                </Button>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 pt-6 border-t space-y-2">
                <div className="flex justify-between text-muted-foreground">
                  <span>Tạm tính</span>
                  <span>{formatCurrency(order.total_amount)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Phí vận chuyển</span>
                  <span>Miễn phí</span>
                </div>
                <div className="flex justify-between text-xl font-bold pt-2">
                  <span>Tổng cộng</span>
                  <span className="text-primary">{formatCurrency(order.total_amount)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Status Card */}
            <div className="bg-background rounded-lg border p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className={`${statusConfig.bgColor} ${statusConfig.color} p-3 rounded-full`}>
                  <StatusIcon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Trạng thái</p>
                  <p className="font-semibold text-lg">{statusConfig.label}</p>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="bg-background rounded-lg border p-6">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-5 h-5 text-muted-foreground" />
                <h3 className="font-semibold">Địa chỉ giao hàng</h3>
              </div>
              <div className="space-y-1 text-sm">
                <p className="font-medium">{order.recipient_name}</p>
                <p className="text-muted-foreground">{order.phone}</p>
                <p className="text-muted-foreground">{order.shipping_address}</p>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-background rounded-lg border p-6">
              <div className="flex items-center gap-2 mb-4">
                <CreditCard className="w-5 h-5 text-muted-foreground" />
                <h3 className="font-semibold">Phương thức thanh toán</h3>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  {order.payment_method === "COD" 
                    ? "Thanh toán khi nhận hàng (COD)"
                    : order.payment_method === "MOMO"
                    ? "MoMo"
                    : order.payment_method === "VNPAY"
                    ? "VNPay"
                    : order.payment_method}
                </p>
                {order.payment && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Trạng thái thanh toán:</p>
                    <p className={`text-sm font-medium ${getPaymentStatusConfig(order.payment.status).color}`}>
                      {getPaymentStatusConfig(order.payment.status).label}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {order.note && (
              <div className="bg-background rounded-lg border p-6">
                <h3 className="font-semibold mb-2">Ghi chú</h3>
                <p className="text-sm text-muted-foreground">{order.note}</p>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <AuthGuard requiredRole="CUSTOMER">
      <OrderDetailContent />
    </AuthGuard>
  );
}
