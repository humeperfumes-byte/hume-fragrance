import type postgres from "postgres";
import type { DeliveryOrder, DeliverySyncStore } from "./delivery-sync";
export function deliverySyncStore(client: postgres.Sql): DeliverySyncStore {
  return {
    async list(after, limit) {
      return client.unsafe<DeliveryOrder[]>(`select id, status, fulfillment_carrier as carrier, tracking_number as awb, updated_at::text as "updatedAt"
        from orders where id > $1 and status in ('packed','shipped')
        and fulfillment_carrier in ('delhivery','shiprocket') and nullif(trim(tracking_number),'') is not null
        order by id limit $2`, [after, limit]);
    },
    async markDelivered(order, checkedAt) {
      // The conditional update and audit commit together. No payment, stock, reward or notification functions run.
      return client.begin(async tx => {
        const changed = await tx.unsafe(`update orders set status='delivered', delivered_at=coalesce(delivered_at,$5::timestamp),
          tracking_status='delivered', tracking_last_checked_at=$5::timestamp, updated_at=$5::timestamp
          where id=$1 and status=$2 and status in ('packed','shipped') and fulfillment_carrier=$3 and tracking_number=$4
          and updated_at::text=$6 returning id`, [order.id, order.status, order.carrier, order.awb, checkedAt.toISOString(), order.updatedAt]);
        if (!changed.length) return false;
        await tx.unsafe(`insert into order_edit_audits (id,order_id,change_type,reason,actor,before_snapshot,after_snapshot)
          values ($1,$2,'status','Delivery confirmed by assigned carrier API','delivery-sync',$3::jsonb,$4::jsonb)`,
          [`order-audit-${crypto.randomUUID()}`, order.id, JSON.stringify({ status: order.status }), JSON.stringify({ status: 'delivered', carrier: order.carrier, confirmedAt: checkedAt.toISOString() })]);
        return true;
      });
    },
  };
}
