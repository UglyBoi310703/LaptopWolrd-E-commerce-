"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { BrandForm } from "@/components/admin/BrandForm";
import { brandService } from "@/services/brandService";
import { BrandResponseDto } from "@/types/api";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const BrandEdit = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string | undefined;
  const [brand, setBrand] = useState<BrandResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadBrand = async () => {
      if (!id) {
        toast.error("Không tìm thấy ID thương hiệu");
        router.replace("/admin/brands");
        return;
      }

      try {
        setLoading(true);
        const brandId = parseInt(id, 10);
        if (isNaN(brandId)) {
          toast.error("ID thương hiệu không hợp lệ");
          router.replace("/admin/brands");
          return;
        }

        const data = await brandService.getBrandById(brandId);
        setBrand(data);
        console.log("Brand data:", data);
      } catch (error: any) {
        console.error("Error loading brand:", error);
        toast.error("Không thể tải thông tin thương hiệu: " + (error.message || "Lỗi không xác định"));
        router.replace("/admin/brands");
      } finally {
        setLoading(false);
      }
    };

    loadBrand();
  }, [id, router]);

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  if (!brand) {
    return null;
  }

  return (
    <AdminLayout>
      <BrandForm mode="edit" initialData={brand as BrandResponseDto} />
    </AdminLayout>
  );
};

export default BrandEdit;
