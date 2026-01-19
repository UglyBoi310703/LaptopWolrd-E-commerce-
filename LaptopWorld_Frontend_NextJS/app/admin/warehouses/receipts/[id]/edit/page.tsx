"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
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
import { productService } from "@/services/productService";
import { ProductResponseDto, CreateWarehouseReceiptDto } from "@/types/api";
import { toast } from "sonner";

interface ReceiptItem {
  product_id: number | null;
  unit_price: number | undefined;
  serial_numbers: string[];
}

export default function EditWarehouseReceiptPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const params = useParams();
  const receiptId = parseInt(params.id as string);

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [products, setProducts] = useState<ProductResponseDto[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [receiptDate, setReceiptDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [receiptType, setReceiptType] = useState<"PURCHASE" | "CUSTOMER_RETURN">("PURCHASE");
  const [supplierName, setSupplierName] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<ReceiptItem[]>([
    { product_id: null, unit_price: undefined, serial_numbers: [] },
  ]);

  useEffect(() => {
    if (authorized && receiptId) {
      loadReceipt();
      loadProducts();
    }
  }, [authorized, receiptId]);

  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      const response = await productService.getAdminProducts();
      const productsData = response.data?.data?.items || response.items || [];
      setProducts(productsData);
    } catch (error: any) {
      console.error("Failed to load products", error);
      toast.error("Không thể tải danh sách sản phẩm");
    } finally {
      setLoadingProducts(false);
    }
  };

  const loadReceipt = async () => {
    try {
      setLoadingData(true);
      const receiptData = await warehouseService.getReceiptById(receiptId);
      
      // Validate receipt data
      if (!receiptData || !receiptData.receipt_id) {
        console.error("Invalid receipt data:", receiptData);
        toast.error("Không thể tải thông tin phiếu nhập");
        router.push("/admin/warehouses/receipts");
        return;
      }
      
      // Check if receipt is in DRAFT status
      if (receiptData.status !== "DRAFT") {
        toast.error("Chỉ có thể chỉnh sửa phiếu nhập ở trạng thái DRAFT");
        router.push(`/admin/warehouses/receipts/${receiptId}`);
        return;
      }

      // Populate form with existing data
      setReceiptDate(receiptData.receipt_date ? receiptData.receipt_date.split("T")[0] : new Date().toISOString().split("T")[0]);
      setReceiptType(receiptData.receipt_type || "PURCHASE");
      setSupplierName(receiptData.supplier_name || "");
      setNotes(receiptData.notes || "");

      // Group items by product_id and convert to new format
      const itemsMap = new Map<number, { unit_price?: number; serial_numbers: string[] }>();
      if (receiptData.items && Array.isArray(receiptData.items)) {
        receiptData.items.forEach((item) => {
          if (item.serial_number && item.product_id) {
            if (!itemsMap.has(item.product_id)) {
              itemsMap.set(item.product_id, {
                unit_price: item.unit_price,
                serial_numbers: [],
              });
            }
            itemsMap.get(item.product_id)!.serial_numbers.push(item.serial_number);
            // Use the unit_price from the first item (all should be the same)
            if (item.unit_price && !itemsMap.get(item.product_id)!.unit_price) {
              itemsMap.get(item.product_id)!.unit_price = item.unit_price;
            }
          }
        });
      }

      // Convert map to array
      const receiptItems: ReceiptItem[] = Array.from(itemsMap.entries()).map(([productId, data]) => ({
        product_id: productId,
        unit_price: data.unit_price,
        serial_numbers: data.serial_numbers,
      }));

      if (receiptItems.length === 0) {
        receiptItems.push({ product_id: null, unit_price: undefined, serial_numbers: [] });
      }

      setItems(receiptItems);
    } catch (error: any) {
      console.error("Failed to load receipt", error);
      toast.error(error?.message || "Không thể tải thông tin phiếu nhập");
      router.push("/admin/warehouses/receipts");
    } finally {
      setLoadingData(false);
    }
  };

  const handleAddItem = () => {
    setItems([...items, { product_id: null, unit_price: undefined, serial_numbers: [] }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleProductChange = (index: number, productId: number | null) => {
    const newItems = [...items];
    newItems[index] = { product_id: productId, unit_price: undefined, serial_numbers: [] };
    setItems(newItems);
  };

  const handleAddSerial = (itemIndex: number) => {
    const newItems = [...items];
    newItems[itemIndex].serial_numbers.push("");
    setItems(newItems);
  };

  const handleRemoveSerial = (itemIndex: number, serialIndex: number) => {
    const newItems = [...items];
    newItems[itemIndex].serial_numbers = newItems[itemIndex].serial_numbers.filter(
      (_, i) => i !== serialIndex
    );
    setItems(newItems);
  };

  const handleSerialChange = (
    itemIndex: number,
    serialIndex: number,
    value: string
  ) => {
    const newItems = [...items];
    newItems[itemIndex].serial_numbers[serialIndex] = value;
    setItems(newItems);
  };

  const handleUnitPriceChange = (itemIndex: number, value: number | undefined) => {
    const newItems = [...items];
    newItems[itemIndex].unit_price = value;
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!receiptDate) {
      toast.error("Vui lòng chọn ngày nhập kho");
      return;
    }

    if (!receiptType) {
      toast.error("Vui lòng chọn loại nhập kho");
      return;
    }

    // Validate items
    const validItems = items.filter((item) => {
      if (!item.product_id) return false;
      if (item.serial_numbers.length === 0) return false;
      return item.serial_numbers.every(
        (s) => s.trim()
      );
    });

    if (validItems.length === 0) {
      toast.error("Vui lòng thêm ít nhất một sản phẩm với serial numbers");
      return;
    }

    // Check for duplicate serial numbers
    const allSerials = validItems.flatMap((item) => item.serial_numbers);
    const serialNumbers = allSerials.map((s) => s.trim().toUpperCase());
    const uniqueSerials = new Set(serialNumbers);
    if (serialNumbers.length !== uniqueSerials.size) {
      toast.error("Có serial number bị trùng. Vui lòng kiểm tra lại.");
      return;
    }

    setLoading(true);
    try {
      const receiptData: CreateWarehouseReceiptDto = {
        receipt_date: receiptDate,
        receipt_type: receiptType,
        supplier_name: receiptType === "PURCHASE" ? (supplierName || undefined) : undefined,
        notes: notes || undefined,
        items: validItems.map((item) => ({
          product_id: item.product_id!,
          unit_price: item.unit_price ? Number(item.unit_price) : undefined,
          serial_numbers: item.serial_numbers.map((s) => s.trim()),
        })),
      };

      await warehouseService.updateReceipt(receiptId, receiptData);
      toast.success("Đã cập nhật phiếu nhập kho thành công");
      router.push(`/admin/warehouses/receipts/${receiptId}`);
    } catch (error: any) {
      console.error("Failed to update receipt", error);
      toast.error(error?.message || "Không thể cập nhật phiếu nhập kho");
    } finally {
      setLoading(false);
    }
  };

  if (!authorized) return null;

  if (loadingData) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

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
            <h1 className="text-2xl md:text-3xl font-bold">Chỉnh Sửa Phiếu Nhập Kho</h1>
            <p className="text-muted-foreground mt-1">Cập nhật thông tin phiếu nhập kho #{receiptId}</p>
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
                    <CardTitle>Sản phẩm và Serial Numbers</CardTitle>
                    <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
                      <Plus className="w-4 h-4 mr-2" />
                      Thêm sản phẩm
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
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
                            handleProductChange(itemIndex, parseInt(value))
                          }
                          disabled={loadingProducts}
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

                      {/* Unit Price */}
                      {item.product_id && (
                        <div>
                          <Label htmlFor={`unit-price-${itemIndex}`}>Đơn giá (VND)</Label>
                          <Input
                            id={`unit-price-${itemIndex}`}
                            type="number"
                            placeholder="VD: 15000000"
                            value={item.unit_price || ""}
                            onChange={(e) =>
                              handleUnitPriceChange(
                                itemIndex,
                                e.target.value ? Number(e.target.value) : undefined
                              )
                            }
                            className="text-sm"
                            min="0"
                            step="1000"
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Đơn giá này sẽ áp dụng cho tất cả serial numbers của sản phẩm này
                          </p>
                        </div>
                      )}

                      {/* Serials */}
                      {item.product_id && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label>Serial Numbers *</Label>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleAddSerial(itemIndex)}
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Thêm serial
                            </Button>
                          </div>

                          {item.serial_numbers.map((serialNumber, serialIndex) => (
                            <div
                              key={serialIndex}
                              className="flex gap-2 items-start p-3 border rounded bg-muted/50"
                            >
                              <div className="flex-1">
                                <Label className="text-xs">Serial Number *</Label>
                                <Input
                                  placeholder="VD: SN001234567"
                                  value={serialNumber}
                                  onChange={(e) =>
                                    handleSerialChange(
                                      itemIndex,
                                      serialIndex,
                                      e.target.value
                                    )
                                  }
                                  className="font-mono text-sm"
                                  required
                                />
                              </div>
                              {item.serial_numbers.length > 0 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveSerial(itemIndex, serialIndex)}
                                  className="mt-6"
                                >
                                  <X className="w-4 h-4 text-destructive" />
                                </Button>
                              )}
                            </div>
                          ))}

                          {item.serial_numbers.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                              Vui lòng thêm ít nhất một serial number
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
              {/* Receipt Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Thông tin phiếu nhập</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="receipt_type">Loại nhập kho *</Label>
                    <Select
                      value={receiptType}
                      onValueChange={(value: "PURCHASE" | "CUSTOMER_RETURN") => {
                        setReceiptType(value);
                        // Clear supplier name when switching to CUSTOMER_RETURN
                        if (value === "CUSTOMER_RETURN") {
                          setSupplierName("");
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn loại nhập kho" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PURCHASE">Nhập từ nhà cung cấp</SelectItem>
                        <SelectItem value="CUSTOMER_RETURN">Khách hàng trả hàng</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="receipt_date">Ngày nhập kho *</Label>
                    <Input
                      id="receipt_date"
                      type="date"
                      value={receiptDate}
                      onChange={(e) => setReceiptDate(e.target.value)}
                      required
                    />
                  </div>

                  {receiptType === "PURCHASE" && (
                    <div>
                      <Label htmlFor="supplier_name">Nhà cung cấp</Label>
                      <Input
                        id="supplier_name"
                        value={supplierName}
                        onChange={(e) => setSupplierName(e.target.value)}
                        placeholder="Tên nhà cung cấp"
                      />
                    </div>
                  )}

                  <div>
                    <Label htmlFor="notes">Ghi chú</Label>
                    <Textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ghi chú về phiếu nhập..."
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
                      Đang cập nhật...
                    </>
                  ) : (
                    "Cập nhật"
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

