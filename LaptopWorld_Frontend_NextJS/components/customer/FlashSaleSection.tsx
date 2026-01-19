"use client";

import { useEffect, useMemo, useState } from "react";
import { useWishlist } from "@/contexts/WishlistContext";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "./ProductCard";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { flashSaleService } from "@/services/flashSaleService";

type FlashSaleProductsBySlot = Record<string, any[]>;

type SlotTimes = Record<string, string | null>;

const INITIAL_SLOT_TIMES: SlotTimes = {};

interface FlashSaleSectionProps {
    products?: any[];
    // Structured products by status and slot name
    ongoingProducts?: FlashSaleProductsBySlot;
    upcomingProducts?: FlashSaleProductsBySlot;
}

const FlashSaleSection = ({ 
    products, 
    ongoingProducts, 
    upcomingProducts 
}: FlashSaleSectionProps) => {
    const { toggleWishlist, isInWishlist } = useWishlist();
    const [mainTab, setMainTab] = useState<"ongoing" | "upcoming">("ongoing");
    const [subTab, setSubTab] = useState<string>("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    
    // Default products structure if only products prop is provided
    const defaultOngoing: FlashSaleProductsBySlot = useMemo(() => {
        // Only use products prop if explicitly provided via ongoingProducts
        // Otherwise, start empty and wait for API data
        if (ongoingProducts) return ongoingProducts;
        if (products && products.length > 0) {
            return { "Flash Sale": products };
        }
        return {};
    }, [products, ongoingProducts]);
    
    const defaultUpcoming: FlashSaleProductsBySlot = upcomingProducts || {};

    const [ongoing, setOngoing] = useState<FlashSaleProductsBySlot>(defaultOngoing);
    const [upcoming, setUpcoming] = useState<FlashSaleProductsBySlot>(defaultUpcoming);
    const [ongoingTimes, setOngoingTimes] = useState<SlotTimes>(INITIAL_SLOT_TIMES);
    const [upcomingTimes, setUpcomingTimes] = useState<SlotTimes>(INITIAL_SLOT_TIMES);

    // Check if there are any flash sales
    const hasOngoing = Object.keys(ongoing).length > 0;
    const hasUpcoming = Object.keys(upcoming).length > 0;
    const hasAnyFlashSale = hasOngoing || hasUpcoming;

    const slotKeys = Object.keys(mainTab === "ongoing" ? ongoing : upcoming);

    const [timeLeft, setTimeLeft] = useState({
        hours: 0,
        minutes: 0,
        seconds: 0,
        milliseconds: 0,
    });

    const normalizeResponse = (response: any): any[] => {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.data)) return response.data;
        if (Array.isArray(response?.items)) return response.items;
        if (Array.isArray(response?.data?.items)) return response.data.items;
        if (Array.isArray(response?.data?.data)) return response.data.data;
        return [];
    };

    const mapFlashSalesToSlots = (
        flashSales: any[],
        type: "ongoing" | "upcoming"
    ): { slots: FlashSaleProductsBySlot; times: SlotTimes } => {
        const slots: FlashSaleProductsBySlot = {};
        const times: SlotTimes = {};

        flashSales?.forEach((sale) => {
            const slotKey = sale?.name || sale?.title || `Flash Sale ${sale?.flash_sale_id || ""}`;
            if (!slots[slotKey]) slots[slotKey] = [];
            const saleProducts = sale?.flashSaleProducts || sale?.flash_sale_products || [];

            if (type === "upcoming" && sale?.start_time && !times[slotKey]) {
                times[slotKey] = sale.start_time;
            }
            if (type === "ongoing" && sale?.end_time && !times[slotKey]) {
                times[slotKey] = sale.end_time;
            }

            saleProducts.forEach((item: any) => {
                const product = item?.product || item?.product_detail || item?.product_details || {};
                slots[slotKey].push({
                    ...product,
                    product_id: product?.product_id ?? item?.product_id,
                    id: product?.product_id ?? item?.product_id,
                    product_name: product?.product_name ?? product?.name,
                    name: product?.name ?? product?.product_name,
                    selling_price: product?.selling_price ?? product?.sellingPrice ?? product?.price ?? item?.flash_sale_price,
                    original_price: product?.price ?? product?.original_price ?? product?.selling_price,
                    flash_sale_price: item?.flash_sale_price ?? item?.flashSalePrice,
                    is_flash_sale: true,
                    flashSale: true,
                    flash_sale_id: sale?.flash_sale_id ?? sale?.id,
                    // v2.0.0: quantity_limit và quantity_sold đã bị loại bỏ
                    sold_count: product?.sold_count ?? 0,
                    soldCount: product?.soldCount ?? product?.sold_count ?? 0,
                    totalStock: product?.stock_quantity ?? 20,
                    stock_quantity: product?.stock_quantity,
                    available_quantity: product?.available_quantity ?? item?.available_quantity,
                    images: product?.images ?? [],
                });
            });
        });

        return { slots, times };
    };

    // Fetch flash sale data from API
    useEffect(() => {
        let mounted = true;
        const fetchFlashSales = async () => {
            setLoading(true);
            setError(null);
            try {
                const [ongoingRes, upcomingRes] = await Promise.all([
                    flashSaleService.getOngoingFlashSales({ limit: 50 }),
                    flashSaleService.getUpcomingFlashSales({ limit: 50 }),
                ]);

                if (!mounted) return;

                const ongoingList = normalizeResponse(ongoingRes);
                const upcomingList = normalizeResponse(upcomingRes);

                const mappedOngoing = mapFlashSalesToSlots(ongoingList, "ongoing");
                const mappedUpcoming = mapFlashSalesToSlots(upcomingList, "upcoming");

                setOngoing(mappedOngoing.slots);
                setUpcoming(mappedUpcoming.slots);
                setOngoingTimes(mappedOngoing.times);
                setUpcomingTimes(mappedUpcoming.times);

                // Auto-select tab based on available data
                if (!mounted) return;
                const hasOngoingData = Object.keys(mappedOngoing.slots).length > 0;
                const hasUpcomingData = Object.keys(mappedUpcoming.slots).length > 0;
                
                if (hasOngoingData && !hasUpcomingData) {
                    setMainTab("ongoing");
                } else if (!hasOngoingData && hasUpcomingData) {
                    setMainTab("upcoming");
                } else if (mainTab === "ongoing" && !hasOngoingData && hasUpcomingData) {
                    setMainTab("upcoming");
                } else if (mainTab === "upcoming" && !hasUpcomingData && hasOngoingData) {
                    setMainTab("ongoing");
                }
            } catch (err: any) {
                console.error("Failed to fetch flash sales", err);
                setError(err?.message || "Không thể tải Flash Sale");
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        fetchFlashSales();
        return () => {
            mounted = false;
        };
    }, [defaultOngoing]);

    // Ensure subTab always valid when slots change
    useEffect(() => {
        if (slotKeys.length === 0) {
            setSubTab("");
            return;
        }
        if (!slotKeys.includes(subTab)) {
            setSubTab(slotKeys[0]);
        }
    }, [slotKeys, subTab]);

    const selectedSlots = mainTab === "ongoing" ? ongoing : upcoming;
    const countdownLabel = mainTab === "ongoing" ? "KẾT THÚC SAU:" : "BẮT ĐẦU SAU:";

    const getTargetTime = (): string | null => {
        const times = mainTab === "ongoing" ? ongoingTimes : upcomingTimes;
        return times[subTab];
    };

    // Flash sale countdown based on selected tab and slot
    useEffect(() => {
        const targetTime = getTargetTime();
        if (!targetTime) {
            setTimeLeft({
                hours: 0,
                minutes: 0,
                seconds: 0,
                milliseconds: 0,
            });
            return;
        }

        const updateCountdown = () => {
            const target = new Date(targetTime).getTime();
            const now = Date.now();
            const diff = Math.max(target - now, 0);

            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);
            const milliseconds = Math.floor((diff % 1000) / 10);

            setTimeLeft({ hours, minutes, seconds, milliseconds });
        };

        updateCountdown();
        const timer = setInterval(updateCountdown, 100); // Update every 100ms for smooth UI
        return () => clearInterval(timer);
    }, [mainTab, subTab, ongoingTimes, upcomingTimes]);

    // Don't render if there are no flash sales
    if (!hasAnyFlashSale && !loading) {
        return null;
    }

    return (
        <section className="lg:mt-8 bg-gradient-to-br from-pink-500 via-red-500 to-pink-600 pt-8 pb-8 relative overflow-visible rounded-2xl">
            {/* Ribbon FLASHSALE nổi lên cao */}
            <div className="absolute -top-6 left-0 right-0 z-50 flex justify-center pointer-events-none">
                <div className="pointer-events-auto">
                    <div className="bg-gradient-to-b from-red-600 via-red-600 to-red-700 text-white px-6 md:px-12 py-2 md:py-3 font-extrabold text-lg md:text-2xl uppercase tracking-wider shadow-2xl rounded-xl relative">
                        FLASHSALE
                        {/* Ribbon bottom corners */}
                        <div className="absolute -bottom-1 left-0 w-0 h-0 border-l-[12px] border-l-transparent border-t-[6px] border-t-red-900"></div>
                        <div className="absolute -bottom-1 right-0 w-0 h-0 border-r-[12px] border-r-transparent border-t-[6px] border-t-red-900"></div>
                    </div>
                </div>
            </div>

            {/* Gift Box Decorations */}
            <div
                className="absolute top-5 -left-2 w-12 h-12 md:top-14 md:-left-4 md:w-16 md:h-16 opacity-80 animate-bounce z-20"
                style={{
                    animationDuration: "3s",
                }}
            >
                <div className="w-full h-full bg-yellow-400 rounded-lg relative shadow-xl">
                    <div className="absolute inset-0 bg-gradient-to-br from-yellow-300 to-yellow-500 rounded-lg"></div>
                    <div className="absolute top-1/2 left-0 right-0 h-2 bg-red-500"></div>
                    <div className="absolute top-0 bottom-1/2 left-1/2 w-2 bg-red-500 -translate-x-1/2"></div>
                </div>
            </div>

            <div
                className="absolute -top-4 right-0 w-10 h-10 md:top-4 md:right-2 md:w-20 md:h-20 opacity-80 animate-bounce z-30 overflow-visible"
                style={{
                    animationDuration: "2.5s",
                    animationDelay: "0.5s",
                }}
            >
                <div className="w-full h-full bg-pink-400 rounded-lg relative shadow-xl">
                    <div className="absolute inset-0 bg-gradient-to-br from-pink-300 to-pink-500 rounded-lg"></div>
                    <div className="absolute top-1/2 left-0 right-0 h-2 bg-red-600"></div>
                    <div className="absolute top-0 bottom-1/2 left-1/2 w-2 bg-red-600 -translate-x-1/2"></div>
                </div>
            </div>

            <div className="container mx-auto px-4 relative z-10 pt-4">
                {loading && (
                    <div className="text-center text-white/90 text-sm mb-2">
                        Đang tải Flash Sale...
                    </div>
                )}
                {error && (
                    <div className="text-center text-red-100 text-sm mb-2">
                        {error}
                    </div>
                )}
                {/* Main Tabs: Đang diễn ra / Sắp diễn ra */}
                {(hasOngoing || hasUpcoming) && (
                    <div className="flex justify-center gap-2 mb-4">
                        {hasOngoing && (
                            <button
                                onClick={() => {
                                    setMainTab("ongoing");
                                }}
                                className={`px-4 py-2 rounded-full font-bold text-sm md:text-base transition-all ${
                                    mainTab === "ongoing"
                                        ? "bg-white/90 text-red-600 shadow-lg"
                                        : "bg-white/20 text-white hover:bg-white/30"
                                }`}
                            >
                                Đang diễn ra
                            </button>
                        )}
                        {hasUpcoming && (
                            <button
                                onClick={() => {
                                    setMainTab("upcoming");
                                }}
                                className={`px-4 py-2 rounded-full font-bold text-sm md:text-base transition-all ${
                                    mainTab === "upcoming"
                                        ? "bg-white/90 text-red-600 shadow-lg"
                                        : "bg-white/20 text-white hover:bg-white/30"
                                }`}
                            >
                                Sắp diễn ra
                            </button>
                        )}
                    </div>
                )}

                {/* Sub-tabs: 9h-11h với ngày tháng và Countdown Timer */}
                <Tabs 
                    value={subTab} 
                    onValueChange={(value) => setSubTab(value)}
                    className="w-full"
                >
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                        <TabsList className="flex gap-2 bg-transparent flex-wrap">
                            {slotKeys.map((slot) => (
                                <TabsTrigger 
                                    key={slot}
                                    value={slot}
                                    className={`px-4 py-2 rounded-full font-semibold text-sm md:text-base transition-all ${
                                        subTab === slot
                                            ? "bg-white/90 text-red-600 shadow-md"
                                            : "bg-white/20 text-white hover:bg-white/30"
                                    }`}
                                >
                                    {slot}
                                </TabsTrigger>
                            ))}
                            {slotKeys.length === 0 && (
                                <div className="text-white/80 text-sm px-2">Không có flash sale</div>
                            )}
                        </TabsList>

                        {/* Countdown Timer */}
                        <div className="flex items-center gap-2 text-white">
                            <span className="text-sm md:text-base font-semibold uppercase whitespace-nowrap">
                                {countdownLabel}
                            </span>
                            <div className="flex items-center gap-1">
                                <div className="flip-card">
                                    <div className="flip-card-inner">
                                        <div className="flip-card-front">
                                            {String(timeLeft.hours).padStart(2, "0")}
                                        </div>
                                        <div className="flip-card-back">
                                            {String(timeLeft.hours).padStart(2, "0")}
                                        </div>
                                    </div>
                                </div>
                                <span className="text-lg font-bold">:</span>
                                <div className="flip-card">
                                    <div className="flip-card-inner">
                                        <div className="flip-card-front">
                                            {String(timeLeft.minutes).padStart(2, "0")}
                                        </div>
                                        <div className="flip-card-back">
                                            {String(timeLeft.minutes).padStart(2, "0")}
                                        </div>
                                    </div>
                                </div>
                                <span className="text-lg font-bold">:</span>
                                <div className="flip-card">
                                    <div className="flip-card-inner">
                                        <div className="flip-card-front">
                                            {String(timeLeft.seconds).padStart(2, "0")}
                                        </div>
                                        <div className="flip-card-back">
                                            {String(timeLeft.seconds).padStart(2, "0")}
                                        </div>
                                    </div>
                                </div>
                                <span className="text-lg font-bold">:</span>
                                <div className="flip-card">
                                    <div className="flip-card-inner">
                                        <div className="flip-card-front">
                                            {String(Math.floor(timeLeft.milliseconds / 10)).padStart(2, "0")}
                                        </div>
                                        <div className="flip-card-back">
                                            {String(Math.floor(timeLeft.milliseconds / 10)).padStart(2, "0")}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Products carousel for each time slot */}
                    {slotKeys.map((slot) => (
                        <TabsContent key={slot} value={slot} className="mt-0">
                            <ProductCarousel 
                                products={selectedSlots[slot] || []} 
                                toggleWishlist={toggleWishlist}
                                isInWishlist={isInWishlist}
                                uniqueId={`${mainTab}-${slot}`}
                            />
                        </TabsContent>
                    ))}
                </Tabs>
            </div>
        </section>
    );
};

