"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  ArrowLeft, 
  X, 
  AlertCircle, 
  Plus, 
  Calendar,
  Clock,
  Package,
  ShoppingCart,
  TrendingDown
} from "lucide-react";
import {
  FlashSaleResponseDto,
  CreateFlashSaleDto,
  AddProductToFlashSaleDto,
  ProductResponseDto,
  FlashSaleProductResponseDto,
} from "@/types/api";
import { flashSaleService } from "@/services/flashSaleService";
import { formatVND } from "@/lib/utils";


// ============================================================================
// TYPES
// ============================================================================

interface FormData {
  name: string;
  description: string;
  start_time: string; // datetime-local format
  end_time: string;   // datetime-local format
}

interface SelectedProduct {
  product_id: number;
  product_name: string;
  original_price: number;
  flash_sale_price: number;
  discount_type: "percentage" | "fixed";
  discount_value: number;
}

interface FlashSaleFormProps {
  mode: "create" | "edit";
  initialData?: FlashSaleResponseDto;
  products: ProductResponseDto[]; // Available products
  onSubmit: (
    data: CreateFlashSaleDto,
    products: AddProductToFlashSaleDto[]
  ) => Promise<void>;
  onCancel: () => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export function FlashSaleForm({
  mode,
  initialData,
  products,
  onSubmit,
  onCancel,
}: FlashSaleFormProps) {
  const isEditMode = mode === "edit";
  const isEditableStatus =
    isEditMode && initialData?.status
      ? flashSaleService.isEditable(initialData.status)
      : false;
  // Cho phép chỉnh danh sách sản phẩm nếu đang tạo hoặc status còn editable (UPCOMING/ONGOING)
  const canModifyProductList = mode === "create" || 
  (isEditMode && initialData?.status === "UPCOMING");
  // ========================================================================
  // STATE
  // ========================================================================

  const [formData, setFormData] = useState<FormData>({
    name: initialData?.name || "",
    description: initialData?.description || "",
    start_time: initialData?.start_time
      ? flashSaleService.parseDateTime(initialData.start_time)
      : "",
    end_time: initialData?.end_time
      ? flashSaleService.parseDateTime(initialData.end_time)
      : "",
  });

  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>(
    initialData?.flashSaleProducts
      ? initialData.flashSaleProducts.map((fsp: FlashSaleProductResponseDto) => {
          const productInList = products.find(p => Number(p.product_id) === Number(fsp.product_id));
          const stockQuantity = productInList?.stock_quantity ?? 0;
          const basePrice =
            (fsp.product as any).original_price ??
            (fsp.product as any).selling_price ??
            fsp.product.selling_price;
          const discountPercent = basePrice > 0
            ? Math.round(((basePrice - fsp.flash_sale_price) / basePrice) * 100)
            : 0;

          return {
            product_id: Number(fsp.product_id),
            product_name: fsp.product.product_name,
            original_price: basePrice,
            flash_sale_price: fsp.flash_sale_price,
            discount_type: "percentage",
            discount_value: discountPercent,
          };
        })
      : []
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ========================================================================
  // COMPUTED
  // ========================================================================

  // Tính thời gian bắt đầu tối thiểu (5 phút từ bây giờ)
  const getMinStartTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 5);
    return now.toISOString().slice(0, 16); // Format: YYYY-MM-DDTHH:mm
  };

  const availableProducts = useMemo(() => {
    return products.filter(
      (p: ProductResponseDto) => !selectedProducts.find((sp) => sp.product_id === Number(p.product_id))
    );
  }, [selectedProducts, products]);

  const totalProducts = selectedProducts.length;

  // ========================================================================
  // HANDLERS
  // ========================================================================
  const handleAddProduct = (productId: number) => {
    const product = products.find((p: ProductResponseDto) => p.product_id === productId);
    if (!product) return;
  
    const stockQuantity = product.stock_quantity ?? 0; // Giả sử ProductResponseDto có stock_quantity
    const originalPrice = product.original_price ?? product.selling_price;

    const newProduct: SelectedProduct = {
      product_id: product.product_id,
      product_name: product.product_name,
      original_price: originalPrice,
      flash_sale_price: product.selling_price,
      discount_type: "percentage",
      discount_value: originalPrice > 0
        ? Math.round(((originalPrice - product.selling_price) / originalPrice) * 100)
        : 0,
    };
  
    setSelectedProducts([...selectedProducts, newProduct]);
  
    if (errors.products) {
      const newErrors = { ...errors };
      delete newErrors.products;
      setErrors(newErrors);
    }
  };

