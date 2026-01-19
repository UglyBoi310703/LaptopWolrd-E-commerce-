"use client";

import { useEffect, useState, useTransition, useMemo } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import ProductCard from "@/components/customer/ProductCard";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toSlug } from "@/lib/slug";
import { Filter, Loader2 } from "lucide-react";
import { useWishlist } from "@/contexts/WishlistContext";
import { useCart } from "@/contexts/CartContext";
import { productService } from "@/services/productService";
import { categoryService } from "@/services/categoryService";
import { cartService } from "@/services/cartService";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { CategoryResponseDto, ProductResponseDto } from "@/types/api";
import { PaginationControls } from "@/components/ui/pagination-controls";

interface ProductListingProps {
  initialCategorySlug?: string | null;
}

export default function ProductListing({ initialCategorySlug }: ProductListingProps) {
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { isLoggedIn } = useAuth();
  const { refreshCart } = useCart();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const categoryParam = searchParams.get("cat") ?? searchParams.get("category");
  const brandParam = searchParams.get("brand");
  const [categories, setCategories] = useState<CategoryResponseDto[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<CategoryResponseDto | null>(null);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 50000000]);
  const [tempPriceRange, setTempPriceRange] = useState<[number, number]>([0, 50000000]);
  const [selectedBrandIds, setSelectedBrandIds] = useState<number[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [products, setProducts] = useState<ProductResponseDto[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [addingCartId, setAddingCartId] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'created_at' | 'popularity' | 'price' | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  // Load categories from API
  useEffect(() => {
    categoryService.getCategories().then((data) => {
      const list = Array.isArray(data) ? data : [];
      setCategories(list);
      
      const isCategoriesPage = pathname === "/categories";
      const normalized = toSlug(categoryParam ?? initialCategorySlug ?? "");
      
      if (isCategoriesPage || (!categoryParam && initialCategorySlug === null && !normalized)) {
        setShowAllCategories(true);
        setSelectedCategory(null);
      } else {
        const found = list.find((cat) => toSlug(cat.slug ?? cat.name) === normalized);
        if (found) {
          setSelectedCategory(found);
          setShowAllCategories(false);
          
          if (brandParam && found.brands?.length) {
            const matchedBrand = found.brands.find((b) => toSlug(b.slug ?? b.brand_name) === toSlug(brandParam));
            if (matchedBrand?.brand_id) {
              setSelectedBrandIds([matchedBrand.brand_id]);
            }
          }
        } else {
          setShowAllCategories(true);
          setSelectedCategory(null);
        }
      }
      
      setInitializing(false);
      setTempPriceRange(priceRange);
    });
  }, [categoryParam, initialCategorySlug, brandParam, pathname]);

  const handleCategoryChange = (category: CategoryResponseDto | null) => {
    // Sử dụng startTransition để navigation mượt mà hơn
    startTransition(() => {
      setSelectedCategory(category);
      setSelectedBrandIds([]);
      setShowAllCategories(category === null);
      
      if (category === null) {
        router.push("/categories");
      } else {
        const slug = category.slug ?? toSlug(category.name);
        router.push(`/categories/${slug}`);
      }
    });
  };

  const toggleBrand = (brandId: number) => {
    setSelectedBrandIds((prev) =>
      prev.includes(brandId) ? prev.filter((b) => b !== brandId) : [...prev, brandId]
    );
  };

  const handleTempPriceChange = (value: number[]) => {
    setTempPriceRange([value[0], value[1]]);
  };

  const handleTempPriceInputChange = (type: "min" | "max", value: string) => {
    const numValue = parseInt(value) || 0;
    if (type === "min") {
      setTempPriceRange([Math.min(numValue * 1000000, tempPriceRange[1]), tempPriceRange[1]]);
    } else {
      setTempPriceRange([tempPriceRange[0], Math.max(numValue * 1000000, tempPriceRange[0])]);
    }
  };

  const handleApplyPriceFilter = () => {
    setPriceRange(tempPriceRange);
  };

  const handleSortChange = (value: string) => {
    switch (value) {
      case 'price_asc':
        setSortBy('price');
        setSortOrder('asc');
        break;
      case 'price_desc':
        setSortBy('price');
        setSortOrder('desc');
        break;
      case 'newest':
        setSortBy('created_at');
        setSortOrder('desc');
        break;
      case 'popular':
        setSortBy('popularity');
        setSortOrder('desc');
        break;
      default:
        setSortBy(null);
        setSortOrder('desc');
        break;
    }
  };

  // Lấy tất cả brands từ tất cả categories khi chọn "Tất cả"
  const availableBrands = useMemo(() => {
    if (showAllCategories) {
      // Lấy tất cả brands từ tất cả categories và loại bỏ duplicate
      const allBrandsMap = new Map<number, { brand_id: number; brand_name: string; slug: string; image_url?: string; image_public_id?: string }>();
      
      categories.forEach((category) => {
        if (category.brands && Array.isArray(category.brands)) {
          category.brands.forEach((brand) => {
            if (!allBrandsMap.has(brand.brand_id)) {
              allBrandsMap.set(brand.brand_id, brand);
            }
          });
        }
      });
      
      return Array.from(allBrandsMap.values());
    } else {
      // Lấy brands từ category đã chọn
      return selectedCategory?.brands ?? [];
    }
  }, [showAllCategories, categories, selectedCategory]);

  // Reset page to 1 when filters change
  useEffect(() => {
    if (!initializing && page !== 1) {
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, selectedBrandIds, priceRange, showAllCategories, sortBy, sortOrder]);

  // Fetch products when filters or page change
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const res = await productService.getProducts({
          ...(selectedCategory && !showAllCategories ? { category_id: selectedCategory.category_id } : {}),
          brand_ids: selectedBrandIds,
          min_price: priceRange[0],
          max_price: priceRange[1],
          ...(sortBy ? { sort_by: sortBy, sort_order: sortOrder } : {}),
          page,
          limit,
        });
        
        // Handle different response formats
        let items: ProductResponseDto[] = [];
        let totalCount = 0;
        let totalPagesCount = 1;

        if (res && typeof res === 'object') {
          if ('items' in res) {
            items = Array.isArray(res.items) ? res.items : [];
            totalCount = res.total || 0;
            totalPagesCount = res.totalPages || Math.ceil(totalCount / limit) || 1;
          } else if ('data' in res && Array.isArray(res.data)) {
            items = res.data;
            totalCount = res.total || items.length;
            totalPagesCount = res.totalPages || Math.ceil(totalCount / limit) || 1;
          } else if (Array.isArray(res)) {
            items = res;
            totalCount = res.length;
            totalPagesCount = 1;
          }
        } else if (Array.isArray(res)) {
          items = res;
          totalCount = res.length;
          totalPagesCount = 1;
        }
        
        // Delay nhẹ để transition mượt hơn
        await new Promise(resolve => setTimeout(resolve, 100));
        
        setProducts(items);
        setTotalProducts(totalCount);
        setTotalPages(totalPagesCount);
      } catch (error) {
        console.error("Failed to load products", error);
        setProducts([]);
        setTotalProducts(0);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    };
    
    if (!initializing) {
      fetchProducts();
    }
  }, [selectedCategory, selectedBrandIds, priceRange, showAllCategories, initializing, sortBy, sortOrder, page, limit]);

  const handleAddToCart = async (product: ProductResponseDto) => {
    if (!isLoggedIn) {
      toast.warning("Vui lòng đăng nhập để thêm vào giỏ hàng");
      return;
    }
    
    // Validate available quantity
    const availableQuantity = product.available_quantity !== undefined 
      ? product.available_quantity 
      : (product.stock_quantity ?? 0);
    
    if (availableQuantity <= 0) {
      toast.error("Sản phẩm đã hết hàng");
      return;
    }
    
    try {
      setAddingCartId(product.product_id);
      await cartService.addToCart(product.product_id, 1);
      await refreshCart();
      toast.success("Đã thêm vào giỏ hàng", { description: product.product_name });
    } catch (error: any) {
      toast.error("Không thể thêm vào giỏ hàng", { description: error?.message });
    } finally {
      setAddingCartId(null);
    }
  };

  const SidebarContent = () => (
    <div className="space-y-8 ">
      <div>
        <h3 className="font-semibold text-lg mb-4">Danh mục</h3>
        <div className="space-y-2">
          {/* "Tất cả" option */}
          <button
            onClick={() => {
              handleCategoryChange(null);
              setIsFilterOpen(false);
            }}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left",
              "transition-all duration-200 ease-in-out",
              showAllCategories
                ? "bg-red-600 text-primary-foreground"
                : "hover:bg-muted"
            )}
          >
            <span>Tất cả</span>
          </button>
          {categories.map((category) => {
            return (
              <button
                key={category.slug ?? category.category_id}
                onClick={() => {
                  handleCategoryChange(category);
                  setIsFilterOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left",
                  "transition-all duration-200 ease-in-out",
                  selectedCategory?.category_id === category.category_id && !showAllCategories
                    ? "bg-red-600 text-primary-foreground"
                    : "hover:bg-muted"
                )}
              >
                <span>{category.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t pt-8">
        <h3 className="font-semibold text-lg mb-4">Khoảng giá</h3>
        <div className="space-y-6">
          <div className="space-y-3">
            <Slider
              min={0}
              max={50000000}
              step={1000000}
              value={tempPriceRange}
              onValueChange={handleTempPriceChange}
              className="my-4 [&_[role=slider]]:bg-red-600 [&_[role=slider]]:border-red-600 [&_[role=slider]]:shadow-lg [&_[role=slider]]:shadow-red-200"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted-foreground font-medium">Từ</label>
              <input
                type="number"
                value={Math.floor(tempPriceRange[0] / 1000000)}
                onChange={(e) => handleTempPriceInputChange("min", e.target.value)}
                className="px-3 py-2 border border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent text-sm"
                placeholder="0"
              />
              <span className="text-xs text-muted-foreground">triệu</span>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted-foreground font-medium">Đến</label>
              <input
                type="number"
                value={Math.floor(tempPriceRange[1] / 1000000)}
                onChange={(e) => handleTempPriceInputChange("max", e.target.value)}
                className="px-3 py-2 border border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent text-sm"
                placeholder="50"
              />
              <span className="text-xs text-muted-foreground">triệu</span>
            </div>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            <p className="text-sm font-medium text-red-700">
              {(tempPriceRange[0] / 1000000).toFixed(0)}tr - {(tempPriceRange[1] / 1000000).toFixed(0)}tr
            </p>
          </div>

          {/* Apply Button */}
          <Button 
            onClick={handleApplyPriceFilter}
            className="w-full bg-red-600 hover:bg-red-700"
          >
            Áp dụng
          </Button>
        </div>
      </div>

      <div className="border-t pt-8 ">
        <h3 className="font-semibold text-lg mb-4">Hãng</h3>
        <div className="space-y-3">
          {availableBrands.length > 0 ? (
            availableBrands.map((brand) => (
            <div key={brand.brand_id} className="flex items-center space-x-2">
              <Checkbox
                id={brand.slug ?? String(brand.brand_id)}
                checked={selectedBrandIds.includes(brand.brand_id)}
                onCheckedChange={() => toggleBrand(brand.brand_id)}
              />
              <Label
                htmlFor={brand.slug ?? String(brand.brand_id)}
                className="text-sm cursor-pointer hover:text-primary"
              >
                {brand.brand_name}
              </Label>
            </div>
          ))
          ) : (
            <p className="text-sm text-muted-foreground">Chưa có hãng nào</p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
        <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
         

          {/* <div className="text-sm text-muted-foreground mb-8">
            Trang chủ / <span className="text-foreground">{showAllCategories ? "Tất cả" : selectedCategory?.name ?? "Sản phẩm"}</span>
          </div> */}

          <div className="lg:hidden mb-6">
            <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="w-full">
                  <Filter className="mr-2 h-4 w-4" />
                  Bộ lọc & Danh mục
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Bộ lọc sản phẩm</SheetTitle>
                </SheetHeader>
                <div className="mt-6">
                  <SidebarContent />
                </div>
              </SheetContent>
            </Sheet>
          </div>

          <div className="grid lg:grid-cols-4 gap-8">
            <aside className="hidden lg:block">
              <div className="sticky top-24 max-h-[calc(100vh-100px)] overflow-y-auto">
                <SidebarContent />
              </div>
            </aside>

            <div className="lg:col-span-3 ">
              <div className="flex items-center justify-end mb-6">
                <select 
                  className="border rounded-lg px-4 py-2 text-sm bg-background cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                  onChange={(e) => handleSortChange(e.target.value)}
                  value={
                    sortBy === 'price' && sortOrder === 'asc' ? 'price_asc' :
                    sortBy === 'price' && sortOrder === 'desc' ? 'price_desc' :
                    sortBy === 'created_at' ? 'newest' :
                    sortBy === 'popularity' ? 'popular' :
                    'default'
                  }
                  disabled={loading || isPending}
                >
                  <option value="default">Mặc định</option>
                  <option value="price_asc">Giá thấp đến cao</option>
                  <option value="price_desc">Giá cao đến thấp</option>
                  <option value="newest">Mới nhất</option>
                  <option value="popular">Phổ biến</option>
                </select>
              </div>
              {/* Products Grid với smooth transition */}
              <div 
                className={cn(
                  "grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6",
                  "transition-opacity duration-300 ease-in-out",
                  loading && "opacity-60"
                )}
              >
                {loading && products.length === 0 ? (
                  // Skeleton loading chỉ khi chưa có products
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="space-y-4">
                      <Skeleton className="aspect-square w-full rounded-lg" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  ))
                ) : (
                  <>
                    {products.map((product) => (
                      <div
                        key={product.product_id}
                        className="animate-in fade-in duration-300"
                      >
                        <ProductCard
                          {...product}
                          showAddToCart
                          slug={product.slug}
                          isInWishlist={isInWishlist(product.product_id)}
                          onAddToWishlist={() => toggleWishlist(product.product_id, product.product_name)}
                          onAddToCart={() => handleAddToCart(product)}
                        />
                      </div>
                    ))}
                    {products.length === 0 && !loading && (
                      <div className="col-span-full text-center py-12">
                        <p className="text-muted-foreground text-lg">Không có sản phẩm</p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-12">
                  <PaginationControls
                    page={page}
                    totalPages={totalPages}
                    total={totalProducts}
                    limit={limit}
                    onPageChange={(newPage) => setPage(newPage)}
                    loading={loading}
                  />
                </div>
              )}
            </div>
          </div>
        </main>

      <Footer />
    </div>
  );
}