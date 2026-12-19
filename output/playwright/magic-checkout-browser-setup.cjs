async (page) => {
  const hits = [];
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url()); hits.push(url.pathname);
    let data = { ok: true };
    if (url.pathname === '/api/settings') data = { razorpayEnabled: true, magicCheckoutEnabled: true, whatsappCheckoutEnabled: true, welcomeBackEnabled: false, freeDeliveryThreshold: 500, shippingChargeBelowThreshold: 100 };
    if (url.pathname === '/api/coupons') data = [];
    if (url.pathname === '/api/growth/quote') data = { subtotal: 1000, grandTotal: 1000, shippingFee: 0, couponDiscount: 0, welcomeDiscount: 0, coins: 0 };
    if (url.pathname === '/api/checkout-override') data = { overrideTotal: null };
    if (url.pathname === '/api/checkout-session/active') data = { checkout: null };
    if (url.pathname === '/api/magic-checkout/start' || url.pathname === '/api/create-order') data = { order_id: 'order_fixture', amount: 100000, currency: 'INR', orderPath: '/order/fixture-success', magicCheckout: url.pathname.includes('magic-checkout'), key: 'rzp_test_fixture' };
    if (url.pathname === '/api/verify-payment') data = { success: true, orderPath: '/order/fixture-success' };
    if (url.pathname === '/api/orders') data = { ok: true, orderId: 'fixture-order', orderNumber: 'HF-FIXTURE', orderPath: '/order/fixture-success' };
    await route.fulfill({ json: data });
  });
  await page.route('https://checkout.razorpay.com/v1/*.js', async route => {
    const mode = route.request().url().includes('magic-checkout') ? 'magic' : 'standard';
    await route.fulfill({ contentType: 'application/javascript', body: `window.__sdkLoads=(window.__sdkLoads||[]).concat('${mode}');window.Razorpay=class {constructor(options){window.__paymentOptions=options;window.__paymentWindow=this;}on(){}open(){const f=document.createElement('iframe');f.src='https://checkout.razorpay.com/fixture';f.title='Fixture payment window';f.style='width:300px;height:100px';document.body.append(f);}close(){document.querySelector('iframe[title="Fixture payment window"]')?.remove();}};` });
  });
  await page.route('https://checkout.razorpay.com/fixture', route => route.fulfill({ contentType: 'text/html', body: '<p>Payment window fixture · No charge</p>' }));
  await page.context().addInitScript(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://localhost:3002/checkout/magic-preview?mode=new', { waitUntil: 'domcontentloaded', timeout: 90000 });
  return { page: await page.title(), intercepted: hits };
}
