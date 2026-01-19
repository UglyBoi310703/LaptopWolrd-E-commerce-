"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package, AlertCircle } from "lucide-react";
import { LowStockProduct } from "@/data/adminMockData";

interface LowStockTableProps {
  products: LowStockProduct[];
}

export const LowStockTable = ({ products }: LowStockTableProps) => {
  const router = useRouter();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const handleImportClick = (productName: string) => {
    const encodedName = encodeURIComponent(productName);
    router.push(`/admin/warehouses/receipts/create?product=${encodedName}`);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-[hsl(var(--warning))]" />
          <CardTitle className="text-lg md:text-xl">Sản phẩm sắp hết hàng</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-0 md:p-6 md:pt-0">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Sản phẩm
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Danh mục
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Tồn kho
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Đã bán
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Giá
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-b hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                          <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                      </div>
                      <span className="font-semibold">{product.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-semibold text-muted-foreground">{product.category}</td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-[hsl(var(--warning))]">
                      {product.stock}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground">{product.sold}</td>
                  <td className="py-3 px-4 font-semibold">{formatCurrency(product.price)}</td>
                  <td className="py-3 px-4 text-right">
                    <Button 
                      size="sm" 
                      variant="default"
                      onClick={() => handleImportClick(product.name)}
                    >
                      Nhập hàng
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3 p-4">
          {products.map((product) => (
            <div
              key={product.id}
              className="border rounded-lg p-4 space-y-3 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                  <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-base line-clamp-2">{product.name}</p>
                  <p className="font-semibold text-base line-clamp-2">{product.category}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center py-2 border-t border-b">
                <div>
                  <p className="text-xs text-muted-foreground">Tồn kho</p>
                  <p className="text-base font-bold text-[hsl(var(--warning))] mt-0.5">
                    {product.stock}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Đã bán</p>
                  <p className="text-base font-semibold mt-0.5">{product.sold}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Giá</p>
                  <p className="text-sm font-semibold mt-0.5">
                    {formatCurrency(product.price)}
                  </p>
                </div>
              </div>

              <Button 
                className="w-full" 
                size="lg"
                onClick={() => handleImportClick(product.name)}
              >
                <Package className="w-4 h-4 mr-2" />
                Nhập hàng
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
