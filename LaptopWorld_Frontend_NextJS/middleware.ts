/**
 * Middleware - Authentication & Authorization
 * Protects routes based on JWT token
 */

import { NextRequest, NextResponse } from "next/server";
import { jwtDecode } from "jwt-decode";

interface JWTPayload {
    role?: string;
    user_role?: string;
    [key: string]: any;
}

const isDev = process.env.NODE_ENV === "development";

export function middleware(request: NextRequest) {
    const pathname = request.nextUrl.pathname;

    // Get token from cookies - check both access_token and Authorization header
    let accessToken = request.cookies.get("access_token")?.value;

    // If not in cookie, try to get from Authorization header
    if (!accessToken) {
        const authHeader = request.headers.get("authorization");
        if (authHeader?.startsWith("Bearer ")) {
            accessToken = authHeader.substring(7);
        }
    }

    // Debug logs
    console.log(`[Middleware] Path: ${pathname}`);
    console.log(`[Middleware] Has access token: ${!!accessToken}`);
    if (accessToken) {
        console.log(`[Middleware] Token found (length: ${accessToken.length})`);
    }

    // Protected routes
    const adminRoutes = ["/admin"];
    const authRequiredRoutes = ["/account", "/cart", "/checkout", "/orders", "/wishlist", "/notifications"];
    const publicRoutes = ["/login", "/signup"];

    // Check if route is admin
    const isAdminRoute = adminRoutes.some(route => pathname.startsWith(route));

    // Check if route requires auth
    const isAuthRequired = authRequiredRoutes.some(route => pathname.startsWith(route));

    // Check if route is public/auth
    const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));

    // Try to get role from token or cookie
    let userRole: "ADMIN" | "CUSTOMER" | undefined;

    let isExpired = false;

    if (accessToken) {
        try {
            const decoded = jwtDecode<JWTPayload>(accessToken);
            const exp = (decoded as any)?.exp;
            if (exp && exp * 1000 < Date.now()) {
                isExpired = true;
                accessToken = undefined;
            }
            // Backend returns role as "user" or "admin" (lowercase)
            // Normalize: "user" -> "CUSTOMER", "admin" -> "ADMIN"
            const rawRole = decoded.role || decoded.user_role;
            if (isDev) {
                console.log(`[Middleware] Decoded JWT - rawRole: ${rawRole}`);
            }
            if (rawRole) {
                const normalized = rawRole.toLowerCase().trim();
                // Normalize role: "user" -> "CUSTOMER", "admin" -> "ADMIN"
                if (normalized === "admin") {
                    userRole = "ADMIN";
                } else if (normalized === "user") {
                    userRole = "CUSTOMER";
                }
                if (isDev) {
                    console.log(`[Middleware] Normalized role: ${userRole}`);
                }
            }
        } catch (e) {
            // Token decode failed - try to get role from cookie
            if (isDev) {
                console.log(`[Middleware] Failed to decode JWT, checking user_role cookie`);
            }
            const userRoleCookie = request.cookies.get("user_role")?.value;
            if (userRoleCookie) {
                // Cookie should already be normalized (ADMIN/CUSTOMER)
                const cookieRole = userRoleCookie.toUpperCase().trim();
                if (cookieRole === "ADMIN" || cookieRole === "CUSTOMER") {
                    userRole = cookieRole as "ADMIN" | "CUSTOMER";
                    if (isDev) {
                        console.log(`[Middleware] Got role from cookie: ${userRole}`);
                    }
                }
            }
        }
    }

    // If token expired, force redirect to login and clear cookie
    if (isExpired) {
        const response = NextResponse.redirect(new URL("/login", request.url));
        response.cookies.set("access_token", "", { path: "/", maxAge: 0 });
        return response;
    }

    // If user tries to access admin but not authenticated or not admin
    if (isAdminRoute) {
        console.log(`[Middleware] Admin route accessed`);
        console.log(`[Middleware] Has token: ${!!accessToken}, Role: ${userRole}`);

        if (!accessToken) {
            console.log(`[Middleware] No token found - redirecting to /login`);
            return NextResponse.redirect(new URL("/login", request.url));
        }
        
        // Block if we can verify it's NOT admin
        // Only allow ADMIN role to access admin routes
        if (userRole && userRole !== "ADMIN") {
            console.log(`[Middleware] Not admin (role=${userRole}) - redirecting to /`);
            return NextResponse.redirect(new URL("/", request.url));
        }
        
        // If we have a token but can't determine role, allow through (client-side will handle)
        // This prevents blocking valid admin users if token decode fails
        console.log(`[Middleware] Admin access granted`);
    }

    // If user tries to access customer-only routes
    if (isAuthRequired) {
        // Not authenticated → redirect to login
        if (!accessToken) {
            console.log(`[Middleware] Auth required route accessed without token - redirecting to /login`);
            return NextResponse.redirect(new URL("/login", request.url));
        }

        // Admin is NOT allowed to access customer-only routes → redirect to /admin
        if (userRole === "ADMIN") {
            console.log(`[Middleware] Admin tried to access customer route (${pathname}) - redirecting to /admin`);
            return NextResponse.redirect(new URL("/admin", request.url));
        }
    }

    // If logged in user tries to access login/signup, redirect them away
    if (isPublicRoute && accessToken) {
        // Determine redirect path based on role
        let redirectPath = "/";
        if (userRole === "ADMIN") {
            redirectPath = "/admin";
        }
        console.log(`[Middleware] Logged in user accessing ${pathname} - redirecting to ${redirectPath}`);
        return NextResponse.redirect(new URL(redirectPath, request.url));
    }

    // If ADMIN tries to access the public home page "/", redirect to /admin
    if (pathname === "/" && accessToken && userRole === "ADMIN") {
        console.log("[Middleware] Admin tried to access home '/' - redirecting to /admin");
        return NextResponse.redirect(new URL("/admin", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - public folder
         */
        "/((?!_next/static|_next/image|favicon.ico|robots.txt).*)",
    ],
};
