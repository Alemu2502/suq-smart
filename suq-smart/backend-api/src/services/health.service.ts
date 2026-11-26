import { withDbClient } from '../db/client';

export interface HealthReport {
  status: 'ok';
  database: 'connected';
  timestamp: string;
}

export async function checkDatabaseHealth(databaseUrl: string): Promise<HealthReport> {
  await withDbClient(databaseUrl, async (client) => {
    await client.query('SELECT 1 AS ok');
  });

  return {
    status: 'ok',
    database: 'connected',
    timestamp: new Date().toISOString(),
  };
}
