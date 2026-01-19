"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AccountLayout from "@/components/customer/AccountLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MapPin, Plus, Trash2, Edit, Check, ChevronLeft, Loader2, ArrowLeft } from "lucide-react";
import { Address } from "@/types/address";
import { AddressResponseDto, CreateAddressDto, UpdateAddressDto } from "@/types/api";
import { toast } from "sonner";
import { userService } from "@/services/userService";
import {
  vietnamAddressService,
  Province,
  District,
  Ward,
} from "@/services/vietnamAddressService";

// Helper functions to convert between Address and AddressResponseDto
const convertToAddress = (dto: AddressResponseDto): Address => {
  return {
    id: dto.address_id.toString(),
    userId: "", // Not needed for display
    fullName: dto.recipient_name,
    phone: dto.phone,
    city: dto.province,
    district: dto.district,
    ward: dto.ward,
    address: dto.detail_address,
    isDefault: dto.is_default,
    createdAt: dto.created_at,
  };
};

const convertToCreateDto = (address: Partial<Address>): CreateAddressDto => {
  return {
    recipient_name: address.fullName || "",
    phone: address.phone || "",
    province: address.city || "",
    district: address.district || "",
    ward: address.ward || "",
    detail_address: address.address || "",
    is_default: address.isDefault || false,
  };
};

const convertToUpdateDto = (address: Partial<Address>): UpdateAddressDto => {
  return {
    recipient_name: address.fullName,
    phone: address.phone,
    province: address.city,
    district: address.district,
    ward: address.ward,
    detail_address: address.address,
    is_default: address.isDefault,
  };
};

