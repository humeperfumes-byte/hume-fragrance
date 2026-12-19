const fs=require('fs');
const env=require('dotenv').parse(fs.readFileSync('.env.magic-test.local'));
if(!env.RAZORPAY_KEY_ID?.startsWith('rzp_test_')||!env.DATABASE_URL?.includes('yeiypktnvevkbwjocigo'))throw Error('Wrong test environment');
const sql=require('postgres')(env.DATABASE_URL,{max:1,prepare:false,connect_timeout:15,idle_timeout:2});
(async()=>{try{
 const events=await sql`select id,event,local_order_id,razorpay_payment_id,razorpay_refund_id,status,amount,matched,received_at from razorpay_webhook_events order by received_at desc limit 15`;
 const leads=await sql`select session_id, full_name is not null and full_name <> '' as has_name,phone is not null as has_phone,email is not null as has_email,address_line_1 is not null as has_address,city is not null as has_city,state is not null as has_state,pincode is not null as has_pincode,jsonb_array_length(cart_snapshot) as item_count,grand_total,pricing_breakdown,created_at from checkout_drafts where acquisition_source='razorpay_magic' order by created_at desc limit 10`;
 const orders=await sql`select id,order_number,status,payment_sync_status,captured_payment_amount,payment_captured_at,razorpay_order_id,razorpay_payment_id from orders order by created_at desc limit 7`;
 const result={events,leads,orders};fs.writeFileSync('output/security/magic-test/webhook-state.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await sql.end({timeout:3});}})().catch(e=>{console.error('Test state failed:',e.message);process.exitCode=1;});

