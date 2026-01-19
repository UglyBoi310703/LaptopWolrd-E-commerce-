/**
 * Authentication Wrapper
 * Wraps the application with authentication providers and interceptors
 */

"use client";

import { AuthProvider } from "@/contexts/AuthContext";

export const AuthenticationWrapper = ({ children }: { children: React.ReactNode }) => {
    return (
        <AuthProvider>
            {children}
        </AuthProvider>
    );
};
