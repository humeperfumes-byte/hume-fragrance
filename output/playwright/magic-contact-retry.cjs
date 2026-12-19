async (page) => {
  const later=page.getByRole('button',{name:'Maybe later',exact:true}); if(await later.isVisible()) await later.click();
  const f=page.locator('iframe').contentFrame();
  await f.getByRole('checkbox',{name:'Send me offers and order updates',exact:true}).uncheck();
  await f.getByRole('textbox',{name:'Mobile number',exact:true}).fill('9000090000');
  await f.getByRole('button',{name:'Continue',exact:true}).click();
  await f.getByPlaceholder('Pincode',{exact:true}).waitFor({state:'visible'});
  return 'Test contact submitted without marketing opt-in';
}

