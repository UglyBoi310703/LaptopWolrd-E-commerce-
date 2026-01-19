"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import AccountLayout from "@/components/customer/AccountLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Camera, Edit, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { userService } from "@/services/userService";
import { useEffect } from "react";
import { UpdateProfileDto, UserProfileResponseDto } from "@/types/api";
import { uploadService } from "@/services/uploadService";
export default function AccountProfilePage() {
  const [mounted, setMounted] = useState(false);  
  const [loading, setLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState<UpdateProfileDto>({
    full_name: "",
    phone: "",
  });
  const [profile, setProfile] = useState<UserProfileResponseDto | null>(null);
  useEffect(() => {
    setMounted(true);
    const fetchProfile = async () => {
      setLoading(true);
      const profile = await userService.getProfile();
      setProfile(profile);
      setFormData({
        full_name: profile.full_name || "",
        phone: profile.phone || "",
      });
      setLoading(false);
    };
    fetchProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await userService.updateProfile(formData);
      toast.success("Cập nhật thông tin thành công!");
      setIsEditing(false);
      // Refresh profile data
      const updatedProfile = await userService.getProfile();
      setProfile(updatedProfile);
    } catch (error: any) {
      toast.error(error.message || "Không thể cập nhật thông tin");
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file
    const maxSizeMB = 2;
    const maxSize = maxSizeMB * 1024 * 1024;
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];

    if (file.size > maxSize) {
      toast.error(`File quá lớn! Dung lượng tối đa là ${maxSizeMB}MB`);
      return;
    }

    if (!allowedTypes.includes(file.type)) {
      toast.error("Chỉ chấp nhận file JPG hoặc PNG");
      return;
    }

    handleUploadAvatar(file);
    
    // Reset input để có thể chọn lại file cùng tên
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleUploadAvatar = async (file: File) => {
    try {
      setUploadingAvatar(true);
      
      // Upload file
      const uploadResult = await uploadService.uploadAvatar(file);
      
      // Update avatar URL
      await userService.updateAvatar(uploadResult.image_url);
      
      toast.success("Cập nhật ảnh đại diện thành công!");
      
      // Refresh profile data
      const updatedProfile = await userService.getProfile();
      setProfile(updatedProfile);
      setFormData({
        full_name: updatedProfile.full_name || "",
        phone: updatedProfile.phone || "",
      });
    } catch (error: any) {
      console.error("Upload avatar error:", error);
      toast.error(error.message || "Không thể cập nhật ảnh đại diện");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAvatarButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };
  const handleCancel = () => {
    setIsEditing(false);
    // Reset form data to original profile data
    if (profile) {
      setFormData({
        full_name: profile.full_name || "",
        phone: profile.phone || "",
      });
    }
  };

  if (!mounted) {
    return (
      <AccountLayout>
        <div className="p-4 md:p-8">
          <div className="h-8 mb-6" />
          <div className="space-y-8">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 bg-muted rounded-full animate-pulse" />
              <div className="space-y-2">
                <div className="h-10 w-32 bg-muted rounded animate-pulse" />
                <div className="h-4 w-48 bg-muted rounded animate-pulse" />
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="h-4 w-24 bg-muted rounded animate-pulse" />
                <div className="h-10 bg-muted rounded animate-pulse" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-16 bg-muted rounded animate-pulse" />
                <div className="h-10 bg-muted rounded animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      </AccountLayout>
    );
  }

  return (
    <AccountLayout>
      <div className="p-4 md:p-8" suppressHydrationWarning>
        <div className="flex items-center justify-between mb-6 lg:hidden" suppressHydrationWarning>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/account")}
              className="hover:bg-red-500 hover:text-white p-2 rounded-lg transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
            </button>
            <h2 className="text-xl font-semibold text-foreground">
              Hồ sơ cá nhân
            </h2>
          </div>
          {!isEditing && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="gap-2"
            >
              <Edit className="w-4 h-4" />
              Chỉnh sửa
            </Button>
          )}
        </div>

        <div className="hidden lg:flex items-center justify-between mb-6" suppressHydrationWarning>
          <h2 className="text-2xl font-semibold text-foreground">
            Hồ sơ cá nhân
          </h2>
          {!isEditing && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditing(true)}
              className="gap-2"
            >
              <Edit className="w-4 h-4" />
              Chỉnh sửa
            </Button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Avatar Upload */}
          <div className="flex items-center gap-6">
            <Avatar className="w-24 h-24">
              <AvatarImage src={profile?.avatar_url} />
              <AvatarFallback className="bg-accent text-accent-foreground text-2xl">
                {profile?.full_name?.[0]?.toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png"
                onChange={handleFileSelect}
                className="hidden"
                disabled={!isEditing || uploadingAvatar}
              />
              <Button 
                type="button" 
                variant="outline" 
                className="gap-2"
                disabled={!isEditing || uploadingAvatar}
                onClick={handleAvatarButtonClick}
              >
                <Camera className="w-4 h-4" />
                {uploadingAvatar ? "Đang tải lên..." : "Tải ảnh lên"}
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                Dung lượng file tối đa 2MB. Định dạng: JPG, PNG
              </p>
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="full_name">Tên người dùng</Label>
              <Input
                id="full_name"
                value={formData.full_name || ""}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                disabled={!isEditing}
                className={!isEditing ? "bg-muted cursor-not-allowed" : ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={profile?.email || ""}
                disabled
                className="bg-muted cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
          
            <div className="space-y-2">
              <Label htmlFor="phone">Số điện thoại</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone || ""}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                disabled={!isEditing}
                className={!isEditing ? "bg-muted cursor-not-allowed" : ""}
              />
            </div>
          </div>
          {isEditing && (
            <div className="flex justify-end gap-4 pt-4">
              <Button type="button" variant="outline" onClick={handleCancel}>
                Hủy
              </Button>
              <Button type="submit" className="bg-accent hover:bg-accent/90">
                Lưu thay đổi
              </Button>
            </div>
          )}
        </form>
      </div>
    </AccountLayout>
  );
}
