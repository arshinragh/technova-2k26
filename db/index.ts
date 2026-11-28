import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './postgres-schema';

let database: PostgresJsDatabase<typeof schema> | undefined;

export function isLocalDatabaseUrl(url: string) {
  const { hostname } = new URL(url);
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

export function getDb() {
  if (!database) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not configured.');
    database = drizzle(postgres(url, {
      ssl: false,
      max: 20,
      prepare: false
    }), { schema });
  }
  return database;
}
