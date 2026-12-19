const fs=require('fs');let p='lib/growth/campaigns.ts',s=fs.readFileSync(p,'utf8');s='import {campaignAudience,type CampaignContact} from "./audience";\nimport {classifySafeFailure} from "@/lib/safe-error-monitoring";\n'+s;
const at=s.indexOf('export async function createCampaign');s=s.slice(0,at)+`export async function previewCampaign(keys:string[]) {
 const unique=[...new Set(keys)];
 if(!unique.length)return campaignAudience([],[]);
 for(let attempt=0;attempt<2;attempt++) {
  try {const contacts=await query<CampaignContact>(sql\`select customer_key as key,name,phone,marketing_opt_in from growth_accounts where customer_key in (\${sql.join(unique.map(key=>sql\`\${key}\`),sql\`,\`)})\`);return campaignAudience(unique,contacts);}
  catch(error){const failure=classifySafeFailure(error);if(attempt===0&&['connection_error','database_unavailable','database_timeout'].includes(failure.category||''))continue;throw new GrowthError('Could not load WhatsApp recipients. The database connection failed. Your campaign details are unchanged; retry Preview recipients.',503);}
 }
 throw new GrowthError('Could not load WhatsApp recipients. Please retry.',503);
}
`+s.slice(at);
const begin=s.indexOf('  const keys = [...new Set(input.keys)];',s.indexOf('export async function createCampaign')),end=s.indexOf('  if (!unique.length)',begin);s=s.slice(0,begin)+`  if (!input.keys.length) throw new GrowthError("Choose at least one customer.");
  const audience=await previewCampaign(input.keys);
  const unique=audience.eligible;
`+s.slice(end);s=s.replace('${r.customer_key},${"91" + r.phone.replace(/\\D/g, "").slice(-10)}','${r.key},${r.phone}');s=s.replace('excluded: keys.length - unique.length','excluded: audience.excluded');fs.writeFileSync(p,s);
p='app/api/admin/growth/route.ts';s=fs.readFileSync(p,'utf8').replace('  createCampaign,','  createCampaign,\n  previewCampaign,');const b=s.indexOf('      const rows = (await customerStats({}, true)).rows.filter(',s.indexOf('if (action === "previewCampaign")')),e=s.indexOf('\n    }\n    if (action === "createCampaign")',b);s=s.slice(0,b)+'      return json(await previewCampaign(input.keys));'+s.slice(e);fs.writeFileSync(p,s);
p='components/admin/GrowthCenter.tsx';s=fs.readFileSync(p,'utf8').replace('    eligible: CustomerStats[];\n    excluded: number;','    eligible: {key:string;name:string;phone:string}[];\n    excluded: number;\n    noConsent:number;\n    invalidPhone:number;\n    duplicates:number;');s=s.replace('                  <div className="mt-2 max-h-32 overflow-auto text-[10px] text-white/40">','                  <p className="mt-2 leading-relaxed text-white/60">{preview.noConsent || 0} without WhatsApp marketing consent · {preview.invalidPhone || 0} invalid phone numbers · {preview.duplicates || 0} duplicate numbers.</p>\n                  {!preview.eligible.length && <p role="status" className="mt-3 rounded-lg border border-amber-300/20 bg-amber-300/5 p-3 leading-relaxed text-amber-100">No recipients can receive this campaign yet. Customers can opt in from My Account, or you can record consent in their customer profile after receiving their permission. Select subscribed customers and preview again.</p>}\n                  <div className="mt-2 max-h-32 overflow-auto text-[10px] text-white/40">');fs.writeFileSync(p,s);
