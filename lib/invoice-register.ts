import { z } from "zod";
import { and, asc, desc, sql } from "drizzle-orm";
import { savedInvoices, invoiceCustomerLinks } from "@/db/schema";

export const registerQuerySchema = z.object({
  q: z.string().max(200).default(""), page: z.coerce.number().int().min(1).max(1000000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  state: z.enum(["all","draft","issued","cancelled"]).default("all"),
  status: z.enum(["All","Paid","Unpaid","Partially Paid"]).default("All"),
  unlinked:z.enum(["true"]).optional(),
  sort: z.enum(["updated","date","amount"]).default("updated"), customerId: z.string().uuid().optional(),
});
export function registerQuery(params: URLSearchParams) {
  const input = registerQuerySchema.parse(Object.fromEntries(params));
  const pattern = `%${input.q.trim().replace(/[\\%_]/g, value => `\\${value}`)}%`;
  const cancelled = sql`exists (select 1 from invoice_corrections c where c.invoice_id=${savedInvoices.id} and c.kind='cancel')`;
  const where = and(
    input.q.trim() ? sql`concat_ws(' ',${savedInvoices.title},${savedInvoices.document}->>'buyerName',${savedInvoices.document}->>'buyerEmail',${savedInvoices.document}->>'buyerPhone',${savedInvoices.document}->>'invoiceNumber',${savedInvoices.document}->>'invoiceDate',jsonb_path_query_array(${savedInvoices.document},'$.items[*].name')::text) ilike ${pattern}` : undefined,
    input.state === "cancelled" ? cancelled : input.state === "all" ? undefined : sql`coalesce(${savedInvoices.document}->>'lifecycle','draft')=${input.state} and not ${cancelled}`,
    input.status === "All" ? undefined : sql`${savedInvoices.document}->>'paymentStatus'=${input.status}`,
    input.unlinked ? sql`not exists(select 1 from ${invoiceCustomerLinks} where ${invoiceCustomerLinks.invoiceId}=${savedInvoices.id})` : undefined,
    input.customerId ? sql`exists(select 1 from ${invoiceCustomerLinks} where ${invoiceCustomerLinks.invoiceId}=${savedInvoices.id} and ${invoiceCustomerLinks.customerId}=${input.customerId})` : undefined,
  );
  // Mirror calculateInvoice in integer paise so amount sorting matches the displayed total.
  const doc = savedInvoices.document;
  const exclusive = sql`${doc}->>'priceMode' = 'exclusive' and coalesce(${doc}->>'taxMode', 'auto') <> 'none'`;
  const gross = (base: ReturnType<typeof sql>, rate: ReturnType<typeof sql>) =>
    sql`(${base} + case when ${exclusive} then round(${base} * ${rate} / 100) else 0 end)`;
  const itemGross = gross(sql`round((item->>'price')::numeric * (item->>'quantity')::numeric * 100)`, sql`(item->>'gstPercent')::numeric`);
  const shipping = gross(sql`round(coalesce((${doc}->>'shippingFee')::numeric, 0) * 100)`, sql`coalesce((${doc}->>'shippingGstPercent')::numeric, 0)`);
  const packaging = gross(sql`round(coalesce((${doc}->>'packagingFee')::numeric, 0) * 100)`, sql`coalesce((${doc}->>'packagingGstPercent')::numeric, 0)`);
  const value = sql`coalesce((${doc}->>'discountValue')::numeric, 0)`;
  const amount = sql<number>`(
    select (items + charges - least(items, greatest(0, case
      when ${doc}->>'discountMode' = 'percent' then round(items * ${value} / 100)
      when ${doc}->>'discountMode' = 'amount' then round(${value} * 100)
      when coalesce(${doc}->>'targetGrandTotal', '') <> '' then items + charges - round((${doc}->>'targetGrandTotal')::numeric * 100)
      else 0 end))) / 100
    from (select (select coalesce(sum(${itemGross}), 0) from jsonb_array_elements(${doc}->'items') item) as items,
      ${shipping} + ${packaging} as charges) invoice_amount
  )`;
  const order = input.sort === "amount" ? desc(amount) : input.sort === "date" ? desc(sql`${savedInvoices.document}->>'invoiceDate'`) : desc(savedInvoices.updatedAt);
  return { input, where, order: [order, asc(savedInvoices.id)], offset: (input.page-1)*input.pageSize };
}
