"use client";

import { useRouter } from "next/navigation";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";

// Import CSS của Swiper
import "swiper/css";
import "swiper/css/pagination";



const FeaturedProductsWithBg = () => {
  const router = useRouter();

  const banners = [
    { id: 1, src: "https://laptopaz.vn/media/banner/06_May2883a0e2dbcea7a11b941e02d2852f5d.jpg", link: "/products/lenovo-legion-y9000p-extreme-edition" },
    { id: 2, src: "https://laptopaz.vn/media/banner/21_Jun506ff97853f484107850dc679327dc8e.jpg", link: "/products/lenovo-legion-r7000p-2025" },
    { id: 3, src: "https://laptopaz.vn/media/banner/14_Feb9837ca324f41957403bec54da0bf519b.jpg", link: "/products/laptop-gaming-acer-nitro-v-propanel-anv15-52-72bm" },
  ];

  return (
    <section className="sm:hidden md:block sm:py-4 md:py-5">
      <div className="container mx-auto px-4 sm:px-6">

        {/* Desktop & Tablet: 3 cột như cũ */}
        <div className="hidden md:grid md:grid-cols-3 gap-4 lg:gap-6">
          {banners.map((banner) => (
            <div
              key={banner.id}
              onClick={() => router.push(banner.link)}
              className="relative overflow-hidden rounded-2xl group cursor-pointer hover:shadow-glow transition-all"
            >
              <img
                src={banner.src}
                alt=""
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          ))}
        </div>

        {/* Mobile: Slider – chỉ hiện 1 banner mỗi lần
        <div className="md:hidden">
          <Swiper
            modules={[Autoplay, Pagination]}
            spaceBetween={12}
            slidesPerView={1}
            loop={true}
            autoplay={{
              delay: 4000,
              disableOnInteraction: false,
            }}
            pagination={{ clickable: true }}
            className="rounded-xl overflow-hidden"
          >
            {banners.map((banner) => (
              <SwiperSlide key={banner.id}>
                <div
                  onClick={() => router.push(banner.link)}
                  className="cursor-pointer"
                >
                  <img
                    src={banner.mobile.src}
                    alt=""
                    className="w-full h-auto rounded-xl select-none"
                  />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div> */}

      </div>
    </section>
  );
};

export default FeaturedProductsWithBg;