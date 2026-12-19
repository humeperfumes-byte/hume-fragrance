async (page) => {
  await page.unroute('https://checkout.razorpay.com/v1/*.js');
  await page.context().clearCookies();
  await page.route('https://checkout.razorpay.com/v1/*.js',route=>route.fulfill({contentType:'application/javascript',body:`
    window.Razorpay=class {
      constructor(options){this.options=options;window.__fallbackOptions=options;window.__fallbackWindow=this;}
      on(){}
      open(){const frame=document.createElement('iframe');frame.title='Provider fixture';frame.style='position:fixed;inset:12px;width:360px;height:600px;z-index:99999;background:white';document.body.append(frame);}
      close(){document.querySelector('iframe[title="Provider fixture"]')?.remove();}
    };`}));
  await page.goto('https://hume-fragrance-magic-test.humeperfumes.workers.dev/shop',{waitUntil:'domcontentloaded'});
  return {realBackend:true,onlySDKSimulated:true};
}


