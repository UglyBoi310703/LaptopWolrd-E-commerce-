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
import { serialService } from "@/services/serialService";
import { productService } from "@/services/productService";
import { WarehouseIssueResponseDto, WarehouseIssueStatus, WarehouseIssueType, ProductResponseDto } from "@/types/api";
import { toast } from "sonner";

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

export default function WarehouseIssueDetailPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const params = useParams();
  const issueId = parseInt(params.id as string);

  const [issue, setIssue] = useState<WarehouseIssueResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [serialDetails, setSerialDetails] = useState<Record<number, any>>({});
  const [productDetails, setProductDetails] = useState<Record<number, ProductResponseDto>>({});

  useEffect(() => {
    if (authorized && issueId) {
      loadIssue();
    }
  }, [authorized, issueId]);

  const loadIssue = async () => {
    try {
      setLoading(true);
      const data = await warehouseService.getIssueById(issueId);
      setIssue(data);

      // Load serial details - items now have serial_ids array
      const allSerialIds: number[] = [];
      const uniqueProductIds = new Set<number>();
      
      data.items.forEach((item) => {
        // Collect product IDs
        if (item.product_id) {
          uniqueProductIds.add(item.product_id);
        }
        
        // Collect serial IDs
        if (item.serial_ids && Array.isArray(item.serial_ids)) {
          allSerialIds.push(...item.serial_ids);
        } else if ((item as any).serial_id) {
          // Backward compatibility
          allSerialIds.push((item as any).serial_id);
        }
      });

      // Load product details
      const productDetailsMap: Record<number, ProductResponseDto> = {};
      for (const productId of uniqueProductIds) {
        try {
          const product = await productService.getProductById(productId);
          productDetailsMap[productId] = product;
        } catch (err) {
          console.error(`Failed to load product ${productId}`, err);
        }
      }
      setProductDetails(productDetailsMap);

      // Load serial details
      const serialDetailsMap: Record<number, any> = {};
      for (const serialId of allSerialIds) {
        try {
          const serial = await serialService.getSerialById(serialId);
          serialDetailsMap[serialId] = serial;
        } catch (err) {
          console.error(`Failed to load serial ${serialId}`, err);
        }
      }
      
      setSerialDetails(serialDetailsMap);
    } catch (error: any) {
      console.error("Failed to load issue", error);
      toast.error(error?.message || "Không thể tải thông tin phiếu xuất");
      router.push("/admin/warehouses/issues");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!issue) return;

    setConfirming(true);
    try {
      await warehouseService.confirmIssue(issueId);
      toast.success("Đã xác nhận phiếu xuất thành công");
      setShowConfirmDialog(false);
      loadIssue();
    } catch (error: any) {
      console.error("Failed to confirm issue", error);
      toast.error(error?.message || "Không thể xác nhận phiếu xuất");
    } finally {
      setConfirming(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      const blob = await warehouseService.exportIssuePDF(issueId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `issue-${issueId}.pdf`;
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

  if (!issue) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Không tìm thấy phiếu xuất</p>
        </div>
      </AdminLayout>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN");
  };

  const canConfirm = issue.status === "DRAFT";

  // Get all serial IDs from items
  const getAllSerialIds = () => {
    const serialIds: number[] = [];
    issue.items.forEach((item) => {
      if (item.serial_ids && Array.isArray(item.serial_ids)) {
        serialIds.push(...item.serial_ids);
      } else if ((item as any).serial_id) {
        // Backward compatibility
        serialIds.push((item as any).serial_id);
      }
    });
    return serialIds;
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
              <h1 className="text-2xl md:text-3xl font-bold">{issue.issue_code}</h1>
              <p className="text-muted-foreground mt-1">
                Ngày tạo: {formatDate(issue.created_at)}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {canConfirm && (
              <>
                <Button variant="outline" onClick={() => router.push(`/admin/warehouses/issues/${issueId}/edit`)}>
                  <Edit className="w-4 h-4 mr-2" />
                  Chỉnh sửa
                </Button>
                <Button onClick={() => setShowConfirmDialog(true)}>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Xác nhận phiếu xuất
                </Button>
              </>
            )}
             {issue.status === "COMPLETED" && (
              <Button variant="outline" onClick={handleExportPDF}>
                <Download className="w-4 h-4 mr-2" />
                Xuất PDF
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Issue Info */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Thông tin phiếu xuất</CardTitle>
                  <div className="flex gap-2">
                    <Badge className={typeConfig[issue.issue_type].color}>
                      {typeConfig[issue.issue_type].label}
                    </Badge>
                    <Badge
                      variant={statusConfig[issue.status].variant}
                      className={statusConfig[issue.status].color}
                    >
                      {statusConfig[issue.status].label}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Ngày xuất</Label>
                    <p className="font-medium">{formatDate(issue.issue_date)}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Đích đến</Label>
                    <p className="font-medium">{issue.destination || "-"}</p>
                  </div>
                </div>
                {issue.notes && (
                  <div>
                    <Label className="text-muted-foreground">Ghi chú</Label>
                    <p className="text-sm">{issue.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Items */}
            <Card>
              <CardHeader>
                <CardTitle>Serial trong phiếu xuất</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sản phẩm</TableHead>
                        <TableHead>Serial Number</TableHead>
                        <TableHead>Trạng thái</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {issue.items.map((item, itemIndex) => {
                        const serialIds = item.serial_ids || [];
                        // Backward compatibility
                        const legacySerialId = (item as any).serial_id;
                        const allSerialIds = serialIds.length > 0 ? serialIds : (legacySerialId ? [legacySerialId] : []);
                        
                        const product = productDetails[item.product_id];
                        const productName = product?.product_name || `Sản phẩm #${item.product_id}`;
                        
                        return allSerialIds.map((serialId, serialIndex) => {
                          const serial = serialDetails[serialId];
                          const serialNumber = serial?.serial_number || null;
                          
                          return (
                            <TableRow key={`${itemIndex}-${serialIndex}`}>
                              {serialIndex === 0 && (
                                <TableCell rowSpan={allSerialIds.length} className="font-medium">
                                  {productName}
                                  {allSerialIds.length > 0 && (
                                    <span className="text-sm text-muted-foreground block">
                                      ({allSerialIds.length} serial{allSerialIds.length > 1 ? "s" : ""})
                                    </span>
                                  )}
                                </TableCell>
                              )}
                              <TableCell className="font-mono">
                                {serialNumber || `Đang tải... (ID: ${serialId})`}
                              </TableCell>
                              <TableCell>
                                {serial && (
                                  <Badge
                                    variant={
                                      serial.status === "SOLD"
                                        ? "secondary"
                                        : serial.status === "UNDER_WARRANTY"
                                        ? "default"
                                        : serial.status === "EXPORTED"
                                        ? "outline"
                                        : "default"
                                    }
                                  >
                                    {serial.status === "IN_STOCK"
                                      ? "Trong kho"
                                      : serial.status === "EXPORTED"
                                      ? "Đã xuất kho"
                                      : serial.status === "SOLD"
                                      ? "Đã bán"
                                      : serial.status === "UNDER_WARRANTY"
                                      ? "Đang bảo hành"
                                      : serial.status === "RETURNED"
                                      ? "Đã trả"
                                      : serial.status}
                                  </Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        });
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Tổng kết</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tổng số serial:</span>
                  <span className="font-medium">{getAllSerialIds().length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Loại xuất:</span>
                  <Badge className={typeConfig[issue.issue_type].color}>
                    {typeConfig[issue.issue_type].label}
                  </Badge>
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
            <AlertDialogTitle>Xác nhận phiếu xuất kho</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xác nhận phiếu xuất này? Hệ thống sẽ cập nhật trạng thái serial
              và tồn kho.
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
