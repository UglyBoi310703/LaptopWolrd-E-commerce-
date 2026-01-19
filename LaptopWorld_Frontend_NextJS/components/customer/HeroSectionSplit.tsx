"use client";

import { useState, useEffect, useRef } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import Link from "next/link";
import HeroBanner1 from "@/assets/banner-laptops.jpg";
import HeroBanner2 from "@/assets/banner-laptops-2.jpg";
import HeroBanner3 from "@/assets/banner-laptops-3.jpg";

const mainSlides = [{
    image: HeroBanner1.src,
    link: "/categories"
  }, {
    image: HeroBanner2.src,
    link: "/products/lenovo-legion-y9000p-extreme-edition"
  }, {
    image: HeroBanner3.src,
    link: "/products/lenovo-legion-r7000p-2025"
}];

const HeroSectionSplit = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const hasSwiped = useRef<boolean>(false);

  // Minimum swipe distance (in pixels)
  const minSwipeDistance = 50;

  useEffect(() => {
    const autoSlide = setInterval(() => {
      setCurrentSlide(prev => prev === mainSlides.length - 1 ? 0 : prev + 1);
    }, 5000);
    return () => clearInterval(autoSlide);
  }, []);

  const onTouchStart = (e: React.TouchEvent) => {
    touchEndX.current = null;
    touchStartX.current = e.targetTouches[0].clientX;
    hasSwiped.current = false;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
    // If user is moving, mark as potential swipe
    if (touchStartX.current && touchEndX.current) {
      const distance = Math.abs(touchStartX.current - touchEndX.current);
      if (distance > 10) {
        hasSwiped.current = true;
      }
    }
  };

  const onTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) {
      touchStartX.current = null;
      touchEndX.current = null;
      return;
    }
    
    const distance = touchStartX.current - touchEndX.current;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      // Swipe left - go to next slide
      hasSwiped.current = true;
      setCurrentSlide(prev => prev === mainSlides.length - 1 ? 0 : prev + 1);
    } else if (isRightSwipe) {
      // Swipe right - go to previous slide
      hasSwiped.current = true;
      setCurrentSlide(prev => prev === 0 ? mainSlides.length - 1 : prev - 1);
    } else {
      // Small movement, reset swipe flag after a delay
      setTimeout(() => {
        hasSwiped.current = false;
      }, 100);
    }

    // Reset touch positions
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const handleSlideClick = (e: React.MouseEvent<HTMLAnchorElement>, link: string) => {
    // Prevent navigation if user just swiped
    if (hasSwiped.current) {
      e.preventDefault();
      hasSwiped.current = false;
      return;
    }
    
    // Check if click is on navigation buttons or indicators
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('[role="button"]')) {
      e.preventDefault();
      return;
    }

    // Allow default Link behavior if not swiped
  };

  return <div 
    className="relative overflow-hidden rounded-2xl aspect-[2.3/1] md:aspect-[3/1] lg:aspect-[2.5/1]"
    onTouchStart={onTouchStart}
    onTouchMove={onTouchMove}
    onTouchEnd={onTouchEnd}
  >
    {mainSlides.map((slide, idx) => (
      <div 
        key={idx} 
        className={`absolute inset-0 transition-opacity duration-700 ${idx === currentSlide ? "opacity-100" : "opacity-0"}`}
      >
        <Link 
          href={slide.link}
          className="absolute inset-0 z-10 cursor-pointer"
          onClick={(e) => handleSlideClick(e, slide.link)}
          aria-label={`Navigate to ${slide.link}`}
        >
          <span className="sr-only">Click to view {slide.link}</span>
        </Link>

        <div className="relative h-full w-full pointer-events-none">
          <img 
            src={slide.image} 
            alt={`Banner ${idx + 1}`}
            className="w-full h-full object-fill" 
            loading="eager"
            decoding="async"
          />
        </div>
      </div>
    ))}

    {/* Navigation arrows */}
    <button 
      onClick={(e) => {
        e.stopPropagation();
        setCurrentSlide(prev => prev === 0 ? mainSlides.length - 1 : prev - 1);
      }} 
      className="absolute left-0 top-1/2 z-30 flex h-10 w-6 sm:h-14 sm:w-7 md:h-16 md:w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-r-full border border-white/20 bg-white/10 backdrop-blur-sm transition-all duration-150 hover:bg-white/20"
      aria-label="Previous slide"
    >
      <ChevronLeft className="size-4 sm:size-6 md:size-7 text-white" />
    </button>
    <button 
      onClick={(e) => {
        e.stopPropagation();
        setCurrentSlide(prev => prev === mainSlides.length - 1 ? 0 : prev + 1);
      }} 
      className="absolute right-0 top-1/2 z-30 flex h-10 w-6 sm:h-14 sm:w-7 md:h-16 md:w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-l-full border border-white/20 bg-white/10 backdrop-blur-sm transition-all duration-150 hover:bg-white/20"
      aria-label="Next slide"
    >
      <ChevronRight className="ml-0.5 size-4 sm:size-6 md:size-7 text-white" />
    </button>

    {/* Slide indicators */}
    <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 sm:gap-2 z-30">
      {mainSlides.map((_, i) => (
        <button 
          key={i} 
          onClick={(e) => {
            e.stopPropagation();
            setCurrentSlide(i);
          }} 
          className={`h-1.5 sm:h-2 rounded-full transition-all cursor-pointer ${i === currentSlide ? "w-6 sm:w-8 bg-red-500" : "w-1.5 sm:w-2 bg-white/50 hover:bg-white/70"}`}
          aria-label={`Go to slide ${i + 1}`}
        />
      ))}
    </div>
  </div>;
};
export default HeroSectionSplit;