import { Hono } from 'hono';
import type { AppEnv } from '../types/env';
import {
  getSessionController,
  registerShopController,
  resetCashierPinController,
  resetOwnerPinController,
  signInController,
  signOutController,
} from '../controllers/auth.controller';

export const authRoutes = new Hono<AppEnv>();

authRoutes.post('/register', registerShopController);
authRoutes.post('/sign-in', signInController);
authRoutes.get('/session', getSessionController);
authRoutes.post('/sign-out', signOutController);
authRoutes.post('/pin/owner', resetOwnerPinController);
authRoutes.post('/pin/cashier', resetCashierPinController);
