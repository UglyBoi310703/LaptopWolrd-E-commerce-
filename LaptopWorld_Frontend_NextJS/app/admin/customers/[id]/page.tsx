"use client";

import { useParams, useRouter } from "next/navigation";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Mail, Phone, MapPin, ShoppingBag, Calendar, MessageSquare } from "lucide-react";
import { adminCustomers } from "@/data/adminMockData";
import { useState } from "react";

const groupConfig = {
    vip: { label: "VIP", color: "bg-purple-100 text-purple-800" },
    regular: { label: "Thường xuyên", color: "bg-blue-100 text-blue-800" },
    inactive: { label: "Không hoạt động", color: "bg-gray-100 text-gray-800" },
    new: { label: "Mới", color: "bg-green-100 text-green-800" },
};

const statusConfig = {
    active: { label: "Hoạt động", color: "bg-green-100 text-green-800" },
    inactive: { label: "Không hoạt động", color: "bg-gray-100 text-gray-800" },
    blocked: { label: "Bị khóa", color: "bg-red-100 text-red-800" },
};

const orderStatusConfig = {
    pending: { label: "Chờ xử lý", color: "bg-yellow-100 text-yellow-800" },
    processing: { label: "Đang xử lý", color: "bg-blue-100 text-blue-800" },
    shipped: { label: "Đang giao", color: "bg-purple-100 text-purple-800" },
    delivered: { label: "Đã giao", color: "bg-green-100 text-green-800" },
    cancelled: { label: "Đã hủy", color: "bg-red-100 text-red-800" },
};

