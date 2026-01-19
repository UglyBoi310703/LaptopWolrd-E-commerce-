"use client";
import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Store, CreditCard, FileText, Mail, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SettingsLayoutProps {
    children: ReactNode;
}

const settingsNav = [
    {
        title: "Cửa hàng",
        href: "/admin/settings/store",
        icon: Store,
        description: "Thông tin & logo",
    },
    {
        title: "Thanh toán",
        href: "/admin/settings/payments",
        icon: CreditCard,
        description: "Phương thức thanh toán",
    },
    {
        title: "Chính sách",
        href: "/admin/settings/policies",
        icon: FileText,
        description: "Bảo hành & đổi trả",
    },
    {
        title: "Email",
        href: "/admin/settings/email",
        icon: Mail,
        description: "Cấu hình SMTP",
    },
];

export function SettingsLayout({ children }: SettingsLayoutProps) {
    const pathname = usePathname();

    return (
        <div className="flex flex-col lg:flex-row gap-6">
            {/* Sidebar - Hidden on mobile, visible on desktop/tablet */}
            <aside className="hidden lg:block w-64 shrink-0">
                <div className="sticky top-6 space-y-2">
                    {/* Back button */}
                    <div className="mb-4">
                        <Link href="/admin/settings">
                            <Button 
                                variant="ghost" 
                                size="sm" 
                                className="w-full justify-start text-gray-600 hover:text-gray-900"
                            >
                                <ChevronLeft className="w-4 h-4 mr-2" />
                                Quay lại tổng quan
                            </Button>
                        </Link>
                    </div>

                    {/* Navigation */}
                    <nav className="space-y-1">
                        {settingsNav.map((item) => {
                            const Icon = item.icon;
                            const isActive = pathname === item.href;
                            
                            return (
                                <Link key={item.href} href={item.href}>
                                    <div
                                        className={cn(
                                            "flex items-start gap-3 px-3 py-2.5 rounded-lg transition-all cursor-pointer",
                                            isActive
                                                ? "bg-primary text-primary-foreground shadow-sm"
                                                : "hover:bg-gray-100 text-gray-700"
                                        )}
                                    >
                                        <Icon className={cn(
                                            "w-5 h-5 mt-0.5 flex-shrink-0",
                                            isActive ? "text-primary-foreground" : "text-gray-500"
                                        )} />
                                        <div className="flex-1 min-w-0">
                                            <div className={cn(
                                                "font-medium text-sm",
                                                isActive ? "text-primary-foreground" : "text-gray-900"
                                            )}>
                                                {item.title}
                                            </div>
                                            <div className={cn(
                                                "text-xs mt-0.5",
                                                isActive 
                                                    ? "text-primary-foreground/80" 
                                                    : "text-gray-500"
                                            )}>
                                                {item.description}
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Info Card */}
                    <div className="mt-6 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                        <p className="text-xs text-gray-600">
                            <strong>Lưu ý:</strong> Các thay đổi sẽ có hiệu lực ngay lập tức 
                            sau khi lưu.
                        </p>
                    </div>
                </div>
            </aside>

            {/* Main content area */}
            <div className="flex-1 min-w-0">
                {children}
               
            </div>
        </div>
    );
}