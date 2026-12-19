async(page)=>{
  await page.getByRole('heading',{name:'Checkout',exact:true}).waitFor({state:'visible',timeout:30000});
  await page.getByText('₹1,500.01 INR',{exact:true}).first().waitFor({state:'visible',timeout:25000});
  if(await page.getByRole('heading',{name:'Choose how to pay',exact:true}).count())throw new Error('Payment options are visible above the COD limit');
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('Horizontal overflow');
  await page.screenshot({path:'output/playwright/checkout-over-limit-mobile.png',fullPage:true});
}
