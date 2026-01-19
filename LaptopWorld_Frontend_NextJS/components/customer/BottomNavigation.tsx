"use client";

import { Home, Package, Store, Bell, User } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/contexts/NotificationContext";
import { Badge } from "@/components/ui/badge";

const BottomNavigation = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { unreadCount } = useNotifications();

  const navItems = [
    { icon: Home, label: "Trang chủ", path: "/" },
    { icon: Package, label: "Sản phẩm", path: "/categories" },
    { icon: Store, label: "Giới thiệu", path: "/about" },
    { icon: Bell, label: "Thông báo", path: "/notifications" },
    { icon: User, label: "Tài khoản", path: "/account" },
  ];

  // Ẩn BottomNavigation trên trang chi tiết sản phẩm (có ProductActionBar)
  // Trang chi tiết sản phẩm có dạng /products/[slug], không phải /products
  const isProductDetailPage = pathname?.match(/^\/products\/[^/]+$/);

  if (isProductDetailPage) {
    return null;
  }

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-background border-t z-50">
      <div className="flex items-center justify-around py-2 md:py-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.path || (item.path !== "/" && pathname?.startsWith(item.path));
          
          return (
            <button
              key={item.path}
              onClick={() => router.push(item.path)}
              className={cn(
                "relative flex flex-col items-center gap-0.5 md:gap-1 px-2 md:px-4 py-1 md:py-1.5 min-w-[60px] md:min-w-[80px] rounded-lg",
                "transition-colors",
                isActive ? "bg-red-500 text-white" : "text-muted-foreground"
              )}
            >
              <div className="relative">
                <Icon 
                  className={cn(
                    "w-5 h-5 md:w-6 md:h-6",
                    isActive ? "text-white" : "text-muted-foreground"
                  )} 
                />
                {item.path === "/notifications" && unreadCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-4 w-4 md:h-5 md:w-5 flex items-center justify-center p-0 text-[10px] md:text-xs bg-destructive">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Badge>
                )}
              </div>
              <span 
                className={cn(
                  "text-[10px] md:text-xs",
                  isActive ? "text-white font-semibold" : "text-muted-foreground"
                )}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNavigation;
