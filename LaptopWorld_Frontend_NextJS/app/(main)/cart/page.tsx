"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import { AuthGuard } from "@/components/AuthGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Trash2, Minus, Plus, ChevronRight, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useCart } from "@/contexts/CartContext";
import { cartService } from "@/services/cartService";
import { CartItemResponseDto } from "@/types/api";
import { toast } from "sonner";

function CartContent() {
  const router = useRouter();
  const { cart, loading: cartLoading, refreshCart } = useCart();
  const [updatingItems, setUpdatingItems] = useState<Set<number>>(new Set());
  const [isClearingAll, setIsClearingAll] = useState(false);

  const updateQuantity = async (cartItemId: number, delta: number) => {
    if (!cart) return;
    
    const item = cart.items.find((item) => item.cart_item_id === cartItemId);
    if (!item) return;

    const availableQuantity = getAvailableQuantity(item);
    const newQuantity = Math.max(1, Math.min(availableQuantity, item.quantity + delta));
    
    // Optimistic update: don't update if quantity is the same
    if (newQuantity === item.quantity) {
      // If trying to increase but already at max, show warning
      if (delta > 0 && item.quantity >= availableQuantity) {
        toast.warning("Đã đạt số lượng tối đa có thể mua", {
          description: `Sản phẩm chỉ còn ${availableQuantity} sản phẩm`,
        });
      }
      return;
    }

    setUpdatingItems((prev) => new Set(prev).add(cartItemId));

    try {
      await cartService.updateCartItem(cartItemId, newQuantity);
      await refreshCart();
    } catch (error: any) {
      console.error("Error updating cart item:", error);
      toast.error(error?.message || "Không thể cập nhật số lượng");
    } finally {
      setUpdatingItems((prev) => {
        const next = new Set(prev);
        next.delete(cartItemId);
        return next;
      });
    }
  };

  const removeItem = async (cartItemId: number) => {
    setUpdatingItems((prev) => new Set(prev).add(cartItemId));

    try {
      await cartService.removeFromCart(cartItemId);
      await refreshCart();
      toast.success("Đã xóa sản phẩm khỏi giỏ hàng");
    } catch (error: any) {
      console.error("Error removing cart item:", error);
      toast.error(error?.message || "Không thể xóa sản phẩm");
    } finally {
      setUpdatingItems((prev) => {
        const next = new Set(prev);
        next.delete(cartItemId);
        return next;
      });
    }
  };

  const clearAllItems = async () => {
    if (!cart || cart.items.length === 0) return;

    if (!confirm("Bạn có chắc chắn muốn xóa tất cả sản phẩm khỏi giỏ hàng?")) {
      return;
    }

    setIsClearingAll(true);

    try {
      // Remove all items in parallel
      await Promise.all(
        cart.items.map((item) => cartService.removeFromCart(item.cart_item_id))
      );
      await refreshCart();
      toast.success("Đã xóa tất cả sản phẩm khỏi giỏ hàng");
    } catch (error: any) {
      console.error("Error clearing cart:", error);
      toast.error(error?.message || "Không thể xóa tất cả sản phẩm");
    } finally {
      setIsClearingAll(false);
    }
  };

  // Get product image - use primary image or first image
  const getProductImage = (item: CartItemResponseDto): string => {
    const primaryImage = item.product.images?.find((img) => img.is_primary);
    if (primaryImage) return primaryImage.image_url;
    if (item.product.images && item.product.images.length > 0) {
      return item.product.images[0].image_url;
    }
    return "/placeholder-product.png";
  };

  // Get product price - use flash sale price if available, otherwise selling price
  const getProductPrice = (item: CartItemResponseDto): number => {
    // Check if product is in flash sale and has flash_sale_price
    if (item.product.is_flash_sale && item.product.flash_sale_price) {
      const price = item.product.flash_sale_price;
      return typeof price === 'string' ? parseFloat(price) : price;
    }
    // Fallback to selling_price
    const price = item.product.selling_price;
    return typeof price === 'string' ? parseFloat(price) : price;
  };

  // Get original price for display (always use original_price)
  const getOriginalPrice = (item: CartItemResponseDto): number | undefined => {
    // Always use original_price if available and different from current price
    if (item.product.original_price) {
      const originalPrice = item.product.original_price;
      const parsedOriginalPrice = typeof originalPrice === 'string' ? parseFloat(originalPrice) : originalPrice;
      const currentPrice = getProductPrice(item);
      
      // Only show original price if it's different from current price
      if (parsedOriginalPrice !== currentPrice && parsedOriginalPrice > currentPrice) {
        return parsedOriginalPrice;
      }
    }
    return undefined;
  };

  // Get available quantity for a product
  const getAvailableQuantity = (item: CartItemResponseDto): number => {
    const availableQuantity = item.product.available_quantity;
    if (availableQuantity !== undefined) {
      return availableQuantity;
    }
    // Fallback to stock_quantity if available_quantity is not provided
    return item.product.stock_quantity ?? 0;
  };

  // Check if product is out of stock based on available_quantity
  const isProductOutOfStock = (item: CartItemResponseDto): boolean => {
    return getAvailableQuantity(item) <= 0;
  };

  // Check if product quantity is valid (quantity <= available_quantity)
  const isProductQuantityValid = (item: CartItemResponseDto): boolean => {
    const availableQuantity = getAvailableQuantity(item);
    return item.quantity <= availableQuantity && availableQuantity > 0;
  };

  // Format price as Vietnamese currency
  const formatPrice = (amount: number): string => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  };

  const cartItems = cart?.items || [];
  const subtotal = cart?.total_price || 0;
  const hasOutOfStockItems = cartItems.some(item => isProductOutOfStock(item));
  const hasInvalidQuantityItems = cartItems.some(item => !isProductQuantityValid(item));

  return (
    <div className="min-h-screen flex flex-col pb-20 lg:pb-0">
      <Header />
      {/* Custom Cart Header - All Screen Sizes */}
      <div className="mt-14 lg:mt-20 bg-background border-b">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between py-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <h1 className="text-lg md:text-xl font-semibold">Giỏ hàng</h1>
            {cartItems.length > 0 && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={clearAllItems}
                disabled={isClearingAll}
              >
                {isClearingAll ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Trash2 className="h-5 w-5" />
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      <main className="flex-1 container mx-auto px-4 py-6 md:py-8 pt-6">
        {cartLoading ? (
          <div className="text-center py-16">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Đang tải giỏ hàng...</p>
          </div>
        ) : cartItems.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground mb-6">Giỏ hàng của bạn đang trống</p>
            <Button asChild>
              <Link href="/">Tiếp tục mua sắm</Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Desktop & Tablet: 2 Column Layout */}
            <div className="lg:grid lg:grid-cols-12 lg:gap-8">
              {/* Left Column - Product List (70%) */}
              <div className="lg:col-span-8 space-y-4 mb-6 lg:mb-0">

                {/* Out of Stock Warning */}
                {(hasOutOfStockItems || hasInvalidQuantityItems) && (
                  <Card className="border-orange-500 bg-orange-50 dark:bg-orange-950">
                    <CardContent className="p-4">
                      <p className="text-sm text-orange-800 dark:text-orange-200">
                        {hasInvalidQuantityItems 
                          ? "⚠️ Một số sản phẩm trong giỏ hàng có số lượng vượt quá số lượng có sẵn. Vui lòng điều chỉnh số lượng trước khi thanh toán."
                          : "⚠️ Một số sản phẩm trong giỏ hàng đã hết hàng. Vui lòng xóa các sản phẩm hết hàng trước khi thanh toán."}
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Product Items */}
                {cartItems.map((item) => {
                  const isUpdating = updatingItems.has(item.cart_item_id);
                  const productPrice = getProductPrice(item);
                  const originalPrice = getOriginalPrice(item);
                  const productImage = getProductImage(item);
                  const isOutOfStock = isProductOutOfStock(item);

                  return (
                    <Card key={item.cart_item_id} className={isOutOfStock ? "border-orange-500 bg-orange-50 dark:bg-orange-950" : ""}>
                      <CardContent className="p-3 md:p-4">
                        {/* Mobile Layout */}
                        <div className="md:hidden">
                          <div className="flex gap-3 mb-3">
                            {/* Product Image */}
                            <div className="flex-shrink-0">
                              <img
                                src={productImage}
                                alt={item.product.product_name}
                                className="w-16 h-16 object-contain rounded-lg bg-muted"
                              />
                            </div>

                            {/* Product Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2 mb-0.5">
                                <h3 className="font-semibold text-sm line-clamp-1 flex-1">
                                  {item.product.product_name}
                                </h3>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  {item.product.is_flash_sale && (
                                    <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded whitespace-nowrap">
                                      Flash Sale
                                    </span>
                                  )}
                                  {isOutOfStock && (
                                    <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded whitespace-nowrap">
                                      Hết hàng
                                    </span>
                                  )}
                                </div>
                              </div>
                              {item.product.brand && (
                                <p className="text-xs text-muted-foreground mb-1">
                                  {item.product.brand.brand_name}
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-1.5">
                                {originalPrice && (
                                  <span className="text-xs text-muted-foreground line-through">
                                    {formatPrice(originalPrice)}
                                  </span>
                                )}
                                <span className={`text-base font-bold ${item.product.is_flash_sale ? 'text-red-600' : ''}`}>
                                  {formatPrice(productPrice)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Action Row */}
                          <div className="flex items-center justify-between pt-3 border-t">
                            {/* Quantity Controls */}
                            <div className="flex items-center gap-3">
                              <div className="flex items-center border rounded-md">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 rounded-none"
                                  onClick={() => updateQuantity(item.cart_item_id, -1)}
                                  disabled={isUpdating || item.quantity <= 1 || isOutOfStock}
                                >
                                  {isUpdating ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Minus className="h-3 w-3" />
                                  )}
                                </Button>
                                <span className="px-3 text-sm font-medium min-w-[2ch] text-center">
                                  {item.quantity}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 rounded-none"
                                  onClick={() => updateQuantity(item.cart_item_id, 1)}
                                  disabled={isUpdating || isOutOfStock}
                                >
                                  {isUpdating ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Plus className="h-3 w-3" />
                                  )}
                                </Button>
                              </div>

                              {/* Delete Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => removeItem(item.cart_item_id)}
                                disabled={isUpdating}
                              >
                                {isUpdating ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>

                        {/* Desktop/Tablet Layout */}
                        <div className="hidden md:block">
                          <div className="flex gap-4 mb-3">
                            {/* Product Image */}
                            <div className="flex-shrink-0">
                              <img
                                src={productImage}
                                alt={item.product.product_name}
                                className="w-24 h-24 lg:w-32 lg:h-32 object-contain rounded-lg bg-muted"
                              />
                            </div>

                            {/* Product Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <h3 className="font-semibold text-base lg:text-lg line-clamp-1 flex-1">
                                  {item.product.product_name}
                                </h3>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  {item.product.is_flash_sale && (
                                    <span className="text-xs bg-red-500 text-white px-2 py-1 rounded whitespace-nowrap">
                                      Flash Sale
                                    </span>
                                  )}
                                  {isOutOfStock && (
                                    <span className="text-xs bg-red-500 text-white px-2 py-1 rounded whitespace-nowrap">
                                      Hết hàng
                                    </span>
                                  )}
                                </div>
                              </div>
                              {item.product.brand && (
                                <p className="text-sm text-muted-foreground mb-1">
                                  {item.product.brand.brand_name}
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                {originalPrice && (
                                  <span className="text-sm text-muted-foreground line-through">
                                    {formatPrice(originalPrice)}
                                  </span>
                                )}
                                <span className={`text-lg lg:text-xl font-bold ${item.product.is_flash_sale ? 'text-red-600' : ''}`}>
                                  {formatPrice(productPrice)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Action Row */}
                          <div className="flex items-center justify-between pt-3 border-t">
                            {/* Quantity Controls & Delete */}
                            <div className="flex items-center gap-4">
                              <div className="flex items-center border rounded-md">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-9 w-9 rounded-none"
                                  onClick={() => updateQuantity(item.cart_item_id, -1)}
                                  disabled={isUpdating || item.quantity <= 1 || isOutOfStock}
                                >
                                  {isUpdating ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Minus className="h-4 w-4" />
                                  )}
                                </Button>
                                <span className="px-4 lg:px-6 text-sm font-medium min-w-[3ch] text-center">
                                  {item.quantity}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-9 w-9 rounded-none"
                                  onClick={() => updateQuantity(item.cart_item_id, 1)}
                                  disabled={isUpdating || isOutOfStock}
                                >
                                  {isUpdating ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Plus className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>

                              {/* Delete Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9"
                                onClick={() => removeItem(item.cart_item_id)}
                                disabled={isUpdating}
                              >
                                {isUpdating ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}

             

                {/* Order Summary - Mobile & Tablet */}
                <div className="lg:hidden mt-4 space-y-3 px-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tạm tính</span>
                    <span className="font-medium">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Phí vận chuyển</span>
                    <span className="font-medium">Miễn phí</span>
                  </div>
                  <div className="flex justify-between text-base font-bold pt-2 border-t">
                    <span>Tổng cộng</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                </div>

                <div className="lg:hidden mb-6">
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <Input
                              placeholder="Nhập mã giảm giá"
                              className="flex-1 border-0 bg-transparent px-0 focus-visible:ring-0"
                            />
                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-none">
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                {/* Checkout Button - Mobile & Tablet */}
                <div className="flex justify-center items-center lg:hidden mt-6 mb-8">
                  <Button
                    className=" h-12 text-base bg-[hsl(var(--sale))] hover:bg-[hsl(var(--sale))]/90 text-white rounded-full"
                    onClick={() => router.push("/checkout")}
                    disabled={hasOutOfStockItems || hasInvalidQuantityItems}
                  >
                    {(hasOutOfStockItems || hasInvalidQuantityItems) 
                      ? (hasInvalidQuantityItems 
                          ? "Không thể thanh toán (số lượng không hợp lệ)" 
                          : "Không thể thanh toán (có sản phẩm hết hàng)") 
                      : "Tiến hành thanh toán"}
                  </Button>
                </div>
              </div>

              {/* Right Column - Order Summary (30%) - Desktop Only */}
              <div className="hidden lg:block lg:col-span-4">
                <Card className="sticky top-24">
                  <CardContent className="p-6">
                    <h2 className="text-xl font-semibold mb-6">Tóm tắt đơn hàng</h2>

                    {/* Coupon Input */}
                    <div className="mb-6">
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <Input
                              placeholder="Nhập mã giảm giá"
                              className="flex-1 border-0 bg-transparent px-0 focus-visible:ring-0"
                            />
                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-none">
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Order Details */}
                    <div className="space-y-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Tạm tính:</span>
                        <span className="font-medium">{formatPrice(subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Phí vận chuyển:</span>
                        <span className="font-medium">Miễn phí</span>
                      </div>
                      <div className="border-t pt-4">
                        <div className="flex justify-between text-lg font-bold">
                          <span>Tổng cộng:</span>
                          <span>{formatPrice(subtotal)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Checkout Button */}
                    <Button
                      className="w-full mt-6 h-12 bg-[hsl(var(--sale))] hover:bg-[hsl(var(--sale))]/90 text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={() => router.push("/checkout")}
                      disabled={hasOutOfStockItems || hasInvalidQuantityItems}
                    >
                      {(hasOutOfStockItems || hasInvalidQuantityItems) 
                        ? (hasInvalidQuantityItems 
                            ? "Không thể thanh toán (số lượng không hợp lệ)" 
                            : "Không thể thanh toán (có sản phẩm hết hàng)") 
                        : "Tiến hành thanh toán"}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>

          </>
        )}
      </main>

      <div className="hidden md:block">
        <Footer />
      </div>
    </div>
  );
}

export default function CartPage() {
  return (
    <AuthGuard requiredRole="CUSTOMER">
      <CartContent />
    </AuthGuard>
  );
}
