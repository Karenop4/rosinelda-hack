import { createClient, type Client } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import * as schema from './schema';

const globalForDb = globalThis as unknown as {
  libsqlClient?: Client;
  db?: LibSQLDatabase<typeof schema>;
};

const url = process.env.TURSO_DATABASE_URL || 'file:local.db';
const authToken = process.env.TURSO_AUTH_TOKEN;

export const libsqlClient =
  globalForDb.libsqlClient ??
  createClient({
    url,
    authToken: authToken || undefined,
  });

export const db =
  globalForDb.db ?? drizzle(libsqlClient, { schema });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.libsqlClient = libsqlClient;
  globalForDb.db = db;
}
