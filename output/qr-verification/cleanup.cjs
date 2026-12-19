const fs=require('node:fs'),dotenv=require('dotenv'),postgres=require('postgres');
const env={...dotenv.parse(fs.readFileSync('.env')),...dotenv.parse(fs.readFileSync('.env.local'))};
const link=fs.readFileSync('output/qr-verification/decoded-url.txt','utf8').trim();
const id=new URL(link).pathname.split('/').pop();
(async()=>{const sql=postgres(env.DATABASE_URL,{prepare:false,max:1});try{await sql.begin(async tx=>{const rows=await tx`select id from qr_campaigns where id=${id} and name='QR browser verification (temporary)'`;if(rows.length!==1)throw new Error('Verification QR ownership check failed');await tx`delete from qr_scan_events where campaign_id=${id}`;await tx`delete from qr_campaigns where id=${id}`;});console.log('Temporary browser verification QR removed; existing campaigns retained.');}finally{await sql.end();}})().catch(e=>{console.error(e.message);process.exitCode=1;});
