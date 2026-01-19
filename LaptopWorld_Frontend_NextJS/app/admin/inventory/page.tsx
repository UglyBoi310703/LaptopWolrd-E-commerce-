"use client"
import { useState, useEffect } from "react";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Search, ChevronDown, AlertTriangle, Warehouse, RefreshCw, Loader2 } from "lucide-react";
import { warehouseService } from "@/services/warehouseService";
import { categoryService } from "@/services/categoryService";
import { InventoryItemResponseDto, InventoryStatus, InventoryStatsResponseDto, CategoryResponseDto } from "@/types/api";
import { useToast } from "@/hooks/use-toast";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface StatusConfig {
    label: string;
    color: string;
    badge: string;
    icon: React.ReactNode;
}

const statusConfig: Record<InventoryStatus, StatusConfig> = {
    "in-stock": {
        label: "Còn hàng",
        color: "text-green-600",
        badge: "bg-green-100 text-green-800",
        icon: <div className="w-2 h-2 bg-green-600 rounded-full" />,
    },
    "low-stock": {
        label: "Sắp hết",
        color: "text-yellow-600",
        badge: "bg-yellow-100 text-yellow-800",
        icon: <AlertTriangle className="w-4 h-4 text-yellow-600" />,
    },
    "out-of-stock": {
        label: "Hết hàng",
        color: "text-red-600",
        badge: "bg-red-100 text-red-800",
        icon: <div className="w-2 h-2 bg-red-600 rounded-full" />,
    },
};

