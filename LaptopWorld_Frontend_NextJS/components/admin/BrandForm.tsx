"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Save, ArrowLeft, Upload, X, Link as LinkIcon, Image as ImageIcon, Package } from "lucide-react";
import { toast } from "sonner";
import { brandService } from "@/services/brandService";
import { uploadService } from "@/services/uploadService";
import { CreateBrandDto, UpdateBrandDto } from "@/types/api";
import { Select, SelectItem, SelectContent, SelectValue, SelectTrigger } from "@/components/ui/select";

// Schema theo đúng API bạn cung cấp
const brandSchema = z.object({
  brand_name: z.string().min(2, "Tên thương hiệu phải có ít nhất 2 ký tự"),
  slug: z.string().min(2, "Slug phải có ít nhất 2 ký tự"),
  description: z.string().optional(),
  is_active: z.boolean().default(true),
});

type BrandFormData = z.infer<typeof brandSchema>;

interface BrandFormProps {
  initialData?: {
    brand_id: number;
    brand_name: string;
    slug: string;
    description?: string | null;
    image_url?: string | null;
    image_public_id?: string | null;
    is_active?: boolean;
  };
  mode: "create" | "edit";
}

export const BrandForm = ({ initialData, mode }: BrandFormProps) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [imageUrl, setImageUrl] = useState<string | undefined>(initialData?.image_url || undefined);
  const [imagePublicId, setImagePublicId] = useState<string | undefined>(initialData?.image_public_id || undefined);
  const [oldImageUrl] = useState<string | undefined>(initialData?.image_url);
  const [oldImagePublicId] = useState<string | undefined>(initialData?.image_public_id);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);
  const [uploadMethod, setUploadMethod] = useState<"file" | "url">("file");
  const [imageUrlInput, setImageUrlInput] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<BrandFormData>({
    resolver: zodResolver(brandSchema),
    defaultValues: {
      brand_name: initialData?.brand_name || "",
      slug: initialData?.slug || "",
      description: initialData?.description || "",
      is_active: initialData?.is_active || true,
    },
  });

  const brandNameValue = watch("brand_name");
  const slugValue = watch("slug");
  const isActiveValue = watch("is_active");
  // Auto generate slug từ tên
  useEffect(() => {
    if (mode === "create" && brandNameValue && brandNameValue !== slugValue) {
      const slug = brandNameValue
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      setValue("slug", slug);
    }
  }, [brandNameValue, mode, setValue, slugValue]);

  const getImageDisplayUrl = (url?: string): string => {
    if (!url) return "/placeholder.svg";
    if (url.startsWith("blob:")) return url;
    if (url.startsWith("http")) return url;
    const base = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:5000";
    return `${base}${url.startsWith("/") ? url : `/${url}`}`;
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Kích thước ảnh không được vượt quá 5MB");
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn file ảnh hợp lệ");
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
      setImageUrl(undefined);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(undefined);
    setImageUrl(undefined);
    setImagePublicId(undefined);
    setImageUrlInput("");
    const input = document.getElementById("brand-image") as HTMLInputElement;
    if (input) input.value = "";
  };

  const handleUrlSubmit = async () => {
    if (!imageUrlInput.trim()) return;
    setUploadingImage(true);
    try {
      const result = await uploadService.replaceImage(
        imageUrlInput.trim(),
        initialData?.image_public_id,  // Xóa ảnh cũ nếu có
        'brand'
      );
      setImageUrl(result.image_url);
      setImagePublicId(result.image_public_id);
      toast.success("Upload ảnh từ URL thành công!");
    } catch (err: any) {
      toast.error("Upload thất bại: " + (err.message || "Lỗi không xác định"));
    } finally {
      setUploadingImage(false);
    }
  };

  const onSubmit = async (data: BrandFormData) => {
    setLoading(true);
    let finalImageUrl = imageUrl;
    let finalImagePublicId = imagePublicId;
  
    try {
      // CASE 1: Người dùng chọn file mới → upload file & xóa ảnh cũ
      if (imageFile) {
        toast.info("Đang upload ảnh từ file...");
        setUploadingImage(true);
        const result = await uploadService.replaceImage(
          imageFile, 
          initialData?.image_public_id,  // Tự động xóa ảnh cũ nếu có
          'brand'
        );
        finalImageUrl = result.image_url;
        finalImagePublicId = result.image_public_id;
        toast.success("Upload từ file thành công!");
      }
      // CASE 2: Người dùng nhập URL và chưa từng upload → upload từ URL & xóa ảnh cũ
      else if (uploadMethod === "url" && imageUrlInput.trim() && !imageUrl) {
        toast.info("Đang upload ảnh từ URL...");
        setUploadingImage(true);
        const result = await uploadService.replaceImage(
          imageUrlInput.trim(),
          initialData?.image_public_id,  // Tự động xóa ảnh cũ nếu có
          'brand'
        );
        finalImageUrl = result.image_url;
        finalImagePublicId = result.image_public_id;
        toast.success("Upload từ URL thành công!");
      }
      // CASE 3: Không thay đổi ảnh → giữ nguyên (imageUrl đã có sẵn từ initialData hoặc upload trước đó)
  
      // Cập nhật state để preview đúng
      setImageUrl(finalImageUrl);
      setImagePublicId(finalImagePublicId);
  
      // Payload gửi lên backend
      const payload = {
        brand_name: data.brand_name,
        slug: data.slug,
        description: data.description || null,
        image_url: finalImageUrl || null,
        image_public_id: finalImagePublicId || null,
        is_active: data.is_active || true,
      };
  
      if (mode === "create") {
        await brandService.createBrand(payload as CreateBrandDto);
        toast.success("Tạo thương hiệu thành công!");
      } else {
        if (!initialData?.brand_id) throw new Error("Thiếu ID thương hiệu");
  
        await brandService.updateBrand(initialData.brand_id, {
          ...payload,
          old_image_url: oldImageUrl,
          old_image_public_id: oldImagePublicId,
        } as UpdateBrandDto);
        toast.success("Cập nhật thương hiệu thành công!");
      }
  
      router.push("/admin/brands");
    } catch (error: any) {
      console.error("Lỗi submit:", error);
      toast.error(error?.response?.data?.message || error.message || "Có lỗi xảy ra");
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => router.push("/admin/brands")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {mode === "create" ? "Tạo thương hiệu mới" : "Chỉnh sửa thương hiệu"}
            </h1>
            <p className="text-muted-foreground">
              Quản lý thông tin thương hiệu sản phẩm
            </p>
          </div>
        </div>

        <Button type="submit" disabled={loading || uploadingImage} size="lg" className="gap-2">
          {loading || uploadingImage ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Đang xử lý...
            </>
          ) : (
            <>
              <Save className="h-5 w-5" />
              {mode === "create" ? "Tạo thương hiệu" : "Lưu thay đổi"}
            </>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Thông tin thương hiệu
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">
                  Tên thương hiệu <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  {...register("brand_name")}
                  placeholder="Apple, Samsung, ASUS..."
                  className="h-11"
                />
                {errors.brand_name && <p className="text-sm text-destructive">{errors.brand_name.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">
                  Slug <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="slug"
                  {...register("slug")}
                  placeholder="apple, samsung..."
                  className="h-11 font-mono text-sm"
                  readOnly={mode === "create"}
                />
                {mode === "create" && (
                  <p className="text-xs text-muted-foreground">Slug được tự động tạo từ tên</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Mô tả</Label>
                <Textarea
                  id="description"
                  {...register("description")}
                  placeholder="Thông tin về thương hiệu..."
                  className="min-h-32 resize-none"
                />
              </div>
            </CardContent>
          </Card>

        
          {/* Image Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                Ảnh đại diện
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Upload Method Tabs */}
              <Tabs value={uploadMethod} onValueChange={(value: any) => setUploadMethod(value)}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="file" className="gap-2">
                    <Upload className="w-4 h-4" />
                    Upload File
                  </TabsTrigger>
                  <TabsTrigger value="url" className="gap-2">
                    <LinkIcon className="w-4 h-4" />
                    URL
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="file" className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="image">Chọn ảnh từ máy tính</Label>
                    <Input
                      id="image"
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="h-11 cursor-pointer"
                    />
                    <p className="text-xs text-muted-foreground">
                      Định dạng: JPG, PNG, GIF. Kích thước tối đa: 5MB
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="url" className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="imageUrl">URL ảnh</Label>
                    <Input
                      id="imageUrl"
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="https://example.com/image.jpg"
                      className="h-11"
                    />
                    <p className="text-xs text-muted-foreground">
                      Nhập URL trực tiếp đến file ảnh
                    </p>
                  </div>
                </TabsContent>
              </Tabs>

              {/* Image Preview */}
            {/* Preview ảnh – version hoàn hảo */}
{(imagePreview || imageUrl || imageUrlInput) && (
  <div className="flex items-center gap-4 p-4 border rounded-lg bg-muted/30">
    <div className="w-32 h-32 rounded-lg border bg-white flex items-center justify-center overflow-hidden">
      <img
        src={
          imagePreview ||
          (uploadMethod === "url" && imageUrlInput) ||
          getImageDisplayUrl(imageUrl) ||
          "/placeholder.svg"
        }
        alt="Preview"
        className="max-w-full max-h-full object-contain"
        onError={(e) => {
          (e.target as HTMLImageElement).src = "/placeholder.svg";
        }}
      />
    </div>
    <div>
      <p className="font-medium text-sm truncate max-w-xs">
        {imageFile?.name || imageUrlInput || "Logo thương hiệu"}
      </p>
      <Button type="button" variant="destructive" size="sm" onClick={handleRemoveImage} className="mt-2">
        <X className="w-4 h-4 mr-1" /> Xóa
      </Button>
    </div>
  </div>
)}
            </CardContent>
          </Card>
        </div>

        {/* Right: Status */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Trạng thái</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="is_active">
                  Trạng thái thương hiệu <span className="text-destructive">*</span>
                </Label>
                <Select
                  defaultValue={isActiveValue !== undefined ? (isActiveValue ? "active" : "inactive") : "active"}
                  onValueChange={(value: any) => setValue("is_active", value)}
                >
                  <SelectTrigger id="is_active" className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500" />
                        Đang hoạt động
                      </div>
                    </SelectItem>
                    <SelectItem value="inactive">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-gray-400" />
                        Tạm ngưng
                      </div>
                    </SelectItem>
                  </SelectContent>  
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Hướng dẫn</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-3">
              <p>• Tên thương hiệu sẽ tự động tạo slug</p>
              <p>• Logo nên là hình vuông, nền trong suốt</p>
              <p>• Thương hiệu sẽ xuất hiện trong danh mục khi được chọn từ trang danh mục</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
};