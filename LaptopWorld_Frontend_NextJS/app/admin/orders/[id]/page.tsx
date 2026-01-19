"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ArrowLeft, Download, Check, Clock, Truck, Loader2, X } from "lucide-react";
import { orderService } from "@/services/orderService";
import { paymentService } from "@/services/paymentService";
import { invoiceService } from "@/services/invoiceService";
import { serialService } from "@/services/serialService";
import { warehouseService } from "@/services/warehouseService";
import { OrderResponseDto, SerialResponseDto, InvoiceResponseDto } from "@/types/api";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { OrderStatusHistory } from "@/services/orderService";

type NormalizedStatus = "PENDING" | "PROCESSING" | "SHIPPING" | "COMPLETED" | "CANCELLED";

const statusConfig: Record<NormalizedStatus, { label: string; variant: any; icon: React.ReactNode; className: string }> = {
  PENDING: { 
    label: "Chờ xử lý", 
    variant: "outline", 
    icon: <Clock className="w-4 h-4" />,
    className: "border-yellow-500 text-yellow-700 bg-yellow-50 hover:bg-yellow-100"
  },
  PROCESSING: { 
    label: "Đã xác nhận", 
    variant: "secondary", 
    icon: <Check className="w-4 h-4" />,
    className: "border-blue-500 text-blue-700 bg-blue-50 hover:bg-blue-100"
  },
  SHIPPING: { 
    label: "Đang giao", 
    variant: "default", 
    icon: <Truck className="w-4 h-4" />,
    className: "border-cyan-500 text-cyan-700 bg-cyan-50 hover:bg-cyan-100"
  },
  COMPLETED: { 
    label: "Đã giao", 
    variant: "default", 
    icon: <Check className="w-4 h-4" />,
    className: "border-green-500 text-green-700 bg-green-50 hover:bg-green-100"
  },
  CANCELLED: { 
    label: "Đã hủy", 
    variant: "destructive", 
    icon: <X className="w-4 h-4" />,
    className: "border-red-500 text-red-700 bg-red-50 hover:bg-red-100"
  },
};

const paymentStatusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Chưa thanh toán", color: "text-yellow-700" },
  success: { label: "Đã thanh toán", color: "text-green-600" },
  completed: { label: "Đã thanh toán", color: "text-green-600" },
  failed: { label: "Thanh toán thất bại", color: "text-red-600" },
  refunded: { label: "Đã hoàn tiền", color: "text-blue-600" },
};

