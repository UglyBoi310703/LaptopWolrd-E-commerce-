"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  FolderTree,
  Filter,
} from "lucide-react";
import { categoryService } from "@/services/categoryService";
import { CategoryResponseDto, CategoryFilterDto } from "@/types/api";
import { toast } from "sonner";

const Categories = () => {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryResponseDto | null>(null);
  const [categories, setCategories] = useState<CategoryResponseDto[]>([]);
 
//call api to get categories
useEffect(() => {
  const fetchCategories = async () => {
    const categories = await categoryService.getCategories(searchQuery, selectedStatus === 'all' ? undefined : selectedStatus === 'true' ? true : false, undefined);
    setCategories(categories);
  };
  fetchCategories();
}, [searchQuery,selectedStatus]);
  // Filter categories
  const filteredCategories = categories.filter((category: CategoryResponseDto) => {
    return category.name.toLowerCase().includes(searchQuery.toLowerCase());
  });
  
  // Debug: Log first category to check structure
  if (filteredCategories.length > 0) {
    console.log('Sample category data:', filteredCategories[0]);
    console.log('Available fields:', Object.keys(filteredCategories[0]));
  }
  // Check if user is authorized
  if (!authorized) {
    return null;
  }

  
  const handleDelete = (category: CategoryResponseDto) => {
    setCategoryToDelete(category as CategoryResponseDto);
    setDeleteDialogOpen(true);
  };

  const getStatusBadge = (status: boolean) => {
    const config = {
      null: { label: 'Tất cả', variant: 'secondary', color: 'bg-gray-100 text-gray-800' as const },
      active: { label: 'Đang hoạt động', variant: 'default', color: 'bg-green-100 text-green-800' as const },
      inactive: { label: 'Tạm ngưng', variant: 'secondary', color: 'bg-red-100 text-red-800' as const },
    };
    return config[status ? 'active' : 'inactive'];
  };

  // Helper function to get products count safely
  const getProductsCount = (category: CategoryResponseDto): number => {
    // Use product_count field (API returns this)
    if (category.product_count !== undefined && category.product_count !== null) {
      return category.product_count;
    }
    // Fallback: calculate from products array if available
    if (category.products?.total !== undefined) {
      return category.products.total;
    }
    if (category.products?.items?.length !== undefined) {
      return category.products.items.length;
    }
    // Default to 0 if nothing available
    return 0;
  };

  // Helper to get full image URL for display
  // Backend stores images as relative paths like "/uploads/category/..."
  // We need to convert to full URL for display
  const getImageDisplayUrl = (url?: string): string => {
    if (!url) return "/placeholder.svg";
    
    // Nếu là blob (preview mới chọn)
    if (url.startsWith("blob:")) return url;
    
    // Nếu đã là URL đầy đủ (http/https) → dùng luôn (Cloudinary hoặc backend thật)
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    
    // Chỉ xử lý trường hợp backend trả về đường dẫn local (cũ)
    const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
    const cleanPath = url.startsWith('/') ? url.slice(1) : url;
    return `${baseUrl}/${cleanPath}`;
  };


  const confirmDelete = () => {
    if (categoryToDelete) {
      toast.success(`Đã xóa danh mục "${categoryToDelete.category_id}" thành công`);
      setDeleteDialogOpen(false);
      setCategoryToDelete(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Quản lý Danh mục</h1>
            <p className="text-muted-foreground mt-1">
              Quản lý danh mục sản phẩm trong cửa hàng
            </p>
          </div>
          <Button
            size="lg"
            className="w-full md:w-auto"
            onClick={() => router.push("/admin/categories/create")}
          >
            <Plus className="w-5 h-5 mr-2" />
            Thêm danh mục
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4">
              {/* Search */}
              <div className="md:col-span-8 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm kiếm theo tên hoặc slug..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-11"
                />
              </div>

              {/* Status Filter */}
              <div className="md:col-span-3">
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả</SelectItem>
                    <SelectItem value="true">Đang hoạt động</SelectItem>
                    <SelectItem value="false">Tạm ngưng</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Clear Filters */}
              <div className="md:col-span-1">
                <Button
                  variant="outline"
                  className="w-full h-11"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedStatus("all");
                  }}
                >
                  <Filter className="w-4 h-4 md:mr-0 mr-2" />
                  <span className="md:hidden">Xóa bộ lọc</span>
                </Button>
              </div>
            </div>

            {/* Results count */}
            <div className="mt-4 text-sm text-muted-foreground">
              Hiển thị{" "}
              <span className="font-semibold text-foreground">
                {filteredCategories.length}
              </span>{" "}
              danh mục
            </div>
          </CardContent>
        </Card>

        {/* Categories Table - Desktop */}
        <Card className="hidden md:block">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Danh mục
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Slug
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Mô tả
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Sản phẩm
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Trạng thái
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Ngày tạo
                    </th>
                    <th className="text-right py-4 px-6 text-sm font-medium text-muted-foreground">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.map((category) => {
                    const status = getStatusBadge((category as any).is_active);
                    return (
                      <tr
                        key={category.category_id}
                        className="border-b hover:bg-muted/50 transition-colors"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                              {category.image_url ? (
                                <img
                                  src={getImageDisplayUrl(category.image_url)}
                                  alt={category.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = "/placeholder.svg";
                                  }}
                                />
                              ) : (
                                <FolderTree className="w-6 h-6 text-muted-foreground" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium">{category.name}</p>
                              <p className="text-xs text-muted-foreground">
                                ID: {category.category_id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-sm font-mono">
                          {category.slug}
                        </td>
                        <td className="py-4 px-6 text-sm text-muted-foreground max-w-xs truncate">
                          {category.description || "—"}
                        </td>
                        <td className="py-4 px-6 font-semibold">
                          {getProductsCount(category)}
                        </td>
                        <td className="py-4 px-6">
                          <Badge variant={status.variant as "secondary" | "destructive" | "default" | "outline"} className={status.color}>{status.label}</Badge>
                        </td>
                        <td className="py-4 px-6 text-sm text-muted-foreground">
                          {category.createdAt}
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
                                onClick={() =>
                                  router.push(`/admin/categories/${category.category_id}`)
                                }
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Xem chi tiết
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  router.push(`/admin/categories/${category.category_id}/edit`)
                                }
                              >
                                <Edit className="w-4 h-4 mr-2" />
                                Chỉnh sửa
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleDelete(category)}
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Xóa
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Categories Cards - Mobile/Tablet */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
          {filteredCategories.map((category) => {
            const status = getStatusBadge((category as any).is_active);
            return (
              <Card key={category.category_id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-4">
                  {/* Header */}
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {category.image_url ? (
                        <img
                          src={getImageDisplayUrl(category.image_url)}
                          alt={category.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/placeholder.svg";
                          }}
                        />
                      ) : (
                        <FolderTree className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-base mb-1">
                        {category.name}
                      </h3>
                      <p className="text-xs text-muted-foreground font-mono mb-1">
                        {category.slug}
                      </p>
                      <Badge variant={status.variant as "secondary" | "destructive" | "default" | "outline"} className={status.color}>
                        {status.label}
                      </Badge>
                    </div>
                  </div>

                  {/* Description */}
                  {category.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                      {category.description}
                    </p>
                  )}

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-2 py-2 border-t border-b mb-3">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Sản phẩm</p>
                      <p className="text-base font-bold mt-0.5">
                        {getProductsCount(category)}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Ngày tạo</p>
                      <p className="text-sm font-medium mt-0.5">
                        {category.createdAt}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => router.push(`/admin/categories/${category.category_id}`)}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Xem
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1"
                      onClick={() =>
                        router.push(`/admin/categories/${category.category_id}/edit`)
                      }
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Sửa
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(category)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Empty State */}
        {filteredCategories.length === 0 && (
          <Card>
            <CardContent className="py-16 text-center">
              <FolderTree className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                Không tìm thấy danh mục
              </h3>
              <p className="text-muted-foreground mb-6">
                Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedStatus("all");
                }}
              >
                Xóa bộ lọc
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa danh mục</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa danh mục "
              <strong>{categoryToDelete?.name}</strong>"? Danh mục này có{" "}
              <strong>{categoryToDelete ? getProductsCount(categoryToDelete) : 0} sản phẩm</strong>. Hành
              động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Xóa danh mục
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default Categories;
