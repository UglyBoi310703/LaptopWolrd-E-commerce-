/**
 * JWT Token Utility Class
 * Handles token validation, expiration checking, and security features
 */
export class JwtTokenUtil {
    /**
     * Check if token is expired
     * @param decodedToken - Decoded JWT payload
     * @returns true if token is expired
     */
    static isTokenExpired(decodedToken: any): boolean {
        if (!decodedToken.exp) {
            return false;
        }
        const currentTime = Math.floor(Date.now() / 1000);
        return decodedToken.exp < currentTime;
    }

    /**
     * Get remaining time before token expires
     * @param decodedToken - Decoded JWT payload
     * @returns Remaining time in seconds
     */
    static getTokenExpiresInSeconds(decodedToken: any): number {
        if (!decodedToken.exp) {
            return -1;
        }
        const currentTime = Math.floor(Date.now() / 1000);
        return Math.max(0, decodedToken.exp - currentTime);
    }

    /**
     * Check if token will expire soon
     * @param decodedToken - Decoded JWT payload
     * @param thresholdSeconds - Threshold in seconds (default 5 minutes)
     * @returns true if token will expire within threshold
     */
    static willTokenExpireSoon(
        decodedToken: any,
        thresholdSeconds: number = 300,
    ): boolean {
        const remainingTime = JwtTokenUtil.getTokenExpiresInSeconds(decodedToken);
        return remainingTime < thresholdSeconds;
    }

    /**
     * Validate token structure
     * @param decodedToken - Decoded JWT payload
     * @returns true if token has required fields
     */
    static isValidTokenStructure(decodedToken: any): boolean {
        return !!(
            decodedToken &&
            decodedToken.sub &&
            decodedToken.email &&
            decodedToken.role &&
            decodedToken.iat &&
            decodedToken.exp
        );
    }

    /**
     * Extract user info from token
     * @param decodedToken - Decoded JWT payload
     * @returns User information
     */
    static extractUserInfo(decodedToken: any) {
        return {
            userId: parseInt(decodedToken.sub, 10),
            email: decodedToken.email,
            role: decodedToken.role,
            issuedAt: new Date(decodedToken.iat * 1000),
            expiresAt: new Date(decodedToken.exp * 1000),
        };
    }

    /**
     * Create token metadata for audit logging
     * @param decodedToken - Decoded JWT payload
     * @param ipAddress - IP address of request
     * @param userAgent - User agent string
     * @returns Token metadata
     */
    static createTokenMetadata(
        decodedToken: any,
        ipAddress?: string,
        userAgent?: string,
    ) {
        return {
            userId: parseInt(decodedToken.sub, 10),
            email: decodedToken.email,
            role: decodedToken.role,
            issuedAt: new Date(decodedToken.iat * 1000),
            expiresAt: new Date(decodedToken.exp * 1000),
            ipAddress,
            userAgent,
            type: 'access_token',
        };
    }
}
