"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Edit,
  CreditCard,
  Calendar,
  Settings,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { paymentMethodService } from "@/services/paymentMethodService";
import { PaymentMethodResponseDto } from "@/types/api";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const PaymentMethodDetail = () => {
  const authorized = useRequireRole("ADMIN");
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string | undefined;
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPaymentMethod = async () => {
      if (!id) {
        toast.error("Không tìm thấy ID phương thức thanh toán");
        router.replace("/admin/payment-methods");
        return;
      }

      try {
        setLoading(true);
        const paymentMethodId = parseInt(id, 10);
        if (isNaN(paymentMethodId)) {
          toast.error("ID phương thức thanh toán không hợp lệ");
          router.replace("/admin/payment-methods");
          return;
        }

        const data = await paymentMethodService.getPaymentMethodById(
          paymentMethodId
        );
        setPaymentMethod(data);
      } catch (error: any) {
        console.error("Error loading payment method:", error);
        toast.error(
          "Không thể tải thông tin phương thức thanh toán: " +
            (error.message || "Lỗi không xác định")
        );
        router.replace("/admin/payment-methods");
      } finally {
        setLoading(false);
      }
    };

    loadPaymentMethod();
  }, [id, router]);

  if (!authorized) {
    return null;
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  if (!paymentMethod) {
    return null;
  }

  const getImageDisplayUrl = (url?: string): string => {
    if (!url) return "/placeholder.svg";
    if (url.startsWith("blob:")) return url;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") ||
      "http://localhost:5000";
    const cleanPath = url.startsWith("/") ? url : `/${url}`;
    return `${baseUrl}/${cleanPath}`;
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => router.push("/admin/payment-methods")}
              className="h-10 w-10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Chi tiết phương thức thanh toán
              </h1>
              <p className="text-muted-foreground mt-1">
                Xem thông tin chi tiết về phương thức thanh toán
              </p>
            </div>
          </div>
          <Button
            onClick={() =>
              router.push(
                `/admin/payment-methods/${paymentMethod.payment_method_id}/edit`
              )
            }
            size="lg"
            className="gap-2"
          >
            <Edit className="h-5 w-5" />
            Chỉnh sửa
          </Button>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Thông tin cơ bản
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {paymentMethod.icon_url ? (
                      <img
                        src={getImageDisplayUrl(paymentMethod.icon_url)}
                        alt={paymentMethod.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/placeholder.svg";
                        }}
                      />
                    ) : (
                      <CreditCard className="w-12 h-12 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold mb-2">
                      {paymentMethod.name}
                    </h2>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-sm">
                        {paymentMethod.code}
                      </Badge>
                      <Badge
                        variant={
                          paymentMethod.is_active ? "default" : "secondary"
                        }
                      >
                        {paymentMethod.is_active
                          ? "Đang hoạt động"
                          : "Tạm ngưng"}
                      </Badge>
                    </div>
                  </div>
                </div>

                <Separator />

                {paymentMethod.description && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">
                      Mô tả
                    </h3>
                    <p className="text-sm">{paymentMethod.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Settings & Info */}
          <div className="space-y-6">
            {/* Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Cài đặt
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Trạng thái
                  </span>
                  <div className="flex items-center gap-2">
                    {paymentMethod.is_active ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <span className="text-sm font-medium">Hoạt động</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-gray-400" />
                        <span className="text-sm font-medium">Tạm ngưng</span>
                      </>
                    )}
                  </div>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Thứ tự hiển thị
                  </span>
                  <span className="text-sm font-semibold">
                    {paymentMethod.display_order}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Thông tin
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">ID</p>
                  <p className="text-lg font-semibold">
                    {paymentMethod.payment_method_id}
                  </p>
                </div>

                <Separator />

                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    Ngày tạo
                  </p>
                  <p className="text-sm font-medium">
                    {new Date(paymentMethod.created_at).toLocaleString("vi-VN")}
                  </p>
                </div>

                <Separator />

                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    Cập nhật lần cuối
                  </p>
                  <p className="text-sm font-medium">
                    {new Date(paymentMethod.updated_at).toLocaleString("vi-VN")}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default PaymentMethodDetail;

