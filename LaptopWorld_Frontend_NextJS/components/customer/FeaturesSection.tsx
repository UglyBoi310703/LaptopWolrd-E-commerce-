"use client";

'use client';

import { useEffect, useState } from "react";
import { Truck, ShieldCheck, Headset, BadgeCheck, LucideIcon } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";
import "swiper/css/autoplay";

type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const features: Feature[] = [
  { icon: Truck, title: "GIAO HÀNG NHANH", description: "Miễn phí giao hàng toàn quốc" },
  { icon: Headset, title: "HỖ TRỢ 24/7", description: "Tư vấn kỹ thuật miễn phí liên tục" },
  { icon: ShieldCheck, title: "BẢO HÀNH CHÍNH HÃNG", description: "Bảo hành 12-24 tháng" },
  { icon: BadgeCheck, title: "SẢN PHẨM CHÍNH HÃNG", description: "100% sản phẩm gốc, có tem chứng thực" },
];

// Item nhỏ gọn dành riêng cho Mobile (Swiper)
const MobileFeatureItem = ({ icon: Icon, title, description }: Feature) => (
  <div className="flex flex-col items-center text-center group px-3">
    <div className="relative mb-3">
      <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center shadow-lg transition-all group-hover:scale-110">
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
    <h3 className="font-bold text-[10px] leading-tight uppercase tracking-wider text-foreground">
      {title}
    </h3>
    <p className="text-[9px] text-muted-foreground mt-1 leading-tight">
      {description}
    </p>
  </div>
);

// Item chuẩn đẹp cho Tablet & Desktop
const DesktopFeatureItem = ({ icon: Icon, title, description }: Feature) => (
  <div className="flex flex-col items-center text-center group">
    <div className="relative mb-5">
      <div className="w-16 h-16 rounded-full bg-black flex items-center justify-center shadow-xl transition-all group-hover:scale-110 group-hover:shadow-2xl">
        <Icon className="w-9 h-9 text-white" />
      </div>
      <div className="absolute inset-0 rounded-full bg-black/20 scale-0 group-hover:scale-150 transition-transform duration-500" />
    </div>
    <h3 className="font-bold text-sm uppercase tracking-wider text-foreground">
      {title}
    </h3>
    <p className="text-xs text-muted-foreground mt-2 max-w-[200px] leading-relaxed">
      {description}
    </p>
  </div>
);

export default function FeaturesSection() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Tránh flash khi hydrate
  if (!isMounted) {
    return (
      <section className="py-8 md:py-16 lg:py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-4 gap-8">
            {features.map((f, i) => (
              <DesktopFeatureItem key={i} {...f} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-5 md:py-8 lg:py-8 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">

        {/* Mobile: Swiper - 2 items mỗi slide, nhỏ gọn */}
        <div className="block md:hidden">
          <Swiper
            modules={[Autoplay]}
            spaceBetween={16}
            slidesPerView={2}
            centeredSlides={false}
            loop={true}
            autoplay={{
              delay: 3500,
              disableOnInteraction: false,
            }}
            className="pb-4"
          >
            {features.map((feature, index) => (
              <SwiperSlide key={index}>
                <MobileFeatureItem {...feature} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* Tablet + Desktop: Luôn 4 cột */}
        <div className="hidden md:grid md:grid-cols-4 gap-8 lg:gap-12">
          {features.map((feature, index) => (
            <DesktopFeatureItem key={index} {...feature} />
          ))}
        </div>

      </div>
    </section>
  );
}