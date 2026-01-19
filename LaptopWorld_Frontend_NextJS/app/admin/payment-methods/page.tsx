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
  CreditCard,
  Filter,
} from "lucide-react";
import { paymentMethodService } from "@/services/paymentMethodService";
import { PaymentMethodResponseDto } from "@/types/api";
import { toast } from "sonner";

const PaymentMethods = () => {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [paymentMethodToDelete, setPaymentMethodToDelete] =
    useState<PaymentMethodResponseDto | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<
    PaymentMethodResponseDto[]
  >([]);
  const [loading, setLoading] = useState(true);

  // Fetch payment methods
  useEffect(() => {
    const fetchPaymentMethods = async () => {
      try {
        setLoading(true);
        const params: any = {};
        if (selectedStatus !== "all") {
          params.is_active = selectedStatus === "true";
        }
        if (searchQuery) {
          params.search = searchQuery;
        }
        const methods = await paymentMethodService.getPaymentMethods(params);
        setPaymentMethods(methods);
      } catch (error: any) {
        console.error("Error fetching payment methods:", error);
        toast.error("Không thể tải danh sách phương thức thanh toán");
      } finally {
        setLoading(false);
      }
    };
    fetchPaymentMethods();
  }, [searchQuery, selectedStatus]);

  // Filter payment methods
  const filteredPaymentMethods = paymentMethods.filter((method) => {
    const matchesSearch =
      method.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      method.code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  // Check if user is authorized
  if (!authorized) {
    return null;
  }

  const handleDelete = (method: PaymentMethodResponseDto) => {
    setPaymentMethodToDelete(method);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (paymentMethodToDelete) {
      try {
        await paymentMethodService.deletePaymentMethod(
          paymentMethodToDelete.payment_method_id
        );
        toast.success(
          `Đã xóa phương thức thanh toán "${paymentMethodToDelete.name}" thành công`
        );
        setPaymentMethods((prev) =>
          prev.filter(
            (m) =>
              m.payment_method_id !== paymentMethodToDelete.payment_method_id
          )
        );
        setDeleteDialogOpen(false);
        setPaymentMethodToDelete(null);
      } catch (error: any) {
        console.error("Error deleting payment method:", error);
        toast.error(
          error?.response?.data?.message ||
            "Không thể xóa phương thức thanh toán"
        );
      }
    }
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive
      ? { label: "Đang hoạt động", variant: "default" as const, color: "bg-green-100 text-green-800" as const }
      : { label: "Tạm ngưng", variant: "secondary" as const, color: "bg-red-100 text-red-800" as const };
  };

  const getImageDisplayUrl = (url?: string): string => {
    if (!url) return "/placeholder.svg";
    if (url.startsWith("blob:")) return url;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") ||
      "http://localhost:5000";
    const cleanPath = url.startsWith("/") ? url.slice(1) : url;
    return `${baseUrl}/${cleanPath}`;
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Đang tải...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">
              Quản lý Phương thức Thanh toán
            </h1>
            <p className="text-muted-foreground mt-1">
              Quản lý các phương thức thanh toán trong cửa hàng
            </p>
          </div>
          <Button
            size="lg"
            className="w-full md:w-auto"
            onClick={() => router.push("/admin/payment-methods/create")}
          >
            <Plus className="w-5 h-5 mr-2" />
            Thêm phương thức thanh toán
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
                  placeholder="Tìm kiếm theo tên hoặc mã..."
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
                {filteredPaymentMethods.length}
              </span>{" "}
              phương thức thanh toán
            </div>
          </CardContent>
        </Card>

        {/* Payment Methods Table - Desktop */}
        <Card className="hidden md:block">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Phương thức
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Mã
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Mô tả
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">
                      Thứ tự hiển thị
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
                  {filteredPaymentMethods.map((method) => {
                    const status = getStatusBadge(method.is_active);
                    return (
                      <tr
                        key={method.payment_method_id}
                        className="border-b hover:bg-muted/50 transition-colors"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                              {method.icon_url ? (
                                <img
                                  src={getImageDisplayUrl(method.icon_url)}
                                  alt={method.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src =
                                      "/placeholder.svg";
                                  }}
                                />
                              ) : (
                                <CreditCard className="w-6 h-6 text-muted-foreground" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium">{method.name}</p>
                              <p className="text-xs text-muted-foreground">
                                ID: {method.payment_method_id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <Badge variant="outline" className="font-mono">
                            {method.code}
                          </Badge>
                        </td>
                        <td className="py-4 px-6 text-sm text-muted-foreground max-w-xs truncate">
                          {method.description || "—"}
                        </td>
                        <td className="py-4 px-6 font-semibold">
                          {method.display_order}
                        </td>
                        <td className="py-4 px-6">
                          <Badge variant={status.variant as "secondary" | "destructive" | "default" | "outline"} className={status.color}>{status.label}</Badge>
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
                                  router.push(
                                    `/admin/payment-methods/${method.payment_method_id}`
                                  )
                                }
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Xem chi tiết
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  router.push(
                                    `/admin/payment-methods/${method.payment_method_id}/edit`
                                  )
                                }
                              >
                                <Edit className="w-4 h-4 mr-2" />
                                Chỉnh sửa
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleDelete(method)}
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

        {/* Payment Methods Cards - Mobile/Tablet */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
          {filteredPaymentMethods.map((method) => {
            const status = getStatusBadge(method.is_active);
            return (
              <Card
                key={method.payment_method_id}
                className="hover:shadow-lg transition-shadow"
              >
                <CardContent className="p-4">
                  {/* Header */}
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {method.icon_url ? (
                        <img
                          src={getImageDisplayUrl(method.icon_url)}
                          alt={method.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              "/placeholder.svg";
                          }}
                        />
                      ) : (
                        <CreditCard className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-base mb-1">
                        {method.name}
                      </h3>
                      <Badge variant={status.variant as "secondary" | "destructive" | "default" | "outline"} className={status.color}>
                        {status.label}
                      </Badge>
                    </div>
                  </div>

                  {/* Description */}
                  {method.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                      {method.description}
                    </p>
                  )}

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-2 py-2 border-t border-b mb-3">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">
                        Thứ tự hiển thị
                      </p>
                      <p className="text-base font-bold mt-0.5">
                        {method.display_order}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Ngày tạo</p>
                      <p className="text-sm font-medium mt-0.5">
                        {new Date(method.created_at).toLocaleDateString("vi-VN")}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() =>
                        router.push(
                          `/admin/payment-methods/${method.payment_method_id}`
                        )
                      }
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Xem
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1"
                      onClick={() =>
                        router.push(
                          `/admin/payment-methods/${method.payment_method_id}/edit`
                        )
                      }
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Sửa
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(method)}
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
        {filteredPaymentMethods.length === 0 && (
          <Card>
            <CardContent className="py-16 text-center">
              <CreditCard className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                Không tìm thấy phương thức thanh toán
              </h3>
              <p className="text-muted-foreground mb-6">
                {searchQuery || selectedStatus !== "all"
                  ? "Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm"
                  : "Bắt đầu bằng cách thêm phương thức thanh toán mới"}
              </p>
              {!searchQuery && selectedStatus === "all" && (
                <Button
                  onClick={() => router.push("/admin/payment-methods/create")}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Thêm phương thức thanh toán
                </Button>
              )}
              {(searchQuery || selectedStatus !== "all") && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedStatus("all");
                  }}
                >
                  Xóa bộ lọc
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Xác nhận xóa phương thức thanh toán
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa phương thức thanh toán "
              <strong>{paymentMethodToDelete?.name}</strong>"? Hành động này
              không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Xóa phương thức thanh toán
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default PaymentMethods;

