import { defineConfig } from 'drizzle-kit';
import { config } from 'dotenv';

config({ path: '.env.local' });
config();

const url = process.env.TURSO_DATABASE_URL || 'file:local.db';
const isLocal = url.startsWith('file:');

export default defineConfig({
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dialect: isLocal ? 'sqlite' : 'turso',
  dbCredentials: isLocal
    ? { url }
    : {
        url,
        authToken: process.env.TURSO_AUTH_TOKEN,
      },
});
