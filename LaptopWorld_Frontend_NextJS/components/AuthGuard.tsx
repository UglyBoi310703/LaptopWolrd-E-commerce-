/**
 * Auth Guard Component
 * Provides additional client-side protection for routes
 */

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

interface AuthGuardProps {
    children: React.ReactNode;
    requiredRole?: "ADMIN" | "CUSTOMER";
    fallback?: React.ReactNode;
}

export function AuthGuard({ children, requiredRole, fallback }: AuthGuardProps) {
    const router = useRouter();
    const { user, isLoggedIn, loading } = useAuth();

    useEffect(() => {
        if (loading) return;
        // Not logged in
        if (!isLoggedIn) {
            router.push("/login");
            return;
        }

        // Require specific role
        if (requiredRole) {
            const userRole = user?.role?.toUpperCase() as "ADMIN" | "CUSTOMER" | undefined;
            const requiredRoleUpper = requiredRole.toUpperCase() as "ADMIN" | "CUSTOMER";
            
            if (userRole !== requiredRoleUpper) {
                // If admin tries to access customer route, redirect to admin dashboard
                if (userRole === "ADMIN" && requiredRoleUpper === "CUSTOMER") {
                    router.replace("/admin");
                } else {
                    router.replace("/");
                }
                return;
            }
        }
    }, [isLoggedIn, user, loading, requiredRole, router]);

    if (loading) {
        return fallback || <div className="flex items-center justify-center min-h-screen">Đang tải...</div>;
    }

    if (!isLoggedIn) {
        return null;
    }

    if (requiredRole) {
        const userRole = user?.role?.toUpperCase() as "ADMIN" | "CUSTOMER" | undefined;
        const requiredRoleUpper = requiredRole.toUpperCase() as "ADMIN" | "CUSTOMER";
        
        if (userRole !== requiredRoleUpper) {
            return null;
        }
    }

    return <>{children}</>;
}
