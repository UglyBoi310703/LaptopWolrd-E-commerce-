"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FlashSaleForm } from "@/components/admin/FlashSaleForm";
import {
  CreateFlashSaleDto,
  AddProductToFlashSaleDto,
  ProductResponseDto,
} from "@/types/api";
import { flashSaleService } from "@/services/flashSaleService";
import { productService } from "@/services/productService";
import { toast } from "sonner"; // or your toast library
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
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

export default function CreateFlashSalePage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  // Load available products
  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Fetch all active products
      const response = await productService.getProducts();
      console.log("Products:", response);
      setProducts(response.data);
    } catch (err: any) {
      console.error("Error loading products:", err);
      setError(err.message || "Không thể tải danh sách sản phẩm");
      toast.error("Không thể tải danh sách sản phẩm");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (
    data: CreateFlashSaleDto,
    products: AddProductToFlashSaleDto[]
  ) => {
    try {
      toast.loading("Đang tạo Flash Sale...", { id: "create-fs" });
  
      // Bước 1: Tạo campaign
      const flashSale = await flashSaleService.createFlashSale(data);
      // Response có thể là { data: {...} } hoặc {...}
      console.log("Flash Sale test:", flashSale);
      const flashSaleId =
        (flashSale as any)?.data?.data?.flash_sale_id ??
        (flashSale as any)?.flash_sale_id;

      if (!flashSaleId) {
        throw new Error("Không lấy được flash_sale_id từ response createFlashSale");
      }

      toast.loading("Đang thêm sản phẩm...", { id: "create-fs" });

      // Bước 2: Thêm từng sản phẩm
      let successCount = 0;
      const failedProducts: number[] = [];

      for (const product of products) {
        try {
          await flashSaleService.addProductToFlashSale(flashSaleId, product);
          successCount++;
        } catch (err: any) {
          console.error(`Failed to add product ${product.product_id}:`, err);
          failedProducts.push(product.product_id);
        }
      }
  
      // Bước 3: Thông báo kết quả
      if (failedProducts.length === 0) {
        toast.success(
          `Flash Sale đã được tạo thành công với ${successCount} sản phẩm!`,
          { id: "create-fs" }
        );
      } else {
        toast.warning(
          `Flash Sale đã tạo, ${successCount}/${products.length} sản phẩm thành công. ` +
          `Thất bại: ${failedProducts.join(", ")}`,
          { id: "create-fs" }
        );
      }
  
      router.push("/admin/flash-sales");
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        "Có lỗi xảy ra khi tạo Flash Sale";
  
      toast.error(errorMessage, { id: "create-fs" });
    }
  };

 const handleCancel = () => {
    setCancelDialogOpen(true);
  };

  const confirmCancel = () => {
    setCancelDialogOpen(false);
    router.push("/admin/flash-sales");
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
            <p className="text-muted-foreground">Đang tải dữ liệu...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="text-center">
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={loadProducts}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Thử lại
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // No products available
  if (products.length === 0) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="text-center">
              <p className="text-muted-foreground mb-4">
                Không có sản phẩm nào để thêm vào Flash Sale
              </p>
              <button
                onClick={() => router.push("/admin/products")}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Quản lý sản phẩm
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Render form
  return (
    <div className="container mx-auto py-8">
      <FlashSaleForm
        mode="create"
        products={products}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
      />
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Bạn có chắc muốn hủy?</AlertDialogTitle>
            <AlertDialogDescription>
              Tất cả dữ liệu bạn đã nhập sẽ bị mất và không thể khôi phục.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Tiếp tục chỉnh sửa</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancel} className="bg-red-600 hover:bg-red-700">
              Hủy bỏ và thoát
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}