import { Pool, type PoolClient } from '@neondatabase/serverless';
import { AppError } from '../middleware/errorHandler';

export function requireDatabaseUrl(databaseUrl?: string): string {
  if (!databaseUrl || !databaseUrl.trim()) {
    throw new AppError(503, 'DB_UNCONFIGURED', 'Database connection is not configured');
  }
  return databaseUrl;
}

export async function withDbClient<T>(
  databaseUrl: string,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = new Pool({ connectionString: requireDatabaseUrl(databaseUrl) });
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
    await pool.end();
  }
}

export async function withTransaction<T>(
  databaseUrl: string,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  return withDbClient(databaseUrl, async (client) => {
    await client.query('BEGIN');
    try {
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    }
  });
}
