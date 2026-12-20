import { Language, ShopProfile } from '@/types/pos';

export interface RegisterShopInput {
  shopName: string;
  subCity: string;
  ownerName: string;
  phone: string;
  password: string;
  ownerPin: string;
  helperPin: string;
  deviceId: string;
  language?: Language;
}

export interface RegisterShopResponse {
  shop: ShopProfile;
  requiresVerification: true;
  linkToken: string;
  botUsername: string;
}

export type SignInResponse =
  | { requiresDeviceOtp: false; shop: ShopProfile }
  | {
      requiresDeviceOtp: true;
      purpose: 'register' | 'device_verify';
      shopId: string;
      telegramLinked: boolean;
      otpSent: boolean;
      linkToken?: string;
      botUsername: string;
    };

export interface SendOtpResponse {
  sent: boolean;
  telegramLinked: boolean;
  shopId: string;
  linkToken?: string;
  botUsername: string;
  expiresInSeconds: number;
}

export class AuthRequestError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'AuthRequestError';
  }
}

async function request<T>(path: string, method: 'GET' | 'POST', body?: unknown): Promise<T> {
  const response = await fetch(`/api/backend/${path}`, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = typeof result === 'object' && result !== null && 'code' in result && typeof result.code === 'string'
      ? result.code
      : 'REQUEST_FAILED';
    const message = typeof result === 'object' && result !== null && 'message' in result && typeof result.message === 'string'
      ? result.message
      : 'The request could not be completed';
    throw new AuthRequestError(message, code, response.status);
  }
  return result as T;
}

export async function registerShopAccount(input: RegisterShopInput): Promise<RegisterShopResponse> {
  return request<RegisterShopResponse>('auth/register', 'POST', input);
}

export async function signInShop(
  identifier: string,
  password: string,
  deviceId: string
): Promise<SignInResponse> {
  return request<SignInResponse>('auth/sign-in', 'POST', { identifier, password, deviceId });
}

export async function signInHelperAccount(
  identifier: string,
  pin: string,
  deviceId: string
): Promise<{ shop: ShopProfile; role: 'helper' }> {
  return request<{ shop: ShopProfile; role: 'helper' }>('auth/sign-in-helper', 'POST', {
    identifier,
    pin,
    deviceId,
  });
}

export async function sendOtpCode(payload: {
  shopId?: string;
  identifier?: string;
  purpose: 'register' | 'device_verify' | 'pin_reset';
  deviceId?: string;
}): Promise<SendOtpResponse> {
  return request<SendOtpResponse>('auth/send-otp', 'POST', payload);
}

export async function verifyOtpCode(payload: {
  shopId?: string;
  identifier?: string;
  purpose: 'register' | 'device_verify' | 'pin_reset';
  code: string;
  deviceId?: string;
}): Promise<{ verified: boolean; shop: ShopProfile }> {
  return request<{ verified: boolean; shop: ShopProfile }>('auth/verify-otp', 'POST', payload);
}

export async function getShopSession(): Promise<ShopProfile | null> {
  const response = await fetch('/api/backend/auth/session', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (response.status === 401) return null;
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = typeof result === 'object' && result !== null && 'code' in result && typeof result.code === 'string'
      ? result.code
      : 'REQUEST_FAILED';
    const message = typeof result === 'object' && result !== null && 'message' in result && typeof result.message === 'string'
      ? result.message
      : 'Could not verify the shop session';
    throw new AuthRequestError(message, code, response.status);
  }
  return (result as { shop: ShopProfile }).shop;
}

export async function signOutShop(): Promise<void> {
  await request<{ status: string }>('auth/sign-out', 'POST');
}

export async function changeAccountPassword(currentPassword: string, newPassword: string): Promise<void> {
  await request<{ status: string }>('auth/password/change', 'POST', { currentPassword, newPassword });
}

export async function resetOwnerPasswordViaOtp(
  identifier: string,
  otpCode: string,
  newPassword: string
): Promise<void> {
  await request<{ status: string }>('auth/password/reset', 'POST', { identifier, otpCode, newPassword });
}

export async function resetOwnerPin(
  shopId: string,
  newPin: string,
  verification: { currentPassword?: string; otpCode?: string; currentOwnerPin?: string }
): Promise<void> {
  await request<{ status: string }>('auth/pin/owner', 'POST', { shopId, newPin, ...verification });
}

export async function resetCashierPin(currentOwnerPin: string, newPin: string): Promise<void> {
  await request<{ status: string }>('auth/pin/cashier', 'POST', { currentOwnerPin, newPin });
}

export async function verifyRemotePin(
  shopId: string,
  role: 'owner' | 'helper',
  pin: string
): Promise<{ valid: boolean; canViewProfit: boolean }> {
  return request<{ valid: boolean; canViewProfit: boolean }>('auth/pin/verify', 'POST', { shopId, role, pin });
}

export async function requestTelegramLinkToken(): Promise<{
  linkToken: string;
  botUsername: string;
  telegramLinked: boolean;
}> {
  return request('auth/telegram/link-token', 'POST');
}
