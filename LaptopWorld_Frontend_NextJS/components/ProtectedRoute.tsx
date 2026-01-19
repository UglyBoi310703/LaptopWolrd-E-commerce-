/**
 * Protected Routes Components
 * Provides route protection based on authentication and authorization
 */

"use client";

import { ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { UserRole, hasRole, hasAnyRole } from "@/lib/auth";

interface ProtectedRouteProps {
    children: ReactNode;
    requiredRole?: UserRole;
    requiredRoles?: UserRole[];
    fallback?: ReactNode;
}

/**
 * Component to protect routes requiring authentication
 */
export const ProtectedRoute = ({
    children,
    requiredRole,
    requiredRoles,
    fallback,
}: ProtectedRouteProps) => {
    const router = useRouter();
    const { user, isLoggedIn, loading } = useAuth();

    useEffect(() => {
        if (loading) return;

        // Check authentication
        if (!isLoggedIn) {
            router.push("/login");
            return;
        }

        // Check role if required
        if (requiredRole && !hasRole(user?.role as UserRole, requiredRole)) {
            // If admin tries to access customer route, redirect to admin dashboard
            if (user?.role === "ADMIN" && requiredRole === "CUSTOMER") {
                router.replace("/admin");
            } else {
                router.replace("/");
            }
            return;
        }

        // Check multiple roles if required
        if (requiredRoles && requiredRoles.length > 0 && !hasAnyRole(user?.role as UserRole, requiredRoles)) {
            // If admin tries to access customer-only routes, redirect to admin dashboard
            if (user?.role === "ADMIN" && !requiredRoles.includes("ADMIN")) {
                router.replace("/admin");
            } else {
                router.replace("/");
            }
            return;
        }
    }, [isLoggedIn, user, loading, requiredRole, requiredRoles, router]);

    if (loading) {
        return fallback || <div>Đang tải...</div>;
    }

    if (!isLoggedIn) {
        return null;
    }

    if (requiredRole && !hasRole(user?.role as UserRole, requiredRole)) {
        return null;
    }

    if (requiredRoles && requiredRoles.length > 0 && !hasAnyRole(user?.role as UserRole, requiredRoles)) {
        return null;
    }

    return <>{children}</>;
};

/**
 * Component to protect admin routes
 */
export const AdminRoute = ({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) => {
    return (
        <ProtectedRoute requiredRole="ADMIN" fallback={fallback}>
            {children}
        </ProtectedRoute>
    );
};

/**
 * Component to protect customer routes
 */
export const CustomerRoute = ({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) => {
    return (
        <ProtectedRoute requiredRole="CUSTOMER" fallback={fallback}>
            {children}
        </ProtectedRoute>
    );
};

/**
 * Component to show content only to authenticated users
 */
export const AuthenticatedOnly = ({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) => {
    const { isLoggedIn, loading } = useAuth();

    if (loading) {
        return fallback || <div>Đang tải...</div>;
    }

    if (!isLoggedIn) {
        return null;
    }

    return <>{children}</>;
};

/**
 * Component to show content only to non-authenticated users
 */
export const UnauthenticatedOnly = ({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) => {
    const { isLoggedIn, loading } = useAuth();

    if (loading) {
        return fallback || <div>Đang tải...</div>;
    }

    if (isLoggedIn) {
        return null;
    }

    return <>{children}</>;
};

/**
 * Component to show content based on role
 */
export const RoleBasedContent = ({
    role,
    children,
    fallback,
}: {
    role: UserRole;
    children: ReactNode;
    fallback?: ReactNode;
}) => {
    const { user } = useAuth();

    if (!hasRole(user?.role as UserRole, role)) {
        return fallback || null;
    }

    return <>{children}</>;
};
