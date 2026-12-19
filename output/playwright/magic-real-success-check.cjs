async (page) => {
  if(!new URL(page.url()).pathname.startsWith('/order/')) throw Error('Missing confirmed order page');
  await page.getByText('Payment received',{exact:true}).waitFor();
  const state=await page.evaluate(()=>({bag:JSON.parse(localStorage.getItem('hume_cart_v2')||'[]').length,recovery:localStorage.getItem('hume_payment_recovery_v1')}));
  if(state.bag!==0||state.recovery!==null) throw Error('Captured order retained cart or recovery');
  await page.screenshot({path:'output/playwright/magic-real-success-390.png'});
  return {realRazorpaySandboxPaymentSucceeded:true,serverConfirmedOrder:true,cartCleared:true,recoveryCleared:true,liveMoneyCharged:false};
}
