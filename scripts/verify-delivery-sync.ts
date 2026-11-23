import {config} from 'dotenv';config({path:'.env.local',quiet:true});config({quiet:true});
import postgres from 'postgres';
import assert from 'node:assert/strict';
import {deliverySyncStore} from '../lib/tracking/delivery-sync-store';
async function main(){const client=postgres(process.env.DATABASE_URL!,{max:1,prepare:false});try{await client.begin(async tx=>{
await tx.unsafe(`create temporary table orders(id text primary key,status text,fulfillment_carrier text,tracking_number text,updated_at timestamp,delivered_at timestamp,tracking_status text,tracking_last_checked_at timestamp,shipped_at timestamp,payment_method text) on commit drop`);
await tx.unsafe(`create temporary table order_edit_audits(id text,order_id text,change_type text,reason text,actor text,before_snapshot jsonb,after_snapshot jsonb) on commit drop`);
await tx.unsafe(`insert into orders(id,status,fulfillment_carrier,tracking_number,updated_at,shipped_at,payment_method) values ('fixture-1','packed','delhivery','123',now(),null,'unchanged'),('fixture-2','shipped','shiprocket','456',now(),now(),'unchanged')`);
const scoped={unsafe:tx.unsafe.bind(tx),begin:(callback:(sp:postgres.TransactionSql)=>Promise<boolean>)=>tx.savepoint(callback)} as unknown as postgres.Sql;
const store=deliverySyncStore(scoped);const candidates=await store.list('',100);assert.equal(candidates.length,2);
assert.equal(await store.markDelivered(candidates[0],new Date()),true);assert.equal(await store.markDelivered(candidates[0],new Date()),false);
const [changed]=await tx.unsafe(`select * from orders where id='fixture-1'`);assert.equal(changed.status,'delivered');assert.equal(changed.shipped_at,null);assert.equal(changed.payment_method,'unchanged');
await tx.unsafe(`update orders set status='cancelled' where id='fixture-2'`);assert.equal(await store.markDelivered(candidates[1],new Date()),false);
const audits=await tx.unsafe(`select * from order_edit_audits`);assert.equal(audits.length,1);assert.equal(audits[0].actor,'delivery-sync');
console.log('PASS: atomic delivered update, audit, rerun protection, concurrent cancellation; temporary fixtures only.');
});}finally{await client.end();}}
main().catch(error=>{console.error('Delivery sync store verification failed',error.code||error.name,String(error.message).replace(/postgres(?:ql)?:\/\/[^\s]+/g,'[database URL]'));process.exitCode=1;});