export default function AdminCustomerDetail() {
    const authorized = useRequireRole("ADMIN");
    const params = useParams();
    const router = useRouter();
    const id = params?.id as string | undefined;
    const [activeTab, setActiveTab] = useState("profile");

    if (!authorized) {
        return null;
    }

    const customer = adminCustomers.find((c) => c.id === id);

    if (!customer) {
        return (
            <AdminLayout>
                <div className="text-center py-12">
                    <h2 className="text-xl font-semibold text-muted-foreground">
                        Không tìm thấy khách hàng
                    </h2>
                    <Button className="mt-4" onClick={() => router.push("/admin/customers")}>
                        Quay lại danh sách
                    </Button>
                </div>
            </AdminLayout>
        );
    }

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(amount);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("vi-VN", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        });
    };

    const calculateDaysActive = (joinDate: string) => {
        const join = new Date(joinDate);
        const today = new Date();
        const diff = today.getTime() - join.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        return days;
    };

    const defaultAddress = customer.addresses.find((a) => a.isDefault) || customer.addresses[0];

    return (
        <AdminLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push("/admin/customers")}
                            className="pl-0"
                        >
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Quay lại
                        </Button>
                        <div className="flex items-center gap-4">
                            <img
                                src={customer.avatar}
                                alt={customer.fullName}
                                className="w-12 h-12 rounded-full object-cover bg-muted"
                            />
                            <div>
                                <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                                    {customer.fullName}
                                </h1>
                                <p className="text-sm text-muted-foreground mt-1">
                                    ID: {customer.id}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Tabs */}
                        <Tabs value={activeTab} onValueChange={setActiveTab}>
                            <TabsList className="w-full justify-start overflow-x-auto">
                                <TabsTrigger value="profile">Thông tin</TabsTrigger>
                                <TabsTrigger value="orders">Đơn hàng</TabsTrigger>
                                <TabsTrigger value="addresses">Địa chỉ</TabsTrigger>
                            </TabsList>

                            {/* Profile Tab */}
                            <TabsContent value="profile" className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg">Thông tin cơ bản</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-2">Họ tên</p>
                                                <p className="font-medium text-sm">{customer.fullName}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-2">Email</p>
                                                <a href={`mailto:${customer.email}`} className="font-medium text-sm text-accent hover:underline">
                                                    {customer.email}
                                                </a>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-2">Số điện thoại</p>
                                                <a href={`tel:${customer.phone}`} className="font-medium text-sm text-accent hover:underline">
                                                    {customer.phone}
                                                </a>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-2">Nhóm khách hàng</p>
                                                <Badge className={groupConfig[customer.group].color}>
                                                    {groupConfig[customer.group].label}
                                                </Badge>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-2">Trạng thái tài khoản</p>
                                                <Badge className={statusConfig[customer.status].color}>
                                                    {statusConfig[customer.status].label}
                                                </Badge>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-2">Tham gia từ</p>
                                                <p className="font-medium text-sm">{formatDate(customer.joinDate)}</p>
                                            </div>
                                        </div>

                                        <Separator />

                                        <div className="grid grid-cols-3 gap-4">
                                            <div className="text-center p-4 bg-muted rounded-lg">
                                                <p className="text-2xl font-bold text-accent">{customer.totalOrders}</p>
                                                <p className="text-xs text-muted-foreground mt-1">Tổng đơn hàng</p>
                                            </div>
                                            <div className="text-center p-4 bg-muted rounded-lg">
                                                <p className="text-2xl font-bold text-accent">
                                                    {formatCurrency(customer.totalSpent).split(' ')[0]}
                                                </p>
                                                <p className="text-xs text-muted-foreground mt-1">Tổng chi tiêu</p>
                                            </div>
                                            <div className="text-center p-4 bg-muted rounded-lg">
                                                <p className="text-2xl font-bold text-accent">
                                                    {calculateDaysActive(customer.joinDate)}
                                                </p>
                                                <p className="text-xs text-muted-foreground mt-1">Ngày hoạt động</p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {customer.notes && (
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-lg flex items-center gap-2">
                                                <MessageSquare className="w-4 h-4" />
                                                Ghi chú từ admin
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <p className="text-sm text-foreground">{customer.notes}</p>
                                        </CardContent>
                                    </Card>
                                )}
                            </TabsContent>

                            {/* Orders Tab */}
                            <TabsContent value="orders" className="space-y-4">
                                {customer.recentOrders.length === 0 ? (
                                    <Card>
                                        <CardContent className="text-center py-8">
                                            <ShoppingBag className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                                            <p className="text-muted-foreground">Khách hàng chưa có đơn hàng nào</p>
                                        </CardContent>
                                    </Card>
                                ) : (
                                    <>
                                        {customer.recentOrders.map((order) => (
                                            <Card key={order.orderId}>
                                                <CardContent className="pt-6">
                                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                                        <div>
                                                            <h3 className="font-semibold text-base">{order.orderNumber}</h3>
                                                            <p className="text-sm text-muted-foreground mt-1">
                                                                <Calendar className="w-3 h-3 inline mr-1" />
                                                                {formatDate(order.date)}
                                                            </p>
                                                        </div>
                                                        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                                                            <Badge className={orderStatusConfig[order.status].color}>
                                                                {orderStatusConfig[order.status].label}
                                                            </Badge>
                                                            <p className="font-bold text-lg text-accent">
                                                                {formatCurrency(order.total)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </>
                                )}
                            </TabsContent>

                            {/* Addresses Tab */}
                            <TabsContent value="addresses" className="space-y-4">
                                {customer.addresses.map((address) => (
                                    <Card key={address.id}>
                                        <CardContent className="pt-6">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex gap-2">
                                                    {address.isDefault && (
                                                        <Badge>Mặc định</Badge>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="space-y-3">
                                                <div>
                                                    <p className="text-xs text-muted-foreground mb-1">Người nhận</p>
                                                    <p className="font-medium">{address.fullName}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-muted-foreground mb-1">Số điện thoại</p>
                                                    <p className="font-medium">{address.phone}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-muted-foreground mb-1">Địa chỉ</p>
                                                    <p className="font-medium text-sm">
                                                        {address.address}
                                                        <br />
                                                        {address.ward}, {address.district}
                                                        <br />
                                                        {address.city}
                                                    </p>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </TabsContent>
                        </Tabs>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        {/* Status Summary */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Tóm tắt</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <p className="text-xs text-muted-foreground mb-2">Nhóm khách hàng</p>
                                    <Badge className={groupConfig[customer.group].color}>
                                        {groupConfig[customer.group].label}
                                    </Badge>
                                </div>
                                <Separator />
                                <div>
                                    <p className="text-xs text-muted-foreground mb-2">Trạng thái tài khoản</p>
                                    <Badge className={statusConfig[customer.status].color}>
                                        {statusConfig[customer.status].label}
                                    </Badge>
                                </div>
                                <Separator />
                                <div>
                                    <p className="text-xs text-muted-foreground mb-2">Tham gia</p>
                                    <p className="text-sm font-medium">
                                        {formatDate(customer.joinDate)}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        ({calculateDaysActive(customer.joinDate)} ngày trước)
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Statistics */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Thống kê</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <div className="flex justify-between mb-2">
                                        <span className="text-sm text-muted-foreground">Tổng đơn hàng</span>
                                        <span className="font-bold text-accent">{customer.totalOrders}</span>
                                    </div>
                                </div>
                                <Separator />
                                <div>
                                    <div className="flex justify-between mb-2">
                                        <span className="text-sm text-muted-foreground">Tổng chi tiêu</span>
                                        <span className="font-bold text-accent">{formatCurrency(customer.totalSpent)}</span>
                                    </div>
                                </div>
                                <Separator />
                                <div>
                                    <div className="flex justify-between mb-2">
                                        <span className="text-sm text-muted-foreground">Chi tiêu trung bình</span>
                                        <span className="font-bold text-accent">
                                            {formatCurrency(customer.totalSpent / Math.max(customer.totalOrders, 1))}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Contact Info */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Liên hệ</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <a
                                    href={`mailto:${customer.email}`}
                                    className="flex items-center gap-3 p-2 rounded hover:bg-muted transition-colors"
                                >
                                    <Mail className="w-4 h-4 text-muted-foreground" />
                                    <span className="text-sm break-all">{customer.email}</span>
                                </a>
                                <a
                                    href={`tel:${customer.phone}`}
                                    className="flex items-center gap-3 p-2 rounded hover:bg-muted transition-colors"
                                >
                                    <Phone className="w-4 h-4 text-muted-foreground" />
                                    <span className="text-sm">{customer.phone}</span>
                                </a>
                            </CardContent>
                        </Card>

                        {/* Default Address */}
                        {defaultAddress && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <MapPin className="w-4 h-4" />
                                        Địa chỉ mặc định
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <p className="font-medium text-sm">{defaultAddress.fullName}</p>
                                    <p className="text-xs text-muted-foreground">{defaultAddress.phone}</p>
                                    <p className="text-sm mt-3">
                                        {defaultAddress.address}
                                        <br />
                                        {defaultAddress.ward}, {defaultAddress.district}
                                        <br />
                                        {defaultAddress.city}
                                    </p>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
