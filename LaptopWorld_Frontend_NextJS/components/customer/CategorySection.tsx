import Link from "next/link";
import ProductCard from "@/components/customer/ProductCard";
import { Product } from "@/data/products";
import { Laptop, Gamepad2, Feather, Palette, GraduationCap, Hand, ChevronRight } from "lucide-react";
import { toSlug } from "@/lib/slug";

interface CategorySectionProps {
  title: string;
  brands: string[];
  products: Product[];
  categoryName: string;
  mainCategories?: { name: string; path: string }[];
  subCategories?: { name: string; icon: string }[];
  banners?: {
    image: string;
    alt: string;
  }[];
  isInWishlist?: (productId: number) => boolean;
  onToggleWishlist?: (productId: number, productName: string) => void;
}

const iconMap: Record<string, any> = {
  laptop: Laptop,
  gaming: Gamepad2,
  thin: Feather,
  design: Palette,
  student: GraduationCap,
  touch: Hand,
};

const CategorySection = ({
  title,
  brands,
  products,
  categoryName,
  mainCategories,
  subCategories,
  banners,
  isInWishlist,
  onToggleWishlist
}: CategorySectionProps) => {
  const categorySlug = toSlug(categoryName);
  return (
    <section className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 md:py-12 border-t">
      {/* Main Category Tabs */}
      {mainCategories && mainCategories.length > 0 && (
        <div className="mb-3 sm:mb-4">
          <nav className="flex items-center gap-0 overflow-x-auto border-b border-border scrollbar-hide">
            {mainCategories.map((cat, index) => (
              <Link
                key={cat.name}
                href={cat.path}
                className={`px-4 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm md:text-base font-semibold whitespace-nowrap transition-colors border-b-2 ${cat.name === title
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
              >
                {cat.name}
              </Link>
            ))}
          </nav>
        </div>
      )}

      {/* Sub Categories with Icons */}
      {subCategories && subCategories.length > 0 && (
        <div className="mb-4 sm:mb-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {subCategories.map((subCat) => {
              const Icon = iconMap[subCat.icon] || Laptop;
              return (
                <Link
                  key={subCat.name}
                  href={`/categories/${categorySlug}`}
                  className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 rounded-lg bg-muted hover:bg-muted/80 transition-colors whitespace-nowrap"
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="text-xs sm:text-sm font-medium">{subCat.name}</span>
                </Link>
              );
            })}
            <button className="flex items-center gap-1 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap">
              <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Brand Pills */}
      <div className="mb-4 sm:mb-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {brands.map((brand) => (
            <Link
              key={brand}
              href={`/categories/${categorySlug}?brand=${encodeURIComponent(brand)}`}
              className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-full border border-border bg-background hover:border-primary hover:text-primary transition-colors whitespace-nowrap text-xs sm:text-sm font-medium"
            >
              {brand}
            </Link>
          ))}
          <Link
            href={`/categories/${categorySlug}`}
            className="flex items-center gap-1 px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-primary hover:underline whitespace-nowrap"
          >
            Xem tất cả
            <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4" />
          </Link>
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-6 mb-6 sm:mb-8">
        {products.slice(0, 10).map((product) => (
          <ProductCard
            key={product.id}
            {...product}
            showAddToCart
            isInWishlist={isInWishlist ? isInWishlist(product.id) : false}
            onAddToWishlist={onToggleWishlist ? () => onToggleWishlist(product.id, product.name) : undefined}
          />
        ))}
      </div>

      {/* Banners */}
      {banners && banners.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 md:gap-6 mt-4 sm:mt-6 md:mt-8">
          {banners.map((banner, index) => (
            <div key={index} className="rounded-lg sm:rounded-xl overflow-hidden">
              <img
                src={banner.image}
                alt={banner.alt}
                className="w-full h-auto object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default CategorySection;
