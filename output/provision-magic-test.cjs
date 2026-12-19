const fs=require('node:fs');
const path=require('node:path');
const dotenv=require('dotenv');
const account='45c2b5bc1711cd1778bb746701c8e6b2';
const authPath=path.join(process.env.APPDATA,'xdg.config','.wrangler','config','default.toml');
const auth=fs.readFileSync(authPath,'utf8').match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1];
if(!auth)throw Error('Existing Wrangler sign-in unavailable');
async function api(endpoint,body){
 const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+endpoint,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(45000)});
 const data=await r.json();if(!r.ok||!data.success)throw Error('Cloudflare '+endpoint+' failed, status '+r.status+', codes '+data.errors?.map(e=>e.code).join(','));return data.result;
}
(async()=>{
 const env=dotenv.parse(fs.readFileSync('.env.magic-test.local'));
 const db=new URL(env.DATABASE_URL);
 if(decodeURIComponent(db.username)!=='postgres.yeiypktnvevkbwjocigo'||!env.RAZORPAY_KEY_ID.startsWith('rzp_test_'))throw Error('Unexpected test resources');
 const [domain,configs]=await Promise.all([api('/workers/subdomain'),api('/hyperdrive/configs')]);
 let hd=configs.find(c=>c.name==='hume-magic-test');
 if(hd&&hd.origin.user!==decodeURIComponent(db.username))throw Error('Existing test Hyperdrive target differs');
 if(!hd)hd=await api('/hyperdrive/configs',{name:'hume-magic-test',origin:{scheme:'postgres',host:db.hostname,port:Number(db.port||5432),database:db.pathname.slice(1),user:decodeURIComponent(db.username),password:decodeURIComponent(db.password)},caching:{disabled:true},origin_connection_limit:5});
 const worker='hume-fragrance-magic-test';
 const host=worker+'.'+domain.subdomain+'.workers.dev';
 fs.writeFileSync('output/magic-test-deployment.json',JSON.stringify({account,worker,host,hyperdrive:hd.id},null,2));
 console.log(JSON.stringify({testWorker:worker,host,testHyperdriveReady:true,cachingDisabled:hd.caching.disabled,liveRoutesChanged:false}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
