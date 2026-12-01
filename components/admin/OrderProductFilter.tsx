"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
export default function OrderProductFilter({ products }: { products: {id:string;name:string}[] }) {
  const router=useRouter(),params=useSearchParams();const [pending,startTransition]=useTransition();
  const options=[{id:"hume-discovery-set",name:"Discovery Set"},...products.filter(p=>p.id!=="hume-discovery-set")];
  return <div className="flex items-center gap-3"><label htmlFor="order-product-filter" className="text-xs text-white/60">Product</label><select id="order-product-filter" value={params.get("product")||""} disabled={pending} onChange={e=>{const next=new URLSearchParams(params.toString());if(e.target.value)next.set("product",e.target.value);else next.delete("product");startTransition(()=>router.push(`/admin/orders?${next}`));}} className="h-10 min-w-0 max-w-full rounded-xl border border-white/15 bg-[#171717] px-3 text-xs text-white disabled:opacity-50"><option value="">All products</option>{options.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>{pending&&<span role="status" className="text-xs text-white/40">Loading…</span>}</div>;
}
