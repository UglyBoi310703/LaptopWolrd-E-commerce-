/**
 * Admin Protected Layout
 * Additional client-side protection for admin pages
 */

"use client";

import { useRequireRole } from "@/hooks/useAuth";
import { ReactNode } from "react";

export function AdminProtectedLayout({ children }: { children: ReactNode }) {
    const authorized = useRequireRole("ADMIN");

    if (!authorized) {
        return null; // Redirect handled by hook
    }

    return <>{children}</>;
}
