// import { Hono } from 'hono';
// import type { AppBindings, AppEnv } from './types/env';
// import { securityHeadersMiddleware, strictCorsMiddleware } from './middleware/security';
// import { errorHandler, notFoundHandler } from './middleware/errorHandler';
// import { healthRoutes } from './routes/health.routes';
// import { syncRoutes } from './routes/sync.routes';
// import { telegramRoutes } from './routes/telegram.routes';
// import { aiRoutes } from './routes/ai.routes';
// import { authRoutes } from './routes/auth.routes';
// import { sendNightlySummaries } from './services/telegramBot.service';

// const app = new Hono<AppEnv>();

// app.use('*', securityHeadersMiddleware);
// app.use('/api/*', strictCorsMiddleware);

// app.route('/api/health', healthRoutes);
// app.route('/api/sync', syncRoutes);
// app.route('/api/telegram', telegramRoutes);
// app.route('/api/ai', aiRoutes);
// app.route('/api/auth', authRoutes);

// app.notFound(notFoundHandler);
// app.onError(errorHandler);

// export default {
//   fetch: app.fetch,
//   async scheduled(_event: ScheduledEvent, env: AppBindings, ctx: ExecutionContext) {
//     ctx.waitUntil(sendNightlySummaries(env));
//   },
// };


import { Hono } from 'hono';
import type { AppBindings, AppEnv } from './types/env';
import { securityHeadersMiddleware, strictCorsMiddleware } from './middleware/security';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { healthRoutes } from './routes/health.routes';
import { syncRoutes } from './routes/sync.routes';
import { telegramRoutes } from './routes/telegram.routes';
import { aiRoutes } from './routes/ai.routes';
import { authRoutes } from './routes/auth.routes';
import { paymentRoutes } from './routes/payment.routes';
import { sendNightlySummaries } from './services/telegramBot.service';

const app = new Hono<AppEnv>();

app.use('*', securityHeadersMiddleware);
app.use('/api/*', strictCorsMiddleware);

app.route('/api/health', healthRoutes);
app.route('/api/sync', syncRoutes);
app.route('/api/telegram', telegramRoutes);
app.route('/api/ai', aiRoutes);
app.route('/api/auth', authRoutes);
app.route('/api/payments', paymentRoutes);

app.notFound(notFoundHandler);
app.onError(errorHandler);

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: AppBindings, ctx: ExecutionContext) {
    ctx.waitUntil(sendNightlySummaries(env));
  },
};
