-- 0115 — "You left something behind": a server copy of a signed-in customer's
-- bag, and one reminder 24 hours after they last changed it
-- (prompts/payment-and-bag-reminders.md, part 2).
--
-- The bag itself stays in the browser (`src/providers/cart-provider.tsx`). This
-- table is a copy, written by `<BagSync>` through the `saveBag` action, and only
-- for signed-in customers. Guests are never stored.
--
-- Who may be written to is decided here, in one function both the proposer and
-- the claim call (`bag_owner_reachable`): marketing switched on, still on the
-- Inner Circle list (which is where the unsubscribe token lives), not
-- suppressed, account not deleted. Checked again at the claim, not only when
-- the candidates are listed, so a customer who switches marketing off between
-- the two is never written to.
--
-- Safe to run twice.

create table if not exists public."SavedBag" (
  -- Random, and the only identifier that ever travels in a link. The Clerk id
  -- never leaves the server.
  id                text not null unique default gen_random_uuid()::text,

  "clerkUserId"     text primary key check (char_length("clerkUserId") <= 128),

  -- `{ productId, quantity }[]` and gift cards, in the shapes the browser
  -- stores. Validated by the action; bounded here as well.
  lines             jsonb not null default '[]'::jsonb
                      check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) <= 100),
  gifts             jsonb not null default '[]'::jsonb
                      check (jsonb_typeof(gifts) = 'array' and jsonb_array_length(gifts) <= 20),

  locale            text not null default 'en' check (locale in ('en', 'ar')),

  -- When the contents last actually changed. A save with the same contents
  -- (a page load, a second tab) leaves it alone.
  "changedAt"       timestamptz not null default now(),

  -- The claim for this version of the bag; cleared when the contents change.
  "reminderSentAt"  timestamptz,
  -- Never cleared: the 14-day spacing between reminders.
  "lastReminderAt"  timestamptz,

  "createdAt"       timestamptz not null default now(),
  "updatedAt"       timestamptz not null default now()
);

create index if not exists saved_bag_awaiting_reminder_idx
  on public."SavedBag" ("changedAt")
  where "reminderSentAt" is null;

alter table public."SavedBag" enable row level security;
revoke all on public."SavedBag" from public, anon, authenticated;

-- ── save_bag ────────────────────────────────────────────────
--
-- Upsert one customer's bag. `changedAt` moves and the claim clears only when
-- the lines or cards differ from what is stored.
create or replace function public.save_bag(
  clerk_user_id text,
  bag_lines     jsonb,
  bag_gifts     jsonb,
  bag_locale    text
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public."SavedBag" as b ("clerkUserId", lines, gifts, locale)
  values (
    clerk_user_id,
    coalesce(bag_lines, '[]'::jsonb),
    coalesce(bag_gifts, '[]'::jsonb),
    case when bag_locale in ('en', 'ar') then bag_locale else 'en' end
  )
  on conflict ("clerkUserId") do update
     set lines            = excluded.lines,
         gifts            = excluded.gifts,
         locale           = excluded.locale,
         "changedAt"      = case
                              when b.lines is distinct from excluded.lines
                                or b.gifts is distinct from excluded.gifts
                              then now() else b."changedAt" end,
         "reminderSentAt" = case
                              when b.lines is distinct from excluded.lines
                                or b.gifts is distinct from excluded.gifts
                              then null else b."reminderSentAt" end,
         "updatedAt"      = now();
$$;

-- ── bag_owner_reachable ─────────────────────────────────────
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
      join public."NewsletterSubscriber" s
        on lower(s.email) = lower(u.email)
       and s.status = 'SUBSCRIBED'
     where u."clerkId" = clerk_user_id
       and u."marketingOptIn"
       and u."deletedAt" is null
       and not exists (
         select 1 from public.email_suppressions es where es.email = lower(u.email)
       )
  );
$$;

