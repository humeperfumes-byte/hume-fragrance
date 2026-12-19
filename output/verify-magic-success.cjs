const fs=require('fs');
const env=require('dotenv').parse(fs.readFileSync('.env.magic-test.local'));
if(!env.RAZORPAY_KEY_ID?.startsWith('rzp_test_')||!env.DATABASE_URL?.includes('yeiypktnvevkbwjocigo')) throw Error('Wrong test environment');
const sql=require('postgres')(env.DATABASE_URL,{max:1,prepare:false,connect_timeout:15,idle_timeout:2});
(async()=>{
 try{
  const [o]=await sql`select id, order_number, status, payment_sync_status, payment_method, grand_total, captured_payment_amount, payment_captured_at, razorpay_order_id, razorpay_payment_id, full_name, phone, email, address_line_1, city, state, pincode from orders where id='d36574af-f8f5-4ab8-af8a-d0f7b0a26191'`;
  if(!o) throw Error('Missing test order');
  const r=await fetch('https://api.razorpay.com/v1/payments/'+encodeURIComponent(o.razorpay_payment_id),{headers:{Authorization:'Basic '+Buffer.from(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET).toString('base64')},signal:AbortSignal.timeout(20000)});
  if(!r.ok) throw Error('Provider fetch HTTP '+r.status);
  const p=await r.json();
  const result={order:o.id,orderNumber:o.order_number,paymentMethod:o.payment_method,paymentStatus:o.payment_sync_status,total:o.grand_total,capturedAmount:o.captured_payment_amount,capturedAt:o.payment_captured_at,providerOrder:o.razorpay_order_id,providerPayment:o.razorpay_payment_id,providerStatus:p.status,providerAmount:p.amount,providerCurrency:p.currency,testMode:true,completeVerifiedAddress:!!(o.full_name&&o.phone&&o.address_line_1&&o.city&&o.state&&o.pincode),dummyContactMatches:o.full_name==='Magic Test Buyer'&&o.phone.endsWith('9000090000')&&o.email==='magic.checkout@example.com'};
  if(p.status!=='captured'||p.order_id!==o.razorpay_order_id||p.amount!==79900||Number(o.captured_payment_amount)!==799||!result.completeVerifiedAddress||!result.dummyContactMatches) throw Error('Capture or delivery mismatch');
  fs.writeFileSync('output/magic-checkout-success.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
 }finally{await sql.end({timeout:3});}
})().catch(e=>{console.error('Test validation failed:',e.message);process.exitCode=1;});

