"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowLeft,
  Save,
  Loader2,
  Upload,
  X,
  Link as LinkIcon,
  CreditCard,
  Settings,
} from "lucide-react";
import { paymentMethodService } from "@/services/paymentMethodService";
import { uploadService } from "@/services/uploadService";
import { PaymentMethodResponseDto } from "@/types/api";
import { toast } from "sonner";

const PaymentMethodEdit = () => {
  const authorized = useRequireRole("ADMIN");
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string | undefined;
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [iconUrl, setIconUrl] = useState<string | undefined>(undefined);
  const [iconPublicId, setIconPublicId] = useState<string | undefined>(
    undefined
  );
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState<string | undefined>(undefined);
  const [uploadMethod, setUploadMethod] = useState<"file" | "url">("file");
  const [iconUrlInput, setIconUrlInput] = useState("");

  // Config state
  const [config, setConfig] = useState<Record<string, any>>({});

  useEffect(() => {
    const loadPaymentMethod = async () => {
      if (!id) {
        toast.error("Không tìm thấy ID phương thức thanh toán");
        router.replace("/admin/payment-methods");
        return;
      }

      try {
        setLoading(true);
        const paymentMethodId = parseInt(id, 10);
        if (isNaN(paymentMethodId)) {
          toast.error("ID phương thức thanh toán không hợp lệ");
          router.replace("/admin/payment-methods");
          return;
        }

        const data = await paymentMethodService.getPaymentMethodById(
          paymentMethodId
        );
        setPaymentMethod(data);

        // Set form values
        setName(data.name || "");
        setCode(data.code || "");
        setDescription(data.description || "");
        setIsActive(data.is_active ?? true);
        setDisplayOrder(data.display_order || 0);
        setIconUrl(data.icon_url);
        setIconPublicId(data.icon_public_id);
        setConfig(data.config || {});
      } catch (error: any) {
        console.error("Error loading payment method:", error);
        toast.error(
          "Không thể tải thông tin phương thức thanh toán: " +
            (error.message || "Lỗi không xác định")
        );
        router.replace("/admin/payment-methods");
      } finally {
        setLoading(false);
      }
    };

    loadPaymentMethod();
  }, [id, router]);

  if (!authorized) {
    return null;
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  if (!paymentMethod) {
    return null;
  }

  const getImageDisplayUrl = (url?: string): string => {
    if (!url) return "/placeholder.svg";
    if (url.startsWith("blob:")) return url;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") ||
      "http://localhost:5000";
    const cleanPath = url.startsWith("/") ? url : `/${url}`;
    return `${baseUrl}/${cleanPath}`;
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Kích thước ảnh không được vượt quá 5MB");
        return;
      }

      if (!file.type.startsWith("image/")) {
        toast.error("Vui lòng chọn file ảnh hợp lệ");
        return;
      }

      setIconFile(file);

      const reader = new FileReader();
      reader.onloadend = () => {
        setIconPreview(reader.result as string);
        setIconUrl(undefined);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setIconFile(null);
    setIconPreview(undefined);
    setIconUrl(undefined);
    setIconPublicId(undefined);
    setIconUrlInput("");

    const fileInput = document.getElementById("icon") as HTMLInputElement;
    if (fileInput) {
      fileInput.value = "";
    }
  };

  const handleUrlInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIconUrlInput(e.target.value);
    setIconFile(null);
    setIconPreview(undefined);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Vui lòng nhập tên phương thức thanh toán");
      return;
    }

    if (!code.trim()) {
      toast.error("Vui lòng nhập mã phương thức thanh toán");
      return;
    }

    try {
      setSaving(true);

      let finalIconUrl = iconUrl;
      let finalPublicId = iconPublicId;

      if (iconFile) {
        toast.info("Đang upload ảnh từ file...");
        setUploadingImage(true);
        try {
          const uploadResult = await uploadService.replaceImage(
            iconFile,
            paymentMethod.icon_public_id,
            "payment-method"
          );
          finalIconUrl = uploadResult.image_url;
          finalPublicId = uploadResult.image_public_id;
          setIconUrl(finalIconUrl);
          setIconPublicId(finalPublicId);
          toast.success("Upload ảnh thành công!");
        } catch (uploadError: any) {
          console.error("Image upload error:", uploadError);
          toast.error(
            "Lỗi khi upload ảnh: " +
              (uploadError.message || "Lỗi không xác định")
          );
          setSaving(false);
          setUploadingImage(false);
          return;
        } finally {
          setUploadingImage(false);
        }
      } else if (uploadMethod === "url" && iconUrlInput.trim()) {
        toast.info("Đang upload ảnh từ URL...");
        setUploadingImage(true);
        try {
          const uploadResult = await uploadService.replaceImage(
            iconUrlInput.trim(),
            paymentMethod.icon_public_id,
            "payment-method"
          );
          finalIconUrl = uploadResult.image_url;
          finalPublicId = uploadResult.image_public_id;
          setIconUrl(finalIconUrl);
          setIconPublicId(finalPublicId);
          toast.success("Upload ảnh thành công!");
        } catch (uploadError: any) {
          console.error("Image upload from URL error:", uploadError);
          toast.error(
            "Lỗi khi upload ảnh từ URL: " +
              (uploadError.message || "Lỗi không xác định")
          );
          setSaving(false);
          setUploadingImage(false);
          return;
        } finally {
          setUploadingImage(false);
        }
      }

      const updateData = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim() || undefined,
        icon_url: finalIconUrl,
        icon_public_id: finalPublicId,
        is_active: isActive,
        display_order: displayOrder,
        config: Object.keys(config).length > 0 ? config : undefined,
      };

      await paymentMethodService.updatePaymentMethod(
        paymentMethod.payment_method_id,
        updateData
      );
      toast.success("Cập nhật phương thức thanh toán thành công!");
      router.push("/admin/payment-methods");
    } catch (error: any) {
      console.error("Submit error:", error);
      const errorMessage =
        error?.response?.data?.message || error.message || "Có lỗi xảy ra";
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => router.push("/admin/payment-methods")}
              className="h-10 w-10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Chỉnh sửa phương thức thanh toán
              </h1>
              <p className="text-muted-foreground mt-1">
                Cập nhật thông tin phương thức thanh toán
              </p>
            </div>
          </div>
          <Button
            type="submit"
            disabled={saving || uploadingImage}
            size="lg"
            className="gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                Lưu thay đổi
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
                  <CreditCard className="w-5 h-5" />
                  Thông tin cơ bản
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">
                    Tên phương thức thanh toán{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ví dụ: Thanh toán khi nhận hàng, MoMo, VNPay..."
                    className="h-11"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="code">
                    Mã phương thức <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="COD, MOMO, VNPAY..."
                    className="h-11 font-mono text-sm"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Mã duy nhất để nhận diện phương thức thanh toán (viết hoa)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Mô tả</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Mô tả chi tiết về phương thức thanh toán..."
                    className="min-h-[120px] resize-none"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Icon Upload */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Icon
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Upload Method Tabs */}
                <Tabs
                  value={uploadMethod}
                  onValueChange={(value: any) => setUploadMethod(value)}
                >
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
                      <Label htmlFor="icon">Chọn icon từ máy tính</Label>
                      <Input
                        id="icon"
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
                      <Label htmlFor="iconUrl">URL icon</Label>
                      <Input
                        id="iconUrl"
                        type="url"
                        value={iconUrlInput}
                        onChange={handleUrlInputChange}
                        placeholder="https://example.com/icon.png"
                        className="h-11"
                      />
                      <p className="text-xs text-muted-foreground">
                        Nhập URL trực tiếp đến file icon
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>

                {/* Icon Preview */}
                {(iconPreview || iconUrl || iconUrlInput) && (
                  <div className="flex items-center gap-4 p-4 border rounded-lg bg-muted/30">
                    <div className="w-32 h-32 rounded-lg border bg-white flex items-center justify-center overflow-hidden">
                      <img
                        src={
                          iconPreview ||
                          (uploadMethod === "url" && iconUrlInput) ||
                          getImageDisplayUrl(iconUrl) ||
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
                        {iconFile?.name || iconUrlInput || "Icon"}
                      </p>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={handleRemoveImage}
                        className="mt-2"
                      >
                        <X className="w-4 h-4 mr-1" /> Xóa
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Settings */}
          <div className="space-y-6">
            {/* Status & Order */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Cài đặt
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="displayOrder">Thứ tự hiển thị</Label>
                  <Input
                    id="displayOrder"
                    type="number"
                    value={displayOrder}
                    onChange={(e) =>
                      setDisplayOrder(parseInt(e.target.value) || 0)
                    }
                    className="h-11"
                    min="0"
                  />
                  <p className="text-xs text-muted-foreground">
                    Số càng nhỏ, hiển thị càng trước
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isActive"
                    checked={isActive}
                    onCheckedChange={(checked) =>
                      setIsActive(checked === true)
                    }
                  />
                  <Label
                    htmlFor="isActive"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Kích hoạt phương thức thanh toán
                  </Label>
                </div>
              </CardContent>
            </Card>

            {/* Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Thông tin</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                    <CreditCard className="w-5 h-5 text-accent" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">ID</p>
                    <p className="text-xl font-bold">
                      {paymentMethod.payment_method_id}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Settings className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Ngày tạo</p>
                    <p className="text-sm font-medium">
                      {new Date(paymentMethod.created_at).toLocaleDateString(
                        "vi-VN"
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </AdminLayout>
  );
};

export default PaymentMethodEdit;

