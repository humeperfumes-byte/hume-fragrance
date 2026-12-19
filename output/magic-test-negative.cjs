const fs=require('node:fs');
const assert=require('node:assert/strict');
const postgres=require('postgres');
const env=require('dotenv').parse(fs.readFileSync('.env.magic-test.local'));
const state=JSON.parse(fs.readFileSync('output/security/magic-test/api-state.json'));
const sql=postgres(env.DATABASE_URL,{max:1,prepare:false,connect_timeout:15,idle_timeout:2});
async function request(path,body,options={}) {
 const response=await fetch(state.base+path,{method:options.method||'POST',headers:{origin:state.base,'Content-Type':'application/json',...(options.owner===false?{}:{cookie:state.cookies.map(([k,v])=>k+'='+v).join('; '),'x-hume-checkout-token':state.token}),...options.headers},body:JSON.stringify(body),signal:AbortSignal.timeout(120000)});
 return {status:response.status,data:await response.json()};
}
(async()=>{try{
 assert.equal((await request('/api/magic-checkout/start',{}, {owner:false})).status,401);
 assert.equal((await request('/api/magic-checkout/start',{}, {headers:{origin:'https://foreign.example'}})).status,403);
 const rejectedSignature=await request('/api/verify-payment',{razorpay_order_id:state.providerId,razorpay_payment_id:'pay_fixture_invalid',razorpay_signature:'0'.repeat(64)});
 assert.equal(rejectedSignature.status,400,JSON.stringify(rejectedSignature.data));
 const rejectedFulfillment=await request('/api/admin/orders/'+state.orderId+'/status',{status:'shipped'},{method:'PATCH',headers:{'x-admin-token':env.ADMIN_API_TOKEN}});
 assert.equal(rejectedFulfillment.status,409,JSON.stringify(rejectedFulfillment.data));
 const tamperedWebhook=await request('/api/razorpay/webhook',{event:'payment.captured',payload:{}},{owner:false,headers:{'x-razorpay-signature':'0'.repeat(64)}});
 assert.equal(tamperedWebhook.status,400,JSON.stringify(tamperedWebhook.data));
 const [order]=await sql`select status,payment_captured_at,razorpay_order_id from public.orders where id=${state.orderId}`;
 assert.equal(order.payment_captured_at,null);assert.equal(order.status,'payment_pending');assert.equal(order.razorpay_order_id,state.providerId);
 const report={missingOwnerRejected:true,foreignOriginRejected:true,forgedPaymentSignatureRejected:true,unpaidFulfillmentRejected:true,tamperedWebhookRejected:true,paymentStateUnchanged:true};
 fs.writeFileSync('output/magic-test-negative-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}catch(e){console.error('Magic protection check failed:',e.message);process.exitCode=1;}finally{await sql.end({timeout:3});}})();
