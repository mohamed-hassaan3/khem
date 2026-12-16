-- 0109 — Money reports count real orders only (2026-12-16,
-- prompts/admin-website-redesign.md "Orders: launch mark").
--
-- Two things kept orders that are not real money inside Sales, Finance, Today
-- and Items sold:
--
--  1. Sandbox payments. `"Order"."paymentTest"` (0088) marks an order paid with
--     Paymob *test* keys, and 0088's comment says Finance excludes them — but no
--     report ever read the column. After launch, every admin sandbox test would
--     have been counted as revenue.
--  2. Orders before launch. The owner chooses the first real order in Finance
--     (`"BoutiqueSetting"."reportsFromOrderId"`). Every money report then counts
--     from that order's `placedAt` on. Empty means "count every order", which is
--     exactly what the reports did before this file. The owner sets it, and can
--     move it, because more testing may happen before the real first order.
--
-- One rule, `order_counts_in_reports()`, applied in the four places every money
-- screen reads: the `"SalesLedgerRow"` view (Finance, Sales, Items sold),
-- the `"DailySales"` view (Today), `product_sales()` and `channel_split()`.
-- Orders, the customer's own history, stock and loyalty are untouched — a test
-- or pre-launch order is still an order; it simply is not revenue.
--
-- And the order-number counter starts again so the next order is …-1003: the
-- three real orders cancelled before launch are 1000–1002 in spirit and keep
-- their printed numbers (1142, 1152, 1209). Paymob never sees order numbers
-- (it is sent the order id), so a number used by a deleted test order is safe
-- to use again. The year in the number is already the order's own year.

alter table public."BoutiqueSetting"
  add column if not exists "reportsFromOrderId" text
    references public."Order"(id) on delete set null;

comment on column public."BoutiqueSetting"."reportsFromOrderId" is
  'First real order. Money reports count orders placed at or after it; null counts every order. Set in Desk → Finance.';

create or replace function public.reports_start_at()
returns timestamptz
language sql
stable
security definer
set search_path = public
as $$
  select o."placedAt"
    from public."BoutiqueSetting" b
    join public."Order" o on o.id = b."reportsFromOrderId"
   order by b."updatedAt" desc nulls last
   limit 1;
$$;

create or replace function public.order_counts_in_reports(p_payment_test boolean, p_placed_at timestamptz)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not coalesce(p_payment_test, false)
     and (public.reports_start_at() is null or p_placed_at >= public.reports_start_at());
$$;

