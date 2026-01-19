"use client";

import { useState, useEffect } from "react";
import { ChevronRight, ChevronLeft, Apple } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeroSlide {
  title: string;
  subtitle: string;
  description: string;
  image: string;
  cta: string;
}

const HeroSection = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const heroSlides: HeroSlide[] = [
    {
      title: "iPhone 14 Series",
      subtitle: "Up to 10% off Voucher",
      description: "",
      image: "https://images.unsplash.com/photo-1678652197831-2d180705cd2c?w=800",
      cta: "Shop Now",
    },
    {
      title: "MacBook Pro",
      subtitle: "Up to 15% off Voucher",
      description: "",
      image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800",
      cta: "Shop Now",
    },
    {
      title: "Galaxy S24 Ultra",
      subtitle: "Up to 12% off Voucher",
      description: "",
      image: "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=800",
      cta: "Shop Now",
    },
  ];

  useEffect(() => {
    const autoSlide = setInterval(() => {
      setCurrentSlide((prev) => (prev === heroSlides.length - 1 ? 0 : prev + 1));
    }, 5000);

    return () => clearInterval(autoSlide);
  }, [heroSlides.length]);

  return (
    <div className="relative w-full overflow-hidden bg-black min-h-[400px] md:min-h-[500px]">

      {/* Slides */}
      {heroSlides.map((slide, idx) => (
        <div
          key={idx}
          className={`absolute inset-0 transition-opacity duration-700 ${
            idx === currentSlide ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="container mx-auto px-4 h-full flex items-center">
            <div className="grid md:grid-cols-2 gap-8 items-center w-full">
              {/* Text content */}
              <div className="text-white space-y-4 z-10">
                <div className="flex items-center gap-2">
                  <Apple className="w-8 h-8" />
                  <span className="text-base">{slide.title}</span>
                </div>
                
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-semibold leading-tight">
                  {slide.subtitle}
                </h1>

                <Button 
                  size="lg" 
                  variant="ghost"
                  className="text-white hover:bg-white/10 px-0 group"
                >
                  {slide.cta}
                  <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>

              {/* Product image */}
              <div className="relative h-[300px] md:h-[400px]">
                <img
                  src={slide.image}
                  alt={slide.title}
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Slide indicators */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
        {heroSlides.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrentSlide(i)}
            className={`h-3 w-3 rounded-full transition-all ${
              i === currentSlide 
                ? "bg-accent border-2 border-white" 
                : "bg-white/50 hover:bg-white/70"
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export default HeroSection;
