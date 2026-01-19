"use client";

import { useParams, useRouter } from "next/navigation";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Edit,
  Trash2,
  Package,
  Calendar,
  TrendingUp,
  DollarSign,
  Loader2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { productService } from "@/services/productService";
import { ProductResponseDto } from "@/types/api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const ProductDetail = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string | undefined;

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [product, setProduct] = useState<ProductResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);


  useEffect(() => {
    const loadProduct = async () => {
      if (!id) {
        toast.error("Không tìm thấy ID sản phẩm");
        router.replace("/admin/products");
        return;
      }

      try {
        setLoading(true);
        const productData = await productService.getProductById(Number(id));
        setProduct(productData);
      } catch (error: any) {
        toast.error(error.message || "Không thể tải thông tin sản phẩm");
        router.replace("/admin/products");
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id, router]);

  // Hook này phải nằm trước mọi return
  useEffect(() => {
    if (product?.images && product.images.length > 0) {
      const primaryIndex = product.images.findIndex(img => img.is_primary);
      setSelectedImageIndex(primaryIndex >= 0 ? primaryIndex : 0);
    }
  }, [product?.images]);

  // === LOADING STATE ===
  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  // === KHÔNG TÌM THẤY SẢN PHẨM ===
  if (!product) {
    return null; // Bây giờ an toàn vì không còn Hook nào sau đây
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const getStatusBadge = (isActive: boolean, stockQuantity: number) => {
    if (!isActive) {
      return { label: 'Tạm ngưng', variant: 'secondary' as const };
    }
    if (stockQuantity === 0) {
      return { label: 'Hết hàng', variant: 'destructive' as const };
    }
    return { label: 'Đang bán', variant: 'default' as const };
  };

  const handleDelete = async () => {
    try {
      await productService.deleteProduct(product.product_id);
      toast.success("Đã xóa sản phẩm thành công");
      router.push("/admin/products");
    } catch (error: any) {
      toast.error(error.message || "Không thể xóa sản phẩm");
    }
  };

  const status = getStatusBadge(product.is_active, product.stock_quantity);
  const primaryImage = product.images?.find(img => img.is_primary) || product.images?.[0];

  const getImageDisplayUrl = (url: string | undefined): string => {
    if (!url) return "/placeholder.svg";
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
      return url;
    }
    const backendBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
    const cleanPath = url.startsWith('/') ? url : `/${url}`;
    return `${backendBaseUrl}${cleanPath}`;
  };

  const selectedImage = product.images?.[selectedImageIndex] || primaryImage;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/admin/products")}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">Chi tiết sản phẩm</h1>
              <p className="text-muted-foreground mt-1">ID: {product.product_id}</p>
            </div>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              onClick={() => router.push(`/admin/products/${id}/edit`)}
              className="flex-1 sm:flex-none"
            >
              <Edit className="w-4 h-4 mr-2" />
              Chỉnh sửa
            </Button>
            <Button
              variant="destructive"
              onClick={() => setShowDeleteDialog(true)}
              className="flex-1 sm:flex-none"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Xóa
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Product Info */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-xl mb-2">{product.product_name}</CardTitle>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={status.variant}>{status.label}</Badge>
                      <span className="text-sm text-muted-foreground">
                        SKU: <span className="font-mono">{product.sku}</span>
                      </span>
                      {product.is_featured && (
                        <Badge variant="default">Nổi bật</Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Images Gallery */}
                {product.images && product.images.length > 0 ? (
                  <div className="space-y-4">
                    <div className="w-full aspect-video bg-muted rounded-lg overflow-hidden border group cursor-pointer hover:opacity-90 transition-opacity">
                      <img
                        src={selectedImage ? getImageDisplayUrl(selectedImage.image_url) : "/placeholder.svg"}
                        alt={product.product_name}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/placeholder.svg";
                        }}
                      />
                    </div>

                    {product.images.length > 1 && (
                      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
                        {product.images.map((image, index) => (
                          <button
                            key={image.image_id || index}
                            type="button"
                            onClick={() => setSelectedImageIndex(index)}
                            className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                              selectedImageIndex === index
                                ? "border-accent ring-2 ring-accent ring-offset-2"
                                : image.is_primary
                                ? "border-accent/50"
                                : "border-transparent hover:border-muted-foreground/50"
                            }`}
                          >
                            <img
                              src={getImageDisplayUrl(image.image_url)}
                              alt={`${product.product_name} ${index + 1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = "/placeholder.svg";
                              }}
                            />
                            {image.is_primary && (
                              <div className="absolute top-1 right-1 bg-accent text-accent-foreground text-xs px-1.5 py-0.5 rounded font-medium">
                                Chính
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="text-sm text-muted-foreground text-center">
                      Ảnh {selectedImageIndex + 1} / {product.images.length}
                    </div>
                  </div>
                ) : (
                  <div className="w-full aspect-video bg-muted rounded-lg flex items-center justify-center">
                    <Package className="w-20 h-20 text-muted-foreground" />
                  </div>
                )}

                <Separator />

                <div>
                  <h3 className="font-semibold mb-2">Mô tả ngắn</h3>
                  <p className="text-muted-foreground">
                    {product.short_description || "Chưa có mô tả ngắn"}
                  </p>
                </div>

                {product.full_description && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="font-semibold mb-2">Mô tả chi tiết</h3>
                      <p className="text-muted-foreground whitespace-pre-line">
                        {product.full_description}
                      </p>
                    </div>
                  </>
                )}

                {product.specifications && Object.keys(product.specifications).length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="font-semibold mb-2">Thông số kỹ thuật</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Object.entries(product.specifications).map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className="text-muted-foreground capitalize">{key}:</span>
                            <span className="font-medium">{String(value)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <Separator />

                <div className="space-y-3">
                  <h3 className="font-semibold">Thông tin chi tiết</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Danh mục:</span>
                      <span className="font-medium">{product.category.name}</span>
                    </div>
                    {product.brand && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Thương hiệu:</span>
                        <span className="font-medium">{product.brand.brand_name}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Tồn kho:</span>
                      <span
                        className={
                          product.stock_quantity <= 5
                            ? "font-semibold text-[hsl(var(--warning))]"
                            : "font-medium"
                        }
                      >
                        {product.stock_quantity}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Đã bán:</span>
                      <span className="font-medium">{product.sold_count || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Lượt xem:</span>
                      <span className="font-medium">{product.view_count || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Đánh giá:</span>
                      <span className="font-medium">
                        {product.rating ? `${product.rating.toFixed(1)} ⭐` : "Chưa có"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Ngày tạo:</span>
                      <span className="font-medium">{formatDate(product.created_at)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Cập nhật:</span>
                      <span className="font-medium">{formatDate(product.updated_at)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Giá bán</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-3xl font-bold text-accent">
                      {formatCurrency(product.selling_price)}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">Giá bán</p>
                  </div>
                  {product.original_price > product.selling_price && (
                    <div>
                      <p className="text-lg line-through text-muted-foreground">
                        {formatCurrency(product.original_price)}
                      </p>
                      <p className="text-sm text-[hsl(var(--success))] mt-1">
                        Giảm {Math.round((1 - product.selling_price / product.original_price) * 100)}%
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Thống kê</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="w-10 h-10 rounded-lg bg-[hsl(var(--success))]/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-[hsl(var(--success))]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Đã bán</p>
                    <p className="text-xl font-bold">{product.sold_count || 0}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-accent" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Doanh thu</p>
                    <p className="text-lg font-bold">
                      {formatCurrency(product.selling_price * (product.sold_count || 0))}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="w-10 h-10 rounded-lg bg-[hsl(var(--warning))]/10 flex items-center justify-center">
                    <Package className="w-5 h-5 text-[hsl(var(--warning))]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Tồn kho</p>
                    <p className="text-xl font-bold">{product.stock_quantity}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Ngày tạo</p>
                    <p className="text-base font-medium">{formatDate(product.created_at)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa sản phẩm</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa sản phẩm "{product.product_name}"? Hành động này
              không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Xóa sản phẩm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default ProductDetail;