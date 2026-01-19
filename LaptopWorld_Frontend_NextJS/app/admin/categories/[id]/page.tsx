"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  ArrowLeft,
  Package,
  Image as ImageIcon,
  Tags,
  Edit,
  Trash2,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { categoryService } from "@/services/categoryService";
import { CategoryResponseDto } from "@/types/api";
import Link from "next/link";
import { AdminLayout } from "@/components/admin/AdminLayout";

export default function CategoryDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const categoryId = Number(id);

  const [category, setCategory] = useState<CategoryResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategory = async () => {
      if (!categoryId || isNaN(categoryId)) {
        setError("ID danh mục không hợp lệ");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await categoryService.getCategoryById(categoryId);
        setCategory(data);
      } catch (err: any) {
        console.error("Lỗi tải danh mục:", err);
        setError(err?.message || "Không thể tải thông tin danh mục");
        toast.error("Không thể tải thông tin danh mục");
      } finally {
        setLoading(false);
      }
    };

    fetchCategory();
  }, [categoryId]);

  const handleDelete = async () => {
    if (!confirm("Bạn có chắc muốn xóa danh mục này? Hành động không thể hoàn tác.")) return;

    try {
      await categoryService.deleteCategory(categoryId);
      toast.success("Xóa danh mục thành công!");
      router.push("/admin/categories");
    } catch (err: any) {
      toast.error(err?.message || "Xóa danh mục thất bại");
    }
  };

  const getImageUrl = (url?: string | null) => {
    if (!url) return "/placeholder.svg";
    if (url.startsWith("http")) return url;
    const base = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:5000";
    return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
  };

  if (loading) {
    return <CategoryDetailSkeleton />;
  }

  if (error || !category) {
    return (
      <AdminLayout>
      <div className="container py-10">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error || "Không tìm thấy danh mục"}</AlertDescription>
          </Alert>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="container max-w-5xl py-8 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => router.push("/admin/categories")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{category.name}</h1>
              <p className="text-muted-foreground">Chi tiết danh mục sản phẩm</p>
            </div>
          </div>

          <div className="flex gap-3">
            <Link href={`/admin/categories/${categoryId}/edit`}>
              <Button className="gap-2">
                <Edit className="h-4 w-4" />
                Chỉnh sửa
              </Button>
            </Link>
            <Button variant="destructive" onClick={handleDelete} className="gap-2">
              <Trash2 className="h-4 w-4" />
              Xóa
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Main Info + Image */}
          <div className="lg:col-span-2 space-y-6">
            {/* Image */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="w-5 h-5" />
                  Ảnh đại diện
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                  <img
                    src={getImageUrl(category.image_url)}
                    alt={category.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/placeholder.svg";
                    }}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Thông tin cơ bản
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Tên danh mục</p>
                  <p className="text-lg font-semibold">{category.name}</p>
                </div>
                <Separator />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Slug</p>
                  <code className="text-sm bg-muted px-2 py-1 rounded">{category.slug}</code>
                </div>
                {category.description && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Mô tả</p>
                      <p className="mt-1 text-foreground">{category.description}</p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Brands */}
            {category.brands && category.brands.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Tags className="w-5 h-5" />
                      Thương hiệu liên kết ({category.brands.length})
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {category.brands.map((brand) => (
                      <Badge key={brand.brand_id} variant="secondary" className="text-sm py-1.5 px-3">
                        {brand ? (
                          <img
                            src={getImageUrl(brand.image_url)}
                            alt={brand.brand_name}
                            className="w-4 h-4 mr-2 rounded object-contain"
                            onError={(e) => (e.target as HTMLImageElement).style.display = "none"}
                          />
                        ) : null}
                        {brand.brand_name}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right: Stats & Status */}
          <div className="space-y-6">
            {/* Status */}
            <Card>
              <CardHeader>
                <CardTitle>Trạng thái</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <Badge
                  variant={category.is_active ? "default" : "secondary"}
                  className="text-sm py-1.5 px-4"
                >
                  {category.is_active ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Đang hoạt động
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 mr-2" />
                      Tạm ngưng
                    </>
                  )}
                </Badge>
              </CardContent>
            </Card>

            {/* Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Thống kê</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between py-3">
                  <span className="text-muted-foreground">Số sản phẩm</span>
                  <span className="text-2xl font-bold">{category.product_count || 0}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between py-3">
                  <span className="text-muted-foreground">Thương hiệu</span>
                  <span className="text-2xl font-bold">{category.brands?.length || 0}</span>
                </div>
              </CardContent>
            </Card>

            {/* Metadata */}
            <Card>
              <CardHeader>
                <CardTitle>Thông tin khác</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <div>
                  <strong>Tạo lúc:</strong>{" "}
                  {new Date(category.createdAt).toLocaleDateString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
                <div>
                  <strong>Cập nhật:</strong>{" "}
                  {new Date(category.updatedAt).toLocaleDateString("vi-VN")}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

// Skeleton khi đang load
function CategoryDetailSkeleton() {
  return (
   <AdminLayout>
     <div className="container py-8 space-y-8">
      <div className="flex items-center gap-4">
        <Skeleton className="h-10 w-10" />
        <Skeleton className="h-10 w-64" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Skeleton className="aspect-video rounded-lg" />
          <Card>
            <CardHeader><Skeleton className="h-6 w-48" /></CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-32" />
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-6 w-32" /></CardHeader>
              <CardContent><Skeleton className="h-10 w-full" /></CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
   </AdminLayout>
  );
}