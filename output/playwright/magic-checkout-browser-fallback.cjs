async (page) => {
  await page.goto('http://localhost:3002/checkout/magic-preview?mode=new',{waitUntil:'domcontentloaded',timeout:90000});
  await page.getByRole('button',{name:'Enter details on HUME',exact:true}).waitFor({state:'visible',timeout:30000});
  await page.getByRole('button',{name:'Enter details on HUME',exact:true}).click();
  await page.getByText('1. Contact Information',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Place Order',exact:true}).filter({visible:true}).click();
  await page.locator('iframe[title="Fixture payment window"]').waitFor();
  const state = await page.evaluate(()=>({loads:window.__sdkLoads,magic:window.__paymentOptions?.one_click_checkout,amount:window.__paymentOptions?.amount}));
  if (state.magic || state.amount!==100000 || state.loads[0]!=='standard') throw Error('Standard fallback selected incorrect SDK: '+JSON.stringify(state));
  return {standardFallback:true,options:state};
}