// Product Carousel Component
interface ProductCarouselProps {
    products: any[];
    toggleWishlist: (id: any, name: string) => void;
    isInWishlist: (id: any) => boolean;
    uniqueId: string;
}

const ProductCarousel = ({ 
    products, 
    toggleWishlist, 
    isInWishlist,
    uniqueId
}: ProductCarouselProps) => {
    return (
        <>
            {products.length > 0 ? (
                <div className="relative px-1">
                    <Swiper
                        modules={[Navigation]}
                        spaceBetween={8}
                        slidesPerView={2}
                        loop={products.length > 2}
                        navigation={{
                            prevEl: `.swiper-button-prev-${uniqueId}`,
                            nextEl: `.swiper-button-next-${uniqueId}`,
                        }}
                        breakpoints={{
                            480: {
                                slidesPerView: 2,
                                spaceBetween: 8,
                            },
                            640: {
                                slidesPerView: 2,
                                spaceBetween: 8,
                            },
                            768: {
                                slidesPerView: 3,
                                spaceBetween: 8,
                            },
                            1024: {
                                slidesPerView: 4,
                                spaceBetween: 8,
                            },
                            1280: {
                                slidesPerView: 5,
                                spaceBetween: 8,
                            },
                        }}
                        className="py-4"
                    >
                        {products.map((product) => (
                            <SwiperSlide key={product.id || product.product_id}>
                                <ProductCard
                                    {...product}
                                    showAddToCart
                                    isInWishlist={isInWishlist(product.id || product.product_id)}
                                    onAddToWishlist={() =>
                                        toggleWishlist(product.id || product.product_id, product.name || product.product_name)
                                    }
                                    flashSale
                                    soldCount={product.soldCount || product.sold_count || 0}
                                    totalStock={product.totalStock || product.stock_quantity || 20}
                                />
                            </SwiperSlide>
                        ))}
                    </Swiper>

                    <button 
                        className={`swiper-button-prev-${uniqueId} absolute left-0 top-1/2 z-10 flex h-14 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-r-full bg-white/80 backdrop-blur-sm shadow-lg transition-all duration-150 hover:bg-white md:h-16 md:w-9 after:hidden`}
                        aria-label="Previous slide"
                    >
                        <ChevronLeft className="size-6 text-gray-800 md:size-7" />
                    </button>

                    <button 
                        className={`swiper-button-next-${uniqueId} absolute right-0 top-1/2 z-10 flex h-14 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-l-full bg-white/80 backdrop-blur-sm shadow-lg transition-all duration-150 hover:bg-white md:h-16 md:w-9 after:hidden`}
                        aria-label="Next slide"
                    >
                        <ChevronRight className="size-6 text-gray-800 md:size-7" />
                    </button>
                </div>
            ) : (
                <div className="text-center py-8">
                    <p className="text-white text-lg">Chưa có sản phẩm trong khung giờ này</p>
                </div>
            )}
        </>
    );
};

export default FlashSaleSection;
