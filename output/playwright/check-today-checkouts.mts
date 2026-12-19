import fs from 'node:fs';
import dotenv from 'dotenv';
import postgres from 'postgres';
import filters from '../../lib/admin-data-filters';
const {filterExcludedAdminRows,collectExcludedSessionIds}=filters;
import market from '../../lib/admin-market';
const {isIndiaCheckoutSignal}=market;
Object.assign(process.env,dotenv.parse(fs.readFileSync('.env')),...(fs.existsSync('.env.local')?[dotenv.parse(fs.readFileSync('.env.local'))]:[]));
const sql=postgres(process.env.DATABASE_URL!,{max:1,prepare:false,connect_timeout:15});
try {
const result=await sql.begin('read only',async tx=>{
 const [clock]=await tx`select now() as checked_at, (date_trunc('day',now() at time zone 'Asia/Kolkata')-interval '5 hours 30 minutes') as today_start, (now() at time zone 'UTC')-interval '24 hours' as rolling_start`;
 const rows=await tx`select session_id as "sessionId", phone,email,ip_address as "ipAddress",user_agent as "userAgent",country,pincode,state,created_at::text as "createdAt",updated_at::text as "updatedAt",created_at >= (date_trunc('day',now() at time zone 'Asia/Kolkata')-interval '5 hours 30 minutes') as "isToday",updated_at >= (now() at time zone 'UTC')-interval '24 hours' as "isRolling",(next_follow_up_at <= now()::timestamp and lead_status not in ('lost','converted')) as "isOverdue",lead_status as "leadStatus",next_follow_up_at as "nextFollowUpAt" from checkout_drafts where created_at >= (date_trunc('day',now() at time zone 'Asia/Kolkata')-interval '5 hours 30 minutes') or updated_at >= (now() at time zone 'UTC')-interval '24 hours' or (next_follow_up_at <= now()::timestamp and lead_status not in ('lost','converted')) order by created_at desc limit 5001`;
 const visible=filterExcludedAdminRows(rows,collectExcludedSessionIds(rows));
 const today=visible.filter(r=>r.isToday);
 const rolling=visible.filter(r=>r.isRolling);
 const india=visible.filter(isIndiaCheckoutSignal);
 return {checkedAt:clock.checked_at,todayCreatedAll:today.length,todayCreatedIndia:today.filter(isIndiaCheckoutSignal).length,last24HoursUpdatedAll:rolling.length,last24HoursUpdatedIndia:rolling.filter(isIndiaCheckoutSignal).length,panelIndiaIncludingOverdue:india.filter(r=>r.isRolling||r.isOverdue).length,internalRowsExcluded:rows.length-visible.length,capped:rows.length>5000,indiaDates:india.map(r=>({createdAt:r.createdAt,updatedAt:r.updatedAt})).slice(0,12)};
});console.log(JSON.stringify(result,null,2));
}finally{await sql.end();}


