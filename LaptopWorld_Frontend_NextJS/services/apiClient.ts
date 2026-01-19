// src/services/apiClient.ts

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

class ApiClient {
  private baseUrl: string;
  private refreshPromise: Promise<void> | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    const contentType = response.headers.get("content-type");

    if (!response.ok) {
      let errorMessage = "Đã có lỗi xảy ra";
      let errorDetails: any = null;

      if (contentType?.includes("application/json")) {
        try {
          const errorData = await response.json();
          console.error("Error response data:", errorData);
          
          // Try multiple possible error message paths
          errorMessage = 
            errorData?.error?.message || 
            errorData?.message || 
            errorData?.error || 
            errorMessage;
          
          // Store full error data for debugging
          errorDetails = errorData;
        } catch {
          errorMessage = response.statusText;
        }
      }

      const error = new Error(errorMessage);
      (error as any).statusCode = response.status;
      (error as any).errorDetails = errorDetails;
      throw error;
    }

    if (contentType?.includes("application/json")) {
      return response.json();
    }

    return {} as T;
  }

  private async refreshSession(): Promise<void> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = fetch(`${this.baseUrl}/auth/refresh-token`, {
      method: "POST",
      credentials: "include",
    })
      .then(async (res) => {
        if (!res.ok) {
          const error = new Error("Phiên đăng nhập đã hết hạn");
          (error as any).statusCode = res.status;
          throw error;
        }
        // Backend sets new cookies; no body needed here
        return;
      })
      .finally(() => {
        this.refreshPromise = null;
      });

    return this.refreshPromise;
  }

  async request<T>(
    method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH",
    endpoint: string,
    options: {
      body?: any;
      query?: Record<string, any>;
    } = {}
  ): Promise<T> {
    let url = `${this.baseUrl}${endpoint}`;

    if (options.query) {
      const params = new URLSearchParams();
      Object.entries(options.query).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          params.append(key, String(value));
        }
      });
      if (params.toString()) url += `?${params.toString()}`;
    }

    const isFormData = options.body instanceof FormData;

    const headers: Record<string, string> = {};
    if (!isFormData) {
      headers["Content-Type"] = "application/json";
    }

    const fetchOptions: RequestInit = {
      method,
      headers,
      credentials: "include", // Quan trọng: gửi cookie httpOnly
      body: options.body
        ? isFormData
          ? options.body
          : JSON.stringify(options.body)
        : undefined,
    };

    let response = await fetch(url, fetchOptions);

    // If unauthorized, check if this is a login/auth endpoint
    if (response.status === 401) {
      const isAuthEndpoint = endpoint.includes('/auth/login') ||
        endpoint.includes('/auth/register') ||
        endpoint.includes('/auth/forgot-password') ||
        endpoint.includes('/auth/reset-password');

      if (isAuthEndpoint) {
        // For auth endpoints, 401 means invalid credentials, not expired session
        // Let handleResponse deal with the error message from backend
        return this.handleResponse<T>(response);
      }

      // For other endpoints, 401 means expired session, try refresh
      try {
        await this.refreshSession();
        response = await fetch(url, fetchOptions);
      } catch (err) {
        // Bubble up 401 after dispatching logout event so UI can react
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("auth:logout"));
        }
        throw err;
      }
    }

    return this.handleResponse<T>(response);
  }

  get<T>(endpoint: string, query?: Record<string, any>) {
    return this.request<T>("GET", endpoint, { query });
  }

  post<T>(endpoint: string, body?: any) {
    return this.request<T>("POST", endpoint, { body });
  }

  put<T>(endpoint: string, body?: any) {
    return this.request<T>("PUT", endpoint, { body });
  }

  patch<T>(endpoint: string, body?: any) {
    return this.request<T>("PATCH", endpoint, { body });
  }

  delete<T>(endpoint: string) {
    return this.request<T>("DELETE", endpoint);
  }
}

export const apiClient = new ApiClient();