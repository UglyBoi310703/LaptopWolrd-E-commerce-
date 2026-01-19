"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AccountLayout from "@/components/customer/AccountLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, ChevronLeft, Lock } from "lucide-react";
import { toast } from "sonner";
import { userService } from "@/services/userService";

export default function AccountChangePasswordPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.newPassword !== formData.confirmPassword) {
      toast.error("Mật khẩu mới không khớp!");
      return;
    }

    if (formData.newPassword.length < 6) {
      toast.error("Mật khẩu mới phải có ít nhất 6 ký tự!");
      return;
    }

    try {
      await userService.changePassword(formData);
      toast.success("Đổi mật khẩu thành công!");
      setFormData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error: any) {
      toast.error(error.message || "Không thể đổi mật khẩu");
    }
  };

  if (!mounted) {
    return (
      <AccountLayout>
        <div className="p-4 md:p-8">
          <div className="max-w-lg">
            <div className="h-8 mb-6" />
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="h-4 w-32 bg-muted rounded animate-pulse" />
                <div className="h-10 bg-muted rounded animate-pulse" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-32 bg-muted rounded animate-pulse" />
                <div className="h-10 bg-muted rounded animate-pulse" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-40 bg-muted rounded animate-pulse" />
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
        <div className="flex items-center gap-3 mb-6 lg:hidden" suppressHydrationWarning>
          <button
            onClick={() => router.push("/account")}
            className="hover:bg-red-500 hover:text-white p-2 rounded-lg transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
          </button>
          <h2 className="text-xl font-semibold text-foreground">
            Đổi mật khẩu
          </h2>
        </div>

        <h2 className="hidden lg:flex items-center gap-3 text-2xl font-semibold mb-6 text-foreground" suppressHydrationWarning>
          <Lock className="w-6 h-6 text-accent" />
          Đổi mật khẩu
        </h2>

        <div className="max-w-lg">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Mật khẩu hiện tại *</Label>
              <Input
                id="currentPassword"
                type="password"
                value={formData.currentPassword}
                onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword">Mật khẩu mới *</Label>
              <Input
                id="newPassword"
                type="password"
                value={formData.newPassword}
                onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                required
              />
              <p className="text-xs text-muted-foreground">
                Mật khẩu phải có ít nhất 6 ký tự
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Xác nhận mật khẩu mới *</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                required
              />
            </div>

            <div className="flex justify-end gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormData({
                  currentPassword: "",
                  newPassword: "",
                  confirmPassword: "",
                })}
              >
                Hủy
              </Button>
              <Button type="submit" className="bg-accent hover:bg-accent/90">
                Cập nhật mật khẩu
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AccountLayout>
  );
}
