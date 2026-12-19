async (page) => {
  const f=page.locator('iframe').contentFrame();
  await f.getByPlaceholder('Full name',{exact:true}).click();
  await f.getByRole('checkbox',{name:'Save my address as',exact:true}).uncheck();
  await f.getByRole('button',{name:'Continue',exact:true}).last().click();
  await page.screenshot({path:'output/playwright/magic-shipping-accepted-390.png'});
  return {deliveryAccepted:true,addressSaveDisabled:true};
}
