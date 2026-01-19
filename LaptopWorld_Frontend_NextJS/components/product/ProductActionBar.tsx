"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Heart, ShoppingCart } from "lucide-react";
import type { ProductResponseDto } from "@/types/api";

interface ProductActionBarProps {
  product: ProductResponseDto;
  isInWishlist: boolean;
  onAddToCart: (productId: number, quantity: number) => void;
  onToggleWishlist: (productId: number, productName: string) => void;
}

const ProductActionBar = ({
  product,
  isInWishlist,
  onAddToCart,
  onToggleWishlist
}: ProductActionBarProps) => {
  const [quantity, setQuantity] = useState(1);
  
  // Get available quantity - prefer available_quantity over stock_quantity
  const availableQuantity = product.available_quantity !== undefined 
    ? product.available_quantity 
    : (product.stock_quantity ?? 0);
  const isOutOfStock = availableQuantity <= 0;
  
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-[60] bg-background border-t shadow-lg">
      <div className="container mx-auto px-4 py-3">
        {isOutOfStock ? (
          <div className="flex items-center justify-center py-2">
            <span className="text-lg font-semibold text-destructive">Hết hàng</span>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium">Số lượng:</span>
              <div className="flex items-center border rounded">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-1.5 hover:bg-primary hover:text-primary-foreground transition-colors text-sm"
                >
                  -
                </button>
                <span className="px-4 py-1.5 border-x min-w-[60px] text-center text-sm">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(availableQuantity, quantity + 1))}
                  className="px-3 py-1.5 hover:bg-primary hover:text-primary-foreground transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={quantity >= availableQuantity}
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                size="lg"
                onClick={() => onAddToCart(product.product_id, quantity)}
                className="flex-1 rounded-2xl bg-destructive hover:bg-destructive disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={quantity > availableQuantity}
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                Thêm vào giỏ
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="px-4"
                onClick={() => onToggleWishlist(product.product_id, product.product_name)}
              >
                <Heart className={`w-5 h-5 ${isInWishlist ? 'fill-red-500 text-red-500' : ''}`} />
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
export default ProductActionBar;