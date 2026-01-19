import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/app/providers";
import Favicon from "@/components/Favicon";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ElectroShop - Electronics Store",
  description: "Your one-stop shop for all electronics",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          <Favicon />
          {children}
        </Providers>
      </body>
    </html>
  );
}

