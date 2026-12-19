async (page) => {
  const options = await page.evaluate(() => ({ magic: window.__paymentOptions?.one_click_checkout, coupons: window.__paymentOptions?.show_coupons, amount: window.__paymentOptions?.amount, key: window.__paymentOptions?.key, order: window.__paymentOptions?.order_id, loads: window.__sdkLoads }));
  if (!options.magic || options.coupons !== false || options.amount !== 100000 || options.key !== 'rzp_test_fixture' || options.order !== 'order_fixture') throw Error('Incorrect Magic Checkout options: ' + JSON.stringify(options));
  await page.evaluate(() => { window.__paymentOptions.modal.ondismiss(); window.__paymentWindow.close(); });
  await page.getByRole('button', {name:'Place Order',exact:true}).waitFor({state:'visible'});
  for (const width of [320,390,1280]) {
    await page.setViewportSize({width,height:844});
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw Error('Checkout overflows at '+width);
    await page.screenshot({path:'output/playwright/magic-checkout-'+width+'.png',fullPage:true});
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Place Order',exact:true}).click();
  await page.locator('iframe[title="Fixture payment window"]').waitFor();
  const loads = await page.evaluate(() => window.__sdkLoads);
  if (loads.length !== 1 || loads[0] !== 'magic') throw Error('Retry reloaded or selected the wrong SDK');
  await page.route('**/order/fixture-success*', route => route.fulfill({contentType:'text/html',body:'<h1>Fixture order confirmed</h1>'}));
  await page.evaluate(() => window.__paymentOptions.handler({razorpay_order_id:'order_fixture',razorpay_payment_id:'pay_fixture',razorpay_signature:'fixture-signature'}));
  await page.waitForURL('**/order/fixture-success',{timeout:30000});
  return {magicOptions:options,dismissAndRetry:true,widths:[320,390,1280],mockPaymentVerified:true};
}
