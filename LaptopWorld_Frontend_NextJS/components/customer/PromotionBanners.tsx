"use client";

import { ArrowRight, Laptop, Keyboard, Headphones, Gamepad, Watch, Heart, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

const PromotionBanners = () => {
  const router = useRouter();

  return (
    <section className="py-12">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-3 gap-6">
          {/* Banner 1 - Laptop cho công việc */}
          <div className="md:col-span-2 relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 via-purple-500 to-purple-600 p-8 md:p-10 text-white group cursor-pointer hover:shadow-glow transition-all">
            {/* Soft glow effect */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/20 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-700" />
            
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/20 backdrop-blur-sm">
                <Laptop className="w-4 h-4" />
                <span className="text-sm font-medium">💼 Làm việc hiệu quả</span>
              </div>
              
              <h3 className="text-3xl md:text-4xl font-bold leading-tight">
                Laptop cho công việc
              </h3>
              
              <p className="text-white/90 text-sm md:text-base max-w-md">
                Hiệu năng mạnh mẽ – Pin bền cả ngày
              </p>
              
              <div className="flex items-baseline gap-2">
                <span className="text-2xl md:text-3xl font-bold">🔥 Chỉ từ 7.000.000đ</span>
              </div>
              
              <Button 
                onClick={() => router.push("/products?cat=laptop")}
                variant="secondary" 
                className="bg-white text-purple-600 hover:bg-white/90 group/btn"
              >
                Mua ngay
                <ArrowRight className="ml-2 w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
              </Button>
            </div>

            {/* Decorative icons */}
            <div className="absolute bottom-8 right-8 flex gap-4 opacity-20">
              <Laptop className="w-20 h-20 md:w-24 md:h-24 rotate-[-15deg]" />
              <Keyboard className="w-16 h-16 md:w-20 md:h-20 rotate-12" />
            </div>
          </div>

          {/* Two smaller banners */}
          <div className="space-y-6">
            {/* Banner 2 - Gaming & Audio */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-600 via-pink-500 to-pink-600 p-6 text-white group cursor-pointer hover:shadow-glow transition-all">
              {/* Neon glow effect */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-pink-300/30 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-300/30 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
              
              <div className="relative z-10 space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm">
                  <Headphones className="w-3 h-3" />
                  <span className="text-xs font-medium">🎮 Giải trí bất tận</span>
                </div>
                
                <h4 className="text-xl md:text-2xl font-bold leading-tight">
                  Loa – Tai nghe<br />Gaming Gear
                </h4>
                
                <p className="text-white/90 text-sm">
                  Âm thanh sống động – Trải nghiệm game đỉnh cao
                </p>
                
                <div className="text-lg font-bold">
                  🔥 Chỉ từ 1.000.000đ
                </div>
                
                <Button 
                  onClick={() => router.push("/products?cat=audio")}
                  size="sm" 
                  variant="secondary" 
                  className="bg-white text-pink-600 hover:bg-white/90 text-xs"
                >
                  Xem ngay
                </Button>
              </div>

              {/* Decorative icons with soundwave effect */}
              <div className="absolute bottom-2 right-2 flex gap-2 opacity-20">
                <Headphones className="w-16 h-16" />
                <Gamepad className="w-12 h-12" />
              </div>
              
              {/* Soundwave lines */}
              <div className="absolute top-1/2 right-4 -translate-y-1/2 flex gap-1 opacity-30">
                <div className="w-1 h-8 bg-white rounded-full animate-pulse" style={{ animationDelay: '0s' }} />
                <div className="w-1 h-12 bg-white rounded-full animate-pulse" style={{ animationDelay: '0.1s' }} />
                <div className="w-1 h-6 bg-white rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                <div className="w-1 h-10 bg-white rounded-full animate-pulse" style={{ animationDelay: '0.3s' }} />
              </div>
            </div>

            {/* Banner 3 - Smartwatch */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-500 via-teal-700 to-black p-6 text-white group cursor-pointer hover:shadow-glow transition-all">
              {/* Glow effect around watch */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-teal-300/30 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
              
              <div className="relative z-10 space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm">
                  <Watch className="w-3 h-3" />
                  <span className="text-xs font-medium">⌚ Sức khỏe hàng ngày</span>
                </div>
                
                <h4 className="text-xl md:text-2xl font-bold leading-tight">
                  Smartwatch<br />Vòng tay thông minh
                </h4>
                
                <p className="text-white/90 text-sm">
                  Theo dõi sức khỏe – Nhận thông báo – Thời trang hiện đại
                </p>
                
                <div className="text-lg font-bold">
                  🔥 Chỉ từ 2.000.000đ
                </div>
                
                <Button 
                  onClick={() => router.push("/products?cat=wearable")}
                  size="sm" 
                  variant="secondary" 
                  className="bg-white text-teal-600 hover:bg-white/90 text-xs"
                >
                  Mua ngay
                </Button>
              </div>

              {/* Decorative icons */}
              <div className="absolute bottom-2 right-2 flex gap-2 opacity-20">
                <Heart className="w-12 h-12" />
                <Activity className="w-14 h-14" />
              </div>
              
              {/* Heartbeat line effect */}
              <div className="absolute bottom-8 left-4 right-4 h-px opacity-30">
                <svg className="w-full h-8" viewBox="0 0 200 20" preserveAspectRatio="none">
                  <path 
                    d="M0,10 L40,10 L45,5 L50,15 L55,10 L95,10 L100,5 L105,15 L110,10 L150,10 L155,5 L160,15 L165,10 L200,10" 
                    stroke="currentColor" 
                    strokeWidth="2" 
                    fill="none"
                    className="animate-pulse"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PromotionBanners;
