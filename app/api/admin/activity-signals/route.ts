import {NextRequest,NextResponse} from 'next/server';
import {db} from '@/db';
import {sql} from 'drizzle-orm';
import {requireAdminToken} from '@/lib/admin-auth';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
const denied=requireAdminToken(request);if(denied)return denied;
const now=new Date();const today=new Date(now.toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'})+'T00:00:00+05:30');
function since(key:string){const v=request.nextUrl.searchParams.get(key);const d=v?new Date(v):today;return Number.isFinite(d.getTime())&&d<=now?d.toISOString():today.toISOString();}
try{
const rows=await db.execute(sql`select
(select count(*)::int from orders where created_at > ${since('orders')}::timestamp) as orders,
(select count(*)::int from orders where updated_at > ${since('updates')}::timestamp and updated_at > created_at) as updates,
(select count(*)::int from reviews where created_at > ${since('reviews')}::timestamp and lower(title) not like 'response:%' and lower(title) not in ('question','response') and lower(coalesce(reviewer_language,'')) not in ('question','response')) as reviews,
(select count(*)::int from orders where status in ('delivered','complete') and delivered_at >= ${today.toISOString()}::timestamp) as delivered,
(select count(*)::int from orders where status in ('delivered','complete') and delivered_at >= ${today.toISOString()}::timestamp and delivered_at > ${since('tracking')}::timestamp) as tracking`);
return NextResponse.json({...rows[0],asOf:now.toISOString()},{headers:{'Cache-Control':'no-store'}});
}catch{return NextResponse.json({error:'Activity unavailable'},{status:503});}
}
