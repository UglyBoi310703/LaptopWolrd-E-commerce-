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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Trash2, Loader2, CheckCircle2, FileText, Package, AlertCircle } from "lucide-react";
import { invoiceService } from "@/services/invoiceService";
import { serialService } from "@/services/serialService";
import { productService } from "@/services/productService";
import { warehouseService } from "@/services/warehouseService";
import { warrantyService } from "@/services/warrantyService";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CreateInvoicePosDto,
  ProductResponseDto,
  SerialResponseDto,
  InvoiceResponseDto,
  InvoiceItemResponseDto,
  CreateWarehouseIssueDto,
  ActivateWarrantyDto,
} from "@/types/api";
import { toast } from "sonner";

interface CartItem {
  product_id: number | null;
  quantity: number;
  unit_price: number;
  discount_amount: number;
}

interface SerialSelection {
  product_id: number;
  serial_ids: number[];
}

type PosStep = "CREATE_INVOICE" | "SHIP_OUT" | "PAYMENT" | "COMPLETED";

export default function PosPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();

  const [currentStep, setCurrentStep] = useState<PosStep>("CREATE_INVOICE");
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<ProductResponseDto[]>([]);
  const [availableSerials, setAvailableSerials] = useState<Record<number, SerialResponseDto[]>>({});
  const [loadingSerials, setLoadingSerials] = useState<Record<number, boolean>>({});

  // Step 1: Customer & Product Selection
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerTaxCode, setCustomerTaxCode] = useState("");
  const [taxRate, setTaxRate] = useState(0);
  const [notes, setNotes] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([
    { product_id: null, quantity: 1, unit_price: 0, discount_amount: 0 },
  ]);

  // Draft Invoice (used internally, not a separate step)
  const [draftInvoice, setDraftInvoice] = useState<InvoiceResponseDto | null>(null);

  // Step 3: Serial Selection
  const [serialSelections, setSerialSelections] = useState<Record<number, number[]>>({});
  const [warehouseIssue, setWarehouseIssue] = useState<any>(null);

  // Step 4: Payment
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK_TRANSFER'>('CASH');
  const [paidInvoice, setPaidInvoice] = useState<InvoiceResponseDto | null>(null);

  // Draft invoice modal
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [loadingDraft, setLoadingDraft] = useState(true);
  const [pendingDraftInvoice, setPendingDraftInvoice] = useState<InvoiceResponseDto | null>(null);

  useEffect(() => {
    if (authorized) {
      loadProducts();
      checkDraftInvoice();
    }
  }, [authorized]);

  const checkDraftInvoice = async () => {
    try {
      setLoadingDraft(true);
      const draft = await invoiceService.getDraftPosInvoice();
      if (draft) {
        setPendingDraftInvoice(draft);
        setShowDraftModal(true);
      }
    } catch (error: any) {
      console.error("Failed to check draft invoice", error);
      // Silently fail - if API doesn't exist or error, just continue
    } finally {
      setLoadingDraft(false);
    }
  };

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
    if (availableSerials[productId]) return;

    setLoadingSerials((prev) => ({ ...prev, [productId]: true }));
    try {
      const response = await serialService.getSerialsByProduct(productId, {
        status: "IN_STOCK",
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

  // ==================== STEP 1: CREATE INVOICE ====================

  const handleAddCartItem = () => {
    setCartItems([
      ...cartItems,
      { product_id: null, quantity: 1, unit_price: 0, discount_amount: 0 },
    ]);
  };

  const handleRemoveCartItem = (index: number) => {
    if (cartItems.length > 1) {
      setCartItems(cartItems.filter((_, i) => i !== index));
    }
  };

  const handleCartItemChange = (index: number, field: keyof CartItem, value: any) => {
    const newItems = [...cartItems];
    newItems[index] = { ...newItems[index], [field]: value };

    // Auto-fill price when product is selected
    if (field === "product_id" && value) {
      const product = products.find((p) => p.product_id === value);
      newItems[index].unit_price = product?.selling_price || 0;
    }

    setCartItems(newItems);
  };

  const handleCreateInvoice = async () => {
    // Validation
    if (!customerName) {
      toast.error("Vui lòng nhập tên khách hàng");
      return;
    }

    if (!customerPhone) {
      toast.error("Vui lòng nhập số điện thoại");
      return;
    }

    const validItems = cartItems.filter(
      (item) => item.product_id !== null && item.quantity > 0 && item.unit_price > 0
    );

    if (validItems.length === 0) {
      toast.error("Vui lòng thêm ít nhất một sản phẩm");
      return;
    }

    setLoading(true);
    try {
      const invoiceData: CreateInvoicePosDto = {
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_address: customerAddress,
        customer_tax_code: customerTaxCode,
        tax_rate: taxRate,
        notes: notes,
        items: validItems.map((item) => ({
          product_id: item.product_id!,
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount_amount: item.discount_amount,
        })),
      };

      const invoice = await invoiceService.createPosInvoice(invoiceData);
      
      // Reload full invoice data to get all relations (product, etc.)
      const fullInvoice = await invoiceService.getDraftPosInvoice();  
      setDraftInvoice(fullInvoice);
      
      // Update customer info from invoice
      setCustomerName(fullInvoice.customer_name);
      setCustomerPhone(fullInvoice.customer_phone);
      setCustomerAddress(fullInvoice.customer_address || "");
      setCustomerTaxCode(fullInvoice.customer_tax_code || "");
      setTaxRate(fullInvoice.tax_rate || 0);
      setNotes(fullInvoice.notes || "");
      
      // Update cart items from invoice
      const newCartItems: CartItem[] = (fullInvoice.items || []).map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: Number(item.unit_price),
        discount_amount: Number(item.discount_amount || 0),
      }));
      setCartItems(newCartItems.length > 0 ? newCartItems : [{ product_id: null, quantity: 1, unit_price: 0, discount_amount: 0 }]);
      
      // Load serials for all products and go to SHIP_OUT step
      const loadPromises = (fullInvoice.items || [])
        .filter((item) => item.product_id)
        .map((item) => loadSerialsForProduct(item.product_id));
      await Promise.all(loadPromises);
      
      setCurrentStep("SHIP_OUT");
      toast.success("Đã tạo hóa đơn tạm thành công");
    } catch (error: any) {
      console.error("Failed to create invoice", error);
      toast.error(error?.message || "Không thể tạo hóa đơn");
    } finally {
      setLoading(false);
    }
  };


  // ==================== STEP 3: SHIP OUT ====================

  const handleSerialSelectionChange = (productId: number, serialIds: number[]) => {
    setSerialSelections((prev) => ({
      ...prev,
      [productId]: serialIds,
    }));
  };

  const handleShipOut = async () => {
    if (!draftInvoice) return;
    // Validation: Check if all products have serials selected
    const invoiceItems = draftInvoice.items || [];
    if (invoiceItems.length === 0) {
      toast.error("Hóa đơn không có sản phẩm");
      return;
    }
    let allSerialsSelected = true;
    const issueItems: { product_id: number; serial_ids: number[] }[] = [];
    const allSelectedSerialIds: number[] = [];

    for (const item of invoiceItems) {
      const selectedSerials = serialSelections[item.product_id] || [];
      if (selectedSerials.length !== item.quantity) {
        allSerialsSelected = false;
        break;
      }
      
      // Check for duplicates across all products
      for (const serialId of selectedSerials) {
        if (allSelectedSerialIds.includes(serialId)) {
          toast.error("Mỗi serial chỉ có thể được chọn một lần");
          return;
        }
        allSelectedSerialIds.push(serialId);
      }
      
      issueItems.push({
        product_id: item.product_id,
        serial_ids: selectedSerials,
      });
    }

    if (!allSerialsSelected) {
      toast.error("Vui lòng chọn đủ serial cho tất cả sản phẩm");
      return;
    }

    setLoading(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      const issueData: CreateWarehouseIssueDto = {
        issue_date: today,
        issue_type: "SALE",
        invoice_id: draftInvoice.invoice_id,
        notes: `Xuất kho cho hóa đơn ${draftInvoice.invoice_code}`,
        items: issueItems,
      };
      
      const issue = await warehouseService.createIssue(issueData);
      
      // Reload invoice to get updated data with warehouse issue
      const updatedInvoice = await invoiceService.getDraftPosInvoice();
      setDraftInvoice(updatedInvoice);
      
      setCurrentStep("PAYMENT");
      toast.success("Đã xuất kho và giao máy thành công");
    } catch (error: any) {
      console.error("Failed to ship out", error);
      toast.error(error?.message || "Không thể xuất kho");
    } finally {
      setLoading(false);
    }
  };

  // ==================== STEP 4: PAYMENT ====================

  const handlePayment = async () => {
    if (!draftInvoice) return;

    setLoading(true);
    try {
      // Call API to pay POS invoice (this will mark as PAID and activate warranty)
      const paidInvoice = await invoiceService.payPosInvoice(draftInvoice.invoice_id, paymentMethod);

      setPaidInvoice(paidInvoice);
      setCurrentStep("COMPLETED");
      toast.success("Đã thanh toán và kích hoạt bảo hành thành công");
    } catch (error: any) {
      console.error("Failed to process payment", error);
      toast.error(error?.message || "Không thể xử lý thanh toán");
    } finally {
      setLoading(false);
    }
  };

  const handlePrintInvoice = async () => {
    if (!paidInvoice) return;

    try {
      const blob = await invoiceService.exportInvoicePDF(paidInvoice.invoice_id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${paidInvoice.invoice_code}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      toast.error("Không thể in hóa đơn");
    }
  };

  const handlePrintWarehouseIssue = async () => {
    if (!warehouseIssue) return;

    try {
      const blob = await warehouseService.exportIssuePDF(warehouseIssue.issue_id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `warehouse-issue-${warehouseIssue.issue_code}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      toast.error("Không thể in phiếu xuất kho");
    }
  };

  const handleNewSale = () => {
    // Reset all state
    setCurrentStep("CREATE_INVOICE");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerAddress("");
    setCustomerTaxCode("");
    setTaxRate(0);
    setNotes("");
    setCartItems([{ product_id: null, quantity: 1, unit_price: 0, discount_amount: 0 }]);
    setDraftInvoice(null);
    setSerialSelections({});
    setWarehouseIssue(null);
    setPaymentMethod('CASH');
    setPaidInvoice(null);
    setAvailableSerials({});
  };

  // ==================== DRAFT INVOICE HANDLERS ====================

  const handleContinueDraft = async () => {
    if (!pendingDraftInvoice) return;

    setLoading(true);
    try {
      // Reload full invoice data
      const fullInvoice = await invoiceService.getInvoiceById(pendingDraftInvoice.invoice_id);
      setDraftInvoice(fullInvoice);

      // Update customer info
      setCustomerName(fullInvoice.customer_name);
      setCustomerPhone(fullInvoice.customer_phone);
      setCustomerAddress(fullInvoice.customer_address || "");
      setCustomerTaxCode(fullInvoice.customer_tax_code || "");
      setTaxRate(fullInvoice.tax_rate || 0);
      setNotes(fullInvoice.notes || "");

      // Update cart items
      const newCartItems: CartItem[] = (fullInvoice.items || []).map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        discount_amount: item.discount_amount || 0,
      }));
      setCartItems(newCartItems.length > 0 ? newCartItems : [{ product_id: null, quantity: 1, unit_price: 0, discount_amount: 0 }]);

      // Check if warehouse issue exists (already shipped)
      let hasWarehouseIssue = false;
      let issue: any = null;

      // Check warehouseIssues in response
      if (fullInvoice.warehouseIssues && fullInvoice.warehouseIssues.length > 0) {
        issue = fullInvoice.warehouseIssues[0];
        hasWarehouseIssue = true;
      } 
      // Check warehouse_issue_ids and load if needed
      else if (fullInvoice.warehouse_issue_ids && fullInvoice.warehouse_issue_ids.length > 0) {
        try {
          issue = await warehouseService.getIssueById(fullInvoice.warehouse_issue_ids[0]);
          hasWarehouseIssue = true;
        } catch (error) {
          console.error("Failed to load warehouse issue", error);
          // Continue as if not shipped
        }
      }

      if (hasWarehouseIssue && issue) {
        setWarehouseIssue(issue);
        
        // Load serial selections from warehouse issue
        const serialsMap: Record<number, number[]> = {};
        if (issue.items) {
          for (const issueItem of issue.items) {
            if (issueItem.serial_ids && issueItem.serial_ids.length > 0) {
              serialsMap[issueItem.product_id] = issueItem.serial_ids;
            }
          }
        }
        setSerialSelections(serialsMap);
        
        // Load serials for display
        for (const item of fullInvoice.items || []) {
          if (item.product_id) {
            await loadSerialsForProduct(item.product_id);
          }
        }
        
        setCurrentStep("PAYMENT");
      } else {
        // Not shipped yet - go to ship out step
        // Load serials for all products
        const loadPromises = (fullInvoice.items || [])
          .filter((item) => item.product_id)
          .map((item) => loadSerialsForProduct(item.product_id));
        await Promise.all(loadPromises);
        
        setCurrentStep("SHIP_OUT");
      }

      // Reset payment method to default
      setPaymentMethod('CASH');
      
      setShowDraftModal(false);
      setPendingDraftInvoice(null);
      toast.success("Đã tải lại giao dịch");
    } catch (error: any) {
      console.error("Failed to continue draft", error);
      toast.error(error?.message || "Không thể tải lại giao dịch");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelDraft = async () => {
    if (!pendingDraftInvoice) return;

    setLoading(true);
    try {
      await invoiceService.cancelInvoice(pendingDraftInvoice.invoice_id);
      setShowDraftModal(false);
      setPendingDraftInvoice(null);
      handleNewSale();
      toast.success("Đã hủy giao dịch");
    } catch (error: any) {
      console.error("Failed to cancel draft", error);
      toast.error(error?.message || "Không thể hủy giao dịch");
    } finally {
      setLoading(false);
    }
  };

  if (!authorized) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const calculateTotal = () => {
    return cartItems.reduce((sum, item) => {
      const itemTotal = (item.unit_price - (item.discount_amount || 0)) * item.quantity;
      return sum + itemTotal;
    }, 0);
  };

  const totalAmount = calculateTotal();
  const taxAmount = (totalAmount * taxRate) / 100;
  const finalAmount = totalAmount + taxAmount;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Draft Invoice Modal */}
        <Dialog open={showDraftModal} onOpenChange={(open) => !loading && setShowDraftModal(open)}>
          <DialogContent className="sm:max-w-md" onInteractOutside={(e) => loading && e.preventDefault()}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-yellow-500" />
                Có giao dịch POS đang xử lý
              </DialogTitle>
              <div className="text-sm text-muted-foreground">
                {loadingDraft ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : pendingDraftInvoice ? (
                  <div className="mt-4 space-y-2 text-left">
                    <p className="font-medium">Hóa đơn: {pendingDraftInvoice.invoice_code}</p>
                    <p className="text-sm text-muted-foreground">
                      Khách hàng: {pendingDraftInvoice.customer_name} - {pendingDraftInvoice.customer_phone}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Tổng tiền: {formatCurrency(Number(pendingDraftInvoice.final_amount))}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Số sản phẩm: {(pendingDraftInvoice.items || []).length}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Bạn muốn tiếp tục giao dịch này hay hủy để bắt đầu giao dịch mới?
                    </p>
                  </div>
                ) : null}
              </div>
            </DialogHeader>
            {!loadingDraft && (
              <DialogFooter className="flex-col sm:flex-row gap-2">
                <Button
                  variant="outline"
                  onClick={handleCancelDraft}
                  disabled={loading}
                  className="w-full sm:w-auto"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang xử lý...
                    </>
                  ) : (
                    "Hủy giao dịch"
                  )}
                </Button>
                <Button
                  onClick={handleContinueDraft}
                  disabled={loading}
                  className="w-full sm:w-auto"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang tải...
                    </>
                  ) : (
                    "Tiếp tục giao dịch"
                  )}
                </Button>
              </DialogFooter>
            )}
          </DialogContent>
        </Dialog>

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Bán Hàng Tại Quầy (POS)</h1>
            <p className="text-muted-foreground mt-1">Quy trình bán hàng trực tiếp tại cửa hàng</p>
          </div>
          {currentStep !== "CREATE_INVOICE" && (
            <Button variant="outline" onClick={handleNewSale}>
              Bán hàng mới
            </Button>
          )}
        </div>

        {/* Progress Steps */}
        <div className="flex items-center gap-4 pb-4 border-b">
          <div className={`flex items-center gap-2 ${currentStep === "CREATE_INVOICE" ? "text-primary font-semibold" : ""}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === "CREATE_INVOICE" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
              1
            </div>
            <span>Tạo hóa đơn</span>
          </div>
          <div className="flex-1 h-0.5 bg-muted" />
          <div className={`flex items-center gap-2 ${currentStep === "SHIP_OUT" ? "text-primary font-semibold" : ""}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === "SHIP_OUT" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
              2
            </div>
            <span>Giao máy</span>
          </div>
          <div className="flex-1 h-0.5 bg-muted" />
          <div className={`flex items-center gap-2 ${currentStep === "PAYMENT" || currentStep === "COMPLETED" ? "text-primary font-semibold" : ""}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === "PAYMENT" || currentStep === "COMPLETED" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
              3
            </div>
            <span>Thanh toán</span>
          </div>
        </div>

        {/* STEP 1: CREATE INVOICE */}
        {currentStep === "CREATE_INVOICE" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Customer Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Thông tin khách hàng</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="customer_name">Tên khách hàng *</Label>
                      <Input
                        id="customer_name"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="customer_phone">Số điện thoại *</Label>
                      <Input
                        id="customer_phone"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="customer_address">Địa chỉ</Label>
                    <Input
                      id="customer_address"
                      value={customerAddress || ""}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="customer_tax_code">Mã số thuế</Label>
                    <Input
                      id="customer_tax_code"
                      value={customerTaxCode || ""}
                      onChange={(e) => setCustomerTaxCode(e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Products */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Sản phẩm</CardTitle>
                    <Button type="button" variant="outline" size="sm" onClick={handleAddCartItem}>
                      <Plus className="w-4 h-4 mr-2" />
                      Thêm sản phẩm
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {cartItems.map((item, index) => (
                    <div key={index} className="p-4 border rounded-lg space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Sản phẩm #{index + 1}</Label>
                        {cartItems.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveCartItem(index)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <Label htmlFor={`product-${index}`}>Sản phẩm *</Label>
                          <Select
                            value={item.product_id?.toString() || ""}
                            onValueChange={(value) =>
                              handleCartItemChange(index, "product_id", parseInt(value))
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

                        <div>
                          <Label htmlFor={`quantity-${index}`}>Số lượng *</Label>
                          <Input
                            id={`quantity-${index}`}
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) =>
                              handleCartItemChange(index, "quantity", parseInt(e.target.value) || 1)
                            }
                            required
                          />
                        </div>

                        <div>
                          <Label htmlFor={`price-${index}`}>Đơn giá (VND) *</Label>
                          <Input
                            id={`price-${index}`}
                            type="number"
                            min="0"
                            value={item.unit_price}
                            onChange={(e) =>
                              handleCartItemChange(index, "unit_price", parseFloat(e.target.value) || 0)
                            }
                            required
                          />
                        </div>
                        </div>

                        <div>
                          <Label htmlFor={`discount-${index}`}>Giảm giá (VND)</Label>
                          <Input
                            id={`discount-${index}`}
                            type="number"
                            min="0"
                            value={item.discount_amount || 0}
                            onChange={(e) =>
                            handleCartItemChange(index, "discount_amount", parseFloat(e.target.value) || 0)
                            }
                          />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Thông tin hóa đơn</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="tax_rate">Thuế VAT (%)</Label>
                    <Input
                      id="tax_rate"
                      type="number"
                      min="0"
                      max="100"
                      value={taxRate}
                      onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="notes">Ghi chú</Label>
                    <Textarea
                      id="notes"
                      value={notes || ""}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ghi chú về hóa đơn..."
                      rows={4}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Tổng kết</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tổng tiền:</span>
                    <span className="font-medium">{formatCurrency(totalAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Thuế VAT ({taxRate}%):</span>
                    <span className="font-medium">{formatCurrency(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-semibold pt-2 border-t">
                    <span>Tổng cộng:</span>
                    <span>{formatCurrency(finalAmount)}</span>
                  </div>
                </CardContent>
              </Card>

              <Button
                type="button"
                className="w-full"
                size="lg"
                onClick={handleCreateInvoice}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  "Xác nhận & Tạo hóa đơn"
                )}
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: SHIP OUT */}
        {currentStep === "SHIP_OUT" && draftInvoice && (
          <Card>
            <CardHeader>
              <CardTitle>Giao máy - Xuất kho</CardTitle>
              <p className="text-sm text-muted-foreground mt-2">
                Chọn serial cho từng sản phẩm. Mỗi sản phẩm cần chọn đủ số lượng serial.
              </p>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sản phẩm</TableHead>
                    <TableHead>Số lượng</TableHead>
                    <TableHead>Serial</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(draftInvoice.items || []).map((item) => {
                    const product = products.find((p) => p.product_id === item.product_id);
                    const selectedSerials = serialSelections[item.product_id] || [];
                    const serials = availableSerials[item.product_id] || [];

                    // Load serials if not loaded
                    if (item.product_id && !availableSerials[item.product_id] && !loadingSerials[item.product_id]) {
                      loadSerialsForProduct(item.product_id);
                    }

                    return (
                      <TableRow key={item.invoice_item_id}>
                        <TableCell className="font-medium">
                          {product?.product_name || `Product ID: ${item.product_id}`}
                        </TableCell>
                        <TableCell>{item.quantity || 0}</TableCell>
                        <TableCell>
                          <div className="space-y-2">
                            {Array.from({ length: item.quantity || 0 }).map((_, idx) => {
                              const currentSerialId = selectedSerials[idx];
                              // Get all selected serial IDs from other positions in this product
                              const otherSelectedSerials = selectedSerials.filter((_, i) => i !== idx);
                              // Get all selected serial IDs from other products
                              const allOtherProductSerials: number[] = [];
                              Object.entries(serialSelections).forEach(([pid, sids]) => {
                                if (parseInt(pid) !== item.product_id) {
                                  allOtherProductSerials.push(...sids);
                                }
                              });
                              
                              return (
                                <Select
                                  key={idx}
                                  value={currentSerialId?.toString() || ""}
                                  onValueChange={(value) => {
                                    const newSerials = [...selectedSerials];
                                    newSerials[idx] = parseInt(value);
                                    handleSerialSelectionChange(item.product_id, newSerials);
                                  }}
                                  disabled={loadingSerials[item.product_id]}
                                >
                                  <SelectTrigger className="w-full">
                                    <SelectValue
                                      placeholder={
                                        loadingSerials[item.product_id]
                                          ? "Đang tải..."
                                          : `Chọn serial ${idx + 1}`
                                      }
                                    />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {serials
                                      .filter(
                                        (s) =>
                                          // Show current selected serial or serials not selected elsewhere
                                          s.serial_id === currentSerialId ||
                                          (!otherSelectedSerials.includes(s.serial_id) &&
                                           !allOtherProductSerials.includes(s.serial_id))
                                      )
                                      .map((serial) => (
                                        <SelectItem
                                          key={serial.serial_id}
                                          value={serial.serial_id.toString()}
                                        >
                                          {serial.serial_number}
                                        </SelectItem>
                                      ))}
                                  </SelectContent>
                                </Select>
                              );
                            })}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <div className="mt-6 flex justify-end">
                <Button
                  type="button"
                  size="lg"
                  onClick={handleShipOut}
                  disabled={
                    loading ||
                    (draftInvoice.items || []).some(
                      (item) =>
                        (serialSelections[item.product_id] || []).length !== (item.quantity || 0)
                    )
                  }
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang xử lý...
                    </>
                  ) : (
                    <>
                      <Package className="w-4 h-4 mr-2" />
                      Xuất kho & Giao máy
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 3: PAYMENT */}
        {currentStep === "PAYMENT" && draftInvoice && (
          <Card>
            <CardHeader>
              <CardTitle>Thanh toán & Hoàn tất</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-muted p-4 rounded-lg">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-lg font-semibold">Tổng tiền cần thanh toán:</span>
                  <span className="text-2xl font-bold text-primary">
                    {formatCurrency(Number(draftInvoice.final_amount))}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="payment_method">Phương thức thanh toán *</Label>
                  <Select
                    value={paymentMethod}
                    onValueChange={(value: 'CASH' | 'BANK_TRANSFER') => setPaymentMethod(value)}
                  >
                    <SelectTrigger id="payment_method" className="w-full">
                      <SelectValue placeholder="Chọn phương thức thanh toán" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASH">Tiền mặt</SelectItem>
                      <SelectItem value="BANK_TRANSFER">Chuyển khoản</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  size="lg"
                  onClick={handlePayment}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang xử lý...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Xác nhận & Thu tiền
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 5: COMPLETED */}
        {currentStep === "COMPLETED" && paidInvoice && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-green-500" />
                Hoàn tất bán hàng
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-green-50 p-6 rounded-lg text-center">
                <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Bán hàng thành công!</h3>
                <p className="text-muted-foreground">
                  Hóa đơn {paidInvoice.invoice_code} đã được thanh toán và bảo hành đã được kích hoạt.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={handlePrintInvoice}
                  className="w-full"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  In hóa đơn PDF
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={handlePrintWarehouseIssue}
                  className="w-full"
                >
                  <Package className="w-4 h-4 mr-2" />
                  In phiếu xuất kho
                </Button>
            </div>

              <div className="flex justify-center">
                <Button
                  type="button"
                  size="lg"
                  onClick={handleNewSale}
                >
                  Bán hàng mới
                </Button>
          </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
