async (page) => {
  await page.goto('http://localhost:3003/shop',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Open cart',exact:true}).click();
  // The offer's production timer is ten seconds; keep the cart open beyond it.
  await page.waitForTimeout(11000);
  if(await page.getByRole('dialog',{name:'A little welcome, just for you.'}).isVisible()) throw Error('Welcome offer interrupted the cart');
  await page.getByRole('button',{name:'Checkout',exact:true}).click();
  await page.locator('iframe[title="Magic Checkout test window"]').waitFor();
  await page.waitForTimeout(700);
  if(await page.getByRole('dialog',{name:'A little welcome, just for you.'}).isVisible()) throw Error('Welcome offer interrupted Magic');
  await page.evaluate(()=>{window.__cartMagicWindow.close();window.__cartMagicOptions.modal.ondismiss();});
  await page.getByRole('button',{name:'Checkout',exact:true}).waitFor();
  return {welcomeHiddenDuringCart:true,welcomeCannotCoverMagicAfterTimer:true,bagReturnsAfterDismiss:true};
}
