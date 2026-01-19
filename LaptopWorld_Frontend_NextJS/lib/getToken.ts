/**
 * Helper to get JWT token for WebSocket authentication
 * Since token is stored in httpOnly cookie, we need to fetch it from backend
 */

/**
 * Get current access token from backend
 * Backend should provide an endpoint to get the current token
 * This is a workaround since we can't read httpOnly cookies from JavaScript
 */
export async function getAccessToken(): Promise<string | null> {
  try {
    // Try to get token from a backend endpoint
    // Backend should provide: GET /api/auth/current-token
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/auth/current-token`,
      {
        method: "GET",
        credentials: "include", // Send cookies
      }
    );

    if (response.ok) {
      const data = await response.json();
      return data.token || data.access_token || null;
    }
  } catch (error) {
    console.warn("Could not fetch token from backend:", error);
  }

  return null;
}

/**
 * Alternative: Get token from document.cookie (if not httpOnly)
 * This won't work if cookie is httpOnly, but worth trying
 */
export function getTokenFromCookie(): string | null {
  if (typeof document === "undefined") return null;

  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split("=");
    if (name === "access_token" && value) {
      return decodeURIComponent(value);
    }
  }

  return null;
}


