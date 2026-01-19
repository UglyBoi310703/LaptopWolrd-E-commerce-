"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import { AuthGuard } from "@/components/AuthGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { MapPin, Plus, Loader2, ArrowLeft } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { userService } from "@/services/userService";
import { orderService } from "@/services/orderService";
import { paymentMethodService } from "@/services/paymentMethodService";
import { vnpayService } from "@/services/vnpayService";
import { AddressResponseDto } from "@/types/api";
import { PaymentMethodResponseDto, PaymentMethod } from "@/types/api";
import { toast } from "sonner";

function CheckoutContent() {
  const router = useRouter();
  const { cart, loading: cartLoading, refreshCart } = useCart();
  const { user } = useAuth();
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>("COD");
  const [addresses, setAddresses] = useState<AddressResponseDto[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [couponCode, setCouponCode] = useState("");

  // Fetch addresses and payment methods
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [addressesData, paymentMethodsData] = await Promise.all([
          userService.getAddresses(),
          paymentMethodService.getPaymentMethods({ is_active: true }),
        ]);

        setAddresses(addressesData.items || []);
        setPaymentMethods(paymentMethodsData);

        // Set default address
        const defaultAddress = addressesData.items?.find((addr) => addr.is_default);
        if (defaultAddress) {
          setSelectedAddressId(defaultAddress.address_id);
        } else if (addressesData.items?.length > 0) {
          setSelectedAddressId(addressesData.items[0].address_id);
        }
      } catch (error: any) {
        console.error("Error fetching data:", error);
        toast.error("Không thể tải dữ liệu thanh toán");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error("Vui lòng chọn địa chỉ giao hàng");
      return;
    }

    if (!cart || cart.items.length === 0) {
      toast.error("Giỏ hàng của bạn đang trống");
      return;
    }

    // Check for out of stock items or invalid quantity
    if (hasOutOfStockItems || hasInvalidQuantityItems) {
      if (hasInvalidQuantityItems) {
        const invalidItems = cart.items.filter(item => !isProductQuantityValid(item));
        const itemNames = invalidItems.map(item => item.product.product_name).join(", ");
        toast.error("Không thể đặt hàng", {
          description: `Số lượng của một số sản phẩm vượt quá số lượng có sẵn. Vui lòng điều chỉnh số lượng: ${itemNames}`,
          duration: 5000,
        });
      } else {
        const outOfStockItems = cart.items.filter(item => isProductOutOfStock(item));
        toast.error("Không thể đặt hàng", {
          description: `Có ${outOfStockItems.length} sản phẩm đã hết hàng. Vui lòng xóa các sản phẩm hết hàng khỏi giỏ hàng trước khi thanh toán.`,
          duration: 5000,
        });
      }
      return;
    }

    try {
      setSubmitting(true);

      // Get selected address
      const selectedAddress = addresses.find((addr) => addr.address_id === selectedAddressId);
      
      if (!selectedAddress) {
        toast.error("Không tìm thấy địa chỉ đã chọn");
        return;
      }

      // Create order
      const orderData = {
        recipient_name: selectedAddress.recipient_name || "",
        shipping_address: selectedAddress.detail_address || "",
        payment_method: selectedPaymentMethod,
        note: "",
        phone: selectedAddress.phone || null, // Use null instead of empty string
        ...(couponCode && { coupon_code: couponCode }),
      };

      const order = await orderService.createOrder(orderData);

      // If VNPay is selected, redirect to VNPay gateway
      if (selectedPaymentMethod === "VNPAY") {
        try {
        const paymentUrlResponse = await vnpayService.createPaymentUrl(
          order.order_id,
        );
          // Validate payment URL response
          if (!paymentUrlResponse?.paymentUrl) {
            throw new Error("Không nhận được payment URL từ server");
          }


          // Redirect to VNPay gateway
          // According to VNPAY_INTEGRATION.md: window.location.href = paymentUrl
          window.location.href = paymentUrlResponse.paymentUrl;
          return;
        } catch (paymentError: any) {
          console.error("Error creating VNPay payment URL:", paymentError);
          
          // Order was created but payment URL creation failed
          const errorMessage = paymentError?.message || 
            "Đơn hàng đã được tạo nhưng không thể tạo link thanh toán. Vui lòng thử lại hoặc liên hệ hỗ trợ.";
          
          toast.error(errorMessage, { 
            duration: 7000, // Longer duration for important errors
            description: "Đơn hàng #" + order.order_id + " đã được tạo. Bạn có thể xem chi tiết đơn hàng và thử thanh toán lại."
          });
          
          // Refresh cart to update UI (backend already cleared cart when order was created)
          try {
            await refreshCart();
          } catch (error) {
            console.error("Error refreshing cart:", error);
            // Don't block the redirect if cart refresh fails
          }
          
          // Redirect to order detail page so user can see the order
          router.push(`account/orders/${order.order_id}`);
          return;
        }
      }

      // For COD, redirect to order success page
      toast.success("Đặt hàng thành công!");
      
      // Refresh cart to update UI (backend already cleared cart when order was created)
      try {
        await refreshCart();
      } catch (error) {
        console.error("Error refreshing cart:", error);
        // Don't block the redirect if cart refresh fails
      }
      
      router.push(`account/orders/${order.order_id}`);
    } catch (error: any) {
      console.error("Error placing order:", error);
      console.error("Error details:", error?.errorDetails);
      
      // Extract error message from various possible locations
      let errorMessage = 
        error?.message || 
        error?.error?.message || 
        error?.errorDetails?.error?.message ||
        error?.errorDetails?.message ||
        "Không thể đặt hàng. Vui lòng thử lại.";
      
      // Add more context for 500 errors
      if (error?.statusCode === 500) {
        errorMessage += " (Lỗi server - vui lòng liên hệ hỗ trợ nếu lỗi tiếp tục xảy ra)";
      }
      
      toast.error(errorMessage, { 
        duration: 7000,
        description: error?.errorDetails ? "Chi tiết: " + JSON.stringify(error.errorDetails) : undefined
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getImageDisplayUrl = (url?: string): string => {
    if (!url) return "/placeholder.svg";
    if (url.startsWith("blob:")) return url;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") ||
      "http://localhost:5000";
    const cleanPath = url.startsWith("/") ? url.slice(1) : url;
    return `${baseUrl}/${cleanPath}`;
  };

  const getPaymentMethodIcon = (code: string) => {
    const method = paymentMethods.find((m) => m.code === code);
    return method?.icon_url ? getImageDisplayUrl(method.icon_url) : null;
  };

  // Get available quantity for a product
  const getAvailableQuantity = (item: any): number => {
    const availableQuantity = item.product?.available_quantity;
    if (availableQuantity !== undefined) {
      return availableQuantity;
    }
    // Fallback to stock_quantity if available_quantity is not provided
    return item.product?.stock_quantity ?? 0;
  };

  // Check if product is out of stock based on available_quantity
  const isProductOutOfStock = (item: any): boolean => {
    return getAvailableQuantity(item) <= 0;
  };

  // Check if product quantity is valid (quantity <= available_quantity)
  const isProductQuantityValid = (item: any): boolean => {
    const availableQuantity = getAvailableQuantity(item);
    return item.quantity <= availableQuantity && availableQuantity > 0;
  };

  // Check if cart has any out of stock items
  const hasOutOfStockItems = cart?.items?.some(item => isProductOutOfStock(item)) ?? false;
  
  // Check if cart has any items with invalid quantity
  const hasInvalidQuantityItems = cart?.items?.some(item => !isProductQuantityValid(item)) ?? false;

  if (cartLoading || loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Đang tải...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
          <div className="text-center py-16">
            <h1 className="text-2xl font-semibold mb-4">Giỏ hàng trống</h1>
            <p className="text-muted-foreground mb-6">
              Bạn chưa có sản phẩm nào trong giỏ hàng
            </p>
            <Button onClick={() => router.push("/")}>
              Tiếp tục mua sắm
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const subtotal = cart.total_price || 0;
  const shippingFee = 0; // Free shipping for now
  const total = subtotal + shippingFee;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
    
        <div className="flex items-center gap-2 mb-8">
          <button onClick={() => router.back()} className="hover:bg-red-500 hover:text-white p-2 rounded-lg transition-colors shrink-0">
            <ArrowLeft className="w-4 h-4" />
          </button>
       <div>
       <h1 className="text-3xl font-medium">Thông tin thanh toán</h1>
       </div>
        </div>
        <div className="grid lg:grid-cols-2 gap-12">
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-4">Địa chỉ giao hàng</h2>
              {addresses.length === 0 ? (
                <div className="border border-border rounded-lg p-6 text-center">
                  <p className="text-muted-foreground mb-4">
                    Bạn chưa có địa chỉ nào
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => router.push("/account/addresses")}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Thêm địa chỉ mới
                  </Button>
                </div>
              ) : (
                <>
                  <RadioGroup
                    value={selectedAddressId?.toString() || ""}
                    onValueChange={(value) => setSelectedAddressId(parseInt(value))}
                    className="space-y-3 max-h-[350px] overflow-y-auto"
                  >
                    {addresses.map((address) => (
                      <div
                        key={address.address_id}
                        className="border border-border rounded-lg p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <RadioGroupItem
                            value={address.address_id.toString()}
                            id={`address-${address.address_id}`}
                            className="mt-1"
                          />
                          <label
                            htmlFor={`address-${address.address_id}`}
                            className="flex-1 cursor-pointer"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-semibold text-sm">
                                {address.recipient_name}
                              </span>
                              {address.is_default && (
                                <span className="text-xs bg-[hsl(var(--sale))] text-primary-foreground px-2 py-1 rounded">
                                  Mặc định
                                </span>
                              )}
                            </div>
                            <div className="space-y-1 text-sm text-muted-foreground">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 flex-shrink-0" />
                                <span>{address.detail_address}</span>
                              </div>
                              <p className="ml-6">
                                {address.ward}, {address.district}, {address.province}
                              </p>
                              <p className="ml-6">Điện thoại: {address.phone}</p>
                            </div>
                          </label>
                        </div>
                      </div>
                    ))}
                  </RadioGroup>

                  <Button
                    variant="outline"
                    className="w-full mt-4 gap-2"
                    onClick={() => router.push("/account/addresses")}
                  >
                    <Plus className="w-4 h-4" />
                    Thêm địa chỉ mới
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {/* Order Summary */}
            <div>
              <h2 className="text-xl font-semibold mb-4">Đơn hàng của bạn</h2>
              
              {/* Out of Stock or Invalid Quantity Warning */}
              {(hasOutOfStockItems || hasInvalidQuantityItems) && (
                <div className="mb-4 p-4 bg-orange-50 dark:bg-orange-950 border border-orange-500 rounded-lg">
                  <p className="text-sm text-orange-800 dark:text-orange-200 font-medium mb-2">
                    {hasInvalidQuantityItems 
                      ? "⚠️ Cảnh báo: Số lượng sản phẩm không hợp lệ"
                      : "⚠️ Cảnh báo: Có sản phẩm đã hết hàng"}
                  </p>
                  <p className="text-xs text-orange-700 dark:text-orange-300">
                    {hasInvalidQuantityItems
                      ? "Số lượng của một số sản phẩm vượt quá số lượng có sẵn. Vui lòng quay lại giỏ hàng và điều chỉnh số lượng trước khi thanh toán."
                      : "Vui lòng quay lại giỏ hàng và xóa các sản phẩm hết hàng trước khi thanh toán."}
                  </p>
                </div>
              )}

              <div className="space-y-4 mb-6">
                {cart.items.map((item) => {
                  const price = item.product.flash_sale_price
                    ? parseFloat(item.product.flash_sale_price.toString())
                    : parseFloat(item.product.selling_price.toString());
                  const imageUrl =
                    item.product.images && item.product.images.length > 0
                      ? getImageDisplayUrl(item.product.images[0].image_url)
                      : "/placeholder.svg";
                  const isOutOfStock = isProductOutOfStock(item);

                  return (
                    <div
                      key={item.cart_item_id}
                      className={`flex items-center justify-between p-3 rounded-lg ${
                        (isOutOfStock || !isProductQuantityValid(item)) ? "bg-orange-50 dark:bg-orange-950 border border-orange-500" : ""
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={imageUrl}
                          alt={item.product.product_name}
                          className="w-16 h-16 object-contain rounded"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/placeholder.svg";
                          }}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{item.product.product_name}</span>
                            {isOutOfStock && (
                              <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded">
                                Hết hàng
                              </span>
                            )}
                            {!isProductQuantityValid(item) && !isOutOfStock && (
                              <span className="text-xs bg-orange-500 text-white px-2 py-0.5 rounded">
                                Số lượng vượt quá ({getAvailableQuantity(item)} có sẵn)
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Số lượng: {item.quantity}
                            {!isProductQuantityValid(item) && !isOutOfStock && (
                              <span className="text-orange-600 dark:text-orange-400 ml-1">
                                (Có sẵn: {getAvailableQuantity(item)})
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="font-medium">
                        {(price * item.quantity).toLocaleString("vi-VN")} đ
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-4 mb-6 border-t pt-4">
                <div className="flex justify-between pb-2">
                  <span>Tạm tính:</span>
                  <span>{subtotal.toLocaleString("vi-VN")} đ</span>
                </div>
                <div className="flex justify-between pb-2">
                  <span>Phí vận chuyển:</span>
                  <span>{shippingFee === 0 ? "Miễn phí" : `${(shippingFee as number).toLocaleString("vi-VN")} đ`}</span>
                </div>
                <div className="flex justify-between text-lg font-semibold border-t pt-4">
                  <span>Tổng cộng:</span>
                  <span className="text-[hsl(var(--sale))]">
                    {total.toLocaleString("vi-VN")} đ
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div>
              <h2 className="text-xl font-semibold mb-4">Phương thức thanh toán</h2>
              <RadioGroup
                value={selectedPaymentMethod}
                onValueChange={(value) =>
                  setSelectedPaymentMethod(value as PaymentMethod)
                }
                className="space-y-4 mb-6"
              >
                {paymentMethods
                  .filter((method) => method.is_active)
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((method) => {
                    const iconUrl = getPaymentMethodIcon(method.code);
                    return (
                      <div
                        key={method.payment_method_id}
                        className="flex items-center justify-between border border-border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <RadioGroupItem
                            value={method.code}
                            id={method.code}
                          />
                          <Label htmlFor={method.code} className="cursor-pointer flex items-center gap-3">
                            {iconUrl && (
                              <img
                                src={iconUrl}
                                alt={method.name}
                                className="h-6 object-contain"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = "none";
                                }}
                              />
                            )}
                            <span>{method.name}</span>
                          </Label>
                        </div>
                      </div>
                    );
                  })}
              </RadioGroup>
            </div>

            {/* Coupon Code */}
            <div>
              <Label htmlFor="coupon" className="mb-2 block">
                Mã giảm giá (tùy chọn)
              </Label>
              <div className="flex gap-4">
                <Input
                  id="coupon"
                  placeholder="Nhập mã giảm giá"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                />
                <Button variant="outline" type="button">
                  Áp dụng
                </Button>
              </div>
            </div>

            {/* Place Order Button */}
            <Button
              className="w-full"
              size="lg"
              style={{ backgroundColor: "rgba(223, 48, 48, 0.9)" }}
              onClick={handlePlaceOrder}
              disabled={submitting || !selectedAddressId || hasOutOfStockItems || hasInvalidQuantityItems}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Đang xử lý...
                </>
              ) : hasInvalidQuantityItems ? (
                "Không thể đặt hàng (số lượng không hợp lệ)"
              ) : hasOutOfStockItems ? (
                "Không thể đặt hàng (có sản phẩm hết hàng)"
              ) : (
                "Đặt hàng"
              )}
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <AuthGuard requiredRole="CUSTOMER">
      <CheckoutContent />
    </AuthGuard>
  );
}
