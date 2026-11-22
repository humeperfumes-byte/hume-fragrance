import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  QUIZ_VERSION,
  stepsForQuiz,
  type QuizReport,
} from "@/lib/quiz-analytics";
const rows = <T>(value: unknown) =>
  (Array.isArray(value) ? value : (value as { rows: T[] }).rows) as T[];
export async function getQuizAnalytics(
  filter: SQL,
  database: Pick<typeof db, "execute"> = db,
  version: string = QUIZ_VERSION,
): Promise<QuizReport> {
  const allCohort = sql`with e as (select id, payload->'quiz' as q, payload->>'visitorId' as visitor, created_at, (payload->>'time')::double precision as at from behavioral_events where ${filter} and event_type='quiz'),
 a as (select q->>'attempt' as attempt,max(visitor) as visitor,max(q->>'version') as version,bool_or(q->>'action'='complete') as completed,max(created_at) as last_seen,(array_agg((q->>'step')::int order by (q->>'sequence')::int desc,at desc,id) filter(where q->>'step' is not null))[1] as last_step from e group by 1 having bool_or(q->>'action'='start'))`;
  const cohort = sql`with e as (select id, payload->'quiz' as q, payload->>'visitorId' as visitor, created_at, (payload->>'time')::double precision as at from behavioral_events where ${filter} and event_type='quiz' and payload->'quiz'->>'version'=${version}), a as (select q->>'attempt' as attempt,max(visitor) as visitor,max(q->>'version') as version,bool_or(q->>'action'='complete') as completed,max(created_at) as last_seen,(array_agg((q->>'step')::int order by (q->>'sequence')::int desc,at desc,id) filter(where q->>'step' is not null))[1] as last_step from e group by 1 having bool_or(q->>'action'='start'))`;
  const [summary, funnel, answers, recommendations, versions] =
    await Promise.all([
      database.execute(
        sql`${cohort} select count(*)::int as starts,count(distinct visitor)::int as visitors,count(*) filter(where completed)::int as completed,count(*) filter(where not completed and last_seen > now()-interval '30 minutes')::int as active,count(*) filter(where not completed and last_seen <= now()-interval '30 minutes')::int as dropped,(select count(distinct q->>'attempt') from e join a on a.attempt=e.q->>'attempt' where q->>'action'='restart')::int as retakes,(select count(distinct q->>'attempt') from e join a on a.attempt=e.q->>'attempt' where q->>'action'='recommendation_click' and a.completed)::int as clicked,coalesce((select percentile_cont(0.5) within group(order by (q->>'elapsedMs')::double precision) from e join a on a.attempt=e.q->>'attempt' where q->>'action'='complete'),0)::bigint as "medianMs" from a`,
      ),
      database.execute(
        sql`${cohort} select s.step,count(distinct a.attempt) filter(where e.q->>'action'='step_view')::int as viewed,count(distinct a.attempt) filter(where e.q->>'action'='answer')::int as answered,count(distinct a.attempt) filter(where e.q->>'action'='next')::int as advanced,count(distinct a.attempt) filter(where e.q->>'action'='back')::int as back,(select count(*)::int from a a2 where not a2.completed and a2.last_seen <= now()-interval '30 minutes' and a2.last_step=s.step) as dropped,coalesce(percentile_cont(0.5) within group(order by (e.q->>'elapsedMs')::double precision) filter(where e.q->>'action'='next' and a.attempt is not null),0)::bigint as "medianMs" from generate_series(1,${stepsForQuiz(version).length}) as s(step) left join e on (e.q->>'step')::int=s.step left join a on a.attempt=e.q->>'attempt' group by s.step order by s.step`,
      ),
      database.execute(
        sql`${cohort}, latest as (select distinct on(q->>'attempt',q->>'question') q from e join a on a.attempt=e.q->>'attempt' where q->>'action'='answer' order by q->>'attempt',q->>'question',(q->>'sequence')::int desc,at desc,e.id desc) select q->>'question' as question,choice as answer,count(*)::int as attempts from latest cross join lateral jsonb_array_elements_text(case when q->'answers' is not null then case when jsonb_array_length(q->'answers')>0 then q->'answers' else '["Surprise me"]'::jsonb end else jsonb_build_array(q->>'answer') end) as choice group by 1,2 order by 1,attempts desc`,
      ),
      database.execute(
        sql`${cohort}, shown as (select p->>'id' as id,max(p->>'name') as name,count(distinct a.attempt)::int as shown from e join a on a.attempt=e.q->>'attempt' cross join lateral jsonb_array_elements(e.q->'products') as p where e.q->>'action'='complete' group by 1), clicks as (select q->>'productId' as id,count(distinct a.attempt) filter(where q->>'action'='recommendation_click')::int as clicks,count(distinct a.attempt) filter(where q->>'action'='recommendation_add')::int as adds from e join a on a.attempt=e.q->>'attempt' where a.completed and q->>'action' in ('recommendation_click','recommendation_add') group by 1) select shown.*,coalesce(clicks.clicks,0)::int as clicks,coalesce(clicks.adds,0)::int as adds from shown left join clicks using(id) order by shown desc,clicks desc limit 50`,
      ),
      database.execute(
        sql`${allCohort} select version,count(*)::int as starts,count(*) filter(where completed)::int as completed from a group by version order by version`,
      ),
    ]);
  return {
    version,
    summary: rows<QuizReport["summary"]>(summary)[0],
    funnel: rows<QuizReport["funnel"][number]>(funnel),
    answers: rows<QuizReport["answers"][number]>(answers),
    recommendations:
      rows<QuizReport["recommendations"][number]>(recommendations),
    versions: rows<QuizReport["versions"][number]>(versions),
  };
}
