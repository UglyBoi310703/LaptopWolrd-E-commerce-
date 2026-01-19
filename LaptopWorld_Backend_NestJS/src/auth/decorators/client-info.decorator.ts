import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Decorator to extract client IP address from request
 */
export const ClientIp = createParamDecorator(
    (data: unknown, ctx: ExecutionContext) => {
        const request = ctx.switchToHttp().getRequest();

        // Try to get IP from various headers
        const ipAddress =
            request.headers['x-forwarded-for']?.split(',')[0].trim() ||
            request.headers['x-real-ip'] ||
            request.connection?.remoteAddress ||
            request.socket?.remoteAddress ||
            request.connection?.socket?.remoteAddress ||
            '0.0.0.0';

        return ipAddress;
    },
);

/**
 * Decorator to extract user agent from request
 */
export const UserAgent = createParamDecorator(
    (data: unknown, ctx: ExecutionContext) => {
        const request = ctx.switchToHttp().getRequest();
        return request.headers['user-agent'] || 'Unknown';
    },
);
