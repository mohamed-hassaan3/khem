-- KHEM — online payments through Paymob (prompts/paymob-payments.md, approved
-- 2026-12-08). Replaces Stripe, which was built but never switched on.
--
-- 1. "Order" gains the Paymob references and a test flag.
-- 2. "PaymobCallbackEvent": the ledger that makes the callback idempotent per
--    Paymob transaction, on the pattern of 0054's "StripeWebhookEvent".
-- 3. settle_order_payment_paymob(): UNPAID → PAID exactly once per order, with
--    the side effects money earns (Discovery credits, points) — the 0059 body of
--    settle_order_payment() with Paymob's reference instead of Stripe's.
--
-- Additive and idempotent. Nothing Stripe-related is dropped: the columns and
-- the ledger stay readable as history and can go in a later migration. Old code
-- ignores the new columns, so this can be applied before the code is deployed.
--
-- The new "Order" columns are read and written with the server key only (the
-- table grants nothing to anon/authenticated columns-wise), so no re-grant is
-- needed. They are not API-visible to the storefront key, but run
-- `notify pgrst, 'reload schema';` afterwards anyway (supabase/README.md) so
-- PostgREST sees the new table and function at once.

-- 1. "Order" ----------------------------------------------------------------------

alter table public."Order"
  -- 'PAYMOB' for orders paid online from now on; null for cash and for history.
  add column if not exists "paymentProvider"     text,
  -- The intention created for the latest payment attempt (Paymob's `id`).
  add column if not exists "paymobIntentionId"   text,
  -- Paymob's order id for that intention (`intention_order_id` / `obj.order.id`).
  add column if not exists "paymobOrderId"       text,
  -- The transaction that paid the order. Unique: one transaction pays one order.
  add column if not exists "paymobTransactionId" text,
  -- True when the order was placed against Paymob *test* keys (admin sandbox).
  -- Finance excludes these; they are never real money.
  add column if not exists "paymentTest"         boolean not null default false;

create unique index if not exists order_paymob_transaction_key
  on public."Order" ("paymobTransactionId")
  where "paymobTransactionId" is not null;

create index if not exists order_paymob_order_idx
  on public."Order" ("paymobOrderId")
  where "paymobOrderId" is not null;

-- 2. "PaymobCallbackEvent" ---------------------------------------------------------
--
-- One row per Paymob transaction callback that was *handled*. The key is
-- Paymob's transaction id (`obj.id`) plus a kind, because one transaction can
-- legitimately produce more than one meaningful callback — the payment, and later
-- its refund or void — and each must be handled once.

create table if not exists public."PaymobCallbackEvent" (
  "transactionId" text not null,
  -- 'payment' | 'refund' | 'void' | 'failed' | 'pending' — text, not an enum,
  -- for the reason 0054 gives: a provider's vocabulary grows on its schedule.
  kind            text not null,
  "orderId"       text references public."Order"(id) on delete set null,
  "receivedAt"    timestamptz not null default now(),
  primary key ("transactionId", kind)
);

create index if not exists paymob_event_order_idx
  on public."PaymobCallbackEvent" ("orderId", "receivedAt" desc);

alter table public."PaymobCallbackEvent" enable row level security;
revoke all on public."PaymobCallbackEvent" from public, anon, authenticated;

-- Returns true when this call recorded the event, false when it was already
-- there. `on conflict do nothing` + `found`, never select-then-insert: two
-- concurrent deliveries must not both pass. The order id is checked rather than
-- allowed to raise, exactly as record_stripe_event() does it.
create or replace function public.record_paymob_event(
  transaction_id text,
  event_kind     text,
  order_id       text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id text;
begin
  if transaction_id is null or transaction_id = '' then
    raise exception 'A Paymob event must have a transaction id.'
      using errcode = 'null_value_not_allowed';
  end if;

  select o.id into v_order_id from public."Order" o where o.id = order_id;

  insert into public."PaymobCallbackEvent" ("transactionId", kind, "orderId")
  values (transaction_id, coalesce(event_kind, 'unknown'), v_order_id)
  on conflict ("transactionId", kind) do nothing;

  return found;
end;
$$;

-- Withdraw a claim whose handler then failed, so Paymob's retry is treated as a
-- first delivery (0054's "a row means handled, not seen").
create or replace function public.forget_paymob_event(
  transaction_id text,
  event_kind     text
)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public."PaymobCallbackEvent"
   where "transactionId" = transaction_id and kind = event_kind;
$$;

-- 3. settle_order_payment_paymob ----------------------------------------------------
--
-- 0059's settle_order_payment(), with Paymob's references. Row-locked; returns
-- true exactly once per order, and that boolean gates the customer's email.

create or replace function public.settle_order_payment_paymob(
  order_id        text,
  transaction_id  text,
  paymob_order_id text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment public."PaymentStatus";
begin
  select "paymentStatus"
    into v_payment
    from public."Order"
   where id = order_id
     for update;

  if not found then
    raise exception 'No order with the id %.', order_id
      using errcode = 'foreign_key_violation';
  end if;

  if v_payment = 'PAID' then
    return false;
  end if;

  update public."Order"
     set "paymentStatus"       = 'PAID',
         "paidAt"              = now(),
         "paymentProvider"     = 'PAYMOB',
         "paymobTransactionId" = transaction_id,
         "paymobOrderId"       = coalesce(paymob_order_id, "paymobOrderId"),
         "updatedAt"           = now()
   where id = order_id;

  -- Money is real, so any Discovery Set on this order has earned its credit.
  perform public.issue_discovery_credits(order_id);

  -- And the order has earned its points, on what was actually paid.
  perform public.award_purchase_points(order_id);

  return true;
end;
$$;

-- Privileges -------------------------------------------------------------------------
-- security definer functions are write paths: callable by the server key only.

revoke all on function public.record_paymob_event(text, text, text)
  from public, anon, authenticated;
revoke all on function public.forget_paymob_event(text, text)
  from public, anon, authenticated;
revoke all on function public.settle_order_payment_paymob(text, text, text)
  from public, anon, authenticated;

-- Verify after applying (read-only):
--
--   select column_name from information_schema.columns
--    where table_name = 'Order'
--      and (column_name like 'paymob%' or column_name in ('paymentProvider', 'paymentTest'));
--   -- → 5 rows
--   select proname from pg_proc where proname in
--     ('record_paymob_event','forget_paymob_event','settle_order_payment_paymob');   -- → 3 rows
--
-- Then: notify pgrst, 'reload schema';
