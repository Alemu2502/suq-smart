import type { AppContext } from '../types/env';
import { checkDatabaseHealth } from '../services/health.service';
import { AppError } from '../middleware/errorHandler';

export async function getHealthController(c: AppContext) {
  try {
    const report = await checkDatabaseHealth(c.env.DATABASE_URL);
    return c.json(report, 200);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(503, 'DB_UNAVAILABLE', 'PostgreSQL health check failed');
  }
}
