"use client";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Store, CreditCard, FileText, Mail, ChevronRight } from "lucide-react";
import Link from "next/link";

const settingsMenu = [
    {
        title: "Thông tin cửa hàng",
        description: "Quản lý thông tin, logo và liên hệ của cửa hàng",
        icon: Store,
        href: "/admin/settings/store",
        color: "text-blue-600",
        bgColor: "bg-blue-50",
    },
    {
        title: "Chính sách",
        description: "Quản lý chính sách bảo hành, đổi trả và quy định",
        icon: FileText,
        href: "/admin/settings/policies",
        color: "text-purple-600",
        bgColor: "bg-purple-50",
    },
    {
        title: "Cài đặt Email",
        description: "Cấu hình SMTP và thông tin email gửi đi",
        icon: Mail,
        href: "/admin/settings/email",
        color: "text-orange-600",
        bgColor: "bg-orange-50",
    },
];

export default function AdminSettings() {
    const authorized = useRequireRole("ADMIN");

    if (!authorized) {
        return null;
    }

    return (
        <AdminLayout>
            <div className="container mx-auto py-6 px-4 max-w-6xl">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-2">Cài đặt hệ thống</h1>
                    <p className="text-gray-600">
                        Quản lý các cài đặt và cấu hình của cửa hàng
                    </p>
                </div>

                {/* Settings Menu Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {settingsMenu.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link key={item.href} href={item.href}>
                                <Card className="hover:shadow-md transition-all cursor-pointer group h-full">
                                    <CardHeader>
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-start gap-4">
                                                <div
                                                    className={`p-3 rounded-lg ${item.bgColor} group-hover:scale-110 transition-transform`}
                                                >
                                                    <Icon
                                                        className={`w-6 h-6 ${item.color}`}
                                                    />
                                                </div>
                                                <div>
                                                    <CardTitle className="text-lg mb-1">
                                                        {item.title}
                                                    </CardTitle>
                                                    <CardDescription className="text-sm">
                                                        {item.description}
                                                    </CardDescription>
                                                </div>
                                            </div>
                                            <ChevronRight className="w-5 h-5 text-gray-400 group-hover:translate-x-1 transition-transform flex-shrink-0" />
                                        </div>
                                    </CardHeader>
                                </Card>
                            </Link>
                        );
                    })}
                </div>
                
                {/* Info Section */}
                <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-900">
                        💡 <strong>Mẹo:</strong> Nhấn vào từng mục để cấu hình chi tiết. 
                        Trên desktop, bạn có thể dễ dàng chuyển đổi giữa các mục thông qua sidebar.
                    </p>
                </div>
            </div>
        </AdminLayout>
    );
}