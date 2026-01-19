"use client";

// FeaturedSectionSplit.tsx
import FeaturedMobileLayout from "../featured/FeaturedMobileLayout";
import FeaturedTabletLayout from "../featured/FeaturedTabletLayout";
import FeaturedDesktopLayout from "../featured/FeaturedDesktopLayout";
import { useRouter } from "next/navigation";
import { useWishlist } from "@/contexts/WishlistContext";

interface FeaturedSectionSplitProps {
  title: string;
  products: any[];
  categorySlug: string;
}

const FeaturedSectionSplit = ({
  title,
  products,
  categorySlug,
}: FeaturedSectionSplitProps) => {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const titleKey = title.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

  return (
    <section className="relative py-8 sm:py-10 md:py-12 lg:py-10 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-muted/20 to-background pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary)/0.08),transparent_50%)] pointer-events-none" />

      <div className="container pl-[0!important] pr-[0!important] mx-auto relative z-10">
        <FeaturedMobileLayout 
          title={title}
          products={products}
          categorySlug={categorySlug}
          titleKey={titleKey}
          isInWishlist={isInWishlist}
          toggleWishlist={toggleWishlist}
        />

        <FeaturedTabletLayout
          title={title}
          products={products}
          categorySlug={categorySlug}
          titleKey={titleKey}
          isInWishlist={isInWishlist}
          toggleWishlist={toggleWishlist}
        />

        <FeaturedDesktopLayout
          title={title}
          products={products}
          categorySlug={categorySlug}
          titleKey={titleKey}
          isInWishlist={isInWishlist}
          toggleWishlist={toggleWishlist}
        />
      </div>
    </section>
  );
};

export default FeaturedSectionSplit;