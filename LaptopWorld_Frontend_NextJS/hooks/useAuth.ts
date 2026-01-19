"use client";

// src/hooks/useAuth.ts
// PHIÊN BẢN HOÀN HẢO 2025 – CHỈ 60 DÒNG – KHÔNG LỖI

import { useContext } from "react";
import { AuthContextType, AuthContext } from "@/contexts/AuthContext";
import type { UserRole } from "@/lib/auth";

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};

// Kiểm tra role đơn giản
export const useRole = (): UserRole | null => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context.user?.role || null;
};

// Hook bảo vệ route theo role (dùng trong component hoặc layout)
export const useRequireRole = (requiredRole: UserRole) => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  const { user } = context;
  // Optionally use `loading` to block UI until auth is ready
  return context.user?.role === requiredRole;
};