  const handleRemoveProduct = (productId: number) => {
    setSelectedProducts(
      selectedProducts.filter((p) => p.product_id !== productId)
    );
  };

  const handleUpdateProduct = (
    productId: number,
    field: keyof Omit<SelectedProduct, "product_id" | "product_name" | "original_price">,
    value: number | string
  ) => {
    setSelectedProducts((prev) =>
      prev.map((p) => {
        if (p.product_id !== productId) return p;

        const updated = { ...p, [field]: value };

        // Auto-calculate flash_sale_price khi thay đổi discount_type hoặc discount_value
        if (field === "discount_type" || field === "discount_value") {
          if (updated.discount_type === "percentage") {
            // % giảm
            const discountPercent = Number(updated.discount_value);
            updated.flash_sale_price = Math.round(
              p.original_price * (1 - discountPercent / 100)
            );
          } else {
            // Số tiền giảm cố định
            const discountAmount = Number(updated.discount_value);
            updated.flash_sale_price = Math.max(0, p.original_price - discountAmount);
          }
        }

        // Nếu thay đổi flash_sale_price trực tiếp, tính lại discount_value
        if (field === "flash_sale_price") {
          const flashPrice = Number(value);
          if (updated.discount_type === "percentage") {
            updated.discount_value = Math.round(
              ((p.original_price - flashPrice) / p.original_price) * 100
            );
          } else {
            updated.discount_value = p.original_price - flashPrice;
          }
        }

        return updated;
      })
    );

    // Clear error cho product này
    const errorKey = `product_${productId}_${field}`;
    if (errors[errorKey]) {
      const newErrors = { ...errors };
      delete newErrors[errorKey];
      setErrors(newErrors);
    }
  };

  // ========================================================================
  // VALIDATION
  // ========================================================================

// === Validate form - v2.0.0: Simplified validation (no quantity limits) ===
const validateForm = (): boolean => {
  const newErrors: Record<string, string> = {};

  // Validate tên Flash Sale
  if (!formData.name.trim()) {
    newErrors.name = "Vui lòng nhập tên Flash Sale";
  }

  // Validate thời gian
  if (!formData.start_time) {
    newErrors.start_time = "Vui lòng chọn thời gian bắt đầu";
  }
  if (!formData.end_time) {
    newErrors.end_time = "Vui lòng chọn thời gian kết thúc";
  }

  if (formData.start_time && formData.end_time) {
    const now = new Date();
    const startTime = new Date(formData.start_time);
    const endTime = new Date(formData.end_time);
    const minStartTime = new Date(now.getTime() + 5 * 60 * 1000); // 5 phút từ bây giờ

    // Kiểm tra start_time phải cách hiện tại ít nhất 5 phút (chỉ khi tạo mới hoặc status UPCOMING)
    if (mode === "create" || (isEditMode && initialData?.status === "UPCOMING")) {
      if (startTime < minStartTime) {
        newErrors.start_time = "Thời gian bắt đầu phải cách hiện tại ít nhất 5 phút để xử lý dữ liệu";
      }
    }

    if (endTime <= startTime) {
      newErrors.end_time = "Thời gian kết thúc phải sau thời gian bắt đầu";
    }
  }

  // Validate số lượng sản phẩm
  if (selectedProducts.length === 0) {
    newErrors.products = "Vui lòng chọn ít nhất một sản phẩm";
  }

  // Validate từng sản phẩm
  selectedProducts.forEach((p) => {
    // Flash sale price
    if (p.flash_sale_price >= p.original_price) {
      newErrors[`product_${p.product_id}_price`] = `Giá Flash Sale phải nhỏ hơn giá gốc`;
    }
    if (p.flash_sale_price <= 0) {
      newErrors[`product_${p.product_id}_price`] = "Giá Flash Sale phải lớn hơn 0";
    }
  });

  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};

