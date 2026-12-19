const fs=require('fs'),assert=require('assert/strict');
const env=require('dotenv').parse(fs.readFileSync('.env.magic-test.local'));
if(!env.RAZORPAY_KEY_ID?.startsWith('rzp_test_')||!env.DATABASE_URL?.includes('yeiypktnvevkbwjocigo'))throw Error('Wrong test environment');
const sql=require('postgres')(env.DATABASE_URL,{max:1,prepare:false,connect_timeout:15,idle_timeout:2});
const paymentId='pay_U5HkdiuT5dwlcC',orderId='d36574af-f8f5-4ab8-af8a-d0f7b0a26191';
const full=process.argv[2]==='full';const amount=full?69900:10000,receipt=full?'hume-hook-full-20261127':'hume-hook-partial-20261127';
async function api(path,body){const r=await fetch('https://api.razorpay.com/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET).toString('base64'),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)});const d=await r.json();if(!r.ok)throw Error('Razorpay HTTP '+r.status+': '+(d.error?.description||'request failed'));return d;}
(async()=>{try{
 const [local]=await sql`select razorpay_payment_id,grand_total from orders where id=${orderId}`;
 assert.equal(local.razorpay_payment_id,paymentId);assert.equal(Number(local.grand_total),799);
 const payment=await api('payments/'+paymentId);assert.equal(payment.order_id,'order_U5HeZ9N8ZS2uId');assert.equal(payment.amount,79900);assert.equal(payment.currency,'INR');
 const existing=await api('payments/'+paymentId+'/refunds');let refund=existing.items.find(r=>r.receipt===receipt);
 if(!refund){assert.ok(payment.amount-(payment.amount_refunded||0)>=amount);refund=await api('payments/'+paymentId+'/refund',{amount,speed:'normal',receipt,notes:{purpose:'hume_magic_webhook_test'}});}
 console.log(JSON.stringify({testRefund:refund.id,amountPaise:refund.amount,status:refund.status,liveMoneyMoved:false}));
 let result;
 for(let n=0;n<10;n++){
  const events=await sql`select id,event,status,matched,amount,payload from razorpay_webhook_events where razorpay_refund_id=${refund.id} order by received_at`;
  const [order]=await sql`select status,payment_sync_status,captured_payment_amount from orders where id=${orderId}`;
  result={testMode:true,refundId:refund.id,amountPaise:refund.amount,expectedStatus:full?'refunded':'partially_refunded',order,events:events.map(({payload,...e})=>({...e,payloadKeys:Object.keys(payload),entityKeys:Object.keys(payload.payload||{})}))};
  if(events.some(e=>e.event==='refund.processed'))break;
  await new Promise(r=>setTimeout(r,3000));
 }
 fs.writeFileSync('output/magic-refund-'+(full?'full':'partial')+'-report.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await sql.end({timeout:3});}})().catch(e=>{console.error('Test refund failed:',e.message);process.exitCode=1;});
