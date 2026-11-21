import { sql } from "drizzle-orm";
import { COLLECTION_KEY } from "@/lib/visitor-analytics";
export type StoredAnalyticsEvent = {
  id: string;
  session_id: string;
  event_type: string;
  path: string;
  element_text: string | null;
  section_name: string | null;
  scroll_depth: number | null;
  dwell_time_ms: number | null;
  payload: Record<string, unknown>;
};
export function analyticsInsert(rows: StoredAnalyticsEvent[]) {
  if (!rows.length) throw new Error("Empty batch");
  return sql`insert into behavioral_events (id, session_id, event_type, path, element_text, section_name, scroll_depth, dwell_time_ms, payload)
      select e.id, e.session_id, e.event_type, e.path, e.element_text, e.section_name, e.scroll_depth, e.dwell_time_ms, e.payload
      from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as e(id text, session_id text, event_type text, path text, element_text text, section_name text, scroll_depth int, dwell_time_ms int, payload jsonb)
      where (select count(*) from behavioral_events where session_id = ${rows[0].session_id} and created_at > now()-interval '1 minute') < 300
      and exists (select 1 from site_settings where key = ${COLLECTION_KEY} and value->>'enabled' = 'true')
      on conflict (id) do nothing`;
}
