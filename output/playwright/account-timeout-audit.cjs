async (page) => {
  await page.evaluate(() => localStorage.setItem('hume_customer_account_v1', JSON.stringify({sessionId:'local-ui-audit',fullName:'Local UI Audit',phone:'9900000000',loggedInAt:new Date().toISOString(),updatedAt:new Date().toISOString()})));
  await page.route('**/api/account', async route => { await new Promise(resolve => setTimeout(resolve, 23000)); try { await route.fulfill({status:503,json:{ok:false,error:'Synthetic slow server'}}); } catch {} });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('alert').filter({hasText:'Your account took too long to load'}).waitFor({state:'visible',timeout:30000});
  if (await page.getByText('Opening your account', {exact:true}).count()) throw new Error('Account spinner did not stop');
  await page.screenshot({path:'output/playwright/account-timeout-mobile.png',fullPage:true});
  await page.unrouteAll({behavior:'ignoreErrors'});
  await page.route('**/api/account', route => route.fulfill({json:{ok:true,profile:null,orders:[]}}));
  await page.getByRole('button',{name:'Try again',exact:true}).click();
  await page.getByText('No orders on this device yet',{exact:true}).waitFor({state:'visible',timeout:10000});
  if(await page.getByRole('alert').filter({hasText:'Your account took too long to load'}).count()) throw new Error('Account retry error did not clear');
  await page.screenshot({path:'output/playwright/account-retry-mobile.png',fullPage:true});
  console.log('PASS: mobile account timeout exits loading and Try again recovers.');
}
