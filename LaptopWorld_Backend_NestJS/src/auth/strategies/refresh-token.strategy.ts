import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';

@Injectable()
export class RefreshTokenStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        RefreshTokenStrategy.extractFromBody,
        RefreshTokenStrategy.extractFromCookie,
        ExtractJwt.fromAuthHeaderAsBearerToken(), // fallback
      ]),
      passReqToCallback: true,
      secretOrKey: configService.get<string>('auth.refreshTokenSecret'),
    });
  }

  validate(req: Request, payload: JwtPayload) {
    const refreshToken =
      RefreshTokenStrategy.extractFromBody(req) ||
      RefreshTokenStrategy.extractFromCookie(req) ||
      ExtractJwt.fromAuthHeaderAsBearerToken()(req);
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }
    return { ...payload, refreshToken };
  }

  private static extractFromBody(req: Request): string | null {
    return req.body?.refreshToken || null;
  }

  private static extractFromCookie(req: Request): string | null {
    // Support either cookie parser middleware or raw header parsing
    const cookieToken = (req as any).cookies?.refresh_token;
    if (cookieToken) return cookieToken;

    const cookieHeader = req.headers?.cookie;
    if (!cookieHeader) return null;

    const cookies = cookieHeader.split(';').map((c) => c.trim());
    for (const cookie of cookies) {
      const [name, ...rest] = cookie.split('=');
      if (name === 'refresh_token') {
        return rest.join('=') || null;
      }
    }
    return null;
  }
}
