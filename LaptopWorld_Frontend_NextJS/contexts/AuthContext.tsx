// src/context/AuthContext.tsx

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { authService, User, LoginCredentials, SignUpCredentials } from "@/services/authService";

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  isLoggedIn: boolean;
  login: (
    creds: LoginCredentials
  ) => Promise<{ success: boolean; message?: string; user?: User | null }>;
  signUp: (
    creds: SignUpCredentials & { confirmPassword?: string }
  ) => Promise<{ success: boolean; message?: string; requiresVerification?: boolean }>;
  logout: () => Promise<void>;
  clearError: () => void;
  isAdmin: () => boolean;
  isCustomer: () => boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Khởi tạo: lấy user từ API (cookie sẽ tự gửi)
  useEffect(() => {
    const init = async () => {
      try {
        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
      } catch (err: any) {
        if (err.message.includes("hết hạn") || err.statusCode === 401) {
          // Hết hạn là bình thường khi chưa login
        } else {
          console.error("Init auth error:", err);
        }
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    init();

    // Lắng nghe logout từ apiClient hoặc nơi khác
    const handleLogout = () => setUser(null);
    window.addEventListener("auth:logout", handleLogout);
    return () => window.removeEventListener("auth:logout", handleLogout);
  }, []);

  const login = async (credentials: LoginCredentials) => {
    setLoading(true);
    setError(null);
    try {
      const res = await authService.login(credentials);

      if (!res.user.is_email_verified && res.user.role !== "ADMIN") {
        setError("Email chưa được xác thực. Vui lòng kiểm tra email.");
        setUser(null);
        return { success: false, message: "Email chưa được xác thực", user: null };
      }

      setUser(res.user);
      return { success: true, user: res.user };
    } catch (err: any) {
      const msg = err.message || "Đăng nhập thất bại";
      setError(msg);
      return { success: false, message: msg, user: null };
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (credentials: SignUpCredentials & { confirmPassword?: string }) => {
    setLoading(true);
    setError(null);
    try {
      if (credentials.confirmPassword && credentials.password !== credentials.confirmPassword) {
        throw new Error("Mật khẩu không khớp");
      }

      const { confirmPassword, ...data } = credentials;
      await authService.signUp(data);

      return { success: true, requiresVerification: true };
    } catch (err: any) {
      const msg = err.message || "Đăng ký thất bại";
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setUser(null);
      setLoading(false);
    }
  };

  const clearError = () => setError(null);
  const isAdmin = () => user?.role === "ADMIN";
  const isCustomer = () => user?.role === "CUSTOMER";

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      error,
      isLoggedIn: !!user,
      login,
      signUp,
      logout,
      clearError,
      isAdmin,
      isCustomer,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};