-- ── bags_awaiting_reminder ──────────────────────────────────
--
-- Bags untouched for `min_hours` (but not longer than `max_hours`, so a backlog
-- never writes about a bag from last week), not yet written about, whose owner
-- has had no reminder in 14 days, has not ordered since the last change, and
-- may be written to.
create or replace function public.bags_awaiting_reminder(
  min_hours int default 24,
  max_hours int default 72,
  max_rows  int default 40
)
returns setof text
language sql
security definer
set search_path = public
as $$
  select b."clerkUserId"
    from public."SavedBag" b
   where jsonb_array_length(b.lines) > 0
     and b."reminderSentAt" is null
     and b."changedAt" <= now() - make_interval(hours => greatest(min_hours, 1))
     and b."changedAt" >= now() - make_interval(hours => greatest(max_hours, min_hours, 1))
     and (b."lastReminderAt" is null or b."lastReminderAt" < now() - interval '14 days')
     and not exists (
       select 1 from public."Order" o
        where o."clerkUserId" = b."clerkUserId"
          and o."placedAt" > b."changedAt"
     )
     and public.bag_owner_reachable(b."clerkUserId")
   order by b."changedAt"
   limit greatest(max_rows, 0);
$$;

-- ── mark_bag_reminded ───────────────────────────────────────
--
-- The claim. Re-checks everything that could have changed since the list was
-- read, including consent.
create or replace function public.mark_bag_reminded(clerk_user_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claimed int;
begin
  update public."SavedBag" b
     set "reminderSentAt" = now(),
         "lastReminderAt" = now(),
         "updatedAt"      = now()
   where b."clerkUserId" = clerk_user_id
     and b."reminderSentAt" is null
     and jsonb_array_length(b.lines) > 0
     and (b."lastReminderAt" is null or b."lastReminderAt" < now() - interval '14 days')
     and not exists (
       select 1 from public."Order" o
        where o."clerkUserId" = b."clerkUserId"
          and o."placedAt" > b."changedAt"
     )
     and public.bag_owner_reachable(clerk_user_id);

  get diagnostics v_claimed = row_count;

  return v_claimed = 1;
end;
$$;

-- ── bag_reminder_recipient ──────────────────────────────────
--
-- Everything the letter needs about its reader, in one call, after the claim:
-- the address, a first name, the language, the bag, and the Inner Circle
-- unsubscribe token the letter's footer and List-Unsubscribe header carry.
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
           'unsubscribeToken', s."unsubscribeToken"
         )
    from public."SavedBag" b
    join public."User" u on u."clerkId" = b."clerkUserId"
    join public."NewsletterSubscriber" s
      on lower(s.email) = lower(u.email) and s.status = 'SUBSCRIBED'
   where b."clerkUserId" = clerk_user_id
   order by s."createdAt"
   limit 1;
$$;

-- ── Account closed → bag gone ───────────────────────────────
--
-- The privacy policy (0116) says a saved bag is kept until the customer empties
-- it or closes their account. `soft_delete_clerk_user()` closes an account by
-- stamping "User"."deletedAt"; this removes the bag in the same statement.
create or replace function public.saved_bag_forget_deleted_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public."SavedBag" where "clerkUserId" = new."clerkId";
  return new;
end;
$$;

drop trigger if exists saved_bag_forget_deleted_user on public."User";
create trigger saved_bag_forget_deleted_user
  after update of "deletedAt" on public."User"
  for each row
  when (new."deletedAt" is not null and old."deletedAt" is null)
  execute function public.saved_bag_forget_deleted_user();

-- ── Privileges ──────────────────────────────────────────────

revoke all on function public.save_bag(text, jsonb, jsonb, text)
  from public, anon, authenticated;
revoke all on function public.bag_owner_reachable(text)
  from public, anon, authenticated;
revoke all on function public.bags_awaiting_reminder(int, int, int)
  from public, anon, authenticated;
revoke all on function public.mark_bag_reminded(text)
  from public, anon, authenticated;
revoke all on function public.bag_reminder_recipient(text)
  from public, anon, authenticated;
revoke all on function public.saved_bag_forget_deleted_user()
  from public, anon, authenticated;

notify pgrst, 'reload schema';
