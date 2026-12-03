import { neon } from '@neondatabase/serverless';

const databaseUrl = import.meta.env.VITE_DATABASE_URL;

if (!databaseUrl) {
  console.error('Missing VITE_DATABASE_URL — check your .env file');
}

export const sql = neon(databaseUrl);
