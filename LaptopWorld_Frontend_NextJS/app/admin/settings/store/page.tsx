"use client";
import { useEffect, useRef, useState } from "react";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { SettingsLayout } from "../SettingsLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Store, Save, Upload, ChevronLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { settingsService } from "@/services/settingsService";
import { toast } from "sonner";
import { uploadService } from "@/services/uploadService";
import { StoreInfo } from "@/services/settingsService";

export default function StoreSettingsPage() {
    const authorized = useRequireRole("ADMIN");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [storeData, setStoreData] = useState<{
        name: string;
        description: string;
        address: string;
        email: string;
        phone: string;
        social_links: Record<string, string>;
        logo_desktop_tablet_url: string;
        logo_desktop_tablet_public_id?: string;
        logo_mobile_url: string;
        logo_mobile_public_id?: string;
        logo_footer_url: string;
        logo_footer_public_id?: string;
        favicon_url: string;
        favicon_public_id?: string;
    }>({
        name: "",
        description: "",
        address: "",
        email: "",
        phone: "",
        social_links: { facebook: "", instagram: "", twitter: "", youtube: "" },
        logo_desktop_tablet_url: "",
        logo_mobile_url: "",
        favicon_url: "",
        logo_footer_url: "",
    });

    const [logoDesktopPreview, setLogoDesktopPreview] = useState<string>("");
    const [logoMobilePreview, setLogoMobilePreview] = useState<string>("");
    const [faviconPreview, setFaviconPreview] = useState<string>("");
    const [logoFooterPreview, setLogoFooterPreview] = useState<string>("");
    const desktopInputRef = useRef<HTMLInputElement | null>(null);
    const mobileInputRef = useRef<HTMLInputElement | null>(null);
    const faviconInputRef = useRef<HTMLInputElement | null>(null);
    const footerInputRef = useRef<HTMLInputElement | null>(null);
    const [isUploading, setIsUploading] = useState<{
        desktop: boolean;
        mobile: boolean;
        favicon: boolean;
        footer: boolean;
    }>({ desktop: false, mobile: false, favicon: false, footer: false });
    useEffect(() => {
        const fetchData = async () => {
            try {
                setIsLoading(true);
                setError(null);
                const data = await settingsService.getStoreInfo();
                console.log(data);
                setStoreData({
                    name: data.name || "",
                    description: data.description || "",
                    address: data.address || "",
                    email: data.email || "",
                    phone: data.phone || "",
                    social_links: {
                        facebook: data.social_links?.facebook || "",
                        instagram: data.social_links?.instagram || "",
                        twitter: data.social_links?.twitter || "",
                        youtube: data.social_links?.youtube || "",
                    },
                    logo_desktop_tablet_public_id: (data as any)?.logo_desktop_tablet_public_id || "",
                    logo_mobile_public_id: (data as any)?.logo_mobile_public_id || "",
                    favicon_public_id: (data as any)?.favicon_public_id || "",
                    logo_desktop_tablet_url: (data as any)?.logo_desktop_tablet_url || "",
                    logo_mobile_url: (data as any)?.logo_mobile_url || "",
                    favicon_url: (data as any)?.favicon_url || "",
                    logo_footer_url: (data as any)?.logo_footer_url || "",
                    logo_footer_public_id: (data as any)?.logo_footer_public_id || "",
                });
                setLogoDesktopPreview((data as any)?.logo_desktop_tablet_url || "");
                setLogoMobilePreview((data as any)?.logo_mobile_url || "");
                setFaviconPreview((data as any)?.favicon_url || "");
            } catch (err: any) {
                const msg = err.message || "Không thể tải thông tin cửa hàng";
                setError(msg);
                toast.error(msg);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);
   
    if (!authorized) return null;
  
    const handleSave = async () => {
        setIsSaving(true);
        try {
            await settingsService.updateStoreInfo({
                name: storeData.name,
                description: storeData.description || null,
                address: storeData.address || null,
                email: storeData.email || null,
                phone: storeData.phone || null,
                social_links: storeData.social_links,
    
                // Đảm bảo gửi cả public_id để backend có thể xóa ảnh cũ trên Cloudinary
                logo_desktop_tablet_url: storeData.logo_desktop_tablet_url || null,
                logo_desktop_tablet_public_id: storeData.logo_desktop_tablet_public_id || null,
    
                logo_mobile_url: storeData.logo_mobile_url || null,
                logo_mobile_public_id: storeData.logo_mobile_public_id || null,
                
                logo_footer_url: storeData.logo_footer_url || null,
                logo_footer_public_id: storeData.logo_footer_public_id || null,

                favicon_url: storeData.favicon_url || null,
                favicon_public_id: storeData.favicon_public_id || null,
            });
    
            toast.success("Đã lưu thay đổi cửa hàng");
        } catch (err: any) {
            const msg = err.message || "Lưu thông tin cửa hàng thất bại";
            toast.error(msg);
        } finally {
            setIsSaving(false);
        }
    };

   const handleUpload = async (
    file: File | undefined,
    type: "desktop" | "mobile" | "favicon" | "footer"
) => {
    if (!file) return;

    // Validation
    if (file.size > 2 * 1024 * 1024) {
        toast.error("File quá lớn! Vui lòng chọn file dưới 2MB");
        return;
    }
    if (!file.type.startsWith("image/")) {
        toast.error("Vui lòng chọn file hình ảnh");
        return;
    }

    setIsUploading((prev) => ({ ...prev, [type]: true }));
    try {
        let res;
        if (type === "desktop") {
            res = await uploadService.uploadDesktopTabletLogo(file);
            setStoreData(prev => ({
                ...prev,
                logo_desktop_tablet_url: res.image_url,
                logo_desktop_tablet_public_id: res.image_public_id
            }));
            setLogoDesktopPreview(res.image_url);
        } else if (type === "mobile") {
            res = await uploadService.uploadMobileLogo(file);
            setStoreData(prev => ({
                ...prev,
                logo_mobile_url: res.image_url,
                logo_mobile_public_id: res.image_public_id
            }));
            setLogoMobilePreview(res.image_url);
        } else if (type === "footer") {
            res = await uploadService.uploadFooterLogo(file);
            setStoreData(prev => ({
                ...prev,
                logo_footer_url: res.image_url,
                logo_footer_public_id: res.image_public_id
            }));
            setLogoFooterPreview(res.image_url);
        } else if (type === "favicon") {
            res = await uploadService.uploadFavicon(file);
            setStoreData(prev => ({
                ...prev,
                favicon_url: res.image_url,
                favicon_public_id: res.image_public_id
            }));
            setFaviconPreview(res.image_url);
        }

        toast.success("Upload thành công!");
    } catch (err: any) {
        toast.error(err.message || "Upload thất bại");
    } finally {
        setIsUploading((prev) => ({ ...prev, [type]: false }));
    }
};

    return (
        <AdminLayout>
            <div className="container mx-auto py-6 px-4">
                {/* Mobile back button */}
                <div className="lg:hidden mb-4">
                    <Link href="/admin/settings">
                        <Button variant="ghost" size="sm">
                            <ChevronLeft className="w-4 h-4 mr-2" />
                            Quay lại
                        </Button>
                    </Link>
                </div>

                <SettingsLayout>
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Store className="w-5 h-5" />
                                Thông tin cửa hàng
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {isLoading && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Đang tải dữ liệu...
                                </div>
                            )}
                            {error && (
                                <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">
                                    {error}
                                </div>
                            )}
                            {/* Basic Information */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold">Thông tin cơ bản</h3>
                                
                                {/* Store Name */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">
                                        Tên cửa hàng <span className="text-red-500">*</span>
                                    </label>
                                    <Input
                                        value={storeData.name}
                                        onChange={(e) =>
                                            setStoreData({ ...storeData, name: e.target.value })
                                        }
                                        placeholder="VD: ElectroShop"
                                        className="text-base"
                                    />
                                    <p className="text-xs text-gray-500">
                                        Tên này sẽ hiển thị trên website và trong email gửi khách hàng
                                    </p>
                                </div>

                                {/* Store Description */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">
                                        Mô tả cửa hàng
                                    </label>
                                    <Textarea
                                        value={storeData.description}
                                        onChange={(e) =>
                                            setStoreData({
                                                ...storeData,
                                                description: e.target.value,
                                            })
                                        }
                                        rows={4}
                                        placeholder="Nhập mô tả ngắn về cửa hàng của bạn..."
                                        className="resize-none"
                                    />
                                    <p className="text-xs text-gray-500">
                                        Mô tả này có thể được sử dụng cho SEO và giới thiệu
                                    </p>
                                </div>
                            </div>

                            <Separator />

                            {/* Contact Information */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold">Thông tin liên hệ</h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Email */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">
                                            Email liên hệ <span className="text-red-500">*</span>
                                        </label>
                                        <Input
                                            type="email"
                                            value={storeData.email}
                                            onChange={(e) =>
                                                setStoreData({
                                                    ...storeData,
                                                    email: e.target.value,
                                                })
                                            }
                                            placeholder="contact@electroshop.vn"
                                        />
                                    </div>

                                    {/* Phone */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">
                                            Số điện thoại <span className="text-red-500">*</span>
                                        </label>
                                        <Input
                                            type="tel"
                                            value={storeData.phone}
                                            onChange={(e) =>
                                                setStoreData({
                                                    ...storeData,
                                                    phone: e.target.value,
                                                })
                                            }
                                            placeholder="0123 456 789"
                                        />
                                    </div>
                                </div>

                                {/* Address */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">
                                        Địa chỉ cửa hàng <span className="text-red-500">*</span>
                                    </label>
                                    <Input
                                        value={storeData.address}
                                        onChange={(e) =>
                                            setStoreData({ ...storeData, address: e.target.value })
                                        }
                                        placeholder="123 Đường ABC, Phường XYZ, Quận DEF, TP. HCM"
                                    />
                                    <p className="text-xs text-gray-500">
                                        Địa chỉ đầy đủ để khách hàng có thể tìm đến cửa hàng
                                    </p>
                                </div>
                            </div>

                            <Separator />

                            {/* Logo Uploads */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold">Logo & Favicon</h3>
                                <p className="text-sm text-gray-600">
                                    Upload riêng cho desktop/tablet, mobile và favicon.
                                </p>

                                <div className="grid gap-4 md:grid-cols-3">
                                    {/* Desktop/Tablet */}
                                    <div className="flex flex-col justify-between items-center border rounded-lg p-3 space-y-2">
                                        <p className="text-sm font-medium">Logo Desktop/Tablet</p>
                                        <div className="w-28 h-28 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center overflow-hidden bg-gray-50 mx-auto">
                                            {logoDesktopPreview ? (
                                                <img
                                                    src={logoDesktopPreview}
                                                    alt="Desktop logo"
                                                    className="w-full h-full object-contain p-2"
                                                />
                                            ) : (
                                                <Store className="w-8 h-8 text-gray-400" />
                                            )}
                                        </div>
                                        <input
                                            ref={desktopInputRef}
                                            type="file"
                                            id="logo-desktop-upload"
                                            className="hidden"
                                            accept="image/png,image/jpeg,image/jpg,image/webp"
                                            onChange={(e) => handleUpload(e.target.files?.[0], "desktop")}
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="w-full"
                                            disabled={isUploading.desktop}
                                            onClick={() => desktopInputRef.current?.click()}
                                        >
                                            {isUploading.desktop && (
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            )}
                                            <Upload className="w-4 h-4 mr-2" />
                                            Upload
                                        </Button>
                                        {storeData.logo_desktop_tablet_url && (
                                            <p className="text-xs text-green-600 break-all">
                                                {storeData.logo_desktop_tablet_url}
                                            </p>
                                        )}
                                    </div>

                                    {/* Mobile */}
                                    <div className="flex flex-col justify-between items-center border rounded-lg p-3 space-y-2">
                                        <p className="text-sm font-medium">Logo Mobile</p>
                                        <div className="w-28 h-28 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center overflow-hidden bg-gray-50 mx-auto">
                                            {logoMobilePreview ? (
                                                <img
                                                    src={logoMobilePreview}
                                                    alt="Mobile logo"
                                                    className="w-full h-full object-contain p-2"
                                                />
                                            ) : (
                                                <Store className="w-8 h-8 text-gray-400" />
                                            )}
                                        </div>
                                        <input
                                            ref={mobileInputRef}
                                            type="file"
                                            id="logo-mobile-upload"
                                            className="hidden"
                                            accept="image/png,image/jpeg,image/jpg,image/webp"
                                            onChange={(e) => handleUpload(e.target.files?.[0], "mobile")}
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="w-full"
                                            disabled={isUploading.mobile}
                                            onClick={() => mobileInputRef.current?.click()}
                                        >
                                            {isUploading.mobile && (
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            )}
                                            <Upload className="w-4 h-4 mr-2" />
                                            Upload
                                        </Button>
                                        {storeData.logo_mobile_url && (
                                            <p className="text-xs text-green-600 break-all">
                                                {storeData.logo_mobile_url}
                                            </p>
                                        )}
                                    </div>
                                    {/* Footer */}
                                    <div className="flex flex-col justify-between items-center border rounded-lg p-3 space-y-2">
                                        <p className="text-sm font-medium">Logo Footer</p>
                                        <div className="w-28 h-28 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center overflow-hidden bg-gray-50 mx-auto">
                                            {logoFooterPreview ? (
                                                <img
                                                    src={logoFooterPreview}
                                                    alt="Footer logo"
                                                    className="w-full h-full object-contain p-2"
                                                />
                                            ) : (
                                                <Store className="w-8 h-8 text-gray-400" />
                                            )}
                                        </div>
                                        <input
                                            ref={footerInputRef}
                                            type="file"
                                            id="logo-footer-upload"
                                            className="hidden"
                                            accept="image/png,image/jpeg,image/jpg,image/webp"
                                            onChange={(e) => handleUpload(e.target.files?.[0], "footer")}
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="w-full"
                                            disabled={isUploading.footer}
                                            onClick={() => footerInputRef.current?.click()}
                                        >
                                            {isUploading.footer && (
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            )}
                                            <Upload className="w-4 h-4 mr-2" />
                                            Upload
                                        </Button>
                                        {storeData.logo_footer_url && (
                                            <p className="text-xs text-green-600 break-all">
                                                {storeData.logo_footer_url}
                                            </p>
                                        )}
                                    </div>
                                    {/* Favicon */}
                                    <div className="flex flex-col justify-between items-center border rounded-lg p-3 space-y-2" >
                                        <p className="text-sm font-medium">Favicon</p>
                                        <div className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center overflow-hidden bg-gray-50 mx-auto">
                                            {faviconPreview ? (
                                                <img
                                                    src={faviconPreview}
                                                    alt="Favicon"
                                                    className="w-full h-full object-contain p-2"
                                                />
                                            ) : (
                                                <Store className="w-6 h-6 text-gray-400" />
                                            )}
                                        </div>
                                        <input
                                            ref={faviconInputRef}
                                            type="file"
                                            id="favicon-upload"
                                            className="hidden"
                                            accept="image/png,image/jpeg,image/jpg,image/webp,.ico"
                                            onChange={(e) => handleUpload(e.target.files?.[0], "favicon")}
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="w-full"
                                            disabled={isUploading.favicon}
                                            onClick={() => faviconInputRef.current?.click()}
                                        >
                                            {isUploading.favicon && (
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            )}
                                            <Upload className="w-4 h-4 mr-2" />
                                            Upload
                                        </Button>
                                        {storeData.favicon_url && (
                                            <p className="text-xs text-green-600 break-all">
                                                {storeData.favicon_url}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <Separator className="my-6" />

                            {/* Social Media */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold">Mạng xã hội</h3>
                                <p className="text-sm text-gray-600">
                                    Thêm các liên kết mạng xã hội để khách hàng có thể theo dõi
                                </p>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Facebook */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium flex items-center gap-2">
                                            <svg className="w-4 h-4" fill="#1877F2" viewBox="0 0 24 24">
                                                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                                            </svg>
                                            Facebook
                                        </label>
                                        <Input
                                            value={storeData.social_links.facebook}  
                                            onChange={(e) =>
                                                setStoreData({
                                                    ...storeData,
                                                    social_links: {
                                                        ...storeData.social_links,
                                                        facebook: e.target.value,
                                                    },
                                                })
                                            }
                                            placeholder="https://facebook.com/yourpage"
                                        />
                                    </div>

                                    {/* Instagram */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium flex items-center gap-2">
                                            <svg className="w-4 h-4" fill="url(#instagram-gradient)" viewBox="0 0 24 24">
                                                <defs>
                                                    <linearGradient id="instagram-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
                                                        <stop offset="0%" stopColor="#F58529"/>
                                                        <stop offset="50%" stopColor="#DD2A7B"/>
                                                        <stop offset="100%" stopColor="#8134AF"/>
                                                    </linearGradient>
                                                </defs>
                                                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                                            </svg>
                                            Instagram
                                        </label>
                                        <Input
                                            value={storeData.social_links.instagram}
                                            onChange={(e) =>
                                                setStoreData({
                                                    ...storeData,
                                                    social_links: {
                                                        ...storeData.social_links,
                                                        instagram: e.target.value,
                                                    },
                                                })
                                            }
                                            placeholder="https://instagram.com/yourpage"
                                        />
                                    </div>

                                    {/* Twitter */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium flex items-center gap-2">
                                            <svg className="w-4 h-4" fill="#1DA1F2" viewBox="0 0 24 24">
                                                <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                                            </svg>
                                            Twitter
                                        </label>
                                        <Input
                                            value={storeData.social_links.twitter}
                                            onChange={(e) =>
                                                setStoreData({
                                                    ...storeData,
                                                    social_links: {
                                                        ...storeData.social_links,
                                                        twitter: e.target.value,
                                                    },
                                                })
                                            }
                                            placeholder="https://twitter.com/yourpage"
                                        />
                                    </div>

                                    {/* YouTube */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium flex items-center gap-2">
                                            <svg className="w-4 h-4" fill="#FF0000" viewBox="0 0 24 24">
                                                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                                            </svg>
                                            YouTube
                                        </label>
                                        <Input
                                            value={storeData.social_links.youtube}
                                            onChange={(e) =>
                                                setStoreData({
                                                    ...storeData,
                                                    social_links: {
                                                        ...storeData.social_links,
                                                        youtube: e.target.value,
                                                    },
                                                })
                                            }
                                            placeholder="https://youtube.com/@yourchannel"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Separator className="my-6" />

                            {/* Save Button */}
                            <Button 
                                onClick={handleSave} 
                                className="w-full" 
                                disabled={isSaving || isLoading}
                                size="lg"
                            >
                                {isSaving ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Đang lưu...
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-4 h-4 mr-2" />
                                        Lưu tất cả thay đổi
                                    </>
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                </SettingsLayout>
            </div>
        </AdminLayout>
    );
}