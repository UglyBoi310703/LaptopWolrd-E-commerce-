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
import { Eye, Loader2, Receipt } from "lucide-react";
import { invoiceService } from "@/services/invoiceService";
import { InvoiceResponseDto, InvoiceStatus, InvoiceType } from "@/types/api";
import { toast } from "sonner";
import { PaginationControls } from "@/components/ui/pagination-controls";

const statusConfig: Record<InvoiceStatus, { label: string; variant: "outline" | "secondary" | "default" | "destructive"; color: string }> = {
  DRAFT: { label: "Nháp", variant: "outline", color: "bg-gray-100 text-gray-800" },
  ISSUED: { label: "Đã phát hành", variant: "default", color: "bg-blue-100 text-blue-800" },
  PAID: { label: "Đã thanh toán", variant: "default", color: "bg-green-100 text-green-800" },
  CANCELLED: { label: "Đã hủy", variant: "destructive", color: "bg-red-100 text-red-800" },
};

const typeConfig: Record<InvoiceType, { label: string; color: string }> = {
  ONLINE: { label: "Online", color: "bg-blue-100 text-blue-800" },
  POS: { label: "POS", color: "bg-purple-100 text-purple-800" },
};

export default function AdminInvoicesPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const [invoices, setInvoices] = useState<InvoiceResponseDto[]>([]);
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

  // Load invoices when page or filters change
  useEffect(() => {
    if (authorized) {
      loadInvoices();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized, page, statusFilter, typeFilter, startDate, endDate]);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const query: any = { page, limit };
      if (statusFilter !== "all") {
        query.status = statusFilter;
      }
      if (typeFilter !== "all") {
        query.invoice_type = typeFilter;
      }
      if (startDate) {
        query.startDate = startDate;
      }
      if (endDate) {
        query.endDate = endDate;
      }

      const response = await invoiceService.getInvoices(query);
      setInvoices(response.items || []);
      setTotal(response.total || 0);
      setTotalPages(response.totalPages || 1);
    } catch (error: any) {
      console.error("Failed to load invoices", error);
      toast.error(error?.message || "Không thể tải danh sách hóa đơn");
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  // Note: Search is handled server-side via searchQuery parameter
  // If backend supports search, add it to the query in loadInvoices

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
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Quản lý Hóa Đơn</h1>
            <p className="text-muted-foreground mt-1">
              Tra cứu và xem hóa đơn bán hàng (Online và POS)
            </p>
          </div>
        </div>

        {/* Filters & Search */}
        <Card>
          <CardHeader>
            <CardTitle>Bộ lọc & Tìm kiếm</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
           <div className="space-y-2">
           <Label htmlFor="statusFilter">Trạng thái</Label>  
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả trạng thái</SelectItem>
                  <SelectItem value="DRAFT">Nháp</SelectItem>
                  <SelectItem value="ISSUED">Đã phát hành</SelectItem>
                  <SelectItem value="PAID">Đã thanh toán</SelectItem>
                  <SelectItem value="CANCELLED">Đã hủy</SelectItem>
                </SelectContent>
              </Select>
           </div>

          <div className="space-y-2">
          <Label htmlFor="typeFilter">Loại hóa đơn</Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Loại hóa đơn" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả loại</SelectItem>
                  <SelectItem value="ONLINE">Online</SelectItem>
                  <SelectItem value="POS">POS</SelectItem>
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
            <CardTitle>
              Tổng cộng: {total} hóa đơn
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : invoices.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Receipt className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Không có hóa đơn nào</p>
              </div>
            ) : (
              <>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Mã HĐ</TableHead>
                        <TableHead>Loại</TableHead>
                        <TableHead>Khách hàng</TableHead>
                        <TableHead>Tổng tiền</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Ngày</TableHead>
                        <TableHead>Hành động</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoices.map((invoice) => (
                        <TableRow key={invoice.invoice_id}>
                          <TableCell className="font-mono font-medium">
                            {invoice.invoice_code}
                          </TableCell>
                          <TableCell>
                            <Badge className={typeConfig[invoice.invoice_type].color}>
                              {typeConfig[invoice.invoice_type].label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{invoice.customer_name}</p>
                              <p className="text-sm text-muted-foreground">{invoice.customer_phone}</p>
                            </div>
                          </TableCell>
                          <TableCell className="font-semibold">
                            {formatCurrency(invoice.final_amount)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={statusConfig[invoice.status].variant}
                              className={statusConfig[invoice.status].color}
                            >
                              {statusConfig[invoice.status].label}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatDate(invoice.invoice_date)}</TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/admin/invoices/${invoice.invoice_id}`)}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Xem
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
