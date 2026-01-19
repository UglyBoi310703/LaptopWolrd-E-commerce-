"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Search,
  Users,
  Shield,
  ShieldOff,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { AdminCustomerResponseDto } from "@/types/api";
import { adminService } from "@/services/adminService";

export default function AdminCustomers() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "blocked">("all");
  const [customers, setCustomers] = useState<AdminCustomerResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);

  // AlertDialog
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertAction, setAlertAction] = useState<"ban" | "unban">("ban");
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomerResponseDto | null>(null);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const data = await adminService.getCustomers({
        search: searchQuery || undefined,
        is_banned:
        statusFilter === "blocked" ? true : statusFilter === "active" ? false : undefined,
      });
      console.log("customers:", data);
      setCustomers(data);
    } catch (err) {
      console.error("Lỗi tải khách hàng:", err);
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authorized) loadCustomers();
  }, [searchQuery, statusFilter, authorized]);

  const openBanDialog = (customer: AdminCustomerResponseDto, action: "ban" | "unban") => {
    setSelectedCustomer(customer);
    setAlertAction(action);
    setAlertOpen(true);
  };

  const confirmBanToggle = async () => {
    if (!selectedCustomer) return;

    setProcessingId(selectedCustomer.user_id);
    try {
      const newBannedStatus = alertAction === "ban";
      await adminService.banCustomer(selectedCustomer.user_id, newBannedStatus);

      setCustomers((prev) =>
        prev.map((u) =>
          u.user_id === selectedCustomer.user_id
            ? { ...u, is_banned: newBannedStatus }
            : u
        )
      );
    } catch (err) {
      alert("Có lỗi xảy ra. Vui lòng thử lại!");
    } finally {
      setProcessingId(null);
      setAlertOpen(false);
      setSelectedCustomer(null);
    }
  };

  if (!authorized) return null;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount || 0);

  const formatDate = (dateString: string | null) =>
    dateString ? new Date(dateString).toLocaleDateString("vi-VN") : "Chưa đăng nhập";

  const filtered = customers;

  const counts = {
    all: filtered.length,
    active: filtered.filter((u) => !u.is_banned).length,
    blocked: filtered.filter((u) => u.is_banned).length,
  };

  return (
    <>
      <AdminLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
                <Users className="w-9 h-9" />
                Quản lý khách hàng
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Tổng cộng: <strong>{filtered.length}</strong> khách hàng
              </p>
            </div>
          </div>

          {/* Search + Filter */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tìm kiếm & Lọc</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
                  <Input
                    placeholder="Tìm tên, email, số điện thoại..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      Tất cả ({counts.all})
                    </SelectItem>
                    <SelectItem value="active">
                      Hoạt động ({counts.active})
                    </SelectItem>
                    <SelectItem value="blocked">
                      Bị khóa ({counts.blocked})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Desktop & Tablet: Table */}
          <div className="hidden md:block">
            <Card>
              <CardHeader>
                <CardTitle>Danh sách khách hàng</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {loading ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground">
                    Không tìm thấy khách hàng nào
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-4 px-6 font-medium">Khách hàng</th>
                          <th className="text-left py-4 px-6 font-medium">Email</th>
                          <th className="text-left py-4 px-6 font-medium">SĐT</th>
                          <th className="text-center py-4 px-6 font-medium">Xác thực</th>
                          <th className="text-center py-4 px-6 font-medium">Trạng thái</th>
                          <th className="text-right py-4 px-6 font-medium">Tổng chi</th>
                          <th className="text-center py-4 px-6 font-medium">Đơn hàng</th>
                          <th className="text-center py-4 px-6 font-medium">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((customer) => (
                          <tr key={customer.user_id} className="border-b hover:bg-muted/50">
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-sm font-bold overflow-hidden">
                                  {customer.avatar_url ? (
                                    <img
                                      src={customer.avatar_url}
                                      alt=""
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    customer.full_name.charAt(0).toUpperCase()
                                  )}
                                </div>
                                <div>
                                  <p className="font-medium">{customer.full_name}</p>
                                  {customer.role === "admin" && (
                                    <Badge className="text-xs mt-1">Admin</Badge>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-6 text-sm">{customer.email}</td>
                            <td className="py-4 px-6 text-sm">{customer.phone || "-"}</td>
                            <td className="py-4 px-6 text-center">
                              {customer.is_email_verified ? (
                                <Badge className="bg-green-100 text-green-800 text-xs">
                                  <CheckCircle2 className="w-3 h-3 mr-1" />
                                  Đã xác thực
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="text-xs">
                                  <XCircle className="w-3 h-3 mr-1" />
                                  Chưa xác thực
                                </Badge>
                              )}
                            </td>
                            <td className="py-4 px-6 text-center">
                              {customer.is_banned ? (
                                <Badge variant="destructive">Bị khóa</Badge>
                              ) : (
                                <Badge className="bg-green-100 text-green-800">Hoạt động</Badge>
                              )}
                            </td>
                            <td className="py-4 px-6 text-right font-medium">
                              {formatCurrency(customer.total_spent || 0)}
                            </td>
                            <td className="py-4 px-6 text-center">{customer.total_orders || 0}</td>
                            <td className="py-4 px-6 text-center">
                              {customer.role !== "admin" && (
                                <Button
                                  size="sm"
                                  variant={customer.is_banned ? "default" : "destructive"}
                                  onClick={() =>
                                    openBanDialog(customer, customer.is_banned ? "unban" : "ban")
                                  }
                                  disabled={processingId === customer.user_id}
                                >
                                  {processingId === customer.user_id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : customer.is_banned ? (
                                    <>
                                      <ShieldOff className="w-4 h-4 mr-1" />
                                      Mở khóa
                                    </>
                                  ) : (
                                    <>
                                      <Shield className="w-4 h-4 mr-1" />
                                      Khóa
                                    </>
                                  )}
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Mobile: Card View */}
          <div className="md:hidden space-y-4">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                Không tìm thấy khách hàng nào
              </div>
            ) : (
              filtered.map((customer) => (
                <Card key={customer.user_id}>
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-muted flex-shrink-0 flex items-center justify-center text-lg font-bold overflow-hidden">
                          {customer.avatar_url ? (
                            <img
                              src={customer.avatar_url}
                              alt={customer.full_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            customer.full_name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="font-semibold">{customer.full_name}</p>
                          <p className="text-sm text-muted-foreground">{customer.email}</p>
                          <p className="text-sm text-muted-foreground">
                            {customer.phone || "Chưa có SĐT"}
                          </p>
                        </div>
                      </div>
                      {customer.role === "admin" && <Badge variant="secondary">Admin</Badge>}
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <Label className="text-xs text-muted-foreground">Xác thực</Label>
                        <div className="mt-1">
                          {customer.is_email_verified ? (
                            <Badge className="bg-green-100 text-green-800 text-xs">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Đã xác thực
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">
                              <XCircle className="w-3 h-3 mr-1" />
                              Chưa xác thực
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Trạng thái</Label>
                        <div className="mt-1">
                          {customer.is_banned ? (
                            <Badge variant="destructive" className="text-xs">Bị khóa</Badge>
                          ) : (
                            <Badge className="bg-green-100 text-green-800 text-xs">Hoạt động</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm border-t pt-4">
                      <div>
                        <span className="text-muted-foreground">Tổng chi</span>
                        <p className="font-bold">{formatCurrency(customer.total_spent || 0)}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Đơn hàng</span>
                        <p className="font-medium">{customer.total_orders || 0} đơn</p>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-3 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => router.push(`/admin/customers/${customer.user_id}`)}
                      >
                        Chi tiết
                      </Button>

                      {customer.role !== "admin" && (
                        <Button
                          size="sm"
                          variant={customer.is_banned ? "default" : "destructive"}
                          className="flex-1"
                          onClick={() =>
                            openBanDialog(customer, customer.is_banned ? "unban" : "ban")
                          }
                          disabled={processingId === customer.user_id}
                        >
                          {processingId === customer.user_id ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                              Đang xử lý...
                            </>
                          ) : customer.is_banned ? (
                            <>
                              <ShieldOff className="w-4 h-4 mr-1" />
                              Mở khóa
                            </>
                          ) : (
                            <>
                              <Shield className="w-4 h-4 mr-1" />
                              Khóa
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </AdminLayout>

      {/* Alert Dialog */}
      <AlertDialog open={alertOpen} onOpenChange={setAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
              {alertAction === "ban" ? "Khóa tài khoản" : "Mở khóa tài khoản"}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  Bạn có chắc muốn <strong>{alertAction === "ban" ? "khóa" : "mở khóa"}</strong> tài
                  khoản:
                </p>
                <div className="p-4 bg-muted rounded-lg border">
                  <p className="font-semibold">{selectedCustomer?.full_name}</p>
                  <p className="text-sm text-muted-foreground">Email: {selectedCustomer?.email}</p>
                  <p className="text-sm text-muted-foreground">
                    SĐT: {selectedCustomer?.phone || "Chưa có"}
                  </p>
                </div>
                <p className="text-sm font-medium pt-2">
                  {alertAction === "ban"
                    ? "Người dùng sẽ không thể đăng nhập hoặc đặt hàng."
                    : "Người dùng sẽ được phép truy cập lại bình thường."}
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmBanToggle}
              className={alertAction === "ban" ? "bg-destructive hover:bg-destructive/90" : ""}
              disabled={!!processingId}
            >
              {processingId ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang xử lý...
                </>
              ) : alertAction === "ban" ? (
                "Khóa tài khoản"
              ) : (
                "Mở khóa tài khoản"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}