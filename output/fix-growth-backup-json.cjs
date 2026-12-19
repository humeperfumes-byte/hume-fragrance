const fs=require('fs');let p='lib/google-backup/catalog.ts',s=fs.readFileSync(p,'utf8');s=s.replace('const rules:Record<string,Record<string,Rule>>={',`const rules:Record<string,Record<string,Rule>>={
 coupons:{rules:{...scalars('startsAt expiresAt maxUses perCustomer customerKey audience maxDiscount sampleProductId stackable'),productIds:'strings',categoryIds:'strings'}},
 growth_settings:{value:scalars('earningEnabled earnPercent maxRedeemPercent holdDays referralsEnabled referralCoins friendDiscount referralMinSubtotal earnFrom after')},
 growth_saved_segments:{filters:scalars('q segment sort from to page')},`);fs.writeFileSync(p,s);
p='components/growth/AccountRewards.tsx';s=fs.readFileSync(p,'utf8').replace('{new Date(item.available_at) > new Date()','{item.voided ? "Reversed" : new Date(item.available_at) > new Date()');fs.writeFileSync(p,s);
