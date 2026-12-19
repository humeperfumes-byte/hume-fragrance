async (page) => {
 await page.route('**/api/admin/customer-links', route => route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:'fixture-recovery',path:'/checkout/'+'x'.repeat(43)+'?resume=1',expiresAt:new Date(Date.now()+86400000).toISOString()})}));
 await page.screenshot({path:'output/playwright/recovery-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 console.log(JSON.stringify(await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}))));
 await page.screenshot({path:'output/playwright/recovery-mobile.png',fullPage:true});
}
