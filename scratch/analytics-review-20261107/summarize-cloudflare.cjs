const fs=require('node:fs');const path=require('node:path');
const explicit=/(bot|crawler|spider|slurp|facebookexternalhit|headless|selenium|playwright|puppeteer|lightpanda|curl|wget|python|go-http-client|aiohttp|axios|node-fetch|undici|postman|httpclient|web-probe|domain-list-check|\bbun\/)/i;
function summarize(rows=[]){
 const tally={verifiedBots:0,otherDeclaredAutomation:0,unidentified:0};
 const categories={};const agents={};
 for(const r of rows){
  const ua=r.dimensions.userAgent||''; const cat=r.dimensions.verifiedBotCategory||'';
  const key=cat?'verifiedBots':explicit.test(ua)?'otherDeclaredAutomation':'unidentified';
  tally[key]+=r.count;
  if(cat) categories[cat]=(categories[cat]||0)+r.count;
  if(key!=='unidentified'){
   const label=ua.match(/(?:QlyzeBot|Amazonbot|PetalBot|Applebot|AhrefsBot|DotBot|SemrushBot|OAI-SearchBot|Bytespider|Lightpanda|bingbot|PerplexityBot|MJ12bot|ClaudeBot|GPTBot|Googlebot|ExaSearchBot|HeadlessChrome|curl|python|facebookexternalhit|Bun)[^\s;)]*/i)?.[0]||ua.slice(0,70);
   agents[label]=(agents[label]||0)+r.count;
  }
 }
 return {groupedTotal:rows.reduce((a,r)=>a+r.count,0),uaGroups:rows.length,...tally,verifiedBotCategories:categories,topDeclaredAgents:Object.entries(agents).sort((a,b)=>b[1]-a[1]).slice(0,15)};
}
const result={method:'Cloudflare httpRequestsAdaptiveGroups, requestSource eyeball only; successful HTML pageviews=contentType html, status200-299. Bot classification precedence: nonempty verifiedBotCategory, then declared automation UA regex, then unidentified. Probe query overlaps classifications. All counts estimated/sample-adaptive; no user/IP based claims.'};
for(const label of ['day','week','month']){
 const p=path.join(__dirname,`cf-${label}.json`);if(!fs.existsSync(p))continue;
 const r=JSON.parse(fs.readFileSync(p,'utf8'));if(r.errors){result[label]={errors:r.errors};continue;}
 const d=r.data.viewer.zones[0];
 const countryPath=path.join(__dirname,`cf-country-${label}.json`);
 const pageviewCountries={};
 if(fs.existsSync(countryPath)){
  const c=JSON.parse(fs.readFileSync(countryPath,'utf8')).data?.viewer?.zones?.[0]?.htmlByCountry||[];
  for(const r of c){const country=r.dimensions.clientCountryName;const ua=r.dimensions.userAgent||'';const cat=r.dimensions.verifiedBotCategory||'';const k=cat?'verifiedBots':explicit.test(ua)?'otherDeclaredAutomation':'unidentified';pageviewCountries[country]||={total:0,verifiedBots:0,otherDeclaredAutomation:0,unidentified:0};pageviewCountries[country].total+=r.count;pageviewCountries[country][k]+=r.count;}
 }
 result[label]={requests:d.total?.[0],requestClassification:summarize(d.ua),pageviews:d.html?.[0],pageviewClassification:summarize(d.htmlUa),pageviewCountries:Object.fromEntries(Object.entries(pageviewCountries).sort((a,b)=>b[1].unidentified-a[1].unidentified)),countries:d.countries,security:d.security,probePaths:d.probes};
}
fs.writeFileSync(path.join(__dirname,'cloudflare-classification.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
