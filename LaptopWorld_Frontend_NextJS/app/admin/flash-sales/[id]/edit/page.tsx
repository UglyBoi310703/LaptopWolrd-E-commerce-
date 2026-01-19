"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { FlashSaleForm } from "@/components/admin/FlashSaleForm";
import {
  FlashSaleResponseDto,
  CreateFlashSaleDto,
  AddProductToFlashSaleDto,
  ProductResponseDto,
} from "@/types/api";
import { flashSaleService } from "@/services/flashSaleService";
import { productService } from "@/services/productService";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  AlertCircle,
  ArrowLeft,
  Clock,
  Package,
  Users,
  TrendingDown,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";

export default function FlashSaleEditPage() {
  const router = useRouter();
  const params = useParams();
  const flash_sale_id = Number(params?.id);

  const [flashSale, setFlashSale] = useState<any | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  // Load data on mount
  useEffect(() => {
    if (flash_sale_id) {
      loadData();
    }
  }, [flash_sale_id]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Parallel loading for better performance
      const [flashSaleResponse, productsResponse] = await Promise.all([
        flashSaleService.adminGetFlashSaleById(flash_sale_id),
        productService.getProducts(),
      ]);

      // FIXED: Handle response structure - could be { data: ... } or direct object
      const flashSaleData = flashSaleResponse.data.data;
      // productService.getProducts() trả về response.data, nhưng vẫn fallback các dạng khác
      const productsData =
        productsResponse?.items ||
        productsResponse?.data?.items ||
        productsResponse?.data ||
        productsResponse ||
        [];

      console.log("Flash Sale Data:", flashSaleData);
      console.log("Products Data:", productsData);

      // Validate flash sale data
      if (!flashSaleData || !flashSaleData.flash_sale_id) {
        throw new Error("Dữ liệu Flash Sale không hợp lệ");
      }

      // FIXED: Ensure flashSaleProducts have product data
      if (flashSaleData.flashSaleProducts) {
        flashSaleData.flashSaleProducts = flashSaleData.flashSaleProducts.map((fsp: any) => {
          // If product is missing, try to find it in products list
          if (!fsp.product || !fsp.product.price) {
            const foundProduct = productsData.find((p: any) => 
              String(p.product_id) === String(fsp.product_id)
            );
            
            if (foundProduct) {
              return {
                ...fsp,
                product: {
                  product_id: foundProduct.product_id,
                  name: foundProduct.product_name || foundProduct.name,
                  price: foundProduct.selling_price || foundProduct.price || 0,
                  ...foundProduct
                }
              };
            } else {
              console.warn(`Product ${fsp.product_id} not found`);
              // Return with default product data
              return {
                ...fsp,
                product: {
                  product_id: fsp.product_id,
                  name: `Product ${fsp.product_id}`,
                  price: fsp.flash_sale_price * 1.25, // Estimate original price
                }
              };
            }
          }
          return fsp;
        });
      }

      setFlashSale(flashSaleData);
      setProducts(productsData);

      // Check if editable
      if (!flashSaleService.isEditable(flashSaleData.status)) {
        setError(
          `Flash Sale đã ${flashSaleService.getStatusLabel(
            flashSaleData.status
          )} và không thể chỉnh sửa`
        );
      }
    } catch (err: any) {
      console.error("Error loading data:", err);

      if (err.response?.status === 404) {
        setError("Không tìm thấy Flash Sale này");
      } else if (err.response?.status === 403) {
        setError("Bạn không có quyền chỉnh sửa Flash Sale này");
      } else {
        setError(err.message || "Không thể tải dữ liệu Flash Sale");
      }

      toast.error("Không thể tải dữ liệu Flash Sale");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (
    data: CreateFlashSaleDto,
    newProducts: AddProductToFlashSaleDto[]
  ) => {
    if (!flashSale) return;

    try {
      setIsSubmitting(true);
      toast.loading("Đang cập nhật Flash Sale...", { id: "update-fs" });

      // Step 1: Update basic info
      await flashSaleService.updateFlashSale(flash_sale_id, {
        name: data.name,
        description: data.description,
        start_time: data.start_time,
        end_time: data.end_time,
      });

      toast.loading("Đang cập nhật sản phẩm...", { id: "update-fs" });

      // Step 2: Calculate product changes
      const currentProductIds =
        flashSale.flashSaleProducts?.map((p) => p.product_id) || [];
      const newProductIds = newProducts.map((p) => p.product_id);

      const toRemove = currentProductIds.filter(
        (id) => !newProductIds.includes(id)
      );
      const toAdd = newProducts.filter(
        (p) => !currentProductIds.includes(p.product_id)
      );
      const toUpdate = newProducts.filter((p) =>
        currentProductIds.includes(p.product_id)
      );

      let operations = {
        removed: 0,
        added: 0,
        updated: 0,
        failed: 0,
        failedItems: [] as string[],
      };

      // Step 3: Remove products (only for UPCOMING)
      if (flashSale.status === "UPCOMING" && toRemove.length > 0) {
        for (const productId of toRemove) {
          try {
            await flashSaleService.removeProductFromFlashSale(
              flash_sale_id,
              productId
            );
            operations.removed++;
          } catch (err: any) {
            console.error(`Failed to remove product ${productId}:`, err);
            operations.failed++;
            operations.failedItems.push(`Xóa sản phẩm ${productId}`);
          }
        }
      }

      // Step 4: Add new products (only for UPCOMING)
      if (flashSale.status === "UPCOMING" && toAdd.length > 0) {
        for (const product of toAdd) {
          try {
            await flashSaleService.addProductToFlashSale(flash_sale_id, product);
            operations.added++;
          } catch (err: any) {
            console.error(`Failed to add product ${product.product_id}:`, err);
            operations.failed++;
            operations.failedItems.push(`Thêm sản phẩm ${product.product_id}`);
          }
        }
      }

      // Step 5: Update existing products
      for (const product of toUpdate) {
        try {
          await flashSaleService.updateFlashSaleProduct(
            flash_sale_id,
            product.product_id,
            {
              flash_sale_price: product.flash_sale_price,
            }
          );
          operations.updated++;
        } catch (err: any) {
          console.error(`Failed to update product ${product.product_id}:`, err);
          operations.failed++;
          operations.failedItems.push(`Cập nhật sản phẩm ${product.product_id}`);
        }
      }

      // Step 6: Show result
      const messages = [];
      if (operations.removed > 0)
        messages.push(`${operations.removed} sản phẩm đã xóa`);
      if (operations.added > 0)
        messages.push(`${operations.added} sản phẩm đã thêm`);
      if (operations.updated > 0)
        messages.push(`${operations.updated} sản phẩm đã cập nhật`);

      if (operations.failed === 0) {
        toast.success(
          `Flash Sale đã được cập nhật thành công!${
            messages.length > 0 ? " " + messages.join(", ") : ""
          }`,
          { id: "update-fs", duration: 5000 }
        );

        // Redirect after short delay
        setTimeout(() => {
          router.push("/admin/flash-sales");
        }, 1500);
      } else {
        toast.warning(
          `Flash Sale đã cập nhật nhưng có ${operations.failed} thao tác thất bại. ${operations.failedItems.join(", ")}`,
          { id: "update-fs", duration: 7000 }
        );
      }
    } catch (err: any) {
      console.error("Error updating flash sale:", err);

      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        "Có lỗi xảy ra khi cập nhật Flash Sale";

      toast.error(errorMessage, { id: "update-fs", duration: 5000 });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setCancelDialogOpen(true);
  };

  const confirmCancel = () => {
    router.push("/admin/flash-sales");
  };

  const handleRetry = () => {
    loadData();
  };

  // Calculate statistics
  const calculateStats = () => {
    if (!flashSale || !flashSale.flashSaleProducts || flashSale.flashSaleProducts.length === 0) {
      return null;
    }

    try {
      const totalProducts = flashSale.flashSaleProducts.length;
      
      // Calculate average discount
      const avgDiscount =
        flashSale.flashSaleProducts.reduce((sum, p) => {
          const originalPrice = p.product?.selling_price || 0;
          const flashPrice = p.flash_sale_price || 0;
          
          if (originalPrice > 0) {
            const discount = flashSaleService.calculateDiscount(
              originalPrice,
              flashPrice
            );
            return sum + discount;
          }
          return sum;
        }, 0) / totalProducts;

      return {
        totalProducts,
        avgDiscount: Math.round(avgDiscount),
      };
    } catch (error) {
      console.error("Error calculating stats:", error);
      return null;
    }
  };

  const stats = flashSale ? calculateStats() : null;

  // Loading state
  if (isLoading) {
    return (
      <div className="container max-w-7xl mx-auto py-8 px-4">
        {/* Header Skeleton */}
        <div className="mb-6">
          <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mb-2" />
          <div className="h-4 w-96 bg-gray-200 rounded animate-pulse" />
        </div>

        {/* Loading Card */}
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-12 h-12 animate-spin text-blue-600 mb-4" />
            <p className="text-lg font-medium text-gray-900 mb-2">
              Đang tải dữ liệu Flash Sale...
            </p>
            <p className="text-sm text-muted-foreground">
              Vui lòng đợi trong giây lát
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state - Flash Sale not found or permission denied
  if (error && !flashSale) {
    return (
      <div className="container max-w-7xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/admin/flash-sales"
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Quay lại danh sách
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">
            Chỉnh sửa Flash Sale
          </h1>
        </div>

        {/* Error Card */}
        <Card className="border-red-200 bg-red-50">
          <CardContent className="flex flex-col items-center justify-center py-20">
            <div className="rounded-full bg-red-100 p-4 mb-4">
              <AlertCircle className="w-12 h-12 text-red-600" />
            </div>
            <h3 className="text-xl font-semibold text-red-900 mb-2">
              Không thể tải Flash Sale
            </h3>
            <p className="text-red-700 text-center max-w-md mb-6">{error}</p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => router.push("/admin/flash-sales")}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Quay lại danh sách
              </Button>
              <Button onClick={handleRetry}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Thử lại
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Not editable state
  if (flashSale && !flashSaleService.isEditable(flashSale.status)) {
    return (
      <div className="container max-w-7xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/admin/flash-sales"
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Quay lại danh sách
          </Link>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-gray-900">
              {flashSale.name}
            </h1>
            <Badge
              variant="secondary"
              className={flashSaleService.getStatusColor(flashSale.status)}
            >
              {flashSaleService.getStatusLabel(flashSale.status)}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Flash Sale ID: {flash_sale_id}
          </p>
        </div>

        {/* Not Editable Alert */}
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle className="text-lg font-semibold">
            Không thể chỉnh sửa Flash Sale này
          </AlertTitle>
          <AlertDescription className="mt-2">
            Flash Sale đã{" "}
            <strong>
              {flashSaleService.getStatusLabel(flashSale.status)}
            </strong>{" "}
            và không thể chỉnh sửa. Chỉ có thể chỉnh sửa Flash Sale khi trạng
            thái là <strong>Sắp diễn ra</strong> hoặc{" "}
            <strong>Đang diễn ra</strong>.
          </AlertDescription>
        </Alert>

        {/* Flash Sale Info Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Thông tin Flash Sale</CardTitle>
            <CardDescription>
              Xem chi tiết Flash Sale (chỉ đọc)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Time */}
              <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-50">
                <Clock className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-700">Thời gian</p>
                  <p className="text-xs text-gray-600 mt-1">
                    {flashSale.start_time ? new Date(flashSale.start_time).toLocaleString("vi-VN") : "N/A"}
                  </p>
                  <p className="text-xs text-gray-600">
                    {flashSale.end_time ? new Date(flashSale.end_time).toLocaleString("vi-VN") : "N/A"}
                  </p>
                </div>
              </div>

              {/* Products */}
              <div className="flex items-start gap-3 p-4 rounded-lg bg-green-50">
                <Package className="w-5 h-5 text-green-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-700">Sản phẩm</p>
                  <p className="text-2xl font-bold text-green-700 mt-1">
                    {stats?.totalProducts || 0}
                  </p>
                </div>
              </div>


              {/* Discount */}
              <div className="flex items-start gap-3 p-4 rounded-lg bg-red-50">
                <TrendingDown className="w-5 h-5 text-red-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-700">Giảm TB</p>
                  <p className="text-2xl font-bold text-red-700 mt-1">
                    {stats?.avgDiscount || 0}%
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-center">
          <Button onClick={() => router.push("/admin/flash-sales")} size="lg">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Quay lại danh sách Flash Sale
          </Button>
        </div>
      </div>
    );
  }

  // Editable state - Show form
  const isOngoing = flashSale?.status === "ONGOING";

  return (
    <div className="container max-w-7xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/admin/flash-sales"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Quay lại danh sách
        </Link>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold text-gray-900">
            Chỉnh sửa Flash Sale
          </h1>
          <Badge
            variant="secondary"
            className={flashSaleService.getStatusColor(flashSale.status)}
          >
            {flashSaleService.getStatusLabel(flashSale.status)}
          </Badge>
        </div>
        <p className="text-muted-foreground">
          Cập nhật thông tin và sản phẩm cho Flash Sale
        </p>
      </div>

      {/* Status-specific warnings */}
      {isOngoing && (
        <Alert className="mb-6 border-orange-200 bg-orange-50">
          <AlertCircle className="h-5 w-5 text-orange-600" />
          <AlertTitle className="text-orange-900 font-semibold">
            Flash Sale đang diễn ra
          </AlertTitle>
          <AlertDescription className="text-orange-800 mt-2">
            Bạn có thể cập nhật thông tin cơ bản và điều chỉnh giá sản
            phẩm hiện có. <strong>Không thể thêm hoặc xóa sản phẩm</strong> khi
            Flash Sale đang diễn ra.
          </AlertDescription>
        </Alert>
      )}

      {/* Statistics Card */}
      {stats && (
        <Card className="mb-6 border-blue-200 bg-gradient-to-br from-blue-50 to-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Thống kê hiện tại</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-1">Sản phẩm</p>
                <p className="text-3xl font-bold text-blue-700">
                  {stats.totalProducts}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-1">
                  Giảm trung bình
                </p>
                <p className="text-3xl font-bold text-red-700">
                  {stats.avgDiscount}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Form */}
      <FlashSaleForm
        mode="edit"
        initialData={flashSale!}
        products={products}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
      />
        <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Rời khỏi trang chỉnh sửa?</AlertDialogTitle>
              <AlertDialogDescription>
                Các thay đổi chưa được lưu sẽ bị mất hoàn toàn.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Quay lại chỉnh sửa</AlertDialogCancel>
              <AlertDialogAction onClick={confirmCancel} className="bg-destructive hover:bg-destructive/90">
                Rời khỏi trang
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      {/* Loading overlay when submitting */}
      {isSubmitting && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-80">
            <CardContent className="flex flex-col items-center py-8">
              <Loader2 className="w-12 h-12 animate-spin text-blue-600 mb-4" />
              <p className="text-lg font-medium">Đang xử lý...</p>
              <p className="text-sm text-muted-foreground mt-2">
                Vui lòng không tắt trang
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}