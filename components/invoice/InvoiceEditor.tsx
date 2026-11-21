"use client";
import {useEffect,useRef,useState} from "react";
import {invoiceCompletionIssues} from "@/lib/invoice-workflow";
import {InvoiceCustomerSearch} from "./InvoiceCustomerSearch";
import {InvoiceSection} from "./InvoiceSection";
import {invoiceSuggestionKey} from "@/lib/invoice-suggestions";
import {InvoiceItemSearch} from "./InvoiceItemSearch";
import type {InvoiceSuggestion} from "@/lib/invoice-suggestions";
import { Plus, Trash2 } from "lucide-react";
import type { InvoiceDocument, InvoiceItem } from "@/lib/invoice-document";

type Props = { document: InvoiceDocument; onChange: (document: InvoiceDocument) => void; suggestions?:InvoiceSuggestion[]; initialSection?:string };
const categories = [{ value: "perfume", label: "Perfume", name: "Perfume" }, { value: "sample", label: "Samples", name: "Fragrance samples" }, { value: "machine", label: "Machine", name: "Fragrance diffuser machine" }, { value: "oil", label: "Fragrance oil", name: "Fragrance oil" }, { value: "other", label: "Other", name: "" }] as const;
export function InvoiceEditor({ document: data, onChange, suggestions=[], initialSection="Items" }: Props) {
  const noGst=data.taxMode==="none";
  const root=useRef<HTMLDivElement>(null);
  const [editingItem,setEditingItem]=useState<string|null>(null);
  const [focusPath,setFocusPath]=useState<string|null>(null);
  const issues=data.lifecycle==='issued'?[]:invoiceCompletionIssues(data);
  const issueKey=JSON.stringify(issues);
  useEffect(()=>{
    const messages=new Map((JSON.parse(issueKey) as {path:string;message:string}[]).map(issue=>[issue.path,issue.message]));
    root.current?.querySelectorAll<HTMLElement>('[data-invoice-path]').forEach(field=>{
      const message=messages.get(field.dataset.invoicePath||'');
      field.setAttribute('aria-invalid',message?'true':'false');
      if(message)field.setAttribute('title',message);else field.removeAttribute('title');
      const label=field.closest('label');if(label){if(message)label.dataset.error=message;else delete label.dataset.error;}
    });
  },[issueKey,editingItem,data.items.length]);
  useEffect(() => {
    if (!focusPath) return;
    const field = root.current?.querySelector<HTMLElement>(`[data-invoice-path="${focusPath}"]`);
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    field?.focus({ preventScroll: mobile });
    field?.scrollIntoView({ block: mobile ? "nearest" : "center", behavior: mobile ? "instant" : "smooth" });
    const frame = requestAnimationFrame(() => setFocusPath(null));
    return () => cancelAnimationFrame(frame);
  }, [focusPath]);
  function fix(path:string){
    let section = "Tax & payment settings";
    if (path.startsWith("items.")) section = "Items";
    else if (["shippingFee", "shippingGstPercent", "packagingFee", "packagingGstPercent", "targetGrandTotal", "discountValue", "discountMode"].includes(path)) section = "Shipping & adjustments";
    else if (path.startsWith("buyer") || path.startsWith("shipping")) section = "Customer details";
    else if (path.startsWith("seller") && path !== "sellerStateCode") section = "Seller details";
    else if (path === "invoiceDate" || path === "invoiceNumber") section = "Invoice details";
    setActiveSection(section);if(path.startsWith('items.'))setEditingItem(data.items[Number(path.split('.')[1])]?.id||null);setFocusPath(path);
  }

  const [activeSection,setActiveSection]=useState<string|null>(initialSection);
  const allSuggestions=Array.from(new Map(suggestions.map(item=>[invoiceSuggestionKey(item.name,item.unit),item])).values());
  const change = (key: keyof InvoiceDocument, value: string | number) => onChange({ ...data, [key]: value, ...(key==="buyerName"&&value!==data.buyerName?{customerId:undefined}:{}) });
  function field(key: keyof InvoiceDocument, label: string, options: { area?: boolean; type?: string; placeholder?: string; wide?: boolean; blankZero?: boolean; max?: number } = {}) {
    const id = `invoice-${key}`;
    return <label key={key} htmlFor={id} className={`invoice-field ${options.wide ? "sm:col-span-2" : ""}`}><span>{label}</span>{options.area ? <textarea data-invoice-path={key} id={id} rows={3} value={String(data[key]??"")} placeholder={options.placeholder} onChange={e => change(key, e.target.value)} /> : <input data-invoice-path={key} inputMode={options.type === "number" || key === "targetGrandTotal" ? "decimal" : undefined} id={id} readOnly={key==="invoiceNumber"} type={options.type || "text"} value={String((options.blankZero ? data[key] || "" : data[key]) ?? "")} placeholder={options.placeholder} max={options.max} onChange={e => change(key, options.type === "number" ? Number(e.target.value) : e.target.value)} min={options.type === "number" ? 0 : undefined} step={options.type === "number" ? "0.01" : undefined} />}</label>;
  }
  const discountMode = data.discountMode ?? (data.targetGrandTotal ? "target" : "amount");

  function chargeTax(key: "shippingGstPercent" | "packagingGstPercent", label: string) {
    return <label className="invoice-field">
      <span>{label}</span>
      <input data-invoice-path={key} inputMode="decimal" type="number" min="0" max="100" step="0.01"
        value={data[key] ?? ""} placeholder="Enter reviewed rate"
        onChange={event => onChange({ ...data, [key]: event.target.value === "" ? null : Number(event.target.value) })} />
    </label>;
  }

  function updateItem(index: number, patch: Partial<InvoiceItem>) { onChange({ ...data, items: data.items.map((item, i) => i === index ? { ...item, ...patch } : item) }); }
  return <div ref={root} className="space-y-5">
    <div className="rounded-xl border border-white/10 p-3 text-xs"><p className="font-semibold">{issues.length?`${issues.length} details to finish before issuing`:'Ready to issue'}</p>{issues.length>0&&<details className="mt-2"><summary className="cursor-pointer text-red-300">Review required fields <span aria-hidden="true">●</span></summary>{issues.map(issue=><button key={issue.path} type="button" className="block py-2 text-left text-red-300 underline" onClick={()=>fix(issue.path)}>{issue.message}</button>)}</details>}</div>

    <InvoiceSection title="Invoice details" active={activeSection} onChange={setActiveSection}><div className="invoice-fields">{field("invoiceNumber", "Invoice number")}{field("invoiceDate", "Invoice date", { type: "date" })}<label className="invoice-field sm:col-span-2"><span>Payment status</span><select value={data.paymentStatus} onChange={e => change("paymentStatus", e.target.value)}><option>Unpaid</option><option>Partially Paid</option><option>Paid</option></select></label><label className="flex cursor-pointer items-center gap-3 text-sm text-white/75 sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-[#c4aeec]" checked={data.showPaymentStatus} onChange={e => onChange({ ...data, showPaymentStatus: e.target.checked })} />Show payment status on invoice</label></div></InvoiceSection>
    <InvoiceSection title="Tax & payment settings" active={activeSection} onChange={setActiveSection}><div className="invoice-fields"><label className="invoice-field"><span>Prices entered as</span><select data-invoice-path="priceMode" value={noGst?"none":data.priceMode||"inclusive"} onChange={e=>onChange({...data,...(e.target.value==="none"?{taxMode:"none" as const}:{priceMode:e.target.value as "inclusive"|"exclusive",taxMode:noGst?"auto":data.taxMode})})}><option value="inclusive">GST-inclusive</option><option value="exclusive">GST-exclusive</option><option value="none">No GST charged</option></select></label>{!noGst&&<><label className="invoice-field"><span>GST treatment</span><select data-invoice-path="taxMode" value={data.taxMode||"auto"} onChange={e=>change("taxMode",e.target.value)}><option value="auto">Auto from state codes</option><option value="intra">CGST + SGST</option><option value="inter">IGST</option><option value="none">No GST charged</option></select></label>{field("sellerStateCode","Seller state code",{placeholder:"09"})}{field("placeOfSupplyCode","Place of supply state code",{placeholder:"e.g. 09"})}{field("placeOfSupply","Place of supply state",{wide:true,placeholder:"e.g. Uttar Pradesh"})}</> }{field("amountReceived","Amount recorded received (₹)",{type:"number"})}<label className="flex items-center gap-2 text-sm text-white/70 sm:col-span-2"><input type="checkbox" checked={data.showPaymentAmounts??false} onChange={e=>onChange({...data,showPaymentAmounts:e.target.checked})}/>Show received amount and balance due</label></div></InvoiceSection>
    <InvoiceSection title="Customer details" active={activeSection} onChange={setActiveSection}>{data.customerId&&<div className="mb-4 text-xs text-white/60"><p>Directory customer: {data.buyerName}</p></div>}<div className="invoice-fields"><InvoiceCustomerSearch value={data.buyerName} onChange={name=>change("buyerName",name)} onSelect={customer=>onChange({...data,...customer})}/>{field("buyerAddress", "Billing address", { wide: true, area: true, placeholder: "Street, city, state and pincode" })}{field("buyerPhone", "Phone", { type: "tel" })}{field("buyerAlternativePhone", "Alternative phone (optional)", { type: "tel", placeholder: "Second contact number" })}{field("buyerEmail", "Email", { type: "email" })}{!noGst&&field("buyerGstin", "GSTIN / tax ID (optional)", { wide: true })}<label className="flex items-center gap-3 text-sm text-white/75 sm:col-span-2"><input type="checkbox" checked={data.separateShipping??false} onChange={e=>onChange({...data,separateShipping:e.target.checked})}/>Ship to a different address</label>{data.separateShipping&&<>{field("shippingName", "Shipping recipient", {wide:true})}{field("shippingAddress", "Shipping address", {wide:true,area:true,placeholder:"Street, city, state and pincode"})}{field("shippingPhone", "Shipping phone", {type:"tel"})}</>}</div></InvoiceSection>
    <InvoiceSection title="Items" active={activeSection} onChange={setActiveSection}>
      <div className="space-y-4">{data.items.map((item, index) => <div key={item.id} onFocusCapture={event=>{if((event.target as HTMLElement).closest(".invoice-fields"))setEditingItem(item.id);}} className="rounded-xl border border-white/10 bg-black/15 p-4"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-semibold text-white/50">ITEM {index + 1}</span><button type="button" disabled={data.items.length === 1} className="text-white/50 hover:text-red-300 disabled:opacity-20" aria-label={`Remove item ${index + 1}`} onClick={() => onChange({ ...data, items: data.items.filter((_, i) => i !== index) })}><Trash2 size={17} /></button></div>{editingItem!==item.id&&!!item.name.trim()&&!issues.some(issue=>issue.path.startsWith(`items.${index}.`))&&<button type="button" className="flex w-full items-center justify-between gap-3 text-left" onClick={()=>{setEditingItem(item.id);setFocusPath(`items.${index}.name`);}}><span className="min-w-0"><span className="block break-words font-medium">{item.name}</span><span className="text-xs text-white/50">{item.quantity} {item.unit} × ₹{item.price.toFixed(2)}</span></span><span className="shrink-0 text-right"><span className="block font-semibold">₹{(item.price*item.quantity).toFixed(2)}</span><span className="text-xs text-[#c4aeec]">Edit item</span></span></button>}<div hidden={editingItem!==item.id&&!!item.name.trim()&&!issues.some(issue=>issue.path.startsWith(`items.${index}.`))} className="invoice-fields"><InvoiceItemSearch suggestions={allSuggestions} value={item.name} path={`items.${index}.name`} onChange={name=>updateItem(index,{name})} onSelect={selected=>updateItem(index,{name:selected.name,category:selected.category,unit:selected.unit,price:selected.price===null?item.price:selected.priceMode&&selected.taxMode!=="none"&&!noGst&&selected.priceMode!==(data.priceMode||"inclusive")?Math.round((selected.priceMode==="exclusive"?selected.price*(1+(selected.gstPercent??18)/100):selected.price/(1+(selected.gstPercent??18)/100))*100)/100:selected.price,gstPercent:selected.gstPercent??18,hsnSac:selected.hsnSac})}/><label className="invoice-field"><span>Item type</span><select value={item.category} onChange={e => updateItem(index, { category: e.target.value as InvoiceItem["category"] })}>{categories.map(category => <option key={category.value} value={category.value}>{category.label}</option>)}</select></label><label className="invoice-field"><span>Unit</span><select value={item.unit} onChange={e => updateItem(index, { unit: e.target.value as InvoiceItem["unit"] })}>{["pcs", "set", "ml", "litre", "service"].map(unit => <option key={unit}>{unit}</option>)}</select></label><label className="invoice-field"><span>Quantity</span><input inputMode="decimal" type="number" min="0.01" step="0.01" data-invoice-path={`items.${index}.quantity`} value={item.quantity} onChange={e => updateItem(index, { quantity: Number(e.target.value) })} /></label><label className="invoice-field"><span>Unit price (₹{noGst?"":data.priceMode==="exclusive"?", excl. GST":", incl. GST"})</span><input inputMode="decimal" type="number" min="0" step="0.01" data-invoice-path={`items.${index}.price`} value={item.price} onChange={e => updateItem(index, { price: Number(e.target.value) })} /></label>{!noGst&&<><label className="invoice-field"><span>HSN / SAC</span><input data-invoice-path={`items.${index}.hsnSac`} value={item.hsnSac||""} placeholder="4, 6 or 8 digits" onChange={e=>updateItem(index,{hsnSac:e.target.value})}/></label><label className="invoice-field"><span>GST (%)</span><input inputMode="decimal" type="number" min="0" max="100" step="0.01" data-invoice-path={`items.${index}.gstPercent`} value={item.gstPercent} onChange={e => updateItem(index, { gstPercent: Number(e.target.value) })} /></label></>}<div className="self-end pb-3 text-right text-sm font-semibold">{editingItem===item.id&&!issues.some(issue=>issue.path.startsWith(`items.${index}.`))&&<button type="button" className="invoice-small-button mr-3" onClick={()=>setEditingItem(null)}>Done</button>}₹{(item.price * item.quantity).toFixed(2)}</div></div></div>)}</div>
      <button type="button" className="invoice-small-button mt-4 disabled:opacity-40" disabled={data.items.length>=100||data.items.some(item=>!item.name.trim()||!Number.isFinite(item.quantity)||item.quantity<=0||!Number.isFinite(item.price)||item.price<0)} onClick={()=>{const id=crypto.randomUUID();setEditingItem(id);onChange({...data,items:[...data.items,{id,name:"",category:"other",unit:"pcs",quantity:1,price:0,gstPercent:18}]});setFocusPath(`items.${data.items.length}.name`);}}><Plus size={14}/>Add another item</button>
    </InvoiceSection>
    <InvoiceSection title="Shipping & adjustments" active={activeSection} onChange={setActiveSection}>
      <div className="invoice-fields">
        {field("shippingFee", "Shipping cost (₹)", { type: "number", placeholder: "0", blankZero: true, max: 1000000 })}
        {field("packagingFee", "Packaging cost (₹)", { type: "number", placeholder: "0", blankZero: true, max: 1000000 })}
        {!noGst && (data.shippingFee > 0 || data.shippingGstPercent != null) && chargeTax("shippingGstPercent", "Shipping GST (%)")}
        {!noGst && ((data.packagingFee ?? 0) > 0 || data.packagingGstPercent != null) && chargeTax("packagingGstPercent", "Packaging GST (%)")}
        <label className="invoice-field"><span>Discount type</span>
          <select aria-label="Discount type" value={discountMode} data-invoice-path="discountMode" onChange={event => {
            const mode = event.target.value;
            if (mode === "amount" || mode === "percent" || mode === "target") {
              onChange({ ...data, targetGrandTotal: "", discountValue: undefined, discountMode: mode });
            }
          }}>
            <option value="amount">Fixed amount (₹)</option>
            <option value="percent">Percentage (%)</option>
            <option value="target">Target grand total</option>
          </select>
        </label>
        {discountMode === "target"
          ? field("targetGrandTotal", "Target grand total (₹)", { placeholder: "Optional" })
          : <label className="invoice-field"><span>{discountMode === "percent" ? "Discount (%)" : "Discount (₹)"}</span>
              <input type="number" inputMode="decimal" min="0" max={discountMode === "percent" ? 100 : undefined}
                step="0.01" data-invoice-path="discountValue" placeholder="0" value={data.discountValue ?? ""}
                onChange={event => onChange({ ...data, targetGrandTotal: "", discountMode,
                  discountValue: event.target.value === "" ? undefined : Number(event.target.value) })} />
            </label>}
        <p className="text-xs text-white/65 sm:col-span-2">Blank costs count as ₹0. Discounts apply to the item total including tax.</p>
      </div>
    </InvoiceSection>
    <InvoiceSection title="Seller details" active={activeSection} onChange={setActiveSection}><div className="invoice-fields mt-4">{field("sellerName", "Seller / business name", { wide: true })}{field("sellerAddress", "Seller address", { wide: true, area: true })}{field("sellerEmail", "Email", { type: "email" })}{field("sellerPhone", "Phone", { type: "tel" })}{!noGst&&field("sellerGstin", "GSTIN / tax ID", { wide: true })}</div></InvoiceSection>
    <InvoiceSection title="Notes, bank details & terms" active={activeSection} onChange={setActiveSection}><div className="invoice-fields mt-4">{field("notes", "Customer note", { area: true, wide: true })}{field("bankDetails", "Payment / bank details", { area: true, wide: true })}{field("terms", "Terms & conditions", { area: true, wide: true })}</div></InvoiceSection>
  </div>;
}
