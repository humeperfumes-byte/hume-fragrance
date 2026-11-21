import test from 'node:test';import assert from 'node:assert/strict';import {invoiceDocumentSchema,type InvoiceDocument} from '../lib/invoice-document';import {calculateInvoice,financialYear,issuedNumber,validateForIssue} from '../lib/invoice-calculations';
export const fixture:InvoiceDocument=invoiceDocumentSchema.parse({sellerName:'HUME Fragrance',sellerAddress:'Vijay Tower, P Rd, Gandhinagar, Kanpur, Uttar Pradesh, 208012',sellerEmail:'support@humefragrance.com',sellerPhone:'',sellerGstin:'09ABCDE1234F1Z5',buyerName:'Verification Customer',buyerAddress:'Test address, Kanpur',buyerEmail:'',buyerPhone:'',buyerGstin:'',invoiceNumber:'DRAFT-TEST',invoiceDate:'2026-10-17',paymentStatus:'Unpaid',showPaymentStatus:false,items:[{id:'perfume',name:'Fragrance',category:'perfume',unit:'pcs',quantity:1,price:1180,gstPercent:18,hsnSac:'3303'}],targetGrandTotal:'',shippingFee:0,bankDetails:'Account name: HUME\nAccount: Fixture only',terms:'Goods once sold will not be taken back.',notes:'',priceMode:'inclusive',taxMode:'auto',sellerStateCode:'09',placeOfSupplyCode:'09',placeOfSupply:'Uttar Pradesh',amountReceived:236,showPaymentAmounts:true});
test('GST-inclusive and exclusive inputs produce consistent taxable and tax values',()=>{const inclusive=calculateInvoice(fixture);assert.equal(inclusive.subtotal,1000);assert.equal(inclusive.cgst,90);assert.equal(inclusive.sgst,90);assert.equal(inclusive.grandTotal,1180);assert.equal(inclusive.balanceDue,944);const exclusive=calculateInvoice({...fixture,priceMode:'exclusive',items:[{...fixture.items[0],price:1000}]});assert.equal(exclusive.grandTotal,1180);const interstate=calculateInvoice({...fixture,placeOfSupplyCode:'27',placeOfSupply:'Maharashtra'});assert.equal(interstate.igst,180);assert.equal(interstate.cgst,0);});
test('discount allocation, shipping GST and zero target preserve every paise',()=>{const value=calculateInvoice({...fixture,shippingFee:118,shippingGstPercent:18,targetGrandTotal:'1180'});assert.equal(value.grandTotal,1180);assert.equal(value.discountAmount,118);assert.equal(value.shippingTax,18);assert.equal(Math.round((value.subtotal+value.totalGst)*100),118000);assert.ok(calculateInvoice({...fixture,targetGrandTotal:'0',amountReceived:0}).grandTotal===0);assert.ok(calculateInvoice({...fixture,targetGrandTotal:'1300'}).errors.length);assert.ok(calculateInvoice({...fixture,amountReceived:2000}).errors.length);});
test('free samples and odd paise never lose money across tax splits',()=>{for(let i=1;i<200;i++){const doc={...fixture,amountReceived:0,items:[{...fixture.items[0],price:i/100},{...fixture.items[0],id:'free',price:0}]};const result=calculateInvoice(doc);assert.equal(Math.round((result.cgst+result.sgst)*100),Math.round(result.totalGst*100));assert.equal(Math.round((result.subtotal+result.totalGst)*100),i);}});
test('financial-year numbering rolls over in April and stays within 16 characters',()=>{assert.equal(financialYear('2026-03-31'),'2025-26');assert.equal(financialYear('2026-04-01'),'2026-27');assert.equal(issuedNumber('2026-27',1),'HF/2627/000001');assert.ok(issuedNumber('2026-27',999999).length<=16);assert.throws(()=>issuedNumber('2026-27',1000000));});
test('issuing validates supply, GST identity, HSN and reviewed shipping rate',()=>{assert.deepEqual(validateForIssue(fixture),[]);assert.ok(validateForIssue({...fixture,sellerGstin:''}).length);assert.ok(validateForIssue({...fixture,placeOfSupplyCode:''}).length);assert.ok(validateForIssue({...fixture,shippingFee:100,shippingGstPercent:null}).length);assert.ok(validateForIssue({...fixture,items:[{...fixture.items[0],hsnSac:''}]}).length);assert.equal(calculateInvoice({...fixture,taxMode:'none'}).totalGst,0);});
import {invoiceFinancialFingerprint} from '../lib/invoice-document';
import {invoiceSnapshotFingerprint} from '../lib/invoice-document';
test('saved preview snapshots ignore database key ordering but detect payment edits',()=>{const reversed=Object.fromEntries(Object.entries(fixture).reverse());assert.equal(invoiceSnapshotFingerprint(fixture),invoiceSnapshotFingerprint(reversed));assert.notEqual(invoiceSnapshotFingerprint(fixture),invoiceSnapshotFingerprint({...fixture,amountReceived:100}));});
test('issued financial comparison survives JSONB property ordering while blocking item edits',()=>{const reverse=(value:unknown):unknown=>Array.isArray(value)?value.map(reverse):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).reverse().map(([key,v])=>[key,reverse(v)])):value;const stored=reverse(fixture) as InvoiceDocument;assert.equal(invoiceFinancialFingerprint(stored),invoiceFinancialFingerprint({...fixture,amountReceived:1180}));assert.notEqual(invoiceFinancialFingerprint(stored),invoiceFinancialFingerprint({...fixture,items:[{...fixture.items[0],price:1}]}));});

test('item subtotal excludes shipping and summary adds up with or without GST',()=>{
 const plain=calculateInvoice({...fixture,taxMode:'none',items:[{...fixture.items[0],price:4799}],shippingFee:400});
 assert.equal(plain.itemSubtotal,4799);assert.equal(plain.shippingTaxable,400);assert.equal(plain.grandTotal,5199);
 for(const priceMode of ['inclusive','exclusive'] as const){
  const value=calculateInvoice({...fixture,priceMode,shippingFee:400,shippingGstPercent:18,targetGrandTotal:'1200'});
  assert.equal(Math.round((value.itemSubtotal+value.shippingTaxable+value.totalGst)*100),Math.round(value.grandTotal*100));
 }
});

test('fixed and percentage discounts produce the same total with separately taxed charges', () => {
  const source = { ...fixture, priceMode: 'exclusive' as const, items: [{ ...fixture.items[0], price: 1000 }],
    shippingFee: 100, shippingGstPercent: 18, packagingFee: 40, packagingGstPercent: 5 };
  const percent = calculateInvoice({ ...source, discountMode: 'percent', discountValue: 10 });
  const fixed = calculateInvoice({ ...source, discountMode: 'amount', discountValue: 118 });
  assert.equal(percent.grandTotal, 1222);
  assert.equal(fixed.grandTotal, percent.grandTotal);
  assert.equal(percent.packagingTax, 2);
  assert.equal(percent.itemSubtotal + percent.shippingTaxable + percent.packagingTaxable + percent.totalGst, 1222);
  assert.match(calculateInvoice({ ...source, discountMode: 'percent', discountValue: 101 }).errors[0], /100%/);
});
