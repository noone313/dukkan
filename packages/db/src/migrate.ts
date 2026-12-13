import { join } from 'node:path';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';

/**
 * Applies pending Drizzle migrations. Safe to run on every boot: already-applied
 * entries are skipped. Retries while the database container/instance warms up.
 */
export async function runMigrations(databaseUrl: string, attempts = 20): Promise<void> {
  const migrationsFolder = join(__dirname, '..', 'migrations');
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const client = postgres(databaseUrl, { max: 1, connect_timeout: 5, onnotice: () => undefined });
    try {
      await migrate(drizzle(client), { migrationsFolder });
      await client.end();
      return;
    } catch (err) {
      lastError = err;
      await client.end().catch(() => undefined);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw lastError;
}
