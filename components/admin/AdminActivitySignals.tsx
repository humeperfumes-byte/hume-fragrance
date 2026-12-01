"use client";
import {useEffect,useState} from 'react';
type Signals={orders:number;updates:number;reviews:number;tracking:number;delivered:number;asOf:string};
export function useAdminActivitySignals(){
const [data,setData]=useState<Signals|null>(null),[seen,setSeen]=useState<Record<string,string>>(()=>{try{return typeof window === 'undefined'?{}:JSON.parse(localStorage.getItem('hume_admin_seen_v1')||'{}');}catch{return {};}});
useEffect(()=>{const controller=new AbortController();async function poll(){if(document.hidden)return;try{const response=await fetch('/api/admin/activity-signals?'+new URLSearchParams(seen),{cache:'no-store',signal:controller.signal});if(response.ok)setData(await response.json());}catch{}}void poll();const timer=setInterval(poll,60000);window.addEventListener('focus',poll);return()=>{controller.abort();clearInterval(timer);window.removeEventListener('focus',poll);};},[seen]);
function markSeen(path:string){if(!data)return;const keys=path==='/admin/orders'?['orders','updates']:path==='/admin/tracking'?['tracking']:path==='/admin/reviews'?['reviews']:[];if(!keys.length)return;const next={...seen};keys.forEach(k=>next[k]=data.asOf);setSeen(next);try{localStorage.setItem('hume_admin_seen_v1',JSON.stringify(next));}catch{}setData({...data,...Object.fromEntries(keys.map(k=>[k,0]))});}
return {data,markSeen};
}
export type AdminActivity = ReturnType<typeof useAdminActivitySignals>;
