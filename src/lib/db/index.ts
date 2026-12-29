import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import postgres from "postgres";
import * as schema from "./schema";

type Db = ReturnType<typeof drizzlePg<typeof schema>>;

declare global {
  var __heatwiseDb: { db: Db; ready: Promise<void> } | undefined;
}

const isPg = (u?: string) => Boolean(u && /^postgres(ql)?:\/\//.test(u));

/** First plain Postgres URL among the names hosts commonly set (Vercel, Neon, Prisma-era DIRECT_URL). */
export function postgresUrl(env = process.env): string | undefined {
  return [env.DATABASE_URL, env.POSTGRES_URL, env.DIRECT_URL].find(isPg);
}

function create(): { db: Db; ready: Promise<void> } {
  const url = postgresUrl() ?? process.env.DATABASE_URL;
  if (isPg(url)) {
    const client = postgres(url!, { max: 5, prepare: false });
    return { db: drizzlePg(client, { schema }), ready: Promise.resolve() };
  }
  // Local development and tests: embedded Postgres (PGlite), migrated on boot.
  if (process.env.NODE_ENV === "production" && !process.env.ALLOW_EMBEDDED_DB) {
    throw new Error("DATABASE_URL must be a postgres:// URL in production");
  }
  const dataDir = url?.startsWith("pglite:") ? url.slice("pglite:".length) : path.join(process.cwd(), ".data", "pglite");
  mkdirSync(dataDir, { recursive: true });
  const db = drizzlePglite({ connection: { dataDir }, schema });
  const ready = migratePglite(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return { db: db as unknown as Db, ready };
}

/** Created on first use so builds and imports never need a database. */
const instance = () => {
  if (!globalThis.__heatwiseDb) {
    const created = create();
    // A failed boot (bad URL, migration error) must not be cached forever.
    created.ready.catch(() => {
      if (globalThis.__heatwiseDb === created) globalThis.__heatwiseDb = undefined;
    });
    globalThis.__heatwiseDb = created;
  }
  return globalThis.__heatwiseDb;
};

/** Await before the first query in a request. Resolves instantly after boot. */
export async function getDb(): Promise<Db> {
  const i = instance();
  await i.ready;
  return i.db;
}

/** Sync handle for libraries that need one at construction (auth). Await dbReady() before queries. */
export const getRawDb = () => instance().db;
export const dbReady = () => instance().ready;

export { schema };
