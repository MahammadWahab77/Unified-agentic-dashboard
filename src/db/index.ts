import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema.js';

// Setup database connection
export const sqlite = new Database('local.db');
export const db = drizzle(sqlite, { schema });
