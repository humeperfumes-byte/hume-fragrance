const fs=require('fs'),path=require('path');
const token=fs.readFileSync(path.join(process.env.APPDATA,'xdg.config/.wrangler/config/default.toml'),'utf8').match(/oauth_token\s*=\s*"([^"]+)"/)?.[1];
if(!token)throw Error('Existing Wrangler login unavailable');
const account='45c2b5bc1711cd1778bb746701c8e6b2',hostname='magic-test.humefragrance.com';
async function api(endpoint){const r=await fetch('https://api.cloudflare.com/client/v4'+endpoint,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)});const d=await r.json();if(!r.ok||!d.success)throw Error('Cloudflare read failed: '+r.status+' '+endpoint);return d.result;}
(async()=>{
 const zones=await api('/zones?name=humefragrance.com&account.id='+account);
 const zone=zones.find(z=>z.name==='humefragrance.com'&&z.account.id===account);
 if(!zone||zone.status!=='active')throw Error('Expected active HUME zone not found');
 const [routes,domains,dnsResponse]=await Promise.all([api('/zones/'+zone.id+'/workers/routes'),api('/accounts/'+account+'/workers/domains?hostname='+hostname),fetch('https://cloudflare-dns.com/dns-query?name='+hostname+'&type=CNAME',{headers:{accept:'application/dns-json'},signal:AbortSignal.timeout(15000)})]);
 const dns=await dnsResponse.json();
 const matches=pattern=>{const re='^'+pattern.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*')+'$';return new RegExp(re).test((pattern.includes('://')?'https://':'')+hostname+'/api/magic-checkout/shipping');};
 const result={account,zoneId:zone.id,zone:zone.name,hostname,dnsStatus:dns.Status,answers:dns.Answer||[],existingDomains:domains.map(d=>({hostname:d.hostname,service:d.service})),matchingRoutes:routes.filter(r=>matches(r.pattern)).map(r=>({pattern:r.pattern,script:r.script}))};
 fs.writeFileSync('output/magic-test-host-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
})();
