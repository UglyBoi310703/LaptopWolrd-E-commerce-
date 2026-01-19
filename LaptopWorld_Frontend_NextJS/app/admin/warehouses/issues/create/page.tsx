"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2, Loader2, X } from "lucide-react";
import { warehouseService } from "@/services/warehouseService";
import { serialService } from "@/services/serialService";
import { productService } from "@/services/productService";
import { CreateWarehouseIssueDto, WarehouseIssueType, SerialResponseDto, ProductResponseDto } from "@/types/api";
import { toast } from "sonner";

interface IssueItem {
  product_id: number | null;
  serial_ids: number[];
}

export default function CreateWarehouseIssuePage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<ProductResponseDto[]>([]);
  const [availableSerials, setAvailableSerials] = useState<Record<number, SerialResponseDto[]>>({});
  const [loadingSerials, setLoadingSerials] = useState<Record<number, boolean>>({});

  const [issueDate, setIssueDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [issueType, setIssueType] = useState<WarehouseIssueType>("SALE");
  const [recipient, setRecipient] = useState("");
  const [destination, setDestination] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<IssueItem[]>([
    { product_id: null, serial_ids: [] },
  ]);

  useEffect(() => {
    if (authorized) {
      loadProducts();
    }
  }, [authorized]);

  const loadProducts = async () => {
    try {
      const response = await productService.getAdminProducts();
      const productsData = response.data?.data?.items || response.items || [];
      setProducts(productsData);
    } catch (error: any) {
      console.error("Failed to load products", error);
      toast.error("Không thể tải danh sách sản phẩm");
    }
  };

  const loadSerialsForProduct = async (productId: number) => {
    if (availableSerials[productId]) return; // Already loaded

    setLoadingSerials((prev) => ({ ...prev, [productId]: true }));
    try {
      // Load IN_STOCK or EXPORTED serials depending on issue type
      const status = issueType === "TRANSFER" ? "EXPORTED" : "IN_STOCK";
      const response = await serialService.getSerialsByProduct(productId, {
        status,
        limit: 1000,
      });
      setAvailableSerials((prev) => ({
        ...prev,
        [productId]: response.items || [],
      }));
    } catch (error: any) {
      console.error(`Failed to load serials for product ${productId}`, error);
      toast.error("Không thể tải danh sách serial");
    } finally {
      setLoadingSerials((prev) => ({ ...prev, [productId]: false }));
    }
  };

  const handleAddItem = () => {
    setItems([...items, { product_id: null, serial_ids: [] }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleItemProductChange = async (index: number, productId: number | null) => {
    const newItems = [...items];
    newItems[index] = { product_id: productId, serial_ids: [] };
    setItems(newItems);

    if (productId) {
      await loadSerialsForProduct(productId);
    }
  };

  const handleToggleSerial = (itemIndex: number, serialId: number) => {
    const newItems = [...items];
    const serialIds = newItems[itemIndex].serial_ids;
    const index = serialIds.indexOf(serialId);
    
    if (index > -1) {
      serialIds.splice(index, 1);
    } else {
      serialIds.push(serialId);
    }
    
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!issueDate) {
      toast.error("Vui lòng chọn ngày xuất kho");
      return;
    }

    const validItems = items.filter(
      (item) => item.product_id !== null && item.serial_ids.length > 0
    );
    if (validItems.length === 0) {
      toast.error("Vui lòng thêm ít nhất một serial");
      return;
    }

    // Check for duplicate serials across all items
    const allSerialIds = validItems.flatMap((item) => item.serial_ids);
    const uniqueSerialIds = new Set(allSerialIds);
    if (allSerialIds.length !== uniqueSerialIds.size) {
      toast.error("Có serial bị trùng. Vui lòng kiểm tra lại.");
      return;
    }

    setLoading(true);
    try {
      const issueData: CreateWarehouseIssueDto = {
        issue_date: issueDate,
        issue_type: issueType,
        recipient: recipient || undefined,
        destination: destination || undefined,
        notes: notes || undefined,
        items: validItems.map((item) => ({
          product_id: item.product_id!,
          serial_ids: item.serial_ids,
        })),
      };

      const issue = await warehouseService.createIssue(issueData);
      
      // Validate issue_id exists
      if (!issue || !issue.issue_id) {
        console.error("Issue response:", issue);
        toast.error("Không nhận được ID phiếu xuất kho từ server");
        return;
      }
      
      toast.success("Đã tạo phiếu xuất kho thành công");
      router.push(`/admin/warehouses/issues/${issue.issue_id}`);
    } catch (error: any) {
      console.error("Failed to create issue", error);
      toast.error(error?.message || "Không thể tạo phiếu xuất kho");
    } finally {
      setLoading(false);
    }
  };

  if (!authorized) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Quay lại
          </Button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Tạo Phiếu Xuất Kho</h1>
            <p className="text-muted-foreground mt-1">Thêm phiếu xuất kho mới</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Items */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Serial cần xuất</CardTitle>
                    <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
                      <Plus className="w-4 h-4 mr-2" />
                      Thêm sản phẩm
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {items.map((item, itemIndex) => (
                    <div key={itemIndex} className="p-4 border rounded-lg space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Sản phẩm #{itemIndex + 1}</Label>
                        {items.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveItem(itemIndex)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        )}
                      </div>

                      <div>
                        <Label htmlFor={`product-${itemIndex}`}>Sản phẩm *</Label>
                        <Select
                          value={item.product_id?.toString() || ""}
                          onValueChange={(value) =>
                            handleItemProductChange(itemIndex, parseInt(value))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn sản phẩm" />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map((product) => (
                              <SelectItem
                                key={product.product_id}
                                value={product.product_id.toString()}
                              >
                                {product.product_name} - {product.sku}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Serial Selection */}
                      {item.product_id && (
                        <div className="space-y-2">
                          <Label>Chọn Serial *</Label>
                          {loadingSerials[item.product_id] ? (
                            <div className="text-sm text-muted-foreground">Đang tải serial...</div>
                          ) : availableSerials[item.product_id]?.length === 0 ? (
                            <div className="text-sm text-muted-foreground">
                              Không có serial nào trong kho
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-2 border rounded">
                              {availableSerials[item.product_id]?.map((serial) => {
                                const isSelected = item.serial_ids.includes(serial.serial_id);
                                return (
                                  <Button
                                    key={serial.serial_id}
                                    type="button"
                                    variant={isSelected ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => handleToggleSerial(itemIndex, serial.serial_id)}
                                    className="justify-start font-mono text-xs"
                                  >
                                    {serial.serial_number}
                                  </Button>
                                );
                              })}
                            </div>
                          )}
                          {item.serial_ids.length > 0 && (
                            <p className="text-sm text-muted-foreground">
                              Đã chọn: {item.serial_ids.length} serial
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Issue Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Thông tin phiếu xuất</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="issue_date">Ngày xuất kho *</Label>
                    <Input
                      id="issue_date"
                      type="date"
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="issue_type">Loại xuất kho *</Label>
                    <Select value={issueType} onValueChange={(value) => {
                      setIssueType(value as WarehouseIssueType);
                      // Reload serials when type changes
                      items.forEach((item, idx) => {
                        if (item.product_id) {
                          loadSerialsForProduct(item.product_id);
                        }
                      });
                    }}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SALE">Bán hàng</SelectItem>
                        <SelectItem value="WARRANTY">Bảo hành</SelectItem>
                        <SelectItem value="RETURN">Trả hàng</SelectItem>
                        <SelectItem value="TRANSFER">Chuyển kho</SelectItem>
                        <SelectItem value="OTHER">Khác</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="recipient">Người nhận</Label>
                    <Input
                      id="recipient"
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      placeholder="Người nhận"
                    />
                  </div>

                  <div>
                    <Label htmlFor="destination">Đích đến</Label>
                    <Input
                      id="destination"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="Nơi nhận hàng"
                    />
                  </div>

                  <div>
                    <Label htmlFor="notes">Ghi chú</Label>
                    <Textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ghi chú về phiếu xuất..."
                      rows={4}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => router.back()}
                  disabled={loading}
                >
                  Hủy
                </Button>
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang tạo...
                    </>
                  ) : (
                    "Tạo phiếu xuất"
                  )}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}
