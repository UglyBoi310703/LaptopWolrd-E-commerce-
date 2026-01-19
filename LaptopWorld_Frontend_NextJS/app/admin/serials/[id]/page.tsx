"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Loader2, Shield, Package, Edit, RefreshCw, History, CheckCircle, UserCheck, Send } from "lucide-react";
import { serialService } from "@/services/serialService";
import { SerialResponseDto, SerialStatus, BrandWarrantyStatus, WarrantyDecision, WarrantyHistoryResponseDto, WarrantyClaimDto } from "@/types/api";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const statusConfig: Record<SerialStatus, { label: string; variant: "outline" | "secondary" | "default" | "destructive"; color: string }> = {
  IN_STOCK: { label: "Trong kho", variant: "default", color: "bg-green-100 text-green-800" },
  EXPORTED: { label: "Đã xuất kho", variant: "outline", color: "bg-purple-100 text-purple-800" },
  SOLD: { label: "Đã bán", variant: "secondary", color: "bg-blue-100 text-blue-800" },
  RETURNED: { label: "Đã trả", variant: "outline", color: "bg-yellow-100 text-yellow-800" },
  UNDER_WARRANTY: { label: "Đang bảo hành", variant: "default", color: "bg-orange-100 text-orange-800" },
};

export default function SerialDetailPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const params = useParams();
  const serialId = parseInt(params.id as string);

  const [serial, setSerial] = useState<SerialResponseDto | null>(null);
  const [warrantyHistory, setWarrantyHistory] = useState<WarrantyHistoryResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [receiveWarrantyDialogOpen, setReceiveWarrantyDialogOpen] = useState(false);
  const [warrantyNote, setWarrantyNote] = useState("");

  useEffect(() => {
    if (authorized && serialId) {
      loadData();
    }
  }, [authorized, serialId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const serialData = await serialService.getSerialById(serialId);
      setSerial(serialData);
      
      // Auto-load warranty history if serial has warranty status or is under warranty
      if (serialData.warranty_status || serialData.status === 'UNDER_WARRANTY') {
        loadWarrantyHistory();
      }
    } catch (error: any) {
      console.error("Failed to load serial", error);
      toast.error(error?.message || "Không thể tải thông tin serial");
      router.push("/admin/serials");
    } finally {
      setLoading(false);
    }
  };

  const reloadSerialData = async (reloadWarrantyHistory: boolean = true) => {
    try {
      const serialData = await serialService.getSerialById(serialId);
      setSerial(serialData);
      
      // Auto-load warranty history if serial has warranty status or is under warranty
      if (reloadWarrantyHistory && (serialData.warranty_status || serialData.status === 'UNDER_WARRANTY')) {
        await loadWarrantyHistory(false); // Don't reload serial again since we just loaded it
      }
    } catch (error: any) {
      console.error("Failed to reload serial data", error);
      // Don't show error toast for background refresh
    }
  };

  const loadWarrantyHistory = async (reloadSerial: boolean = true) => {
    try {
      setHistoryLoading(true);
      const history = await serialService.getWarrantyHistory(serialId);
      setWarrantyHistory(history);
      
      // Reload serial data to get updated status (backend may have changed status to RETURNED)
      // Only reload if requested (to avoid duplicate calls when we already have updated serial)
      if (reloadSerial) {
        const updatedSerial = await serialService.getSerialById(serialId);
        setSerial(updatedSerial);
      }
    } catch (error: any) {
      console.error("Failed to load warranty history", error);
      // Don't show error toast, just silently fail (maybe serial doesn't have warranty yet)
    } finally {
      setHistoryLoading(false);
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

  if (!serial) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Không tìm thấy serial</p>
        </div>
      </AdminLayout>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleCheckWarranty = async () => {
    if (!serial) return;
    setActionLoading('check');
    try {
      const updatedSerial = await serialService.checkWarranty(serialId);
      setSerial(updatedSerial);
      toast.success("Đã kiểm tra trạng thái bảo hành từ hệ thống hãng");
    } catch (error: any) {
      console.error("Failed to check warranty", error);
      toast.error(error?.message || "Không thể kiểm tra bảo hành");
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckWarrantyResult = async () => {
    if (!serial) return;
    setActionLoading('check-result');
    try {
      // Call warranty history API to get latest results
      const history = await serialService.getWarrantyHistory(serialId);
      setWarrantyHistory(history);
      
      // If is_processing = false, update serial status to RETURNED
      if (!history.is_processing && serial.status === 'UNDER_WARRANTY') {
        await serialService.changeSerialStatus(serialId, 'RETURNED');
        toast.success("Đã cập nhật trạng thái serial thành Đã trả");
      }
      
      // Reload serial data to ensure UI is fully updated with latest information
      // Don't reload warranty history since we just loaded it above
      await reloadSerialData(false);
      
      toast.success("Đã kiểm tra kết quả bảo hành");
    } catch (error: any) {
      console.error("Failed to check warranty result", error);
      toast.error(error?.message || "Không thể kiểm tra kết quả bảo hành");
    } finally {
      setActionLoading(null);
    }
  };

  const handleConfirmCustomerReceived = async () => {
    if (!serial) return;
    setActionLoading('confirm-received');
    try {
      await serialService.changeSerialStatus(serialId, 'SOLD');
      
      // Reload serial data and warranty history to ensure UI is fully updated
      await reloadSerialData();
      
      setConfirmDialogOpen(false);
      toast.success("Đã xác nhận khách hàng đã nhận máy");
    } catch (error: any) {
      console.error("Failed to confirm customer received", error);
      toast.error(error?.message || "Không thể xác nhận khách hàng đã nhận máy");
    } finally {
      setActionLoading(null);
    }
  };

  const handleReceiveWarranty = async () => {
    if (!serial || !warrantyNote.trim()) {
      toast.error("Vui lòng nhập mô tả lỗi");
      return;
    }
    setActionLoading('receive-warranty');
    try {
      // Call warranty-receive API
      await serialService.receiveWarranty(serial.serial_number, warrantyNote);
      
      // Change serial status to UNDER_WARRANTY
      await serialService.changeSerialStatus(serialId, 'UNDER_WARRANTY');
      
      // Reload serial data and warranty history to ensure UI is fully updated with latest warranty info
      await reloadSerialData();
      
      setReceiveWarrantyDialogOpen(false);
      setWarrantyNote("");
      toast.success("Đã tiếp nhận bảo hành thành công");
    } catch (error: any) {
      console.error("Failed to receive warranty", error);
      toast.error(error?.message || "Không thể tiếp nhận bảo hành");
    } finally {
      setActionLoading(null);
    }
  };

  // Check if there are warranty results (claims with decision not PENDING)
  const hasWarrantyResults = warrantyHistory?.claims.some(
    (claim) => claim.decision !== 'PENDING'
  ) || false;


  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getClaimDecisionBadge = (decision: string) => {
    switch (decision) {
      case 'APPROVED':
        return <Badge className="bg-green-100 text-green-800">Đã chấp nhận</Badge>;
      case 'REJECTED':
        return <Badge className="bg-red-100 text-red-800">Đã từ chối</Badge>;
      case 'PENDING':
        return <Badge className="bg-yellow-100 text-yellow-800">Đang chờ</Badge>;
      default:
        return <Badge variant="outline">{decision}</Badge>;
    }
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
              <h1 className="text-2xl md:text-3xl font-bold">Chi tiết Serial</h1>
              <p className="text-muted-foreground mt-1">Serial: {serial.serial_number}</p>
            </div>
          </div>
          <Button onClick={() => router.push(`/admin/serials/${serialId}/edit`)}>
            <Edit className="w-4 h-4 mr-2" />
            Chỉnh sửa
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Serial Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Thông tin Serial
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Serial Number</label>
                <p className="text-lg font-mono font-semibold">{serial.serial_number}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Sản phẩm</label>
                <p className="text-lg">
                  {serial.product?.product_name || `Product #${serial.product_id}`}
                </p>
                {serial.product?.sku && (
                  <p className="text-sm text-muted-foreground">SKU: {serial.product.sku}</p>
                )}
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Trạng thái</label>
                <div className="mt-1">
                  {serial.status && statusConfig[serial.status] ? (
                    <Badge  
                      variant={statusConfig[serial.status].variant}
                      className={statusConfig[serial.status].color}
                    >
                      {statusConfig[serial.status].label}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-gray-100 text-gray-800">
                      {serial.status || "Chưa xác định"}
                    </Badge>
                  )}
                </div>
              </div>
              {serial.notes && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Ghi chú</label>
                  <p className="text-sm">{serial.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Warranty Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Thông tin Bảo hành
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {serial.warranty_status ? (
                <>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Trạng thái bảo hành</label>
                    <div className="mt-1">
                      <Badge
                        className={
                          serial.warranty_status === "ACTIVE"
                            ? "bg-green-100 text-green-800"
                            : serial.warranty_status === "EXPIRED"
                            ? "bg-red-100 text-red-800"
                            : "bg-gray-100 text-gray-800"
                        }
                      >
                        {serial.warranty_status === "ACTIVE"
                          ? "Còn bảo hành"
                          : serial.warranty_status === "EXPIRED"
                          ? "Hết bảo hành"
                          : "Chưa kích hoạt"}
                      </Badge>
                    </div>
                  </div>
                  {serial.status === 'UNDER_WARRANTY' && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Trạng thái serial</label>
                      <p className="text-sm text-orange-600">Đang bảo hành tại hãng</p>
                    </div>
                  )}
                  {serial.warranty_end && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Ngày kết thúc bảo hành</label>
                      <p className="text-lg">{formatDate(serial.warranty_end)}</p>
                    </div>
                  )}
                  {serial.last_warranty_check_at && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Lần kiểm tra cuối</label>
                      <p className="text-sm text-muted-foreground">{formatDate(serial.last_warranty_check_at)}</p>
                    </div>
                  )}
                  
                  {/* Action Buttons */}
                  <div className="space-y-2 pt-2 border-t">
                    {serial.status === 'UNDER_WARRANTY' && (
                      <Button
                        variant="default"
                        className="w-full"
                        onClick={handleCheckWarrantyResult}
                        disabled={actionLoading !== null}
                      >
                        {actionLoading === 'check-result' ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <CheckCircle className="w-4 h-4 mr-2" />
                        )}
                        Kiểm tra kết quả bảo hành
                      </Button>
                    )}
                    {serial.warranty_status === "ACTIVE" && serial.status !== 'UNDER_WARRANTY' && (
                      <>
                        <Dialog 
                          open={receiveWarrantyDialogOpen} 
                          onOpenChange={(open) => {
                            setReceiveWarrantyDialogOpen(open);
                            if (!open) {
                              // Reset form when dialog closes
                              setWarrantyNote("");
                            }
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button 
                              variant="default"
                              className="w-full"
                              disabled={actionLoading !== null}
                            >
                              <Send className="w-4 h-4 mr-2" />
                              Tiếp nhận bảo hành
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Tiếp nhận bảo hành</DialogTitle>
                              <DialogDescription>
                                Nhập thông tin để tiếp nhận yêu cầu bảo hành từ khách hàng
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div className="space-y-2">
                                <Label htmlFor="serial-number">Serial Number</Label>
                                <Input
                                  id="serial-number"
                                  value={serial.serial_number}
                                  readOnly
                                  disabled
                                  className="bg-muted"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="warranty-note">Mô tả lỗi *</Label>
                                <Textarea
                                  id="warranty-note"
                                  placeholder="Nhập mô tả lỗi mà khách hàng phản ánh..."
                                  value={warrantyNote}
                                  onChange={(e) => setWarrantyNote(e.target.value)}
                                  rows={4}
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setReceiveWarrantyDialogOpen(false);
                                  setWarrantyNote("");
                                }}
                                disabled={actionLoading === 'receive-warranty'}
                              >
                                Hủy
                              </Button>
                              <Button
                                onClick={handleReceiveWarranty}
                                disabled={actionLoading === 'receive-warranty' || !warrantyNote.trim()}
                              >
                                {actionLoading === 'receive-warranty' ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Đang xử lý...
                                  </>
                                ) : (
                                  "Xác nhận"
                                )}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        <Button 
                          variant="default"
                          className="w-full"
                          onClick={handleCheckWarranty}
                          disabled={actionLoading !== null}
                        >
                          {actionLoading === 'check' ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <RefreshCw className="w-4 h-4 mr-2" />
                          )}
                          Kiểm tra bảo hành
                        </Button>
                      </>
                    )}
                    {serial.status === 'RETURNED' && hasWarrantyResults && (
                      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="default"
                            className="w-full"
                            disabled={actionLoading !== null}
                          >
                            {actionLoading === 'confirm-received' ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <UserCheck className="w-4 h-4 mr-2" />
                            )}
                            Xác nhận khách hàng đã nhận máy
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Xác nhận khách hàng đã nhận máy</AlertDialogTitle>
                            <AlertDialogDescription>
                              Bạn có chắc chắn muốn xác nhận khách hàng đã nhận máy? 
                              Hành động này sẽ đổi trạng thái serial từ "Đã trả" sang "Đã bán".
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Hủy</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={handleConfirmCustomerReceived}
                              disabled={actionLoading === 'confirm-received'}
                            >
                              {actionLoading === 'confirm-received' ? (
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
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-2">Chưa có thông tin bảo hành</p>
                  <p className="text-sm text-muted-foreground">
                    Bảo hành sẽ được kích hoạt tự động khi Invoice PAID hoặc Order COMPLETED
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Warranty History Section */}
        {(historyLoading || (warrantyHistory && (warrantyHistory.warranty_status === "ACTIVE" || warrantyHistory.warranty_status === "EXPIRED"))) && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5" />
                Lịch sử bảo hành
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {historyLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : warrantyHistory ? (
                <>
                  {/* Warranty Summary */}
                  <div className={`grid grid-cols-1 ${warrantyHistory.warranty_status === "ACTIVE" ? "md:grid-cols-3" : ""} gap-4`}>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Trạng thái bảo hành</label>
                      <div className="mt-1">
                        <Badge
                          className={
                            warrantyHistory.warranty_status === "ACTIVE"
                              ? "bg-green-100 text-green-800"
                              : warrantyHistory.warranty_status === "EXPIRED"
                              ? "bg-red-100 text-red-800"
                              : "bg-gray-100 text-gray-800"
                          }
                        >
                          {warrantyHistory.warranty_status === "ACTIVE"
                            ? "Còn bảo hành"
                            : warrantyHistory.warranty_status === "EXPIRED"
                            ? "Hết bảo hành"
                            : "Chưa kích hoạt"}
                        </Badge>
                      </div>
                    </div>
                    {warrantyHistory.warranty_status === "ACTIVE" && (
                      <>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Ngày bắt đầu</label>
                          <p className="text-sm">{formatDate(warrantyHistory.warranty_start)}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Ngày kết thúc</label>
                          <p className="text-sm">{formatDate(warrantyHistory.warranty_end)}</p>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Claims Summary */}
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold">Yêu cầu bảo hành ({warrantyHistory.total_claims})</h3>
                      {warrantyHistory.is_processing && (
                        <Badge className="bg-yellow-100 text-yellow-800">
                          Đang xử lý
                        </Badge>
                      )}
                    </div>

                    {warrantyHistory.claims.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        Chưa có yêu cầu bảo hành nào
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Ngày nhận</TableHead>
                              <TableHead>Ghi chú</TableHead>
                              <TableHead>Quyết định</TableHead>
                              <TableHead>Lý do từ chối</TableHead>
                              <TableHead>Ghi chú kết quả</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {warrantyHistory.claims.map((claim) => (
                              <TableRow key={claim.claim_id}>
                                <TableCell className="text-sm">
                                  {formatDateTime(claim.received_at)}
                                </TableCell>
                                <TableCell className="max-w-xs">
                                  <p className="text-sm truncate" title={claim.note}>
                                    {claim.note}
                                  </p>
                                </TableCell>
                                <TableCell>
                                  {getClaimDecisionBadge(claim.decision)}
                                </TableCell>
                                <TableCell>
                                  {claim.reject_reason ? (
                                    <p className="text-sm text-red-600">{claim.reject_reason}</p>
                                  ) : (
                                    <span className="text-sm text-muted-foreground">-</span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  {claim.result_note ? (
                                    <p className="text-sm text-green-600">{claim.result_note}</p>
                                  ) : (
                                    <span className="text-sm text-muted-foreground">-</span>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Không có lịch sử bảo hành
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}

