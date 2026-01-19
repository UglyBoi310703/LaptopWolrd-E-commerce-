"use client";

import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import HeroSectionSplit from "@/components/customer/HeroSectionSplit";
import CategoryShortcut from "@/components/customer/CategoryShortcut";
import FeaturesSection from "@/components/customer/FeaturesSection";
import FeaturedProductsWithBg from "@/components/customer/FeaturedProductsWithBg";
import FeaturedSectionSplit from "@/components/customer/FeaturedSectionSplit";
import BrandShowcase from "@/components/customer/BrandShowcase";
import CustomerReviews from "@/components/customer/CustomerReviews";
import NewsletterSection from "@/components/customer/NewsletterSection";
import BottomNavigation from "@/components/customer/BottomNavigation";
import FlashSaleSection from "@/components/customer/FlashSaleSection";
import FeaturedProducts from "@/components/customer/FeaturedProducts";
import ContactButtons from "@/components/customer/ContactButtons";
import { products } from "@/data/products";
import { categoryService } from "@/services/categoryService";
import { useState, useEffect } from "react";
import { CategoryResponseDto } from "@/types/api";
import { Skeleton } from "@/components/ui/skeleton";



export default function HomePage() {
  const [categories, setCategories] = useState<CategoryResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    categoryService.getCategories()
      .then((categories) => {
        setCategories(categories);
      })
      .catch((error) => {
        console.error("Failed to load categories:", error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);
  
  // Product filters for laptop store
  const promotionProducts = products.filter(p => p.discount).slice(0, 10);
  
  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-0">
      <Header />
      <main className="flex-1 mt-14 md:mt-16">
        {loading ? (
          <HomePageSkeleton />
        ) : (
          <>
            {/* Hero Section */}
            <section className="container mx-auto px-4 pt-5">
              <HeroSectionSplit />
            </section>

            {/* Category Shortcuts */}
            <CategoryShortcut />

            {/* Features Section */}
            <FeaturesSection />

            {/* Featured Products with Background */}
            <FeaturedProductsWithBg />

            {/* Promotion Section */}
            <FlashSaleSection products={promotionProducts} />

            {/* Latest Laptops */}
            <FeaturedProducts />

            {/* FeaturedSectionSplit Section */}
            {categories.map((category) => {
              // Make sure to send an array of products, not a paginated response object
              const productsArray = Array.isArray(category.products)
                ? category.products
                : (category.products?.data ?? []);
              return (
                <FeaturedSectionSplit
                  key={category.category_id}
                  title={category.name}
                  products={productsArray}
                  categorySlug={category.slug}
                />
              );
            })}

            {/* Customer Reviews */}
            <CustomerReviews />

            {/* Brand Showcase */}
            <BrandShowcase />

            {/* Contact Buttons */}
            <ContactButtons
              phoneNumber="0999999999"
              zaloNumber="0999999999"
              facebookUrl=""
              variant="inline"
            />

            {/* Newsletter */}
            <NewsletterSection />
          </>
        )}
      </main>

      {/* Floating Contact Buttons */}
      <ContactButtons
        phoneNumber="0393999999"
        zaloNumber="0393999999"
        facebookUrl="https://facebook.com/electroshop"
        variant="floating"
      />

      <BottomNavigation />
      <Footer />
    </div>
  );
}

// Skeleton component cho trang chủ
function HomePageSkeleton() {
  return (
    <>
      {/* Hero Section Skeleton */}
      <section className="container mx-auto px-4 pt-5">
        <Skeleton className="w-full rounded-2xl aspect-[2.3/1] md:aspect-[3/1] lg:aspect-[2.5/1]" />
      </section>

      {/* Category Shortcuts Skeleton */}
      <section className="py-6 md:py-8 bg-background border-b">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex flex-col items-center justify-center gap-2 px-2 py-3 md:px-4 md:py-4 bg-background border border-border rounded-xl">
                <Skeleton className="w-12 h-12 md:w-16 md:h-16 rounded-lg" />
                <Skeleton className="h-4 w-16 md:w-20" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section Skeleton */}
      <section className="py-8 md:py-12 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-3">
                <Skeleton className="w-12 h-12 md:w-16 md:h-16 rounded-full" />
                <Skeleton className="h-4 w-24 md:w-32" />
                <Skeleton className="h-3 w-32 md:w-40" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products with Background Skeleton */}
      <section className="py-8 md:py-12 relative overflow-hidden">
        <div className="container mx-auto px-4">
          <div className="mb-6">
            <Skeleton className="h-8 w-48 md:w-64 mb-2" />
            <Skeleton className="h-4 w-64 md:w-96" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square w-full rounded-lg" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-6 w-2/3" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Flash Sale Section Skeleton */}
      <section className="py-8 md:py-12 bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950/20 dark:to-orange-950/20">
        <div className="container mx-auto px-4">
          <div className="mb-6 flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-8 w-40 md:w-56" />
              <Skeleton className="h-4 w-32 md:w-48" />
            </div>
            <Skeleton className="h-10 w-24 md:w-32" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white dark:bg-gray-800 rounded-lg p-4 space-y-3">
                <Skeleton className="aspect-square w-full rounded-lg" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Products Skeleton */}
      <section className="py-8 md:py-12">
        <div className="container mx-auto px-4">
          <div className="mb-6">
            <Skeleton className="h-8 w-48 md:w-64" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square w-full rounded-lg" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-6 w-2/3" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Category Sections Skeleton */}
      {[...Array(2)].map((_, i) => (
        <section key={i} className="py-8 sm:py-10 md:py-12 lg:py-10 relative overflow-hidden">
          <div className="container mx-auto px-4">
            <div className="mb-6">
              <Skeleton className="h-8 w-48 md:w-64" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {[...Array(4)].map((_, j) => (
                <div key={j} className="space-y-3">
                  <Skeleton className="aspect-square w-full rounded-lg" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-6 w-2/3" />
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* Customer Reviews Skeleton */}
      <section className="py-8 md:py-12 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="mb-6 text-center">
            <Skeleton className="h-8 w-48 md:w-64 mx-auto mb-2" />
            <Skeleton className="h-4 w-64 md:w-96 mx-auto" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-background p-6 rounded-lg border space-y-4">
                <div className="flex items-center gap-4">
                  <Skeleton className="w-12 h-12 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/6" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Brand Showcase Skeleton */}
      <section className="py-8 md:py-12">
        <div className="container mx-auto px-4">
          <div className="mb-6 text-center">
            <Skeleton className="h-8 w-48 md:w-64 mx-auto" />
          </div>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-4 md:gap-8">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center justify-center p-4 bg-background border rounded-lg">
                <Skeleton className="w-20 h-20 md:w-24 md:h-24" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter Skeleton */}
      <section className="py-8 md:py-12 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center space-y-4">
            <Skeleton className="h-8 w-64 md:w-80 mx-auto" />
            <Skeleton className="h-4 w-96 mx-auto" />
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
              <Skeleton className="h-10 w-full sm:w-64" />
              <Skeleton className="h-10 w-full sm:w-32" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

