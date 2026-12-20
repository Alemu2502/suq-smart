import type { AppContext } from '../types/env';
import {
  clearSessionCookie,
  parseJsonBody,
  readSessionToken,
  requireAuthenticatedShop,
  setSessionCookie,
} from '../middleware/session';
import {
  changePasswordSchema,
  registerShopSchema,
  resetCashierPinSchema,
  resetOwnerPinSchema,
  resetPasswordSchema,
  sendOtpSchema,
  signInHelperSchema,
  signInSchema,
  verifyOtpSchema,
  verifyPinSchema,
} from '../schemas/auth.schema';
import {
  changeOwnerPassword,
  createTelegramLinkForShop,
  registerShop,
  resetCashierShopPin,
  resetOwnerPasswordWithOtp,
  resetOwnerShopPin,
  revokeSession,
  signIn,
  signInHelper,
  verifyOtpAndComplete,
  verifyUserPin,
} from '../services/auth.service';
import { sendOtpChallenge } from '../services/otp.service';

export async function registerShopController(c: AppContext) {
  const input = registerShopSchema.parse(await parseJsonBody(c));
  const result = await registerShop(c.env, input);
  return c.json(result, 201);
}

export async function signInController(c: AppContext) {
  const input = signInSchema.parse(await parseJsonBody(c));
  const result = await signIn(c.env, input);
  if (result.requiresDeviceOtp) {
    return c.json(result, 200);
  }
  setSessionCookie(c, result.sessionToken);
  return c.json({ requiresDeviceOtp: false, shop: result.shop, role: result.role }, 200);
}

export async function signInHelperController(c: AppContext) {
  const input = signInHelperSchema.parse(await parseJsonBody(c));
  const result = await signInHelper(c.env.DATABASE_URL, input);
  setSessionCookie(c, result.sessionToken);
  return c.json({ shop: result.shop, role: result.role }, 200);
}

export async function sendOtpController(c: AppContext) {
  const input = sendOtpSchema.parse(await parseJsonBody(c));
  const result = await sendOtpChallenge(c.env, input);
  return c.json(result, 200);
}

export async function verifyOtpController(c: AppContext) {
  const input = verifyOtpSchema.parse(await parseJsonBody(c));
  const result = await verifyOtpAndComplete(c.env.DATABASE_URL, input);
  if (result.sessionToken) setSessionCookie(c, result.sessionToken);
  return c.json({ verified: true, shop: result.shop }, 200);
}

export async function getSessionController(c: AppContext) {
  const { shop, role } = await requireAuthenticatedShop(c);
  return c.json({ shop, role }, 200);
}

export async function signOutController(c: AppContext) {
  const token = readSessionToken(c);
  if (token) await revokeSession(c.env.DATABASE_URL, token);
  clearSessionCookie(c);
  return c.json({ status: 'ok' }, 200);
}

export async function changePasswordController(c: AppContext) {
  const { shop, token } = await requireAuthenticatedShop(c, 'owner');
  const input = changePasswordSchema.parse(await parseJsonBody(c));
  await changeOwnerPassword(c.env.DATABASE_URL, shop.id, token, input);
  return c.json({ status: 'ok' }, 200);
}

export async function resetPasswordController(c: AppContext) {
  const input = resetPasswordSchema.parse(await parseJsonBody(c));
  await resetOwnerPasswordWithOtp(c.env.DATABASE_URL, input);
  return c.json({ status: 'ok' }, 200);
}

export async function resetOwnerPinController(c: AppContext) {
  const input = resetOwnerPinSchema.parse(await parseJsonBody(c));
  if (input.currentOwnerPin) {
    await requireAuthenticatedShop(c, 'owner');
  }
  await resetOwnerShopPin(c.env.DATABASE_URL, input);
  return c.json({ status: 'ok' }, 200);
}

export async function resetCashierPinController(c: AppContext) {
  const { shop } = await requireAuthenticatedShop(c, 'owner');
  const input = resetCashierPinSchema.parse(await parseJsonBody(c));
  await resetCashierShopPin(c.env.DATABASE_URL, shop.id, input);
  return c.json({ status: 'ok' }, 200);
}

export async function verifyPinController(c: AppContext) {
  const input = verifyPinSchema.parse(await parseJsonBody(c));
  const result = await verifyUserPin(c.env.DATABASE_URL, input);
  return c.json(result, 200);
}

export async function createTelegramLinkController(c: AppContext) {
  const { shop } = await requireAuthenticatedShop(c, 'owner');
  const result = await createTelegramLinkForShop(c.env, shop.id);
  return c.json(result, 200);
}
