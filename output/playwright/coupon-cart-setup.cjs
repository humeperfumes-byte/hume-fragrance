async(page)=>{
  await page.goto('http://localhost:3002/shop',{waitUntil:'domcontentloaded',timeout:60000});
  await page.getByRole('button',{name:'Open cart',exact:true}).click();
}
