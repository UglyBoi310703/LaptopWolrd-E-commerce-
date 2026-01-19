/**
 * VNPay Service - FIXED VERSION
 * Handles VNPay payment gateway integration
 * 
 * Changes:
 * 1. Added return_url to request body (frontend URL for redirect)
 * 2. Improved error handling
 * 3. Better type safety
 */

import { apiClient } from "./apiClient";

// Log khi module được load
console.log("📦 [VNPay Service] Module loaded");

// Helper để log vào localStorage (không bị mất khi redirect)
function persistentLog(key: string, data: any) {
  try {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      data,
    };
    
    // Lấy logs cũ
    const existingLogs = localStorage.getItem(`vnpay_logs_${key}`);
    const logs = existingLogs ? JSON.parse(existingLogs) : [];
    
    // Thêm log mới
    logs.push(logEntry);
    
    // Giữ tối đa 50 log entries
    if (logs.length > 50) {
      logs.shift();
    }
    
    // Lưu lại
    localStorage.setItem(`vnpay_logs_${key}`, JSON.stringify(logs));
    
    // Cũng log ra console
    console.log(`💾 [Persistent Log] ${key}:`, data);
  } catch (error) {
    console.error("Error saving persistent log:", error);
  }
}

// Helper để xem logs đã lưu
export function getPersistentLogs(key: string) {
  try {
    const logs = localStorage.getItem(`vnpay_logs_${key}`);
    return logs ? JSON.parse(logs) : [];
  } catch (error) {
    console.error("Error reading persistent logs:", error);
    return [];
  }
}

// Helper để xóa logs
export function clearPersistentLogs(key?: string) {
  try {
    if (key) {
      localStorage.removeItem(`vnpay_logs_${key}`);
    } else {
      // Xóa tất cả vnpay logs
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith("vnpay_logs_")) {
          localStorage.removeItem(k);
        }
      });
    }
  } catch (error) {
    console.error("Error clearing persistent logs:", error);
  }
}

export interface VNPayPaymentUrlResponse {
  paymentUrl: string;
  orderCode: string;
}

export interface VNPayReturnResponse {
  success: boolean;
  order: {
    order_id: number;
    order_code: string;
    status: string;
    total_amount: number;
    [key: string]: any;
  };
  transactionNo: string;
  responseCode: string;
  message: string;
}

