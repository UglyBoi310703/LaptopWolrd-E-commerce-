"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { ProductForm } from "@/components/admin/ProductForm";
import { productService } from "@/services/productService";
import { ProductResponseDto } from "@/types/api";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const ProductEdit = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string | undefined;
  const [product, setProduct] = useState<ProductResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProduct = async () => {
      if (!id) {
        toast.error("Không tìm thấy ID sản phẩm");
        router.replace("/admin/products");
        return;
      }

      try {
        setLoading(true);
        const productData = await productService.getProductById(Number(id));
        setProduct(productData);
      } catch (error: any) {
        toast.error(error.message || "Không thể tải thông tin sản phẩm");
        router.replace("/admin/products");
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id, router]);

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  if (!product) {
    return null;
  }

  return (
    <AdminLayout>
      <ProductForm mode="edit" initialData={product} />
    </AdminLayout>
  );
};

export default ProductEdit;