export default function AccountAddressesPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Vietnam address data
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [selectedProvinceCode, setSelectedProvinceCode] = useState<string>("");
  const [selectedDistrictCode, setSelectedDistrictCode] = useState<string>("");
  const [selectedWardCode, setSelectedWardCode] = useState<string>("");
  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingWards, setLoadingWards] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [addressToDelete, setAddressToDelete] = useState<string | null>(null);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch addresses from API
  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        setLoading(true);
        const data = await userService.getAddresses();
        console.log("Fetched addresses:", data);
        setAddresses(data.items.map((address) => convertToAddress(address)));
      } catch (error: any) {
        console.error("Error fetching addresses:", error);
        toast.error(error.message || "Không thể tải danh sách địa chỉ");
      } finally {
        setLoading(false);
      }
    };

    fetchAddresses();
  }, []);

  // Fetch provinces on mount
  useEffect(() => {
    const fetchProvinces = async () => {
      try {
        setLoadingProvinces(true);
        const data = await vietnamAddressService.getProvinces();
        console.log("Fetched provinces:", data);
        if (data && data.length > 0) {
          setProvinces(data);
        } else {
          console.warn("No provinces data received");
          toast.error("Không thể tải danh sách tỉnh/thành phố. Vui lòng thử lại sau.");
        }
      } catch (error: any) {
        console.error("Error fetching provinces:", error);
        toast.error(error.message || "Không thể tải danh sách tỉnh/thành phố");
      } finally {
        setLoadingProvinces(false);
      }
    };

    fetchProvinces();
  }, []);

  // Fetch districts when province changes
  useEffect(() => {
    if (!selectedProvinceCode) {
      setDistricts([]);
      setWards([]);
      setSelectedDistrictCode("");
      setSelectedWardCode("");
      return;
    }

    const fetchDistricts = async () => {
      try {
        setLoadingDistricts(true);
        // Reset districts và wards trước khi fetch
        setDistricts([]);
        setWards([]);
        setSelectedDistrictCode("");
        setSelectedWardCode("");
        
        console.log("Fetching districts for province:", selectedProvinceCode);
        const data = await vietnamAddressService.getDistrictsByProvince(selectedProvinceCode);
        console.log("Fetched districts:", data);
        
        if (data && data.length > 0) {
          setDistricts(data);
          console.log(`Successfully set ${data.length} districts to state`);
        } else {
          console.warn("No districts returned from API");
          setDistricts([]);
          toast.warning("Không tìm thấy quận/huyện cho tỉnh/thành phố này");
        }
      } catch (error: any) {
        console.error("Error fetching districts:", error);
        toast.error(error.message || "Không thể tải danh sách quận/huyện");
        setDistricts([]);
      } finally {
        setLoadingDistricts(false);
      }
    };

    fetchDistricts();
  }, [selectedProvinceCode]);

  // Fetch wards when district changes
  useEffect(() => {
    if (!selectedDistrictCode) {
      setWards([]);
      setSelectedWardCode("");
      return;
    }

    const fetchWards = async () => {
      try {
        setLoadingWards(true);
        // Reset wards trước khi fetch
        setWards([]);
        setSelectedWardCode("");
        
        console.log("Fetching wards for district:", selectedDistrictCode);
        const data = await vietnamAddressService.getWardsByDistrict(selectedDistrictCode);
        console.log("Fetched wards:", data);
        
        if (data && data.length > 0) {
          setWards(data);
          console.log(`Successfully set ${data.length} wards to state`);
        } else {
          console.warn("No wards returned from API");
          setWards([]);
          toast.warning("Không tìm thấy phường/xã cho quận/huyện này");
        }
      } catch (error: any) {
        console.error("Error fetching wards:", error);
        toast.error(error.message || "Không thể tải danh sách phường/xã");
        setWards([]);
      } finally {
        setLoadingWards(false);
      }
    };

    fetchWards();
  }, [selectedDistrictCode]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // Validate địa chỉ đã chọn đầy đủ
    if (!selectedProvinceCode || !selectedDistrictCode || !selectedWardCode) {
      toast.error("Vui lòng chọn đầy đủ Tỉnh/Thành phố, Quận/Huyện và Phường/Xã");
      return;
    }

    const formData = new FormData(e.currentTarget);
    
    // Tìm tên của province, district, ward từ code
    const selectedProvince = provinces.find(p => p.code === selectedProvinceCode);
    const selectedDistrict = districts.find(d => d.code === selectedDistrictCode);
    const selectedWard = wards.find(w => w.code === selectedWardCode);

    if (!selectedProvince || !selectedDistrict || !selectedWard) {
      toast.error("Không tìm thấy thông tin địa chỉ. Vui lòng chọn lại.");
      return;
    }

    const addressData: Partial<Address> = {
      fullName: formData.get("fullName") as string,
      phone: formData.get("phone") as string,
      city: selectedProvince.name,
      district: selectedDistrict.name,
      ward: selectedWard.name,
      address: formData.get("address") as string,
      isDefault: formData.get("isDefault") === "on",
    };

    try {
      setSubmitting(true);
      
      if (editingAddress) {
        // Update existing address
        await userService.updateAddress(
          parseInt(editingAddress.id),
          convertToUpdateDto(addressData)
        );
        toast.success("Cập nhật địa chỉ thành công");
      } else {
        // Create new address
        await userService.addAddress(convertToCreateDto(addressData));
        toast.success("Thêm địa chỉ mới thành công");
      }

      // Refresh addresses list
      const data = await userService.getAddresses();
      setAddresses(data.items.map((address) => convertToAddress(address)));
      
      // Close dialog and reset form
      setIsDialogOpen(false);
      setEditingAddress(null);
      setSelectedProvinceCode("");
      setSelectedDistrictCode("");
      setSelectedWardCode("");
    } catch (error: any) {
      console.error("Error saving address:", error);
      toast.error(error.message || "Không thể lưu địa chỉ");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = (addressId: string) => {
    setAddressToDelete(addressId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!addressToDelete) return;

    try {
      await userService.deleteAddress(parseInt(addressToDelete));
      toast.success("Xóa địa chỉ thành công");
      
      // Refresh addresses list
      const data = await userService.getAddresses();
      setAddresses(data.items.map((address) => convertToAddress(address)));
      
      // Close dialog and reset
      setDeleteDialogOpen(false);
      setAddressToDelete(null);
    } catch (error: any) {
      console.error("Error deleting address:", error);
      toast.error(error.message || "Không thể xóa địa chỉ");
      setDeleteDialogOpen(false);
      setAddressToDelete(null);
    }
  };

  const handleSetDefault = async (addressId: string) => {
    try {
      await userService.setDefaultAddress(parseInt(addressId));
      toast.success("Đã đặt địa chỉ mặc định");
      
      // Refresh addresses list
      const data = await userService.getAddresses();
      setAddresses(data.items.map((address) => convertToAddress(address)));
    } catch (error: any) {
      console.error("Error setting default address:", error);
      toast.error(error.message || "Không thể đặt địa chỉ mặc định");
    }
  };

  // Don't render until mounted to prevent hydration mismatch
  if (!mounted) {
    return null;
  }

  return (
    <AccountLayout>
      <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6 lg:hidden">
          <button
            onClick={() => router.push("/account")}
            className="hover:bg-red-500 hover:text-white p-2 rounded-lg transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
          </button>
          <h2 className="text-xl font-semibold text-foreground">
            Địa chỉ của tôi
          </h2>
        </div>

        <h2 className="hidden lg:flex items-center gap-3 text-2xl font-semibold mb-6 text-foreground">
          <MapPin className="w-6 h-6 text-accent" />
          Địa chỉ của tôi
        </h2>

        <div className="flex items-center justify-end"> 
         
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-accent hover:bg-accent/90">
                <Plus className="w-4 h-4" />
                Thêm địa chỉ mới
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingAddress ? "Chỉnh sửa địa chỉ" : "Thêm địa chỉ mới"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Họ và tên *</Label>
                    <Input
                      id="fullName"
                      name="fullName"
                      defaultValue={editingAddress?.fullName}
                      placeholder="Nguyễn Văn A"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Số điện thoại *</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      defaultValue={editingAddress?.phone}
                      placeholder="0912345678"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">Tỉnh/Thành phố *</Label>
                    <Select
                      value={selectedProvinceCode || undefined}
                      onValueChange={(value) => {
                        console.log("Province selected:", value);
                        setSelectedProvinceCode(value);
                      }}
                      required
                      disabled={loadingProvinces}
                    >
                      <SelectTrigger id="city" className="w-full">
                        <SelectValue 
                          placeholder={
                            loadingProvinces 
                              ? "Đang tải..." 
                              : provinces.length === 0 
                              ? "Không có dữ liệu" 
                              : "Chọn Tỉnh/Thành phố"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {loadingProvinces && (
                          <SelectItem value="loading" disabled>
                            Đang tải...
                          </SelectItem>
                        )}
                        {!loadingProvinces && provinces.length === 0 && (
                          <SelectItem value="no-data" disabled>
                            Không có dữ liệu
                          </SelectItem>
                        )}
                        {!loadingProvinces && provinces.map((province) => {
                          const provinceValue = String(province.code);
                          return (
                            <SelectItem key={province.code} value={provinceValue}>
                              {province.name}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    {provinces.length > 0 && (
                      <p className="text-xs text-muted-foreground" suppressHydrationWarning>
                        Đã tải {provinces.length} tỉnh/thành phố
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="district">Quận/Huyện *</Label>
                    <Select
                      value={selectedDistrictCode || undefined}
                      onValueChange={(value) => {
                        console.log("District selected:", value);
                        setSelectedDistrictCode(value);
                      }}
                      required
                      disabled={!selectedProvinceCode || loadingDistricts}
                    >
                      <SelectTrigger id="district" className="w-full">
                        <SelectValue 
                          placeholder={
                            !selectedProvinceCode 
                              ? "Chọn Tỉnh/Thành phố trước" 
                              : loadingDistricts 
                              ? "Đang tải..." 
                              : districts.length === 0
                              ? "Không có dữ liệu"
                              : "Chọn Quận/Huyện"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {loadingDistricts && (
                          <SelectItem value="loading" disabled>
                            Đang tải...
                          </SelectItem>
                        )}
                        {!loadingDistricts && districts.length === 0 && selectedProvinceCode && (
                          <SelectItem value="no-data" disabled>
                            Không có dữ liệu
                          </SelectItem>
                        )}
                        {!loadingDistricts && districts.map((district) => {
                          const districtValue = String(district.code);
                          return (
                            <SelectItem key={district.code} value={districtValue}>
                              {district.name}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    {districts.length > 0 && (
                      <p className="text-xs text-muted-foreground" suppressHydrationWarning>
                        Đã tải {districts.length} quận/huyện
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ward">Phường/Xã *</Label>
                    <Select
                      value={selectedWardCode || undefined}
                      onValueChange={(value) => {
                        console.log("Ward selected:", value);
                        setSelectedWardCode(value);
                      }}
                      required
                      disabled={!selectedDistrictCode || loadingWards}
                    >
                      <SelectTrigger id="ward" className="w-full">
                        <SelectValue 
                          placeholder={
                            !selectedDistrictCode 
                              ? "Chọn Quận/Huyện trước" 
                              : loadingWards 
                              ? "Đang tải..." 
                              : wards.length === 0
                              ? "Không có dữ liệu"
                              : "Chọn Phường/Xã"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {loadingWards && (
                          <SelectItem value="loading" disabled>
                            Đang tải...
                          </SelectItem>
                        )}
                        {!loadingWards && wards.length === 0 && selectedDistrictCode && (
                          <SelectItem value="no-data" disabled>
                            Không có dữ liệu
                          </SelectItem>
                        )}
                        {!loadingWards && wards.map((ward) => {
                          const wardValue = String(ward.code);
                          return (
                            <SelectItem key={ward.code} value={wardValue}>
                              {ward.name}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    {wards.length > 0 && (
                      <p className="text-xs text-muted-foreground" suppressHydrationWarning>
                        Đã tải {wards.length} phường/xã
                      </p>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Địa chỉ chi tiết *</Label>
                  <Input
                    id="address"
                    name="address"
                    defaultValue={editingAddress?.address}
                    placeholder="Số nhà, tên đường..."
                    required
                  />
                </div>
              
                <div className="flex justify-end gap-3 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setIsDialogOpen(false);
                      setEditingAddress(null);
                      setSelectedProvinceCode("");
                      setSelectedDistrictCode("");
                      setSelectedWardCode("");
                    }}
                    disabled={submitting}
                  >
                    Hủy
                  </Button>
                  <Button 
                    type="submit" 
                    className="bg-accent hover:bg-accent/90"
                    disabled={submitting || !selectedProvinceCode || !selectedDistrictCode || !selectedWardCode}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Đang lưu...
                      </>
                    ) : editingAddress ? (
                      "Cập nhật"
                    ) : (
                      "Thêm địa chỉ"
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4">
          {loading ? (
            <Card className="p-12 text-center">
              <Loader2 className="w-12 h-12 mx-auto mb-4 text-muted-foreground animate-spin" />
              <p className="text-muted-foreground">Đang tải danh sách địa chỉ...</p>
            </Card>
          ) : addresses.length === 0 ? (
            <Card className="p-12 text-center">
              <MapPin className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                Chưa có địa chỉ giao hàng nào
              </p>
            </Card>
          ) : (
            addresses.map((address) => (
              <Card key={address.id} className="p-6 relative">
                {address.isDefault && (
                  <div className="absolute top-4 right-4 bg-accent text-accent-foreground px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Mặc định
                  </div>
                )}
                <div className="mb-4">
                  <div className="flex items-start gap-3 mb-2">
                    <MapPin className="w-5 h-5 text-accent mt-1" />
                    <div>
                      <h3 className="font-semibold text-lg">{address.fullName}</h3>
                      <p className="text-muted-foreground">{address.phone}</p>
                    </div>
                  </div>
                  <p className="ml-8 text-foreground">
                    {address.address}, {address.ward}, {address.district}, {address.city}
                  </p>
                 
                </div>
                <div className="flex gap-2 ml-8">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => {
                      setEditingAddress(address);
                      setIsDialogOpen(true);
                    }}
                  >
                    <Edit className="w-4 h-4" />
                    Sửa
                  </Button>
                  {!address.isDefault && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSetDefault(address.id)}
                      >
                        Đặt làm mặc định
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2 text-destructive hover:text-destructive"
                        onClick={() => handleDeleteClick(address.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                        Xóa
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xác nhận xóa địa chỉ</AlertDialogTitle>
              <AlertDialogDescription>
                Bạn có chắc chắn muốn xóa địa chỉ này? Hành động này không thể hoàn tác.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setAddressToDelete(null)}>
                Hủy
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Xóa
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AccountLayout>
  );
}