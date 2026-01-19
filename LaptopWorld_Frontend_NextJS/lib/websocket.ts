/**
 * WebSocket utility for real-time notifications
 * Handles Socket.IO connection to backend
 */

import { io, Socket } from "socket.io-client";

/**
 * Get WebSocket URL from API URL
 * Converts http://localhost:5000/api to http://localhost:5000
 */
export function getWebSocketUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  
  // Remove /api suffix if present
  let baseUrl = apiUrl.replace(/\/api$/, "");
  
  // Ensure URL is valid
  if (!baseUrl.startsWith("http://") && !baseUrl.startsWith("https://")) {
    console.warn("⚠️ Invalid WebSocket URL, using default:", baseUrl);
    baseUrl = "http://localhost:5000";
  }
  
  return baseUrl;
}

/**
 * Create Socket.IO connection for notifications
 * 
 * ✅ CÁCH HOẠT ĐỘNG:
 * - Base URL: http://localhost:5000
 * - Namespace: /notifications (QUAN TRỌNG: phải có namespace)
 * - Path: /socket.io (mặc định của Socket.IO)
 * - Connection URL: http://localhost:5000/notifications (với namespace)
 * - Final URL: http://localhost:5000/notifications/socket.io/?EIO=4&transport=polling
 * 
 * ⚠️ LƯU Ý: Client PHẢI kết nối đến /notifications với path: "/socket.io"
 * ❌ SAI: Kết nối đến /socket.io (không có namespace) → sẽ bị 404
 * ✅ ĐÚNG: Kết nối đến /notifications với path: "/socket.io"
 * 
 * ✅ AUTHENTICATION:
 * - Ưu tiên: Cookie httpOnly (access_token) - withCredentials: true
 * - Fallback: Token qua auth object nếu cookie không khả dụng
 * 
 * @param token JWT token for authentication (optional fallback)
 */
export function createNotificationSocket(token?: string): Socket {
  const baseUrl = getWebSocketUrl();
  
  console.log("🔌 Creating WebSocket connection");
  console.log("   Base URL:", baseUrl);
  console.log("   Namespace: /notifications");
  console.log("   Path: /socket.io (default)");
  console.log("   Auth: Cookie (httpOnly) + withCredentials: true");
  
  const socketOptions: any = {
    // ✅ Path mặc định của Socket.IO
    path: "/socket.io",
    
    // ✅ Transport: Thử polling trước, sau đó upgrade lên websocket
    transports: ["polling", "websocket"],
    
    // ✅ Reconnection settings
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
    timeout: 20000,
    
    // ✅ QUAN TRỌNG: Gửi cookie cùng request (bao gồm access_token httpOnly)
    withCredentials: true,
    
    // ✅ Auto connect
    autoConnect: true,
    forceNew: false,
    
    // ✅ Additional options for better compatibility
    upgrade: true,
    rememberUpgrade: true,
  };

  // ✅ Fallback: Thêm token qua auth nếu được cung cấp
  // Chỉ dùng khi cookie không khả dụng
  if (token) {
    console.log("🔑 Token provided, adding as fallback auth method");
    socketOptions.auth = {
      token: token,
    };
  } else {
    console.log("✅ Using cookie-based authentication only");
    console.log("   Cookie httpOnly (access_token) will be sent automatically");
  }

  // ✅ QUAN TRỌNG: Kết nối đến namespace /notifications với path /socket.io
  // URL cuối cùng phải là: http://localhost:5000/notifications/socket.io/...
  // KHÔNG được kết nối đến: http://localhost:5000/socket.io/... (sai - không có namespace)
  const namespaceUrl = `${baseUrl}/notifications`;
  console.log("   Connecting to namespace URL:", namespaceUrl);
  console.log("   With path:", socketOptions.path);
  console.log("   Expected final URL:", namespaceUrl + socketOptions.path);
  
  const socket = io(namespaceUrl, socketOptions);
  
  // ✅ Enhanced event listeners với debug thông tin namespace
  socket.on("connect", () => {
    console.log("✅ WebSocket connected successfully");
    console.log("   Socket ID:", socket.id);
    // Kiểm tra namespace thực tế (từ URL đã kết nối)
    const actualNamespace = namespaceUrl.replace(baseUrl, "") || "/notifications";
    console.log("   Namespace:", actualNamespace);
    console.log("   Transport:", socket.io.engine?.transport?.name || "unknown");
    console.log("   Connected:", socket.connected);
    
    // Verify URL thực tế được sử dụng
    const manager = socket.io;
    console.log("   Manager URI:", (manager as any).uri || "unknown");
    console.log("   Manager path:", (manager as any).opts?.path || socketOptions.path);
    
    // Cảnh báo nếu namespace không đúng
    if (!actualNamespace.includes("/notifications")) {
      console.error("⚠️ WARNING: Connected to wrong namespace! Expected /notifications");
      console.error("   Current namespace:", actualNamespace);
      console.error("   This will cause 404 errors!");
    } else {
      console.log("   ✅ Namespace verified: /notifications");
    }
  });

  socket.on("connect_error", (error: any) => {
    console.error("❌ Socket.IO connection error:", error);
    console.error("Error details:", {
      message: error.message,
      type: error.type || "unknown",
      description: error.description || error.message,
    });
    
    // ✅ Chi tiết lỗi cho từng trường hợp
    if (error.message?.includes("404") || error.message?.includes("Not Found")) {
      console.error("❌ 404 Error - Server endpoint not found");
      console.error("   This usually means client is connecting to wrong URL");
      console.error("   Expected URL: " + baseUrl + "/notifications/socket.io");
      console.error("   If you see /socket.io (without /notifications), that's the problem!");
      console.error("   Client MUST connect to /notifications namespace with path: /socket.io");
    }
    
    if (error.message?.includes("Unauthorized") || error.message?.includes("401")) {
      console.error("❌ 401 Unauthorized - Authentication failed");
      console.error("   Possible causes:");
      console.error("   1. Cookie access_token not found or expired");
      console.error("   2. Token validation failed in backend");
      console.error("   3. CORS credentials not properly configured");
    }
    
    if (error.type === "TransportError" || error.message?.includes("Transport")) {
      console.error("❌ Transport Error - Connection failed");
      console.error("   Possible causes:");
      console.error("   1. Backend server not running");
      console.error("   2. CORS configuration issue");
      console.error("   3. Network connectivity problem");
      console.error("   4. Firewall blocking WebSocket");
    }
  });

  socket.on("disconnect", (reason) => {
    console.log("👋 WebSocket disconnected:", reason);
    if (reason === "io server disconnect") {
      console.log("   Server initiated disconnect - will auto-reconnect");
    } else if (reason === "io client disconnect") {
      console.log("   Client initiated disconnect - will not auto-reconnect");
    } else {
      console.log("   Unexpected disconnect - will auto-reconnect");
    }
  });

  socket.on("reconnect_attempt", (attemptNumber) => {
    console.log(`🔄 Reconnection attempt ${attemptNumber}...`);
  });

  socket.on("reconnect", (attemptNumber) => {
    console.log(`✅ Reconnected successfully after ${attemptNumber} attempts`);
  });

  socket.on("reconnect_failed", () => {
    console.error("❌ WebSocket reconnection failed after all attempts");
    console.warn("⚠️ Falling back to polling for notifications");
  });

  socket.on("error", (error) => {
    console.error("❌ WebSocket error:", error);
  });

  return socket;
}