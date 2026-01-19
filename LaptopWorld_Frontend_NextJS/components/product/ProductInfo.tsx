"use client";

import { useState, useEffect } from "react";
import { Star, Heart, Truck, ShieldCheck, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ProductResponseDto } from "@/types/api";
import { flashSaleService } from "@/services/flashSaleService";
import type { FlashSaleResponseDto } from "@/types/api";

interface ProductInfoProps {
  product: ProductResponseDto;
  onAddToCart: (quantity: number) => void;
  onBuyNow: () => void;
  onToggleWishlist: () => void;
  isInWishlist: boolean;
}

const ProductInfo = ({
  product,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  isInWishlist,
}: ProductInfoProps) => {
  const [quantity, setQuantity] = useState(1);
  const [flashSale, setFlashSale] = useState<FlashSaleResponseDto | null>(null);
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);
  
  const reviews = Array.isArray(product.reviews) ? product.reviews : [];
  const rating = product.rating ?? reviews.reduce((sum, review) => sum + (review?.rating ?? 0), 0) / reviews.length;
  
  // Get available quantity - prefer available_quantity over stock_quantity
  const availableQuantity = product.available_quantity !== undefined 
    ? product.available_quantity 
    : (product.stock_quantity ?? 0);
  const isOutOfStock = availableQuantity <= 0;
  const isFlashSale = product.is_flash_sale && product.flash_sale_price && product.flash_sale_id;
  
  // Debug log
  useEffect(() => {
    if (product.is_flash_sale) {
      console.log("Product Flash Sale Info:", {
        is_flash_sale: product.is_flash_sale,
        flash_sale_price: product.flash_sale_price,
        flash_sale_id: product.flash_sale_id,
        isFlashSale,
      });
    }
  }, [product.is_flash_sale, product.flash_sale_price, product.flash_sale_id, isFlashSale]);

  // Fetch Flash Sale details for countdown
  useEffect(() => {
    if (isFlashSale && product.flash_sale_id) {
      const fetchFlashSale = async () => {
        try {
          // Try to get Flash Sale by ID first
          const response = await flashSaleService.getFlashSaleById(product.flash_sale_id!);
          console.log("Flash Sale Response:", response);
          
          // Handle different response structures
          let saleData: any = null;
          if (response?.data?.data) {
            // Structure: { data: { data: {...} } }
            saleData = response.data.data;
          } else if (response?.data) {
            // Structure: { data: {...} }
            saleData = response.data;
          } else if (response) {
            // Direct response
            saleData = response;
          }
          
          console.log("Flash Sale Data:", saleData);
          
          if (saleData && saleData.end_time) {
            setFlashSale(saleData);
            return;
          }
          
          // Fallback: Try to get from ongoing flash sales
          console.log("Trying to get from ongoing flash sales...");
          const ongoingResponse = await flashSaleService.getOngoingFlashSales();
          const ongoingData = ongoingResponse?.data || ongoingResponse;
          const flashSales = Array.isArray(ongoingData) ? ongoingData : (ongoingData?.data || []);
          
          const foundSale = flashSales.find((sale: any) => 
            sale.flash_sale_id === product.flash_sale_id || 
            sale.id === product.flash_sale_id
          );
          
          if (foundSale && foundSale.end_time) {
            console.log("Found Flash Sale from ongoing list:", foundSale);
            setFlashSale(foundSale);
          } else {
            console.warn("Flash Sale not found in ongoing list");
          }
        } catch (error) {
          console.error("Failed to fetch flash sale details:", error);
        }
      };
      fetchFlashSale();
    }
  }, [isFlashSale, product.flash_sale_id]);

  // Countdown timer
  useEffect(() => {
    if (!flashSale?.end_time) return;

    const updateCountdown = () => {
      const now = new Date().getTime();
      const endTime = new Date(flashSale.end_time).getTime();
      const difference = endTime - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        setTimeLeft({ days, hours, minutes, seconds });
      } else {
        setTimeLeft(null);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [flashSale?.end_time]);
  
  return <div className="space-y-6">
      {/* Product Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold mb-2 md:mb-4">{product.product_name}</h1>
        
        {/* Rating & Stock */}
        <div className="flex flex-wrap items-center gap-3 md:gap-4 mb-3 md:mb-4">
          <div className="flex items-center gap-2">
            <div className="flex">
              {[...Array(5)].map((_, i) => <Star key={i} className={`w-4 h-4 md:w-5 md:h-5 ${i < Math.round(rating) ? "text-yellow-400 fill-yellow-400" : "text-gray-300"}`} />)}
            </div>
            <span className="text-sm text-muted-foreground">
              ({reviews.length} Đánh giá)
            </span>
          </div>
          <span className={`text-sm ${isOutOfStock ? "text-destructive" : "text-success"}`}>
            {isOutOfStock ? "Hết hàng" : "Còn hàng"}
          </span>
        </div>
        
        {/* Price */}
        <div className="space-y-3 mb-4 md:mb-6">
          {isFlashSale && product.flash_sale_price ? (
            <>
              <div className="flex items-baseline gap-3 md:gap-4">
                <span className="text-2xl md:text-3xl font-semibold text-destructive">
                  {new Intl.NumberFormat('vi-VN', {
                    style: 'currency',
                    currency: 'VND'
                  }).format(product.flash_sale_price)}
                </span>
                <span className="text-lg md:text-xl text-muted-foreground line-through">
                  {new Intl.NumberFormat('vi-VN', {
                    style: 'currency',
                    currency: 'VND'
                  }).format(product.selling_price)}
                </span>
                <Badge variant="destructive" className="text-xs md:text-sm">
                  Flash Sale
                </Badge>
              </div>
              {(timeLeft || flashSale?.end_time) && (
                <div className="flex items-center gap-2 text-sm md:text-base">
                  <Clock className="w-4 h-4 md:w-5 md:h-5 text-destructive" />
                  <span className="text-muted-foreground">Kết thúc sau:</span>
                  {timeLeft ? (
                    <div className="flex items-center gap-1 md:gap-2 font-semibold text-destructive">
                      {timeLeft.days > 0 && (
                        <span className="bg-destructive/10 px-2 py-1 rounded">
                          {timeLeft.days}d
                        </span>
                      )}
                      <span className="bg-destructive/10 px-2 py-1 rounded">
                        {String(timeLeft.hours).padStart(2, '0')}h
                      </span>
                      <span className="bg-destructive/10 px-2 py-1 rounded">
                        {String(timeLeft.minutes).padStart(2, '0')}m
                      </span>
                      <span className="bg-destructive/10 px-2 py-1 rounded">
                        {String(timeLeft.seconds).padStart(2, '0')}s
                      </span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-xs">Đang tải...</span>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="flex items-baseline gap-3 md:gap-4">
              <span className="text-2xl md:text-3xl font-semibold text-destructive">
                {new Intl.NumberFormat('vi-VN', {
                  style: 'currency',
                  currency: 'VND'
                }).format(product.selling_price)}
              </span>
              {product.original_price && product.original_price > product.selling_price && (
                <span className="text-lg md:text-xl text-muted-foreground line-through">
                  {new Intl.NumberFormat('vi-VN', {
                    style: 'currency',
                    currency: 'VND'
                  }).format(product.original_price)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
        {product.short_description}
      </p>

      {/* Quantity & Actions (Desktop & Tablet) */}
      <div className="hidden md:block border-t pt-6 space-y-6">
        {isOutOfStock ? (
          <div className="flex items-center justify-center py-4">
            <span className="text-lg font-semibold text-destructive">Hết hàng</span>
          </div>
        ) : (
          <div className="flex gap-4">
            <div className="flex items-center border rounded">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-4 py-2 hover:bg-primary hover:text-primary-foreground transition-colors">
                -
              </button>
              <span className="px-6 py-2 border-x min-w-[80px] text-center">{quantity}</span>
              <button 
                onClick={() => setQuantity(Math.min(availableQuantity, quantity + 1))} 
                className="px-4 py-2 hover:bg-primary hover:text-primary-foreground transition-colors"
                disabled={quantity >= availableQuantity}
              >
                +
              </button>
            </div>
            <Button 
              size="lg" 
              onClick={() => onAddToCart(quantity)} 
              className="flex-1 bg-destructive hover:bg-destructive"
              disabled={quantity > availableQuantity}
            >
              Thêm vào giỏ
            </Button>
            <Button variant="outline" size="lg" className="px-4 hover:bg-background hover:text-foreground" onClick={onToggleWishlist}>
              <Heart className={`w-5 h-5 ${isInWishlist ? 'fill-red-500 text-red-500' : ''}`} />
            </Button>
          </div>
        )}
      </div>

      {/* Delivery Info */}
      <div className="border rounded-lg divide-y">
        <div className="p-3 md:p-4 flex gap-3 md:gap-4">
          <Truck className="w-5 h-5 md:w-6 md:h-6 flex-shrink-0" />
          <div>
            <h4 className="font-medium mb-1 text-sm md:text-base">Giao hàng miễn phí</h4>
            <p className="text-xs md:text-sm text-muted-foreground">
              Giao hàng nhanh chóng, miễn phí vận chuyển toàn quốc
            </p>
          </div>
        </div>
        <div className="p-3 md:p-4 flex gap-3 md:gap-4">
          <ShieldCheck className="w-5 h-5 md:w-6 md:h-6 flex-shrink-0" />
          <div>
            <h4 className="font-medium mb-1 text-sm md:text-base">Cam kết chính hãng</h4>
            <p className="text-xs md:text-sm text-muted-foreground">
              100% sản phẩm chính hãng, uy tín, chất lượng.
            </p>
          </div>
        </div>
      </div>
    </div>;
};
export default ProductInfo;