"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Upload, 
  X, 
  Save, 
  ArrowLeft, 
  FolderTree, 
  Loader2, 
  Link as LinkIcon,
  Image as ImageIcon,
  Package,
  Tags,
  Check,
  Search
} from "lucide-react";
import { toast } from "sonner";
import { categoryService } from "@/services/categoryService";
import { brandService } from "@/services/brandService";
import { uploadService } from "@/services/uploadService";
import { CategoryResponseDto, BrandResponseDto } from "@/types/api";
import { categorySchema, type CategoryFormData } from "@/schemas/categorySchema";

interface CategoryFormProps {
  initialData?: CategoryResponseDto;
  mode: "create" | "edit";
}

export const CategoryForm = ({ initialData, mode }: CategoryFormProps) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | undefined>(initialData?.image_url);
  const [imagePublicId, setImagePublicId] = useState<string | undefined>(undefined);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);
  const [uploadMethod, setUploadMethod] = useState<'file' | 'url'>('file');
  const [imageUrlInput, setImageUrlInput] = useState<string>('');

  // ✅ Brands management
  const [brands, setBrands] = useState<BrandResponseDto[]>([]);
  const [selectedBrandIds, setSelectedBrandIds] = useState<number[]>([]);
  const [brandSearchQuery, setBrandSearchQuery] = useState("");
  const [loadingBrands, setLoadingBrands] = useState(false);

  useEffect(() => {
    if (mode === "edit" && initialData?.brands?.length) {
      setSelectedBrandIds(initialData.brands.map(b => b.brand_id));
      console.log("CategoryForm initialData brands:", initialData);
    } else if (mode === "create") {
      setSelectedBrandIds([]);
    }
  }, [initialData?.brands, mode]);

  // ✅ Load brands
  useEffect(() => {
    const loadBrands = async () => {
      setLoadingBrands(true);
      try {
        const response = await brandService.getBrands();
        setBrands(response.data);
      } catch (error) {
        console.error("Error loading brands:", error);
        toast.error("Không tải được danh sách thương hiệu");
      } finally {
        setLoadingBrands(false);
      }
    };
    loadBrands();
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: initialData?.name || "",
      slug: initialData?.slug || "",
      description: initialData?.description || "",
      status: initialData?.is_active !== undefined ? (initialData.is_active ? "active" : "inactive") : "active",
    },
  });

  const getImageDisplayUrl = (url?: string): string => {
    if (!url) return "/placeholder.svg";
    if (url.startsWith("blob:")) return url;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const backendBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
    const cleanPath = url.startsWith('/') ? url : `/${url}`;
    return `${backendBaseUrl}${cleanPath}`;
  };

  const nameValue = watch("name");
  const slugValue = watch("slug");

  // ✅ Auto-generate slug
  useEffect(() => {
    if (mode === "create" && nameValue) {
      const slug = nameValue
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      
      if (slug !== slugValue) {
        setValue("slug", slug, { shouldValidate: false, shouldDirty: false });
      }
    }
  }, [nameValue, mode, setValue, slugValue]);

  // ✅ Sync form when initialData loads (edit mode)
  useEffect(() => {
    if (mode === "edit" && initialData) {
      reset({
        name: initialData.name || "",
        slug: initialData.slug || "",
        description: initialData.description || "",
        status: initialData.is_active ? "active" : "inactive",
      });
      setImageUrl(initialData.image_url);
      setImagePublicId(initialData.image_public_id);
    }
  }, [initialData, mode, reset]);

  // ✅ Filter brands - Dùng useMemo
  const filteredBrands = useMemo(() => 
    brands.filter(brand =>
      brand.brand_name.toLowerCase().includes(brandSearchQuery.toLowerCase())
    ),
    [brands, brandSearchQuery]
  );

  // ✅ FIX: Dùng useCallback để tránh re-create function
  const toggleBrand = useCallback((brandId: number) => {
    setSelectedBrandIds(prev => 
      prev.includes(brandId)
        ? prev.filter(id => id !== brandId)
        : [...prev, brandId]
    );
  }, []);

  const selectAllBrands = useCallback(() => {
    setSelectedBrandIds(filteredBrands.map(b => b.brand_id));
  }, [filteredBrands]);

  const clearAllBrands = useCallback(() => {
    setSelectedBrandIds([]);
  }, []);

  const onSubmit = async (data: CategoryFormData) => {
    try {
      setLoading(true);

      let finalImageUrl = imageUrl;
      let finalPublicId = imagePublicId;
      
      if (imageFile) {
        toast.info("Đang upload ảnh từ file...");
        setUploadingImage(true);
        try {
          const uploadResult = await uploadService.replaceImage(
            imageFile,
            initialData?.image_public_id,  // Tự động xóa ảnh cũ nếu có
            'category'
          );
          finalImageUrl = uploadResult.image_url;
          finalPublicId = uploadResult.image_public_id;
          setImageUrl(finalImageUrl);
          setImagePublicId(finalPublicId);
          toast.success("Upload ảnh thành công!");
        } catch (uploadError: any) {
          console.error("Image upload error:", uploadError);
          toast.error("Lỗi khi upload ảnh: " + (uploadError.message || "Lỗi không xác định"));
          setLoading(false);
          setUploadingImage(false);
          return;
        } finally {
          setUploadingImage(false);
        }
      }
      else if (uploadMethod === 'url' && imageUrlInput.trim()) {
        toast.info("Đang upload ảnh từ URL...");
        setUploadingImage(true);
        try {
          const uploadResult = await uploadService.replaceImage(
            imageUrlInput.trim(),
            initialData?.image_public_id,  // Tự động xóa ảnh cũ nếu có
            'category'
          );
          finalImageUrl = uploadResult.image_url;
          finalPublicId = uploadResult.image_public_id;
          setImageUrl(finalImageUrl);
          setImagePublicId(finalPublicId);
          toast.success("Upload ảnh thành công!");
        } catch (uploadError: any) {
          console.error("Image upload from URL error:", uploadError);
          toast.error("Lỗi khi upload ảnh từ URL: " + (uploadError.message || "Lỗi không xác định"));
          setLoading(false);
          setUploadingImage(false);
          return;
        } finally {
          setUploadingImage(false);
        }
      }

      const categoryData = {
        name: data.name,
        slug: data.slug,
        description: data.description,
        is_active: data.status === "active",
        image_url: finalImageUrl,
        image_public_id: finalPublicId,
        brand_ids: selectedBrandIds.length > 0 ? selectedBrandIds : undefined,
      };

      console.log("CategoryForm - Submitting data:", {
        mode,
        categoryData,
        categoryId: initialData?.category_id
      });

      if (mode === "create") {
        await categoryService.createCategory(categoryData);
        toast.success("Tạo danh mục thành công!");
        router.push("/admin/categories");
      } else {
        if (!initialData?.category_id) {
          throw new Error("Category ID is required for update");
        }

        const updatePayload = {
          ...categoryData,
          old_image_url: initialData?.image_url,
          old_image_public_id: initialData?.image_public_id,
        };

        console.log("CategoryForm - Update payload:", updatePayload);
        
        await categoryService.updateCategory(initialData.category_id, updatePayload);
        toast.success("Cập nhật danh mục thành công!");
        router.push("/admin/categories");
      }
    } catch (error: any) {
      console.error("Submit error:", error);
      const errorMessage = error?.response?.data?.message || error.message || "Có lỗi xảy ra";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Kích thước ảnh không được vượt quá 5MB");
        return;
      }

      if (!file.type.startsWith('image/')) {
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
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(undefined);
    setImageUrl(undefined);
    setImagePublicId(undefined);
    setImageUrlInput('');
    
    const fileInput = document.getElementById('image') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleUrlInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageUrlInput(e.target.value);
    setImageFile(null);
    setImagePreview(undefined);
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
            onClick={() => router.push("/admin/categories")}
            className="h-10 w-10"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {mode === "create" ? "Tạo danh mục mới" : "Chỉnh sửa danh mục"}
            </h1>
            <p className="text-muted-foreground mt-1">
              {mode === "create" 
                ? "Thêm danh mục sản phẩm mới vào hệ thống" 
                : "Cập nhật thông tin danh mục"}
            </p>
          </div>
        </div>
        <Button type="submit" disabled={loading || uploadingImage} size="lg" className="gap-2">
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Đang xử lý...
            </>
          ) : (
            <>
              <Save className="h-5 w-5" />
              {mode === "create" ? "Tạo danh mục" : "Lưu thay đổi"}
            </>
          )}
        </Button>
      </div>

      {/* Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Thông tin cơ bản
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">
                  Tên danh mục <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  {...register("name")}
                  placeholder="Ví dụ: Điện thoại, Laptop..."
                  className="h-11"
                />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">
                  Slug <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="slug"
                  {...register("slug")}
                  placeholder="dien-thoai, laptop..."
                  className="h-11 font-mono text-sm"
                  readOnly={mode === "create"}
                />
                {errors.slug && (
                  <p className="text-sm text-destructive">{errors.slug.message}</p>
                )}
                {mode === "create" && (
                  <p className="text-xs text-muted-foreground">
                    Slug được tự động tạo từ tên danh mục
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Mô tả</Label>
                <Textarea
                  id="description"
                  {...register("description")}
                  placeholder="Mô tả chi tiết về danh mục..."
                  className="min-h-[120px] resize-none"
                />
                {errors.description && (
                  <p className="text-sm text-destructive">{errors.description.message}</p>
                )}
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
                      onChange={handleUrlInputChange}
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
                  {imageFile?.name || imageUrlInput || "Ảnh danh mục"}
                </p>
                <Button type="button" variant="destructive" size="sm" onClick={handleRemoveImage} className="mt-2">
                  <X className="w-4 h-4 mr-1" /> Xóa
                </Button>
              </div>
            </div>
          )}
            </CardContent>
          </Card>

          {/* Brands Selection */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex flex-decoration-c items-center gap-2">
                  <Tags className="w-5 h-5" />
                  Thương hiệu ({selectedBrandIds.length} đã chọn)
                </CardTitle>
               
              </div>
              <div className="flex gap-2 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={selectAllBrands}
                    disabled={loadingBrands || filteredBrands.length === 0}
                  >
                    Chọn tất cả
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearAllBrands}
                    disabled={selectedBrandIds.length === 0}
                  >
                    Bỏ chọn
                  </Button>
                </div>
            </CardHeader>
            <CardContent>
              {loadingBrands ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm kiếm thương hiệu..."
                      value={brandSearchQuery}
                      onChange={(e) => setBrandSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  <Separator />

                  {/* Selected Brands Preview */}
                  {selectedBrandIds.length > 0 && (
                    <div className="flex flex-wrap gap-2 p-3 bg-muted/50 rounded-lg">
                      {brands
                        .filter(b => selectedBrandIds.includes(b.brand_id))
                        .map(brand => (
                          <Badge 
                            key={brand.brand_id} 
                            variant="secondary"
                            className="gap-1 pr-1"
                          >
                            {brand.brand_name}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleBrand(brand.brand_id);
                              }}
                              className="ml-1 rounded-full hover:bg-destructive/20 p-0.5"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </Badge>
                        ))}
                    </div>
                  )}

                  {/* Brand List */}
                  <ScrollArea className="h-[300px] rounded-md border p-4">
                    {filteredBrands.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        {brandSearchQuery 
                          ? "Không tìm thấy thương hiệu phù hợp" 
                          : "Chưa có thương hiệu nào"}
                      </div>
                    ) : (
                      <div className="space-y-2">
                      {filteredBrands.map((brand) => {
                      const isSelected = selectedBrandIds.includes(brand.brand_id);
                      return (
                        <div
                          key={brand.brand_id}
                          className="flex items-center space-x-3 p-3 rounded-lg" // BỎ hover:bg-accent
                        >
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleBrand(brand.brand_id)}
                          />

                          <label
                            onClick={() => toggleBrand(brand.brand_id)}
                            className="flex-1 cursor-pointer flex items-center justify-between select-none"
                          >
                            <div className="flex items-center gap-3">
                              {brand.image_url ? (
                                <img
                                  src={getImageDisplayUrl(brand.image_url)}
                                  alt={brand.brand_name}
                                  className="w-8 h-8 object-contain rounded"
                                  onError={(e) => ((e.target as HTMLImageElement).src = "/placeholder.svg")}
                                />
                              ) : (
                                <div className="w-8 h-8 bg-muted rounded flex items-center justify-center">
                                  <Tags className="w-4 h-4 text-muted-foreground" />
                                </div>
                              )}
                              <div>
                                <p className="font-medium">{brand.brand_name}</p>
                                {brand.description && (
                                  <p className="text-xs text-muted-foreground line-clamp-1">
                                    {brand.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            {isSelected && <Check className="w-5 h-5 text-primary" />}
                          </label>
                        </div>
                      );
                    })}
                      </div>
                    )}
                  </ScrollArea>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Status & Info */}
        <div className="space-y-6">
          {/* Status */}
          <Card>
            <CardHeader>
              <CardTitle>Trạng thái</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="status">
                  Trạng thái danh mục <span className="text-destructive">*</span>
                </Label>
                <Select
                  defaultValue={initialData?.is_active !== undefined ? (initialData.is_active ? "active" : "inactive") : "active"}
                  onValueChange={(value: any) => setValue("status", value)}
                >
                  <SelectTrigger id="status" className="h-11">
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
                {errors.status && (
                  <p className="text-sm text-destructive">{errors.status.message}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Stats (Edit mode only) */}
          {mode === "edit" && initialData && (
            <Card>
             
              <CardHeader>
                <CardTitle>Thống kê</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                    <FolderTree className="w-5 h-5 text-accent" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Sản phẩm</p>
                    <p className="text-xl font-bold">{initialData.product_count ?? 0}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Tags className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Thương hiệu</p>
                    <p className="text-xl font-bold">{selectedBrandIds.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Info */}
          <Card>
            <CardHeader>
              <CardTitle>Hướng dẫn</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <div className="flex gap-2">
                <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-primary font-bold text-xs">1</span>
                </div>
                <p>Điền tên danh mục và slug sẽ tự động được tạo</p>
              </div>
              <div className="flex gap-2">
                <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-primary font-bold text-xs">2</span>
                </div>
                <p>Chọn ảnh đại diện từ máy tính hoặc URL</p>
              </div>
              <div className="flex gap-2">
                <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-primary font-bold text-xs">3</span>
                </div>
                <p>Chọn các thương hiệu liên quan đến danh mục này</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
};