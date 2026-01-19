"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Loader2, Download } from "lucide-react";
import { invoiceService } from "@/services/invoiceService";
import { warehouseService } from "@/services/warehouseService";
import { InvoiceResponseDto, InvoiceStatus, InvoiceType, SerialResponseDto } from "@/types/api";
import { toast } from "sonner";

const statusConfig: Record<InvoiceStatus, { label: string; variant: "outline" | "secondary" | "default" | "destructive"; color: string }> = {
  DRAFT: { label: "Nháp", variant: "outline", color: "bg-gray-100 text-gray-800" },
  ISSUED: { label: "Đã phát hành", variant: "default", color: "bg-green-100 text-green-800" },
  PAID: { label: "Đã thanh toán", variant: "default", color: "bg-green-100 text-green-800" },
  CANCELLED: { label: "Đã hủy", variant: "destructive", color: "bg-red-100 text-red-800" },
};

const typeConfig: Record<InvoiceType, { label: string; color: string }> = {
  ONLINE: { label: "Online", color: "bg-blue-100 text-blue-800" },
  POS: { label: "POS", color: "bg-purple-100 text-purple-800" },
};

export default function InvoiceDetailPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const params = useParams();
  const invoiceId = parseInt(params.id as string);

  const [invoice, setInvoice] = useState<InvoiceResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [deliveredSerials, setDeliveredSerials] = useState<SerialResponseDto[]>([]);
  const [loadingSerials, setLoadingSerials] = useState(false);

  useEffect(() => {
    if (authorized && invoiceId) {
      loadInvoice();
    }
  }, [authorized, invoiceId]);

  const loadInvoice = async () => {
    try {
      setLoading(true);
      const data = await invoiceService.getInvoiceById(invoiceId);
      setInvoice(data);

      // Load serials from warehouse issues
      if (data.warehouseIssues && data.warehouseIssues.length > 0) {
        loadDeliveredSerials(data.warehouseIssues[0].issue_id);
      }
    } catch (error: any) {
      console.error("Failed to load invoice", error);
      toast.error(error?.message || "Không thể tải thông tin hóa đơn");
      router.push("/admin/invoices");
    } finally {
      setLoading(false);
    }
  };

  const loadDeliveredSerials = async (issueId: number) => {
    setLoadingSerials(true);
    try {
      const issueDetail = await warehouseService.getIssueById(issueId);
      const serials: SerialResponseDto[] = [];
      issueDetail.items?.forEach((item: any) => {
        if (item.serial) serials.push(item.serial);
      });
      setDeliveredSerials(serials);
    } catch (error: any) {
      console.error("Failed to load serials", error);
    } finally {
      setLoadingSerials(false);
    }
  };

  const handleExportPDF = async () => {
    if (!invoice) return;
    try {
      const blob = await invoiceService.exportInvoicePDF(invoiceId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${invoice.invoice_code}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Đã xuất PDF thành công");
    } catch (error: any) {
      console.error("Failed to export PDF", error);
      toast.error(error?.message || "Không thể xuất PDF");
    }
  };

  if (!authorized) return null;

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  if (!invoice) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Không tìm thấy hóa đơn</p>
        </div>
      </AdminLayout>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN");
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  // Group items by product_id
  const getGroupedItems = () => {
    const grouped = new Map<number, {
      product_id: number;
      product_name: string;
      unit: string;
      quantity: number;
      unit_price: number;
      total_price: number;
    }>();

    invoice.items.forEach(item => {
      const productId = item.product_id;
      if (!grouped.has(productId)) {
        grouped.set(productId, {
          product_id: productId,
          product_name: item.product?.product_name || `Product ID: ${productId}`,
          unit: "Chiếc",
          quantity: 0,
          unit_price: item.unit_price,
          total_price: 0,
        });
      }
      const group = grouped.get(productId)!;
      group.quantity += 1;
      group.total_price += item.unit_price * item.quantity;
    });

    return Array.from(grouped.values());
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Quay lại
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-bold">{invoice.invoice_code}</h1>
                <Badge
                  variant={statusConfig[invoice.status].variant}
                  className={statusConfig[invoice.status].color}
                >
                  {statusConfig[invoice.status].label}
                </Badge>
              </div>
              <p className="text-muted-foreground mt-1">
                Ngày tạo: {formatDate(invoice.created_at)}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {invoice.status === "PAID" && (
              <Button variant="outline" onClick={handleExportPDF}>
                <Download className="w-4 h-4 mr-2" />
                Xuất hóa đơn PDF
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* [1] Thông tin hóa đơn */}
            <Card>
              <CardHeader>
                <CardTitle>[1] Thông tin hóa đơn</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Mã hóa đơn</Label>
                    <p className="font-medium font-mono">{invoice.invoice_code}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Loại</Label>
                    <div>
                      <Badge className={typeConfig[invoice.invoice_type].color}>
                        {typeConfig[invoice.invoice_type].label}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Trạng thái</Label>
                    <div>
                      <Badge
                        variant={statusConfig[invoice.status].variant}
                        className={statusConfig[invoice.status].color}
                      >
                        {statusConfig[invoice.status].label}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Ngày lập</Label>
                    <p className="font-medium">{formatDate(invoice.invoice_date)}</p>
                  </div>
                  {invoice.order_id && (
                    <div>
                      <Label className="text-muted-foreground">Mã đơn hàng</Label>
                      <p className="font-medium">Order #{invoice.order_id}</p>
                    </div>
                  )}
                </div>
                {invoice.notes && (
                  <div>
                    <Label className="text-muted-foreground">Ghi chú</Label>
                    <p className="text-sm">{invoice.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* [2] Thông tin khách hàng */}
            <Card>
              <CardHeader>
                <CardTitle>[2] Thông tin khách hàng</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div>
                  <Label className="text-muted-foreground">Tên khách hàng</Label>
                  <p className="font-medium">{invoice.customer_name}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Số điện thoại</Label>
                  <p className="font-medium">{invoice.customer_phone}</p>
                </div>
                {invoice.customer_address && (
                  <div>
                    <Label className="text-muted-foreground">Địa chỉ</Label>
                    <p className="text-sm">{invoice.customer_address}</p>
                  </div>
                )}
                {invoice.invoice_type === "POS" && (
                  <Badge variant="outline" className="mt-2">
                    Khách lẻ
                  </Badge>
                )}
              </CardContent>
            </Card>

            {/* [3] Chi tiết hàng hóa */}
            <Card>
              <CardHeader>
                <CardTitle>[3] Chi tiết hàng hóa</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>STT</TableHead>
                        <TableHead>Tên hàng</TableHead>
                        <TableHead>ĐVT</TableHead>
                        <TableHead>Số lượng</TableHead>
                        <TableHead>Đơn giá</TableHead>
                        <TableHead>Thành tiền</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getGroupedItems().map((item, index) => (
                        <TableRow key={item.product_id}>
                          <TableCell>{index + 1}</TableCell>
                          <TableCell className="font-medium">{item.product_name}</TableCell>
                          <TableCell>{item.unit}</TableCell>
                          <TableCell className="text-center">{item.quantity}</TableCell>
                          <TableCell>{formatCurrency(item.unit_price)}</TableCell>
                          <TableCell className="font-semibold">
                            {formatCurrency(item.total_price)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* [4] Thông tin giao hàng / Serial */}
            <Card>
              <CardHeader>
                <CardTitle>[4] Thông tin giao hàng (Serial)</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingSerials ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                ) : deliveredSerials.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-sm font-medium mb-3">Serial đã giao:</p>
                    <div className="space-y-1">
                      {deliveredSerials.map((serial) => (
                        <div key={serial.serial_id} className="text-sm font-mono">
                          - {serial.serial_number}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground">Chưa giao hàng</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* [5] Hành động */}
            {invoice.status === "PAID" && (
              <Card>
                <CardHeader>
                  <CardTitle>[5] Hành động</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button
                    onClick={handleExportPDF}
                    className="w-full"
                    size="lg"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Xuất hóa đơn PDF
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Tổng kết</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tổng tiền:</span>
                  <span className="font-medium">{formatCurrency(invoice.total_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Thuế VAT ({invoice.tax_rate || 0}%):</span>
                  <span className="font-medium">{formatCurrency(invoice.tax_amount)}</span>
                </div>
                <div className="flex justify-between text-lg font-semibold pt-2 border-t">
                  <span>Tổng cộng:</span>
                  <span>{formatCurrency(invoice.final_amount)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
