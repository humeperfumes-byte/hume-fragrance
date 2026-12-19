async (page) => {
  const results=[];
  const summarize=(value,path='',out=[])=>{
    if(value && typeof value==='object') {
      for(const [key,v] of Object.entries(value)) {
        if(/secret|token|key|email|phone|contact|cookie|address|authorization/i.test(key)) continue;
        summarize(v,path?path+'.'+key:key,out);
      }
    } else if(/^(merchant|features|checkout_configuration|checkout_version_config|order)\./i.test(path)) {
      out.push({field:path,value:typeof value==='string' ? value.slice(0,240) : value});
    }
    return out;
  };
  const listener=async r=>{
    const u=new URL(r.url());
    if(u.hostname!=='api.razorpay.com'||!r.headers()['content-type']?.includes('json')) return;
    try {const data=await r.json();results.push({path:u.pathname,status:r.status(),topLevelKeys:Object.keys(data),configuration:summarize(data)});}catch{}
  };
  page.on('response',listener);
  await page.getByRole('button',{name:'Place Order',exact:true}).click();
  await page.locator('iframe').contentFrame().getByRole('textbox',{name:'Mobile number',exact:true}).waitFor({state:'visible',timeout:30000});
  page.off('response',listener);
  return results;
}
