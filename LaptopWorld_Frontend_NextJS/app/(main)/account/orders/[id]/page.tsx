"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AuthGuard } from "@/components/AuthGuard";
import { orderService } from "@/services/orderService";
import { reviewService } from "@/services/reviewService";
import { vnpayService } from "@/services/vnpayService";
import { OrderResponseDto, OrderStatus, PaymentStatus, ReviewResponseDto } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Package,
  MapPin,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  PackageCheck,
  ChevronLeft,
  Loader2,
  ArrowLeft
} from "lucide-react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import AccountLayout from "@/components/customer/AccountLayout";

function OrderDetailContent() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [order, setOrder] = useState<OrderResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const { user, isLoggedIn } = useAuth();
  const [reviewStates, setReviewStates] = useState<Record<number, {
    review?: ReviewResponseDto;
    submitting: boolean;
    loading: boolean;
    showForm?: boolean;
  }>>({});
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [confirmCancelDialogOpen, setConfirmCancelDialogOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [customReason, setCustomReason] = useState<string>("");
  const [finalCancelReason, setFinalCancelReason] = useState<string>("");
  const [isRetrying, setIsRetrying] = useState(false);
  const [isChangingPayment, setIsChangingPayment] = useState(false);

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
      toast.error("Không thể tải thông tin đơn hàng");
      router.push("/account/orders");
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

  const handleCancelOrder = () => {
    if (!order) return;

    // Validate reason
    let reason = "";
    if (selectedReason === "other") {
      reason = customReason.trim();
      if (!reason) {
        toast.error("Vui lòng nhập lý do hủy đơn hàng");
        return;
      }
    } else if (selectedReason) {
      reason = cancelReasonOptions.find(opt => opt.value === selectedReason)?.label || selectedReason;
    } else {
      toast.error("Vui lòng chọn lý do hủy đơn hàng");
      return;
    }

    // Set final reason and show confirm dialog
    setFinalCancelReason(reason);
    setCancelDialogOpen(false);
    setConfirmCancelDialogOpen(true);
  };

  const handleConfirmCancelOrder = async () => {
    if (!order || !finalCancelReason) return;

    try {
      await orderService.cancelOrder(order.order_id, finalCancelReason);
      toast.success("Đã hủy đơn hàng");
      setConfirmCancelDialogOpen(false);
      // Reset form
      setSelectedReason("");
      setCustomReason("");
      setFinalCancelReason("");
      fetchOrder(String(order.order_id));
    } catch (error: any) {
      toast.error(error?.message || "Không thể hủy đơn hàng");
      setConfirmCancelDialogOpen(false);
    }
  };

  const cancelReasonOptions = [
    { value: "change_mind", label: "Đổi ý, không muốn mua nữa" },
    { value: "found_better_price", label: "Tìm thấy sản phẩm giá tốt hơn" },
    { value: "wrong_product", label: "Đặt nhầm sản phẩm" },
    { value: "duplicate_order", label: "Đơn hàng trùng lặp" },
    { value: "shipping_too_long", label: "Thời gian giao hàng quá lâu" },
    { value: "payment_issue", label: "Vấn đề về thanh toán" },
    { value: "other", label: "Lý do khác" },
  ];

  const handleSubmitReview = async (productId: number) => {
    if (!order) return;
    if (!isLoggedIn || !user) {
      toast.error("Bạn cần đăng nhập để gửi đánh giá");
      return;
    }
    const currentState = reviewStates[productId];
    const review = currentState?.review;

    // Validate rating and comment
    if (!review || !review.rating || review.rating === 0) {
      toast.error("Bạn cần chọn ít nhất 1 sao để đánh giá sản phẩm");
      return;
    }

    setReviewStates((prev) => ({
      ...prev,
      [productId]: { ...(prev[productId] || { review: undefined, loading: false }), submitting: true },
    }));

    try {
      let response: ReviewResponseDto;
      
      // Check if review already exists (has review_id) - then UPDATE, else CREATE
      if (review?.review_id) {
        // Update existing review
        response = await reviewService.updateReview(review.review_id, { 
          rating: review.rating, 
          comment: review.comment || "" 
        });
        toast.success("Đã cập nhật đánh giá");
      } else {
        // Create new review
        response = await reviewService.addReview({
          product_id: productId,
          order_id: order.order_id,
          rating: review.rating,
          comment: review.comment || "",
        });
        toast.success("Đánh giá sản phẩm thành công");
      }

      if (response.flagged || response.is_visible === false) {
        toast.info("Đánh giá cần kiểm duyệt thêm. Nội dung đang được xét duyệt, tạm thời chưa hiển thị.");
      }

      // Refresh reviews to get latest data
      if (order) {
        await initReviewsForItems(order);
      }
    } catch (error: any) {
      toast.error(error?.message || "Không thể gửi đánh giá. Vui lòng thử lại.");
      setReviewStates((prev) => ({
        ...prev,
        [productId]: { ...(prev[productId] || { review: undefined, loading: false }), submitting: false },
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
  
  const handleRetryPayment = async () => {
    if (!order) {
      toast.error("Không tìm thấy đơn hàng");
      return;
    }

    try {
      setIsRetrying(true);
      toast.info("Đang tạo lại giao dịch thanh toán...");
      
      const paymentUrlResponse = await vnpayService.createPaymentUrl(order.order_id);
      
      if (!paymentUrlResponse?.paymentUrl) {
        throw new Error("Không nhận được payment URL từ server");
      }

      // Validate and log payment URL before redirect
      const paymentUrl = paymentUrlResponse.paymentUrl;
      
      try {
        const url = new URL(paymentUrl);
        const params = Object.fromEntries(url.searchParams.entries());
        

        // Check if URL is too long (VNPay has limits)
        if (paymentUrl.length > 2000) {
          toast.error("URL thanh toán quá dài. Vui lòng thử lại sau hoặc liên hệ hỗ trợ.");
          setIsRetrying(false);
          return;
        }

        // Check critical parameters
        if (!params.vnp_SecureHash) {
          throw new Error("Payment URL thiếu chữ ký bảo mật (vnp_SecureHash)");
        }

        if (!params.vnp_Amount || !params.vnp_TxnRef) {
          throw new Error("Payment URL thiếu thông tin bắt buộc");
        }

        // Validate amount format (should be in smallest currency unit, e.g., VND * 100)
        if (params.vnp_Amount) {
          const amount = parseInt(params.vnp_Amount);
          if (isNaN(amount) || amount <= 0) {
            console.warn("⚠️ [VNPay Retry] Invalid amount format:", params.vnp_Amount);
          }
        }
      } catch (urlError: any) {
        console.error("❌ [VNPay Retry] URL validation error:", urlError);
        throw new Error(`Lỗi kiểm tra URL thanh toán: ${urlError.message}`);
      }

      console.log("✅ [VNPay Retry] Redirecting to VNPay...");
      toast.success("Đang chuyển hướng đến VNPay...");
      
      // Use setTimeout to ensure toast is visible before redirect
      setTimeout(() => {
        window.location.href = paymentUrl;
      }, 500);
    } catch (error: any) {
      console.error("❌ [VNPay Retry] Error retrying payment:", error);
      const errorMessage = error?.message || "Không thể tạo lại giao dịch thanh toán";
      toast.error(errorMessage);
      setIsRetrying(false);
    }
  };

  const handleChangePaymentMethod = async () => {
    if (!order) {
      toast.error("Không tìm thấy đơn hàng");
      return;
    }

    try {
      setIsChangingPayment(true);
      toast.info("Đang chuyển đổi phương thức thanh toán...");
      
      await orderService.updatePaymentMethod(order.order_id, "COD");
      
      toast.success("Đã chuyển đổi phương thức thanh toán sang COD thành công.");
      
      // Refresh order data
      await fetchOrder(String(order.order_id));
      setIsChangingPayment(false);
    } catch (error: any) {
      console.error("Error changing payment method:", error);
      const errorMessage = error?.message || error?.error?.message || "Không thể chuyển đổi phương thức thanh toán";
      toast.error(errorMessage);
      setIsChangingPayment(false);
    }
  };
  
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
        <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
          <div className="text-center py-12">
            <p className="text-muted-foreground">Đang tải...</p>
          </div>
        </main>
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
    <AccountLayout>
      <div className="w-full max-w-full p-3 md:p-6 lg:p-8 overflow-x-hidden">
        {/* Header Section */}
        <div className="flex items-center gap-2 md:gap-3 mb-4 md:mb-6 min-w-0">
          <button
            onClick={() => router.push("/account/orders")}
            className="hover:bg-red-500 hover:text-white p-2 rounded-lg transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg md:text-xl lg:text-2xl font-bold truncate">
              Đơn hàng #{order.order_code}
            </h1>
            <p className="text-xs md:text-sm text-muted-foreground mt-1 truncate">
              Đặt ngày: {formatDate(order.created_at)}
            </p>
          </div>
          {canCancelOrder && (
            <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="destructive" size="sm" className="shrink-0 text-xs sm:text-sm whitespace-nowrap">
                  Hủy đơn hàng
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Hủy đơn hàng</DialogTitle>
                  <DialogDescription>
                    Vui lòng chọn hoặc nhập lý do hủy đơn hàng. Hành động này không thể hoàn tác.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-3">
                    <Label>Lý do hủy đơn hàng</Label>
                    <RadioGroup value={selectedReason} onValueChange={setSelectedReason}>
                      <div className="space-y-3">
                        {cancelReasonOptions.map((option) => (
                          <div key={option.value} className="flex items-center space-x-2">
                            <RadioGroupItem value={option.value} id={option.value} />
                            <Label
                              htmlFor={option.value}
                              className="font-normal cursor-pointer flex-1"
                            >
                              {option.label}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </RadioGroup>
                  </div>

                  {selectedReason === "other" && (
                    <div className="space-y-2">
                      <Label htmlFor="custom-reason">Vui lòng nhập lý do</Label>
                      <Textarea
                        id="custom-reason"
                        placeholder="Nhập lý do hủy đơn hàng của bạn..."
                        value={customReason}
                        onChange={(e) => setCustomReason(e.target.value)}
                        rows={4}
                        className="resize-none"
                      />
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCancelDialogOpen(false);
                      setSelectedReason("");
                      setCustomReason("");
                    }}
                  >
                    Hủy
                  </Button>
                  <Button variant="destructive" onClick={handleCancelOrder}>
                    Xác nhận hủy đơn
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Confirm Cancel Dialog */}
        <AlertDialog open={confirmCancelDialogOpen} onOpenChange={setConfirmCancelDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xác nhận hủy đơn hàng</AlertDialogTitle>
              <div className="text-sm text-muted-foreground space-y-2">
                <p>
                  Bạn có chắc chắn muốn hủy đơn hàng <strong>#{order?.order_code}</strong>?
                </p>
                {finalCancelReason && (
                  <div className="pt-2 border-t">
                    <p className="font-medium text-sm mb-1">Lý do hủy đơn:</p>
                    <p className="text-sm text-muted-foreground">{finalCancelReason}</p>
                  </div>
                )}
                <p className="text-sm font-medium text-destructive pt-2">
                  Hành động này không thể hoàn tác.
                </p>
              </div>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                onClick={() => {
                  setConfirmCancelDialogOpen(false);
                  setCancelDialogOpen(true);
                }}
              >
                Quay lại
              </AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmCancelOrder} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Xác nhận hủy đơn
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <div className="w-full grid lg:grid-cols-3 gap-3 md:gap-4 lg:gap-6 min-w-0">
          <div className="lg:col-span-2 space-y-3 md:space-y-4 lg:space-y-6 w-full min-w-0 overflow-hidden">
            {/* Current Status */}
            <div className="bg-background rounded-lg border p-3 md:p-4 lg:p-6 w-full min-w-0">
              <h2 className="text-base md:text-lg lg:text-xl font-semibold mb-3 md:mb-4">Trạng thái đơn hàng</h2>
              <div className="flex items-center gap-2 md:gap-3 min-w-0">
                <div className={`${statusConfig.bgColor} ${statusConfig.color} p-2 md:p-3 rounded-full shrink-0`}>
                  <StatusIcon className="w-4 h-4 md:w-5 md:h-5 lg:w-6 lg:h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm md:text-base truncate">{statusConfig.label}</p>
                  <p className="text-xs md:text-sm text-muted-foreground line-clamp-2">{statusConfig.description}</p>
                </div>
              </div>
              {order.status === "CANCELLED" && order.cancel_reason && (
                <div className="mt-3 md:mt-4 pt-3 md:pt-4 border-t">
                  <p className="text-xs md:text-sm font-medium text-muted-foreground mb-1.5 md:mb-2">Lý do hủy đơn hàng:</p>
                  <p className="text-sm md:text-base text-foreground break-words">{order.cancel_reason}</p>
                </div>
              )}
            </div>

            {/* Products */}
            <div className="bg-background rounded-lg border p-3 md:p-4 lg:p-6 w-full min-w-0 overflow-hidden">
              <h2 className="text-base md:text-lg lg:text-xl font-semibold mb-3 md:mb-4 lg:mb-6">Sản phẩm</h2>

              <div className="space-y-3 md:space-y-4">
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
                    <div key={productId} className="pb-3 md:pb-4 border-b last:border-0 min-w-0">
                      <div className="flex gap-2 md:gap-3 lg:gap-4 min-w-0">
                        <div className="w-14 h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-muted rounded flex items-center justify-center flex-shrink-0">
                          {images && images[0] ? (
                            <img
                              src={images[0].image_url}
                              alt={productName}
                              className="w-full h-full object-cover rounded"
                            />
                          ) : (
                            <Package className="w-4 h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm md:text-base mb-1 line-clamp-2 break-words">{productName}</h3>
                          <p className="text-xs md:text-sm text-muted-foreground truncate">
                            Số lượng: {item.quantity}
                          </p>
                          <p className="text-xs md:text-sm text-muted-foreground truncate">
                            Đơn giá: {formatCurrency(unitPrice)}
                          </p>
                        </div>
                        <div className="text-right shrink-0 min-w-0">
                          <p className="font-semibold text-sm md:text-base break-all">
                            {formatCurrency(unitPrice * item.quantity)}
                          </p>
                        </div>
                      </div>

                      {canReview && (
                        <div className="mt-2 md:mt-3 bg-muted/30 rounded-lg p-2 md:p-3 space-y-2 min-w-0">
                          {!reviewState.review && !reviewState.showForm ? (
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 md:gap-3 min-w-0">
                              <p className="text-xs md:text-sm text-muted-foreground">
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
                                className="w-full sm:w-auto shrink-0 text-xs md:text-sm"
                              >
                                Đánh giá ngay
                              </Button>
                            </div>
                          ) : (
                            <>
                              <div className="flex flex-wrap items-center gap-1 md:gap-2 min-w-0">
                                {[...Array(5)].map((_, starIdx) => {
                                  const value = starIdx + 1;
                                  const currentRating = reviewState.review?.rating || 0;
                                  return (
                                    <button
                                      key={value}
                                      type="button"
                                      className="focus:outline-none shrink-0"
                                      onClick={() =>
                                        setReviewStates((prev) => {
                                          const prevState = prev[productId] || { review: undefined, submitting: false, loading: false };
                                          const existingReview = prevState.review;
                                          return {
                                            ...prev,
                                            [productId]: {
                                              ...prevState,
                                              review: {
                                                ...(existingReview || {}),
                                                rating: value,
                                                comment: existingReview?.comment || "",
                                              } as ReviewResponseDto,
                                              showForm: true,
                                            },
                                          };
                                        })
                                      }
                                      disabled={reviewState.loading}
                                    >
                                      <Star
                                        className={`w-4 h-4 md:w-5 md:h-5 ${
                                          value <= currentRating ? "text-yellow-400" : "text-gray-300"
                                        }`}
                                        fill={value <= currentRating ? "currentColor" : "none"}
                                        strokeWidth={1.5}
                                      />
                                    </button>
                                  );
                                })}
                                <span className="text-xs text-muted-foreground truncate">
                                  {reviewState.review?.review_id ? "Bạn đã đánh giá" : "Đánh giá sản phẩm"}
                                </span>
                              </div>

                              <Textarea
                                value={reviewState.review?.comment || ""}
                                disabled={reviewState.loading}
                                onChange={(e) =>
                                  setReviewStates((prev) => ({
                                    ...prev,
                                    [productId]: {
                                      ...(prev[productId] || { review: null, submitting: false, loading: false }),
                                      review: {
                                        ...(prev[productId]?.review || {}),
                                        comment: e.target.value,
                                        rating: prev[productId]?.review?.rating || 0,
                                      } as ReviewResponseDto,
                                      showForm: true,
                                    },
                                  }))
                                }
                                placeholder="Chia sẻ cảm nhận của bạn về sản phẩm"
                                rows={3}
                                className="text-xs md:text-sm w-full min-w-0"
                              />

                              <div className="flex items-center gap-2 min-w-0">
                                <Button
                                  size="sm"
                                  onClick={() => handleSubmitReview(productId)}
                                  disabled={reviewState.submitting || reviewState.loading}
                                  className="w-full sm:w-auto text-xs md:text-sm"
                                >
                                  {reviewState.submitting ? "Đang gửi..." : reviewState.review?.review_id ? "Cập nhật" : "Gửi đánh giá"}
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

              <div className="mt-3 md:mt-4 lg:mt-6 pt-3 md:pt-4 lg:pt-6 border-t space-y-1.5 md:space-y-2 min-w-0">
                <div className="flex justify-between text-xs md:text-sm text-muted-foreground min-w-0">
                  <span className="truncate">Tạm tính</span>
                  <span className="font-medium shrink-0 ml-2">{formatCurrency(order.total_amount)}</span>
                </div>
                <div className="flex justify-between text-xs md:text-sm text-muted-foreground min-w-0">
                  <span className="truncate">Phí vận chuyển</span>
                  <span className="font-medium shrink-0 ml-2">Miễn phí</span>
                </div>
                <div className="flex justify-between text-base md:text-lg lg:text-xl font-bold pt-1.5 md:pt-2 min-w-0">
                  <span className="truncate">Tổng cộng</span>
                  <span className="text-primary shrink-0 ml-2 break-all">{formatCurrency(order.total_amount)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-3 md:space-y-4 lg:space-y-6 w-full min-w-0 overflow-hidden">
            

            {/* Shipping Address */}
            <div className="bg-background rounded-lg border p-3 md:p-4 lg:p-6 min-w-0">
              <div className="flex items-center gap-2 mb-2 md:mb-3 lg:mb-4 min-w-0">
                <MapPin className="w-4 h-4 md:w-5 md:h-5 text-muted-foreground shrink-0" />
                <h3 className="font-semibold text-sm md:text-base truncate">Địa chỉ giao hàng</h3>
              </div>
              <div className="space-y-1 text-xs md:text-sm min-w-0">
                <p className="font-medium break-words">{order.recipient_name}</p>
                <p className="text-muted-foreground break-words">{order.phone}</p>
                <p className="text-muted-foreground break-words">{order.shipping_address}</p>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-background rounded-lg border p-3 md:p-4 lg:p-6 min-w-0">
              <div className="flex items-center gap-2 mb-2 md:mb-3 lg:mb-4 min-w-0">
                <CreditCard className="w-4 h-4 md:w-5 md:h-5 text-muted-foreground shrink-0" />
                <h3 className="font-semibold text-sm md:text-base truncate">Phương thức thanh toán</h3>
              </div>
              <div className="space-y-1.5 md:space-y-2 min-w-0">
                <p className="text-xs md:text-sm text-muted-foreground break-words">
                  {order.payment_method === "COD" 
                    ? "Thanh toán khi nhận hàng (COD)"
                    : order.payment_method === "MOMO"
                    ? "MoMo"
                    : order.payment_method === "VNPAY"
                    ? "VNPay"
                    : order.payment_method}
                </p>
                {order.payment && (
                  <div className="space-y-1.5 md:space-y-2 min-w-0">
                    <div>
                      <p className="text-xs md:text-sm text-muted-foreground mb-1 truncate">Trạng thái thanh toán:</p>
                      <p className={`text-xs md:text-sm font-medium break-words ${getPaymentStatusConfig(order.payment.status).color}`}>
                        {getPaymentStatusConfig(order.payment.status).label}
                      </p>
                    </div>
                    {order.payment.status?.toUpperCase() === "SUCCESS" && order.invoice && (
                      <div>
                        <p className="text-xs md:text-sm text-muted-foreground mb-1 truncate">Mã hóa đơn:</p>
                        <p className="text-xs md:text-sm font-medium break-words text-foreground">
                          {order.invoice.invoice_code}
                        </p>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Show payment buttons when VNPay and order not cancelled */}
                {order.status !== "CANCELLED" &&
                 order.payment_method === "VNPAY" && 
                 order.payment && (
                  <>
                    {/* Show payment button when PENDING */}
                    {(order.payment.status?.toUpperCase() === "PENDING" || 
                      order.payment.status?.toUpperCase() === "FAILED") && (
                      <div className="pt-2 mt-2 border-t space-y-2">
                        <Button
                          onClick={handleRetryPayment}
                          disabled={isRetrying}
                          size="sm"
                          className="w-full text-xs md:text-sm"
                        >
                          {isRetrying ? (
                            <>
                              <Loader2 className="w-3 h-3 md:w-4 md:h-4 mr-2 animate-spin" />
                              Đang xử lý...
                            </>
                          ) : order.payment.status?.toUpperCase() === "PENDING" ? (
                            "Thanh toán"
                          ) : (
                            "Thử lại"
                          )}
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="outline"
                              disabled={isChangingPayment}
                              size="sm"
                              className="w-full text-xs md:text-sm"
                            >
                              Đổi phương thức thanh toán
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="sm:max-w-[425px]">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Xác nhận đổi phương thức thanh toán</AlertDialogTitle>
                              <AlertDialogDescription>
                                Bạn có chắc chắn muốn chuyển đổi phương thức thanh toán từ VNPay sang COD (Thanh toán khi nhận hàng) không? Đơn hàng sẽ được cập nhật và bạn sẽ thanh toán khi nhận được hàng.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel disabled={isChangingPayment}>
                                Hủy
                              </AlertDialogCancel>
                              <AlertDialogAction
                                onClick={handleChangePaymentMethod}
                                disabled={isChangingPayment}
                              >
                                {isChangingPayment ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Đang xử lý...
                                  </>
                                ) : (
                                  "Xác nhận"
                                )}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {order.note && (
              <div className="bg-background rounded-lg border p-3 md:p-4 lg:p-6 min-w-0">
                <h3 className="font-semibold text-sm md:text-base mb-2 truncate">Ghi chú</h3>
                <p className="text-xs md:text-sm text-muted-foreground break-words">{order.note}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AccountLayout>
  );
}

export default function OrderDetailPage() {
  return (
    <AuthGuard requiredRole="CUSTOMER">
      <OrderDetailContent />
    </AuthGuard>
  );
}