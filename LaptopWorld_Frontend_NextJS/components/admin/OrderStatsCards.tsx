"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Clock, Truck, CheckCircle, XCircle } from "lucide-react";

interface OrderStatsCardsProps {
    stats: {
        total: number;
        pending: number;
        confirmed: number;
        shipped: number;
        delivered: number;
        cancelled: number;
    };
}

export function OrderStatsCards({ stats }: OrderStatsCardsProps) {
    const cards = [
        {
            title: "Tổng đơn hàng",
            value: stats.total,
            icon: Package,
            color: "text-blue-600",
            bgColor: "bg-blue-100",
        },
        {
            title: "Chờ xử lý",
            value: stats.pending,
            icon: Clock,
            color: "text-yellow-600",
            bgColor: "bg-yellow-100",
        },
        {
            title: "Đã xác nhận",
            value: stats.confirmed,
            icon: CheckCircle,
            color: "text-blue-600",
            bgColor: "bg-blue-100",
        },
        {
            title: "Đang giao",
            value: stats.shipped,
            icon: Truck,
            color: "text-purple-600",
            bgColor: "bg-purple-100",
        },
        {
            title: "Đã giao",
            value: stats.delivered,
            icon: CheckCircle,
            color: "text-green-600",
            bgColor: "bg-green-100",
        },
        {
            title: "Đã hủy",
            value: stats.cancelled,
            icon: XCircle,
            color: "text-red-600",
            bgColor: "bg-red-100",
        },
    ];

    return (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {cards.map((card) => {
                const Icon = card.icon;
                return (
                    <Card key={card.title}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                            <div className={`p-2 rounded-lg ${card.bgColor}`}>
                                <Icon className={`w-4 h-4 ${card.color}`} />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{card.value}</div>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
