const fs=require('fs');const p='lib/growth/campaigns.ts';let s=fs.readFileSync(p,'utf8');const start=s.indexOf('  const claimed = await db.transaction('),end=s.indexOf('    const [consent]',start);let query=s.slice(start,s.indexOf('  let accepted',start));query=query.replace('  const claimed =','    const claimed =').replace('skip locked limit 20','skip locked limit 1');s=s.slice(0,start)+`  let accepted = 0, failed = 0, skipped = 0, processed = 0;
  const started = Date.now();
  for (let index=0; index<20 && Date.now()-started<40000; index++) {
${query}    const r = claimed[0];
    if (!r) break;
    processed++;
`+s.slice(end);s=s.replace('AbortSignal.timeout(15000)','AbortSignal.timeout(8000)').replace('processed: claimed.length','processed');s=s.replace('export async function reconcileBatch() {','export async function reconcileBatch(maxMs = 15000) {\n  if (maxMs <= 0) return {processed:0};\n  const started = Date.now();');s=s.replace('  for (const row of rows) await reconcileCustomer(row.key);\n  const after = rows.length === 50 ? rows[rows.length - 1].key : "";',`  let processed = 0, last = cursor?.value?.after || "";
  for (const row of rows) { if (Date.now()-started >= maxMs) break; await reconcileCustomer(row.key); processed++; last=row.key; }
  const after = processed===rows.length && rows.length<50 ? "" : last;`);s=s.replace('return { processed: rows.length };','return { processed };');fs.writeFileSync(p,s);
const q='app/api/cron/growth/route.ts';s=fs.readFileSync(q,'utf8');s=s.replace('    const rewards = await reconcileBatch();','    const started = Date.now();');s=s.replace('    return NextResponse.json({ rewards, campaigns });','    const rewards = await reconcileBatch(Math.max(0, 45000-(Date.now()-started)));\n    return NextResponse.json({ rewards, campaigns });');fs.writeFileSync(q,s);
