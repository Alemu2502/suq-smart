import { z } from 'zod';

const passwordSchema = z.string().min(10).max(128);
const pinSchema = z.string().regex(/^\d{4}$/);

export const registerShopSchema = z.object({
  shopName: z.string().trim().min(1).max(150),
  subCity: z.string().trim().min(1).max(80),
  ownerName: z.string().trim().min(1).max(100),
  identifier: z.string().trim().min(8).max(254),
  password: passwordSchema,
  ownerPin: pinSchema,
  deviceId: z.string().trim().min(8).max(128),
  referralCode: z.string().trim().max(20).optional(),
});

export const signInSchema = z.object({
  identifier: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(128),
});

export const resetPinSchema = z.object({
  currentPassword: passwordSchema,
  newPin: pinSchema,
});

export const resetOwnerPinSchema = resetPinSchema.extend({
  shopId: z.string().uuid(),
});

export type RegisterShopInput = z.infer<typeof registerShopSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type ResetPinInput = z.infer<typeof resetPinSchema>;
export type ResetOwnerPinInput = z.infer<typeof resetOwnerPinSchema>;
