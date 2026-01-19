// src/services/authService.ts

import { apiClient, API_BASE_URL } from "./apiClient";

export interface User {
  user_id: string | number;
  email: string;
  full_name?: string;
  name?: string;
  avatar_url?: string;
  role: "CUSTOMER" | "ADMIN";
  is_email_verified: boolean;
}

export interface AuthResponse {
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignUpCredentials {
  email: string;
  password: string;
  full_name: string;
}

const mapUser = (data: any): User => {
  return {
    user_id: String(data.user_id || data.id),
    email: data.email,
    name: data.full_name || data.name || "User",
    full_name: data.full_name || data.name,
    avatar_url: data.avatar_url,
    role: data.role === "admin" ? "ADMIN" : "CUSTOMER",
    is_email_verified: Boolean(data.is_email_verified ?? data.is_verified ?? false),
  };
};

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    // Backend sets httpOnly cookies; frontend only needs returned user
    const data = await apiClient.post<any>("/auth/login", credentials);

    return {
      user: mapUser(data.data?.user || data.user),
    };
  },

  async signUp(credentials: SignUpCredentials): Promise<AuthResponse> {
    const data = await apiClient.post<any>("/auth/register", credentials);

    return {
      user: mapUser(data.data?.user || data.user),
    };
  },

  async logout() {
    try {
      await apiClient.post("/auth/logout");
    } finally {
      window.dispatchEvent(new Event("auth:logout"));
    }
  },

  async getCurrentUser(): Promise<User> {
    const data = await apiClient.get<any>("/users/me");
    return mapUser(data.data || data);
  },  

  async requestPasswordOtp(email: string) {
    return apiClient.post("/auth/forgot-password", { email });
  },

  async resetPassword(payload: { email: string; otp: string; newPassword: string }) {
    return apiClient.post("/auth/reset-password", {
      email: payload.email,
      otp: payload.otp,
      new_password: payload.newPassword,
    });
  },

  async verifyEmail(token: string) {
    return apiClient.get("/auth/verify-email", { token });
  },
};