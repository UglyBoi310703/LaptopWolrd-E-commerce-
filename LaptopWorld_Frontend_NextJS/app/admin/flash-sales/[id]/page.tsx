"use client";

import { useParams, useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Edit,
  Trash2,
  Eye,
  Download,
  Calendar,
  Clock,
  Package,
  TrendingDown,
  Users,
  ShoppingCart,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { flashSaleService } from "@/services/flashSaleService";
import { useEffect, useState } from "react";
import { FlashSaleResponseDto } from "@/types/api";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
export default function FlashSaleDetail() {
  const authorized = useRequireRole("ADMIN");
  const params = useParams();
  const router = useRouter();
  const flash_sale_id = Number(params?.id);

  const [sale, setSale] = useState<FlashSaleResponseDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  useEffect(() => {
    if (flash_sale_id && !isNaN(flash_sale_id)) {
      loadData();
    }
  }, [flash_sale_id]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await flashSaleService.adminGetFlashSaleById(
        flash_sale_id
      );

      // Handle response structure
      const saleData = response?.data || response;

      console.log("Flash Sale Detail Data:", saleData);

      if (!saleData) {
        throw new Error("Không nhận được dữ liệu Flash Sale");
      }

      setSale(saleData.data);
    } catch (err: any) {
      console.error("Error loading flash sale:", err);
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        "Không thể tải dữ liệu Flash Sale";
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!sale) return;

    const confirmMsg = `Bạn có chắc muốn xóa Flash Sale "${sale.name}"?\nHành động này không thể hoàn tác!`;

    if (!confirm(confirmMsg)) return;

    try {
      toast.loading("Đang xóa Flash Sale...", { id: "delete-fs" });

      await flashSaleService.deleteFlashSale(flash_sale_id);

      toast.success("Đã xóa Flash Sale thành công!", { id: "delete-fs" });

      setTimeout(() => {
        router.push("/admin/flash-sales");
      }, 1000);
    } catch (err: any) {
      console.error("Error deleting flash sale:", err);
      toast.error(
        err.response?.data?.message || "Không thể xóa Flash Sale",
        { id: "delete-fs" }
      );
    }
  };

  const formatCurrency = (amount?: number) => {
    if (!amount) return "0₫";
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleString("vi-VN");
    } catch {
      return "N/A";
    }
  };

  const getStatusConfig = (status?: string) => {
    const configs = {
      UPCOMING: { label: "Sắp diễn ra", color: "bg-blue-100 text-blue-800" },
      ONGOING: { label: "Đang diễn ra", color: "bg-green-100 text-green-800" },
      ENDED: { label: "Đã kết thúc", color: "bg-gray-100 text-gray-800" },
      CANCELLED: { label: "Đã hủy", color: "bg-red-100 text-red-800" },
    };
    return (
      configs[status as keyof typeof configs] || {
        label: status || "Unknown",
        color: "bg-gray-100 text-gray-800",
      }
    );
  };

  const calculateDiscount = (originalPrice: number, salePrice: number) => {
    if (originalPrice <= 0) return 0;
    return Math.round(((originalPrice - salePrice) / originalPrice) * 100);
  };

  const calculateStats = () => {
    if (!sale || !sale.flashSaleProducts) {
      return {
        totalProducts: 0,
        avgDiscount: 0,
      };
    }

    const totalProducts = sale.flashSaleProducts.length;
    const avgDiscount = totalProducts > 0
      ? sale.flashSaleProducts.reduce((sum, p) => {
          const originalPrice = p.product?.selling_price || 0;
          const discount = calculateDiscount(originalPrice, p.flash_sale_price);
          return sum + discount;
        }, 0) / totalProducts
      : 0;

    return {
      totalProducts,
      avgDiscount: Math.round(avgDiscount),
    };
  };

  // Loading State
  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-lg font-medium">Đang tải dữ liệu...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Error State
  if (error || !sale) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <Button
            variant="ghost"
            onClick={() => router.push("/admin/flash-sales")}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại
          </Button>

          <Card className="border-red-200 bg-red-50">
            <CardContent className="flex flex-col items-center py-20">
              <AlertCircle className="w-16 h-16 text-red-600 mb-4" />
              <h3 className="text-xl font-semibold text-red-900 mb-2">
                Không thể tải Flash Sale
              </h3>
              <p className="text-red-700 mb-6">{error}</p>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => router.push("/admin/flash-sales")}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Quay lại danh sách
                </Button>
                <Button onClick={loadData}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Thử lại
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    );
  }

  const stats = calculateStats();
  const statusConfig = getStatusConfig(sale.status);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/admin/flash-sales")}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-3">
                {sale.name}
                <Badge className={statusConfig.color}>
                  {statusConfig.label}
                </Badge>
              </h1>
              {sale.description && (
                <p className="text-muted-foreground mt-1">
                  {sale.description}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() =>
                router.push(`/admin/flash-sales/${flash_sale_id}/edit`)
              }
              variant="outline"
              className="gap-2"
            >
              <Edit className="w-4 h-4" />
              Chỉnh sửa
            </Button>
            <Button
              onClick={handleDelete}
              variant="outline"
              className="text-red-600 hover:text-red-700 hover:bg-red-50 gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Xóa
            </Button>
          </div>
        </div>

        {/* Info Bar */}
        <div className="flex flex-wrap gap-6 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span className="text-muted-foreground">Tạo lúc:</span>
            <span className="font-medium">
              {formatDate(sale.created_at)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span className="text-muted-foreground">Bắt đầu:</span>
            <span className="font-medium">
              {formatDate(sale.start_time)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span className="text-muted-foreground">Kết thúc:</span>
            <span className="font-medium">{formatDate(sale.end_time)}</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <Package className="w-5 h-5 text-blue-600" />
                <p className="text-sm text-muted-foreground">Sản phẩm</p>
              </div>
              <p className="text-3xl font-bold">{stats.totalProducts}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <TrendingDown className="w-5 h-5 text-red-600" />
                <p className="text-sm text-muted-foreground">Giảm TB</p>
              </div>
              <p className="text-3xl font-bold text-red-600">
                {stats.avgDiscount}%
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Tổng quan</TabsTrigger>
            <TabsTrigger value="products">
              Sản phẩm ({stats.totalProducts})
            </TabsTrigger>
            <TabsTrigger value="analytics">Phân tích</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Time Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Thông tin thời gian
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Bắt đầu</p>
                    <p className="font-medium">{formatDate(sale.start_time)}</p>
                  </div>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground">Kết thúc</p>
                    <p className="font-medium">{formatDate(sale.end_time)}</p>
                  </div>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground">Trạng thái</p>
                    <Badge className={statusConfig.color + " mt-1"}>
                      {statusConfig.label}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Performance Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingDown className="w-5 h-5" />
                    Tóm tắt hiệu suất
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Tổng sản phẩm
                    </p>
                    <p className="text-2xl font-bold mt-1">
                      {stats.totalProducts}
                    </p>
                  </div>
                  <Separator />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Products Tab */}
          <TabsContent value="products">
            <Card>
              <CardHeader>
                <CardTitle>Danh sách sản phẩm Flash Sale</CardTitle>
                <CardDescription>
                  {stats.totalProducts} sản phẩm đang tham gia
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!sale.flashSaleProducts ||
                sale.flashSaleProducts.length === 0 ? (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline">
                        <Package className="w-4 h-4" />
                        Thêm sản phẩm
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Chưa có sản phẩm nào trong Flash Sale này</AlertDialogTitle>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Hủy</AlertDialogCancel>
                        <AlertDialogAction onClick={() => router.push(`/admin/flash-sales/${flash_sale_id}/products/add`)}>
                          Thêm sản phẩm
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : (
                  <div className="space-y-4">
                    {sale.flashSaleProducts.map((fsp) => {
                      const product = fsp.product;
                      const originalPrice = product?.selling_price || 0;
                      const discount = calculateDiscount(
                        originalPrice,
                        fsp.flash_sale_price
                      );

                      return (
                        <Card key={fsp.product_id} className="border-2">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <h4 className="font-semibold text-lg">
                                  {product?.product_name ||
                                    product?.product_name ||
                                    `Product ${fsp.product_id}`}
                                </h4>
                                <p className="text-xs text-muted-foreground mt-1">
                                  ID: {fsp.product_id}
                                </p>
                              </div>
                              <Badge className="bg-red-100 text-red-800 text-base">
                                -{discount}%
                              </Badge>
                            </div>

                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <p className="text-muted-foreground">Giá gốc</p>
                                <p className="font-semibold line-through">
                                  {formatCurrency(originalPrice)}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">
                                  Giá Flash Sale
                                </p>
                                <p className="font-semibold text-green-600 text-base">
                                  {formatCurrency(fsp.flash_sale_price)}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Thống kê Flash Sale</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <p className="text-4xl font-bold text-red-600 mb-2">
                    {stats.avgDiscount}%
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Giảm giá trung bình trên {stats.totalProducts} sản phẩm
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}