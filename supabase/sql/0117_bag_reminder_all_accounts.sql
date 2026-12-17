-- 0117 — The bag reminder goes to every account holder who has not said no
-- (owner decision, 2026-12-17; prompts/payment-and-bag-reminders.md).
--
-- 0115 wrote only to customers who had switched marketing on and were on the
-- Inner Circle list. The owner widened it: any signed-in customer with an
-- account gets the one reminder, **unless they have said no** —
--
--   · their address is suppressed (unsubscribed from any letter, bounced,
--     complained, or blocked by the desk), or
--   · they left the Inner Circle / switched news and offers off (an
--     UNSUBSCRIBED list row, by address or by Clerk id), or
--   · the account is closed.
--
-- Because a customer who never joined the list has no list token, each saved
-- bag now carries its own unsubscribe token. Following it suppresses the
-- address — exactly what a campaign unsubscribe does (0036) — and takes the
-- address off the Inner Circle too if it is there. `unsubscribeByToken()` tries
-- it after the list and campaign tokens.
--
-- Also corrects the privacy-policy line 0116 added ("If you have agreed to news
-- and offers…"), which this change made untrue. Guarded: replaced only when
-- the item still reads exactly as 0116 wrote it.
--
-- Safe to run twice.

-- ── Per-bag unsubscribe token ───────────────────────────────

alter table public."SavedBag"
  add column if not exists "unsubscribeToken" text not null
    default replace(gen_random_uuid()::text, '-', '')
         || replace(gen_random_uuid()::text, '-', '');

create unique index if not exists saved_bag_unsubscribe_token_idx
  on public."SavedBag" ("unsubscribeToken");

-- ── Who may be written to ───────────────────────────────────

create or replace function public.bag_owner_reachable(clerk_user_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public."User" u
     where u."clerkId" = clerk_user_id
       and u."deletedAt" is null
       and u.email is not null
       and not exists (
         select 1 from public.email_suppressions es where es.email = lower(u.email)
       )
       and not exists (
         select 1 from public."NewsletterSubscriber" s
          where s.status = 'UNSUBSCRIBED'
            and (lower(s.email) = lower(u.email) or s."clerkUserId" = u."clerkId")
       )
  );
$$;

-- ── The reader, without requiring a list row ────────────────

create or replace function public.bag_reminder_recipient(clerk_user_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
           'bagId',            b.id,
           'email',            u.email,
           'firstName',        u."firstName",
           'locale',           b.locale,
           'lines',            b.lines,
           'gifts',            b.gifts,
           'unsubscribeToken', b."unsubscribeToken"
         )
    from public."SavedBag" b
    join public."User" u on u."clerkId" = b."clerkUserId"
   where b."clerkUserId" = clerk_user_id;
$$;

-- ── Following the link in a bag reminder ────────────────────
--
-- Same shape as `unsubscribe_newsletter()` and
-- `unsubscribe_by_campaign_token()`: `{ found, alreadyOff, email }`, and a token
-- that matches nothing tells a prober nothing.
create or replace function public.unsubscribe_by_bag_token(token text)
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
  select lower(u.email), u."clerkId"
    into v_email, v_clerk
    from public."SavedBag" b
    join public."User" u on u."clerkId" = b."clerkUserId"
   where b."unsubscribeToken" = token;

  if v_email is null then
    return jsonb_build_object('found', false);
  end if;

  select exists (
    select 1 from public.email_suppressions where email = v_email
  ) into v_already;

  insert into public.email_suppressions (email, reason)
  values (v_email, 'UNSUBSCRIBED')
  on conflict (email) do nothing;

  update public."NewsletterSubscriber"
     set status           = 'UNSUBSCRIBED',
         "unsubscribedAt" = coalesce("unsubscribedAt", now()),
         "updatedAt"      = now()
   where (lower(email) = v_email or "clerkUserId" = v_clerk)
     and status <> 'UNSUBSCRIBED';

  return jsonb_build_object('found', true, 'alreadyOff', v_already, 'email', v_email);
end;
$$;

revoke all on function public.bag_owner_reachable(text)
  from public, anon, authenticated;
revoke all on function public.bag_reminder_recipient(text)
  from public, anon, authenticated;
revoke all on function public.unsubscribe_by_bag_token(text)
  from public, anon, authenticated;

-- ── Privacy policy: the 0116 line, made true again ──────────

do $migration$
declare
  old_en text := 'Your shopping bag — if you are signed in, we keep a copy of what is in it. If you have agreed to news and offers, we use it to remind you once when you leave something behind.';
  new_en text := 'Your shopping bag — if you are signed in, we keep a copy of what is in it, so we can remind you once if you leave something behind. Every reminder has a link to stop them, and switching off news and offers in your account stops them too.';
  old_ar text := 'حقيبة التسوّق — إذا كنت مسجّل الدخول، نحتفظ بنسخة مما فيها. وإن وافقت على تلقّي الأخبار والعروض، نستخدمها لنذكّرك مرة واحدة إن تركت فيها شيئًا.';
  new_ar text := 'حقيبة التسوّق — إذا كنت مسجّل الدخول، نحتفظ بنسخة مما فيها لنذكّرك مرة واحدة إن تركت فيها شيئًا. في كل تذكير رابط لإيقاف هذه الرسائل، كما يوقفها إيقاف الأخبار والعروض من حسابك.';
begin
  update public."LegalDocument"
     set sections    = replace(sections::text,    to_jsonb(old_en)::text, to_jsonb(new_en)::text)::jsonb,
         sections_ar = replace(sections_ar::text, to_jsonb(old_ar)::text, to_jsonb(new_ar)::text)::jsonb,
         "updatedAt" = date '2026-12-17'
   where slug = 'privacy-policy'
     and position(to_jsonb(old_en)::text in sections::text) > 0;

  if found then
    raise notice 'privacy-policy: bag line updated (EN + AR).';
  else
    raise notice 'privacy-policy: bag line not as 0116 wrote it (already updated, or edited) — NOT changed.';
  end if;
end
$migration$;

notify pgrst, 'reload schema';
