const {execFileSync}=require('node:child_process');
const fs=require('node:fs');const path=require('node:path');
const zone='7d8b34f9619b2e0ff963a0e65f955709';
const since='2026-10-30T23:15:00Z',until='2026-11-06T23:15:00Z';
const explicit=/(bot|crawler|spider|slurp|facebookexternalhit|headless|selenium|playwright|puppeteer|lightpanda|curl|wget|python|go-http-client|aiohttp|axios|node-fetch|undici|postman|httpclient|web-probe|domain-list-check|\bbun\/)/i;
function traffic(d){return d.verifiedBotCategory?'verifiedBots':explicit.test(d.userAgent||'')?'declaredAutomation':'unidentified';}
function cleanRoute(p){
 return String(p||'').split('?')[0].replace(/\/(checkout|order|track-order|customer-access|customer-link)\/[^/]+/gi,'/$1/[private]').replace(/\/(?:[0-9a-f]{24,}|[A-Za-z0-9_]{45,})(?=\/|$)/g,'/[private]');
}
function businessRoute(p){
 if(/^\/api\/(checkout|secure-checkout|razorpay|orders?|products|cart|coupons|payments?)/.test(p))return true;
 return /^\/(shop|product(?:s)?\/|cart(?:\/|$)|checkout(?:\/|$)|order(?:\/|$)|discovery-set)/.test(p);
}
function rollup(rows,kind){
 const totals={verifiedBots:0,declaredAutomation:0,unidentified:0}; const paths={};const devices={};const errors={};const errorsByHour={};const residualBrowsing={total:0,mobile:0,desktop:0,tablet:0};
 for(const r of rows){const d=r.dimensions,t=traffic(d),p=cleanRoute(d.clientRequestPath),n=r.count;
  totals[t]+=n;
  if(t==='unidentified'&&!/^\/(admin|track-order|order)(?:\/|$)/.test(p)){residualBrowsing.total+=n;if(d.clientDeviceType in residualBrowsing)residualBrowsing[d.clientDeviceType]+=n;}
  if(p){paths[p]||={total:0,verifiedBots:0,declaredAutomation:0,unidentified:0};paths[p].total+=n;paths[p][t]+=n;}
  if(d.clientDeviceType){const device=d.clientDeviceType;devices[device]||={total:0,verifiedBots:0,declaredAutomation:0,unidentified:0};devices[device].total+=n;devices[device][t]+=n;}
  if(d.edgeResponseStatus!==undefined){const s=String(d.edgeResponseStatus);errors[s]||={total:0,verifiedBots:0,declaredAutomation:0,unidentified:0};errors[s].total+=n;errors[s][t]+=n;}
  if(d.datetimeHour){errorsByHour[d.datetimeHour]||={total:0,verifiedBots:0,declaredAutomation:0,unidentified:0};errorsByHour[d.datetimeHour].total+=n;errorsByHour[d.datetimeHour][t]+=n;}
 }
 const aftersalesAndAdmin={admin:0,orderTracking:0,ownedOrders:0};
 for(const [p,n] of Object.entries(paths)){if(/^\/admin(?:\/|$)/.test(p))aftersalesAndAdmin.admin+=n.unidentified;if(/^\/track-order(?:\/|$)/.test(p))aftersalesAndAdmin.orderTracking+=n.unidentified;if(/^\/order(?:\/|$)/.test(p))aftersalesAndAdmin.ownedOrders+=n.unidentified;}
 return {groups:rows.length,truncated:rows.length>=10000,totals,residualBrowsing,topResidualPaths:Object.entries(paths).sort((a,b)=>b[1].unidentified-a[1].unidentified).slice(0,35),topBotPaths:Object.entries(paths).filter(([,v])=>v.verifiedBots+v.declaredAutomation>0).sort((a,b)=>(b[1].verifiedBots+b[1].declaredAutomation)-(a[1].verifiedBots+a[1].declaredAutomation)).slice(0,20),businessCriticalPaths:Object.entries(paths).filter(([p])=>businessRoute(p)).sort((a,b)=>b[1].total-a[1].total).slice(0,60),aftersalesAndAdmin,devices,statuses:errors,errorsByHour:Object.fromEntries(Object.entries(errorsByHour).sort((a,b)=>a[0].localeCompare(b[0])))};
}
async function main(){
 const raw=execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','auth','token','--json'],{cwd:path.resolve(__dirname,'../..'),encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000});
 const auth=JSON.parse(raw.slice(raw.indexOf('{'))); const headers=auth.token?{Authorization:`Bearer ${auth.token}`}:{'X-Auth-Key':auth.key,'X-Auth-Email':auth.email};
 async function gql(query){const r=await fetch('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({query}),signal:AbortSignal.timeout(45000)});return {httpStatus:r.status,...await r.json()};}
 const base=`datetime_geq:"${since}",datetime_lt:"${until}",requestSource:"eyeball"`;
 const html=`${base},edgeResponseContentTypeName:"html",edgeResponseStatus_geq:200,edgeResponseStatus_lt:300`;
 const q=(filter,dims,lim=10000)=>`{viewer{zones(filter:{zoneTag:"${zone}"}){rows:httpRequestsAdaptiveGroups(limit:${lim},filter:{${filter}},orderBy:[count_DESC]){count dimensions{${dims}}}}}}`;
 const result={since,until,timeZone:'UTC',notes:'All observations are sampled Cloudflare eyeball traffic. Successful HTML200-299 counts are pageviews, not users. Unidentified residual is not proven human. Routes redacted before persistence.'};
 if(process.argv[2]==='india-extra'){
  const r=await gql(q(html+',clientCountryName:"IN"','clientRequestPath userAgent verifiedBotCategory clientDeviceType'));
  if(r.errors)throw new Error('India query failed');
  const prior=JSON.parse(fs.readFileSync(path.join(__dirname,'business-growth-cloudflare.json'),'utf8'));
  prior.indiaPaths=rollup(r.data.viewer.zones[0].rows,'indiaPaths');
  fs.writeFileSync(path.join(__dirname,'business-growth-cloudflare.json'),JSON.stringify(prior,null,2));
  console.log(JSON.stringify(prior.indiaPaths));return;
 }
 const jobs=[['indiaPaths',q(html+',clientCountryName:"IN"','clientRequestPath userAgent verifiedBotCategory clientDeviceType')],['allVerifiedPaths',q(html+',verifiedBotCategory_neq:""','clientRequestPath userAgent verifiedBotCategory clientDeviceType')],['allUnverifiedPaths',q(html+',verifiedBotCategory:""','clientRequestPath userAgent verifiedBotCategory clientDeviceType')],['failures',q(base+',edgeResponseStatus_geq:500,edgeResponseStatus_lt:600','clientRequestPath userAgent verifiedBotCategory edgeResponseStatus datetimeHour')],['indiaFailures',q(base+',clientCountryName:"IN",edgeResponseStatus_geq:500,edgeResponseStatus_lt:600','clientRequestPath userAgent verifiedBotCategory edgeResponseStatus datetimeHour')],['criticalStatus',q(base+',OR:[{clientRequestPath:"/"},{clientRequestPath:"/shop"},{clientRequestPath:"/checkout"},{clientRequestPath:"/api/checkout-session"},{clientRequestPath:"/api/products"},{clientRequestPath:"/api/coupons"}]','clientRequestPath edgeResponseStatus')],['allStatus',q(base,'edgeResponseStatus',100)],['referrers',q(html+',clientCountryName:"IN"','clientRefererHost',1000)]];
 const allPaths=[];
 for(const [name,query] of jobs){const r=await gql(query); if(r.errors){result[name]={errors:r.errors.map(e=>({message:e.message,code:e.extensions?.code}))};}else{const rows=r.data.viewer.zones[0].rows;if(name==='allVerifiedPaths'||name==='allUnverifiedPaths')allPaths.push(...rows);result[name]=name==='referrers'?rows:rollup(rows,name);} console.log(JSON.stringify({dataset:name,groups:result[name].groups,errors:result[name].errors,totals:result[name].totals}));}
 result.allPaths=rollup(allPaths,'allPaths');
 result.allPaths.truncated=Boolean(result.allVerifiedPaths?.truncated||result.allUnverifiedPaths?.truncated);
 fs.writeFileSync(path.join(__dirname,'business-growth-cloudflare.json'),JSON.stringify(result,null,2));
}
main().catch(e=>{console.error(JSON.stringify({error:e.name,message:'Business traffic read failed; no credentials printed'}));process.exitCode=1;});
