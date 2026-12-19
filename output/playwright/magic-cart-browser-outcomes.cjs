async (page) => {
  await page.goto('http://localhost:3003/shop?fixtureMode=success',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Open cart',exact:true}).click();
  await page.getByRole('button',{name:'Checkout',exact:true}).click();
  await page.locator('iframe[title="Magic Checkout test window"]').waitFor();
  await page.evaluate(async()=>{await window.__cartMagicOptions.handler({razorpay_order_id:'order_cart_fixture',razorpay_payment_id:'pay_cart_fixture',razorpay_signature:'fixture'});window.__cartMagicWindow.close();});
  await page.waitForURL('**/order/'+ 'o'.repeat(43));
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('hume_cart_v2')||'[]').length===0&&localStorage.getItem('hume_payment_recovery_v1')===null);
  await page.goto('http://localhost:3003/shop?fixtureMode=preview',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Open cart',exact:true}).click();
  await page.getByRole('button',{name:'Checkout',exact:true}).click();
  await page.getByRole('alert').filter({hasText:'Local preview only'}).waitFor();
  const preview=await page.evaluate(()=>({starts:window.__cartMagicStarts,sessions:window.__cartMagicSessions,loads:window.__cartMagicLoads.length}));
  if(preview.starts||preview.sessions||preview.loads) throw Error('Local preview contacted payment preparation');
  await page.goto('http://localhost:3003/shop?fixtureMode=off',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Open cart',exact:true}).click();
  await page.getByRole('button',{name:'Checkout',exact:true}).click();
  await page.waitForURL(url=>url.pathname.startsWith('/checkout'));
  return {verifiedSuccessReachesOrder:true,verifiedSuccessClearsBagAndRecovery:true,previewCannotStartPayment:true,disabledMagicKeepsStandardCheckout:true};
}
