"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useIsMobile } from "@/hooks/use-mobile";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import ProductCard from "@/components/customer/ProductCard";
import ProductImageGallery from "@/components/product/ProductImageGallery";
import ProductInfo from "@/components/product/ProductInfo";
import ProductTabs from "@/components/product/ProductTabs";
import ProductActionBar from "@/components/product/ProductActionBar";
import ProductGiftWarranty from "@/components/product/ProductGiftWarranty";
import { useWishlist } from "@/contexts/WishlistContext";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import { productService } from "@/services/productService";
import type { ProductResponseDto } from "@/types/api";
import { cartService } from "@/services/cartService";
import ProductReviews from "@/components/product/ProductReviews";

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = React.use(params);
  const router = useRouter();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const isMobile = useIsMobile();
  const { isLoggedIn, user } = useAuth();
  const { refreshCart } = useCart();
  const [product, setProduct] = useState<ProductResponseDto | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ProductResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewSummary, setReviewSummary] = useState<{ count: number; average: number }>({
    count: 0,
    average: 0,
  });

  // Fetch product by slug (fallback to search) and then related products
  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      setLoading(true);
      try {
        // Try to fetch detail directly
        let detail: ProductResponseDto | null = null;
        try {
          detail = await productService.getProductBySlug(slug);
        } catch {
          // fallback: search by slug keyword
          const list = await productService.getProducts({ search: slug, limit: 1, page: 1 });
          const items = Array.isArray(list?.items) ? list.items : Array.isArray(list?.data) ? list.data : [];
          detail = items[0] ?? null;
        }

        if (!isMounted) return;
        if (detail) {
          setProduct(detail);
          setReviewSummary({
            count: Array.isArray(detail.reviews) ? detail.reviews.length : 0,
            average: typeof detail.rating === "number" ? detail.rating : 0,
          });
          // fetch related by category id
          if (detail.category?.category_id) {
            const related = await productService.getProducts({
              category_id: detail.category.category_id,
              limit: 8,
              page: 1,
            });
            if (!isMounted) return;
            const relatedItems = Array.isArray(related?.items)
              ? related.items
              : Array.isArray(related?.data)
                ? related.data
                : [];
            setRelatedProducts(
              relatedItems.filter((p: ProductResponseDto) => p.product_id !== detail!.product_id).slice(0, 8)
            );
          }
        }
      } catch (error) {
        console.error("Failed to load product", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  const handleBuyNow = () => {
    toast.success("Chuyển đến trang thanh toán");
    router.push("/checkout");
  };

  const handleToggleWishlist = async () => {
    if (!product) return;
    if (!isLoggedIn) {
      toast.warning("Vui lòng đăng nhập để thêm vào yêu thích");
      return;
    }
    await toggleWishlist(product.product_id, product.product_name);
  };

  const handleAddToCart = async (quantity: number) => {
    if (!product) return;
    if (!isLoggedIn) {
      toast.warning("Vui lòng đăng nhập để thêm vào giỏ hàng");
      return;
    }
    
    // Validate quantity against available_quantity
    const availableQuantity = product.available_quantity !== undefined 
      ? product.available_quantity 
      : (product.stock_quantity ?? 0);
    
    if (quantity > availableQuantity) {
      toast.error("Số lượng không hợp lệ", {
        description: `Sản phẩm chỉ còn ${availableQuantity} sản phẩm có sẵn`,
      });
      return;
    }
    
    if (availableQuantity <= 0) {
      toast.error("Sản phẩm đã hết hàng");
      return;
    }
    
    try {
      await cartService.addToCart(product.product_id, quantity);
      await refreshCart();
      toast.success("Đã thêm sản phẩm vào giỏ hàng", {
        description: product.product_name,
      });
    } catch (error: any) {
      toast.error("Không thể thêm vào giỏ hàng", {
        description: error?.message,
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Đang tải sản phẩm...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Không tìm thấy sản phẩm</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-4 md:py-8 pb-32 md:pb-8 mt-14 md:mt-16">

        {/* Layout: Image 4/12, Info 5/12, Gift/Warranty 3/12 */}
        <div className="grid md:grid-cols-12 gap-6 md:gap-8 lg:gap-4 mb-6 md:mb-8">
          <div className="md:col-span-4">
            <ProductImageGallery product={product} />
          </div>
          <div className="md:col-span-5">
            <ProductInfo
              product={product}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              onToggleWishlist={handleToggleWishlist}
              isInWishlist={isInWishlist(product.product_id)}
            />
          </div>
          <div className="md:col-span-3">
            <ProductGiftWarranty />
          </div>
        </div>

        <div className="mb-12 md:mb-16">
          <ProductTabs
            product={product}
            isMobile={isMobile}
            reviewCount={reviewSummary.count}
            reviewsContent={
              <ProductReviews
                productId={product.product_id}
                productName={product.product_name}
                isLoggedIn={isLoggedIn}
                currentUserId={user?.user_id as number}
                onSummaryChange={(summary) => setReviewSummary(summary)}
                enableSubmit={false}
              />
            }
          />
        </div>

     

        <section>
          <div className="flex items-center gap-4 mb-6">
            <div className="w-5 h-8 md:h-10 rounded bg-destructive"></div>
            <h2 className="text-primary font-semibold text-base md:text-lg">Sản phẩm liên quan</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {relatedProducts.map((relatedProduct) => (
              <ProductCard
                key={relatedProduct.product_id}
                {...relatedProduct}
                isInWishlist={isInWishlist(relatedProduct.product_id)}
                onAddToWishlist={() =>
                  toggleWishlist(relatedProduct.product_id, relatedProduct.product_name)
                }
              />
            ))}
          </div>
        </section>
      </main>

      <ProductActionBar
        product={product}
        isInWishlist={isInWishlist(product.product_id)}
        onAddToCart={(productId, qty) => handleAddToCart(qty)}
        onToggleWishlist={(productId, productName) => {
          if (!isLoggedIn) {
            toast.warning("Vui lòng đăng nhập để thêm vào yêu thích");
            return;
          }
          toggleWishlist(productId, productName);
        }}
      />

      <Footer />
    </div>
  );
}