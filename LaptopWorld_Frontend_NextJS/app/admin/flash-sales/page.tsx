"use client";

import { useState, useEffect } from "react";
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
  Clock,
  Package,
} from "lucide-react";

import { flashSaleService } from "@/services/flashSaleService";
import { FlashSaleResponseDto, FlashSaleStatus } from "@/types/api";
import { toast } from "sonner";

const FlashSales = () => {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [flashSaleToDelete, setFlashSaleToDelete] = useState<FlashSaleResponseDto | null>(null);
  const [flashSales, setFlashSales] = useState<FlashSaleResponseDto[]>([]);

  // Fetch flash sales
  useEffect(() => {
    const fetchFlashSales = async () => {
      try {
        const response = await flashSaleService.adminGetFlashSales({
          search: searchQuery || undefined,
          status: selectedStatus === "all" ? undefined : selectedStatus as FlashSaleStatus,
        });
        console.log(response);
        setFlashSales(response.data.data || []);
      } catch (err) {
        toast.error("Không tải được danh sách Flash Sale");
      }
    };
    fetchFlashSales();
  }, [searchQuery, selectedStatus]);

  if (!authorized) return null;

  const handleDelete = (flashSale: FlashSaleResponseDto) => {
    setFlashSaleToDelete(flashSale);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!flashSaleToDelete) return;

    try {
      await flashSaleService.updateFlashSale(flashSaleToDelete.flash_sale_id, {
        status: "CANCELLED" as FlashSaleStatus,
      });
      toast.success(`Đã hủy Flash Sale "${flashSaleToDelete.name}" thành công`);
      setFlashSales(prev => prev.filter(f => f.flash_sale_id !== flashSaleToDelete.flash_sale_id));
    } catch (err: any) {
      toast.error(err.message || "Hủy Flash Sale thất bại");
    } finally {
      setDeleteDialogOpen(false);
      setFlashSaleToDelete(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { label: string; variant: "default" | "secondary" | "destructive"; color: string }> = {
      UPCOMING: { label: "Sắp diễn ra", variant: "secondary", color: "bg-blue-100 text-blue-800" },
      ONGOING: { label: "Đang diễn ra", variant: "default", color: "bg-green-100 text-green-800" },
      ENDED: { label: "Đã kết thúc", variant: "secondary", color: "bg-gray-100 text-gray-800" },
      CANCELLED: { label: "Đã hủy", variant: "destructive", color: "bg-red-100 text-red-800" },
    };
    return config[status] || { label: status, variant: "secondary", color: "bg-gray-100 text-gray-800" };
  };

  const getProductsCount = (flashSale: FlashSaleResponseDto) => {
    return flashSale.flashSaleProducts?.length || 0;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Flash Sale</h1>
            <p className="text-muted-foreground mt-1">Quản lý chương trình Flash Sale</p>
          </div>
          <Button
            size="lg"
            onClick={() => router.push("/admin/flash-sales/create")}
            className="w-full md:w-auto"
          >
            <Plus className="w-5 h-5 mr-2" />
            Tạo Flash Sale
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm kiếm Flash Sale..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-11"
                />
              </div>
              <div className="md:col-span-3">
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả</SelectItem>
                    <SelectItem value="UPCOMING">Sắp diễn ra</SelectItem>
                    <SelectItem value="ONGOING">Đang diễn ra</SelectItem>
                    <SelectItem value="ENDED">Đã kết thúc</SelectItem>
                    <SelectItem value="CANCELLED">Đã hủy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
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
                  <span className="md:hidden">Xóa lọc</span>
                </Button>
              </div>
            </div>
            <div className="mt-4 text-sm text-muted-foreground">
              Hiển thị <span className="font-semibold text-foreground">{flashSales.length}</span> Flash Sale
            </div>
          </CardContent>
        </Card>

        {/* Desktop & Tablet Table */}
        <Card className="hidden md:block">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Tên Flash Sale</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Mô tả</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Sản phẩm</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Thời gian</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Trạng thái</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Ngày tạo</th>
                    <th className="text-right py-4 px-6 text-sm font-medium text-muted-foreground"></th>
                  </tr>
                </thead>
                <tbody>
                  {flashSales.map((flashSale) => {
                    const status = getStatusBadge(flashSale.status);
                    return (
                      <tr key={flashSale.flash_sale_id} className="border-b hover:bg-muted/50 transition-colors">
                        <td className="py-4 px-6">
                          <div className="font-medium">{flashSale.name}</div>
                          <div className="text-xs text-muted-foreground">ID: {flashSale.flash_sale_id}</div>
                        </td>
                        <td className="py-4 px-6 text-sm text-muted-foreground max-w-xs truncate">
                          {flashSale.description || "—"}
                        </td>
                        <td className="py-4 px-6 text-sm">
                          <Badge variant="outline">{getProductsCount(flashSale)} sản phẩm</Badge>
                        </td>
                        <td className="py-4 px-6 text-sm">
                          <div className="flex flex-col">
                            <span className="font-medium">{formatDate(flashSale.start_time)}</span>
                            <span className="text-muted-foreground">→ {formatDate(flashSale.end_time)}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <Badge variant={status.variant} className={status.color}>{status.label}</Badge>
                        </td>
                        <td className="py-4 px-6 text-sm text-muted-foreground">
                          {formatDate(flashSale.created_at)}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => router.push(`/admin/flash-sales/${flashSale.flash_sale_id}`)}>
                                <Eye className="w-4 h-4 mr-2" /> Xem chi tiết
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => router.push(`/admin/flash-sales/${flashSale.flash_sale_id}/edit`)}>
                                <Edit className="w-4 h-4 mr-2" /> Chỉnh sửa
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(flashSale)}>
                                <Trash2 className="w-4 h-4 mr-2" /> Hủy Flash Sale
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

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
          {flashSales.map((flashSale) => {
            const status = getStatusBadge(flashSale.status);
            return (
              <Card key={flashSale.flash_sale_id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-base line-clamp-1">{flashSale.name}</h3>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {flashSale.description || "Không có mô tả"}
                      </p>
                      <Badge variant={status.variant} className={`mt-2 text-xs ${status.color}`}>
                        {status.label}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 py-3 border-t border-b mb-3 text-sm">
                    <div>
                      <p className="text-muted-foreground text-xs">Sản phẩm</p>
                      <p className="font-bold">{getProductsCount(flashSale)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Thời gian</p>
                      <p className="text-xs">{formatDate(flashSale.start_time)} →</p>
                      <p className="text-xs">{formatDate(flashSale.end_time)}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => router.push(`/admin/flash-sales/${flashSale.flash_sale_id}`)}>
                      <Eye className="w-4 h-4 mr-1" /> Xem
                    </Button>
                    <Button variant="default" size="sm" className="flex-1" onClick={() => router.push(`/admin/flash-sales/${flashSale.flash_sale_id}/edit`)}>
                      <Edit className="w-4 h-4 mr-1" /> Sửa
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(flashSale)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Empty State */}
        {flashSales.length === 0 && (
          <Card>
            <CardContent className="py-16 text-center">
              <FolderTree className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Không tìm thấy Flash Sale</h3>
              <p className="text-muted-foreground mb-6">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
              <Button variant="outline" onClick={() => { setSearchQuery(""); setSelectedStatus("all"); }}>
                Xóa bộ lọc
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận hủy Flash Sale</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn hủy Flash Sale <strong>{flashSaleToDelete?.name}</strong>? 
              Flash Sale này có <strong>{flashSaleToDelete ? getProductsCount(flashSaleToDelete) : 0} sản phẩm</strong>. 
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Hủy Flash Sale
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default FlashSales;