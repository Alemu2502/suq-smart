import { Hono } from 'hono';
import type { AppEnv } from './types/env';
import { securityHeadersMiddleware, strictCorsMiddleware } from './middleware/security';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { healthRoutes } from './routes/health.routes';
import { syncRoutes } from './routes/sync.routes';

const app = new Hono<AppEnv>();

app.use('*', securityHeadersMiddleware);
app.use('/api/*', strictCorsMiddleware);

app.route('/api/health', healthRoutes);
app.route('/api/sync', syncRoutes);

app.notFound(notFoundHandler);
app.onError(errorHandler);

export default app;
