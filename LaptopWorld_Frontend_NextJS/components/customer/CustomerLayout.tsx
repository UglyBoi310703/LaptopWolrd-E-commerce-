"use client";

import React from "react";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";

interface CustomerLayoutProps {
    children: React.ReactNode;
    withFooter?: boolean;
    showHeader?: boolean;
}

/**
 * Customer Layout Wrapper
 * Handles spacing for fixed header automatically
 * Use this to wrap page content to prevent header overlap
 */
export function CustomerLayout({
    children,
    withFooter = true,
    showHeader = true,
}: CustomerLayoutProps) {
    return (
        <div className="flex flex-col min-h-screen">
            {showHeader && <Header />}
            <main className="flex-1 header-safe">
                {children}
            </main>
            {withFooter && <Footer />}
        </div>
    );
}
