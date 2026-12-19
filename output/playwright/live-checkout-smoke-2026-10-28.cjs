async(page)=>{
  await page.getByRole('heading',{name:'Your bag is waiting',exact:true}).waitFor({state:'visible',timeout:15000});
  if(await page.getByRole('button',{name:'Place Order',exact:true}).count())throw new Error('Unexpected order action for empty cart');
  const cart=await page.evaluate(()=>JSON.parse(localStorage.getItem('hume_cart_v2')||'[]'));
  if(cart.length)throw new Error('Audit browser is not an empty cart');
  const response=await page.request.get('https://www.humefragrance.com/checkout');
  if(response.status()!==200)throw new Error('Live checkout did not return 200');
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('Mobile horizontal overflow');
  await page.screenshot({path:'output/playwright/live-checkout-empty-2026-10-28.png',fullPage:false});
}