export default function AdminInventory() {
    const authorized = useRequireRole("ADMIN");
    const { toast } = useToast();
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<InventoryStatus | "all">("all");
    const [inventory, setInventory] = useState<InventoryItemResponseDto[]>([]);
    const [stats, setStats] = useState<InventoryStatsResponseDto>({
        all: 0,
        "in-stock": 0,
        "low-stock": 0,
        "out-of-stock": 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
    const [categories, setCategories] = useState<CategoryResponseDto[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<string>("all");

    // Debounce search query
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery);
        }, 500);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    useEffect(() => {
        if (authorized) {
            fetchCategories();
            fetchInventory();
            fetchStats();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authorized, statusFilter, debouncedSearchQuery]);

    const fetchCategories = async () => {
        try {
            const data = await categoryService.getCategories(null, true, null);
            setCategories(data);
        } catch (err: any) {
            console.error("Error fetching categories:", err);
        }
    };

    const fetchInventory = async () => {
        try {
            setLoading(true);
            setError(null);
            const query: { search?: string; status?: InventoryStatus | "all" } = {};
            if (debouncedSearchQuery) {
                query.search = debouncedSearchQuery;
            }
            if (statusFilter !== "all") {
                query.status = statusFilter;
            }
            const data = await warehouseService.getInventory(query);
            setInventory(data);
        } catch (err: any) {
            console.error("Error fetching inventory:", err);
            setError(err.message || "Không thể tải dữ liệu tồn kho");
            toast({
                title: "Lỗi",
                description: err.message || "Không thể tải dữ liệu tồn kho",
                variant: "destructive",
            });
            setInventory([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const data = await warehouseService.getInventoryStats();
            setStats(data);
        } catch (err: any) {
            console.error("Error fetching inventory stats:", err);
        }
    };

    if (!authorized) {
        return null;
    }

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
            notation: "compact",
            maximumFractionDigits: 1,
        }).format(amount);
    };

    const counts = stats;

    // Filter inventory by category (client-side)
    const filteredInventory = selectedCategory === "all" 
        ? inventory 
        : inventory.filter((item) => {
            const selectedCategoryName = categories.find(c => c.category_id.toString() === selectedCategory)?.name;
            return item.category === selectedCategoryName;
        });

    // Get low-stock items for warning
    const lowStockItems = filteredInventory.filter(item => item.status === "low-stock");

    return (
        <AdminLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-2">
                            <Warehouse className="w-8 h-8 text-blue-500" />
                            Quản lý kho hàng
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Kiểm soát tồn kho và cung cấp
                        </p>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <Card className="w-full">
                        <CardContent className="p-3 sm:p-4">
                            <div className="flex items-center gap-2 sm:gap-3">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                                    <Warehouse className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-muted-foreground text-xs sm:text-sm truncate">Tổng sản phẩm</p>
                                    <p className="text-xl sm:text-2xl font-bold truncate">
                                        {loading ? <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" /> : counts.all}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="w-full">
                        <CardContent className="p-3 sm:p-4">
                            <div className="flex items-center gap-2 sm:gap-3">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
                                    <div className="w-2 h-2 bg-green-600 rounded-full" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-muted-foreground text-xs sm:text-sm truncate">Còn hàng</p>
                                    <p className="text-xl sm:text-2xl font-bold truncate">
                                        {loading ? <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" /> : counts["in-stock"]}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="w-full">
                        <CardContent className="p-3 sm:p-4">
                            <div className="flex items-center gap-2 sm:gap-3">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-yellow-100 flex items-center justify-center flex-shrink-0">
                                    <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-600" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-muted-foreground text-xs sm:text-sm truncate">Sắp hết</p>
                                    <p className="text-xl sm:text-2xl font-bold text-yellow-600 truncate">
                                        {loading ? <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" /> : counts["low-stock"]}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="w-full">
                        <CardContent className="p-3 sm:p-4">
                            <div className="flex items-center gap-2 sm:gap-3">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                                    <div className="w-2 h-2 bg-red-600 rounded-full" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-muted-foreground text-xs sm:text-sm truncate">Hết hàng</p>
                                    <p className="text-xl sm:text-2xl font-bold text-red-600 truncate">
                                        {loading ? <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" /> : counts["out-of-stock"]}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Low Stock Warning Alert */}
                {!loading && lowStockItems.length > 0 && (
                    <Alert className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
                        <AlertTriangle className="h-5 w-5 text-yellow-600" />
                        <AlertTitle className="text-yellow-800 dark:text-yellow-200 font-semibold">
                            Cảnh báo: {lowStockItems.length} sản phẩm sắp hết hàng
                        </AlertTitle>
                        <AlertDescription className="text-yellow-700 dark:text-yellow-300 mt-2">
                            Các sản phẩm này đang ở mức tồn kho thấp và cần được đặt hàng bổ sung sớm để tránh tình trạng hết hàng.
                            {statusFilter !== "low-stock" && (
                                <Button
                                    variant="link"
                                    className="p-0 h-auto ml-1 text-yellow-700 dark:text-yellow-300 underline"
                                    onClick={() => setStatusFilter("low-stock")}
                                >
                                    Xem chi tiết
                                </Button>
                            )}
                        </AlertDescription>
                    </Alert>
                )}

                {/* Filters - Mobile */}
                <div className="space-y-3 lg:hidden">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="w-full justify-between">
                                <span>
                                    {statusFilter === "all"
                                        ? "Tất cả trạng thái"
                                        : statusConfig[statusFilter as InventoryStatus].label}
                                </span>
                                <ChevronDown className="w-4 h-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-full" align="start">
                            <DropdownMenuItem onClick={() => setStatusFilter("all")}>
                                Tất cả ({counts.all})
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFilter("in-stock")}>
                                Còn hàng ({counts["in-stock"]})
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFilter("low-stock")}>
                                Sắp hết ({counts["low-stock"]})
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFilter("out-of-stock")}>
                                Hết hàng ({counts["out-of-stock"]})
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Tất cả danh mục" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Tất cả danh mục</SelectItem>
                            {categories.map((category) => (
                                <SelectItem key={category.category_id} value={category.category_id.toString()}>
                                    {category.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Tìm kiếm sản phẩm..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>

                {/* Filters - Desktop */}
                <div className="hidden lg:grid grid-cols-[1fr_auto_auto] gap-4 items-center">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Tìm kiếm sản phẩm hoặc SKU..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                        <SelectTrigger className="w-[200px]">
                            <SelectValue placeholder="Tất cả danh mục" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Tất cả danh mục</SelectItem>
                            {categories.map((category) => (
                                <SelectItem key={category.category_id} value={category.category_id.toString()}>
                                    {category.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <div className="flex flex-wrap gap-2">
                        {(
                            [
                                "all",
                                "in-stock",
                                "low-stock",
                                "out-of-stock",
                            ] as const
                        ).map((status) => {
                            const label = status === "all" ? "Tất cả" : statusConfig[status as InventoryStatus].label;
                            return (
                                <Button
                                    key={status}
                                    variant={statusFilter === status ? "default" : "outline"}
                                    onClick={() => setStatusFilter(status)}
                                    className="relative"
                                >
                                    {label}
                                    <Badge variant="secondary" className="ml-2">
                                        {status === "all" ? counts.all : counts[status as InventoryStatus]}
                                    </Badge>
                                </Button>
                            );
                        })}
                    </div>
                </div>

                {/* Card View - Mobile */}
                <div className="space-y-4 lg:hidden">
                    {loading ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground mb-4" />
                                <p className="text-muted-foreground">Đang tải dữ liệu...</p>
                            </CardContent>
                        </Card>
                    ) : error ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <AlertTriangle className="w-12 h-12 text-destructive mb-4" />
                                <p className="text-destructive font-semibold mb-2">Có lỗi xảy ra</p>
                                <p className="text-muted-foreground text-sm">{error}</p>
                                <Button onClick={fetchInventory} variant="outline" className="mt-4">
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Thử lại
                                </Button>
                            </CardContent>
                        </Card>
                    ) : filteredInventory.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <Warehouse className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
                                <p className="text-muted-foreground">
                                    Không tìm thấy sản phẩm nào
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        filteredInventory.map((item) => (
                            <Card 
                                key={item.id} 
                                className={`overflow-hidden ${
                                    item.status === "low-stock" 
                                        ? "border-yellow-500 border-2 bg-yellow-50/50 dark:bg-yellow-950/10" 
                                        : ""
                                }`}
                            >
                                <CardContent className="p-4 space-y-3">
                                    <div>
                                        <div className="flex items-start justify-between gap-2 mb-2">
                                            <div className="flex-1">
                                                <h3 className="font-semibold line-clamp-2">
                                                    {item.productName}
                                                </h3>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    SKU: {item.sku}
                                                </p>
                                            </div>
                                            <Badge className={statusConfig[item.status].badge}>
                                                {statusConfig[item.status].label}
                                            </Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            {item.category}
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-sm">
                                        <div>
                                            <p className="text-muted-foreground text-xs">
                                                Tồn kho
                                            </p>
                                            <p className="text-lg font-bold">
                                                {item.totalStock}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground text-xs">
                                                Đã bán
                                            </p>
                                            <p className="text-lg font-bold">
                                                {item.sold_count}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-sm bg-muted/50 p-2 rounded">
                                        <div>
                                            <p className="text-muted-foreground text-xs">
                                                Chi phí
                                            </p>
                                            <p className="font-semibold">
                                                {formatCurrency(item.cost)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground text-xs">
                                                Giá trị
                                            </p>
                                            <p className="font-semibold">
                                                {formatCurrency(item.cost)}
                                            </p>
                                        </div>
                                    </div>

                                    {item.warehouseLocations && item.warehouseLocations.length > 0 && (
                                        <div>
                                            <p className="text-muted-foreground text-xs mb-2">
                                                Kho: {item.warehouseLocations.map((w) => w.name).join(", ")}
                                            </p>
                                            <div className="flex gap-1">
                                                {item.warehouseLocations.map((warehouse, idx) => (
                                                    <Badge
                                                        key={warehouse.id || idx}
                                                        variant="outline"
                                                        className="text-xs"
                                                    >
                                                        {warehouse.name}: {warehouse.stock}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <Button variant="outline" className="w-full gap-2">
                                        <RefreshCw className="w-4 h-4" />
                                        Đặt hàng lại
                                    </Button>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>

                {/* Table View - Desktop */}
                <div className="hidden lg:block">
                    {loading ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground mb-4" />
                                <p className="text-muted-foreground">Đang tải dữ liệu...</p>
                            </CardContent>
                        </Card>
                    ) : error ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <AlertTriangle className="w-12 h-12 text-destructive mb-4" />
                                <p className="text-destructive font-semibold mb-2">Có lỗi xảy ra</p>
                                <p className="text-muted-foreground text-sm">{error}</p>
                                <Button onClick={fetchInventory} variant="outline" className="mt-4">
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Thử lại
                                </Button>
                            </CardContent>
                        </Card>
                    ) : filteredInventory.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <Warehouse className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
                                <p className="text-muted-foreground">
                                    Không tìm thấy sản phẩm nào
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card>
                            <CardContent className="p-0">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead className="border-b bg-muted/50">
                                            <tr>
                                                <th className="text-left font-semibold py-3 px-4">
                                                    Sản phẩm
                                                </th>
                                                <th className="text-left font-semibold py-3 px-4">
                                                    SKU
                                                </th>
                                                <th className="text-left font-semibold py-3 px-4">
                                                    Danh mục
                                                </th>
                                                <th className="text-center font-semibold py-3 px-4">
                                                    Trạng thái
                                                </th>
                                                <th className="text-right font-semibold py-3 px-4">
                                                    Tồn kho
                                                </th>
                                                <th className="text-right font-semibold py-3 px-4">
                                                    Đã bán
                                                </th>
                                                <th className="text-right font-semibold py-3 px-4">
                                                    Giá trị
                                                </th>
                                                <th className="text-left font-semibold py-3 px-4">
                                                    Kho
                                                </th>
                                                <th className="text-center font-semibold py-3 px-4">
                                                    Thao tác
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {filteredInventory.map((item) => (
                                                <tr
                                                    key={item.id}
                                                    className={`hover:bg-muted/50 ${
                                                        item.status === "low-stock" 
                                                            ? "bg-yellow-50/50 dark:bg-yellow-950/10 border-l-4 border-l-yellow-500" 
                                                            : ""
                                                    }`}
                                                >
                                                    <td className="py-3 px-4">
                                                        <p className="font-medium line-clamp-1">
                                                            {item.productName}
                                                        </p>
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        <code className="text-xs bg-muted px-2 py-1 rounded">
                                                            {item.sku}
                                                        </code>
                                                    </td>
                                                    <td className="py-3 px-4 text-muted-foreground">
                                                        {item.category}
                                                    </td>
                                                    <td className="py-3 px-4 text-center">
                                                        <Badge className={statusConfig[item.status].badge}>
                                                            {statusConfig[item.status].label}
                                                        </Badge>
                                                    </td>
                                                    <td className="py-3 px-4 text-right font-semibold">
                                                        {item.totalStock}
                                                    </td>
                                                    <td className="py-3 px-4 text-right">
                                                        {item.sold_count}
                                                    </td>
                                                    <td className="py-3 px-4 text-right font-semibold">
                                                        {formatCurrency(item.cost)}
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        {item.warehouseLocations && item.warehouseLocations.length > 0 ? (
                                                            <div className="flex flex-wrap gap-1">
                                                                {item.warehouseLocations.map(
                                                                    (warehouse, idx) => (
                                                                        <Badge
                                                                            key={warehouse.id || idx}
                                                                            variant="outline"
                                                                            className="text-xs"
                                                                        >
                                                                            {warehouse.name || `Kho ${idx + 1}`}: {warehouse.stock || 0}
                                                                        </Badge>
                                                                    )
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted-foreground text-xs">-</span>
                                                        )}
                                                    </td>
                                                    <td className="py-3 px-4 text-center">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="gap-1"
                                                        >
                                                            <RefreshCw className="w-4 h-4" />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
