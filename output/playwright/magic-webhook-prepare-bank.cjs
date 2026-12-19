async(page)=>{
 const f=page.locator('iframe').contentFrame();
 await f.getByRole('checkbox',{name:'Send me offers and order updates',exact:true}).uncheck();
 await f.getByRole('textbox',{name:'Mobile number',exact:true}).fill('9000090000');
 await f.getByRole('button',{name:'Continue',exact:true}).click();
 await f.getByPlaceholder('Pincode',{exact:true}).waitFor();
 await f.getByPlaceholder('Full name',{exact:true}).fill('Webhook Test Buyer');
 await f.getByPlaceholder('Email address',{exact:true}).fill('magic.webhook@example.com');
 await f.getByPlaceholder('House no / Building / Apartment',{exact:true}).fill('2 Test Building');
 await f.getByPlaceholder('Area, Sector, Street, Village',{exact:true}).fill('Test Area');
 const [shipping]=await Promise.all([page.waitForResponse(r=>new URL(r.url()).pathname.includes('magic/shipping/options')),f.getByPlaceholder('Pincode',{exact:true}).fill('208001')]);
 if(shipping.status()!==200)throw Error('Shipping HTTP '+shipping.status());
 await f.getByPlaceholder('Full name',{exact:true}).click();
 await f.getByRole('checkbox',{name:'Save my address as',exact:true}).uncheck();
 await f.getByRole('button',{name:'Continue',exact:true}).last().click();
 await f.getByRole('button',{name:/^Netbanking /}).click();
 const [bank]=await Promise.all([page.waitForEvent('popup'),f.getByRole('button',{name:'BOB BOB',exact:true}).click()]);
 await bank.waitForLoadState('domcontentloaded');
 if(!bank.url().startsWith('https://api.razorpay.com/v1/gateway/mocksharp/payment?key_id=rzp_test_'))throw Error('Not the demo bank');
 const order=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('webhookTestOrder')));
 return {order,bankIsTest:true,clientVerificationBlocked:true,readyToCloseStorefrontBeforeSuccess:true};
}
