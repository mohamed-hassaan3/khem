-- 0114 — "Payment not completed": one letter to a customer whose card payment
-- never went through (prompts/payment-and-bag-reminders.md, part 1).
--
-- Until now a card order nobody paid for was cancelled and restocked by
-- `expire_unpaid_orders()` after thirty minutes, and the customer heard
-- nothing. This file gives that moment a mark the mailer can find:
--
--   1. "Order"."holdExpiredAt" — stamped by `expire_unpaid_orders()` when it
--      cancels an order. It is the only way to tell "cancelled because nobody
--      paid" from "cancelled by the desk", and only the first is written to.
--   2. "Order"."paymentReminderSentAt" — the claim, as `feedbackRequestedAt` is
--      for the feedback letter (0022): stamped before the send, by exactly one
--      caller.
--   3. `orders_awaiting_payment_reminder()` proposes, and
--      `mark_payment_reminder_sent()` decides.
--
-- Orders cancelled before this file ran have no `holdExpiredAt`, so switching
-- this on never mails anybody about an old order.
--
-- Safe to run twice.

alter table public."Order"
  add column if not exists "holdExpiredAt"         timestamptz,
  add column if not exists "paymentReminderSentAt" timestamptz;

create index if not exists order_awaiting_payment_reminder_idx
  on public."Order" ("holdExpiredAt")
  where "holdExpiredAt" is not null and "paymentReminderSentAt" is null;

-- ── expire_unpaid_orders ────────────────────────────────────
--
-- Unchanged from 0051 except for the stamp. Still called by the sweep cron and
-- by `sweepStaleHolds()` before every checkout, which is why the letter is not
-- sent from here: this function must stay fast and must never mail.
create or replace function public.expire_unpaid_orders(older_than_minutes int)
returns setof text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
begin
  for v_order in
    select id, "orderNumber"
      from public."Order"
     where status = 'PROCESSING'
       and "paymentStatus" = 'UNPAID'
       and "paymentMethod" = 'CARD'
       and "placedAt" < now() - make_interval(mins => older_than_minutes)
  loop
    perform public.set_order_status(v_order.id, 'CANCELLED');

    update public."Order"
       set "holdExpiredAt" = now()
     where id = v_order.id
       and "holdExpiredAt" is null;

    return next v_order."orderNumber";
  end loop;
end;
$$;

-- ── orders_awaiting_payment_reminder ────────────────────────
--
-- Ids of orders the house cancelled because the card payment never arrived,
-- not yet written to, still unpaid, and expired within `within_hours`.
--
-- Skipped when the same address has placed another order since that is not
-- itself cancelled: somebody who already paid, chose cash, or is paying right
-- now must not be told their selection is waiting.
--
-- Bounded on the far side so a backlog (the mailer switched off for a day)
-- never sends a letter about a bag somebody has long since moved on from.
create or replace function public.orders_awaiting_payment_reminder(
  within_hours int default 6,
  max_rows     int default 40
)
returns setof text
language sql
security definer
set search_path = public
as $$
  select o.id
    from public."Order" o
   where o."holdExpiredAt" is not null
     and o."paymentReminderSentAt" is null
     and o."holdExpiredAt" >= now() - make_interval(hours => greatest(within_hours, 1))
     and o.status = 'CANCELLED'
     and o."paymentStatus" = 'UNPAID'
     and o."customerEmail" is not null
     and not exists (
       select 1
         from public."Order" later
        where later.id <> o.id
          and lower(later."customerEmail") = lower(o."customerEmail")
          and later."placedAt" > o."placedAt"
          and later.status <> 'CANCELLED'
     )
   order by o."holdExpiredAt"
   limit greatest(max_rows, 0);
$$;

-- ── mark_payment_reminder_sent ──────────────────────────────
--
-- Claim one order. `true` means this caller claimed it and may send. Made
-- before the letter goes out, for the reason 0022 gives: a lost letter is
-- invisible, a duplicate is not.
create or replace function public.mark_payment_reminder_sent(order_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claimed int;
begin
  update public."Order"
     set "paymentReminderSentAt" = now(),
         "updatedAt"             = now()
   where id = order_id
     and "holdExpiredAt" is not null
     and "paymentReminderSentAt" is null
     and "paymentStatus" = 'UNPAID';

  get diagnostics v_claimed = row_count;

  return v_claimed = 1;
end;
$$;

-- ── Privileges ──────────────────────────────────────────────

revoke all on function public.expire_unpaid_orders(int)
  from public, anon, authenticated;
revoke all on function public.orders_awaiting_payment_reminder(int, int)
  from public, anon, authenticated;
revoke all on function public.mark_payment_reminder_sent(text)
  from public, anon, authenticated;

notify pgrst, 'reload schema';
