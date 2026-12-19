async (page) => {
  const f = page.locator('iframe').contentFrame();
  await f.getByPlaceholder('Pincode',{exact:true}).fill('');
  const [response] = await Promise.all([
    page.waitForResponse(r=>new URL(r.url()).pathname.includes('magic/shipping/options'),{timeout:30000}),
    f.getByPlaceholder('Pincode',{exact:true}).fill('208001')
  ]);
  const headers=response.headers();
  return {status:response.status(),body:await response.json(),diagnosticHeaders:Object.fromEntries(Object.entries(headers).filter(([k])=>/^(x-request-id|request-id|x-razorpay-request-id|x-razorpay-task-id|date|cf-ray)$/.test(k))),requestFieldNames:Object.keys(response.request().postDataJSON()||{})};
}
