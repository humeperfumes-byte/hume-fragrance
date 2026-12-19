async (page) => {
  const later=page.getByRole('button',{name:'Maybe later',exact:true});
  if(await later.isVisible()) await later.click();
  await page.getByRole('button',{name:'Open cart',exact:true}).click();
  const [response]=await Promise.all([
    page.waitForResponse(r=>new URL(r.url()).pathname==='/api/magic-checkout/start'),
    page.getByRole('button',{name:'Checkout',exact:true}).click()
  ]);
  const data=await response.json();
  if(response.status()!==200||!data.magicCheckout||!data.key?.startsWith('rzp_test_')||!data.orderId||!data.checkoutSessionId) throw Error('Invalid test payment preparation: HTTP '+response.status());
  await page.locator('iframe[src*="razorpay"]').first().waitFor({state:'visible',timeout:30000});
  if(new URL(page.url()).pathname!=='/shop') throw Error('Cart checkout navigated away from the shop');
  await page.screenshot({path:'output/playwright/magic-cart-real-contact-390.png'});
  return {directFromCart:true,sameShopPage:true,providerStatus:response.status(),testKey:true,amountPaise:data.amount,providerOrder:data.order_id,localOrder:data.orderId,paymentCaptured:false};
}
