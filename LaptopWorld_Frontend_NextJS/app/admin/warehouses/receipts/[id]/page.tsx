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
import { ArrowLeft, CheckCircle2, Loader2, Download, Edit } from "lucide-react";
import { warehouseService } from "@/services/warehouseService";
import { WarehouseReceiptResponseDto, WarehouseReceiptStatus } from "@/types/api";
import { toast } from "sonner";

const statusConfig: Record<WarehouseReceiptStatus, { label: string; variant: "outline" | "secondary" | "default" | "destructive"; color: string }> = {
  DRAFT: { label: "Nháp", variant: "outline", color: "bg-gray-100 text-gray-800" },
  COMPLETED: { label: "Đã hoàn tất", variant: "default", color: "bg-green-100 text-green-800" },
  CANCELLED: { label: "Đã hủy", variant: "destructive", color: "bg-red-100 text-red-800" },
};

export default function WarehouseReceiptDetailPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const params = useParams();
  const receiptId = parseInt(params.id as string);

  const [receipt, setReceipt] = useState<WarehouseReceiptResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  useEffect(() => {
    if (authorized && receiptId) {
      loadReceipt();
    }
  }, [authorized, receiptId]);

  const loadReceipt = async () => {
    try {
      setLoading(true);
      const response = await warehouseService.getReceiptById(receiptId);
      // Handle response structure: { success, timestamp, data } or direct data
      const receiptData = (response as any).data || response;
      setReceipt(receiptData);
    } catch (error: any) {
      console.error("Failed to load receipt", error);
      toast.error(error?.message || "Không thể tải thông tin phiếu nhập");
      router.push("/admin/warehouses/receipts");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!receipt) return;

    setConfirming(true);
    try {
      await warehouseService.confirmReceipt(receiptId, {});
      toast.success("Đã xác nhận phiếu nhập và tạo serials thành công");
      setShowConfirmDialog(false);
      loadReceipt();
    } catch (error: any) {
      console.error("Failed to confirm receipt", error);
      toast.error(error?.message || "Không thể xác nhận phiếu nhập");
    } finally {
      setConfirming(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/warehouses/receipts/${receiptId}/pdf`, {
        method: "GET",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Không thể xuất PDF");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `receipt-${receiptId}.pdf`;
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

  if (!receipt) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Không tìm thấy phiếu nhập</p>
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

  const canConfirm = receipt.status === "DRAFT";
  
  // Group items by product_id
  const groupedItems = receipt.items.reduce((acc, item) => {
    if (!item.product_id) return acc;
    
    const productId = item.product_id;
    if (!acc[productId]) {
      acc[productId] = {
        product_id: productId,
        product_name: item.product?.product_name || `Product ID: ${productId}`,
        product_sku: item.product?.sku || "",
        unit_price: item.unit_price,
        serial_numbers: [] as string[],
      };
    }
    
    if (item.serial_number) {
      acc[productId].serial_numbers.push(item.serial_number);
    }
    
    return acc;
  }, {} as Record<number, {
    product_id: number;
    product_name: string;
    product_sku: string;
    unit_price?: number;
    serial_numbers: string[];
  }>);
  
  const itemsList = Object.values(groupedItems);
  const totalSerials = itemsList.reduce((sum, item) => sum + item.serial_numbers.length, 0);

  return (
    <AdminLayout>
      <div className="space-y-4 md:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 md:gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.back()} className="shrink-0">
              <ArrowLeft className="w-4 h-4 md:mr-2" />
              <span className="hidden md:inline">Quay lại</span>
            </Button>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl md:text-2xl lg:text-3xl font-bold truncate">{receipt.receipt_code}</h1>
              <p className="text-sm md:text-base text-muted-foreground mt-1">
                Ngày tạo: {formatDate(receipt.created_at)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 md:flex-nowrap md:shrink-0">
            {canConfirm && (
              <>
                <Button 
                  variant="outline" 
                  onClick={() => router.push(`/admin/warehouses/receipts/${receiptId}/edit`)}
                  className="flex-1 md:flex-initial"
                >
                  <Edit className="w-4 h-4 md:mr-2" />
                  <span className="hidden sm:inline">Chỉnh sửa</span>
                </Button>
                <Button 
                  onClick={() => setShowConfirmDialog(true)}
                  className="flex-1 md:flex-initial"
                >
                  <CheckCircle2 className="w-4 h-4 md:mr-2" />
                  <span className="hidden sm:inline">Xác nhận</span>
                  <span className="sm:hidden">Xác nhận</span>
                </Button>
              </>
            )}
            {receipt.status === "COMPLETED" && (
              <Button 
                variant="outline" 
                onClick={handleExportPDF}
                className="flex-1 md:flex-initial"
              >
                <Download className="w-4 h-4 md:mr-2" />
                <span className="hidden sm:inline">Xuất PDF</span>
                <span className="sm:hidden">PDF</span>
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            {/* Receipt Info */}
            <Card>
              <CardHeader className="pb-3 md:pb-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <CardTitle className="text-lg md:text-xl">Thông tin phiếu nhập</CardTitle>
                  <Badge
                    variant={statusConfig[receipt.status].variant}
                    className={statusConfig[receipt.status].color + " w-fit"}
                  >
                    {statusConfig[receipt.status].label}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs md:text-sm text-muted-foreground">Loại nhập kho</Label>
                    <p className="font-medium text-sm md:text-base mt-1">
                      {receipt.receipt_type === "PURCHASE" ? "Nhập từ nhà cung cấp" : "Khách hàng trả hàng"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs md:text-sm text-muted-foreground">Ngày nhập</Label>
                    <p className="font-medium text-sm md:text-base mt-1">{formatDate(receipt.receipt_date)}</p>
                  </div>
                  <div>
                    <Label className="text-xs md:text-sm text-muted-foreground">Người tạo</Label>
                    <p className="font-medium text-sm md:text-base mt-1">{receipt.creator.full_name || "-"}</p>
                  </div>
                </div>
                {receipt.receipt_type === "PURCHASE" && (
                  <div>
                    <Label className="text-xs md:text-sm text-muted-foreground">Nhà cung cấp</Label>
                    <p className="font-medium text-sm md:text-base mt-1">{receipt.supplier_name || "-"}</p>
                  </div>
                )}
                {receipt.notes && (
                  <div>
                    <Label className="text-xs md:text-sm text-muted-foreground">Ghi chú</Label>
                    <p className="text-xs md:text-sm mt-1">{receipt.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Items */}
            <Card>
              <CardHeader className="pb-3 md:pb-6">
                <CardTitle className="text-lg md:text-xl">Sản phẩm và Serial Numbers</CardTitle>
              </CardHeader>
              <CardContent className="p-0 md:p-6">
                {/* Mobile: Card Layout */}
                <div className="block md:hidden space-y-4 p-4 md:p-0">
                  {itemsList.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      Chưa có sản phẩm nào
                    </div>
                  ) : (
                    itemsList.map((item, itemIndex) => (
                      <div key={itemIndex} className="border rounded-lg p-4 space-y-3">
                        <div>
                          <p className="font-medium text-sm">{item.product_name}</p>
                          {item.product_sku && (
                            <p className="text-xs text-muted-foreground mt-1">SKU: {item.product_sku}</p>
                          )}
                        </div>
                        <div className="flex items-center justify-between border-t pt-3">
                          <span className="text-xs text-muted-foreground">Đơn giá:</span>
                          {item.unit_price ? (
                            <span className="font-medium text-sm">{formatCurrency(item.unit_price)}</span>
                          ) : (
                            <span className="text-muted-foreground text-sm">-</span>
                          )}
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground block mb-2">
                            Serial Numbers ({item.serial_numbers.length}):
                          </span>
                          {item.serial_numbers.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {item.serial_numbers.map((serial, serialIndex) => (
                                <Badge
                                  key={serialIndex}
                                  variant="outline"
                                  className="font-mono text-[10px] px-1.5 py-0.5"
                                >
                                  {serial}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-xs">Chưa có serial</span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop: Table Layout */}
                <div className="hidden md:block rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sản phẩm</TableHead>
                        <TableHead>Đơn giá</TableHead>
                        <TableHead>Serial Numbers</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {itemsList.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center text-muted-foreground">
                            Chưa có sản phẩm nào
                          </TableCell>
                        </TableRow>
                      ) : (
                        itemsList.map((item, itemIndex) => (
                          <TableRow key={itemIndex}>
                            <TableCell>
                              <div>
                                <p className="font-medium">{item.product_name}</p>
                                {item.product_sku && (
                                  <p className="text-sm text-muted-foreground">SKU: {item.product_sku}</p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              {item.unit_price ? (
                                <span className="font-medium">{formatCurrency(item.unit_price)}</span>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {item.serial_numbers.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                  {item.serial_numbers.map((serial, serialIndex) => (
                                    <Badge
                                      key={serialIndex}
                                      variant="outline"
                                      className="font-mono text-xs"
                                    >
                                      {serial}
                                    </Badge>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-muted-foreground">Chưa có serial</span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4 md:space-y-6">
            <Card>
              <CardHeader className="pb-3 md:pb-6">
                <CardTitle className="text-lg md:text-xl">Tổng kết</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 md:space-y-2">
                <div className="flex justify-between items-center py-2 border-b md:border-0 md:py-0">
                  <span className="text-sm md:text-base text-muted-foreground">Số loại sản phẩm:</span>
                  <span className="font-medium text-sm md:text-base">{itemsList.length}</span>
                </div>
                <div className="flex justify-between items-center py-2 md:py-0">
                  <span className="text-sm md:text-base text-muted-foreground">Tổng số serial:</span>
                  <span className="font-medium text-sm md:text-base">{totalSerials}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Confirm Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận phiếu nhập kho</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xác nhận phiếu nhập này? Hệ thống sẽ tạo các Serial entities và
              cập nhật tồn kho.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={confirming}>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm} disabled={confirming}>
              {confirming ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Đang xử lý...
                </>
              ) : (
                "Xác nhận"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
