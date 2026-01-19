/**
 * Authorization Layout
 * Provides navigation and layout based on user role
 */

"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { getRoleDisplayName, UserRole } from "@/lib/auth";

export const AuthorizationLayout = ({ children }: { children: React.ReactNode }) => {
    const { user, logout, isLoggedIn, loading } = useAuth();
    const router = useRouter();

    const handleLogout = async () => {
        try {
            await logout();
            // Redirect to login page after logout
            router.replace("/login");
        } catch (error) {
            console.error("Logout error:", error);
            // Even if logout fails, redirect to login
            router.replace("/login");
        }
    };

    if (loading) {
        return <div>Đang tải...</div>;
    }

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        {/* Logo */}
                        <Link href="/" className="text-2xl font-bold text-blue-600">
                            ElectroShop
                        </Link>

                        {/* Navigation */}
                        <nav className="flex items-center gap-8">
                            {isLoggedIn && user ? (
                                <>
                                    {/* Admin Navigation */}
                                    {user.role === "ADMIN" && (
                                        <>
                                            <Link href="/admin" className="text-gray-700 hover:text-blue-600 transition">
                                                Bảng điều khiển
                                            </Link>
                                            <Link href="/admin/products" className="text-gray-700 hover:text-blue-600 transition">
                                                Sản phẩm
                                            </Link>
                                            <Link href="/admin/categories" className="text-gray-700 hover:text-blue-600 transition">
                                                Danh mục
                                            </Link>
                                            <Link href="/admin/orders" className="text-gray-700 hover:text-blue-600 transition">
                                                Đơn hàng
                                            </Link>
                                            <Link href="/admin/customers" className="text-gray-700 hover:text-blue-600 transition">
                                                Khách hàng
                                            </Link>
                                        </>
                                    )}

                                    {/* Customer Navigation */}
                                    {user.role === "CUSTOMER" && (
                                        <>
                                            <Link href="/" className="text-gray-700 hover:text-blue-600 transition">
                                                Trang chủ
                                            </Link>
                                            <Link href="/cart" className="text-gray-700 hover:text-blue-600 transition">
                                                Giỏ hàng
                                            </Link>
                                            <Link href="/wishlist" className="text-gray-700 hover:text-blue-600 transition">
                                                Yêu thích
                                            </Link>
                                            <Link href="/account" className="text-gray-700 hover:text-blue-600 transition">
                                                Tài khoản
                                            </Link>
                                        </>
                                    )}

                                    {/* User Menu */}
                                    <div className="flex items-center gap-4 border-l border-gray-200 pl-8">
                                        <div className="text-right">
                                            <p className="text-sm font-medium text-gray-900">{user.name}</p>
                                            <p className="text-xs text-gray-500">{getRoleDisplayName(user?.role as UserRole)}</p>
                                        </div>
                                        <button
                                            onClick={handleLogout}
                                            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition text-sm font-medium"
                                        >
                                            Đăng xuất
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <Link href="/login" className="text-gray-700 hover:text-blue-600 transition">
                                        Đăng nhập
                                    </Link>
                                    <Link href="/signup" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">
                                        Đăng ký
                                    </Link>
                                </>
                            )}
                        </nav>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1">{children}</main>

            {/* Footer */}
            <footer className="bg-gray-100 border-t border-gray-200 mt-12">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                    <div className="text-center text-gray-600 text-sm">
                        <p>&copy; 2025 ElectroShop. Tất cả quyền được bảo lưu.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
};
