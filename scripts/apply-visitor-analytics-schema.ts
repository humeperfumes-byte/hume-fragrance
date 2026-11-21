import { config } from "dotenv";
import { readFileSync } from "node:fs";
import postgres from "postgres";

config({ path: ".env.local" });
config();

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL required");
  const client = postgres(process.env.DATABASE_URL, {
    max: 1,
    prepare: false,
    connect_timeout: 10,
  });
  try {
    await client.begin(async (tx) => {
      await tx.unsafe("set local lock_timeout = '5s'");
      await tx.unsafe("set local statement_timeout = '15s'");
      await tx.unsafe(readFileSync("sql/visitor_analytics.sql", "utf8"));
    });
    console.log(
      "Visitor analytics ready; existing data and collection setting preserved.",
    );
  } finally {
    await client.end();
  }
}

main().catch(() => {
  console.error(
    "Visitor analytics migration failed. Check database connectivity and permissions.",
  );
  process.exitCode = 1;
});
