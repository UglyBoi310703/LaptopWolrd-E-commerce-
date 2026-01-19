"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ProductResponseDto } from "@/types/api";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

interface ProductImageGalleryProps {
  product: ProductResponseDto;
}

const ProductImageGallery = ({ product }: ProductImageGalleryProps) => {
  const images = product.images.map(img => img.image_url);
  const [activeIndex, setActiveIndex] = useState(0);
  const swiperRef = useRef<SwiperType | null>(null);

  if (!images.length) {
    return null;
  }

  const handleThumbClick = (index: number) => {
    setActiveIndex(index);
    if (swiperRef.current) {
      // Khi dùng loop, Swiper tự xử lý việc chuyển slide
      swiperRef.current.slideTo(index);
    }
  };

  // Chỉ bật loop khi có ít nhất 2 ảnh
  const shouldLoop = images.length > 1;

  return (
    <div className="space-y-3 sm:space-y-4 product-image-gallery w-full max-w-full">
      {/* Main Image Swiper */}
      <div className="relative bg-secondary rounded-lg overflow-hidden w-full">
        <Swiper
          modules={[Navigation, Pagination]}
          spaceBetween={0}
          slidesPerView={1}
          loop={shouldLoop}
          autoHeight={false}
          onSwiper={swiper => {
            swiperRef.current = swiper;
          }}
          onSlideChange={swiper => setActiveIndex(swiper.realIndex)}
          pagination={{
            clickable: true
          }}
          navigation={shouldLoop ? {
            prevEl: ".product-gallery-prev",
            nextEl: ".product-gallery-next"
          } : false}
          className="w-full"
        >
          {images.map((src, idx) => (
            <SwiperSlide key={idx}>
              <div className="w-full h-full flex justify-center items-center px-4 py-6 sm:px-6 sm:py-8 md:py-10">
                <img
                  src={src}
                  alt={`${product.product_name} - Ảnh ${idx + 1}`}
                  className="w-auto h-auto max-w-full max-h-[240px] sm:max-h-[280px] md:max-h-[360px] object-contain"
                  loading={idx === 0 ? "eager" : "lazy"}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "/placeholder.svg";
                  }}
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Navigation Buttons */}
        {images.length > 1 && (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="product-gallery-prev absolute left-2 top-1/2 -translate-y-1/2 z-10 bg-background/90 hover:bg-background shadow-md h-8 w-8 sm:h-10 sm:w-10 rounded-full"
              aria-label="Ảnh trước"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="product-gallery-next absolute right-2 top-1/2 -translate-y-1/2 z-10 bg-background/90 hover:bg-background shadow-md h-8 w-8 sm:h-10 sm:w-10 rounded-full"
              aria-label="Ảnh sau"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>
          </>
        )}
      </div>

      {/* Thumbnail Grid (Tablet & Desktop only) */}
      {images.length > 1 && (
        <div className="hidden md:grid grid-cols-5 lg:grid-cols-6 gap-2 lg:gap-3">
          {images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              className={`aspect-square bg-secondary rounded-lg p-2 hover:border-primary border-2 transition-all ${
                activeIndex === idx
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-transparent"
              }`}
              onClick={() => handleThumbClick(idx)}
              aria-label={`Xem ảnh ${idx + 1}`}
            >
              <img
                src={img}
                alt={`Thumbnail ${idx + 1}`}
                className="w-full h-full object-contain"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductImageGallery;