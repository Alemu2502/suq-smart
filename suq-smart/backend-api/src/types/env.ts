import type { Context } from 'hono';

export interface AppBindings {
  DATABASE_URL: string;
  CORS_ORIGIN?: string;
  TELEGRAM_BOT_TOKEN?: string;
}

export interface AppEnv {
  Bindings: AppBindings;
}

export type AppContext = Context<AppEnv>;
