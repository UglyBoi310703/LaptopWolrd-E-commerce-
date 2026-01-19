"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, X, Save, ArrowLeft, Loader2, Plus, Star, Link2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { productService } from "@/services/productService";
import { categoryService } from "@/services/categoryService";
import { brandService } from "@/services/brandService";
import { uploadService } from "@/services/uploadService";

import { ProductResponseDto, CategoryResponseDto, BrandResponseDto, UpdateProductDto, CreateProductDto } from "@/types/api";

// ==================== ZOD SCHEMA ====================
const productSchema = z.object({
  product_name: z.string().min(1, "Tên sản phẩm là bắt buộc"),
  slug: z.string().min(1, "Slug là bắt buộc"),
  sku: z.string().min(1, "SKU là bắt buộc"),
  category_id: z.number().int().positive("Vui lòng chọn danh mục"),
  brand_id: z.number().nullable(),
  original_price: z.number().min(0),
  selling_price: z.number().positive("Giá bán phải > 0"),
  stock_quantity: z.number().min(0),
  short_description: z.string().optional(),
  full_description: z.string().optional(),
  is_active: z.boolean(),
  is_featured: z.boolean(),
});

type ProductFormData = z.infer<typeof productSchema>;

// ✅ UPDATED: Thêm field để phân biệt nguồn ảnh
interface ProductImageExtended {
  image_id?: number;
  image_url: string;
  image_public_id?: string;
  is_primary: boolean;
  file?: File | null;
  previewUrl?: string;
  source: 'file' | 'url' | 'existing'; // ✅ NEW: Phân biệt nguồn ảnh
}

interface ProductFormProps {
  initialData?: ProductResponseDto;
  mode: "create" | "edit";
}

