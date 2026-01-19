"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Plus, Search, Eye, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { warehouseService } from "@/services/warehouseService";
import { WarehouseReceiptResponseDto, WarehouseReceiptStatus } from "@/types/api";
import { toast } from "sonner";
import { PaginationControls } from "@/components/ui/pagination-controls";

const statusConfig: Record<WarehouseReceiptStatus, { label: string; variant: "outline" | "secondary" | "default" | "destructive"; color: string }> = {
  DRAFT: { label: "Nháp", variant: "outline", color: "bg-gray-100 text-gray-800" },
  COMPLETED: { label: "Đã hoàn tất", variant: "default", color: "bg-green-100 text-green-800" },
  CANCELLED: { label: "Đã hủy", variant: "destructive", color: "bg-red-100 text-red-800" },
};

export default function WarehouseReceiptsPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const [receipts, setReceipts] = useState<WarehouseReceiptResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  // Reset page to 1 when filters change
  useEffect(() => {
    if (authorized) {
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized, statusFilter, startDate, endDate]);

  // Load receipts when page or filters change
  useEffect(() => {
    if (authorized) {
      loadReceipts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized, page, statusFilter, startDate, endDate]);

  const loadReceipts = async () => {
    setLoading(true);
    try {
      const query: any = { page, limit };
      if (statusFilter !== "all") {
        query.status = statusFilter;
      }
      if (startDate) {
        query.startDate = startDate;
      }
      if (endDate) {
        query.endDate = endDate;
      }

      const response = await warehouseService.getReceipts(query);
      setReceipts(response.data || []);
      setTotal(response.total || 0);
      setTotalPages(response.totalPages || 1);
    } catch (error: any) {
      console.error("Failed to load receipts", error);
      toast.error(error?.message || "Không thể tải danh sách phiếu nhập");
      setReceipts([]);
    } finally {
      setLoading(false);
    }
  };

  if (!authorized) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN");
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.push("/admin/warehouses")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Quay lại
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">Phiếu Nhập Kho</h1>
              <p className="text-muted-foreground mt-1">Quản lý các phiếu nhập kho</p>
            </div>
          </div>
          <Button onClick={() => router.push("/admin/warehouses/receipts/create")}>
            <Plus className="w-4 h-4 mr-2" />
            Tạo phiếu nhập
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Bộ lọc</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Trạng thái</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả trạng thái</SelectItem>
                    <SelectItem value="DRAFT">Nháp</SelectItem>
                    <SelectItem value="COMPLETED">Đã hoàn tất</SelectItem>
                    <SelectItem value="CANCELLED">Đã hủy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="startDate">Từ ngày</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">Đến ngày</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Tổng cộng: {total} phiếu nhập</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : receipts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>Không có phiếu nhập nào</p>
              </div>
            ) : (
              <>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Mã phiếu</TableHead>
                        <TableHead>Loại phiếu</TableHead>
                        <TableHead>Ngày nhập</TableHead>
                        <TableHead>Nhà cung cấp</TableHead>
                        <TableHead>Số lượng sản phẩm</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {receipts.map((receipt) => (
                        <TableRow key={receipt.receipt_id}>
                          <TableCell className="font-mono font-medium">
                            {receipt.receipt_code}
                          </TableCell>
                          <TableCell>{receipt.receipt_type === "PURCHASE" ? "Nhập kho" : "Trả hàng"}</TableCell>
                          <TableCell>{formatDate(receipt.receipt_date)}</TableCell>
                          <TableCell>{receipt.supplier_name || "-"}</TableCell>
                          <TableCell>{receipt.items.length} sản phẩm</TableCell>
                          <TableCell>
                            <Badge
                              variant={statusConfig[receipt.status].variant}
                              className={statusConfig[receipt.status].color}
                            >
                              {statusConfig[receipt.status].label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/admin/warehouses/receipts/${receipt.receipt_id}`)}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Chi tiết
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-4">
                    <PaginationControls
                      page={page}
                      totalPages={totalPages}
                      total={total}
                      limit={10}
                      onPageChange={setPage}
                      loading={loading}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}

