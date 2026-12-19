async (page) => {
  await page.getByRole('button',{name:'Place Order',exact:true}).first().click();
  await page.locator('iframe[title="Provider fixture"]').waitFor({timeout:60000});
  const result=await page.evaluate(()=>({oldProviderOrder:sessionStorage.getItem('fallbackTestOrder'),newProviderOrder:window.__fallbackOptions.order_id,magic:window.__fallbackOptions.one_click_checkout===true,amount:window.__fallbackOptions.amount,keyTest:window.__fallbackOptions.key?.startsWith('rzp_test_')}));
  if(result.magic||!result.keyTest||result.oldProviderOrder===result.newProviderOrder||result.amount!==79900) throw Error('Invalid Standard fallback: '+JSON.stringify(result));
  await page.screenshot({path:'output/playwright/magic-fallback-standard-ready-390.png'});
  return {...result,originalCheckoutCanPrepareStandardPayment:true,noPaymentCaptured:true};
}
