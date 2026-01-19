"use client";

import React from "react";
import Link from "next/link"
import { useRouter } from "next/navigation";
import { Input } from "../ui/input";
import { Heart, ShoppingCart, Search, Bell, User, Package, MapPin, Lock, LogOut, AlertCircle, CheckCircle, CreditCard, Star, Loader2, Trash2 } from "lucide-react";
import { Badge } from "../ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useCart } from "@/contexts/CartContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { useStoreInfo } from "@/contexts/StoreInfoContext";
import { notificationService } from "@/services/notificationService";
import { NotificationResponseDto } from "@/types/api";
import Image from "next/image";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Separator } from "../ui/separator";

import { cn } from "@/lib/utils";

const navLinks = [
  { label: "Trang chủ", path: "/" },
  { label: "Sản phẩm", path: "/categories" },
  { label: "Giới thiệu", path: "/about" },
];

const notificationTypeIcons = {
  order: Package,
  payment: CreditCard,
  inventory: AlertCircle,
  system: Bell,
  user: User,
  review: Star,
};

const notificationTypeColors = {
  order: "bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800",
  payment: "bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800",
  inventory: "bg-orange-50 dark:bg-orange-950 border-orange-200 dark:border-orange-800",
  system: "bg-purple-50 dark:bg-purple-950 border-purple-200 dark:border-purple-800",
  user: "bg-indigo-50 dark:bg-indigo-950 border-indigo-200 dark:border-indigo-800",
  review: "bg-yellow-50 dark:bg-yellow-950 border-yellow-200 dark:border-yellow-800",
};

