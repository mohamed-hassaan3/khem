-- 0120 — "Your privilege ends soon": one letter about three days before an
-- unused personal code expires (prompts/privilege-ending-reminder.md).
--
-- Personal codes are grants (`discount_grants`): the welcome code and the
-- Desk's private codes. A grant ends at the earlier of its own `expiresAt` and
-- its discount's `endsAt` (`least()` ignores a null, so either alone counts).
--
--   · "expiryReminderSentAt" — the claim, once per grant, made before the send.
--   · "unsubscribeToken"     — so a holder who is not on the Inner Circle can
--                              still stop the letters; following it suppresses
--                              the address, as a campaign unsubscribe does.
--
-- Who may be written to follows the owner's rule for reminders (0117): anyone
-- who has not said no — not suppressed, not off the Inner Circle.
--
-- Grants that already have less than 48 hours left when this ships are never
-- written to; nothing about an old grant is sent.
--
-- Safe to run twice.

alter table public.discount_grants
  add column if not exists "expiryReminderSentAt" timestamptz,
  add column if not exists "unsubscribeToken" text not null
    default replace(gen_random_uuid()::text, '-', '')
         || replace(gen_random_uuid()::text, '-', '');

create unique index if not exists discount_grants_unsubscribe_token_idx
  on public.discount_grants ("unsubscribeToken");

-- ── Can this grant still be used, and may its holder be written to? ──

create or replace function public.grant_expiry_eligible(grant_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.discount_grants g
      join public.discounts d on d.id = g."discountId"
     where g.id = grant_id
       and g."usedAt" is null
       and d."isActive"
       and (d."startsAt" is null or d."startsAt" <= now())
       and least(g."expiresAt", d."endsAt") is not null
       and least(g."expiresAt", d."endsAt") > now()
       and (
         d."totalUseLimit" is null
         or (select count(*) from public.discount_redemptions r
              where r."discountId" = d.id and r."releasedAt" is null) < d."totalUseLimit"
       )
       and not exists (
         select 1 from public.email_suppressions es where es.email = lower(g.email)
       )
       and not exists (
         select 1 from public."NewsletterSubscriber" s
          where s.status = 'UNSUBSCRIBED'
            and (lower(s.email) = lower(g.email)
                 or (g."clerkUserId" is not null and s."clerkUserId" = g."clerkUserId"))
       )
  );
$$;

-- ── Proposer ────────────────────────────────────────────────

create or replace function public.grants_awaiting_expiry_reminder(
  min_hours int default 48,
  max_hours int default 72,
  max_rows  int default 40
)
returns setof text
language sql
security definer
set search_path = public
as $$
  select g.id
    from public.discount_grants g
    join public.discounts d on d.id = g."discountId"
   where g."expiryReminderSentAt" is null
     and g."usedAt" is null
     and least(g."expiresAt", d."endsAt") >= now() + make_interval(hours => greatest(min_hours, 1))
     and least(g."expiresAt", d."endsAt") <= now() + make_interval(hours => greatest(max_hours, min_hours, 1))
     and public.grant_expiry_eligible(g.id)
   order by least(g."expiresAt", d."endsAt")
   limit greatest(max_rows, 0);
$$;

-- ── Claim ───────────────────────────────────────────────────

create or replace function public.mark_grant_expiry_reminded(grant_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claimed int;
begin
  update public.discount_grants
     set "expiryReminderSentAt" = now()
   where id = grant_id
     and "expiryReminderSentAt" is null
     and public.grant_expiry_eligible(grant_id);

  get diagnostics v_claimed = row_count;
  return v_claimed = 1;
end;
$$;

-- ── What the letter needs ───────────────────────────────────
--
-- Language: the holder's Inner Circle row, else their latest order, else
-- English. First name: their account, when the grant is tied to one.
create or replace function public.grant_expiry_recipient(grant_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
           'email',               g.email,
           'firstName',           (select u."firstName" from public."User" u
                                    where (g."clerkUserId" is not null and u."clerkId" = g."clerkUserId")
                                       or lower(u.email) = lower(g.email)
                                    order by (u."clerkId" = g."clerkUserId") desc nulls last
                                    limit 1),
           'locale',              coalesce(
                                    (select s.locale from public."NewsletterSubscriber" s
                                      where lower(s.email) = lower(g.email)
                                      order by s."updatedAt" desc limit 1),
                                    (select o.locale from public."Order" o
                                      where lower(o."customerEmail") = lower(g.email)
                                      order by o."placedAt" desc limit 1),
                                    'en'),
           'code',                d.code,
           'kind',                d.kind,
           'value',               d.value,
           'minimumOrderInCents', d."minimumOrderInCents",
           'appliesToAll',        d."appliesTo" = 'ALL',
           'endsAt',              least(g."expiresAt", d."endsAt"),
           'unsubscribeToken',    g."unsubscribeToken"
         )
    from public.discount_grants g
    join public.discounts d on d.id = g."discountId"
   where g.id = grant_id;
$$;

-- ── Following the link in the letter ────────────────────────
--
-- Same shape as the other unsubscribe functions: `{ found, alreadyOff, email }`.
create or replace function public.unsubscribe_by_grant_token(token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email   text;
  v_clerk   text;
  v_already boolean;
begin
  select lower(g.email), g."clerkUserId"
    into v_email, v_clerk
    from public.discount_grants g
   where g."unsubscribeToken" = token;

  if v_email is null then
    return jsonb_build_object('found', false);
  end if;

  select exists (select 1 from public.email_suppressions where email = v_email) into v_already;

  insert into public.email_suppressions (email, reason)
  values (v_email, 'UNSUBSCRIBED')
  on conflict (email) do nothing;

  update public."NewsletterSubscriber"
     set status           = 'UNSUBSCRIBED',
         "unsubscribedAt" = coalesce("unsubscribedAt", now()),
         "updatedAt"      = now()
   where (lower(email) = v_email or (v_clerk is not null and "clerkUserId" = v_clerk))
     and status <> 'UNSUBSCRIBED';

  return jsonb_build_object('found', true, 'alreadyOff', v_already, 'email', v_email);
end;
$$;

revoke all on function public.grant_expiry_eligible(text)                  from public, anon, authenticated;
revoke all on function public.grants_awaiting_expiry_reminder(int, int, int) from public, anon, authenticated;
revoke all on function public.mark_grant_expiry_reminded(text)             from public, anon, authenticated;
revoke all on function public.grant_expiry_recipient(text)                 from public, anon, authenticated;
revoke all on function public.unsubscribe_by_grant_token(text)             from public, anon, authenticated;

notify pgrst, 'reload schema';
