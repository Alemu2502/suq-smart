import type { Context } from 'hono';

export interface AppBindings {
  DATABASE_URL: string;
  CORS_ORIGIN?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_BOT_USERNAME?: string;
  AI_SCAN_API_URL?: string;
  AI_SCAN_API_KEY?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
}

export interface AppEnv {
  Bindings: AppBindings;
}

export type AppContext = Context<AppEnv>;