  // ========================================================================
  // SUBMIT
  // ========================================================================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      // Scroll to first error
      const firstErrorElement = document.querySelector('[data-error="true"]');
      firstErrorElement?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setIsSubmitting(true);

    try {
      // Convert to ISO 8601
      const submitData: CreateFlashSaleDto = {
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        start_time: flashSaleService.formatDateTime(formData.start_time),
        end_time: flashSaleService.formatDateTime(formData.end_time),
      };

      // Products data
      const productsData: AddProductToFlashSaleDto[] = selectedProducts.map(
        (p) => ({
          product_id: p.product_id,
          flash_sale_price: p.flash_sale_price,
        })
      );

      await onSubmit(submitData, productsData);
    } catch (error: any) {
      console.error("Submit error:", error);
      setErrors({
        submit:
          error.response?.data?.message ||
          error.message ||
          "Có lỗi xảy ra khi lưu Flash Sale",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ========================================================================
  // RENDER HELPERS
  // ========================================================================

  const renderProductCard = (product: SelectedProduct) => {
    const discount = flashSaleService.calculateDiscount(
      product.original_price,
      product.flash_sale_price
    );

    return (
      <Card key={product.product_id} className="p-4">
        <div className="space-y-4">
          {/* Product Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h4 className="font-semibold text-sm">{product.product_name}</h4>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-muted-foreground line-through">
                  {formatVND(product.original_price)}
                </span>
                <Badge variant="destructive" className="text-xs">
                  -{discount}%
                </Badge>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => handleRemoveProduct(product.product_id)}
              disabled={!canModifyProductList}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          <Separator />

          {/* Discount Type Selector */}
          {isEditMode && initialData?.status === "ONGOING" ? null : (
           <div className="bg-gray-50 p-3 rounded-md space-y-3">
           <div className="flex items-center gap-4">
             <label className="text-xs font-medium">Cách giảm giá:</label>
             <div className="flex gap-2">
               <button
                 type="button"
                 onClick={() =>
                   handleUpdateProduct(
                     product.product_id,
                     "discount_type",
                     "percentage"
                   )
                 }
                 className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                   product.discount_type === "percentage"
                     ? "bg-blue-600 text-white border-blue-600"
                     : "bg-white border-gray-300 hover:border-blue-400"
                 }`}
               >
                 % Giảm
               </button>
               <button
                 type="button"
                 onClick={() =>
                   handleUpdateProduct(
                     product.product_id,
                     "discount_type",
                     "fixed"
                   )
                 }
                 className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                   product.discount_type === "fixed"
                     ? "bg-blue-600 text-white border-blue-600"
                     : "bg-white border-gray-300 hover:border-blue-400"
                 }`}
               >
                 Số tiền giảm
               </button>
             </div>
           </div>

           {/* Discount Value Input */}
           <div className="grid grid-cols-2 gap-3">
             <div>
               <label className="block text-xs font-medium mb-1.5">
                 {product.discount_type === "percentage"
                   ? "Phần trăm giảm (%)"
                   : "Số tiền giảm (₫)"}
               </label>
               <input
                 type="number"
                 min="0"
                 max={
                   product.discount_type === "percentage"
                     ? 100
                     : product.original_price
                 }
                 value={product.discount_value}
                 onChange={(e) =>
                   handleUpdateProduct(
                     product.product_id,
                     "discount_value",
                     Number(e.target.value)
                   )
                 }
                 className="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                 placeholder={product.discount_type === "percentage" ? "0-100" : "0"}
               />
             </div>

             <div>
               <label className="block text-xs font-medium mb-1.5">
                 Giá sau giảm (₫)
               </label>
               <input
                 type="number"
                 min="0"
                 max={product.original_price - 1}
                 value={product.flash_sale_price}
                 onChange={(e) =>
                   handleUpdateProduct(
                     product.product_id,
                     "flash_sale_price",
                     Number(e.target.value)
                   )
                 }
                 className={`w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                   errors[`product_${Number(product.product_id)}_price`]
                     ? "border-red-500"
                     : ""
                 }`}
                 data-error={!!errors[`product_${Number(product.product_id)}_price`]}
                 placeholder="0"
               />
               {errors[`product_${product.product_id}_price`] && (
                 <p className="text-xs text-red-500 mt-1">
                   {errors[`product_${product.product_id}_price`]}
                 </p>
               )}
             </div>
           </div>

           <div className="text-xs text-green-600 font-semibold">
             → Giá Flash Sale: {formatVND(product.flash_sale_price)}
             {product.discount_type === "percentage"
               ? ` (Giảm ${product.discount_value}%)`
               : ` (Giảm ${formatVND(product.discount_value)}`}
           </div>
         </div>
          )}
         
        </div>
      </Card>
    );
  };

  // ========================================================================
  // RENDER
  // ========================================================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">
              {mode === "create" ? "Tạo Flash Sale mới" : "Chỉnh sửa Flash Sale"}
            </h1>
            <p className="text-muted-foreground mt-1">
              {mode === "create"
                ? "Tạo campaign Flash Sale với giới hạn mua theo số điện thoại"
                : `Cập nhật thông tin campaign • Status: ${initialData?.status}`}
            </p>
          </div>
        </div>

        {initialData?.status && (
          <Badge
            className={`${
              initialData.status === "ONGOING"
                ? "bg-green-100 text-green-800"
                : initialData.status === "UPCOMING"
                ? "bg-blue-100 text-blue-800"
                : initialData.status === "ENDED"
                ? "bg-gray-100 text-gray-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {flashSaleService.getStatusLabel(initialData.status)}
          </Badge>
        )}
      </div>

      {/* Error Alert */}
      {errors.submit && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{errors.submit}</AlertDescription>
        </Alert>
      )}

      {/* Info Alert */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Lưu ý:</strong> Khách hàng có thể mua <strong>không giới hạn</strong> số lượng sản phẩm trong Flash Sale. 
          Hệ thống sẽ tự động áp dụng giá Flash Sale khi đặt hàng trong thời gian diễn ra.
        </AlertDescription>
      </Alert>

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Thông tin cơ bản */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Thông tin cơ bản
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Tên campaign */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Tên campaign <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.name ? "border-red-500" : ""
                    }`}
                    data-error={!!errors.name}
                    placeholder="VD: Flash Sale Laptop Gaming - Giảm 50%"
                  />
                  {errors.name && (
                    <p className="text-sm text-red-500 mt-1">{errors.name}</p>
                  )}
                </div>

                {/* Mô tả */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Mô tả
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={3}
                    className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Mô tả chi tiết về campaign Flash Sale..."
                  />
                </div>

                <Separator />

                {/* Thời gian */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Start Time */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      <Clock className="w-4 h-4 inline mr-1" />
                      Thời gian bắt đầu <span className="text-red-500">*</span>
                    </label>
                    <input
                     disabled={isEditMode && initialData?.status !== "UPCOMING"}
                      type="datetime-local"
                      value={formData.start_time}
                      min={mode === "create" || (isEditMode && initialData?.status === "UPCOMING") ? getMinStartTime() : undefined}
                      onChange={(e) =>
                        setFormData({ ...formData, start_time: e.target.value })
                      }
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.start_time ? "border-red-500" : ""
                      }`}
                      data-error={!!errors.start_time}
                    />
                    {errors.start_time ? (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.start_time}
                      </p>
                    ) : (
                      (mode === "create" || (isEditMode && initialData?.status === "UPCOMING")) && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Thời gian bắt đầu phải cách hiện tại ít nhất 5 phút
                        </p>
                      )
                    )}
                  </div>

                  {/* End Time */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      <Clock className="w-4 h-4 inline mr-1" />
                      Thời gian kết thúc <span className="text-red-500">*</span>
                    </label>
                    <input
                      disabled={isEditMode && initialData?.status !== "UPCOMING"}
                      type="datetime-local"
                      value={formData.end_time}
                      onChange={(e) =>
                        setFormData({ ...formData, end_time: e.target.value })
                      }
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.end_time ? "border-red-500" : ""
                      }`}
                      data-error={!!errors.end_time}
                    />
                    {errors.end_time && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.end_time}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Products */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Package className="w-5 h-5" />
                    Sản phẩm
                  </CardTitle>
                  {selectedProducts.length > 0 && (
                    <Badge variant="secondary">
                      {selectedProducts.length} sản phẩm
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Add Product */}
                {canModifyProductList && availableProducts.length > 0 && (
                   <div>
                   <label className="block text-sm font-medium mb-2">
                     <Plus className="w-4 h-4 inline mr-1" />
                     Thêm sản phẩm
                   </label>
                   <select
                     onChange={(e) => {
                       if (e.target.value) {
                         handleAddProduct(Number(e.target.value));
                         e.target.value = "";
                       }
                     }}
                     defaultValue=""
                     className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                   >
                     <option value="">Chọn sản phẩm để thêm...</option>
                     {availableProducts.map((p) => (
                       <option key={p.product_id} value={p.product_id}>
                         {p.product_name} ({p.selling_price.toLocaleString()}₫)
                       </option>
                     ))}
                   </select>
                 </div>
                  )}
                {/* Selected Products */}
                {selectedProducts.length > 0 ? (
                  <div className="space-y-3">
                    {selectedProducts.map((product) =>
                      renderProductCard(product)
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 border-2 border-dashed rounded-lg">
                    <Package className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                    <p className="text-sm text-muted-foreground">
                      Chưa có sản phẩm nào được chọn
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Chọn sản phẩm từ danh sách phía trên
                    </p>
                  </div>
                )}

                {errors.products && (
                  <Alert variant="destructive" data-error="true">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{errors.products}</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Tóm tắt</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Package className="w-4 h-4" />
                    <span className="text-sm">Số sản phẩm</span>
                  </div>
                  <p className="text-2xl font-bold">{totalProducts}</p>
                </div>

                <Separator />


                <div>
                  <p className="text-xs text-muted-foreground mb-2">Thời gian</p>
                  <div className="space-y-1">
                    {formData.start_time && formData.end_time ? (
                      <>
                        <p className="text-sm font-medium">
                          {new Date(formData.start_time).toLocaleString("vi-VN")}
                        </p>
                        <p className="text-xs text-muted-foreground">đến</p>
                        <p className="text-sm font-medium">
                          {new Date(formData.end_time).toLocaleString("vi-VN")}
                        </p>
                        <p className="text-xs text-blue-600 mt-2">
                          Duration:{" "}
                          {Math.round(
                            (new Date(formData.end_time).getTime() -
                              new Date(formData.start_time).getTime()) /
                              (1000 * 60 * 60)
                          )}{" "}
                          giờ
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">Chưa chọn</p>
                    )}
                  </div>
                </div>

                {totalProducts > 0 && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-xs text-muted-foreground mb-2">
                        Giảm giá trung bình
                      </p>
                      <div className="flex items-center gap-2">
                        <TrendingDown className="w-4 h-4 text-red-500" />
                        <p className="text-lg font-bold text-red-500">
                          {Math.round(
                            selectedProducts.reduce(
                              (sum, p) =>
                                sum +
                                flashSaleService.calculateDiscount(
                                  p.original_price,
                                  p.flash_sale_price
                                ),
                              0
                            ) / totalProducts
                          )}
                          %
                        </p>
                      </div>
                    </div>
                  </>
                )}

                <Separator />

                {/* Actions */}
                <div className="space-y-2">
                  <Button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? "Đang lưu..."
                      : mode === "create"
                      ? "Tạo Flash Sale"
                      : "Cập nhật"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={onCancel}
                    disabled={isSubmitting}
                  >
                    Hủy
                  </Button>
                </div>

                {mode === "create" && (
                  <p className="text-xs text-muted-foreground text-center mt-4">
                    Status sẽ tự động chuyển sang <strong>ONGOING</strong> khi đến giờ bắt đầu
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Info Card */}
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="pt-6 space-y-2">
                <p className="text-sm font-semibold text-blue-900">
                  💡 Lưu ý quan trọng
                </p>
                <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
                  <li>Giá FS phải nhỏ hơn giá gốc</li>
                  <li>Không giới hạn số lượng mua</li>
                  <li>Tự động áp dụng giá khi đặt hàng</li>
                  <li>Status tự động update</li>
                  <li>Chỉ thêm/xóa sản phẩm khi UPCOMING</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}