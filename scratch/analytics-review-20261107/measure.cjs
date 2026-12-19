const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '../..');
const dotenv = require(path.join(root, 'node_modules/dotenv'));
dotenv.config({ path: path.join(root, '.env.local'), quiet: true });
dotenv.config({ path: path.join(root, '.env'), quiet: true });
const postgres = require(path.join(root, 'node_modules/postgres'));
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15, idle_timeout: 2 });
const end = '2026-11-06T22:48:00Z';
async function main() {
 const data = await sql.begin('read only', async tx => {
  await tx`set local statement_timeout = '20000ms'`;
  const clock=await tx`select current_timestamp::text as database_now, current_setting('TimeZone') as timezone`;
  const tables=['consent_events','cart_events','behavioral_events','checkout_drafts','orders'];
  const summary={clock,end,coverage:{},events:{}};
  for(const table of tables){
   summary.coverage[table]=await tx`select count(*)::int as rows,min(created_at)::text as earliest,max(created_at)::text as latest,count(*) filter(where created_at >= ${end}::timestamp)::int as after_report_end from ${tx(table)}`;
  }
  summary.events.consent=await tx`select coalesce(data->>'eventType','(missing)') as event_type,count(*)::int as events from consent_events where created_at >= ${end}::timestamp-interval '30 days' and created_at < ${end}::timestamp group by 1 order by 2 desc limit 25`;
  summary.events.cart=await tx`select event_type,count(*)::int as events,count(distinct session_id)::int as sessions from cart_events where created_at >= ${end}::timestamp-interval '30 days' and created_at < ${end}::timestamp group by 1 order by 2 desc limit 25`;
  summary.events.behavior=await tx`select event_type,count(*)::int as events,count(distinct session_id)::int as sessions from behavioral_events where created_at >= ${end}::timestamp-interval '30 days' and created_at < ${end}::timestamp group by 1 order by 2 desc limit 25`;
  summary.orderGroups=await tx`select status,payment_method,checkout_channel,count(*)::int as orders,count(*) filter(where payment_captured_at is not null)::int as captured,count(*) filter(where external_payment_receipt is not null)::int as external_receipt from orders where created_at>=${end}::timestamp-interval '30 days' and created_at<${end}::timestamp group by 1,2,3 order by 4 desc limit 50`;
  return summary;
 });
 fs.writeFileSync(path.join(__dirname,'initial-aggregates.json'), JSON.stringify(data,null,2));
 console.log(JSON.stringify(data,null,2));
}
main().catch(e=>{console.error(JSON.stringify({error:e.code||e.name,message:String(e.message).replace(/postgres(?:ql)?:\/\/[^\s]+/g,'[REDACTED]')}));process.exitCode=1;}).finally(()=>sql.end({timeout:2}));
