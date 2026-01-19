"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { UserRole } from "@/lib/auth";

interface ProtectedRouteProps {
    children: React.ReactNode;
    requiredRole?: UserRole; // "CUSTOMER" | "ADMIN"
}

export const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
    const { isLoggedIn, user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading) {
            if (!isLoggedIn) {
                router.replace("/signup");
            } else if (requiredRole && user?.role !== requiredRole) {
                router.replace("/");
            }
        }
    }, [isLoggedIn, user, loading, requiredRole, router]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-primary"></div>
                    <p className="mt-4 text-muted-foreground">Đang tải...</p>
                </div>
            </div>
        );
    }

    if (!isLoggedIn || (requiredRole && user?.role !== requiredRole)) {
        return null;
    }

    return <>{children}</>;
};
