async (page) => {
  await page.context().clearCookies();
  const cart = [{id:'',name:'',price:0,quantity:1}];
  const response = await page.request.get('https://hume-fragrance-magic-test.humeperfumes.workers.dev/api/products');
  const data = await response.json();
  const products = Array.isArray(data) ? data : data.products;
  const product = products.find(p=>p.name.toLowerCase().includes('althair'));
  if (!product) throw new Error('Test product unavailable');
  Object.assign(cart[0],{id:product.id,name:product.name,inspiration:product.inspiration,category:product.category,size:product.size,price:Number(product.price),image:product.images[0]});
  const opened = await page.request.post('https://hume-fragrance-magic-test.humeperfumes.workers.dev/api/checkout-session',{headers:{origin:'https://hume-fragrance-magic-test.humeperfumes.workers.dev'},data:{cart,acquisitionSource:'magic_shipping_retest'}});
  if (opened.status()!==200) throw new Error('Fresh test checkout failed: '+opened.status());
  const body=await opened.json();
  await page.goto('https://hume-fragrance-magic-test.humeperfumes.workers.dev'+body.path,{waitUntil:'domcontentloaded'});
  return {status:opened.status(),freshCheckout:true};
}
