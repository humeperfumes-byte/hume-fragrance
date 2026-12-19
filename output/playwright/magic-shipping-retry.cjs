async (page) => {
  globalThis.magicShippingResponses = [];
  page.on('response', async r => {
    if (new URL(r.url()).pathname.includes('magic/shipping/options')) {
      globalThis.magicShippingResponses.push({status:r.status(),body:await r.text()});
    }
  });
  const f = page.locator('iframe').contentFrame();
  await f.getByPlaceholder('Full name',{exact:true}).fill('Magic Test Buyer');
  await f.getByPlaceholder('Email address',{exact:true}).fill('magic.checkout@example.com');
  await f.getByPlaceholder('House no / Building / Apartment',{exact:true}).fill('1 Test Building');
  await f.getByPlaceholder('Area, Sector, Street, Village',{exact:true}).fill('Test Area');
  await f.getByPlaceholder('Pincode',{exact:true}).fill('208012');
  return 'Test address entered';
}
