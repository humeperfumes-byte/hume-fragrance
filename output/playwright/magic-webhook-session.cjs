async(page)=>{
 await page.context().clearCookies();await page.setViewportSize({width:390,height:844});
 await page.context().addInitScript(()=>{
  if(location.pathname==='/shop'){localStorage.clear();sessionStorage.clear();localStorage.setItem('hume_early_bird_dismissed','true');localStorage.setItem('hume_cart_v2',JSON.stringify([{id:'althair',name:'Althair',inspiration:'Althair',category:'Perfume',size:'50ml',price:799,quantity:1,image:'/icon.png'}]));}
 });
 // Record unexpected client verification without letting it alter the server order.
 await page.route('**/api/verify-payment',route=>route.abort());
 page.on('response',async r=>{if(new URL(r.url()).pathname==='/api/magic-checkout/start'&&r.status()===200){const d=await r.json();if(!d.key?.startsWith('rzp_test_'))throw Error('Not a test key');await page.evaluate(d=>sessionStorage.setItem('webhookTestOrder',JSON.stringify({orderId:d.orderId,providerOrder:d.order_id,orderNumber:d.orderNumber})),d);}});
 await page.goto('https://hume-fragrance-magic-test.humeperfumes.workers.dev/shop',{waitUntil:'domcontentloaded'});
 return {testModeOnly:true,clientVerificationBlocked:true};
}