const Header = () => {
  const router = useRouter();
  const { isLoggedIn, user, loading, logout } = useAuth();
  const { wishlistIds, wishlistCount } = useWishlist();
  const { cartItemCount } = useCart();
  const { unreadCount, notifications, markAsRead, markAllAsRead } = useNotifications();
  const { storeInfo } = useStoreInfo();
  const [searchInput, setSearchInput] = React.useState("");
  const [isNotificationOpen, setIsNotificationOpen] = React.useState(false);
  const [allNotifications, setAllNotifications] = React.useState<NotificationResponseDto[]>([]);
  const [loadingNotifications, setLoadingNotifications] = React.useState(false);

  const handleIconClick = (path: string) => {
    if (!isLoggedIn) {
      router.push("/login");
    } else {
      router.push(path);
    }
  };

  const handleNotificationClick = async (notification: NotificationResponseDto) => {
    // Mark as read if not read
    if (!notification.is_read) {
      try {
        await markAsRead(notification.notification_id);
        // Update local state
        setAllNotifications(prev =>
          prev.map(n =>
            n.notification_id === notification.notification_id ? { ...n, is_read: true } : n
          )
        );
      } catch (error) {
        console.error("Error marking notification as read:", error);
      }
    }
    // Navigate to link if available
    if (notification.link_url) {
      // Normalize URL to ensure it's an absolute path
      // Remove duplicate leading slashes and ensure it starts with /
      let normalizedUrl = notification.link_url.trim();
      if (!normalizedUrl.startsWith('/')) {
        normalizedUrl = `/${normalizedUrl}`;
      }
      // Remove any duplicate slashes (except at the start)
      normalizedUrl = normalizedUrl.replace(/([^:]\/)\/+/g, '$1');
      router.push(normalizedUrl);
      setIsNotificationOpen(false);
    } else {
      // Default to notifications page
      router.push("/notifications");
      setIsNotificationOpen(false);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
      // Refresh all notifications after marking all as read
      if (isNotificationOpen) {
        fetchAllNotifications();
      }
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
    }
  };

  const fetchAllNotifications = async () => {
    if (!isLoggedIn) {
      setAllNotifications([]);
      return;
    }

    try {
      setLoadingNotifications(true);
      const response = await notificationService.getNotifications({
        page: 1,
        limit: 5, // Only get latest 5 for popover
      });
      setAllNotifications(response.items || []);
    } catch (error: any) {
      console.error("Error fetching all notifications:", error);
      setAllNotifications([]);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleDeleteNotification = async (notificationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notificationService.deleteNotification(notificationId);
      const deletedNotification = allNotifications.find(n => n.notification_id === notificationId);
      setAllNotifications(allNotifications.filter(n => n.notification_id !== notificationId));
      // If deleted notification was unread, we don't need to update unreadCount here
      // as it's managed by NotificationContext
    } catch (error: any) {
      console.error("Error deleting notification:", error);
    }
  };

  const handleSearch = (query: string) => {
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query)}`);
      setSearchInput("");
    }
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch((e.target as HTMLInputElement).value);
    }
  };

  return (
    <header className="fixed container pl-0 pr-0 top-0 left-0 right-0 border-b bg-background z-[99]" suppressHydrationWarning>
      <div className="mx-auto px-3 py-2.5  md:py-3" suppressHydrationWarning>
        {/* ====================== MOBILE + TABLET (< 1024px) ====================== */}
        <div className="flex justify-between items-center gap-2 lg:hidden" suppressHydrationWarning>
          {/* Logo: Mobile */}
          <Link
            href="/"
            className="flex-shrink-0 hover:opacity-80 transition-opacity h-8 md:h-10 flex items-center"
          >
            {storeInfo?.logo_mobile_url ? (
              <Image
                src={storeInfo.logo_mobile_url}
                alt={storeInfo.name || "ElectroShop"}
                width={120}
                height={40}
                className="h-full w-auto object-contain"
                priority
              />
            ) : (
              <span className="text-lg md:text-xl font-bold text-accent">
                <span className="md:hidden">ES</span>
                <span className="hidden md:inline">ElectroShop</span>
              </span>
            )}
          </Link> 

          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Tìm kiếm sản phẩm..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyPress={handleSearchKeyPress}
              className="w-full pl-9 md:pl-10 pr-3 h-9 md:h-10 rounded-full bg-muted/50 border-muted"
            />
          </div>

          {/* Icons - Wishlist + Cart */}
          <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => handleIconClick("/wishlist")}
                    className="relative hover:text-primary hover:scale-110 transition-all duration-200 p-1"
                    aria-label="Wishlist"
                  >
                    <Heart className="w-5 h-5 md:w-6 md:h-6" />
                    {isLoggedIn && wishlistCount > 0 && (
                      <Badge className="absolute -top-1 -right-1 h-4 w-4 md:h-5 md:w-5 flex items-center justify-center p-0 text-[10px] md:text-xs bg-destructive">
                        {wishlistCount}
                      </Badge>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isLoggedIn ? "Danh sách yêu thích" : "Đăng nhập để xem danh sách yêu thích"}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => handleIconClick("/cart")}
                    className="relative hover:text-primary hover:scale-110 transition-all duration-200 p-1"
                    aria-label="Cart"
                  >
                    <ShoppingCart className="w-5 h-5 md:w-6 md:h-6" />
                    {isLoggedIn && cartItemCount > 0 && (
                      <Badge className="absolute -top-1 -right-1 h-4 w-4 md:h-5 md:w-5 flex items-center justify-center p-0 text-[10px] md:text-xs bg-destructive">
                        {cartItemCount}
                      </Badge>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isLoggedIn ? "Giỏ hàng" : "Đăng nhập để xem giỏ hàng"}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>

        {/* ====================== DESKTOP (≥ 1024px) ====================== */}
        <div className="hidden lg:flex justify-between items-center gap-4" suppressHydrationWarning>
          {/* Logo */}
          <Link
            href="/"
            className="flex-shrink-0 hover:opacity-80 transition-opacity h-10 flex items-center"
          >
            {storeInfo?.logo_desktop_tablet_url ? (
              <Image
                src={storeInfo.logo_desktop_tablet_url}
                alt={storeInfo.name || "ElectroShop"}
                width={150}
                height={40}
                className="h-full w-auto object-contain"
                priority
              />
            ) : (
              <span className="text-xl font-bold text-accent">ElectroShop</span>
            )}
          </Link>

          {/* Navigation Menu */}
          <nav className="flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                href={link.path}
                className="text-foreground hover:text-primary transition-colors relative after:content-[''] after:absolute after:w-full after:scale-x-0 after:h-0.5 after:bottom-0 after:left-0 after:bg-primary after:origin-bottom-right after:transition-transform after:duration-300 hover:after:scale-x-100 hover:after:origin-bottom-left"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Search Bar */}
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Tìm kiếm sản phẩm..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyPress={handleSearchKeyPress}
              className="w-full pl-10 pr-3 h-10 rounded-full bg-muted/50 border-muted"
            />
          </div>

          {/* Icons */}
          <div className="flex items-center gap-3 flex-shrink-0" suppressHydrationWarning>
            {/* Notification */}
            {!isLoggedIn ? (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => router.push("/login")}
                      className="relative hover:text-primary hover:scale-110 transition-all duration-200 p-1"
                      aria-label="Notifications"
                      suppressHydrationWarning
                    >
                      <Bell className="w-6 h-6" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Đăng nhập để xem thông báo</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : user?.role === "ADMIN" ? (
              <TooltipProvider>
                <Tooltip>
                  <Popover 
                    open={isNotificationOpen} 
                    onOpenChange={(open) => {
                      setIsNotificationOpen(open);
                      if (open && isLoggedIn) {
                        fetchAllNotifications();
                      }
                    }}
                  >
                    <PopoverTrigger asChild>
                      <TooltipTrigger asChild>
                        <button
                          className="relative hover:text-primary hover:scale-110 transition-all duration-200 p-1"
                          aria-label="Admin Notifications"
                          suppressHydrationWarning
                        >
                          <Bell className="w-6 h-6" />
                          {unreadCount > 0 && (
                            <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-destructive">
                              {unreadCount}
                            </Badge>
                          )}
                        </button>
                      </TooltipTrigger>
                    </PopoverTrigger>
                    <TooltipContent>
                      <p>Thông báo Admin</p>
                    </TooltipContent>
                <PopoverContent className="w-96 p-0" align="end">
                  <div className="p-4 bg-secondary/50 border-b">
                    <div className="flex justify-between items-center mb-2">
                      <p className="font-semibold text-foreground">Thông báo Admin</p>
                      <span className="text-xs text-muted-foreground">
                        {unreadCount} chưa đọc
                      </span>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                      >
                        <CheckCircle className="w-3 h-3" />
                        Đánh dấu tất cả đã đọc
                      </button>
                    )}
                  </div>
                  <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
                    {loadingNotifications ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                      </div>
                    ) : allNotifications.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground">Không có thông báo nào</p>
                      </div>
                    ) : (
                      allNotifications.map((notification) => {
                        const IconComponent = notificationTypeIcons[notification.type] || Bell;
                        const colorClass = notificationTypeColors[notification.type] || notificationTypeColors.system;
                        return (
                          <div
                            key={notification.notification_id}
                            onClick={() => handleNotificationClick(notification)}
                            className={`p-3 rounded-md border transition-opacity cursor-pointer hover:shadow-md ${colorClass} ${notification.is_read ? "opacity-60" : "opacity-100"
                              } ${!notification.is_read ? "border-l-4" : ""}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 flex-1">
                                <IconComponent className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                <div className="flex-1">
                                  <p className="text-sm font-medium text-foreground">{notification.title}</p>
                                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                    {notification.message}
                                  </p>
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {new Date(notification.created_at).toLocaleString("vi-VN")}
                                  </p>
                                </div>
                              </div>
                              <button
                                onClick={(e) => handleDeleteNotification(notification.notification_id, e)}
                                className="text-muted-foreground hover:text-foreground flex-shrink-0"
                                title="Xóa thông báo"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <Separator />
                  <div className="p-2">
                    <Link
                      href="/admin/notifications"
                      className="block px-3 py-2 text-sm text-center hover:bg-muted rounded-md transition-colors text-primary"
                      onClick={() => setIsNotificationOpen(false)}
                    >
                      Xem tất cả thông báo
                    </Link>
                  </div>
                </PopoverContent>
                  </Popover>
                </Tooltip>
              </TooltipProvider>
            ) : (
              <TooltipProvider>
                <Tooltip>
                  <Popover 
                    open={isNotificationOpen} 
                    onOpenChange={(open) => {
                      setIsNotificationOpen(open);
                      if (open && isLoggedIn) {
                        fetchAllNotifications();
                      }
                    }}
                  >
                    <PopoverTrigger asChild>
                      <TooltipTrigger asChild>
                        <button
                          className="relative hover:text-primary hover:scale-110 transition-all duration-200 p-1"
                          aria-label="Notifications"
                          suppressHydrationWarning
                        >
                          <Bell className="w-6 h-6" />
                          {unreadCount > 0 && (
                            <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-destructive">
                              {unreadCount}
                            </Badge>
                          )}
                        </button>
                      </TooltipTrigger>
                    </PopoverTrigger>
                    <TooltipContent>
                      <p>Thông báo</p>
                    </TooltipContent>
                    <PopoverContent className="w-80 p-0" align="end">
                      <div className="p-4 bg-secondary/50 border-b">
                        <div className="flex justify-between items-center mb-2">
                          <p className="font-semibold text-foreground">Thông báo</p>
                          {unreadCount > 0 && (
                            <span className="text-xs text-muted-foreground">
                              {unreadCount} chưa đọc
                            </span>
                          )}
                        </div>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllAsRead}
                            className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                          >
                            <CheckCircle className="w-3 h-3" />
                            Đánh dấu tất cả đã đọc
                          </button>
                        )}
                      </div>
                      <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
                        {loadingNotifications ? (
                          <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                          </div>
                        ) : allNotifications.length === 0 ? (
                          <div className="text-center py-8">
                            <p className="text-sm text-muted-foreground">Không có thông báo nào</p>
                          </div>
                        ) : (
                          allNotifications.map((notification) => {
                            const IconComponent = notificationTypeIcons[notification.type] || Bell;
                            const colorClass = notificationTypeColors[notification.type] || notificationTypeColors.system;
                            return (
                              <div
                                key={notification.notification_id}
                                onClick={() => handleNotificationClick(notification)}
                                className={`p-3 rounded-md border transition-all cursor-pointer hover:shadow-md ${colorClass} ${notification.is_read ? "opacity-60" : "opacity-100"
                                  } ${!notification.is_read ? "border-l-4" : ""}`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-start gap-2 flex-1">
                                    <IconComponent className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-foreground">{notification.title}</p>
                                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                        {notification.message}
                                      </p>
                                      <p className="text-xs text-muted-foreground mt-1">
                                        {new Date(notification.created_at).toLocaleString("vi-VN")}
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    onClick={(e) => handleDeleteNotification(notification.notification_id, e)}
                                    className="text-muted-foreground hover:text-foreground flex-shrink-0"
                                    title="Xóa thông báo"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                      <Separator />
                      <div className="p-2">
                        <Link
                          href="/notifications"
                          className="block px-3 py-2 text-sm text-center hover:bg-muted rounded-md transition-colors text-primary"
                          onClick={() => setIsNotificationOpen(false)}
                        >
                          Xem tất cả thông báo
                        </Link>
                      </div>
                    </PopoverContent>
                  </Popover>
                </Tooltip>
              </TooltipProvider>
            )}

            {/* Wishlist */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => handleIconClick("/wishlist")}
                    className="relative hover:text-primary hover:scale-110 transition-all duration-200 p-1"
                    aria-label="Wishlist"
                    suppressHydrationWarning
                  >
                    <Heart className="w-6 h-6" />
                    {isLoggedIn && wishlistCount > 0 && (
                      <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-destructive">
                        {wishlistCount}
                      </Badge>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isLoggedIn ? "Danh sách yêu thích" : "Đăng nhập để xem danh sách yêu thích"}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            {/* Cart */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => handleIconClick("/cart")}
                    className="relative hover:text-primary hover:scale-110 transition-all duration-200 p-1"
                    aria-label="Cart"
                    suppressHydrationWarning
                  >
                    <ShoppingCart className="w-6 h-6" />
                    {isLoggedIn && cartItemCount > 0 && (
                      <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-destructive">
                        {cartItemCount}
                      </Badge>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isLoggedIn ? "Giỏ hàng" : "Đăng nhập để xem giỏ hàng"}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            {/* User Popover */}
            {!isLoggedIn ? (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => router.push("/login")}
                      className="hover:text-primary hover:scale-110 transition-all duration-200 p-1"
                      aria-label="Login"
                      suppressHydrationWarning
                    >
                      <User className="w-6 h-6" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Đăng nhập / Đăng ký</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              <TooltipProvider>
                <Tooltip>
                  <Popover>
                    <PopoverTrigger asChild>
                      <TooltipTrigger asChild>
                        <button className="hover:opacity-80 transition-opacity">
                          <Avatar className="w-9 h-9">
                            <AvatarFallback className="bg-accent text-accent-foreground">
                              {user?.name ? user.name[0].toUpperCase() : "U"}
                            </AvatarFallback>
                          </Avatar>
                        </button>
                      </TooltipTrigger>
                    </PopoverTrigger>
                    <TooltipContent>
                      <p>{user?.role === "ADMIN" ? "Tài khoản Admin" : "Tài khoản của tôi"}</p>
                    </TooltipContent>
                <PopoverContent className="w-64 p-0" align="end">
                  <div className="p-4 bg-secondary/50">
                    <p className="text-sm text-muted-foreground">Xin chào!</p>
                    <p className="font-semibold text-foreground">
                      {user?.name || "Khách"}
                    </p>
                  </div>
                  <Separator />
                  <div className="p-2">
                    <Link
                      href="/account/profile"
                      className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted transition-colors"
                    >
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">Thông tin tài khoản</span>
                    </Link>
                    <Link
                      href="/account/orders"
                      className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted transition-colors"
                    >
                      <Package className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">Đơn hàng</span>
                    </Link>
                    <Link
                      href="/account/reviews"
                      className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted transition-colors"
                    >
                      <Star className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">Đánh giá của tôi</span>
                    </Link>
                    <Link
                      href="/account/addresses"
                      className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted transition-colors"
                    >
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">Địa chỉ giao hàng</span>
                    </Link>
                    <Link
                      href="/account/change-password"
                      className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted transition-colors"
                    >
                      <Lock className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">Đổi mật khẩu</span>
                    </Link>
                  </div>
                  <Separator />
                  <div className="p-2">
                    <button
                      onClick={async () => {
                        try {
                          await logout();
                          // Redirect to home page after logout
                          router.replace("/");
                        } catch (error) {
                          console.error("Logout error:", error);
                          // Even if logout fails, redirect to home
                          router.replace("/");
                        }
                      }}
                      className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors w-full"
                    >
                      <LogOut className="w-4 h-4" />
                      <span className="text-sm">Đăng xuất</span>
                    </button>
                  </div>
                </PopoverContent>
                  </Popover>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;