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
 const growth=await tx`${base}, ua_attribution as materialized(select session_id,(array_agg(nullif(user_agent,'') order by created_at) filter(where coalesce(user_agent,'')<>''))[1] as reporting_user_agent from raw group by 1), eligible_orders as materialized(
 select o.*,coalesce(c.traffic_class,'unclassified') as traffic_class,
 case when coalesce(o.checkout_channel,'') like 'manual%' or coalesce(o.acquisition_source,'')='admin' then 'manual' else 'website' end as order_origin,
 case when coalesce(o.path,'')~* '^https?://(www[.])?humefragrance[.]com([:/]|$)' then 'com' when coalesce(o.path,'')~* '^https?://(www[.])?humefragrance[.]in([:/]|$)' then 'in' when h.com and not h.india then 'com' when h.india and not h.com then 'in' else 'unknown_or_mixed' end as domain,
 case when regexp_replace(coalesce(o.phone,''),'[^0-9]','','g')<>'' then 'phone:'||case when length(regexp_replace(o.phone,'[^0-9]','','g'))=10 then '91'||regexp_replace(o.phone,'[^0-9]','','g') else regexp_replace(o.phone,'[^0-9]','','g') end when coalesce(o.email,'')<>'' then 'email:'||lower(trim(o.email)) else null end as customer_key,
 coalesce(a.source,'Unknown') as joined_source,coalesce(nullif(o.user_agent,''),ua.reporting_user_agent) as reporting_user_agent,
 case when o.captured_payment_amount>=o.grand_total and o.grand_total>0 then 'fully_captured' when o.captured_payment_amount>0 and o.payment_method ilike '%cash on delivery%' then 'partial_cod' when o.captured_payment_amount>0 then 'other_partial' else 'not_captured' end as payment_bucket
 from orders o left join classified c on c.session_id=o.session_id left join hostflags h on h.session_id=o.session_id left join attribution a on a.session_id=o.session_id left join ua_attribution ua on ua.session_id=o.session_id cross join bounds b
 where (o.created_at>=b.ending-interval '30 days' and o.created_at<b.ending or o.payment_captured_at>=b.ending-interval '30 days' and o.payment_captured_at<b.ending)
), website_orders as materialized(select * from eligible_orders where order_origin='website' and traffic_class='browser_like_unverified' and status !~* 'refund|disput|cancel'), paid as materialized(
 select w.days,o.* from website_orders o cross join windows w where w.days in(30,7) and o.payment_captured_at>=w.starting and o.payment_captured_at<w.ending and o.captured_payment_amount>0
), paid_items as materialized(
 select p.days,p.domain,p.payment_bucket,p.id as order_id,case when coalesce(item->>'id','') like 'discovery-set-%' or coalesce(item->>'id','')='hume-discovery-set' then 'hume-discovery-set' else coalesce(item->>'id','Unknown') end as product_id,case when coalesce(item->>'id','') like 'discovery-set-%' or coalesce(item->>'id','')='hume-discovery-set' then 'HUME Discovery Set' else coalesce(item->>'name','Unknown') end as product_name,
 case when item->>'quantity'~'^[0-9]+$' then least((item->>'quantity')::int,1000) else 1 end as units,
 coalesce(item->>'isGift','false')='true' as gift,
 case when item->>'price'~'^[0-9]+([.][0-9]+)?$' then (item->>'price')::numeric else null end as unit_list_price
 from paid p cross join lateral jsonb_array_elements(p.cart_snapshot) item
), cart_demand as materialized(
 select w.days,case when coalesce(e.path,'')~* '^https?://(www[.])?humefragrance[.]com([:/]|$)' then 'com' when coalesce(e.path,'')~* '^https?://(www[.])?humefragrance[.]in([:/]|$)' then 'in' else 'other' end as domain,e.product_id,coalesce(e.product_name,'Unknown') as product_name,count(*)::int as add_events,count(distinct e.session_id)::int as add_browser_ids,sum(coalesce(e.quantity,1))::int as event_quantities
 from cart_events e join classified c on c.session_id=e.session_id cross join windows w where w.days in(30,7) and e.event_type='add_to_cart' and c.traffic_class='browser_like_unverified' and not coalesce(e.is_gift,false) and e.created_at>=w.starting and e.created_at<w.ending group by 1,2,3,4
), pending as materialized(select w.days,o.* from website_orders o cross join windows w where w.days in(30,7) and o.status='payment_pending' and o.created_at>=w.starting and o.created_at<w.ending),
 historical_paid as materialized(select case when regexp_replace(coalesce(o.phone,''),'[^0-9]','','g')<>'' then 'phone:'||case when length(regexp_replace(o.phone,'[^0-9]','','g'))=10 then '91'||regexp_replace(o.phone,'[^0-9]','','g') else regexp_replace(o.phone,'[^0-9]','','g') end when coalesce(o.email,'')<>'' then 'email:'||lower(trim(o.email)) else null end as customer_key,o.payment_captured_at
 from orders o cross join bounds b where o.captured_payment_amount>0 and o.payment_captured_at<b.ending and o.status !~* 'refund|disput|cancel' and coalesce(o.checkout_channel,'') not like 'manual%' and coalesce(o.acquisition_source,'')<>'admin'),
 repeat_data as materialized(select p.days,p.domain,p.customer_key,count(*)::int as paid_orders,bool_or(exists(select 1 from historical_paid h where h.customer_key=p.customer_key and h.payment_captured_at<p.payment_captured_at)) as has_prior_capture from paid p where p.customer_key is not null group by 1,2,3),
 finance as(select days,domain,payment_bucket,count(*)::int as orders,round(sum(grand_total),2) as order_value,round(avg(grand_total),2) as average_order_value,round(sum(captured_payment_amount),2) as captured_cash from paid group by 1,2,3),
 products_ranked as(select days,domain,product_id,product_name,count(distinct order_id)::int as captured_orders,sum(units)::int as units,count(distinct order_id) filter(where payment_bucket='fully_captured')::int as fully_paid_orders,sum(units) filter(where payment_bucket='fully_captured')::int as fully_paid_units,row_number() over(partition by days,domain order by sum(units) desc,count(distinct order_id) desc) as position from paid_items where not gift and coalesce(unit_list_price,1)>0 group by 1,2,3,4),
 carts_ranked as(select *,row_number() over(partition by days,domain order by add_browser_ids desc,add_events desc) as position from cart_demand),
 pending_metrics as(select p.days,p.domain,count(*)::int as pending_orders,count(distinct customer_key)::int as identifiable_customers,count(distinct customer_key) filter(where not exists(select 1 from historical_paid h where h.customer_key=p.customer_key))::int as identities_without_any_stored_capture,count(*) filter(where coalesce(phone,'')<>'' or coalesce(email,'')<>'')::int as with_contact,count(*) filter(where created_at<b.ending-interval '1 day')::int as older_than_24h,count(*) filter(where coalesce(payment_attempt_count,0)>0)::int as with_stored_payment_attempt,count(*) filter(where razorpay_order_id is not null)::int as with_razorpay_order from pending p cross join bounds b group by 1,2),
 source_metrics as(select days,domain,case when joined_source in('Google','Direct','Instagram','Facebook','ChatGPT','Perplexity','Claude','Gemini','Bing','YouTube','X','Unknown') then joined_source else 'Other' end as stored_source,count(*)::int as capture_orders,count(*) filter(where payment_bucket='fully_captured')::int as fully_paid_orders from paid group by 1,2,3),
 device_metrics as(select days,domain,case when coalesce(reporting_user_agent,'')~* 'mobile|android|iphone|ipad' then 'mobile_or_tablet' when coalesce(reporting_user_agent,'')~* 'mozilla/|chrome/|safari/|firefox/|edg/' then 'desktop_browser' else 'unknown' end as device,count(*)::int as capture_orders from paid group by 1,2,3),
 repeat_metrics as(select days,domain,count(*)::int as identified_paying_customers,count(*) filter(where paid_orders>1)::int as customers_multiple_orders_in_window,count(*) filter(where has_prior_capture)::int as customers_with_any_prior_capture,sum(paid_orders)::int as paid_orders from repeat_data group by 1,2),
 manual_metrics as(select order_origin,traffic_class,count(*)::int as created_orders,count(*) filter(where captured_payment_amount>0 and payment_captured_at<b.ending)::int as captured,count(*) filter(where external_payment_receipt is not null and (external_payment_receipt->>'recordedAt')::timestamp<b.ending)::int as external_receipts from eligible_orders cross join bounds b where created_at>=b.ending-interval '30 days' and created_at<b.ending and (order_origin='manual' or traffic_class in('identified_internal','identified_testing')) group by 1,2)
 select jsonb_build_object('finance',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from finance x),
 'paid_products',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from products_ranked x where position<=12),
 'cart_demand',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from carts_ranked x where position<=12),
 'pending_orders',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from pending_metrics x),
 'repeat_customers',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from repeat_metrics x),
 'payment_sources',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from source_metrics x),
 'paid_device_mix',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from device_metrics x),
 'manual_internal_testing',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from manual_metrics x)) as growth`;
 return {end,scope:'Read-only aggregates, captured-payment event windows; excludes identified internal/testing and manual orders from website data. Current stored statuses; browser-like does not prove human. Domains from explicit order URL or exact session-linked URL.',definitions:{revenue:'Full captured order grand_total including shipping/fees; no margin or accounting-revenue claim. PartialCOD order_value is committed basket value, captured_cash is advance only.',products:'Snapshot items from captured orders; gifts and zero-price items excluded; no per-product realized revenue allocated across discounts. Grouped by snapshot name/id; aliases can split.',cartDemand:'Unique stored IDs and event counts, not unique people; event quantity totals may reflect repeated clicks and should not be called units sold.',repeat:'Normalized phone, otherwise email; only aggregate counts returned. Prior capture includes any older qualifying website captured payment before current event, possibly within same reporting window.',pending:'Current payment_pending records created in window; retries can create multiple records. Not a definitive customer abandonment rate.',source:'Stored checkout-session enrichment, not validated causal attribution.'},...growth[0].growth};
 });
 fs.writeFileSync(path.join(__dirname,'growth-aggregates.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}
main().catch(e=>{console.error(JSON.stringify({error:e.code||e.name,message:String(e.message).replace(/postgres(?:ql)?:\/\/[^\s]+/g,'[REDACTED]')}));process.exitCode=1;}).finally(()=>sql.end({timeout:2}));