export default function AdminOrderDetail() {
  const authorized = useRequireRole("ADMIN");
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [order, setOrder] = useState<OrderResponseDto | null>(null);
  const [invoice, setInvoice] = useState<InvoiceResponseDto | null>(null);
  const [exportedSerialsData, setExportedSerialsData] = useState<SerialResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [loadingWarehouseIssues, setLoadingWarehouseIssues] = useState(false);
  const [statusHistory, setStatusHistory] = useState<OrderStatusHistory[]>([]);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState<string>("");

  // Serial selection
  const [availableSerials, setAvailableSerials] = useState<Record<number, SerialResponseDto[]>>({});
  const [serialMappings, setSerialMappings] = useState<Record<number, number>>({});
  const [loadingSerials, setLoadingSerials] = useState(false);

  // Dialogs
  const [showConfirmOrderDialog, setShowConfirmOrderDialog] = useState(false);
  const [showConfirmWarehouseDialog, setShowConfirmWarehouseDialog] = useState(false);
  const [showConfirmPaymentDialog, setShowConfirmPaymentDialog] = useState(false);
  const [transactionId, setTransactionId] = useState("");

  const normalizeStatus = (status?: string): NormalizedStatus => {
    if (!status) return "PENDING";
    const upper = status.toUpperCase() as NormalizedStatus;
    return upper in statusConfig ? upper : "PENDING";
  };

  const currentStatus = order ? normalizeStatus(order.status) : "PENDING";

  useEffect(() => {
    if (!id || !authorized) return;
    loadOrderData();
  }, [id, authorized]);

  useEffect(() => {
    if (order && currentStatus === "PROCESSING" && Object.keys(availableSerials).length === 0) {
      loadAvailableSerials();
    }
  }, [order?.order_id, currentStatus]);

  const loadWarehouseIssuesFromInvoice = useCallback(async (warehouseIssues: any[]) => {
    if (!warehouseIssues?.length) {
      setExportedSerialsData([]);
      return;
    }

    setLoadingWarehouseIssues(true);
    try {
      const allSerials: SerialResponseDto[] = [];
      for (const issue of warehouseIssues) {
        const detail = await warehouseService.getIssueById(issue.issue_id);
        detail.items?.forEach((item: any) => {
          if (item.serial) allSerials.push(item.serial);
        });
      }
      setExportedSerialsData(allSerials);
    } catch (err) {
      console.error("Load warehouse issues failed", err);
      setExportedSerialsData([]);
    } finally {
      setLoadingWarehouseIssues(false);
    }
  }, []);

  useEffect(() => {
    if (invoice?.warehouseIssues?.length > 0) {
      loadWarehouseIssuesFromInvoice(invoice.warehouseIssues);
    } else if (invoice) {
      setExportedSerialsData([]);
    }
  }, [invoice?.invoice_id, invoice?.warehouseIssues]);

  const loadOrderData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const detail = await orderService.getOrderDetails(Number(id));
      setOrder(detail);

      // Load status history
      try {
        const history = await orderService.getOrderStatusHistory(detail.order_id);
        setStatusHistory(history);
      } catch (err) {
        console.error("Failed to load status history:", err);
        setStatusHistory([]);
      }

      if (["PROCESSING", "SHIPPING", "COMPLETED"].includes(normalizeStatus(detail.status))) {
        const invoices = await invoiceService.getInvoices();
        const orderInvoice = invoices.items?.find(inv => inv.order_id === detail.order_id);
        if (orderInvoice) {
          const fullInvoice = await invoiceService.getInvoiceById(orderInvoice.invoice_id).catch(() => orderInvoice);
          setInvoice(fullInvoice);
        }
      }
    } catch (err: any) {
      toast.error(err?.message || "Không thể tải chi tiết đơn hàng");
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableSerials = async () => {
    if (!order) return;
    setLoadingSerials(true);
    const map: Record<number, SerialResponseDto[]> = {};
    for (const item of order.items) {
      const productId = item.product?.product_id || item.product_id;
      if (productId) {
        const res = await serialService.getSerialsByProduct(productId, { status: "IN_STOCK", limit: 100 }).catch(() => ({ items: [] }));
        map[productId] = res.items || [];
      }
    }
    setAvailableSerials(map);
    setLoadingSerials(false);
  };

  const handleConfirmOrder = async () => {
    if (!order) return;
    setUpdating(true);
    try {
      await orderService.confirmOrder(order.order_id);
      toast.success("Đã xác nhận đơn hàng");
      await loadOrderData();
      setShowConfirmOrderDialog(false);
    } catch (err: any) {
      toast.error(err?.message || "Xác nhận thất bại");
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmWarehouse = async () => {
    if (!order || !invoice) return;

    const productSerialMap: Record<number, number[]> = {};
    for (const item of order.items) {
      const orderItemId = item.order_item_id;
      const productId = item.product?.product_id || item.product_id;
      const selected = serialMappings[orderItemId!];
      if (!selected) {
        toast.error(`Chưa chọn serial cho sản phẩm: ${item.product?.product_name}`);
        return;
      }
      if (!productSerialMap[productId!]) productSerialMap[productId!] = [];
      productSerialMap[productId!].push(selected);
    }

    const items = Object.entries(productSerialMap).map(([pid, sids]) => ({
      product_id: Number(pid),
      serial_ids: sids,
    }));

    setUpdating(true);
    try {
      await warehouseService.createIssue({
        issue_date: new Date().toISOString().split("T")[0],
        issue_type: "SALE",
        invoice_id: invoice.invoice_id,
        destination: "",
        notes: "Bán hàng",
        items,
      });
      toast.success("Xuất kho thành công");
      setSerialMappings({});
      await loadOrderData();
      setShowConfirmWarehouseDialog(false);
    } catch (err: any) {
      toast.error(err?.message || "Xuất kho thất bại");
    } finally {
      setUpdating(false);
    }
  };

  const handleCompleteOrderCOD = async () => {
    if (!order?.payment?.id) return;
    setUpdating(true);
    try {
      await paymentService.changePaymentStatus(order.payment.id, {
        status: "SUCCESS",
        transaction_id: transactionId.trim() || undefined,
      });
      await orderService.completeOrder(order.order_id);
      toast.success("Đã xác nhận thanh toán và hoàn tất đơn hàng");
      await loadOrderData();
      setShowConfirmPaymentDialog(false);
      setTransactionId("");
    } catch (err: any) {
      toast.error(err?.message || "Xác nhận thất bại");
    } finally {
      setUpdating(false);
    }
  };

  const handleCompleteOrderVNPay = async () => {
    if (!order) return;
    setUpdating(true);
    try {
      await orderService.completeOrder(order.order_id);
      toast.success("Hoàn tất giao hàng");
      await loadOrderData();
    } catch (err: any) {
      toast.error(err?.message || "Hoàn tất thất bại");
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order || !cancelReason.trim()) {
      toast.error("Vui lòng nhập lý do hủy đơn hàng");
      return;
    }

    setUpdating(true);
    try {
      await orderService.cancelOrder(order.order_id, cancelReason.trim());
      toast.success("Đã hủy đơn hàng");
      setCancelDialogOpen(false);
      setCancelReason("");
      await loadOrderData();
    } catch (err: any) {
      toast.error(err?.message || "Không thể hủy đơn hàng");
    } finally {
      setUpdating(false);
    }
  };

  const handleExportPDF = async () => {
    if (!invoice) return;
    try {
      const blob = await invoiceService.exportInvoicePDF(invoice.invoice_id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${invoice.invoice_code}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Xuất PDF thành công");
    } catch (err: any) {
      toast.error(err?.message || "Xuất PDF thất bại");
    }
  };

  const formatCurrency = (amount = 0) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);
  const formatDate = (date?: string) => date ? new Date(date).toLocaleString("vi-VN") : "—";

  if (!authorized) return null;
  if (loading) return <OrderDetailSkeleton />;
  if (!order) return <AdminLayout><div className="text-center py-16"><h2 className="text-xl font-semibold mb-4">Không tìm thấy đơn hàng</h2><Button onClick={() => router.push("/admin/orders")}>Quay lại</Button></div></AdminLayout>;

  const orderCode = order.order_code || `ORD-${String(order.order_id).padStart(6, "0")}`;
  const paymentStatus = (order.payment?.status?.toLowerCase() ?? "pending");
  const paymentCfg = paymentStatusConfig[paymentStatus] || paymentStatusConfig.pending;

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.push("/admin/orders")}>
              <ArrowLeft className="w-4 h-4 mr-2" /> Quay lại
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">{orderCode}</h1>
              <p className="text-sm text-muted-foreground">Tạo: {formatDate(order.created_at)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Trạng thái</p>
              <Badge variant={statusConfig[currentStatus].variant} className={`gap-1 ${statusConfig[currentStatus].className}`}>
                {statusConfig[currentStatus].icon}
                {statusConfig[currentStatus].label}
              </Badge>
            </div>
            {(currentStatus === "PENDING" || currentStatus === "PROCESSING" || currentStatus === "SHIPPING") && (
              <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="destructive" size="sm">
                    Hủy đơn hàng
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Hủy đơn hàng</DialogTitle>
                    <DialogDescription>
                      Vui lòng nhập lý do hủy đơn hàng. Hành động này không thể hoàn tác.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="py-4">
                    <Label htmlFor="cancel-reason">Lý do hủy đơn hàng</Label>
                    <Textarea
                      id="cancel-reason"
                      placeholder="Nhập lý do hủy đơn hàng..."
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      rows={4}
                      className="mt-2 resize-none"
                    />
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => {
                      setCancelDialogOpen(false);
                      setCancelReason("");
                    }}>
                      Hủy
                    </Button>
                    <Button variant="destructive" onClick={handleCancelOrder} disabled={updating}>
                      {updating ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Đang xử lý...
                        </>
                      ) : (
                        "Xác nhận hủy đơn"
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
            {currentStatus === "COMPLETED" && invoice && (
              <Button variant="outline" onClick={handleExportPDF}>
                <Download className="w-4 h-4 mr-2" /> PDF
              </Button>
            )}
          </div>
        </div>

        {/* Tóm tắt thanh toán & phương thức */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Thanh toán</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-6">
            <div>
              <p className="text-sm text-muted-foreground">Phương thức</p>
              <p className="font-medium">{order.payment_method === "COD" ? "COD" : order.payment_method === "VNPAY" ? "VNPay" : "—"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Trạng thái thanh toán</p>
              <p className={`font-medium ${paymentCfg.color}`}>{paymentCfg.label}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Tổng tiền</p>
              <p className="text-xl font-bold">{formatCurrency(Number(order.total_amount))}</p>
            </div>
            {order.payment_method === "VNPAY" && 
             order.payment?.status?.toUpperCase() === "SUCCESS" && 
             order.payment?.transactionId && (
              <div>
                <p className="text-sm text-muted-foreground">Mã giao dịch</p>
                <p className="font-medium font-mono">{order.payment.transactionId}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Thông tin khách hàng */}
        <Card>
          <CardHeader>
            <CardTitle>Khách hàng</CardTitle>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Tên</p>
              <p className="font-medium">{order.recipient_name || "—"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Số điện thoại</p>
              <p className="font-medium">{order.phone || "—"}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-sm text-muted-foreground">Địa chỉ giao</p>
              <p>{order.shipping_address || "—"}</p>
            </div>
          </CardContent>
        </Card>

        {/* Sản phẩm */}
        <Card>
          <CardHeader>
            <CardTitle>Sản phẩm</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4">Sản phẩm</th>
                    <th className="text-center py-3 px-4">SL</th>
                    <th className="text-right py-3 px-4">Đơn giá</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.order_item_id} className="border-b">
                      <td className="py-3 px-4 font-medium">{item.product?.product_name || "Sản phẩm"}</td>
                      <td className="py-3 px-4 text-center">{item.quantity}</td>
                      <td className="py-3 px-4 text-right">{formatCurrency(Number(item.unitPrice))}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2} className="py-4 px-4 text-right font-bold text-lg">Tổng cộng</td>
                    <td className="py-4 px-4 text-right font-bold text-xl">{formatCurrency(Number(order.total_amount))}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Hóa đơn (nếu có) */}
        {invoice && (
          <Card>
            <CardHeader>
              <CardTitle>Hóa đơn</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Mã hóa đơn</p>
                  <p className="font-medium">{invoice.invoice_code}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Trạng thái</p>
                  <Badge variant={invoice.status === "PAID" ? "default" : "outline"}>{invoice.status}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Xuất kho & Giao hàng - Phần quan trọng nhất */}
        <Card>
          <CardHeader>
            <CardTitle>Xuất kho & Giao hàng</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* PENDING */}
            {currentStatus === "PENDING" && (
              <div className="text-center">
                <Button size="lg" onClick={() => setShowConfirmOrderDialog(true)} disabled={updating}>
                  {updating ? <><Loader2 className="mr-2 animate-spin" /> Đang xử lý...</> : "Xác nhận đơn hàng"}
                </Button>
              </div>
            )}

            {/* PROCESSING - Chọn serial */}
            {currentStatus === "PROCESSING" && (
              <div className="space-y-4">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3">Sản phẩm</th>
                      <th className="text-center py-3">SL</th>
                      <th className="text-left py-3">Chọn serial</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => {
                      const productId = item.product?.product_id || item.product_id;
                      const serials = productId ? availableSerials[productId] || [] : [];
                      const selected = serialMappings[item.order_item_id!];
                      return (
                        <tr key={item.order_item_id} className="border-b">
                          <td className="py-3">{item.product?.product_name}</td>
                          <td className="py-3 text-center">{item.quantity}</td>
                          <td className="py-3">
                            <Select
                              value={selected?.toString()}
                              onValueChange={(v) => setSerialMappings(p => ({ ...p, [item.order_item_id!]: Number(v) }))}
                              disabled={loadingSerials || serials.length === 0}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Chọn serial IN_STOCK" />
                              </SelectTrigger>
                              <SelectContent>
                                {loadingSerials ? <div className="p-4 text-center"><Loader2 className="animate-spin" /></div> :
                                 serials.length ? serials.map(s => (
                                   <SelectItem key={s.serial_id} value={s.serial_id.toString()}>
                                     {s.serial_number}
                                   </SelectItem>
                                 )) : <div className="p-4 text-muted-foreground">Không có serial</div>}
                              </SelectContent>
                            </Select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <Button size="lg" className="w-full" onClick={() => setShowConfirmWarehouseDialog(true)} disabled={updating || loadingSerials}>
                  {updating ? <><Loader2 className="mr-2 animate-spin" /> Đang xử lý...</> : "Xuất kho & chuyển giao hàng"}
                </Button>
              </div>
            )}

            {/* SHIPPING / COMPLETED - Hiển thị serial đã xuất */}
            {(currentStatus === "SHIPPING" || currentStatus === "COMPLETED") && (
              <div className="space-y-4">
                <h3 className="font-semibold">Serial đã xuất{loadingWarehouseIssues ? " / đã giao" : ""}</h3>
                {loadingWarehouseIssues ? (
                  <p className="text-center text-muted-foreground"><Loader2 className="inline mr-2 animate-spin" />Đang tải...</p>
                ) : exportedSerialsData.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {exportedSerialsData.map((s) => (
                      <div key={s.serial_id} className="p-4 border rounded-lg flex justify-between items-start">
                        <div>
                          <p className="font-medium">{s.product?.product_name}</p>
                          <p className="text-sm font-mono mt-1">{s.serial_number}</p>
                        </div>
                        <Badge variant="outline">{currentStatus === "COMPLETED" ? "SOLD" : "EXPORTED"}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">Chưa có serial được xuất</p>
                )}

                {/* Nút hành động khi đang SHIPPING */}
                {currentStatus === "SHIPPING" && (
                  <div className="flex gap-3 pt-4">
                    {order.payment_method === "COD" ? (
                      <Button className="flex-1" size="lg" onClick={() => setShowConfirmPaymentDialog(true)} disabled={updating}>
                        Đã giao & thu tiền
                      </Button>
                    ) : (
                      <Button className="w-full" size="lg" onClick={handleCompleteOrderVNPay} disabled={updating}>
                        Hoàn tất giao hàng
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}

            {currentStatus === "CANCELLED" && (
              <div className="text-center py-8 space-y-2">
                <p className="text-muted-foreground">Đơn hàng đã bị hủy</p>
                {order.cancel_reason && (
                  <div className="mt-4 p-4 bg-muted rounded-lg text-left">
                    <p className="text-sm font-medium mb-1">Lý do hủy:</p>
                    <p className="text-sm text-muted-foreground">{order.cancel_reason}</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Lịch sử thay đổi trạng thái */}
        {statusHistory.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Lịch sử thay đổi trạng thái</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {statusHistory.map((history, index) => (
                  <div key={history.order_status_history_id} className="flex gap-4 pb-4 border-b last:border-0 last:pb-0">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-xs font-medium text-primary">{index + 1}</span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm">
                              {history.from_status ? (
                                <>
                                  <Badge 
                                    variant={statusConfig[normalizeStatus(history.from_status) as NormalizedStatus]?.variant || "outline"} 
                                    className={`mr-2 ${statusConfig[normalizeStatus(history.from_status) as NormalizedStatus]?.className || ""}`}
                                  >
                                    {statusConfig[normalizeStatus(history.from_status) as NormalizedStatus]?.label || history.from_status}
                                  </Badge>
                                  <span className="text-muted-foreground">→</span>
                                  <Badge 
                                    variant={statusConfig[normalizeStatus(history.to_status) as NormalizedStatus]?.variant || "default"} 
                                    className={`ml-2 ${statusConfig[normalizeStatus(history.to_status) as NormalizedStatus]?.className || ""}`}
                                  >
                                    {statusConfig[normalizeStatus(history.to_status) as NormalizedStatus]?.label || history.to_status}
                                  </Badge>
                                </>
                              ) : (
                                <Badge 
                                  variant={statusConfig[normalizeStatus(history.to_status) as NormalizedStatus]?.variant || "default"}
                                  className={statusConfig[normalizeStatus(history.to_status) as NormalizedStatus]?.className || ""}
                                >
                                  {statusConfig[normalizeStatus(history.to_status) as NormalizedStatus]?.label || history.to_status}
                                </Badge>
                              )}
                            </div>
                            {history.note && (
                              <p className="text-sm text-muted-foreground mt-2">{history.note}</p>
                            )}
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-xs text-muted-foreground">{formatDate(history.created_at)}</p>
                          </div>
                        </div>
                        {history.changed_by_user_name && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Người thay đổi:</span>
                            <span className="text-xs font-medium">
                              {history.changed_by_user_name}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Các Dialog xác nhận */}
      <AlertDialog open={showConfirmOrderDialog} onOpenChange={setShowConfirmOrderDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận đơn hàng</AlertDialogTitle>
            <AlertDialogDescription>Hệ thống sẽ tạo hóa đơn tự động.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmOrder} disabled={updating}>Xác nhận</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showConfirmWarehouseDialog} onOpenChange={setShowConfirmWarehouseDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xuất kho & giao hàng</AlertDialogTitle>
            <AlertDialogDescription>Chuyển trạng thái sang "Đang giao"?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmWarehouse} disabled={updating}>Xác nhận</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showConfirmPaymentDialog} onOpenChange={setShowConfirmPaymentDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận đã giao & thu tiền (COD)</AlertDialogTitle>
          </AlertDialogHeader>
          <div className="py-4">
            <Label htmlFor="txid">Mã giao dịch (tùy chọn)</Label>
            <Input id="txid" value={transactionId} onChange={e => setTransactionId(e.target.value)} placeholder="Nhập nếu có" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setTransactionId("")}>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleCompleteOrderCOD} disabled={updating}>Xác nhận</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}

// Skeleton component cho trang chi tiết đơn hàng
function OrderDetailSkeleton() {
  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Skeleton className="h-9 w-24" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right space-y-2">
              <Skeleton className="h-4 w-20 ml-auto" />
              <Skeleton className="h-6 w-24 ml-auto" />
            </div>
            <Skeleton className="h-9 w-32" />
          </div>
        </div>

        {/* Payment Card Skeleton */}
        <Card>
          <CardHeader className="pb-3">
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent className="flex flex-wrap gap-6">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-20" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-28" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-6 w-40" />
            </div>
          </CardContent>
        </Card>

        {/* Customer Card Skeleton */}
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-5 w-40" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-5 w-32" />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-16 w-full" />
            </div>
          </CardContent>
        </Card>

        {/* Products Card Skeleton */}
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4">
                      <Skeleton className="h-4 w-20" />
                    </th>
                    <th className="text-center py-3 px-4">
                      <Skeleton className="h-4 w-12 mx-auto" />
                    </th>
                    <th className="text-right py-3 px-4">
                      <Skeleton className="h-4 w-20 ml-auto" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...Array(3)].map((_, i) => (
                    <tr key={i} className="border-b">
                      <td className="py-3 px-4">
                        <Skeleton className="h-5 w-48" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Skeleton className="h-5 w-8 mx-auto" />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Skeleton className="h-5 w-24 ml-auto" />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2} className="py-4 px-4 text-right">
                      <Skeleton className="h-6 w-32 ml-auto" />
                    </td>
                    <td className="py-4 px-4 text-right">
                      <Skeleton className="h-6 w-40 ml-auto" />
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Warehouse & Shipping Card Skeleton */}
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-40" />
            </div>
          </CardContent>
        </Card>

        {/* Status History Card Skeleton */}
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="flex gap-4 pb-4 border-b last:border-0 last:pb-0">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-64" />
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-4 w-32" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}