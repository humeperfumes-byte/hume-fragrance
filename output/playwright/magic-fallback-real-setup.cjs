async (page) => {
  await page.context().clearCookies();
  await page.setViewportSize({width:390,height:844});
  await page.context().addInitScript(()=>{
    if(location.pathname==='/shop'){
      localStorage.clear();sessionStorage.clear();
      localStorage.setItem('hume_cart_v2',JSON.stringify([{id:'althair',name:'Althair',category:'Perfume',size:'50ml',price:799,quantity:1,image:'/icon.png'}]));
    }
  });
  await page.route('https://checkout.razorpay.com/v1/*.js',route=>route.abort());
  await page.goto('http://localhost:3003/shop',{waitUntil:'domcontentloaded'});
  return {realBackend:true,onlyProviderSDKBlocked:true};
}

