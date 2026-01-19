"use client";

import { Heart, Eye, ShoppingCart, Flame, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { cn } from "@/lib/utils";
import { ReviewResponseDto } from "@/types/api";


interface ProductCardProps {
  // Support both API format and legacy format
  product_id?: number;
  id?: number;
  product_name?: string;
  name?: string;
  slug?: string;
  selling_price?: number;
  original_price?: number;
  reviews?: ReviewResponseDto[] | number; // Can be count or array of reviews
  images?: Array<{ image_url: string; is_primary?: boolean }>;
  image?: string;
  discount?: number;
  is_featured?: boolean;
  onAddToCart?: () => void;
  onAddToWishlist?: () => void;
  showAddToCart?: boolean;
  isInWishlist?: boolean;
  flashSale?: boolean;
  sold_count?: number;
  soldCount?: number;
  stock_quantity?: number;
  totalStock?: number;
  available_quantity?: number; // Số lượng có sẵn (nếu = 0 thì hết hàng)
  created_at?: string;
  is_flash_sale?: boolean;
  flash_sale_price?: number;
  flash_sale_id?: number;
}

const ProductCard = (props: ProductCardProps) => {
  const router = useRouter();

  // Map API response to internal format
  const id = props.product_id ?? props.id ?? 0;
  const name = props.product_name ?? props.name ?? "";
  const slug = props.slug;
  const sellingPrice = props.selling_price ?? 0;
  const originalPrice = props.original_price ?? 0;
  const reviewList = Array.isArray(props.reviews) ? props.reviews : [];
  const reviewsCount = reviewList.length || (typeof props.reviews === "number" ? props.reviews : 0);
  const rating = (() => {
    if (typeof props.reviews === "number" && props.reviews > 0) return props.reviews;
    if (!reviewList.length) return 0;
    const total = reviewList.reduce(
      (sum: number, review: ReviewResponseDto) => sum + (review?.rating ?? 0),
      0
    );
    return total / reviewList.length;
  })();
  const safeRating = Number.isFinite(rating) && rating > 0 ? rating : 0;
  const soldCount = props.sold_count ?? props.soldCount ?? 0;
  const totalStock = props.stock_quantity ?? props.totalStock ?? 20;
  // Kiểm tra available_quantity: nếu = 0 thì hết hàng
  const availableQuantity = props.available_quantity;
  const isOutOfStock = availableQuantity !== undefined 
    ? availableQuantity === 0
    : totalStock <= 0;
  
  // Check if product is in flash sale
  // Consider product to be in flash sale if any flash sale indicator or price is present
  const isFlashSale = props.flashSale ?? props.is_flash_sale ?? props.flash_sale_price !== undefined;
  const flashSalePrice = props.flash_sale_price;
  
  // Determine display price: flash sale price if available, otherwise selling price
  const displayPrice = (isFlashSale && flashSalePrice && flashSalePrice > 0) 
    ? flashSalePrice 
    : sellingPrice;
  
  // Original price for comparison (use original_price if available, otherwise selling_price)
  // Note: For flash sale strikethrough, we must use original_price only (no fallback)
  const basePrice = originalPrice > 0 ? originalPrice : sellingPrice;
  
  // Get image from images array (primary first, then first image)
  const getImageUrl = () => {
    if (props.image) return props.image;
    if (props.images && props.images.length > 0) {
      const primaryImage = props.images.find(img => img.is_primary);
      return primaryImage?.image_url ?? props.images[0].image_url ?? "";
    }
    return "";
  };
  const image = getImageUrl();


  // Calculate discount if not provided
  const calculateDiscount = () => {
    if (props.discount !== undefined) return props.discount;
    // For flash sale, calculate discount from original_price if available, otherwise selling_price
    if (isFlashSale && flashSalePrice) {
      const comparePrice = originalPrice > 0 ? originalPrice : sellingPrice;
      if (comparePrice > flashSalePrice) {
        return Math.round(((comparePrice - flashSalePrice) / comparePrice) * 100);
      }
    }
    // For regular discount, calculate from original_price vs selling_price
    if (originalPrice > 0 && originalPrice > sellingPrice) {
      return Math.round(((originalPrice - sellingPrice) / originalPrice) * 100);
    }
    return undefined;
  };
  const discount = calculateDiscount();

  // Check if product is new (created within last 30 days)
  const is_featured = props.is_featured ?? (props.created_at 
    ? (Date.now() - new Date(props.created_at).getTime()) < 30 * 24 * 60 * 60 * 1000
    : false);

  const onAddToCart = props.onAddToCart;
  const onAddToWishlist = props.onAddToWishlist;
  const showAddToCart = props.showAddToCart ?? false;
  const isInWishlist = props.isInWishlist ?? false;

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  };
  return <div className="group relative bg-white rounded-2xl overflow-hidden cursor-pointer border-2 border-border/40 shadow-lg hover:shadow-2xl transition-shadow duration-200" onClick={() => router.push(`/products/${slug}`)}>
    {/* Image Container */}
    <div className="relative aspect-square bg-secondary/50 p-6 flex items-center justify-center overflow-hidden">
      {image ? (
        <img src={image} alt={name} className="max-w-full max-h-full group-hover:scale-105 transition-transform duration-200 ease-out object-contain pointer-events-none will-change-transform" />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
          <span className="text-sm">Không có hình ảnh</span>
        </div>
      )}

      {/* Out of Stock Badge - Priority display */}
      {isOutOfStock ? (
        <Badge className="absolute top-3 left-3 bg-red-500 text-white hover:bg-red-600 z-10">
          <span className="text-xs">Hết hàng</span>
        </Badge>
      ) : (
        <>
          {/* Flash Sale Badge with discount */}
          {isFlashSale && discount && (
            <Badge className="absolute top-3 left-3 bg-[hsl(var(--sale))] text-white hover:bg-[hsl(var(--sale))] flex items-center gap-1">
              <Flame className="w-3 h-3" />
              -{discount}%
            </Badge>
          )}

          {/* Flash Sale Badge without discount */}
          {isFlashSale && !discount && (
            <Badge className="absolute top-3 left-3 bg-[hsl(var(--sale))] text-white hover:bg-[hsl(var(--sale))] flex items-center gap-1">
              <Flame className="w-3 h-3" />
              FLASH SALE
            </Badge>
          )}

          {/* Discount Badge - Show if not flash sale */}
          {!isFlashSale && discount && (
            <Badge className="absolute top-3 left-3 bg-[hsl(var(--sale))] text-white hover:bg-[hsl(var(--sale))]">
              -{discount}%
            </Badge>
          )}
        </>
      )}

    
      {/* Action Buttons */}
      <div className="absolute top-3 right-3 flex flex-col gap-2 z-20">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button onClick={e => {
                e.stopPropagation();
                onAddToWishlist?.();
              }} className={cn("w-8 h-8 bg-white rounded-full flex items-center justify-center transition-colors", isInWishlist ? "hover:bg-gray-100" : "hover:bg-[hsl(var(--sale))] hover:text-white")}>
                <Heart className={cn("w-4 h-4 transition-colors", isInWishlist && "fill-[hsl(var(--sale))] text-[hsl(var(--sale))]")} />
              </button>
            </TooltipTrigger>
            <TooltipContent sideOffset={6} className="z-[100]">
              <p className="z-[100]">{isInWishlist ? "Bỏ thích" : "Yêu thích"}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <button onClick={e => {
          e.stopPropagation();
          router.push(`/products/${slug}`);
        }} className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-[hsl(var(--sale))] hover:text-white transition-colors">
          <Eye className="w-4 h-4" />
        </button>
      </div>

      {/* Add to Cart Button - Shows on hover */}
     
    </div>

    {/* Product Info */}
    <div className="p-3 bg-white">
      <h3 className="font-medium text-sm mb-1.5 line-clamp-2 min-h-[2.5rem]">{name}</h3>

      <div className="flex items-center flex-wrap gap-2 mb-1.5 min-h-[1.5rem]">
        <span 
          className={cn("font-semibold text-sm", isFlashSale ? "text-[hsl(var(--sale))]" : "text-primary")}
          suppressHydrationWarning
        >
          {formatPrice(displayPrice)}
        </span>
        {/* Show original price when there's a discount or flash sale */}
        {/* For flash sale: must show original_price (not basePrice fallback) */}
        {((isFlashSale && originalPrice > 0 && originalPrice > displayPrice) || (!isFlashSale && originalPrice > 0 && originalPrice > sellingPrice)) && (
          <span 
            className="text-muted-foreground line-through text-xs"
            suppressHydrationWarning
          >
            {formatPrice(originalPrice)}
          </span>
        )}
      </div>

      {/* Rating */}
      <div className="flex items-center gap-1.5">
        <div className="flex">
          {[...Array(5)].map((_, i) => {
            const value = i + 1;
            const isActive = value <= Math.round(safeRating);
            return (
              <Star
                key={value}
                className={cn(
                  "w-3.5 h-3.5",
                  isActive ? "text-yellow-400" : "text-gray-300"
                )}
                fill={isActive ? "currentColor" : "none"}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            );
          })}
        </div>
        <span className="text-xs text-muted-foreground">({reviewsCount})</span>
      </div>

   
    </div>
  </div>
};
export default ProductCard;