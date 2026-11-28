import type { AppContext } from '../types/env';
import { AppError } from '../middleware/errorHandler';
import { registerShopSchema, resetOwnerPinSchema, resetPinSchema, signInSchema } from '../schemas/auth.schema';
import {
  authSessionTtlSeconds,
  getSessionShop,
  registerShop,
  resetOwnerShopPin,
  resetShopPin,
  revokeSession,
  signIn,
} from '../services/auth.service';

const SESSION_COOKIE = 'suq_session';

function readSessionToken(c: AppContext): string | null {
  const cookie = c.req.header('Cookie') ?? '';
  const entry = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return entry ? entry.slice(SESSION_COOKIE.length + 1) || null : null;
}

function setSessionCookie(c: AppContext, token: string): void {
  c.header(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${authSessionTtlSeconds}`
  );
}

function clearSessionCookie(c: AppContext): void {
  c.header('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
}

async function authenticatedShop(c: AppContext) {
  const token = readSessionToken(c);
  if (!token) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue');
  const shop = await getSessionShop(c.env.DATABASE_URL, token);
  if (!shop) throw new AppError(401, 'SESSION_EXPIRED', 'Your session has expired. Sign in again.');
  return { shop, token };
}

async function parseJson(c: AppContext): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new AppError(400, 'INVALID_JSON', 'Request body must be valid JSON');
  }
}

export async function registerShopController(c: AppContext) {
  const input = registerShopSchema.parse(await parseJson(c));
  const result = await registerShop(c.env.DATABASE_URL, input);
  setSessionCookie(c, result.sessionToken);
  return c.json({ shop: result.shop }, 201);
}

export async function signInController(c: AppContext) {
  const input = signInSchema.parse(await parseJson(c));
  const result = await signIn(c.env.DATABASE_URL, input);
  setSessionCookie(c, result.sessionToken);
  return c.json({ shop: result.shop }, 200);
}

export async function getSessionController(c: AppContext) {
  const { shop } = await authenticatedShop(c);
  return c.json({ shop }, 200);
}

export async function signOutController(c: AppContext) {
  const token = readSessionToken(c);
  if (token) await revokeSession(c.env.DATABASE_URL, token);
  clearSessionCookie(c);
  return c.json({ status: 'ok' }, 200);
}

export async function resetOwnerPinController(c: AppContext) {
  const input = resetOwnerPinSchema.parse(await parseJson(c));
  await resetOwnerShopPin(c.env.DATABASE_URL, input.shopId, input.currentPassword, input.newPin);
  return c.json({ status: 'ok' }, 200);
}

export async function resetCashierPinController(c: AppContext) {
  const { shop } = await authenticatedShop(c);
  const input = resetPinSchema.parse(await parseJson(c));
  await resetShopPin(c.env.DATABASE_URL, shop.id, 'helper', input.currentPassword, input.newPin);
  return c.json({ status: 'ok' }, 200);
}
