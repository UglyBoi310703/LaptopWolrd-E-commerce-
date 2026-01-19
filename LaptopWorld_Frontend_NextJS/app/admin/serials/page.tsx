"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, Eye, Loader2, Package, Plus, X } from "lucide-react";
import { serialService } from "@/services/serialService";
import { productService } from "@/services/productService";
import { SerialResponseDto, SerialStatus, BrandWarrantyStatus, WarrantyDecision } from "@/types/api";
import { toast } from "sonner";
import { PaginationControls } from "@/components/ui/pagination-controls";

const statusConfig: Record<SerialStatus, { label: string; variant: "outline" | "secondary" | "default" | "destructive"; color: string }> = {
  IN_STOCK: { label: "Trong kho", variant: "default", color: "bg-green-100 text-green-800" },
  EXPORTED: { label: "Đã xuất kho", variant: "outline", color: "bg-purple-100 text-purple-800" },
  SOLD: { label: "Đã bán", variant: "secondary", color: "bg-blue-100 text-blue-800" },
  RETURNED: { label: "Đã trả", variant: "outline", color: "bg-yellow-100 text-yellow-800" },
  UNDER_WARRANTY: { label: "Đang bảo hành", variant: "default", color: "bg-orange-100 text-orange-800" },
};

const warrantyStatusConfig: Record<BrandWarrantyStatus, { label: string; color: string }> = {
  NOT_ACTIVATED: { label: "Chưa kích hoạt", color: "bg-gray-100 text-gray-800" },
  ACTIVE: { label: "Còn bảo hành", color: "bg-green-100 text-green-800" },
  EXPIRED: { label: "Hết hạn", color: "bg-red-100 text-red-800" },
};

const decisionConfig: Record<NonNullable<WarrantyDecision>, { label: string; color: string }> = {
  APPROVED: { label: "Được chấp nhận", color: "bg-green-100 text-green-800" },
  REJECTED: { label: "Bị từ chối", color: "bg-red-100 text-red-800" },
};

export default function AdminSerialsPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();
  const [serials, setSerials] = useState<SerialResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [productFilter, setProductFilter] = useState<string>("all");
  const [products, setProducts] = useState<{ product_id: number; product_name: string }[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  // Load products only once
  useEffect(() => {
    if (authorized) {
      loadProducts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized]);

  const loadProducts = async () => {
    try {
      const response = await productService.getAdminProducts({ page: 1, limit: 100 });
      const items = response.data?.data?.items || response.items || [];
      setProducts(items.map((p: any) => ({ product_id: p.product_id, product_name: p.product_name })));
    } catch (error) {
      console.error("Failed to load products", error);
    }
  };

  const loadSerials = async (overridePage?: number) => {
    setLoading(true);
    try {
      const currentPage = overridePage !== undefined ? overridePage : page;
      const query: any = { page: currentPage, limit };
      if (statusFilter !== "all") {
        query.status = statusFilter;
      }
      if (productFilter !== "all") {
        query.product_id = parseInt(productFilter);
      }
      if (searchQuery) {
        query.search = searchQuery;
      }

      const response = await serialService.getSerials(query);
      setSerials(response.items || []);
      setTotal(response.total || 0);
      setTotalPages(response.totalPages || 1);
      // Update page state if overridePage was provided
      if (overridePage !== undefined) {
        setPage(overridePage);
      }
    } catch (error: any) {
      console.error("Failed to load serials", error);
      toast.error(error?.message || "Không thể tải danh sách serial");
      setSerials([]);
    } finally {
      setLoading(false);
    }
  };

  // Load products only once
  useEffect(() => {
    if (authorized) {
      loadProducts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized]);

  // Reset page to 1 and reload when filters change
  useEffect(() => {
    if (authorized) {
      // Only reset page if it's not already 1 to avoid double load
      if (page !== 1) {
        setPage(1);
      } else {
        // If page is already 1, just reload
        loadSerials();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized, statusFilter, productFilter]);

  // Load serials when page changes (via pagination)
  // Note: searchQuery is handled separately via handleSearch button
  useEffect(() => {
    if (authorized) {
      loadSerials();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized, page]);

  const handleSearch = async () => {
    // Reset to page 1 and load serials immediately with current search query and all filters
    await loadSerials(1);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    // Reload with cleared search
    loadSerials(1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    // loadSerials will be called by useEffect when page changes
  };

  if (!authorized) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN");
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Quản lý Serial</h1>
            <p className="text-muted-foreground mt-1">
              Quản lý số serial của các sản phẩm
            </p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4">
              <div className="md:col-span-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder="Tìm theo số serial hoặc tên sản phẩm..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    className="pl-10 pr-10"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="md:col-span-3">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả trạng thái</SelectItem>
                    <SelectItem value="IN_STOCK">Trong kho</SelectItem>
                    <SelectItem value="EXPORTED">Đã xuất kho</SelectItem>
                    <SelectItem value="SOLD">Đã bán</SelectItem>
                    <SelectItem value="RETURNED">Đã trả</SelectItem>
                    <SelectItem value="UNDER_WARRANTY">Đang bảo hành</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-3">
                <Select value={productFilter} onValueChange={setProductFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sản phẩm" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả sản phẩm</SelectItem>
                    {products.map((product) => (
                      <SelectItem key={product.product_id} value={product.product_id.toString()}>
                        {product.product_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Button onClick={handleSearch} className="w-full">
                  <Search className="w-4 h-4 mr-2" />
                  Tìm kiếm
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Tổng cộng: {total} serial</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : serials.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Không có serial nào</p>
              </div>
            ) : (
              <>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Serial Number</TableHead>
                        <TableHead>Sản phẩm</TableHead>
                        <TableHead>Trạng thái Serial</TableHead>
                        <TableHead>Trạng thái BH</TableHead>
                        <TableHead>Hết hạn BH</TableHead>
                        <TableHead>Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {serials.map((serial) => {
                        const warrantyStatus = serial.warranty_status || 'UNKNOWN';
                        return (
                          <TableRow key={serial.serial_id}>
                            <TableCell className="font-mono font-medium">
                              {serial.serial_number}
                            </TableCell>
                            <TableCell>
                              {serial.product?.product_name || `Product #${serial.product_id}`}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={statusConfig[serial.status].variant}
                                className={statusConfig[serial.status].color}
                              >
                                {statusConfig[serial.status].label}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge className={warrantyStatusConfig[warrantyStatus].color}>
                                {warrantyStatusConfig[warrantyStatus].label}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {serial.warranty_end ? formatDate(serial.warranty_end) : '-'}
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.push(`/admin/serials/${serial.serial_id}`)}
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Chi tiết
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-4">
                    <PaginationControls
                      page={page}
                      totalPages={totalPages}
                      total={total}
                      limit={10}
                      onPageChange={handlePageChange}
                      loading={loading}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}

