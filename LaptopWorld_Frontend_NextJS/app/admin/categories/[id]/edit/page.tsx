"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { CategoryForm } from "@/components/admin/CategoryForm";
import { categoryService } from "@/services/categoryService";
import { CategoryResponseDto } from "@/types/api";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const CategoryEdit = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string | undefined;
  const [category, setCategory] = useState<CategoryResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCategory = async () => {
      if (!id) {
        toast.error("Không tìm thấy ID danh mục");
        router.replace("/admin/categories");
        return;
      }

      try {
        setLoading(true);
        const categoryId = parseInt(id, 10);
        if (isNaN(categoryId)) {
          toast.error("ID danh mục không hợp lệ");
          router.replace("/admin/categories");
          return;
        }

        const data = await categoryService.getCategoryById(categoryId);
        setCategory(data);
        console.log("Category data:", data);
      } catch (error: any) {
        console.error("Error loading category:", error);
        toast.error("Không thể tải thông tin danh mục: " + (error.message || "Lỗi không xác định"));
        router.replace("/admin/categories");
      } finally {
        setLoading(false);
      }
    };

    loadCategory();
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

  if (!category) {
    return null;
  }

  return (
    <AdminLayout>
      <CategoryForm mode="edit" initialData={category} />
    </AdminLayout>
  );
};

export default CategoryEdit;
