import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { requireAdminToken } from "@/lib/admin-auth";
import { COLLECTION_KEY, normalizeCollection } from "@/lib/visitor-analytics";
import { getCollectionSettings } from "@/lib/visitor-analytics-server";
import { QUIZ_VERSION, quizVersions } from "@/lib/quiz-analytics";
import { getQuizAnalytics } from "@/lib/quiz-analytics-server";
import { parseAdminTimeWindow } from "@/lib/admin-time-window";
export const dynamic = "force-dynamic";
const rows = <T>(result: unknown) =>
  (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[];
export async function GET(req: NextRequest) {
  const unauthorized = requireAdminToken(req);
  if (unauthorized) return unauthorized;
  try {
    const settings = await getCollectionSettings();
    const params = req.nextUrl.searchParams;
    const quizVersion = params.get("quizVersion") || QUIZ_VERSION;
    if (!(quizVersions as readonly string[]).includes(quizVersion))
      return NextResponse.json(
        { error: "Invalid quiz version" },
        { status: 400 },
      );
    const window = parseAdminTimeWindow(
      params.get("hours"),
      params.get("from"),
      params.get("to"),
    );
    const rangeMs = window.until.getTime() - window.since.getTime();
    if (!Number.isFinite(rangeMs) || rangeMs < 0 || rangeMs > 366 * 86400000)
      return NextResponse.json(
        { error: "Choose a date range of one year or less" },
        { status: 400 },
      );
    const days = Math.max(1, Math.ceil(rangeMs / 86400000));
    const page = Math.max(
      0,
      Math.min(10000, Math.floor(Number(params.get("page")) || 0)),
    );
    const session = params.get("session");
    const since = window.since.toISOString();
    const until = window.until.toISOString();
    const visitor = params.get("visitor");
    if (visitor && !/^[0-9a-f-]{36}$/i.test(visitor))
      return NextResponse.json({ error: "Invalid visitor" }, { status: 400 });
    const filter = sql`payload->>'v' = '2' and created_at >= ${since}::timestamp and created_at <= ${until}::timestamp ${visitor ? sql`and payload->>'visitorId' = ${visitor}` : sql``}`;
    if (session) {
      if (!/^[0-9a-f-]{36}$/i.test(session))
        return NextResponse.json({ error: "Invalid session" }, { status: 400 });
      const events = rows(
        await db.execute(
          sql`select id, event_type as type, path, element_text as label, section_name as section, scroll_depth as scroll, dwell_time_ms as "activeMs", payload->>'target' as target, payload->>'visitorId' as "visitorId", payload->'quiz' as quiz, to_timestamp((payload->>'time')::double precision / 1000) as time from behavioral_events where ${filter} and session_id = ${session} order by (payload->>'time')::double precision, coalesce((payload->'quiz'->>'sequence')::int,0), id limit 1001`,
        ),
      );
      return NextResponse.json({
        events: events.slice(0, 1000),
        truncated: events.length > 1000,
      });
    }
    const [
      overview,
      daily,
      pages,
      clicks,
      sections,
      sources,
      devices,
      sessions,
      storage,
      transitions,
      quiz,
    ] = await Promise.all([
      db.execute(sql`with s as (select session_id, count(*) filter(where event_type='page_view') as views, sum(coalesce(dwell_time_ms,0)) as active from behavioral_events where ${filter} group by session_id)
        select (select count(distinct payload->>'visitorId') from behavioral_events where ${filter})::int as visitors, count(*)::int as sessions, coalesce(sum(views),0)::int as views, coalesce(sum(active),0)::bigint as "activeMs", count(*) filter(where views=1 and coalesce(active,0)<10000)::int as bounces,
        (select count(*) from behavioral_events where ${filter} and event_type='click')::int as clicks,
        (select count(distinct session_id) from behavioral_events where ${filter} and created_at >= now()-interval '5 minutes')::int as "activeSessions" from s`),
      db.execute(
        sql`select to_char(created_at at time zone 'UTC' at time zone 'Asia/Kolkata','YYYY-MM-DD') as day, count(distinct payload->>'visitorId')::int as visitors, count(*) filter(where event_type='page_view')::int as views, count(*) filter(where event_type='click')::int as clicks from behavioral_events where ${filter} group by 1 order by 1`,
      ),
      db.execute(
        sql`select path, count(*) filter(where event_type='page_view')::int as views, count(distinct payload->>'visitorId')::int as visitors, coalesce(sum(dwell_time_ms),0)::bigint as "activeMs", coalesce(round(avg(scroll_depth)),0)::int as scroll from behavioral_events where ${filter} group by path order by views desc limit 50`,
      ),
      db.execute(
        sql`select element_text as label, path, section_name as section, payload->>'target' as target, count(*)::int as clicks, count(distinct payload->>'visitorId')::int as visitors from behavioral_events where ${filter} and event_type in ('click','commerce') group by 1,2,3,4 order by clicks desc limit 75`,
      ),
      db.execute(
        sql`select section_name as section, count(*) filter(where event_type='section_view')::int as views, count(*) filter(where event_type='click')::int as clicks, count(distinct payload->>'visitorId')::int as visitors from behavioral_events where ${filter} and section_name is not null group by 1 order by views desc, clicks desc limit 30`,
      ),
      db.execute(
        sql`select coalesce(nullif(payload->>'source',''),nullif(payload->>'referrer',''),'Direct / unknown') as source, payload->>'medium' as medium, payload->>'campaign' as campaign, count(distinct payload->>'visitorId')::int as visitors, count(distinct session_id)::int as sessions from behavioral_events where ${filter} and event_type='page_view' group by 1,2,3 order by visitors desc limit 30`,
      ),
      db.execute(
        sql`select payload->>'device' as device, count(distinct payload->>'visitorId')::int as visitors, count(distinct session_id)::int as sessions from behavioral_events where ${filter} group by 1 order by visitors desc`,
      ),
      db.execute(
        sql`select session_id as id, max(payload->>'visitorId') as visitor, max(payload->>'device') as device, min(to_timestamp((payload->>'time')::double precision/1000)) as start, max(to_timestamp((payload->>'time')::double precision/1000)) as "lastSeen", count(*) filter(where event_type='page_view')::int as views, count(*) filter(where event_type='click')::int as clicks, coalesce(sum(dwell_time_ms),0)::bigint as "activeMs", (array_agg(path order by (payload->>'time')::double precision) filter(where event_type='page_view'))[1] as entry, (array_agg(path order by (payload->>'time')::double precision desc) filter(where event_type='page_view'))[1] as exit from behavioral_events where ${filter} group by session_id order by "lastSeen" desc limit 25 offset ${page * 25}`,
      ),
      db.execute(
        sql`select count(*)::int as events, coalesce(sum(pg_column_size(b)),0)::bigint as bytes from behavioral_events b where payload->>'v' = '2'`,
      ),
      db.execute(
        sql`with p as (select path, lead(path) over(partition by session_id order by (payload->>'time')::double precision,id) as next from behavioral_events where ${filter} and event_type='page_view') select path, next, count(*)::int as count from p where next is not null group by 1,2 order by count desc limit 25`,
      ),
      getQuizAnalytics(filter, db, quizVersion),
    ]);
    return NextResponse.json(
      {
        settings,
        days,
        page,
        overview: rows(overview)[0],
        daily: rows(daily),
        pages: rows(pages),
        clicks: rows(clicks),
        sections: rows(sections),
        sources: rows(sources),
        devices: rows(devices),
        sessions: rows(sessions),
        storage: rows(storage)[0],
        transitions: rows(transitions),
        quiz,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Visitor analytics load failed", error);
    return NextResponse.json(
      { error: "Unable to load analytics" },
      { status: 503 },
    );
  }
}
export async function PATCH(req: NextRequest) {
  const unauthorized = requireAdminToken(req);
  if (unauthorized) return unauthorized;
  try {
    const body = await req.json();
    if (
      typeof body.enabled !== "boolean" ||
      ![7, 14, 30].includes(body.retentionDays)
    )
      return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
    const settings = normalizeCollection(body);
    await db
      .insert(siteSettings)
      .values({ key: COLLECTION_KEY, value: settings, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value: settings, updatedAt: new Date() },
      });
    return NextResponse.json(settings);
  } catch {
    return NextResponse.json(
      { error: "Settings were not saved" },
      { status: 503 },
    );
  }
}
export async function DELETE(req: NextRequest) {
  const unauthorized = requireAdminToken(req);
  if (unauthorized) return unauthorized;
  try {
    const settings = await getCollectionSettings();
    const result = await db.execute(
      sql`with deleted as (delete from behavioral_events where payload->>'v'='2' and created_at < now()- ${settings.retentionDays} * interval '1 day' returning 1) select count(*)::int as deleted from deleted`,
    );
    return NextResponse.json(rows(result)[0]);
  } catch {
    return NextResponse.json({ error: "Cleanup failed" }, { status: 503 });
  }
}
