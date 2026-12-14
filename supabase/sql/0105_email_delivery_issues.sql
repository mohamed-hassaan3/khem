-- KHEM — email delivery issues: what Resend could not deliver, per address
-- (prompts/email-delivery-alerts.md, approved by the owner 2026-12-14).
--
-- Resend accepts a message and only later learns that it bounced, was
-- suppressed (the address is on Resend's suppression list), was reported as
-- spam, or failed. Until now the site never heard about it: the admin said
-- "Sent" for four invitations that Resend had suppressed. Resend's signed
-- webhook (`/api/webhooks/resend`) now reports those events here.
--
--   1. "EmailDeliveryIssue" — one row per address (lowercased). `kind` is the
--      current problem, or null once it has cleared (a later delivery, or the
--      address taken off Resend's suppression list). The row is kept when it
--      clears, so `lastEventAt` still orders events: a retried or late older
--      event can never bring back a problem a newer one cleared.
--
--   2. record_email_delivery_event() — the only writer. Newer wins.
--
-- No personal content: an address, Resend's short reason code, the subject of
-- KHEM's own email and Resend's message id. RLS on, no policies, nothing granted
-- to the public roles — only the service role reaches it.
--
-- Apply by hand in the Supabase SQL Editor, then run:
--   notify pgrst, 'reload schema';

-- ── table ───────────────────────────────────────────────────

create table if not exists public."EmailDeliveryIssue" (
  email          text primary key
                   check (email = lower(btrim(email)) and length(email) between 3 and 320),
  kind           text
                   check (kind in ('bounced', 'suppressed', 'complained', 'failed')),
  reason         text check (reason is null or length(reason) <= 200),
  subject        text check (subject is null or length(subject) <= 150),
  "resendEmailId" text check ("resendEmailId" is null or length("resendEmailId") <= 100),
  "lastEventAt"  timestamptz not null,
  "updatedAt"    timestamptz not null default now()
);

create index if not exists "EmailDeliveryIssue_open_idx"
  on public."EmailDeliveryIssue" ("lastEventAt" desc)
  where kind is not null;

alter table public."EmailDeliveryIssue" enable row level security;
revoke all on public."EmailDeliveryIssue" from public, anon, authenticated;

-- ── record_email_delivery_event ─────────────────────────────
--
-- `event_kind` null clears the address's problem. Returns:
--   'recorded' — a problem was stored
--   'cleared'  — a stored problem was cleared
--   'stale'    — an older event than the one already applied; nothing changed
--   'noop'     — a clearing event for an address with no record; nothing stored

create or replace function public.record_email_delivery_event(
  p_email           text,
  p_kind            text,
  p_reason          text,
  p_subject         text,
  p_resend_email_id text,
  p_occurred_at     timestamptz
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(btrim(p_email));
  v_last  timestamptz;
  v_kind  text;
begin
  if v_email is null or length(v_email) < 3 or position('@' in v_email) = 0 then
    raise exception 'Not an email address.' using errcode = 'check_violation';
  end if;
  if p_kind is not null and p_kind not in ('bounced', 'suppressed', 'complained', 'failed') then
    raise exception 'Unknown delivery issue %.', p_kind using errcode = 'check_violation';
  end if;
  if p_occurred_at is null then
    raise exception 'An event time is required.' using errcode = 'check_violation';
  end if;

  select "lastEventAt", kind into v_last, v_kind
    from public."EmailDeliveryIssue"
   where email = v_email
     for update;

  if not found then
    -- A clean delivery to an address with no history needs no row.
    if p_kind is null then
      return 'noop';
    end if;
    insert into public."EmailDeliveryIssue"
      (email, kind, reason, subject, "resendEmailId", "lastEventAt")
    values
      (v_email, p_kind, left(p_reason, 200), left(p_subject, 150),
       left(p_resend_email_id, 100), p_occurred_at)
    on conflict (email) do nothing;
    return 'recorded';
  end if;

  if p_occurred_at < v_last then
    return 'stale';
  end if;

  if p_kind is null then
    update public."EmailDeliveryIssue"
       set kind = null, reason = null, "lastEventAt" = p_occurred_at, "updatedAt" = now()
     where email = v_email;
    return case when v_kind is null then 'noop' else 'cleared' end;
  end if;

  update public."EmailDeliveryIssue"
     set kind = p_kind,
         reason = left(p_reason, 200),
         subject = left(p_subject, 150),
         "resendEmailId" = left(p_resend_email_id, 100),
         "lastEventAt" = p_occurred_at,
         "updatedAt" = now()
   where email = v_email;
  return 'recorded';
end;
$$;

revoke all on function public.record_email_delivery_event(text, text, text, text, text, timestamptz)
  from public, anon, authenticated;

-- ── verify (run after applying) ─────────────────────────────
--
-- select count(*) as tables from information_schema.tables
--  where table_schema = 'public' and table_name = 'EmailDeliveryIssue';          -- 1
-- select count(*) as functions from pg_proc
--  where proname = 'record_email_delivery_event';                                -- 1
-- select relrowsecurity from pg_class where relname = 'EmailDeliveryIssue';       -- true
