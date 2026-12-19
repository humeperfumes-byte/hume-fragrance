async (page) => {
  await page.goto('http://localhost:3003/shop',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Open cart',exact:true}).click();
  await page.waitForFunction(()=>{const button=document.querySelector('button[aria-label="Checkout"]');const r=button?.getBoundingClientRect();return r&&r.width>0&&r.right<=innerWidth&&r.bottom<=innerHeight;});
  const buttonBounds=await page.getByRole('button',{name:'Checkout',exact:true}).boundingBox();
  if(!buttonBounds||buttonBounds.y+buttonBounds.height>844||buttonBounds.x+buttonBounds.width>390) throw Error('Cart checkout is outside the mobile viewport');
  await page.screenshot({path:'output/playwright/magic-cart-before-390.png'});
  await page.getByRole('button',{name:'Checkout',exact:true}).click();
  await page.locator('iframe[title="Magic Checkout test window"]').waitFor();
  await page.waitForFunction(()=>['checkout_razorpay_clicked','checkout_razorpay_order_created','checkout_razorpay_popup_opened'].every(type=>window.__cartMagicAnalytics.some(event=>event.eventType===type&&event.payload.source==='cart')));
  if(!page.url().endsWith('/shop')) throw Error('Cart checkout navigated to another page');
  const initial=await page.evaluate(()=>({starts:window.__cartMagicStarts,sessions:window.__cartMagicSessions,loads:window.__cartMagicLoads,magic:window.__cartMagicOptions.one_click_checkout,amount:window.__cartMagicOptions.amount,body:window.__cartMagicBody}));
  if(initial.starts!==1||initial.sessions!==1||initial.loads.length!==1||!initial.magic||initial.amount!==79900||initial.body.checkout.cartSnapshot[0].id!=='althair') throw Error('Incorrect direct cart payment setup');
  await page.screenshot({path:'output/playwright/magic-cart-direct-390.png'});
  await page.evaluate(()=>{window.__cartMagicWindow.close();window.__cartMagicOptions.modal.ondismiss();});
  await page.getByRole('button',{name:'Checkout',exact:true}).waitFor({state:'visible'});
  if(await page.evaluate(()=>JSON.parse(localStorage.getItem('hume_cart_v2')).length)!==1) throw Error('Dismissal lost the cart');
  await page.getByRole('button',{name:'Checkout',exact:true}).click();
  await page.locator('iframe[title="Magic Checkout test window"]').waitFor();
  if(await page.evaluate(()=>window.__cartMagicLoads.length)!==1) throw Error('Retry reloaded the payment SDK');
  await page.evaluate(async()=>{window.__failCartVerification=true;await window.__cartMagicOptions.handler({razorpay_order_id:'order_cart_fixture',razorpay_payment_id:'pay_cart_fixture',razorpay_signature:'fixture'});window.__cartMagicWindow.close();});
  await page.getByRole('alert').filter({hasText:'Payment confirmation is pending'}).waitFor();
  await page.getByRole('button',{name:'Checkout',exact:true}).click();
  const guarded=await page.evaluate(()=>({starts:window.__cartMagicStarts,status:JSON.parse(localStorage.getItem('hume_payment_recovery_v1')).status,cart:JSON.parse(localStorage.getItem('hume_cart_v2')).length}));
  if(guarded.starts!==2||guarded.status!=='verified_pending_save'||guarded.cart!==1) throw Error('Unverified payment allowed another attempt or lost recovery');
  return {directFromCart:true,noIntermediatePage:true,ownedCapability:true,checkoutAnalyticsPreserved:true,dismissKeepsBag:true,retryReusesSDK:true,verificationFailureBlocksSecondPayment:true};
}
