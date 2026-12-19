async (page) => {
  const base='https://hume-fragrance-magic-test.humeperfumes.workers.dev';
  await page.context().clearCookies();
  await page.setViewportSize({width:390,height:844});
  await page.context().addInitScript(()=>{
    localStorage.clear();sessionStorage.clear();
    localStorage.setItem('hume_cart_v2',JSON.stringify([{id:'althair',name:'Althair',inspiration:'Althair',category:'Perfume',size:'50ml',price:799,quantity:1,image:'/icon.png'}]));
  });
  await page.goto(base+'/shop',{waitUntil:'domcontentloaded',timeout:120000});
  return {testSite:true};
}
