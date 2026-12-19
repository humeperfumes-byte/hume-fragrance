const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const postgres = require('postgres');
const env = require('dotenv').parse(fs.readFileSync('.env.magic-test.local'));
const base = 'https://'+JSON.parse(fs.readFileSync('output/magic-test-deployment.json')).host;
if (!env.RAZORPAY_KEY_ID.startsWith('rzp_test_')) throw Error('Not a test key');
const sql = postgres(env.DATABASE_URL, { max:1, prepare:false, connect_timeout:15, idle_timeout:2 });
const cookies = new Map();
let token = '';
async function request(path, body, extra={}) {
  const response = await fetch(base+path, { method:body===undefined?'GET':'POST', headers:{origin:base,'Content-Type':'application/json',cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(token?{'x-hume-checkout-token':token}:{}),...extra},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(120000)});
  for(const value of response.headers.getSetCookie()){const [pair]=value.split(';');const split=pair.indexOf('=');cookies.set(pair.slice(0,split),pair.slice(split+1));}
  const contentType=response.headers.get('content-type')||'';
  const data=contentType.includes('json')?await response.json():{error:'Non-JSON response'};
  return {status:response.status,data};
}
(async()=>{
 try {
  const [p]=await sql.unsafe("select * from public.products where lower(name) like '%althair%' limit 1");
  assert.ok(p);
  const cart=[{id:p.id,name:p.name,inspiration:p.inspiration,category:p.category,size:p.size,price:Number(p.price),quantity:1,image:p.images[0]}];
  const opened=await request('/api/checkout-session',{cart,acquisitionSource:'magic_test'});
  assert.equal(opened.status,200,JSON.stringify(opened.data));
  token=opened.data.path.split('/').pop();
  const hash=createHash('sha256').update(token).digest('hex');
  const [session]=await sql`select * from public.secure_checkout_sessions where token_hash=${hash}`;
  assert.ok(session);
  const [draft]=await sql`select * from public.checkout_drafts where session_id=${session.id}`;
  const shipping=Number(p.price)>=500?0:100;
  const checkout={cartSnapshot:cart,details:{},checkoutChannel:'razorpay',paymentMethod:'Razorpay Magic Checkout',status:'payment_pending',grandTotal:Number(draft.grand_total),shippingFee:shipping};
  const created=await request('/api/magic-checkout/start',{checkout});
  assert.equal(created.status,200,JSON.stringify(created.data));
  assert.equal(created.data.magicCheckout,true);
  assert.equal(created.data.key,env.RAZORPAY_KEY_ID);
  const retry=await request('/api/magic-checkout/start',{checkout});
  assert.equal(retry.status,200,JSON.stringify(retry.data));
  assert.equal(retry.data.order_id,created.data.order_id);
  const [order]=await sql`select * from public.orders where id=${session.order_id}`;
  assert.equal(order.payment_method,'Razorpay Magic Checkout');
  assert.equal(Math.round(Number(order.grand_total)*100),created.data.amount);
  assert.equal(order.payment_captured_at,null);
  const providerResponse=await fetch('https://api.razorpay.com/v1/orders/'+created.data.order_id,{headers:{Authorization:'Basic '+Buffer.from(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET).toString('base64')}});
  assert.equal(providerResponse.status,200);
  const provider=await providerResponse.json();
  assert.equal(provider.amount,created.data.amount);
  assert.equal(provider.notes.humeOrderId,order.id);
  const shippingResult=await request('/api/magic-checkout/shipping',{order_id:order.order_number,razorpay_order_id:order.razorpay_order_id,addresses:[{id:'test-india',zipcode:'208012',country:'in'},{id:'test-unserviceable',zipcode:'10001',country:'us'}]});
  assert.equal(shippingResult.status,200,JSON.stringify(shippingResult.data));
  const methods=shippingResult.data.addresses.map(a=>a.shipping_methods[0]);
  assert.equal(methods[0].serviceable,true);assert.equal(methods[1].serviceable,false);
  assert.equal(methods[0].cod,false);assert.equal(methods[0].shipping_fee,shipping*100);
  const promotions=await request('/api/magic-checkout/promotions',{order_id:order.order_number});
  assert.deepEqual(promotions.data,{promotions:[]});
  const abandoned={token:'hume-magic-test-'+Date.now(),currency:'INR',email:'magic-test@example.invalid',phone:'+919999999999',line_items_total:created.data.amount,line_items:[{name:p.name,price:created.data.amount,quantity:1,sku:p.id}],customer:{first_name:'Magic',last_name:'Test',Shipping_address:{Name:'Magic Test',Address1:'Test address',City:'Kanpur',Province:'Uttar Pradesh',Zip:'208012',Phone:'+919999999999',Country_code:'IN'}}};
  assert.equal((await request('/api/magic-checkout/abandoned',abandoned)).status,401);
  for(let i=0;i<2;i++) assert.equal((await request('/api/magic-checkout/abandoned',abandoned,{'x-hume-magic-secret':env.RAZORPAY_MAGIC_ABANDONED_SECRET})).status,200);
  const importedId='magic-abandoned:'+createHash('sha256').update(abandoned.token).digest('hex');
  const [imported]=await sql`select * from public.checkout_drafts where session_id=${importedId}`;
  assert.equal(imported.email,abandoned.email);assert.equal(imported.address_line_1,'Test address');
  assert.equal(imported.pricing_breakdown.marketingConsent,'not_provided');
  assert.equal(imported.pricing_breakdown.amountsVerified,false);
  assert.equal((await request('/api/admin/settings')).status,401);
  fs.mkdirSync('output/security/magic-test',{recursive:true});
  fs.writeFileSync('output/security/magic-test/api-state.json',JSON.stringify({base,token,cookies:[...cookies],orderId:order.id,providerId:created.data.order_id,orderNumber:order.order_number,amount:created.data.amount}));
  const report={publicTestUrl:base,realRazorpayTestOrder:true,totalPaise:created.data.amount,providerRetryPreservesOrder:true,shippingServiceability:true,nativeCodDisabled:true,publicPromotionsEmpty:true,abandonmentAuthenticated:true,abandonmentContactAndAddressImported:true,abandonmentDuplicateSafe:true,unverifiedAmountsAndConsentMarked:true,adminProtected:true,paymentCaptured:false,liveCharges:0};
  fs.writeFileSync('output/magic-test-api-report.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
 } catch(e){console.error('Magic test API check failed:',e.message);process.exitCode=1;}
 finally{await sql.end({timeout:3});}
})();
