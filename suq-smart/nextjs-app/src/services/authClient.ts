import { ShopProfile } from '@/types/pos';

export interface RegisterShopInput {
  shopName: string;
  subCity: string;
  ownerName: string;
  identifier: string;
  password: string;
  ownerPin: string;
  deviceId: string;
  referralCode?: string;
}

interface ShopResponse {
  shop: ShopProfile;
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

export async function registerShopAccount(input: RegisterShopInput): Promise<ShopProfile> {
  const result = await request<ShopResponse>('auth/register', 'POST', input);
  return result.shop;
}

export async function signInShop(identifier: string, password: string): Promise<ShopProfile> {
  const result = await request<ShopResponse>('auth/sign-in', 'POST', { identifier, password });
  return result.shop;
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
  return (result as ShopResponse).shop;
}

export async function signOutShop(): Promise<void> {
  await request<{ status: string }>('auth/sign-out', 'POST');
}

export async function resetOwnerPin(shopId: string, currentPassword: string, newPin: string): Promise<void> {
  await request<{ status: string }>('auth/pin/owner', 'POST', { shopId, currentPassword, newPin });
}

export async function resetCashierPin(currentPassword: string, newPin: string): Promise<void> {
  await request<{ status: string }>('auth/pin/cashier', 'POST', { currentPassword, newPin });
}
