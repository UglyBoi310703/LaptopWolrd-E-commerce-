"use client";

import { useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PackagePlus, PackageMinus, ArrowRight } from "lucide-react";

export default function AdminWarehousesPage() {
  const authorized = useRequireRole("ADMIN");
  const router = useRouter();

  if (!authorized) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Quản lý Kho</h1>
          <p className="text-muted-foreground mt-1">
            Quản lý nhập và xuất kho theo serial
          </p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="receipts" className="space-y-6">
          <TabsList>
            <TabsTrigger value="receipts">Phiếu Nhập Kho</TabsTrigger>
            <TabsTrigger value="issues">Phiếu Xuất Kho</TabsTrigger>
          </TabsList>

          <TabsContent value="receipts">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Phiếu Nhập Kho</CardTitle>
                    <CardDescription>Quản lý các phiếu nhập kho và tạo serial</CardDescription>
                  </div>
                  <Button onClick={() => router.push("/admin/warehouses/receipts/create")}>
                    <PackagePlus className="w-4 h-4 mr-2" />
                    Tạo phiếu nhập
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-4">
                    Quản lý các phiếu nhập kho và tạo serial numbers cho sản phẩm
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => router.push("/admin/warehouses/receipts")}
                  >
                    Xem danh sách phiếu nhập
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="issues">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Phiếu Xuất Kho</CardTitle>
                    <CardDescription>Quản lý các phiếu xuất kho</CardDescription>
                  </div>
                  <Button onClick={() => router.push("/admin/warehouses/issues/create")}>
                    <PackageMinus className="w-4 h-4 mr-2" />
                    Tạo phiếu xuất
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-4">
                    Quản lý các phiếu xuất kho và cập nhật trạng thái serial
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => router.push("/admin/warehouses/issues")}
                  >
                    Xem danh sách phiếu xuất
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}

