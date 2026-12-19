async (page) => {
  const later=page.getByRole('button',{name:'Maybe later',exact:true});
  if(await later.isVisible()) await later.click();
  await page.getByRole('button',{name:'Open cart',exact:true}).click();
  const [start]=await Promise.all([
    page.waitForResponse(r=>new URL(r.url()).pathname==='/api/magic-checkout/start'),
    page.getByRole('button',{name:'Checkout',exact:true}).click()
  ]);
  const data=await start.json();
  if(start.status()!==200||!data.key?.startsWith('rzp_test_')||!data.magicCheckout) throw Error('Test Magic setup failed: '+start.status());
  await page.locator('iframe[title="Provider fixture"]').waitFor();
  await page.evaluate(()=>{sessionStorage.setItem('fallbackTestOrder',window.__fallbackOptions.order_id);window.__fallbackWindow.close();window.__fallbackOptions.modal.ondismiss();});
  const [fallback]=await Promise.all([
    page.waitForResponse(r=>new URL(r.url()).pathname==='/api/magic-checkout/fallback'),
    page.getByRole('button',{name:'Use HUME checkout',exact:true}).click()
  ]);
  if(fallback.status()!==200) throw Error('Switch failed: '+await fallback.text());
  await page.waitForURL(u=>u.pathname.startsWith('/checkout/')&&u.searchParams.get('checkout')==='standard');
  await page.locator('input[autocomplete="name"]').waitFor();
  return {unpaidMagicSwitchesToOriginalForm:true,originalHumeOrder:data.orderId,oldProviderOrder:data.order_id,noPaymentCaptured:true};
}
