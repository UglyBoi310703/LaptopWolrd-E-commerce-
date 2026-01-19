"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import ProductCard from "@/components/customer/ProductCard";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { productService } from "@/services/productService";
import { useWishlist } from "@/contexts/WishlistContext";
import { Filter, Loader2 } from "lucide-react";
import { ProductResponseDto } from "@/types/api";
import { toast } from "sonner";
import { PaginationControls } from "@/components/ui/pagination-controls";

type SortOption = "default" | "price-asc" | "price-desc" | "newest" | "popular";

function SearchPageContent() {
    const searchParams = useSearchParams();
    const { toggleWishlist, isInWishlist } = useWishlist();

    const [isMounted, setIsMounted] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [products, setProducts] = useState<ProductResponseDto[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [priceRange, setPriceRange] = useState<[number, number]>([0, 50000000]); // Applied price range
    const [tempPriceRange, setTempPriceRange] = useState<[number, number]>([0, 50000000]); // Temporary price range (while user is adjusting)
    const [sortBy, setSortBy] = useState<SortOption>("default");
    const [showFilters, setShowFilters] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const limit = 20;

    // Mount detection
    useEffect(() => {
        setIsMounted(true);
        // Initialize temp price range to match applied price range
        setTempPriceRange(priceRange);
    }, []);

    // Load search query from URL
    useEffect(() => {
        if (!isMounted) return;

        const query = searchParams.get("q") || "";
        setSearchQuery(query);
        setPage(1); // Reset to page 1 when search query changes
    }, [searchParams, isMounted]);

    // Load products when search query, price range, sort, or page changes
    useEffect(() => {
        if (isMounted) {
            loadProducts();
        }
    }, [searchQuery, priceRange, sortBy, page, isMounted]);

    const loadProducts = async () => {
        if (!searchQuery.trim()) {
            setProducts([]);
            setTotal(0);
            setTotalPages(0);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            // Map sort option to API format
            let sortByApi: 'created_at' | 'popularity' | 'price' | undefined;
            let sortOrder: 'asc' | 'desc' | undefined;

            switch (sortBy) {
                case "price-asc":
                    sortByApi = 'price';
                    sortOrder = 'asc';
                    break;
                case "price-desc":
                    sortByApi = 'price';
                    sortOrder = 'desc';
                    break;
                case "newest":
                    sortByApi = 'created_at';
                    sortOrder = 'desc';
                    break;
                case "popular":
                    sortByApi = 'popularity';
                    sortOrder = 'desc';
                    break;
                default:
                    sortByApi = undefined;
                    sortOrder = undefined;
            }

            const filters: any = {
                page,
                limit,
                search: searchQuery.trim(),
                min_price: priceRange[0],
                max_price: priceRange[1],
            };

            if (sortByApi) {
                filters.sort_by = sortByApi;
            }
            if (sortOrder) {
                filters.sort_order = sortOrder;
            }

            const response = await productService.getProducts(filters);
            
            // Handle different response formats
            let items: ProductResponseDto[] = [];
            let totalCount = 0;
            let totalPagesCount = 1;

            if (response && typeof response === 'object') {
                // Check if it's a paginated response
                if ('items' in response || 'data' in response) {
                    items = response.items || response.data || [];
                    totalCount = response.total || 0;
                    totalPagesCount = response.totalPages || Math.ceil(totalCount / limit) || 1;
                } else if (Array.isArray(response)) {
                    // Direct array response
                    items = response;
                    totalCount = response.length;
                    totalPagesCount = 1;
                }
            } else if (Array.isArray(response)) {
                items = response;
                totalCount = response.length;
                totalPagesCount = 1;
            }

            setProducts(items);
            setTotal(totalCount);
            setTotalPages(totalPagesCount);
        } catch (err: any) {
            console.error("Failed to load products", err);
            setError(err?.message || "Không thể tải danh sách sản phẩm");
            toast.error(err?.message || "Không thể tải danh sách sản phẩm");
            setProducts([]);
            setTotal(0);
            setTotalPages(0);
        } finally {
            setLoading(false);
        }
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
        setPage(1); // Reset to page 1 when price filter is applied
    };

    const handleSortChange = (newSort: SortOption) => {
        setSortBy(newSort);
        setPage(1); // Reset to page 1 when sort changes
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(price);
    };

    return (
        <div className="min-h-screen flex flex-col" suppressHydrationWarning>
            <Header />
            <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
                {/* Search Results Header */}
                {isMounted && (
                    <div className="mb-8 text-center" suppressHydrationWarning>
                        <h2 className="text-3xl md:text-3xl font-bold mb-2">
                            {searchQuery ? "Kết quả tìm kiếm" : "Tìm kiếm sản phẩm"}
                        </h2>
                        {searchQuery ? (
                            <p className="text-gray-600 text-lg">
                                "{searchQuery}" - Tìm thấy <span className="font-bold text-red-600">{total}</span> sản phẩm
                            </p>
                        ) : (
                            <p className="text-gray-600 text-lg">
                                Nhập từ khóa để tìm kiếm sản phẩm
                            </p>
                        )}
                    </div>
                )}

                {/* Desktop Layout */}
                {isMounted && (
                    <div className="grid lg:grid-cols-5 gap-8" suppressHydrationWarning>
                        {/* Sidebar - Filters (Desktop) */}
                        <aside className="hidden lg:block lg:col-span-1" suppressHydrationWarning>
                            <div className="bg-gray-50 rounded-lg p-6 sticky top-24 max-h-[calc(100vh-100px)] overflow-y-auto" suppressHydrationWarning>
                                <h3 className="font-bold text-lg mb-6">Bộ lọc</h3>
                                {/* Price Range */}
                                <div className="border-t pt-8 mb-5">
                                    <h3 className="font-semibold text-lg mb-4">Khoảng giá</h3>
                                    <div className="space-y-6">
                                        {/* Custom Slider */}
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

                                        {/* Price Display with Input Fields */}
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

                                        {/* Price Summary */}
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

                                {/* Sort By */}
                                <div>
                                    <h4 className="font-semibold text-base mb-4">Sắp xếp theo</h4>
                                    <div className="space-y-2">
                                        {[
                                            { value: "default", label: "Mặc định" },
                                            { value: "price-asc", label: "Giá thấp → cao" },
                                            { value: "price-desc", label: "Giá cao → thấp" },
                                            { value: "newest", label: "Mới nhất" },
                                            { value: "popular", label: "Phổ biến" },
                                        ].map((option) => (
                                            <label key={option.value} className="flex items-center gap-3 cursor-pointer group">
                                                <input
                                                    type="radio"
                                                    name="sort"
                                                    value={option.value}
                                                    checked={sortBy === option.value}
                                                    onChange={(e) => handleSortChange(e.target.value as SortOption)}
                                                    className="w-4 h-4 accent-red-600"
                                                />
                                                <span className="text-sm text-gray-700 group-hover:text-red-600 transition-colors">
                                                    {option.label}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </aside>

                        {/* Products Grid */}
                        <div className="lg:col-span-4">
                            {/* Mobile Filter Toggle */}
                            <div className="lg:hidden mb-6 flex items-center justify-between" suppressHydrationWarning>
                                <p className="text-sm text-gray-600">
                                    {total} sản phẩm
                                </p>
                                <Button
                                    onClick={() => setShowFilters(true)}
                                    variant="outline"
                                    size="sm"
                                    className="border-red-600 text-red-600 hover:bg-red-50 gap-2"
                                >
                                    <Filter className="w-4 h-4" />
                                    Bộ lọc
                                </Button>
                            </div>

                            {/* Mobile Filter Sheet */}
                            <Sheet open={showFilters} onOpenChange={setShowFilters}>
                                <SheetContent side="left" className="w-[300px] sm:w-96 p-0 overflow-y-auto">
                                    <div className="p-6 space-y-6">
                                        <SheetHeader>
                                            <SheetTitle>Bộ lọc</SheetTitle>
                                        </SheetHeader>

                                        {/* Price Filter */}
                                        <div className="border-b pb-6">
                                            <h3 className="font-semibold text-base mb-4">Khoảng giá</h3>
                                            <div className="space-y-6">
                                                {/* Custom Slider */}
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

                                                {/* Price Display with Input Fields */}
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

                                                {/* Price Summary */}
                                                <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                                                    <p className="text-sm font-medium text-red-700">
                                                        {(tempPriceRange[0] / 1000000).toFixed(0)}tr - {(tempPriceRange[1] / 1000000).toFixed(0)}tr
                                                    </p>
                                                </div>

                                                {/* Apply Button */}
                                                <Button 
                                                    onClick={() => {
                                                        handleApplyPriceFilter();
                                                        setShowFilters(false); // Close filter sheet after applying
                                                    }}
                                                    className="w-full bg-red-600 hover:bg-red-700"
                                                >
                                                    Áp dụng
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Sort By */}
                                        <div>
                                            <h4 className="font-semibold text-base mb-4">Sắp xếp theo</h4>
                                            <div className="space-y-2">
                                                {[
                                                    { value: "default", label: "Mặc định" },
                                                    { value: "price-asc", label: "Giá thấp → cao" },
                                                    { value: "price-desc", label: "Giá cao → thấp" },
                                                    { value: "newest", label: "Mới nhất" },
                                                    { value: "popular", label: "Phổ biến" },
                                                ].map((option) => (
                                                    <label key={option.value} className="flex items-center gap-3 cursor-pointer group">
                                                        <input
                                                            type="radio"
                                                            name="sort-mobile"
                                                            value={option.value}
                                                            checked={sortBy === option.value}
                                                            onChange={(e) => setSortBy(e.target.value as SortOption)}
                                                            className="w-4 h-4 accent-red-600"
                                                        />
                                                        <span className="text-sm text-gray-700 group-hover:text-red-600 transition-colors">
                                                            {option.label}
                                                        </span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </SheetContent>
                            </Sheet>

                            {/* Products Grid */}
                            {loading ? (
                                <div className="flex items-center justify-center py-20">
                                    <Loader2 className="w-8 h-8 animate-spin text-red-600" />
                                </div>
                            ) : error ? (
                                <div className="flex flex-col items-center justify-center py-20">
                                    <h3 className="text-2xl font-semibold text-gray-700 mb-2">
                                        Có lỗi xảy ra
                                    </h3>
                                    <p className="text-gray-500 text-center max-w-md mb-4">
                                        {error}
                                    </p>
                                    <Button
                                        onClick={() => loadProducts()}
                                        className="bg-red-600 hover:bg-red-700"
                                    >
                                        Thử lại
                                    </Button>
                                </div>
                            ) : !searchQuery.trim() ? (
                                <div className="flex flex-col items-center justify-center py-20">
                                    <h3 className="text-2xl font-semibold text-gray-700 mb-2">
                                        Nhập từ khóa để tìm kiếm
                                    </h3>
                                    <p className="text-gray-500 text-center max-w-md">
                                        Sử dụng thanh tìm kiếm ở trên để tìm sản phẩm bạn muốn.
                                    </p>
                                </div>
                            ) : products.length > 0 ? (
                                <>
                                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6" suppressHydrationWarning>
                                        {products.map((product) => (
                                            <ProductCard
                                                key={product.product_id}
                                                product_id={product.product_id}
                                                product_name={product.product_name}
                                                slug={product.slug}
                                                selling_price={product.selling_price}
                                                original_price={product.original_price}
                                                images={product.images}
                                                reviews={product.reviews}
                                                is_featured={product.is_featured}
                                                is_flash_sale={product.is_flash_sale}
                                                flash_sale_price={product.flash_sale_price}
                                                sold_count={product.sold_count}
                                                stock_quantity={product.stock_quantity}
                                                available_quantity={product.available_quantity}
                                                showAddToCart
                                                isInWishlist={isInWishlist(product.product_id)}
                                                onAddToWishlist={() =>
                                                    toggleWishlist(product.product_id, product.product_name)
                                                }
                                            />
                                        ))}
                                    </div>
                                    {/* Pagination */}
                                    {totalPages > 1 && (
                                        <div className="mt-8">
                                            <PaginationControls
                                                page={page}
                                                totalPages={totalPages}
                                                total={total}
                                                limit={limit}
                                                onPageChange={(newPage) => setPage(newPage)}
                                                loading={loading}
                                            />
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-20">
                                    <h3 className="text-2xl font-semibold text-gray-700 mb-2">
                                        Không tìm thấy sản phẩm
                                    </h3>
                                    <p className="text-gray-500 text-center max-w-md">
                                        Xin lỗi, không có sản phẩm nào khớp với tiêu chí tìm kiếm của bạn.
                                        Hãy thử thay đổi bộ lọc hoặc tìm kiếm với từ khóa khác.
                                    </p>
                                    <Button
                                        onClick={() => window.location.href = "/products"}
                                        className="mt-6 bg-red-600 hover:bg-red-700"
                                    >
                                        Xem danh mục
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
}

export default function SearchPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <SearchPageContent />
        </Suspense>
    );
}
