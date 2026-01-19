"use client";

import { useEffect, useState, Suspense, useRef, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthGuard } from "@/components/AuthGuard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { vnpayService } from "@/services/vnpayService";
import { orderService } from "@/services/orderService";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import { printAllVNPayLogs, getCheckoutLog, getLastPaymentUrlLog } from "@/lib/vnpayDebug";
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

function VNPayCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshCart } = useCart();
  const [status, setStatus] = useState<"loading" | "success" | "failed" | "cancelled">("loading");
  const [orderId, setOrderId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [isRetrying, setIsRetrying] = useState(false);
  const [isChangingPayment, setIsChangingPayment] = useState(false);
  
  // Use ref to track if callback has been processed to prevent multiple API calls
  const hasProcessedRef = useRef(false);
  const processingRef = useRef(false);

  useEffect(() => {
    // Skip if already processed or currently processing
    if (hasProcessedRef.current || processingRef.current) {
      console.log("⏭️ [VNPay Callback] Already processed or processing, skipping...");
      return;
    }
    
    // Mark as processing
    processingRef.current = true;
    
    // In ra tất cả logs khi callback page được load
    console.log("🔄 [VNPay Callback] Page loaded");
    printAllVNPayLogs();

    // Collect query parameters from searchParams
    const queryParams: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      queryParams[key] = value;
    });

    const processCallback = async () => {
      try {
        console.log("📥 [VNPay Callback] Received params:", queryParams);

        // Kiểm tra nếu có error code từ VNPay
        const errorCode = searchParams.get("code");
        if (errorCode) {
          console.error("❌ [VNPay Callback] VNPay returned error code:", errorCode);
          console.error("❌ [VNPay Callback] This usually means: Invalid signature");
          
          // Lưu error vào localStorage
          try {
            const errorLog = {
              timestamp: new Date().toISOString(),
              errorCode,
              queryParams,
              checkoutLog: getCheckoutLog(),
              paymentUrlLog: getLastPaymentUrlLog(),
            };
            localStorage.setItem("vnpay_error_log", JSON.stringify(errorLog));
            console.log("💾 [VNPay Callback] Error log saved to localStorage");
          } catch (e) {
            console.error("Error saving error log:", e);
          }

          setStatus("failed");
          setMessage(`Lỗi VNPay (Code: ${errorCode}): Chữ ký không hợp lệ. Vui lòng kiểm tra cấu hình backend.`);
          toast.error(`Lỗi VNPay (Code: ${errorCode}): Chữ ký không hợp lệ`);
          // Mark as processed to prevent re-processing
          hasProcessedRef.current = true;
          return;
        }

        // Check if user cancelled (no response code)
        const responseCode = searchParams.get("vnp_ResponseCode");
        if (!responseCode) {
          console.log("⚠️ [VNPay Callback] No response code - user may have cancelled");
          setStatus("cancelled");
          setMessage("Bạn đã hủy giao dịch thanh toán");
          // Mark as processed to prevent re-processing
          hasProcessedRef.current = true;
          return;
        }

        // Call backend return URL endpoint
        // GET /api/payments/vnpay-return with query params
        // According to VNPAY_INTEGRATION.md, VNPay automatically adds query parameters
        console.log("Processing VNPay callback with params:", queryParams);
        
        const result = await vnpayService.getReturnResult(queryParams);

        console.log("VNPay return result:", result);

        // According to VNPAY_INTEGRATION.md:
        // Response: { success: true, data: { success, order, transactionNo, responseCode, message } }
        // responseCode "00" means success
        if (result.success && result.responseCode === "00") {
          setStatus("success");
          setOrderId(result.order.order_id);
          setMessage(result.message || "Thanh toán thành công!");
          toast.success("Thanh toán thành công!");
          
          // Mark as processed to prevent re-processing
          hasProcessedRef.current = true;
          
          // Refresh cart to update UI (backend already cleared cart when order was created)
          try {
            await refreshCart();
          } catch (error) {
            console.error("Error refreshing cart:", error);
            // Don't block the success flow if cart refresh fails
          }
          
          // No automatic redirect - user will click button to navigate
        } else {
          setStatus("failed");
          setOrderId(result.order?.order_id || null);
          setMessage(result.message || "Thanh toán thất bại");
          toast.error(result.message || "Thanh toán thất bại");
          // Mark as processed even on failure to prevent retry loops
          hasProcessedRef.current = true;
        }
      } catch (error: any) {
        console.error("Error processing VNPay callback:", error);
        setStatus("failed");
        const errorMessage = error?.message || error?.error?.message || "Đã có lỗi xảy ra khi xử lý thanh toán";
        setMessage(errorMessage);
        toast.error(errorMessage);
        // Mark as processed even on error to prevent retry loops
        hasProcessedRef.current = true;
      } finally {
        // Reset processing flag
        processingRef.current = false;
      }
    };

    processCallback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount - searchParams are read inside the effect

  const handleRetryPayment = async () => {
    if (!orderId) {
      toast.error("Không tìm thấy mã đơn hàng");
      return;
    }

    try {
      setIsRetrying(true);
      toast.info("Đang tạo lại giao dịch thanh toán...");
      
      const paymentUrlResponse = await vnpayService.createPaymentUrl(orderId);
      
      if (!paymentUrlResponse?.paymentUrl) {
        throw new Error("Không nhận được payment URL từ server");
      }

      // Validate and log payment URL before redirect
      const paymentUrl = paymentUrlResponse.paymentUrl;
      
      try {
        const url = new URL(paymentUrl);
        const params = Object.fromEntries(url.searchParams.entries());
        
        console.log("🔍 [VNPay Retry] Payment URL validation:", {
          url: paymentUrl.substring(0, 200) + "...",
          hostname: url.hostname,
          pathname: url.pathname,
          paramCount: url.searchParams.toString().split('&').length,
          hasSecureHash: !!params.vnp_SecureHash,
          vnp_Amount: params.vnp_Amount,
          vnp_TxnRef: params.vnp_TxnRef,
          urlLength: paymentUrl.length,
        });

        // Check if URL is too long (VNPay has limits)
        if (paymentUrl.length > 2000) {
          console.warn("⚠️ [VNPay Retry] Payment URL is very long:", paymentUrl.length);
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
    if (!orderId) {
      toast.error("Không tìm thấy mã đơn hàng");
      return;
    }

    try {
      setIsChangingPayment(true);
      toast.info("Đang chuyển đổi phương thức thanh toán...");
      
      await orderService.updatePaymentMethod(orderId, "COD");
      
      toast.success("Đã chuyển đổi phương thức thanh toán sang COD. Vui lòng kiểm tra đơn hàng.");
      
      // Redirect to order detail page
      router.push(`/account/orders/${orderId}`);
    } catch (error: any) {
      console.error("Error changing payment method:", error);
      const errorMessage = error?.message || error?.error?.message || "Không thể chuyển đổi phương thức thanh toán";
      toast.error(errorMessage);
      setIsChangingPayment(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 p-4">
      <Card className="w-full max-w-md">
        <CardContent className="pt-6">
          <div className="text-center space-y-4">
            {status === "loading" && (
              <>
                <Loader2 className="w-16 h-16 mx-auto text-primary animate-spin" />
                <h2 className="text-2xl font-semibold">Đang xử lý thanh toán...</h2>
                <p className="text-muted-foreground">
                  Vui lòng đợi trong giây lát
                </p>
              </>
            )}

            {status === "success" && (
              <>
                <CheckCircle2 className="w-16 h-16 mx-auto text-green-500" />
                <h2 className="text-2xl font-semibold text-green-600">
                  Thanh toán thành công!
                </h2>
                <p className="text-muted-foreground">{message}</p>
                {orderId && (
                  <p className="text-sm text-muted-foreground">
                    Mã đơn hàng: #{orderId}
                  </p>
                )}
                <div className="pt-4 space-y-2">
                  <Button
                    onClick={() => router.push(`/account/orders/${orderId}`)}
                    className="w-full"
                  >
                    Xem đơn hàng
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => router.push("/")}
                    className="w-full"
                  >
                    Về trang chủ
                  </Button>
                </div>
              </>
            )}

            {status === "failed" && (
              <>
                <XCircle className="w-16 h-16 mx-auto text-red-500" />
                <h2 className="text-2xl font-semibold text-red-600">
                  Thanh toán thất bại
                </h2>
                <p className="text-muted-foreground">{message}</p>
                {orderId && (
                  <p className="text-sm text-muted-foreground">
                    Mã đơn hàng: #{orderId}
                  </p>
                )}
                <div className="pt-4 space-y-2">
                  {orderId && (
                    <>
                      <Button
                        onClick={handleRetryPayment}
                        disabled={isRetrying}
                        className="w-full"
                      >
                        {isRetrying ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Đang xử lý...
                          </>
                        ) : (
                          "Thử lại"
                        )}
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            disabled={isChangingPayment}
                            className="w-full"
                          >
                            Đổi phương thức thanh toán
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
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
                    </>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => router.push(orderId ? `/account/orders/${orderId}` : "/checkout")}
                    className="w-full"
                  >
                    {orderId ? "Xem đơn hàng" : "Quay lại"}
                  </Button>
                </div>
              </>
            )}

            {status === "cancelled" && (
              <>
                <AlertCircle className="w-16 h-16 mx-auto text-yellow-500" />
                <h2 className="text-2xl font-semibold text-yellow-600">
                  Giao dịch đã bị hủy
                </h2>
                <p className="text-muted-foreground">{message}</p>
                <div className="pt-4 space-y-2">
                  <Button
                    onClick={() => router.push("/checkout")}
                    className="w-full"
                  >
                    Quay lại thanh toán
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => router.push("/")}
                    className="w-full"
                  >
                    Về trang chủ
                  </Button>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function VNPayCallbackPageContent() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-muted/50">
          <Card className="w-full max-w-md">
            <CardContent className="pt-6">
              <div className="text-center">
                <Loader2 className="w-16 h-16 mx-auto text-primary animate-spin" />
                <h2 className="text-2xl font-semibold mt-4">Đang tải...</h2>
              </div>
            </CardContent>
          </Card>
        </div>
      }
    >
      <VNPayCallbackContent />
    </Suspense>
  );
}

export default function VNPayCallbackPage() {
  return (
    <AuthGuard requiredRole="CUSTOMER">
      <VNPayCallbackPageContent />
    </AuthGuard>
  );
}

