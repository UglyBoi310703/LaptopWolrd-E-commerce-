/**
 * VNPay Debug Utilities
 * Helper functions để debug VNPay integration
 */

export interface VNPayLogEntry {
  timestamp: string;
  data: any;
}

/**
 * Lấy tất cả logs đã lưu
 */
export function getAllVNPayLogs(): Record<string, VNPayLogEntry[]> {
  const logs: Record<string, VNPayLogEntry[]> = {};
  
  try {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith("vnpay_logs_")) {
        const logKey = key.replace("vnpay_logs_", "");
        const logData = localStorage.getItem(key);
        if (logData) {
          logs[logKey] = JSON.parse(logData);
        }
      }
    });
  } catch (error) {
    console.error("Error reading VNPay logs:", error);
  }
  
  return logs;
}

/**
 * Lấy log cuối cùng của payment URL creation
 */
export function getLastPaymentUrlLog(): any {
  try {
    const logs = localStorage.getItem("vnpay_logs_payment_url_created");
    if (logs) {
      const logArray = JSON.parse(logs);
      return logArray[logArray.length - 1]?.data || null;
    }
  } catch (error) {
    console.error("Error reading payment URL log:", error);
  }
  return null;
}

/**
 * Lấy checkout log
 */
export function getCheckoutLog(): any {
  try {
    const log = localStorage.getItem("vnpay_checkout_log");
    return log ? JSON.parse(log) : null;
  } catch (error) {
    console.error("Error reading checkout log:", error);
  }
  return null;
}

/**
 * Parse payment URL để lấy các tham số
 */
export function parseVNPayUrl(paymentUrl: string): Record<string, string> {
  const params: Record<string, string> = {};
  
  try {
    const url = new URL(paymentUrl);
    url.searchParams.forEach((value, key) => {
      params[key] = value;
    });
  } catch (error) {
    console.error("Error parsing VNPay URL:", error);
  }
  
  return params;
}

/**
 * Tạo query string từ params (để so sánh với backend)
 */
export function createQueryString(params: Record<string, string>): string {
  // Loại bỏ vnp_SecureHash và vnp_SecureHashType
  const filteredParams: Record<string, string> = {};
  Object.keys(params).forEach((key) => {
    if (key !== "vnp_SecureHash" && key !== "vnp_SecureHashType") {
      filteredParams[key] = params[key];
    }
  });
  
  // Sắp xếp theo alphabet
  const sortedKeys = Object.keys(filteredParams).sort();
  
  // Tạo query string
  return sortedKeys
    .map((key) => {
      const value = filteredParams[key];
      // VNPay yêu cầu khoảng trắng là +, không phải %20
      const encodedValue = encodeURIComponent(value).replace(/%20/g, "+");
      return `${key}=${encodedValue}`;
    })
    .join("&");
}

/**
 * In ra tất cả logs để debug
 */
export function printAllVNPayLogs() {
  console.log("=== VNPay Debug Logs ===");
  
  // Checkout log
  const checkoutLog = getCheckoutLog();
  if (checkoutLog) {
    console.log("📦 Checkout Log:", checkoutLog);
  }
  
  // Payment URL log
  const paymentUrlLog = getLastPaymentUrlLog();
  if (paymentUrlLog) {
    console.log("🔵 Payment URL Log:", paymentUrlLog);
    
    // Parse và hiển thị URL params
    if (paymentUrlLog.paymentUrl) {
      const params = parseVNPayUrl(paymentUrlLog.paymentUrl);
      console.log("📋 URL Parameters:", params);
      
      // Tạo query string để so sánh
      const queryString = createQueryString(params);
      console.log("🔗 Query String (for hash):", queryString);
      console.log("🔐 Secure Hash from URL:", params.vnp_SecureHash);
    }
  }
  
  // All logs
  const allLogs = getAllVNPayLogs();
  console.log("📚 All Logs:", allLogs);
  
  console.log("=== End VNPay Debug Logs ===");
}

/**
 * Xóa tất cả logs
 */
export function clearAllVNPayLogs() {
  try {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith("vnpay_")) {
        localStorage.removeItem(key);
      }
    });
    console.log("✅ All VNPay logs cleared");
  } catch (error) {
    console.error("Error clearing VNPay logs:", error);
  }
}

// Auto-print logs khi module được load (chỉ trong development)
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  // Có thể uncomment để auto-print
  // printAllVNPayLogs();
}
























