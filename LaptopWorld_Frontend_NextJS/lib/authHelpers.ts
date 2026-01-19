/**
 * Authentication Helper Functions
 * Utility functions for authentication and authorization
 */

import { UserRole } from "./auth";

/**
 * Check if route requires authentication
 */
export const isProtectedRoute = (pathname: string): boolean => {
  const protectedRoutes = [
    "/account",
    "/cart",
    "/checkout",
    "/orders",
    "/wishlist",
    "/notifications",
  ];
  return protectedRoutes.some((route) => pathname.startsWith(route));
};

/**
 * Check if route requires admin role
 */
export const isAdminRoute = (pathname: string): boolean => {
  return pathname.startsWith("/admin");
};

/**
 * Check if route is public (login/signup)
 */
export const isPublicAuthRoute = (pathname: string): boolean => {
  return pathname === "/login" || pathname === "/signup";
};

/**
 * Get redirect URL based on user role
 */
export const getRedirectUrlByRole = (role: UserRole | undefined): string => {
  if (!role) return "/login";
  if (role === "ADMIN") return "/admin";
  return "/";
};

/**
 * Clear all auth-related data from storage
 */
export const clearAuthData = (): void => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    // Clear cookies by setting them to expire
    document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC";
    document.cookie = "refresh_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC";
    document.cookie = "user_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC";
  }
};

