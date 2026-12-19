const fs=require('fs'),path=require('path');
const check=JSON.parse(fs.readFileSync('output/magic-test-host-check.json'));
const account='45c2b5bc1711cd1778bb746701c8e6b2',hostname='magic-test.humefragrance.com',service='hume-fragrance-magic-test';
if(check.account!==account||check.hostname!==hostname||check.zone!=='humefragrance.com'||check.dnsStatus!==3||check.existingDomains.length||check.matchingRoutes.length)throw Error('Expected unused isolated test hostname was not verified');
const token=fs.readFileSync(path.join(process.env.APPDATA,'xdg.config/.wrangler/config/default.toml'),'utf8').match(/oauth_token\s*=\s*"([^"]+)"/)?.[1];
if(!token)throw Error('Existing Wrangler login unavailable');
(async()=>{
 const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/workers/domains',{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({hostname,service,zone_id:check.zoneId,enabled:true,previews_enabled:false}),signal:AbortSignal.timeout(30000)});
 const data=await response.json();if(!response.ok||!data.success)throw Error('Test hostname attachment failed: '+response.status+' '+JSON.stringify(data.errors));
 if(data.result.hostname!==hostname||data.result.service!==service)throw Error('Unexpected attached target');
 const file='output/magic-test-workspace/wrangler.jsonc';const config=JSON.parse(fs.readFileSync(file));if(config.name!==service||config.account_id!==account||config.routes.length)throw Error('Unexpected test deployment configuration');
 config.routes=[{pattern:hostname,custom_domain:true}];fs.writeFileSync(file,JSON.stringify(config,null,2)+'\n');
 const result={hostname,worker:service,zone:check.zone,domainId:data.result.id,certificateId:data.result.cert_id};fs.writeFileSync('output/magic-test-callback-host.json',JSON.stringify(result,null,2));console.log(JSON.stringify({hostname,worker:service,attached:true}));
})();
