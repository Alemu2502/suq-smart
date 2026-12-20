import { Hono } from 'hono';
import type { AppEnv } from '../types/env';
import {
  changePasswordController,
  createTelegramLinkController,
  getSessionController,
  registerShopController,
  resetCashierPinController,
  resetOwnerPinController,
  resetPasswordController,
  sendOtpController,
  signInController,
  signInHelperController,
  signOutController,
  verifyOtpController,
  verifyPinController,
} from '../controllers/auth.controller';

export const authRoutes = new Hono<AppEnv>();

authRoutes.post('/register', registerShopController);
authRoutes.post('/sign-in', signInController);
authRoutes.post('/sign-in-helper', signInHelperController);
authRoutes.post('/send-otp', sendOtpController);
authRoutes.post('/verify-otp', verifyOtpController);
authRoutes.get('/session', getSessionController);
authRoutes.post('/sign-out', signOutController);
authRoutes.post('/password/change', changePasswordController);
authRoutes.post('/password/reset', resetPasswordController);
authRoutes.post('/pin/owner', resetOwnerPinController);
authRoutes.post('/pin/cashier', resetCashierPinController);
authRoutes.post('/pin/verify', verifyPinController);
authRoutes.post('/telegram/link-token', createTelegramLinkController);
