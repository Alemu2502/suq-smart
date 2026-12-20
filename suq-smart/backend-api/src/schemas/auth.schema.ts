import { z } from 'zod';

const pinSchema = z.string().regex(/^\d{4}$/, 'PIN must be exactly 4 digits');
const otpCodeSchema = z.string().regex(/^\d{6}$/, 'OTP code must be exactly 6 digits');
const purposeSchema = z.enum(['register', 'device_verify', 'pin_reset']);

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
    'Password must include uppercase, lowercase, and a number'
  );

function containsIdentityToken(password: string, ownerName: string, shopName: string): boolean {
  const lowerPw = password.toLowerCase();
  const tokens = `${ownerName} ${shopName}`
    .toLowerCase()
    .split(/[^a-z0-9\u1200-\u137f]+/)
    .filter((token) => token.length >= 3);
  return tokens.some((token) => lowerPw.includes(token));
}

export const registerShopSchema = z
  .object({
    shopName: z.string().trim().min(2, 'Shop name is required').max(120),
    subCity: z.string().trim().min(2, 'Location is required').max(120),
    ownerName: z.string().trim().min(2, 'Owner name is required').max(120),
    phone: z.string().trim().min(9, 'Phone number is required').max(20),
    password: passwordSchema,
    ownerPin: pinSchema,
    helperPin: pinSchema,
    deviceId: z.string().trim().min(8).max(128),
    language: z.enum(['am', 'om', 'ti', 'en']).optional(),
  })
  .refine((data) => !containsIdentityToken(data.password, data.ownerName, data.shopName), {
    message: 'Password cannot contain your name or shop name',
    path: ['password'],
  });

export const signInSchema = z.object({
  identifier: z.string().trim().min(9).max(20),
  password: z.string().min(1).max(128),
  deviceId: z.string().trim().min(8).max(128),
});

export const signInHelperSchema = z.object({
  identifier: z.string().trim().min(9).max(20),
  pin: pinSchema,
  deviceId: z.string().trim().min(8).max(128),
});

export const sendOtpSchema = z
  .object({
    shopId: z.string().uuid().optional(),
    identifier: z.string().trim().min(9).max(20).optional(),
    purpose: purposeSchema,
    deviceId: z.string().trim().min(8).max(128).optional(),
  })
  .refine((data) => Boolean(data.shopId || data.identifier), {
    message: 'Either shopId or phone identifier is required',
  });

export const verifyOtpSchema = z
  .object({
    shopId: z.string().uuid().optional(),
    identifier: z.string().trim().min(9).max(20).optional(),
    purpose: purposeSchema,
    code: otpCodeSchema,
    deviceId: z.string().trim().min(8).max(128).optional(),
  })
  .refine((data) => Boolean(data.shopId || data.identifier), {
    message: 'Either shopId or phone identifier is required',
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});

export const resetOwnerPinSchema = z
  .object({
    shopId: z.string().uuid(),
    newPin: pinSchema,
    currentPassword: z.string().min(1).max(128).optional(),
    otpCode: otpCodeSchema.optional(),
    currentOwnerPin: pinSchema.optional(),
  })
  .refine(
    (data) => Boolean(data.currentPassword || data.otpCode || data.currentOwnerPin),
    { message: 'Provide password, OTP code, or current Owner PIN to reset PIN' }
  );

export const resetCashierPinSchema = z.object({
  currentOwnerPin: pinSchema,
  newPin: pinSchema,
});

export const verifyPinSchema = z.object({
  shopId: z.string().uuid(),
  role: z.enum(['owner', 'helper']),
  pin: pinSchema,
});

export type RegisterShopInput = z.infer<typeof registerShopSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type SignInHelperInput = z.infer<typeof signInHelperSchema>;
export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ResetOwnerPinInput = z.infer<typeof resetOwnerPinSchema>;
export type ResetCashierPinInput = z.infer<typeof resetCashierPinSchema>;
export type VerifyPinInput = z.infer<typeof verifyPinSchema>;

export const resetPasswordSchema = z.object({
  identifier: z.string().trim().min(9).max(16),
  otpCode: z.string().regex(/^\d{6}$/),
  newPassword: changePasswordSchema.shape.newPassword,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
