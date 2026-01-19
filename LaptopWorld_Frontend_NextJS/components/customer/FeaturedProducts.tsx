"use client";

import { useRouter } from "next/navigation";
import { useWishlist } from "@/contexts/WishlistContext";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductCard from "./ProductCard";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { productService } from "@/services/productService"; 
import { useEffect, useState } from "react";

const FeaturedProducts = () => {
    const router = useRouter();
    const { toggleWishlist, isInWishlist } = useWishlist();
    const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
    useEffect(() => {
        productService.getProductFeatured().then((products) => {
            console.log(products);
            setFeaturedProducts(products.data);
        });
    }, []);
    return (
        <section className="relative py-8 bg-muted/30 border-b overflow-hidden">
            {/* Decorative Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-background to-purple-500/5 pointer-events-none" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,hsl(250_70%_60%/0.08),transparent_50%)] pointer-events-none" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_70%,hsl(280_60%_60%/0.08),transparent_50%)] pointer-events-none" />

            {/* Animated Gradient Orbs */}
            <div className="absolute top-10 left-[10%] w-96 h-96 bg-gradient-to-br from-blue-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-10 right-[10%] w-96 h-96 bg-gradient-to-tl from-purple-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

            {/* Decorative Smartphone Icons */}
            <div className="absolute top-8 left-8 opacity-[0.03] pointer-events-none">
                <svg
                    width="120"
                    height="120"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="text-primary"
                >
                    <rect x="5" y="2" width="14" height="20" rx="2" />
                    <path d="M12 18h.01" />
                </svg>
            </div>
            <div className="absolute bottom-8 right-8 opacity-[0.03] pointer-events-none rotate-12">
                <svg
                    width="100"
                    height="100"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="text-accent"
                >
                    <rect x="5" y="2" width="14" height="20" rx="2" />
                    <path d="M12 18h.01" />
                </svg>
            </div>

            <div className="container mx-auto px-4 relative z-10">
            <div className="flex justify-center mb-8">
    <div className="relative inline-block">
        {/* Night Sky Badge */}
        <div className="relative bg-gradient-to-b from-indigo-950 via-blue-950 to-slate-900 text-white px-8 md:px-12 py-3 md:py-4 font-black text-xl md:text-2xl uppercase tracking-wider shadow-2xl rounded-xl overflow-hidden">
            {/* Twinkling stars background */}
            <div className="absolute inset-0">
                {/* Large stars */}
                <div className="absolute top-2 left-8 w-1 h-1 bg-yellow-200 rounded-full animate-pulse"></div>
                <div className="absolute top-4 right-12 w-1.5 h-1.5 bg-blue-200 rounded-full animate-pulse delay-150"></div>
                <div className="absolute bottom-3 left-16 w-1 h-1 bg-purple-200 rounded-full animate-pulse delay-300"></div>
                <div className="absolute top-6 right-6 w-1 h-1 bg-white rounded-full animate-pulse delay-500"></div>
                
                {/* Small stars */}
                <div className="absolute top-3 left-20 w-0.5 h-0.5 bg-white rounded-full animate-ping"></div>
                <div className="absolute bottom-4 right-16 w-0.5 h-0.5 bg-yellow-100 rounded-full animate-ping delay-200"></div>
                <div className="absolute top-5 left-32 w-0.5 h-0.5 bg-blue-100 rounded-full animate-ping delay-700"></div>
                
                {/* Shooting stars */}
                <div className="absolute top-2 -left-full w-12 h-0.5 bg-gradient-to-r from-transparent via-white to-transparent animate-shooting-star"></div>
                <div className="absolute bottom-4 -left-full w-16 h-0.5 bg-gradient-to-r from-transparent via-blue-300 to-transparent animate-shooting-star-delayed"></div>
            </div>

            {/* Moon glow effect */}
            <div className="absolute -top-4 -right-4 w-16 h-16 bg-yellow-200/20 rounded-full blur-2xl"></div>
            
            <span className="relative z-10 text-base drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]">
                Sản phẩm nổi bật
            </span>
            
            {/* Shimmer effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer rounded-xl"></div>
        </div>
        
        {/* Bottom tabs with night theme */}
        <div className="absolute -bottom-2 left-4 w-0 h-0 border-l-[16px] border-l-transparent border-t-[12px] border-t-indigo-950"></div>
        <div className="absolute -bottom-2 right-4 w-0 h-0 border-r-[16px] border-r-transparent border-t-[12px] border-t-indigo-950"></div>
    </div>
</div>
                <div className="relative">
                    <Swiper
                        modules={[Navigation]}
                        spaceBetween={20}
                        slidesPerView={2}
                        loop={true}
                        navigation={{
                            prevEl: ".swiper-button-prev-smartphones",
                            nextEl: ".swiper-button-next-smartphones",
                        }}
                        pagination={{
                            clickable: true,
                        }}
                        breakpoints={{
                            480: {
                                slidesPerView: 2,
                                spaceBetween: 16,
                            },
                            640: {
                                slidesPerView: 2,
                                spaceBetween: 16,
                            },
                            768: {
                                slidesPerView: 3,
                                spaceBetween: 20,
                            },
                            1024: {
                                slidesPerView: 4,
                                spaceBetween: 24,
                            },
                            1280: {
                                slidesPerView: 5,
                                spaceBetween: 24,
                            },
                        }}
                        className="pb-6"
                    >
                        {featuredProducts.map((product) => {
                            const productId = product.product_id ?? product.id;
                            const productName = product.product_name ?? product.name;
                            return (
                                <SwiperSlide key={productId} className="pb-6">
                                    <ProductCard 
                                        {...product}
                                        id={product.product_id}
                                        name={product.product_name}
                                        slug={product.slug}
                                        selling_price={product.selling_price}
                                        original_price={product.original_price}
                                        stock_quantity={product.stock_quantity}
                                        available_quantity={product.available_quantity}
                                        images={product.images}
                                        discount={product.discount}
                                        is_flash_sale={product.is_flash_sale}
                                        flash_sale_price={product.flash_sale_price}
                                        flash_sale_id={product.flash_sale_id}
                                        reviews={product.reviews}
                                        showAddToCart
                                        isInWishlist={isInWishlist(productId)}
                                        onAddToWishlist={() =>
                                            toggleWishlist(productId, productName)
                                        }
                                    />
                                </SwiperSlide>
                            );
                        })}
                    </Swiper>

                    <button className="swiper-button-prev-smartphones absolute left-0 top-1/2 z-10 flex h-14 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-r-full border border-border bg-background/80 backdrop-blur-sm transition-all duration-150 hover:bg-background md:h-16 md:w-9">
                        <ChevronLeft className="size-6 text-foreground md:size-7" />
                    </button>

                    <button className="swiper-button-next-smartphones absolute right-0 top-1/2 z-10 flex h-14 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-l-full border border-border bg-background/80 backdrop-blur-sm transition-all duration-150 hover:bg-background md:h-16 md:w-9">
                        <ChevronRight className="ml-0.5 size-6 text-foreground md:size-7" />
                    </button>
                </div>

                <div className="text-center mt-1">
                    <Button
                        onClick={() => router.push("/products?cat=laptop")}
                        variant="outline"
                        className="rounded-full"
                    >
                        Xem tất cả
                        <ArrowRight className="ml-2 w-4 h-4" />
                    </Button>
                </div>
            </div>
        </section>
    );
};

export default FeaturedProducts;
