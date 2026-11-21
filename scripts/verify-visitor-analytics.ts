import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
config({ quiet: true });
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { analyticsInsert } from "../lib/visitor-analytics-insert";
async function main() {
  const client = postgres(process.env.DATABASE_URL!, {
    max: 1,
    prepare: false,
  });
  const db = drizzle(client);
  const id = randomUUID(),
    session = randomUUID(),
    visitor = randomUUID();
  const row = {
    id,
    session_id: session,
    event_type: "page_view",
    path: "/shop",
    element_text: null,
    section_name: null,
    scroll_depth: null,
    dwell_time_ms: null,
    payload: { v: 2, visitorId: visitor, device: "mobile", time: Date.now() },
  };
  try {
    try {
      await db.transaction(async (tx) => {
        await tx.execute(
          sql`insert into site_settings(key,value) values('visitor_analytics_collection','{"enabled":false,"retentionDays":30}') on conflict(key) do update set value=excluded.value`,
        );
        await tx.execute(analyticsInsert([row]));
        let result = await tx.execute(
          sql`select count(*)::int as n from behavioral_events where id=${id}`,
        );
        assert.equal(result[0].n, 0);
        await tx.execute(
          sql`update site_settings set value='{"enabled":true,"retentionDays":7}' where key='visitor_analytics_collection'`,
        );
        await tx.execute(analyticsInsert([row]));
        await tx.execute(analyticsInsert([row]));
        result = await tx.execute(
          sql`select count(*)::int as n from behavioral_events where id=${id}`,
        );
        assert.equal(result[0].n, 1);
        await tx.execute(
          sql`update site_settings set value='{"enabled":false,"retentionDays":7}' where key='visitor_analytics_collection'`,
        );
        await tx.execute(analyticsInsert([{ ...row, id: randomUUID() }]));
        result = await tx.execute(
          sql`select count(*)::int as n from behavioral_events where session_id=${session}`,
        );
        assert.equal(result[0].n, 1);
        throw new Error("ROLLBACK_VERIFIED");
      });
    } catch (e) {
      if (!(e instanceof Error) || e.message !== "ROLLBACK_VERIFIED") throw e;
    }
    const result = await db.execute(
      sql`select count(*)::int as n from behavioral_events where session_id=${session}`,
    );
    assert.equal(result[0].n, 0);
    console.log(
      "PASS: off blocks writes, on accepts, retries deduplicate, turning off blocks queued events; all fixture data/settings rolled back.",
    );
    const response = await fetch(
      "http://localhost:3002/api/admin/analytics?days=7",
      {
        headers: { "x-admin-token": process.env.ADMIN_API_TOKEN || "" },
        signal: AbortSignal.timeout(60000),
      },
    );
    const report = await response.json();
    assert.equal(response.status, 200, report.error);
    assert.ok(Array.isArray(report.sessions));
    assert.equal(typeof report.overview.visitors, "number");
    console.log(
      "PASS: authenticated analytics aggregates run successfully against the real database.",
    );
  } finally {
    await client.end();
  }
}
main()
  .then(() => process.exit(0))
  .catch(() => {
    console.error("Analytics integration verification failed");
    process.exit(1);
  });
