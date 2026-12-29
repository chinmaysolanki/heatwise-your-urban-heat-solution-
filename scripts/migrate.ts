/** Applies SQL migrations in ./drizzle to DATABASE_URL. Safe to run on every deploy. */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

// Prefer the direct (non-pooled) connection for DDL when one is configured.
const isPg = (u?: string) => Boolean(u && /^postgres(ql)?:\/\//.test(u));
const url = [process.env.DIRECT_URL, process.env.DATABASE_URL, process.env.POSTGRES_URL].find(isPg);
if (!url) {
  if (process.env.VERCEL_ENV === "production") {
    console.error("No postgres:// URL in DIRECT_URL, DATABASE_URL or POSTGRES_URL. Refusing to deploy without a database.");
    process.exit(1);
  }
  console.log("No postgres:// URL; skipping (embedded PGlite migrates itself).");
  process.exit(0);
}
const client = postgres(url, { max: 1 });
await migrate(drizzle(client), { migrationsFolder: "drizzle" });
await client.end();
console.log("Migrations applied.");
