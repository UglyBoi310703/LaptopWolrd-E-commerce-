import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a number as Vietnamese currency (VND)
 * This function is safe for SSR and prevents hydration mismatches
 */
export function formatVND(amount: number): string {
  // Use a simple format that works consistently on both server and client
  // This avoids hydration mismatches from Intl.NumberFormat locale differences
  return `${amount.toLocaleString('vi-VN')} ₫`;
}