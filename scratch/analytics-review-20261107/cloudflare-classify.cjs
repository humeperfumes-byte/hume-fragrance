const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const zone='7d8b34f9619b2e0ff963a0e65f955709';
const safePath=path.join(__dirname,'cloudflare-classification.json');
async function main(){
  const raw=execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','auth','token','--json'],{cwd:path.resolve(__dirname,'../..'),encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000});
  const auth=JSON.parse(raw.slice(raw.indexOf('{')));
  const headers=auth.token?{Authorization:`Bearer ${auth.token}`}:{'X-Auth-Key':auth.key,'X-Auth-Email':auth.email};
  async function gql(query){
    const res=await fetch('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({query}),signal:AbortSignal.timeout(45000)});
    return {httpStatus:res.status,...await res.json()};
  }
  const mode=process.argv[2]||'types';
  if(mode==='types'){
    const r=await gql('{__schema{types{name kind}}}');
    if(r.errors) console.log(JSON.stringify(r));
    else console.log(JSON.stringify(r.data.__schema.types.filter(t=>/HttpRequestsAdaptiveGroups|FirewallEventsAdaptive|zone|Zone|Settings/.test(t.name))));
    return;
  }
  if(mode==='type'){
    const name=process.argv[3];
    const r=await gql(`{__type(name:${JSON.stringify(name)}){name fields{name description type{kind name ofType{kind name ofType{kind name}}} args{name type{kind name ofType{kind name}}}} inputFields{name type{kind name ofType{kind name}}}}}`);
    console.log(JSON.stringify(r));return;
  }
  if(mode==='query'){
    const query=fs.readFileSync(path.join(__dirname,process.argv[3]),'utf8');
    const r=await gql(query);
    fs.writeFileSync(path.join(__dirname,process.argv[4]||'cloudflare-query-result.json'),JSON.stringify(r,null,2));
    console.log(JSON.stringify(r.errors?r:{httpStatus:r.httpStatus,datasets:Object.fromEntries(Object.entries(r.data?.viewer?.zones?.[0]||{}).map(([k,v])=>[k,{rows:v.length,count:v.reduce((a,x)=>a+(x.count||0),0)}]))}));return;
  }
}
main().catch(e=>{console.error(JSON.stringify({error:e.name,message:'Cloudflare classification read failed; no credentials printed'}));process.exitCode=1;});
