import { config } from "dotenv";
import { readFileSync } from "node:fs";
import postgres from "postgres";

// Use .env as the main configuration; keep existing local-only settings as a fallback.
config();
config({ path: ".env.local" });

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL required");
  const client = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 10 });
  try {
    await client.begin(async tx => {
      await tx.unsafe("set local lock_timeout = '5s'");
      await tx.unsafe("set local statement_timeout = '15s'");
      await tx.unsafe(readFileSync("sql/motion_media.sql", "utf8"));
    });
    console.log("HUME in Motion table ready.");
  } finally {
    await client.end();
  }
}

main().catch(() => {
  console.error("Motion gallery migration failed. Check database connectivity and permissions.");
  process.exitCode = 1;
});
