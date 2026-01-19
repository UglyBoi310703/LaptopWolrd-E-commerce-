"use client";

import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import ProductCard from "../customer/ProductCard";
import { Button } from "../ui/button";
import { useRouter } from "next/navigation";


interface FeaturedTabletLayoutProps {
    title: string;
    products: any[];
    categorySlug: string;
    titleKey: string;
    isInWishlist: (id: number) => boolean;
    toggleWishlist: (id: number, name: string) => void;
}

const FeaturedTabletLayout = ({
    title,
    products,
    categorySlug,
    titleKey,
    isInWishlist,
    toggleWishlist,
}: FeaturedTabletLayoutProps) => {
    const router = useRouter();


    return (
        <div className="hidden md:block lg:hidden">
            <div className="text-center mb-4">
                <h2 className="text-2xl font-black uppercase tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-foreground via-primary to-foreground">
                    {title}
                </h2>
                <div className="h-1 w-40 bg-gradient-to-r from-transparent via-primary to-transparent rounded-full mt-1 mx-auto" />
            </div>
            <div className="grid grid-cols-1  items-start">
                <div >
                    <div className="relative">
                        <Swiper
                            modules={[Navigation]}
                            spaceBetween={20}
                            slidesPerView={1}
                            navigation={{
                                prevEl: `.prev-${titleKey}`,
                                nextEl: `.next-${titleKey}`,
                            }}
                            className="pb-5 px-4"
                        >
                            {Array(Math.ceil(products.length / 8))
                                .fill(null)
                                .map((_, idx) => {
                                    const start = idx * 8;
                                    const group = products.slice(start, start + 8);
                                    return (
                                        <SwiperSlide key={idx}>
                                            <div className="grid grid-cols-3 gap-4">
                                                {group.map((p) => (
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
                                                ))}
                                                {group.length < 8 &&
                                                    Array(8 - group.length)
                                                        .fill(null)
                                                        .map((_, i) => <div key={i} className="opacity-0 pointer-events-none" />)}
                                            </div>
                                        </SwiperSlide>
                                    );
                                })}
                        </Swiper>

                        <button className={`prev-${titleKey} absolute left-0 top-1/2 -translate-y-[90%] z-30 h-16 w-9 flex items-center justify-center rounded-r-full bg-white/90 backdrop-blur shadow-lg hover:bg-white transition`}>
                            <ChevronLeft className="size-7" />
                        </button>
                        <button className={`next-${titleKey} absolute right-0 top-1/2 -translate-y-[90%] z-30 h-16 w-9 flex items-center justify-center rounded-l-full bg-white/90 backdrop-blur shadow-lg hover:bg-white transition`}>
                            <ChevronRight className="size-7" />
                        </button>
                        <div className="text-center">
                            <Button onClick={() => router.push(`/categories/${categorySlug}`)} variant="outline" className="rounded-full">
                                Xem tất cả <ArrowRight className="ml-2 w-5 h-5" />
                            </Button>
                        </div>
                    </div>


                </div>
            </div>
        </div>
    );
};

export default FeaturedTabletLayout;
