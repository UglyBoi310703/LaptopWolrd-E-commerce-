"use client";

import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import { AuthGuard } from "@/components/AuthGuard";
import ProductCard from "@/components/customer/ProductCard";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/contexts/WishlistContext";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { wishlistService } from "@/services/wishlistService";
import type { WishlistItemResponseDto } from "@/types/api";
import { useState, useEffect } from "react";

function WishlistContent() {
  const { wishlistIds, wishlistCount, loading, toggleWishlist, isInWishlist } = useWishlist();
  const [wishlistProducts, setWishlistProducts] = useState<WishlistItemResponseDto[]>([]);

  useEffect(() => {
    const fetchWishlistProducts = async () => {
      // Nếu không có sản phẩm yêu thích thì clear danh sách
      if (!wishlistIds.length) {
        setWishlistProducts([]);
        return;
      }

      try {
        const wishlist = await wishlistService.getWishlist();
        console.log(wishlist);
        setWishlistProducts(wishlist.data);
      } catch (error) {
        console.error("Error fetching wishlist products:", error);
      }
    };

    fetchWishlistProducts();
  }, [wishlistIds.length]);

  return (
    <div className="min-h-screen flex flex-col pt-14 md:pt-16">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-medium">
            Yêu thích ({wishlistCount})
          </h1>
          <Button variant="outline" suppressHydrationWarning>Chuyển tất cả vào giỏ</Button>
        </div>

        {loading ? (
          <p>Đang tải danh sách yêu thích...</p>
        ) : wishlistProducts?.length > 0 ? (
          <div className="mb-16 relative">
            <Swiper
              modules={[Navigation]}
              navigation={{
                nextEl: ".wishlist-button-next",
                prevEl: ".wishlist-button-prev",
              }}
              loop={false}
              breakpoints={{
                320: {
                  slidesPerView: 1.5,
                  spaceBetween: 16,
                },
                640: {
                  slidesPerView: 2,
                  spaceBetween: 16,
                },
                1024: {
                  slidesPerView: 3,
                  spaceBetween: 24,
                },
                1280: {
                  slidesPerView: 5,
                  spaceBetween: 24,
                },
              }}
              className="wishlist-swiper"
            >
              {wishlistProducts?.map((item: WishlistItemResponseDto) => (
                <SwiperSlide key={item.product.product_id}>
                  <ProductCard
                    {...item.product}
                    showAddToCart
                    isInWishlist={isInWishlist(item.product.product_id)}
                    onAddToWishlist={() =>
                      toggleWishlist(item.product.product_id, item.product.product_name)
                    }
                  />
                </SwiperSlide>
              ))}
            </Swiper>

            {/* Custom Navigation Buttons */}
            <button className="wishlist-button-prev absolute left-0 top-1/2 z-10 flex h-14 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-r-full border border-border bg-background/80 backdrop-blur-sm transition-all duration-150 hover:bg-background md:h-16 md:w-9" suppressHydrationWarning>
              <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
            </button>

            <button className="wishlist-button-next absolute right-0 top-1/2 z-10 flex h-14 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-l-full border border-border bg-background/80 backdrop-blur-sm transition-all duration-150 hover:bg-background md:h-16 md:w-9" suppressHydrationWarning>
              <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 mb-16">
            <h2 className="text-2xl font-semibold text-gray-700 mb-2">Danh sách yêu thích trống</h2>
            <p className="text-gray-500 text-center max-w-md mb-6">
              Bạn chưa thêm sản phẩm nào vào danh sách yêu thích. Hãy khám phá các sản phẩm tuyệt vời của chúng tôi!
            </p>
            <Button onClick={() => window.location.href = "/categories"} className="bg-red-600 hover:bg-red-700" suppressHydrationWarning>
              Khám phá sản phẩm
            </Button>
          </div>
        )}
      </main>
      <Footer />

    </div>
  );
}

export default function WishlistPage() {
  return (
    <AuthGuard requiredRole="CUSTOMER">
      <WishlistContent />
    </AuthGuard>
  );
}
