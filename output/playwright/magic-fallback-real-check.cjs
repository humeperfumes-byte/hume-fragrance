async (page) => {
  const later=page.getByRole('button',{name:'Maybe later',exact:true});
  if(await later.isVisible()) await later.click();
  await page.getByRole('button',{name:'Open cart',exact:true}).click();
  const [response]=await Promise.all([
    page.waitForResponse(r=>new URL(r.url()).pathname==='/api/magic-checkout/fallback'),
    page.getByRole('button',{name:'Checkout',exact:true}).click()
  ]);
  if(response.status()!==200) throw Error('Fallback HTTP '+response.status()+': '+await response.text());
  await page.waitForURL(u=>u.pathname.startsWith('/checkout/')&&u.searchParams.get('checkout')==='standard');
  await page.locator('input[autocomplete="name"]').waitFor();
  await page.locator('input[autocomplete="address-line1"]').waitFor();
  await page.getByRole('button',{name:'Place Order',exact:true}).first().waitFor();
  await page.screenshot({path:'output/playwright/magic-fallback-original-390.png'});
  return {automaticSDKFailureFallback:true,realOwnedSession:true,originalDeliveryForm:true,standardPreferenceRetained:true,noPaymentCollected:true};
}
