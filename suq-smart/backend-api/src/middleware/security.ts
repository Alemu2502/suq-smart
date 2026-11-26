import { cors } from 'hono/cors';
import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../types/env';

export const securityHeadersMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  c.header('Cache-Control', 'no-store');
};

export const strictCorsMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const rawOrigins = c.env.CORS_ORIGIN ?? 'http://localhost:3000';
  const allowList = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const middleware = cors({
    origin: (requestOrigin) => {
      if (!requestOrigin) return allowList[0] ?? 'http://localhost:3000';
      return allowList.includes(requestOrigin) ? requestOrigin : '';
    },
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'X-Device-Id'],
    maxAge: 86400,
  });

  return middleware(c, next);
};
