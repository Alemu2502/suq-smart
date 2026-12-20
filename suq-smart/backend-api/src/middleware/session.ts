import type { AppContext } from '../types/env';
import { AppError } from './errorHandler';
import { authSessionTtlSeconds, getSessionContext, type PublicShop, type SessionRole } from '../services/auth.service';

const SESSION_COOKIE = 'suq_session';

function isHttpsRequest(c: AppContext): boolean {
  const proto = c.req.header('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  return c.req.url.startsWith('https://');
}

export function readSessionToken(c: AppContext): string | null {
  const cookie = c.req.header('Cookie') ?? '';
  const entry = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return entry ? entry.slice(SESSION_COOKIE.length + 1) || null : null;
}

export function setSessionCookie(c: AppContext, token: string): void {
  const secureAttr = isHttpsRequest(c) ? '; Secure' : '';
  c.header(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly${secureAttr}; SameSite=Lax; Max-Age=${authSessionTtlSeconds}`
  );
}

export function clearSessionCookie(c: AppContext): void {
  const secureAttr = isHttpsRequest(c) ? '; Secure' : '';
  c.header('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly${secureAttr}; SameSite=Lax; Max-Age=0`);
}

export async function requireAuthenticatedShop(
  c: AppContext,
  requiredRole?: SessionRole
): Promise<{ shop: PublicShop; role: SessionRole; token: string }> {
  const token = readSessionToken(c);
  if (!token) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue');
  const session = await getSessionContext(c.env.DATABASE_URL, token);
  if (!session) {
    throw new AppError(401, 'SESSION_EXPIRED', 'Your session has expired. Sign in again.');
  }
  if (requiredRole && session.role !== requiredRole) {
    throw new AppError(403, 'OWNER_REQUIRED', 'Owner access is required for this action');
  }
  return { shop: session.shop, role: session.role, token };
}

export async function parseJsonBody(c: AppContext): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new AppError(400, 'INVALID_JSON', 'Request body must be valid JSON');
  }
}
