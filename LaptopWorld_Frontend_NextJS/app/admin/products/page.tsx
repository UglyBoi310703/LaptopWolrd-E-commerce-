"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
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
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Package,
  Filter,
  Loader2,
} from "lucide-react";
import { productService, AdminProductFilters } from "@/services/productService";
import { categoryService } from "@/services/categoryService";
import { ProductResponseDto } from "@/types/api";
import { PaginationControls } from "@/components/ui/pagination-controls";

const Products = () => {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState<ProductResponseDto[]>([]);
  const [categories, setCategories] = useState<{ category_id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<"all" | boolean>("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Reset page to 1 when filters change
  useEffect(() => {
    if (authorized) {
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized, selectedCategory, selectedStatus]);

  // Load data when page or filters change
  useEffect(() => {
    if (authorized) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized, page, selectedCategory, selectedStatus]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load categories
      const categoriesData = await categoryService.getCategories(null,null,null);
      setCategories(categoriesData.map((cat: any) => ({ category_id: cat.category_id, name: cat.name })));

      // Load products using admin endpoint
      const filters: AdminProductFilters = {
        page,
        limit: 10,
      };

      if (searchQuery) {
        filters.search = searchQuery;
      }

      if (selectedCategory) {
        filters.categoryId = selectedCategory;
      }

      if (selectedStatus !== "all") {
        filters.isActive = selectedStatus;
      }

      const response = await productService.getAdminProducts(filters);
      console.log("API Response:", response.data.data.items);
      console.log("Response items:", response?.items);
      console.log("Response type:", typeof response);
      
      // Handle different response structures
      const items = response.data?.data?.items || response.items || [];
      const totalCount = response.data?.data?.total || response.total || items.length;
      const totalPagesCount = response.data?.data?.totalPages || response.totalPages || Math.ceil(totalCount / 10);
   
      setProducts(items);
      setTotal(totalCount);
      setTotalPages(totalPagesCount);
      
    } catch (error: any) {
      toast.error(error.message || "Không thể tải danh sách sản phẩm");
    } finally {
      setLoading(false);
    }
  };

  if (!authorized) {
    return null;
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  // Helper to get full image URL for display
  // Backend stores images as relative paths like "/uploads/products/..."
  // We need to convert to full URL for display
  const getImageDisplayUrl = (url: string | undefined): string => {
    if (!url) return "/placeholder.svg";
    
    // If it's already a full URL (http/https), return as is
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    // If it's a blob URL (preview), return as is
    if (url.startsWith('blob:')) {
      return url;
    }
    // If it's a relative path, convert to full URL
    // Backend API base URL without /api suffix
    const backendBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
    // Remove leading slash if present to avoid double slash
    const cleanPath = url.startsWith('/') ? url : `/${url}`;
    return `${backendBaseUrl}${cleanPath}`;
  };

  const getStatusBadge = (isActive: boolean, stockQuantity: number) => {
    if (!isActive) {
      return { label: 'Tạm ngưng', variant: 'secondary', color: 'bg-gray-100 text-gray-800' as const };
    }
    if (stockQuantity === 0) {
      return { label: 'Hết hàng', variant: 'destructive', color: 'bg-red-100 text-red-800' as const };
    }
    return { label: 'Đang bán', variant: 'default', color: 'bg-green-100 text-green-800' as const };
  };

  const handleDelete = (productId: number) => {
    setProductToDelete(productId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (productToDelete) {
      try {
        await productService.deleteProduct(productToDelete);
        toast.success("Đã xóa sản phẩm thành công");
        setDeleteDialogOpen(false);
        setProductToDelete(null);
        loadData();
      } catch (error: any) {
        toast.error(error.message || "Không thể xóa sản phẩm");
      }
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Quản lý Sản phẩm</h1>
            <p className="text-muted-foreground mt-1">
              Quản lý toàn bộ sản phẩm trong cửa hàng
            </p>
          </div>
          <Button
            size="lg"
            className="w-full md:w-auto"
            onClick={() => router.push("/admin/products/create")}
          >
            <Plus className="w-5 h-5 mr-2" />
            Thêm sản phẩm
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4">
              {/* Search */}
              <div className="md:col-span-5 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm kiếm theo tên hoặc SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setPage(1);
                      loadData();
                    }
                  }}
                  className="pl-9 h-11"
                />
              </div>

              {/* Category Filter */}
              <div className="md:col-span-3">
                <Select 
                  value={selectedCategory ? String(selectedCategory) : "all"} 
                  onValueChange={(value) => {
                    setSelectedCategory(value === "all" ? undefined : Number(value));
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Danh mục" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.category_id} value={String(category.category_id)}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Status Filter */}
              <div className="md:col-span-3">
                <Select 
                  value={selectedStatus === "all" ? "all" : String(selectedStatus)} 
                  onValueChange={(value) => {
                    setSelectedStatus(value === "all" ? "all" : value === "true");
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả</SelectItem>
                    <SelectItem value="true">Đang bán</SelectItem>
                    <SelectItem value="false">Tạm ngưng</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Clear Filters - Mobile Only */}
              <div className="md:col-span-1">
                <Button
                  variant="outline"
                  className="w-full h-11"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory(undefined);
                    setSelectedStatus("all");
                    setPage(1);
                    loadData();
                  }}
                >
                  <Filter className="w-4 h-4 md:mr-0 mr-2" />
                  <span className="md:hidden">Xóa bộ lọc</span>
                </Button>
              </div>
            </div>

            {/* Results count */}
            <div className="mt-4 text-sm text-muted-foreground">
              Hiển thị <span className="font-semibold text-foreground">{products?.length || 0}</span> sản phẩm
            </div>
          </CardContent>
        </Card>

        {/* Products Table - Desktop */}
        <Card className="hidden md:block">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Sản phẩm
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      SKU
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Danh mục
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Giá
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Tồn kho
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Đã bán
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Trạng thái
                    </th>
                    <th className="text-right py-4 px-6 text-sm font-medium text-muted-foreground">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                      </td>
                    </tr>
                  ) : !products || products.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-muted-foreground">
                        {loading ? "Đang tải..." : "Không có sản phẩm nào"}
                        {process.env.NODE_ENV === 'development' && (
                          <div className="text-xs mt-2">
                            Debug: products = {JSON.stringify(products?.length || 0)} items
                          </div>
                        )}
                      </td>
                    </tr>
                  ) : (
                    (products || []).map((product) => {
                      const status = getStatusBadge(product.is_active, product.stock_quantity);
                      const primaryImage = product.images?.find(img => img.is_primary) || product.images?.[0];
                      return (
                        <tr
                          key={product.product_id}
                          className="border-b hover:bg-muted/50 transition-colors"
                        >
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                                {primaryImage ? (
                                  <img 
                                    src={getImageDisplayUrl(primaryImage.image_url)} 
                                    alt={product.product_name} 
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).src = "/placeholder.svg";
                                    }}
                                  />
                                ) : (
                                  <Package className="w-6 h-6 text-muted-foreground" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium truncate">{product.product_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  ID: {product.product_id}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-sm font-mono">{product.sku}</td>
                          <td className="py-4 px-6 text-sm">{product.category.name}</td>
                          <td className="py-4 px-6 font-semibold">
                            {formatCurrency(product.selling_price)}
                          </td>
                          <td className="py-4 px-6">
                            <span
                              className={
                                product.stock_quantity <= 5
                                  ? "text-[hsl(var(--warning))] font-semibold"
                                  : "text-foreground"
                              }
                            >
                              {product.stock_quantity}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-sm text-muted-foreground">
                            {product.sold_count || 0}
                          </td>
                          <td className="py-4 px-6">
                            <Badge variant={status.variant as "secondary" | "destructive" | "default" | "outline"} className={status.color as string}>{status.label}</Badge>
                          </td>
                          <td className="py-4 px-6">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => router.push(`/admin/products/${product.product_id}`)}
                                >
                                  <Eye className="w-4 h-4 mr-2" />
                                  Xem chi tiết
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => router.push(`/admin/products/${product.product_id}/edit`)}
                                >
                                  <Edit className="w-4 h-4 mr-2" />
                                  Chỉnh sửa
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={() => handleDelete(product.product_id)}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Xóa
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Products Cards - Mobile/Tablet */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
          {loading ? (
            <div className="col-span-2 text-center py-8">
              <Loader2 className="w-6 h-6 animate-spin mx-auto" />
            </div>
          ) : !products || products.length === 0 ? (
            <div className="col-span-2 text-center py-8 text-muted-foreground">
              Không có sản phẩm nào
            </div>
          ) : (
            (products || []).map((product) => {
              const status = getStatusBadge(product.is_active, product.stock_quantity);
              const primaryImage = product.images?.find(img => img.is_primary) || product.images?.[0];
              return (
                <Card key={product.product_id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-4">
                    {/* Header */}
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-20 h-20 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {primaryImage ? (
                          <img 
                            src={getImageDisplayUrl(primaryImage.image_url)} 
                            alt={product.product_name} 
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/placeholder.svg";
                            }}
                          />
                        ) : (
                          <Package className="w-10 h-10 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base line-clamp-2 mb-1">
                          {product.product_name}
                        </h3>
                        <p className="text-xs text-muted-foreground mb-1">
                          SKU: {product.sku}
                        </p>
                        <Badge variant={status.variant as "secondary" | "destructive" | "default" | "outline"} className={`text-xs ${status.color as string}`}>
                          {status.label}
                        </Badge>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="space-y-2 mb-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Danh mục:</span>
                        <span className="font-medium">{product.category.name}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Giá:</span>
                        <span className="font-bold text-accent">
                          {formatCurrency(product.selling_price)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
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
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Đã bán:</span>
                        <span className="font-medium">{product.sold_count || 0}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-3 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => router.push(`/admin/products/${product.product_id}`)}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Xem
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1"
                        onClick={() => router.push(`/admin/products/${product.product_id}/edit`)}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Sửa
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(product.product_id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Empty State */}
        {!loading && (!products || products.length === 0) && (
          <Card>
            <CardContent className="py-16 text-center">
              <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Không tìm thấy sản phẩm</h3>
              <p className="text-muted-foreground mb-6">
                Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory(undefined);
                  setSelectedStatus("all");
                  setPage(1);
                  loadData();
                }}
              >
                Xóa bộ lọc
              </Button>
                 {/* Pagination */}
      
            </CardContent>
            {!loading && products.length > 0 && (
        
        <CardFooter>
        <PaginationControls
          page={page}
          totalPages={totalPages}
          total={total}
          limit={10}
          onPageChange={setPage}
          loading={loading}
        />
      </CardFooter>
        )}
          </Card>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa sản phẩm</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa sản phẩm này? Hành động này không thể
              hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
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

export default Products;
