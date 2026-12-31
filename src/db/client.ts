import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzleNode } from "drizzle-orm/node-postgres";
import { migrate as migrateNode } from "drizzle-orm/node-postgres/migrator";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { Pool } from "pg";
import { seedDatabase } from "./import";
import { parts } from "./schema";

export type Db = PgDatabase<PgQueryResultHKT>;

interface Connection {
  db: Db;
  close: () => Promise<void>;
}

const migrations = { migrationsFolder: path.join(process.cwd(), "drizzle") };

async function seedIfEmpty(db: Db) {
  const existing = await db.select({ slug: parts.slug }).from(parts).limit(1);
  if (existing.length === 0) await seedDatabase(db);
}

/** Öffnet PostgreSQL bei gesetzter `url`, sonst PGlite im Speicher, und macht die Datenbank startklar. */
export async function connect(url: string | undefined): Promise<Connection> {
  if (!url) {
    const client = new PGlite();
    const db = drizzlePglite(client);
    await migratePglite(db, migrations);
    await seedIfEmpty(db);
    return { db, close: () => client.close() };
  }

  const pool = new Pool({ connectionString: url, max: 5 });
  const db = drizzleNode(pool);
  // Die Sperre verhindert, dass parallel startende Prozesse gleichzeitig migrieren.
  const lock = await pool.connect();
  try {
    await lock.query("select pg_advisory_lock(hashtext('pc-build-init'))");
    await migrateNode(db, migrations);
    await seedIfEmpty(db);
  } catch (error) {
    lock.release(true);
    await pool.end();
    throw error;
  }
  await lock.query("select pg_advisory_unlock(hashtext('pc-build-init'))");
  lock.release();
  return { db, close: () => pool.end() };
}

// Auf `globalThis`, damit Hot Reload und getrennte Bundles dieselbe Instanz verwenden.
const shared = globalThis as typeof globalThis & { pcBuildDb?: Promise<Connection> };

export async function getDb(): Promise<Db> {
  shared.pcBuildDb ??= connect(process.env.DATABASE_URL).catch((error: unknown) => {
    shared.pcBuildDb = undefined;
    throw error;
  });
  return (await shared.pcBuildDb).db;
}
