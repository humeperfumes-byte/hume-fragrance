import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { parse } from "dotenv";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../db/schema";
import { defaultAdminControls, ADMIN_CONTROLS_KEY } from "../lib/admin-settings";

const envPath = ".env.magic-test.local";
const env = parse(readFileSync(envPath));
const target = new URL(env.DATABASE_URL);
const ref = decodeURIComponent(target.username).split(".").slice(1).join(".");
if (ref !== "yeiypktnvevkbwjocigo" || !env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") || env.NEXT_PUBLIC_RAZORPAY_KEY_ID !== env.RAZORPAY_KEY_ID) throw new Error("Refusing an unexpected test target or payment mode");
const liveEnv = parse(readFileSync(".env.local"));
const liveTarget = new URL(liveEnv.DATABASE_URL);
if (decodeURIComponent(liveTarget.username) === decodeURIComponent(target.username)) throw new Error("Test target matches live target");
const sql = postgres(env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15, idle_timeout: 2 });
const live = postgres(liveEnv.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15, idle_timeout: 2, connection: { default_transaction_read_only: "on", statement_timeout: 15000 } });
const identifier = (value: string) => `"${value.replaceAll('"', '""')}"`;
async function main() {
  const marker = await sql`select to_regclass('public.secure_checkout_sessions') as present`;
  if (marker[0].present) console.log("HUME test schema already exists; completing idempotent catalogue setup.");
  if (!marker[0].present) {
  const tables = await sql<{ table_name: string }[]>`select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by table_name`;
  const archive = "legacy_before_magic_20261127";
  const existingArchive = await sql`select 1 from information_schema.schemata where schema_name=${archive}`;
  if (existingArchive.length) throw new Error("Existing archive needs inspection before initialization");
  mkdirSync("output/security/magic-test", { recursive: true });
  const backupPath = "output/security/magic-test/legacy-data-20261127.json";
  if (existsSync(backupPath)) throw new Error("Existing backup preserved; inspect before retry");
  const backup: Record<string, unknown> = {};
  for (const { table_name: name } of tables) {
    const records = await sql.unsafe(`select row_to_json(t) as record from public.${identifier(name)} t limit 10001`);
    if (records.length > 10000) throw new Error("Backup exceeds expected test data size");
    backup[name] = records.map(row => row.record);
  }
  const bytes = JSON.stringify({ target: "approved-unused-test-project", tables: backup });
  writeFileSync(backupPath, bytes, { flag: "wx" });
  const digest = createHash("sha256").update(bytes).digest("hex");
  const migrationFile = readdirSync("output/magic-test-migrations").find(file => file.endsWith(".sql"));
  if (!migrationFile) throw new Error("Generated schema missing");
  const statements = readFileSync(`output/magic-test-migrations/${migrationFile}`, "utf8").split("--> statement-breakpoint").map(s => s.trim()).filter(Boolean);
  await sql.begin(async tx => {
    await tx.unsafe("SET LOCAL lock_timeout = '10s'");
    await tx.unsafe("SET LOCAL statement_timeout = '30s'");
    await tx.unsafe(`ALTER SCHEMA public RENAME TO ${identifier(archive)}`);
    await tx.unsafe("CREATE SCHEMA public AUTHORIZATION postgres");
    await tx.unsafe("REVOKE ALL ON SCHEMA public FROM PUBLIC, anon, authenticated");
    for (const statement of statements) await tx.unsafe(statement);
    await tx.unsafe("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated");
    await tx.unsafe("REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated");
  });
  console.log(JSON.stringify({ legacySchema: archive, backedUpTables: tables.length, backupSha256: digest }));
  }
  const db = drizzle(sql, { schema });
  // Copy public catalogue data only. No customers, old orders or sessions.
  for (const [name, table] of [["catalog_categories", schema.catalogCategories], ["products", schema.products], ["product_categories", schema.productCategories], ["accessories", schema.accessories]] as const) {
    const where = name === "products" ? " where visibility='public'" : name === "product_categories" ? " where product_id in (select id from public.products where visibility='public')" : "";
    const rows = await live.unsafe(`select * from public.${identifier(name)}${where} limit 500`);
    const mapped = rows.map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => [key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase()), value])));
    if (mapped.length) await db.insert(table).values(mapped as never).onConflictDoNothing();
    console.log(`${name}: ${rows.length} public catalogue records copied`);
  }
  await db.insert(schema.siteSettings).values({ key: ADMIN_CONTROLS_KEY, value: { ...defaultAdminControls, magicCheckoutEnabled: true, whatsappCheckoutEnabled: false, welcomeBackEnabled: false } }).onConflictDoNothing();
  let text = readFileSync(envPath, "utf8");
  const set = (key: string, value: string) => { const pattern = new RegExp(`^${key}=.*$`, "m"); text = pattern.test(text) ? text.replace(pattern, `${key}=${value}`) : `${text}\n${key}=${value}\n`; };
  if (!env.ADMIN_API_TOKEN) set("ADMIN_API_TOKEN", randomBytes(32).toString("hex"));
  set("RAZORPAY_MAGIC_CHECKOUT_READY", "true");
  set("HUME_MAGIC_TEST_ENVIRONMENT", "true");
  set("NEXT_PUBLIC_HUME_MAGIC_TEST", "true");
  set("RAZORPAY_ALLOWED_HOSTS", "localhost,127.0.0.1");
  writeFileSync(envPath, text);
  console.log(JSON.stringify({ initialized: true, legacySchema: "legacy_before_magic_20261127", liveWrites: 0 }));
}
main().catch(error => { console.error("Test initialization failed:", error.code || error.cause?.code || "SETUP_FAILED"); process.exitCode = 1; }).finally(async () => { await Promise.all([sql.end({ timeout: 3 }), live.end({ timeout: 3 })]); });
