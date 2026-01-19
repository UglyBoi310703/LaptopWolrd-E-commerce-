"use client";

import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import ProductCard from "../customer/ProductCard";
import { Button } from "../ui/button";
import { useRouter } from "next/navigation";
interface FeaturedMobileLayoutProps {
    title: string;
    products: any[];
    categorySlug: string;
    titleKey: string;
    isInWishlist: (id: number) => boolean;
    toggleWishlist: (id: number, name: string) => void;
}

const FeaturedMobileLayout = ({
    title,
    products,
    categorySlug,
    titleKey,
    isInWishlist,
    toggleWishlist,
}: FeaturedMobileLayoutProps) => {
    const router = useRouter();

    return (
        <div className="block md:hidden">
            {/* Banner hiển thị phía trên */}
       
    
                <div className="text-center mb-5">
                        <h2 className="text-2xl font-black uppercase tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-foreground via-primary to-foreground">
                            {title}
                        </h2>
                     <div className="h-1 w-40 bg-gradient-to-r from-transparent via-primary to-transparent rounded-full mt-1 mx-auto" />
                    </div>


            {/* Carousel sản phẩm */}
            <div className="relative px-4">
                <Swiper
                    modules={[Navigation]}
                    spaceBetween={12}
                    slidesPerView={2}
                    navigation={{
                        prevEl: `.prev-mobile-${titleKey}`,
                        nextEl: `.next-mobile-${titleKey}`,
                    }}
                    breakpoints={{
                        480: { slidesPerView: 2.5, spaceBetween: 16 },
                        640: { slidesPerView: 3, spaceBetween: 20 },
                    }}
                    className="pb-8 "
                >
                    {products.map((p) => (
                        <SwiperSlide className="pb-3" key={p.product_id}>
                            <ProductCard
                                key={p.product_id}
                                id={p.product_id}
                                name={p.product_name}
                                slug={p.slug}
                                selling_price={p.selling_price}
                                original_price={p.original_price}
                                stock_quantity={p.stock_quantity}
                                available_quantity={p.available_quantity}
                                image={p.images[0].image_url}
                                images={p.images}
                                discount={p.discount}
                                is_flash_sale={p.is_flash_sale}
                                flash_sale_price={p.flash_sale_price}
                                flash_sale_id={p.flash_sale_id}
                                reviews={p.reviews}
                                showAddToCart
                                isInWishlist={isInWishlist(p.product_id)}
                                onAddToWishlist={() => toggleWishlist(p.product_id, p.product_name)}
                            />
                        </SwiperSlide>
                    ))}
                </Swiper>

                {/* Nút điều hướng kiểu Shopee */}
                <button className={`prev-mobile-${titleKey} absolute left-0 top-1/2 z-10 flex h-12 w-7 -translate-y-1/2 items-center justify-center rounded-r-full bg-white/90 backdrop-blur-sm shadow-lg transition-all hover:bg-white`}>
                    <ChevronLeft className="size-6 text-gray-800" />
                </button>
                <button className={`next-mobile-${titleKey} absolute right-0 top-1/2 z-10 flex h-12 w-7 -translate-y-1/2 items-center justify-center rounded-l-full bg-white/90 backdrop-blur-sm shadow-lg transition-all hover:bg-white`}>
                    <ChevronRight className="size-6 text-gray-800" />
                </button>
            </div>

            <div className="text-center mt-3">
                <Button onClick={() => router.push(`/categories/${categorySlug}`)} variant="outline" className="rounded-full">
                    Xem tất cả <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
            </div>
        </div>
    );
};

export default FeaturedMobileLayout;