export const ProductForm = ({ initialData, mode }: ProductFormProps) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [categories, setCategories] = useState<CategoryResponseDto[]>([]);
  const [brands, setBrands] = useState<BrandResponseDto[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [addingUrl, setAddingUrl] = useState(false);

  // ✅ NEW: Track các ảnh cũ bị xóa để xóa trên Cloudinary
  const [removedImages, setRemovedImages] = useState<Array<{
    image_public_id?: string;
    image_id?: number;
  }>>([]);

  // ✅ NEW: Specifications state
  const [specifications, setSpecifications] = useState<Array<{ key: string; value: string }>>(
    initialData?.specifications
      ? Object.entries(initialData.specifications).map(([key, value]) => ({
          key,
          value: String(value),
        }))
      : []
  );
  const [newSpecKey, setNewSpecKey] = useState("");
  const [newSpecValue, setNewSpecValue] = useState("");

  const [images, setImages] = useState<ProductImageExtended[]>(
    initialData?.images?.map(img => ({
      image_id: img.image_id,
      image_url: img.image_url,
      image_public_id: img.image_public_id,
      is_primary: img.is_primary,
      file: null,
      source: 'existing', // ✅ Ảnh từ database
    })) || []
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      product_name: initialData?.product_name || "",
      slug: initialData?.slug || "",
      sku: initialData?.sku || "",
      category_id: initialData?.category?.category_id || undefined,
      brand_id: initialData?.brand?.brand_id || null,
      original_price: initialData?.original_price || 0,
      selling_price: initialData?.selling_price || 0,
      stock_quantity: initialData?.stock_quantity || 0,
      short_description: initialData?.short_description || "",
      full_description: initialData?.full_description || "",
      is_active: initialData?.is_active ?? true,
      is_featured: initialData?.is_featured || false,
    },
  });

  const productName = watch("product_name");

  // Auto generate slug
  useEffect(() => {
    if (mode === "create" && productName) {
      const slug = productName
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
  }, [productName, mode, setValue]);

  // Load categories & brands
  useEffect(() => {
    const load = async () => {
      try {
        const [catRes, brandRes] = await Promise.all([
          categoryService.getCategories(),
          brandService.getBrands(),
        ]);
  
        const categories = Array.isArray(catRes) ? catRes : [];
        const brands = brandRes.data ? brandRes.data : [];
        setCategories(categories);
        setBrands(brands);
      } catch (error) {
        console.error("Error loading categories/brands:", error);
        toast.error("Không tải được danh mục hoặc thương hiệu");
      }
    };
    load();
  }, []);

  // Cleanup preview URLs khi component unmount
  useEffect(() => {
    return () => {
      images.forEach(img => {
        if (img.previewUrl) {
          URL.revokeObjectURL(img.previewUrl);
        }
      });
    };
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles: File[] = [];
    files.forEach(file => {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`"${file.name}" quá lớn (>5MB)`);
        return;
      }
      if (!["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
        toast.error(`"${file.name}" không đúng định dạng`);
        return;
      }
      validFiles.push(file);
    });

    const hasPrimary = images.some(img => img.is_primary);
    const newImages: ProductImageExtended[] = validFiles.map((file, i) => ({
      image_url: "",
      image_public_id: undefined,
      is_primary: !hasPrimary && i === 0,
      file,
      previewUrl: URL.createObjectURL(file),
      source: 'file', // ✅ Ảnh từ file local
    }));

    setImages(prev => [...prev, ...newImages]);
    toast.success(`Đã chọn ${validFiles.length} ảnh`);
    e.target.value = "";
  };

  const removeImage = (index: number) => {
    const img = images[index];
    
    // ✅ Track ảnh cũ (existing) bị xóa để xóa trên Cloudinary sau
    if (img.source === 'existing' && img.image_public_id) {
      setRemovedImages(prev => [...prev, {
        image_public_id: img.image_public_id,
        image_id: img.image_id
      }]);
    }
    
    if (img.previewUrl && img.source === 'file') {
      URL.revokeObjectURL(img.previewUrl);
    }
    
    setImages(prev => {
      const updated = prev.filter((_, i) => i !== index);
      if (img.is_primary && updated.length > 0) {
        updated[0].is_primary = true;
      }
      return updated;
    });
    
    toast.info("Đã xóa ảnh");
  };

  const setPrimary = (index: number) => {
    setImages(prev => prev.map((img, i) => ({ ...img, is_primary: i === index })));
    toast.success("Đã đặt làm ảnh chính");
  };

  // ✅ NEW: Specifications handlers
  const handleAddSpecification = () => {
    if (!newSpecKey.trim() || !newSpecValue.trim()) {
      toast.error("Vui lòng nhập đầy đủ tên và giá trị thông số");
      return;
    }

    const keyExists = specifications.some(spec => spec.key.toLowerCase() === newSpecKey.trim().toLowerCase());
    if (keyExists) {
      toast.error("Thông số này đã tồn tại");
      return;
    }

    setSpecifications(prev => [...prev, { key: newSpecKey.trim(), value: newSpecValue.trim() }]);
    setNewSpecKey("");
    setNewSpecValue("");
    toast.success("Đã thêm thông số");
  };

  const handleRemoveSpecification = (index: number) => {
    setSpecifications(prev => prev.filter((_, i) => i !== index));
    toast.info("Đã xóa thông số");
  };

  const handleUpdateSpecification = (index: number, field: 'key' | 'value', value: string) => {
    setSpecifications(prev => prev.map((spec, i) => 
      i === index ? { ...spec, [field]: value } : spec
    ));
  };

  // ✅ UPDATED: Validate image URL
  const validateImageUrl = async (url: string): Promise<boolean> => {
    try {
      new URL(url);
      
      const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
      const urlLower = url.toLowerCase();
      const hasImageExtension = imageExtensions.some(ext => urlLower.includes(ext));
      
      if (!hasImageExtension) {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(true);
          img.onerror = () => resolve(false);
          img.src = url;
          setTimeout(() => resolve(false), 5000);
        });
      }
      
      return true;
    } catch {
      return false;
    }
  };

  // ✅ UPDATED: Thêm ảnh từ URL - chỉ validate và thêm vào state
  const handleAddImageFromUrl = async () => {
    if (!imageUrlInput.trim()) {
      toast.error("Vui lòng nhập URL ảnh");
      return;
    }
    const url = imageUrlInput.trim();
    
    try {
      new URL(url);
    } catch {
      toast.error("URL không hợp lệ");
      return;
    }

    setAddingUrl(true);
    
    try {
      const isValid = await validateImageUrl(url);
      
      if (!isValid) {
        toast.error("URL không phải là ảnh hợp lệ hoặc không thể truy cập");
        setAddingUrl(false);
        return;
      }

      const urlExists = images.some(img => img.image_url === url || img.previewUrl === url);
      if (urlExists) {
        toast.error("Ảnh này đã có trong danh sách");
        setAddingUrl(false);
        return;
      }

      const hasPrimary = images.some(img => img.is_primary);
      
      // ✅ Thêm ảnh từ URL vào state - sẽ upload lên Cloudinary khi submit
      const newImage: ProductImageExtended = {
        image_url: url, // Lưu URL gốc
        image_public_id: undefined,
        is_primary: !hasPrimary,
        file: null,
        previewUrl: url, // Dùng URL làm preview
        source: 'url', // ✅ Đánh dấu đây là ảnh từ URL
      };

      setImages(prev => [...prev, newImage]);
      setImageUrlInput("");
      toast.success("Đã thêm ảnh từ URL - sẽ upload lên Cloudinary khi lưu");
    } catch (error) {
      console.error("Error adding image from URL:", error);
      toast.error("Không thể thêm ảnh từ URL này");
    } finally {
      setAddingUrl(false);
    }
  };

  // ✅ UPDATED: Submit form với upload ảnh từ cả file và URL
  const onSubmit = async (data: ProductFormData) => {
    if (images.length === 0) {
      toast.error("Vui lòng thêm ít nhất 1 ảnh sản phẩm");
      return;
    }

    try {
      setLoading(true);
      setUploading(true);
      setUploadProgress(0);

      let uploadedImages = [...images];

      // ✅ Bước 1: Upload ảnh từ FILES
      const fileImages = images.filter(img => img.source === 'file' && img.file && !img.image_public_id);
      
      if (fileImages.length > 0) {
        toast.info(`Đang upload ${fileImages.length} ảnh từ file...`);
        setUploadProgress(10);
        
        try {
          const filesToUpload = fileImages.map(img => img.file!);
          const uploadResults = await uploadService.uploadProductImages(filesToUpload);
          
          setUploadProgress(40);

          // Cập nhật uploadedImages với kết quả upload
          let fileUploadIndex = 0;
          uploadedImages = uploadedImages.map(img => {
            if (img.source === 'file' && img.file && !img.image_public_id) {
              const result = uploadResults[fileUploadIndex++];
              if (result?.image_url && result?.image_public_id) {
                if (img.previewUrl) {
                  URL.revokeObjectURL(img.previewUrl);
                }
                return {
                  ...img,
                  image_url: result.image_url,
                  image_public_id: result.image_public_id,
                  file: null,
                  previewUrl: undefined,
                };
              }
            }
            return img;
          });

          toast.success(`Upload thành công ${uploadResults.length} ảnh từ file!`);
        } catch (uploadError: any) {
          console.error("Upload file error:", uploadError);
          toast.error(uploadError.message || "Upload ảnh từ file thất bại");
          setLoading(false);
          setUploading(false);
          setUploadProgress(0);
          return;
        }
      }

      // ✅ Bước 2: Upload ảnh từ URLs
      const urlImages = uploadedImages.filter(img => img.source === 'url' && !img.image_public_id);
      
      if (urlImages.length > 0) {
        toast.info(`Đang upload ${urlImages.length} ảnh từ URL...`);
        setUploadProgress(50);
        
        try {
          const urlsToUpload = urlImages.map(img => img.image_url);
          
          // ✅ Gọi API upload từ URLs
          const uploadResults = await uploadService.uploadProductImagesFromUrls(urlsToUpload);
          
          setUploadProgress(90);

          // Cập nhật uploadedImages với kết quả upload
          let urlUploadIndex = 0;
          uploadedImages = uploadedImages.map(img => {
            if (img.source === 'url' && !img.image_public_id) {
              const result = uploadResults[urlUploadIndex++];
              if (result?.image_url && result?.image_public_id) {
                return {
                  ...img,
                  image_url: result.image_url, // URL từ Cloudinary
                  image_public_id: result.image_public_id,
                  previewUrl: undefined,
                };
              }
            }
            return img;
          });

          toast.success(`Upload thành công ${uploadResults.length} ảnh từ URL!`);
        } catch (uploadError: any) {
          console.error("Upload URL error:", uploadError);
          toast.error(uploadError.message || "Upload ảnh từ URL thất bại");
          setLoading(false);
          setUploading(false);
          setUploadProgress(0);
          return;
        }
      }

      setUploadProgress(100);
      setUploading(false);

      // ✅ Bước 3: Chuẩn bị payload
      // Tất cả ảnh giờ đã có image_url và image_public_id từ Cloudinary
      // ✅ Convert specifications array to object
      const specificationsObject = specifications.reduce((acc, spec) => {
        if (spec.key.trim() && spec.value.trim()) {
          acc[spec.key.trim()] = spec.value.trim();
        }
        return acc;
      }, {} as Record<string, string>);

      const productPayload = {
        ...data,
        brand_id: data.brand_id || null,
        specifications: Object.keys(specificationsObject).length > 0 ? specificationsObject : undefined,
        images: uploadedImages.map(img => ({
          image_url: img.image_url,
          image_public_id: img.image_public_id || "",
          is_primary: img.is_primary,
        })),
      };

      console.log("Product payload:", productPayload);

      // ✅ Bước 4: Tạo hoặc cập nhật sản phẩm
      if (mode === "create") {
        await productService.createProduct(productPayload as unknown as CreateProductDto);
        toast.success("Tạo sản phẩm thành công!");
        router.push("/admin/products");
      } else if (initialData?.product_id) {
        await productService.updateProduct(
          initialData.product_id, 
          productPayload as unknown as UpdateProductDto
        );
        toast.success("Cập nhật sản phẩm thành công!");
        
        // ✅ Bước 5: Xóa ảnh cũ đã bị remove khỏi Cloudinary
        if (removedImages.length > 0) {
          toast.info(`Đang dọn dẹp ${removedImages.length} ảnh cũ...`);
          try {
            const publicIdsToDelete = removedImages
              .map(img => img.image_public_id)
              .filter(Boolean) as string[];
            
            if (publicIdsToDelete.length > 0) {
              await uploadService.deleteImages(publicIdsToDelete);
              console.log(`✅ Đã xóa ${publicIdsToDelete.length} ảnh cũ từ Cloudinary`);
            }
          } catch (cleanupError) {
            console.warn('⚠️ Không thể xóa một số ảnh cũ:', cleanupError);
            // Không fail operation vì product đã update thành công
          }
        }
        
        router.push("/admin/products");
      }
    } catch (error: any) {
      console.error("Submit error:", error);
      toast.error(error.response?.data?.message || "Có lỗi xảy ra");
    } finally {
      setLoading(false);
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-7xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => router.back()}
            disabled={loading || uploading}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">
              {mode === "create" ? "Thêm sản phẩm mới" : "Chỉnh sửa sản phẩm"}
            </h1>
            <p className="text-muted-foreground">
              {mode === "create"
                ? "Điền thông tin để tạo sản phẩm mới"
                : `Chỉnh sửa thông tin sản phẩm #${initialData?.product_id}`}
            </p>
          </div>
        </div>

        <Button type="submit" disabled={loading || uploading} size="lg">
          {loading || uploading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          {uploading ? `Đang upload... ${uploadProgress}%` : loading ? "Đang lưu..." : "Lưu sản phẩm"}
        </Button>
      </div>

      {/* Upload Progress Bar */}
      {uploading && uploadProgress > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Đang upload ảnh...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle>Thông tin cơ bản</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Tên sản phẩm *</Label>
                <Input 
                  {...register("product_name")}
                  disabled={loading || uploading}
                />
                {errors.product_name && (
                  <p className="text-sm text-destructive">{errors.product_name.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Slug *</Label>
                  <Input 
                    {...register("slug")}
                    disabled={loading || uploading}
                    className="font-mono"
                  />
                  {errors.slug && (
                    <p className="text-sm text-destructive">{errors.slug.message}</p>
                  )}
                </div>
                <div>
                  <Label>SKU *</Label>
                  <Input 
                    {...register("sku")}
                    disabled={loading || uploading}
                  />
                  {errors.sku && (
                    <p className="text-sm text-destructive">{errors.sku.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Danh mục *</Label>
                  <Select
                    value={watch("category_id")?.toString()}
                    onValueChange={(v) => setValue("category_id", parseInt(v))}
                    disabled={loading || uploading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn danh mục" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat.category_id} value={cat.category_id.toString()}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.category_id && (
                    <p className="text-sm text-destructive">{errors.category_id.message}</p>
                  )}
                </div>

                <div>
                  <Label>Thương hiệu</Label>
                  <Select
                    value={watch("brand_id")?.toString() || "null"}
                    onValueChange={(v) => setValue("brand_id", v === "null" ? null : parseInt(v))}
                    disabled={loading || uploading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn thương hiệu" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="null">Không có</SelectItem>
                      {brands.map(brand => (
                        <SelectItem key={brand.brand_id} value={brand.brand_id.toString()}>
                          {brand.brand_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Mô tả ngắn</Label>
                <Textarea 
                  {...register("short_description")} 
                  rows={3}
                  disabled={loading || uploading}
                />
              </div>

              <div>
                <Label>Mô tả chi tiết</Label>
                <Textarea 
                  {...register("full_description")} 
                  rows={8}
                  disabled={loading || uploading}
                />
              </div>
            </CardContent>
          </Card>

          {/* Specifications */}
          <Card>
            <CardHeader>
              <CardTitle>Thông số kỹ thuật ({specifications.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Add new specification */}
              <div className="border-2 border-dashed rounded-lg p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="spec-key">Tên thông số</Label>
                    <Input
                      id="spec-key"
                      placeholder="Ví dụ: Màn hình, RAM, CPU..."
                      value={newSpecKey}
                      onChange={(e) => setNewSpecKey(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSpecification();
                        }
                      }}
                      disabled={loading || uploading}
                    />
                  </div>
                  <div>
                    <Label htmlFor="spec-value">Giá trị</Label>
                    <Input
                      id="spec-value"
                      placeholder="Ví dụ: 16 inch, 32GB, Intel i9..."
                      value={newSpecValue}
                      onChange={(e) => setNewSpecValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSpecification();
                        }
                      }}
                      disabled={loading || uploading}
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={handleAddSpecification}
                  disabled={loading || uploading || !newSpecKey.trim() || !newSpecValue.trim()}
                  variant="outline"
                  className="w-full"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Thêm thông số
                </Button>
              </div>

              {/* Specifications list */}
              {specifications.length > 0 && (
                <div className="space-y-2">
                  <Label>Danh sách thông số</Label>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {specifications.map((spec, index) => (
                      <div
                        key={index}
                        className="flex gap-2 items-center p-3 border rounded-lg hover:bg-muted/50 transition"
                      >
                        <div className="flex-1 grid grid-cols-2 gap-2">
                          <Input
                            value={spec.key}
                            onChange={(e) => handleUpdateSpecification(index, 'key', e.target.value)}
                            placeholder="Tên thông số"
                            disabled={loading || uploading}
                            className="font-medium"
                          />
                          <Input
                            value={spec.value}
                            onChange={(e) => handleUpdateSpecification(index, 'value', e.target.value)}
                            placeholder="Giá trị"
                            disabled={loading || uploading}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveSpecification(index)}
                          disabled={loading || uploading}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {specifications.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Chưa có thông số kỹ thuật nào</p>
                  <p className="text-sm mt-1">Thêm thông số để khách hàng hiểu rõ hơn về sản phẩm</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Images */}
          <Card>
            <CardHeader>
              <CardTitle>Hình ảnh sản phẩm ({images.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Upload from local */}
              <div className="border-2 border-dashed rounded-xl p-10 text-center hover:border-primary/50 transition">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                  id="product-images"
                  disabled={uploading || loading}
                />
                <label 
                  htmlFor="product-images" 
                  className={`cursor-pointer block ${(uploading || loading) ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="font-medium">Kéo thả hoặc nhấn để thêm ảnh từ máy tính</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Tối đa 5MB, hỗ trợ JPG, PNG, WebP, GIF
                  </p>
                </label>
              </div>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Hoặc</span>
                </div>
              </div>

              {/* Add from URL */}
              <div className="space-y-3">
                <Label htmlFor="image-url">Thêm ảnh từ URL</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="image-url"
                      type="url"
                      placeholder="https://example.com/image.jpg"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddImageFromUrl();
                        }
                      }}
                      disabled={uploading || loading || addingUrl}
                      className="pl-10"
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={handleAddImageFromUrl}
                    disabled={uploading || loading || addingUrl || !imageUrlInput.trim()}
                    variant="outline"
                  >
                    {addingUrl ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Đang kiểm tra...
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        Thêm
                      </>
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Ảnh từ URL sẽ được tải về và upload lên Cloudinary khi bạn lưu sản phẩm
                </p>
              </div>

              {/* Image Grid */}
              {images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4 mt-6">
                  {images.map((img, i) => (
                    <div
                      key={i}
                      className={`relative group aspect-square rounded-lg overflow-hidden border-2 ${
                        img.is_primary ? "border-primary" : "border-muted"
                      }`}
                    >
                      <img
                        src={img.previewUrl || img.image_url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                      
                      {/* Primary Badge */}
                      {img.is_primary && (
                        <div className="absolute top-1 left-1 bg-primary text-white text-xs px-2 py-1 rounded">
                          Chính
                        </div>
                      )}
                      
                      {/* Source Badge */}
                      {img.source === 'file' && !img.image_public_id && (
                        <div className="absolute top-1 right-1 bg-yellow-500 text-white text-xs px-2 py-1 rounded">
                          File
                        </div>
                      )}
                      {img.source === 'url' && !img.image_public_id && (
                        <div className="absolute top-1 right-1 bg-blue-500 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                          <Link2 className="w-3 h-3" />
                          URL
                        </div>
                      )}
                      {img.image_public_id && (
                        <div className="absolute top-1 right-1 bg-green-500 text-white text-xs px-2 py-1 rounded">
                          ✓
                        </div>
                      )}
                      
                      {/* Hover Actions */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setPrimary(i)}
                          className="bg-white text-black hover:bg-gray-200"
                          disabled={uploading || loading}
                        >
                          <Star className="w-4 h-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => removeImage(i)}
                          disabled={uploading || loading}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Giá & Kho</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Giá gốc</Label>
                <Input 
                  type="number" 
                  {...register("original_price", { valueAsNumber: true })}
                  disabled={loading || uploading}
                />
              </div>
              <div>
                <Label>Giá bán *</Label>
                <Input 
                  type="number" 
                  {...register("selling_price", { valueAsNumber: true })}
                  disabled={loading || uploading}
                />
                {errors.selling_price && (
                  <p className="text-sm text-destructive">{errors.selling_price.message}</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Trạng thái</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <Label>Đang bán</Label>
                <Switch
                  checked={watch("is_active")}
                  onCheckedChange={v => setValue("is_active", v)}
                  disabled={loading || uploading}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label>Nổi bật</Label>
                <Switch
                  checked={watch("is_featured")}
                  onCheckedChange={v => setValue("is_featured", v)}
                  disabled={loading || uploading}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
};