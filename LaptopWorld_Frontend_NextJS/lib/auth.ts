// src/lib/auth.ts
// Chỉ giữ lại những hàm xử lý role – không đụng đến token nữa!

export type UserRole = "ADMIN" | "CUSTOMER";

/**
 * Normalize backend role to frontend role
 */
export const normalizeRole = (backendRole: string | undefined): UserRole | undefined => {
    if (!backendRole) return undefined;
    const role = backendRole.toLowerCase().trim();
    if (role === "admin") return "ADMIN";
    if (role === "user") return "CUSTOMER";
    return undefined;
};

/**
 * Check role
 */
export const hasRole = (userRole: UserRole | undefined, requiredRole: UserRole): boolean => {
    return userRole === requiredRole;
};

export const hasAnyRole = (userRole: UserRole | undefined, roles: UserRole[]): boolean => {
    return !!userRole && roles.includes(userRole);
};

export const isAdmin = (role?: UserRole): boolean => role === "ADMIN";
export const isCustomer = (role?: UserRole): boolean => role === "CUSTOMER";

export const getRoleDisplayName = (role: UserRole): string => {
    return role === "ADMIN" ? "Quản trị viên" : "Khách hàng";
};