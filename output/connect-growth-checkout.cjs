const fs=require('node:fs');let p='lib/secure-checkout.ts',s=fs.readFileSync(p,'utf8');
s='import { GrowthError, growthCoupon, settings as growthSettings, verifiedAccount, reserveCoins, reconcileCustomer, referralOffer, query as growthQuery, ensureAccount, lockWallet } from "@/lib/growth/store";\nimport {customerKey as growthCustomerKey} from "@/lib/growth/rules";\n'+s;
s=s.replace('  const diagnostic = { ...context, ...classifySafeFailure(error) };','  if(error instanceof GrowthError) error=new CheckoutRequestError(error.message,error.status);\n  const diagnostic = { ...context, ...classifySafeFailure(error) };');
s=s.replace('const secureOrderInputSchema = z.object({ cartSnapshot:','const secureOrderInputSchema = z.object({ coinsUsed:z.number().int().min(0).max(100000).default(0),coinReservationId:z.string().uuid().optional(), cartSnapshot:');
let start=s.indexOf('    const [couponRow] = normalCodes[0] ?'),end=s.indexOf('    const welcome = ',start);if(start<0||end<0)throw Error('Order coupon validation missing');
s=s.slice(0,start)+`    let account:Awaited<ReturnType<typeof verifiedAccount>>|null=null;
    if(request.headers.get('x-hume-account-token')||request.cookies.get('hume_account')) {try{account=await verifiedAccount(request);}catch(e){if(body.coinsUsed>0)throw e;}}
    if(body.coinsUsed>0&&!account)throw new GrowthError('Log in to use your coins.',401);
    if(account)await reconcileCustomer(account.key);
    const coupon=await growthCoupon(normalCodes[0]||'',account?.key||null,cart);
`+s.slice(end);
s=s.replace('    return { cart, config, codes, quote };',`    const referral=(!coupon&&!quote.welcomeDiscount)?await referralOffer(request.cookies.get('hume_referral')?.value,account?.key||null,quote.subtotal):null;
    const referralDiscount=Math.min(referral?.discount||0,Math.max(0,quote.grandTotal-quote.shippingFee-1));
    const originalTotal=quote.grandTotal;
    quote.grandTotal=Math.round((quote.grandTotal-body.coinsUsed-referralDiscount)*100)/100;
    if(quote.grandTotal<=0)throw new GrowthError('Review your coin selection.');
    return { cart, config, codes, quote,account,coupon,welcome,referral,referralDiscount,originalTotal };
`);
s=s.replace('      const { cart, config, codes, quote } = prepared;',`      const { cart, config, codes, quote, account,coupon,welcome,referral,referralDiscount,originalTotal } = prepared;
      const lockedCoupon=await growthCoupon(coupon?.code||'',account?.key||null,cart,tx,true);
      if(Math.round(priceSecureCart(cart,lockedCoupon,welcome,config).grandTotal*100)!==Math.round(originalTotal*100))throw new GrowthError('This offer changed. Reopen your bag to refresh the price.',409);
      const key=account?.key||growthCustomerKey(body.details.phone,body.details.email);
      if(body.coinsUsed>0){if(!account||!body.coinReservationId)throw new GrowthError('Reopen the bag to reserve your coins.',409);if(account.key.startsWith('phone:')&&growthCustomerKey(body.details.phone)!==account.key)throw new GrowthError('Use your verified account phone when redeeming coins.');const policy=await growthSettings(tx);await reserveCoins(tx,account.key,body.coinReservationId,body.coinsUsed,originalTotal-quote.shippingFee-referralDiscount,policy.maxRedeemPercent,session.orderId);}
      if(referral&&account){await lockWallet(account.key,tx);if(!await referralOffer(request.cookies.get('hume_referral')?.value,account.key,quote.subtotal,tx))throw new GrowthError('Your referral eligibility changed. Reopen the bag.',409);}
`);
s=s.replace('      if (typeof override === "number" && Number.isFinite(override) && override > 0) quote.grandTotal = Math.round(override * 100) / 100;',`      if(typeof override==='number'&&Number.isFinite(override)&&override>0){if(body.coinsUsed>0||referralDiscount>0)throw new GrowthError('An admin-priced order cannot also use coins or referral discounts.');quote.grandTotal=Math.round(override*100)/100;}`);
s=s.replace('      const snapshot = [...cart, ...giftItems.map(',`      let sampleGift:CartItem[]=[];
      if(lockedCoupon?.type==='free_sample'&&lockedCoupon.rules.sampleProductId){const sample=(await growthQuery<{id:string;name:string;images:string[];badges:{soldOut?:boolean;comingSoon?:boolean}}>(sql\`select id,name,images,badges from products where id=\${lockedCoupon.rules.sampleProductId}\`,tx))[0];if(!sample||sample.badges?.soldOut||sample.badges?.comingSoon)throw new GrowthError('The complimentary sample is unavailable. Choose another offer.');giftItems.push('Complimentary sample — '+sample.name);sampleGift=[{id:'gift-coupon-'+sample.id,name:sample.name+' sample',inspiration:'Complimentary coupon sample',category:'Gift',image:sample.images[0]||'/images/logo.png',size:'3ml',quantity:1,price:0,isGift:true}];}
      const snapshot = [...cart, ...sampleGift, ...giftItems.filter(name=>!name.startsWith('Complimentary sample')).map(`);
s=s.replace('appliedCouponCode: codes.join(" + ") || null, cartSnapshot: snapshot,','appliedCouponCode: codes.join(" + ") || null, coinsUsed:body.coinsUsed,coinCustomerKey:account?.key||null, cartSnapshot: snapshot,');
s=s.replace('      created = true;',`      if(coupon)await growthQuery(sql\`insert into growth_coupon_uses(order_id,coupon_id,customer_key) values (\${order.id},\${coupon.id},\${key}) on conflict(order_id) do nothing\`,tx);
      await growthQuery(sql\`insert into growth_order_benefits(order_id,customer_key,reservation_id,coins,referral_code,referral_discount) values (\${order.id},\${key},\${body.coinsUsed?body.coinReservationId!:null}::uuid,\${body.coinsUsed},\${referral?request.cookies.get('hume_referral')?.value:null},\${referralDiscount})\`,tx);
      if(referral&&account){await ensureAccount(account.key,account,tx);await growthQuery(sql\`insert into growth_referrals(id,referrer_key,referred_key,order_id,coins) values (\${randomUUID()}::uuid,\${referral.referrer},\${account.key},\${order.id},\${referral.coins})\`,tx);}
      created = true;`);
fs.writeFileSync(p,s);
p='lib/growth/store.ts';s=fs.readFileSync(p,'utf8').replace("cancelled||order.status==='payment_failed'&&received===0","cancelled");s=s.replace('status:string;coins:number}>(sql`select * from growth_coin_reservations','status:string;coins:number;expires_at:string}>(sql`select * from growth_coin_reservations');s=s.replace(" if(orderId&&(!existing||existing.status!=='reserved'||Number(existing.coins)!==requested))"," if(orderId&&(!existing||!existing.order_id&&new Date(existing.expires_at)<=new Date()||existing.status!=='reserved'||Number(existing.coins)!==requested))");fs.writeFileSync(p,s);
