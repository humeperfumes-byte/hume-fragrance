async (page) => {
  await page.setViewportSize({width:390,height:844});
  await page.context().addInitScript(() => {
    if(location.pathname==='/shop') {
      localStorage.clear(); sessionStorage.clear();
      localStorage.setItem('hume_cart_v2',JSON.stringify([{id:'althair',name:'Althair',inspiration:'Althair',category:'Perfume',size:'50ml',price:799,quantity:1,image:'/icon.png'}]));
    }
    window.__cartMagicStarts=0; window.__cartMagicSessions=0; window.__cartMagicLoads=[]; window.__cartMagicAnalytics=[];
  });
  const token='c'.repeat(43), orderToken='o'.repeat(43);
  await page.route('**/api/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    let data={};
    if(path==='/api/settings') data={razorpayEnabled:true,magicCheckoutEnabled:!page.url().includes('fixtureMode=off'),magicCheckoutPreview:page.url().includes('fixtureMode=preview'),whatsappCheckoutEnabled:true,welcomeBackEnabled:false};
    else if(path==='/api/growth/quote') data={subtotal:799,grandTotal:799,shippingFee:0,couponDiscount:0,welcomeDiscount:0,coins:0,referralDiscount:0};
    else if(path==='/api/coupons') data=[];
    else if(path==='/api/checkout-session/active') data={checkout:null};
    else if(path==='/api/cart-events') {
      await page.evaluate(event=>window.__cartMagicAnalytics.push(event),route.request().postDataJSON()).catch(()=>{});
    }
    else if(path==='/api/checkout-session') {
      await page.evaluate(()=>window.__cartMagicSessions++);
      data={path:'/checkout/'+token};
    } else if(path==='/api/magic-checkout/start') {
      if(route.request().headers()['x-hume-checkout-token']!==token) throw Error('Missing owned session capability');
      await page.evaluate(body=>{window.__cartMagicStarts++;window.__cartMagicBody=body;},route.request().postDataJSON());
      data={magicCheckout:true,key:'rzp_test_cart_fixture',order_id:'order_cart_fixture',orderId:'local-cart-fixture',orderNumber:'HF-CART-FIXTURE',checkoutSessionId:'session-cart-fixture',amount:79900,currency:'INR',orderPath:'/order/'+orderToken};
    } else if(path==='/api/verify-payment') {
      const fail=await page.evaluate(()=>window.__failCartVerification===true);
      await route.fulfill({status:fail?503:200,json:fail?{error:'Payment confirmation is pending. Do not pay again.'}:{success:true,orderPath:'/order/'+orderToken}});return;
    } else if(route.request().method()==='GET') { await route.continue(); return; }
    await route.fulfill({json:data});
  });
  await page.route('https://checkout.razorpay.com/v1/*.js',route=>route.fulfill({contentType:'application/javascript',body:`
    window.__cartMagicLoads.push('magic');
    window.Razorpay=class {
      constructor(options){this.options=options;window.__cartMagicOptions=options;window.__cartMagicWindow=this;}
      on(event,handler){this.failure=handler;}
      open(){const iframe=document.createElement('iframe');iframe.src='https://checkout.razorpay.com/cart-fixture';iframe.title='Magic Checkout test window';iframe.style='position:fixed;inset:10px;width:360px;height:600px;z-index:99999;background:white';document.body.append(iframe);}
      close(){document.querySelector('iframe[title="Magic Checkout test window"]')?.remove();}
    };`}));
  await page.route('https://checkout.razorpay.com/cart-fixture',route=>route.fulfill({contentType:'text/html',body:'<h1>Magic Checkout test window</h1><p>Fixture only. No payment collected.</p>'}));
  await page.route('**/order/'+orderToken+'*',route=>route.fulfill({contentType:'text/html',body:'<h1>Test order confirmed</h1>'}));
  await page.goto('http://localhost:3003/shop',{waitUntil:'domcontentloaded',timeout:120000});
  return {fixture:true,realPayments:false};
}
