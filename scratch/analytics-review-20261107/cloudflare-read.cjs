const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const out=__dirname;

async function main(){
  const raw=execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','auth','token','--json'],{cwd:path.resolve(__dirname,'../..'),encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000});
  const start=raw.indexOf('{');
  const auth=JSON.parse(raw.slice(start));
  const headers=auth.token?{Authorization:`Bearer ${auth.token}`}:{'X-Auth-Key':auth.key,'X-Auth-Email':auth.email};
  const call=async(p,body)=>{
    const r=await fetch(`https://api.cloudflare.com/client/v4${p}`,{method:body?'POST':'GET',headers:{...headers,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});
    const j=await r.json();return {status:r.status,...j};
  };
  const zs=await call('/zones?name=humefragrance.com');
  if(!zs.success){ console.log(JSON.stringify({stage:'zones',status:zs.status,errors:zs.errors}));return; }
  const z=zs.result.find(z=>z.name==='humefragrance.com');
  if(!z) throw new Error('Requested domain not available to current identity');
  const result={zone:{id:z.id,name:z.name,account:z.account.name,plan:z.plan.name,activatedOn:z.activated_on}};
  result.analytics=await call('/graphql',{query:`{ viewer { zones(filter: {zoneTag: "${z.id}"}) { httpRequestsAdaptiveGroups(limit: 10, filter: {datetime_geq: "2026-11-05T22:48:00Z", datetime_lt: "2026-11-06T22:48:00Z"}, orderBy: [count_DESC]) { count dimensions { clientRequestHTTPHost } } } } }`});
  // Logpull discovery only: do not persist raw request records or identities.
  result.logAvailability=await call(`/zones/${z.id}/logs/received/fields`);
  if(result.logAvailability.success) result.logAvailability={status:result.logAvailability.status,availableFields:Object.keys(result.logAvailability.result||result.logAvailability)};
  fs.writeFileSync(path.join(out,'cloudflare-access.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
}
main().catch(e=>{console.error(JSON.stringify({error:e.name,message:e.message?.includes('timed out')?'Cloudflare read timed out':'Cloudflare read failed; no credentials printed'}));process.exitCode=1;});
