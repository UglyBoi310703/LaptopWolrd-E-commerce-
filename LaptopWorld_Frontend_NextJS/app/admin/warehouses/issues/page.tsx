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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Plus, Eye, Loader2 } from "lucide-react";
import { warehouseService } from "@/services/warehouseService";
import { WarehouseIssueResponseDto, WarehouseIssueStatus, WarehouseIssueType } from "@/types/api";
import { toast } from "sonner";
import { PaginationControls } from "@/components/ui/pagination-controls";

const statusConfig: Record<WarehouseIssueStatus, { label: string; variant: "outline" | "secondary" | "default" | "destructive"; color: string }> = {
  DRAFT: { label: "Nháp", variant: "outline", color: "bg-gray-100 text-gray-800" },
  COMPLETED: { label: "Đã hoàn tất", variant: "default", color: "bg-green-100 text-green-800" },
  CANCELLED: { label: "Đã hủy", variant: "destructive", color: "bg-red-100 text-red-800" },
};

const typeConfig: Record<WarehouseIssueType, { label: string; color: string }> = {
  SALE: { label: "Bán hàng", color: "bg-blue-100 text-blue-800" },
  WARRANTY: { label: "Bảo hành", color: "bg-orange-100 text-orange-800" },
  RETURN: { label: "Trả hàng", color: "bg-yellow-100 text-yellow-800" },
  TRANSFER: { label: "Chuyển kho", color: "bg-purple-100 text-purple-800" },
  OTHER: { label: "Khác", color: "bg-gray-100 text-gray-800" },
};

export default function WarehouseIssuesPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const [issues, setIssues] = useState<WarehouseIssueResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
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
  }, [authorized, statusFilter, typeFilter, startDate, endDate]);

  // Load issues when page or filters change
  useEffect(() => {
    if (authorized) {
      loadIssues();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized, page, statusFilter, typeFilter, startDate, endDate]);

  const loadIssues = async () => {
    setLoading(true);
    try {
      const query: any = { page, limit };
      if (statusFilter !== "all") {
        query.status = statusFilter;
      }
      if (typeFilter !== "all") {
        query.issue_type = typeFilter;
      }
      if (startDate) {
        query.startDate = startDate;
      }
      if (endDate) {
        query.endDate = endDate;
      }

      const response = await warehouseService.getIssues(query);
      setIssues(response.data || []);
      setTotal(response.total || 0);
      setTotalPages(response.totalPages || 1);
    } catch (error: any) {
      console.error("Failed to load issues", error);
      toast.error(error?.message || "Không thể tải danh sách phiếu xuất");
      setIssues([]);
    } finally {
      setLoading(false);
    }
  };

  if (!authorized) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN");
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
              <h1 className="text-2xl md:text-3xl font-bold">Phiếu Xuất Kho</h1>
              <p className="text-muted-foreground mt-1">Quản lý các phiếu xuất kho</p>
            </div>
          </div>
          <Button onClick={() => router.push("/admin/warehouses/issues/create")}>
            <Plus className="w-4 h-4 mr-2" />
            Tạo phiếu xuất
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Bộ lọc</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                <Label>Loại xuất kho</Label>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Loại xuất kho" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả loại</SelectItem>
                    <SelectItem value="SALE">Bán hàng</SelectItem>
                    <SelectItem value="WARRANTY">Bảo hành</SelectItem>
                    <SelectItem value="RETURN">Trả hàng</SelectItem>
                    <SelectItem value="TRANSFER">Chuyển kho</SelectItem>
                    <SelectItem value="OTHER">Khác</SelectItem>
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
            <CardTitle>Tổng cộng: {total} phiếu xuất</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : issues.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>Không có phiếu xuất nào</p>
              </div>
            ) : (
              <>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Mã phiếu</TableHead>
                        <TableHead>Ngày xuất</TableHead>
                        <TableHead>Loại</TableHead>
                        <TableHead>Đích đến</TableHead>
                        <TableHead>Số lượng serial</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {issues.map((issue) => (
                        <TableRow key={issue.issue_id}>
                          <TableCell className="font-mono font-medium">
                            {issue.issue_code}
                          </TableCell>
                          <TableCell>{formatDate(issue.issue_date)}</TableCell>
                          <TableCell>
                            <Badge className={typeConfig[issue.issue_type].color}>
                              {typeConfig[issue.issue_type].label}
                            </Badge>
                          </TableCell>
                          <TableCell>{issue.destination || "-"}</TableCell>
                          <TableCell>{issue.items.length} serial</TableCell>
                          <TableCell>
                            <Badge
                              variant={statusConfig[issue.status].variant}
                              className={statusConfig[issue.status].color}
                            >
                              {statusConfig[issue.status].label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/admin/warehouses/issues/${issue.issue_id}`)}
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

