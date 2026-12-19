const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '../..');
const dotenv = require(path.join(root, 'node_modules/dotenv'));
dotenv.config({path:path.join(root,'.env.local'),quiet:true});
dotenv.config({path:path.join(root,'.env'),quiet:true});
const postgres=require(path.join(root,'node_modules/postgres'));
const sql=postgres(process.env.DATABASE_URL,{max:1,prepare:false,connect_timeout:15,idle_timeout:2});
const end='2026-11-06T22:48:00Z';
const split=x=>String(x||'').split(',').map(x=>x.trim()).filter(Boolean);
const defaults=JSON.parse(fs.readFileSync(path.join(root,'lib/admin-data-filters.ts'),'utf8').match(/DEFAULT_INTERNAL_PHONES\s*=\s*(\[[^;]+\])/)[1]);
const normPhone=x=>{let n=String(x||'').replace(/\D/g,'');return n.length===10?'91'+n:n;};
const config={emails:split(process.env.ADMIN_EXCLUDED_EMAILS).map(x=>x.toLowerCase()),phones:[...defaults,...split(process.env.ADMIN_EXCLUDED_PHONES)].map(normPhone),sessionIds:split(process.env.ADMIN_EXCLUDED_SESSION_IDS),ips:split(process.env.ADMIN_EXCLUDED_IPS),ua:split(process.env.ADMIN_EXCLUDED_USER_AGENT_MATCHES).map(x=>x.toLowerCase())};
async function main(){
 const result=await sql.begin('read only',async tx=>{
  await tx`set local statement_timeout='45000ms'`;
  const base=tx`
with bounds as(select ${end}::timestamp as ending), raw as materialized(
 select 'behavior'::text as kind,session_id,created_at,event_type,path,user_agent,ip_address,null::text as country,null::text as source,payload,''::text as phone,''::text as email,false as manual,false as captured,false as fully_paid,false as advanced_cod
 from behavioral_events,bounds where created_at>=ending-interval '30 days' and created_at<ending
 union all select 'consent',session_id,created_at,coalesce(data->>'eventType',''),path,user_agent,ip_address,data->>'country',data->>'source',data,'','',false,false,false,false
 from consent_events,bounds where created_at>=ending-interval '30 days' and created_at<ending
 union all select 'cart',session_id,created_at,event_type,path,user_agent,ip_address,country,null,payload,'','',false,false,false,false
 from cart_events,bounds where created_at>=ending-interval '30 days' and created_at<ending
 union all select 'draft',session_id,created_at,'checkout_start',path,user_agent,ip_address,country,acquisition_source,'{}'::jsonb,phone,email,false,false,false,false
 from checkout_drafts,bounds where created_at>=ending-interval '30 days' and created_at<ending
 union all select 'order',session_id,created_at,status,path,user_agent,ip_address,country,acquisition_source,'{}'::jsonb,phone,email,
 coalesce(checkout_channel,'') like 'manual%' or coalesce(acquisition_source,'')='admin',
 coalesce(captured_payment_amount,0)>0 and payment_captured_at<ending and status !~* 'refund|disput|cancel',
 coalesce(captured_payment_amount,0)>=grand_total and payment_captured_at<ending and grand_total>0 and status !~* 'refund|disput|cancel',
 coalesce(captured_payment_amount,0)>0 and payment_captured_at<ending and coalesce(payment_method,'') ilike '%cash on delivery%' and status !~* 'refund|disput|cancel'
 from orders,bounds where created_at>=ending-interval '30 days' and created_at<ending
), flags as materialized(select session_id,
 bool_or(lower(coalesce(email,'')) in(select jsonb_array_elements_text(${tx.json(config.emails)}::jsonb))
 or case when length(regexp_replace(coalesce(phone,''),'[^0-9]','','g'))=10 then '91'||regexp_replace(phone,'[^0-9]','','g') else regexp_replace(coalesce(phone,''),'[^0-9]','','g') end in(select jsonb_array_elements_text(${tx.json(config.phones)}::jsonb))
 or session_id in(select jsonb_array_elements_text(${tx.json(config.sessionIds)}::jsonb))
 or ip_address in(select jsonb_array_elements_text(${tx.json(config.ips)}::jsonb))
 or exists(select 1 from jsonb_array_elements_text(${tx.json(config.ua)}::jsonb) as p(value) where p.value<>'' and position(p.value in lower(coalesce(user_agent,'')))>0)
 or manual or coalesce(source,'')='admin' or coalesce(path,'')~* '(^|https?://[^/]+)/admin(/|[?]|$)') as internal,
 bool_or(coalesce(path,'')~* '^https?://(localhost|127[.]0[.]0[.]1|0[.]0[.]0[.]0|[^/]*[.]workers[.]dev|[^/]*[.]vercel[.]app)([:/]|$)'
 or session_id~* '^(test|verify|fixture|e2e|integration|smoke)([-_:]|$)'
 ) as testing,
 bool_or(coalesce(user_agent,'')~* 'bot|crawler|spider|slurp|lightpanda|curl|wget|python-requests|go-http-client|node-fetch|axios|postman|zgrab|sqlmap|nikto|nmap|playwright|puppeteer|lighthouse|headless') as automation,
 bool_or(coalesce(path,'')~* '/[.](env|git)([/?.]|$)|/wp-(admin|login)|/xmlrpc[.]php') as probes,
 bool_or(coalesce(user_agent,'')~* 'mozilla/|chrome/|safari/|firefox/|edg/') as browserlike
 from raw group by 1), classified as materialized(select *,case when internal then 'identified_internal' when testing then 'identified_testing' when automation or probes then 'automation_or_probe' when browserlike then 'browser_like_unverified' else 'unclassified' end as traffic_class from flags),
 hostflags as materialized(select session_id,bool_or(coalesce(path,'')~* '^https?://(www[.])?humefragrance[.]com([:/]|$)') as com,bool_or(coalesce(path,'')~* '^https?://(www[.])?humefragrance[.]in([:/]|$)') as india from raw group by 1),
 attribution as materialized(select session_id,
 (array_agg(nullif(country,'') order by created_at) filter(where country is not null and country<>''))[1] as country,
 (array_agg(nullif(source,'') order by case when kind in('draft','order') then 0 else 1 end,created_at) filter(where source is not null and source<>''))[1] as source
 from raw group by 1), windows as(select x.days,ending-days*interval '1 day' as starting,ending from bounds cross join(values(30),(7),(1))x(days)),
 sessions as materialized(select w.days,r.session_id,c.traffic_class,coalesce(a.country,'Unknown') as country,coalesce(a.source,'Unknown') as source,
 min(r.created_at) filter(where kind='behavior' and event_type='page_view') as any_view,
 min(r.created_at) filter(where kind='behavior' and event_type='page_view' and coalesce(path,'')~* '(^|https?://[^/]+)/product/[^/?]+') as product_view,
 min(r.created_at) filter(where kind='cart' and event_type='add_to_cart') as cart_add,
 min(r.created_at) filter(where kind='draft' or kind='behavior' and coalesce(path,'')~* '(^|https?://[^/]+)/checkout([/?]|$)') as checkout_start,
 min(r.created_at) filter(where kind='order' and captured and not manual) as captured_purchase,
 bool_or(kind='order' and fully_paid and not manual) as fully_paid,
 bool_or(kind='order' and advanced_cod and not manual) as advanced_cod,
 count(*) filter(where kind='behavior' and event_type='page_view')::int as pageviews,
 count(*) filter(where kind='cart' and event_type='add_to_cart')::int as cart_add_events,
 count(*) filter(where kind='draft')::int as draft_rows,
 count(*) filter(where kind='order')::int as order_rows
 from raw r join classified c using(session_id) join attribution a using(session_id) join hostflags h using(session_id) cross join windows w where r.created_at>=w.starting and r.created_at<w.ending and h.com and not h.india
 group by w.days,r.session_id,c.traffic_class,a.country,a.source)
`;
 const classes=await tx`${base} select days,traffic_class,count(*)::int as browser_ids,count(*) filter(where any_view is not null)::int as viewing_browser_ids,sum(pageviews)::int as pageviews,count(*) filter(where product_view is not null)::int as product_view_ids,count(*) filter(where cart_add is not null)::int as cart_add_ids,count(*) filter(where checkout_start is not null)::int as checkout_ids,count(*) filter(where captured_purchase is not null)::int as captured_purchase_ids,count(*) filter(where fully_paid)::int as fully_paid_ids,count(*) filter(where advanced_cod)::int as advanced_cod_ids,sum(cart_add_events)::int as cart_add_events,sum(draft_rows)::int as draft_rows,sum(order_rows)::int as order_rows from sessions group by 1,2 order by 1 desc,2`;
 fs.writeFileSync(path.join(__dirname,'classes-aggregates.json'),JSON.stringify(classes,null,2));
 console.log('Classification query complete.');
 const ordered=[];
 const country=await tx`${base} select days,country,count(*) filter(where any_view is not null)::int as view_ids,count(*) filter(where product_view is not null)::int as product_view_ids,count(*) filter(where cart_add is not null)::int as cart_add_ids,count(*) filter(where checkout_start is not null)::int as checkout_ids,count(*) filter(where captured_purchase is not null)::int as captured_purchase_ids,count(*) filter(where fully_paid)::int as fully_paid_ids,count(*) filter(where advanced_cod)::int as advanced_cod_ids from sessions where traffic_class='browser_like_unverified' group by 1,2 order by 1 desc,3 desc limit 45`;
 const source=await tx`${base} select days,case when source in('Google','Direct','Instagram','Facebook','ChatGPT','Perplexity','Claude','Gemini','Bing','YouTube','X','Unknown') then source else 'Other' end as source,count(*) filter(where any_view is not null)::int as view_ids,count(*) filter(where product_view is not null)::int as product_view_ids,count(*) filter(where cart_add is not null)::int as cart_add_ids,count(*) filter(where checkout_start is not null)::int as checkout_ids,count(*) filter(where captured_purchase is not null)::int as captured_purchase_ids,count(*) filter(where fully_paid)::int as fully_paid_ids,count(*) filter(where advanced_cod)::int as advanced_cod_ids from sessions where traffic_class='browser_like_unverified' group by 1,2 order by 1 desc,3 desc`;
 const botFamilies=await tx`${base} select case when user_agent ilike '%lightpanda%' then 'Lightpanda' when user_agent ilike '%headless%' then 'Headless' when user_agent ilike '%bot%' then 'Bot-labeled' when user_agent~* 'crawler|spider|slurp' then 'Crawler-labeled' when user_agent~* 'curl|wget|python-requests|go-http-client|node-fetch|axios|postman|zgrab|sqlmap|nikto|nmap' then 'CLI-or-automation-client' else 'Other' end as family,count(*)::int as events,count(distinct session_id)::int as browser_ids from raw where kind='behavior' and event_type='page_view' group by 1 order by 2 desc`;
 const pageHost=await tx`${base} select case when path~* '^https?://(www[.])?humefragrance[.]com([:/]|$)' then 'production_com' when path~* '^https?://(www[.])?humefragrance[.]in([:/]|$)' then 'production_in' when path~* '^https?://(localhost|127[.]0[.]0[.]1)' then 'local' when path~* '^https?://' then 'other_host' else 'relative_or_missing' end as host_group,count(*)::int as pageviews,count(distinct session_id)::int as browser_ids from raw where kind='behavior' and event_type='page_view' group by 1 order by 2 desc`;
 const payments=await tx`${base} select w.days,coalesce(c.traffic_class,'unclassified') as traffic_class,
 case when coalesce(o.path,'')~* '^https?://(www[.])?humefragrance[.]com([:/]|$)' then 'com_explicit' when coalesce(o.path,'')~* '^https?://(www[.])?humefragrance[.]in([:/]|$)' then 'in_explicit' when h.com and not h.india then 'com_exact_session' when h.india and not h.com then 'in_exact_session' else 'unknown_or_mixed' end as domain,
 count(*) filter(where o.payment_captured_at>=w.starting and o.payment_captured_at<w.ending and o.captured_payment_amount>0)::int as capture_events,
 count(*) filter(where o.payment_captured_at>=w.starting and o.payment_captured_at<w.ending and o.captured_payment_amount>=o.grand_total and o.grand_total>0)::int as fully_captured_events,
 count(*) filter(where o.payment_captured_at>=w.starting and o.payment_captured_at<w.ending and o.captured_payment_amount>0 and o.payment_method ilike '%cash on delivery%')::int as cod_advance_events,
 count(*) filter(where o.external_payment_receipt is not null and (o.external_payment_receipt->>'recordedAt')::timestamp>=w.starting and (o.external_payment_receipt->>'recordedAt')::timestamp<w.ending)::int as external_receipt_events,
 count(*) filter(where o.created_at>=w.starting and o.created_at<w.ending and o.captured_payment_amount>0 and o.payment_captured_at is null)::int as created_capture_time_unknown,
 count(*) filter(where o.created_at>=w.starting and o.created_at<w.ending)::int as created_orders
 from orders o cross join windows w left join classified c on c.session_id=o.session_id left join hostflags h on h.session_id=o.session_id
 where o.status !~* 'refund|disput|cancel' and (o.created_at>=w.starting and o.created_at<w.ending or o.payment_captured_at>=w.starting and o.payment_captured_at<w.ending or (o.external_payment_receipt->>'recordedAt')::timestamp>=w.starting and (o.external_payment_receipt->>'recordedAt')::timestamp<w.ending)
 group by 1,2,3 order by 1 desc,2,3`;
 const paymentSources=await tx`${base} select w.days,coalesce(c.traffic_class,'unclassified') as traffic_class,case when o.acquisition_source in('Google','Direct','Instagram','Facebook','ChatGPT','Perplexity','Claude','Gemini','Bing','YouTube','X') then o.acquisition_source when o.acquisition_source is null then 'Unknown' else 'Other' end as source,count(*)::int as capture_events,count(*) filter(where o.captured_payment_amount>=o.grand_total and o.grand_total>0)::int as fully_captured_events,count(*) filter(where o.payment_method ilike '%cash on delivery%')::int as cod_advance_events from orders o cross join windows w left join classified c on c.session_id=o.session_id where o.status !~* 'refund|disput|cancel' and o.captured_payment_amount>0 and o.payment_captured_at>=w.starting and o.payment_captured_at<w.ending group by 1,2,3 order by 1 desc,4 desc`;
 return {end,definitions:{scope:'Only stored session IDs with an explicit .com path and no .in path in30d. Relative paths linked by exact same ID included. Other/unknown domains excluded; standalone order counts separate.',classification:'Whole stored browser/session ID classified from any matching signal in30d. Browser-like does not prove human. Internal > local/preview/explicit test markers > automation/probe > browser-like > unclassified.',productView:'behavior page_view URL path /product/<slug>',checkout:'checkout pageview OR newly-created checkout draft',purchase:'Created-order cohort: positive captured_payment_amount and payment_captured_at before report end; no refund/dispute/cancel status, excluding manual orders; may be partial COD advance. Not payment-event time cohort.',fullyPaid:'stored captured amount meets grand total, payment_captured_at before report end',ordered:'Not calculated because session ID changes prevent a valid joined funnel.',country:'First stored country across event/cart/checkout/order; includes market/destination values not geolocation. Unknown stays unknown. Backfill across30d can cross windows.',source:'Earliest checkout/order acquisition_source, otherwise first consent source. Missing stays Unknown. Backfill across30d can cross windows.',payments:'Payment event windows use actual payment_captured_at; totals separate domains and internal/test classes; external admin receipts separate. Status is present-day stored status.'},classes,ordered,country,source,botFamilies,pageHost,payments,paymentSources};
 });
 fs.writeFileSync(path.join(__dirname,'funnel-aggregates.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}
main().catch(e=>{console.error(JSON.stringify({error:e.code||e.name,message:String(e.message).replace(/postgres(?:ql)?:\/\/[^\s]+/g,'[REDACTED]')}));process.exitCode=1;}).finally(()=>sql.end({timeout:2}));