revoke all on function public.reports_start_at() from public, anon, authenticated;
revoke all on function public.order_counts_in_reports(boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.reports_start_at() to service_role;
grant execute on function public.order_counts_in_reports(boolean, timestamptz) to service_role;

-- Same columns, same order as the live view; only the WHERE is new.
create or replace view public."SalesLedgerRow"
with (security_invoker = on) as
 SELECT l.id,
    l."orderId",
    l."orderItemId",
    l."orderNumber",
    l.channel,
    l."soldAt",
    l."productSlug",
    l."productName",
    l.sku,
    l."collectionSlug",
    l."collectionName",
    l.quantity,
    l."originalUnitPriceInCents",
    l."originalLineTotalInCents",
    l."promotionDiscountInCents",
    l."offerDiscountInCents",
    l."couponDiscountInCents",
    l."pointsDiscountInCents",
    l."creditDiscountInCents",
    l."totalDiscountInCents",
    l."paidInCents",
    l."freeUnits",
    l."isFree",
    l."discountSources",
    l."promotionId",
    l."offerId",
    l."offerLabel",
    l."discountId",
    l."discountCode",
    l."creditId",
    l."unitCostInCents",
    l."totalCostInCents",
    l."grossProfitInCents",
    o.status AS "orderStatus",
    o."paymentStatus",
    o."customerName",
        CASE
            WHEN o.status = 'CANCELLED'::"OrderStatus" THEN 'CANCELLED'::text
            WHEN o.status = 'REFUNDED'::"OrderStatus" OR o."paymentStatus" = 'REFUNDED'::"PaymentStatus" THEN 'REFUNDED'::text
            WHEN o."paymentStatus" = 'PAID'::"PaymentStatus" THEN 'PAID'::text
            ELSE 'SOLD'::text
        END AS "saleStatus",
    (o.status <> ALL (ARRAY['CANCELLED'::"OrderStatus", 'REFUNDED'::"OrderStatus"])) AND o."paymentStatus" <> 'REFUNDED'::"PaymentStatus" AS "countsAsRevenue"
   FROM order_item_sales_ledger l
     JOIN "Order" o ON o.id = l."orderId"
  WHERE public.order_counts_in_reports(o."paymentTest", o."placedAt");

create or replace view public."DailySales"
with (security_invoker = on) as
 SELECT (o."placedAt" AT TIME ZONE 'Africa/Cairo'::text)::date AS day,
    o.channel,
    count(DISTINCT o.id)::integer AS "orderCount",
    COALESCE(sum(i.quantity), 0::bigint)::integer AS units,
    COALESCE(sum(i.quantity * i."priceInCents"), 0::bigint) AS "revenueInCents"
   FROM "Order" o
     JOIN "OrderItem" i ON i."orderId" = o.id
  WHERE (o.status <> ALL (ARRAY['CANCELLED'::"OrderStatus", 'REFUNDED'::"OrderStatus"]))
    AND public.order_counts_in_reports(o."paymentTest", o."placedAt")
  GROUP BY ((o."placedAt" AT TIME ZONE 'Africa/Cairo'::text)::date), o.channel;

CREATE OR REPLACE FUNCTION public.product_sales(days integer, row_limit integer DEFAULT 8)
 RETURNS TABLE("productSlug" text, "productName" text, units integer, "revenueInCents" bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    i."productSlug",
    max(i."productName"),
    sum(i.quantity)::int,
    sum(i.quantity * i."priceInCents")::bigint
  from public."OrderItem" i
  join public."Order" o on o.id = i."orderId"
  where o.status not in ('CANCELLED', 'REFUNDED')
    and public.order_counts_in_reports(o."paymentTest", o."placedAt")
    and o."placedAt" >= ((((now() at time zone 'Africa/Cairo')::date - (greatest(days, 1) - 1))::timestamp at time zone 'Africa/Cairo'))
  group by i."productSlug"
  order by 4 desc
  limit greatest(row_limit, 1);
$function$;

CREATE OR REPLACE FUNCTION public.channel_split(days integer)
 RETURNS TABLE(channel text, "orderCount" integer, "revenueInCents" bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    o.channel::text,
    count(distinct o.id)::int,
    coalesce(sum(i.quantity * i."priceInCents"), 0)::bigint
  from public."Order" o
  join public."OrderItem" i on i."orderId" = o.id
  where o.status not in ('CANCELLED', 'REFUNDED')
    and public.order_counts_in_reports(o."paymentTest", o."placedAt")
    and o."placedAt" >= ((((now() at time zone 'Africa/Cairo')::date - (greatest(days, 1) - 1))::timestamp at time zone 'Africa/Cairo'))
  group by o.channel;
$function$;

-- The counter: the next order number ends in 1003. Not transactional in
-- Postgres (a sequence change survives a rollback), so it moves only from the
-- exact value it had when this file was written (1209, the last test order).
-- Re-running the file, or running it after any new order, changes nothing.
do $$
begin
  if (select last_value from public.order_number_seq) = 1209 then
    perform setval('public.order_number_seq', 1002, true);
  else
    raise notice 'order_number_seq left as is (not at 1209)';
  end if;
end $$;

-- Verify:
--   select public.reports_start_at();                       -- null until set in Finance
--   select count(*) from public."SalesLedgerRow";            -- unchanged while null
--   select last_value, is_called from public.order_number_seq;  -- 1002, true → next 1003
-- Then: notify pgrst, 'reload schema';
