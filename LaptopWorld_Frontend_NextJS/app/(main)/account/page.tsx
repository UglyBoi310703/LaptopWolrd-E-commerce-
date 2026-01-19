"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AuthGuard } from "@/components/AuthGuard";
import { User, Package, MapPin, Lock, LogOut, Star } from "lucide-react";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import Link from "next/link";

const menuItems = [
  { icon: User, label: "Hồ sơ cá nhân", path: "/account/profile" },
  { icon: Package, label: "Đơn hàng của tôi", path: "/account/orders" },
  { icon: Star, label: "Đánh giá của tôi", path: "/account/reviews" },
  { icon: MapPin, label: "Địa chỉ giao hàng", path: "/account/addresses" },
  { icon: Lock, label: "Đổi mật khẩu", path: "/account/change-password" },
];

function AccountContent() {
  const router = useRouter();
  const { user, logout, isLoggedIn, loading } = useAuth();

  useEffect(() => {
    if (!loading && !isLoggedIn) {
      router.replace("/login");
    }
  }, [isLoggedIn, loading, router]);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-primary"></div>
          <p className="mt-4 text-muted-foreground">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 pt-16 md:pt-14 container mx-auto px-0 md:px-4 mt-0 md:mt-2">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-0 md:gap-6">
          {/* User Info Header - Sidebar on desktop, header on mobile */}
          <div className="md:col-span-1 md:sticky md:top-20 md:h-fit">
            <div className="bg-gradient-to-r from-primary/10 to-accent/10 p-4 md:p-6 border-b md:border-b md:rounded-lg">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-accent text-accent-foreground flex items-center justify-center text-xl md:text-2xl font-bold flex-shrink-0">
                  {user?.name ? user.name[0].toUpperCase() : "U"}
                </div>
                <div>
                  <p className="text-base md:text-lg font-semibold text-foreground">
                    {user?.name || "Khách"}
                  </p>
                  <p className="text-xs md:text-sm text-muted-foreground">Xin chào!</p>
                </div>
              </div>
            </div>

            {/* Menu Items - Mobile horizontal scroll, desktop vertical */}
            <div className="hidden md:block py-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className="w-full flex items-center gap-4 px-4 py-3 hover:bg-muted/50 active:bg-muted transition-colors border-b border-border/50 rounded-lg text-sm"
                  >
                    <Icon className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    <span className="text-foreground">{item.label}</span>
                  </Link>
                );
              })}

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-4 px-4 py-3 hover:bg-destructive/10 active:bg-destructive/20 transition-colors text-destructive rounded-lg text-sm"
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                <span className="font-medium">Đăng xuất</span>
              </button>
            </div>
          </div>

          {/* Content Area - Mobile only menu below */}
          <div className="md:col-span-3">
            <div className="md:hidden py-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className="w-full flex items-center gap-4 px-4 md:px-6 py-4 hover:bg-muted/50 active:bg-muted transition-colors border-b border-border/50"
                  >
                    <Icon className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    <span className="text-base text-foreground">{item.label}</span>
                  </Link>
                );
              })}

              {/* Logout Button - Mobile */}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-4 px-4 md:px-6 py-4 hover:bg-destructive/10 active:bg-destructive/20 transition-colors text-destructive border-b border-border/50"
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                <span className="text-base font-medium">Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function AccountPage() {
  return (
    <AuthGuard requiredRole="CUSTOMER">
      <AccountContent />
    </AuthGuard>
  );
}
