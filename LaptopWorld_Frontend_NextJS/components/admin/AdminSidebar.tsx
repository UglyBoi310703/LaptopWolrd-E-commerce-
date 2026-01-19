"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  FolderTree,
  Image,
  Warehouse,
  Settings,
  LogOut,
  ChevronLeft,
  Bell,
  TagsIcon,
  CreditCard,
  Flag,
  Barcode,
  Receipt,
  Shield,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/admin" },
  { icon: Package, label: "Sản phẩm", path: "/admin/products" },
  { icon: FolderTree, label: "Danh mục", path: "/admin/categories" },
  { icon: TagsIcon, label: "Thương hiệu", path: "/admin/brands" },
  { icon: CreditCard, label: "Phương thức thanh toán", path: "/admin/payment-methods" },
  { icon: ShoppingCart, label: "Đơn hàng", path: "/admin/orders" },
  { icon: Store, label: "Bán trực tiếp", path: "/admin/pos" },
  { icon: Receipt, label: "Hóa đơn", path: "/admin/invoices" },
  { icon: Barcode, label: "Serial", path: "/admin/serials" },
  { icon: Warehouse, label: "Nhập/Xuất kho", path: "/admin/warehouses" },
  { icon: Flag, label: "Review bị flag", path: "/admin/reviews" },
  { icon: Users, label: "Khách hàng", path: "/admin/customers" },
  { icon: Image, label: "Flash Sale", path: "/admin/flash-sales" },
  { icon: Warehouse, label: "Kho hàng", path: "/admin/inventory" },
  { icon: Bell, label: "Thông báo", path: "/admin/notifications" },
  { icon: Settings, label: "Cài đặt", path: "/admin/settings" },

];

export const AdminSidebar = ({ isOpen, onClose }: AdminSidebarProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      // Redirect to login page after logout
      router.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);
      // Even if logout fails, redirect to login
      router.replace("/login");
    }
  };

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed lg:sticky top-0 left-0 h-screen bg-card border-r z-50 transition-transform duration-300 flex flex-col",
          "lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full",
          "w-64 lg:w-20 xl:w-64"
        )}
      >
        {/* Header */}
        <div className="h-16 border-b flex items-center justify-between px-4 lg:justify-center xl:justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <span className="text-accent-foreground font-bold text-sm">A</span>
            </div>
            <span className="font-bold text-lg lg:hidden xl:inline">Admin Panel</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="lg:hidden"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
        </div>

        {/* Menu Items */}
        <ScrollArea className="flex-1 py-4">
          <nav className="space-y-1 px-3">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;

              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={onClose}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                    "hover:bg-accent/10 lg:justify-center xl:justify-start",
                    isActive
                      ? "bg-accent text-accent-foreground font-medium shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span className="lg:hidden xl:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        {/* Logout */}
        <div className="border-t p-3">
          <Button
            onClick={handleLogout}
            variant="ghost"
            className="w-full justify-start lg:justify-center xl:justify-start text-muted-foreground hover:text-foreground hover:bg-accent/10"
          >
            <LogOut className="w-5 h-5 lg:mr-0 xl:mr-3" />
            <span className="lg:hidden xl:inline">Đăng xuất</span>
          </Button>
        </div>
      </aside>
    </>
  );
};