export const vnpayService = {
  /**
   * Create VNPay payment URL for an order
   * POST /api/payments/vnpay/create-payment-url
   * 
   * Request body:
   * - order_id: number (required) - ID của đơn hàng
   * - return_url: string (optional) - Frontend URL để VNPay redirect sau thanh toán
   * 
   * Response: { paymentUrl: string, orderCode: string }
   */
  createPaymentUrl: async (
    order_id: number,
    customReturnUrl?: string, // Optional custom return URL
  ): Promise<VNPayPaymentUrlResponse> => {
    // Log ngay đầu hàm để debug
    console.log("🔵 [VNPay Service] createPaymentUrl called with:", {
      order_id,
      customReturnUrl,
      hasWindow: typeof window !== "undefined",
    });

    // Determine return URL
    // Priority: customReturnUrl > default frontend URL
    let returnUrl: string;
    if (customReturnUrl) {
      returnUrl = customReturnUrl;
    } else {
      // Kiểm tra window có tồn tại không (client-side)
      if (typeof window !== "undefined" && window.location) {
        returnUrl = `${window.location.origin}/payment/vnpay/callback`;
      } else {
        // Fallback cho server-side hoặc khi window chưa sẵn sàng
        // Sử dụng environment variable hoặc default
        const defaultOrigin = process.env.NEXT_PUBLIC_BASE_URL || 
                             process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || 
                             "http://localhost:3000";
        returnUrl = `${defaultOrigin}/payment/vnpay/callback`;
        console.warn("⚠️ [VNPay Service] window not available, using fallback URL:", returnUrl);
      }
    }
    
    const requestBody = {
      order_id: order_id,
      return_url: returnUrl, // ✅ Thêm return_url vào request
    };

    console.log("🔵 [VNPay Service] Creating VNPay payment URL:", {
      order_id,
      return_url: returnUrl,
      requestBody,
    });

    try {
      const response = await apiClient.post<any>(
        `/payments/vnpay/create-payment-url`,
        requestBody
      );

      console.log("VNPay payment URL response:", response);

      // Handle different response structures
      let paymentUrl: string | undefined;
      let orderCode: string | undefined;

      // Structure 1: { success: true, data: { paymentUrl, orderCode } }
      if (response.success && response.data) {
        paymentUrl = response.data.paymentUrl || response.data.payment_url;
        orderCode = response.data.orderCode || response.data.order_code;
      }
      // Structure 2: { paymentUrl, orderCode }
      else if (response.paymentUrl || response.payment_url) {
        paymentUrl = response.paymentUrl || response.payment_url;
        orderCode = response.orderCode || response.order_code;
      }
      // Structure 3: { data: { paymentUrl, orderCode } }
      else if (response.data) {
        paymentUrl = response.data.paymentUrl || response.data.payment_url;
        orderCode = response.data.orderCode || response.data.order_code;
      }

      // Validate payment URL
      if (!paymentUrl) {
        throw new Error(
          "Backend không trả về payment URL. " +
          "Vui lòng kiểm tra cấu hình VNPay (VNPAY_TMN_CODE, VNPAY_SECRET_KEY) hoặc liên hệ admin."
        );
      }

      // Validate URL format
      let url: URL;
      try {
        url = new URL(paymentUrl);
      } catch (e) {
        throw new Error(`Payment URL không hợp lệ: ${paymentUrl.substring(0, 100)}...`);
      }

      // Parse payment URL để kiểm tra các tham số
      let urlParams: Record<string, string> = {};
      try {
        url.searchParams.forEach((value, key) => {
          urlParams[key] = value;
        });
      } catch (e) {
        console.warn("Could not parse payment URL params:", e);
      }

      // Validate critical parameters
      if (!urlParams.vnp_SecureHash) {
        console.error("❌ [VNPay Service] Missing vnp_SecureHash in payment URL");
        throw new Error(
          "Payment URL thiếu chữ ký bảo mật. " +
          "Vui lòng kiểm tra cấu hình backend VNPay hoặc liên hệ admin."
        );
      }

      if (!urlParams.vnp_Amount) {
        console.error("❌ [VNPay Service] Missing vnp_Amount in payment URL");
        throw new Error(
          "Payment URL thiếu thông tin số tiền. " +
          "Vui lòng kiểm tra backend hoặc liên hệ admin."
        );
      }

      // Check URL length (VNPay may have limits)
      if (paymentUrl.length > 2000) {
        console.warn("⚠️ [VNPay Service] Payment URL is very long:", paymentUrl.length);
        console.warn("⚠️ [VNPay Service] This may cause issues with VNPay");
      }

      // Validate amount format
      const amount = parseInt(urlParams.vnp_Amount);
      if (isNaN(amount) || amount <= 0) {
        console.error("❌ [VNPay Service] Invalid vnp_Amount:", urlParams.vnp_Amount);
        throw new Error(
          `Số tiền thanh toán không hợp lệ: ${urlParams.vnp_Amount}. ` +
          "Vui lòng kiểm tra đơn hàng hoặc liên hệ hỗ trợ."
        );
      }

      // Check if amount seems too large (likely encoding issue)
      // VND * 100, so 100 million VND = 10000000000
      if (amount > 100000000000) { // > 1 billion VND
        console.warn("⚠️ [VNPay Service] Amount seems very large:", amount);
        console.warn("⚠️ [VNPay Service] This may indicate an encoding or calculation error");
      }

      const logData = {
        order_id,
        orderCode: orderCode || "N/A",
        return_url: returnUrl,
        paymentUrl: paymentUrl,
        paymentUrlPreview: paymentUrl.substring(0, 200),
        urlParams: urlParams,
        vnp_SecureHash: urlParams.vnp_SecureHash || "NOT FOUND",
        vnp_TxnRef: urlParams.vnp_TxnRef || "NOT FOUND",
        vnp_Amount: urlParams.vnp_Amount || "NOT FOUND",
        response: response,
      };

      console.log("✅ VNPay payment URL created successfully:", logData);

      // Lưu log vào localStorage trước khi redirect
      persistentLog("payment_url_created", logData);

      // Lưu payment URL để có thể xem sau khi redirect
      localStorage.setItem("vnpay_last_payment_url", paymentUrl);
      localStorage.setItem("vnpay_last_order_id", order_id.toString());

      return {
        paymentUrl,
        orderCode: orderCode || "",
      };
    } catch (error: any) {
      console.error("❌ Error in createPaymentUrl:", error);
      
      // Extract error message
      const errorMessage = error?.message || 
        error?.error?.message || 
        error?.response?.data?.message || 
        "";
      
      const errorResponse = error?.response?.data || error?.error || {};
      
      // Check for specific error types
      
      // 1. Signature/Hash errors
      if (
        errorMessage.toLowerCase().includes("signature") || 
        errorMessage.toLowerCase().includes("chữ ký") ||
        errorMessage.toLowerCase().includes("secure hash") ||
        errorMessage.toLowerCase().includes("invalid hash") ||
        errorResponse?.message?.toLowerCase().includes("signature") ||
        errorResponse?.message?.toLowerCase().includes("chữ ký")
      ) {
        throw new Error(
          "❌ Lỗi chữ ký VNPay\n\n" +
          "Nguyên nhân có thể do:\n" +
          "1. VNPAY_SECRET_KEY không đúng\n" +
          "2. Thứ tự tham số không đúng khi tạo chữ ký\n" +
          "3. Mã hóa tham số không đúng\n" +
          "4. Thiếu tham số bắt buộc\n\n" +
          "👉 Vui lòng liên hệ admin để kiểm tra cấu hình backend."
        );
      }
      
      // 2. Stack overflow errors
      if (
        errorMessage.includes("Maximum call stack size exceeded") || 
        errorMessage.includes("stack size exceeded")
      ) {
        throw new Error(
          "❌ Lỗi hệ thống: Maximum call stack size exceeded\n\n" +
          "Có thể do lỗi đệ quy vô hạn trong backend khi tạo payment record.\n\n" +
          "👉 Vui lòng liên hệ admin để kiểm tra backend code."
        );
      }
      
      // 3. Order not found
      if (
        errorMessage.toLowerCase().includes("order not found") ||
        errorMessage.toLowerCase().includes("không tìm thấy đơn hàng")
      ) {
        throw new Error(
          "❌ Không tìm thấy đơn hàng\n\n" +
          "Đơn hàng có thể đã bị xóa hoặc không tồn tại.\n\n" +
          "👉 Vui lòng tạo đơn hàng mới hoặc liên hệ hỗ trợ."
        );
      }
      
      // 4. Configuration errors
      if (
        errorMessage.toLowerCase().includes("configuration") ||
        errorMessage.toLowerCase().includes("cấu hình") ||
        errorMessage.toLowerCase().includes("vnpay_tmn_code") ||
        errorMessage.toLowerCase().includes("vnpay_secret_key")
      ) {
        throw new Error(
          "❌ Lỗi cấu hình VNPay\n\n" +
          "Backend chưa được cấu hình đúng để kết nối VNPay.\n\n" +
          "👉 Vui lòng liên hệ admin để kiểm tra các biến môi trường:\n" +
          "   - VNPAY_TMN_CODE\n" +
          "   - VNPAY_SECRET_KEY\n" +
          "   - VNPAY_URL\n" +
          "   - VNPAY_RETURN_URL hoặc CLOUDFLARE_TUNNEL_URL"
        );
      }
      
      // 5. Payment method mismatch
      if (
        errorMessage.toLowerCase().includes("payment method") ||
        errorMessage.toLowerCase().includes("not using vnpay")
      ) {
        throw new Error(
          "❌ Phương thức thanh toán không khớp\n\n" +
          "Đơn hàng không được thiết lập thanh toán qua VNPay.\n\n" +
          "👉 Vui lòng tạo đơn hàng mới với phương thức thanh toán VNPay."
        );
      }
      
      // 6. Already paid
      if (
        errorMessage.toLowerCase().includes("already been paid") ||
        errorMessage.toLowerCase().includes("đã được thanh toán")
      ) {
        throw new Error(
          "✅ Đơn hàng đã được thanh toán\n\n" +
          "Không thể tạo link thanh toán cho đơn hàng đã thanh toán thành công.\n\n" +
          "👉 Vui lòng kiểm tra trạng thái đơn hàng."
        );
      }
      
      // 7. Network errors
      if (
        error?.code === "ECONNREFUSED" ||
        error?.code === "ENOTFOUND" ||
        errorMessage.toLowerCase().includes("network") ||
        errorMessage.toLowerCase().includes("timeout")
      ) {
        throw new Error(
          "❌ Lỗi kết nối mạng\n\n" +
          "Không thể kết nối đến server backend.\n\n" +
          "👉 Vui lòng kiểm tra kết nối internet và thử lại."
        );
      }
      
      // 8. Generic error with better message
      if (errorMessage) {
        throw new Error(
          `❌ Lỗi tạo payment URL: ${errorMessage}\n\n` +
          "👉 Vui lòng thử lại hoặc liên hệ hỗ trợ nếu lỗi vẫn tiếp tục."
        );
      }
      
      // 9. Unknown error
      throw new Error(
        "❌ Lỗi không xác định khi tạo payment URL\n\n" +
        "👉 Vui lòng thử lại sau hoặc liên hệ hỗ trợ."
      );
    }
  },

  /**
   * Get return URL result from VNPay
   * GET /api/payments/vnpay-return
   * 
   * This endpoint is called when VNPay redirects user back after payment
   * Query parameters are automatically added by VNPay
   */
  getReturnResult: async (
    queryParams: Record<string, string>
  ): Promise<VNPayReturnResponse> => {
    // Build query string
    const queryString = new URLSearchParams(queryParams).toString();
    
    console.log("📞 Calling VNPay return endpoint:", `/payments/vnpay-return?${queryString}`);
    
    try {
      const response = await apiClient.get<any>(
        `/payments/vnpay-return?${queryString}`
      );
      
      console.log("✅ VNPay return response:", response);
      
      // Handle different response structures
      if (response.success && response.data) {
        return response.data;
      }
      
      if (response.order || response.order_id) {
        return response;
      }
      
      return response.data || response;
    } catch (error: any) {
      console.error("❌ Error calling VNPay return endpoint:", error);
      
      const errorMessage = error?.message || 
        error?.error?.message || 
        "Không thể xác minh kết quả thanh toán";
      
      throw new Error(
        `❌ Lỗi xác minh thanh toán: ${errorMessage}\n\n` +
        "👉 Vui lòng kiểm tra trạng thái đơn hàng hoặc liên hệ hỗ trợ."
      );
    }
  },
};