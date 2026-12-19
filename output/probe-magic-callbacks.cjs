const fs=require('fs'),{createHmac}=require('crypto');
const env=require('dotenv').parse(fs.readFileSync('.env.magic-test.local'));if(!env.RAZORPAY_KEY_ID.startsWith('rzp_test_'))throw Error('Not test');
(async()=>{
 const base='https://magic-test.humefragrance.com';
 const body=JSON.stringify({event:'hume.signature.probe',payload:{}});
 const signed=await fetch(base+'/api/razorpay/webhook',{method:'POST',headers:{'Content-Type':'application/json','x-razorpay-signature':createHmac('sha256',env.RAZORPAY_WEBHOOK_SECRET).update(body).digest('hex')},body,signal:AbortSignal.timeout(20000)});
 const shipping=await fetch(base+'/api/magic-checkout/shipping',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order_id:'HF-2026-3DFD8E29-2D1',razorpay_order_id:'order_U5IXkuGUNBfi8I',addresses:[{id:'test',zipcode:'208001',country:'in'}]}),signal:AbortSignal.timeout(20000)});
 console.log(JSON.stringify({signedWebhookHTTP:signed.status,signedWebhook:await signed.json(),shippingHTTP:shipping.status,shipping:await shipping.json()}));
})();
