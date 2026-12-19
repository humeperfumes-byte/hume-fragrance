async (page) => {
  await page.locator('input[autocomplete="name"]').fill('Magic Test Buyer');
  await page.locator('input[autocomplete="tel-national"]').fill('9000090000');
  await page.locator('input[autocomplete="email"]').fill('magic.checkout@example.com');
  await page.getByRole('button',{name:'Select state',exact:true}).click();
  await page.getByRole('option',{name:'Uttar Pradesh',exact:true}).click();
  await page.getByPlaceholder('Search city',{exact:true}).click();
  await page.getByPlaceholder('Type city, village, or locality',{exact:true}).fill('Kanpur');
  await page.getByPlaceholder('Type city, village, or locality',{exact:true}).press('Enter');
  await page.locator('input[autocomplete="postal-code"]').fill('208001');
  await page.locator('input[autocomplete="address-line1"]').fill('1 Test Building, Test Area');
  await page.locator('input[autocomplete="address-line2"]').fill('Test landmark');
  return {dummyDeliveryDetailsEntered:true};
}
