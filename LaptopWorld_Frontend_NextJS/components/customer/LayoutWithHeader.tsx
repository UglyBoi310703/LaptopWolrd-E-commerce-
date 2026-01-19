"use client";

import React from "react";
import Header from "./Header";

interface LayoutWithHeaderProps {
    children: React.ReactNode;
    withHeader?: boolean;
}

export const LayoutWithHeader = ({
    children,
    withHeader = true
}: LayoutWithHeaderProps) => {
    return (
        <div className="flex flex-col min-h-screen">
            {withHeader && <Header />}
            <main className="flex-1 pt-16 md:pt-14">
                {children}
            </main>
        </div>
    );
};

export default LayoutWithHeader;
