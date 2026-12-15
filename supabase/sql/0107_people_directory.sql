-- KHEM — People: one row per person, whatever brought them in.
--
-- prompts/admin-people-and-benefits.md, Stage 3 (approved 2026-12-15).
--
-- `customer_directory` (0024) unions accounts and buyers, keyed on email. The
-- newsletter list lives in "NewsletterSubscriber", and nothing joined the two:
-- the Desk showed seven people who were both, as two strangers, and marked a
-- registered subscriber "not subscribed" because it read only the account's
-- own opt-in. This file adds a read-only view over the existing tables. It
-- writes nothing, changes no existing view or function, and moves no money.
--
--   people_directory   customer_directory + newsletter + money split + codes,
--                      plus one row for every newsletter-only address.
--   people_summary()   one filtered, searched, sorted page of it.
--   people_counts()    the figures on the filter chips.
--
-- ── Decisions written down ──────────────────────────────────
--
--  * **Newsletter status from both sources** (owner, 2026-12-15): on the list
--    when the subscriber row says SUBSCRIBED *or* the account's own box is
--    ticked. The two records are not merged here; that is a later task.
--  * **Spend is paid money only.** `customer_directory."lifetimeSpendInCents"`
--    counts every order that was not cancelled or refunded, paid or not. A
--    person's value now counts PAID orders; UNPAID ones (cash on delivery not
--    yet collected, an abandoned card payment) are shown apart as "awaiting".
--    The old column is untouched, because campaigns and exports read it.
--  * **Codes held** = private-code grants for the address that are unused and
--    not expired.
--  * **Last activity** = the latest of: last order, account created, joined the
--    newsletter. It replaces "Joined", which meant a different event per row.
--
-- Service role only, like every customer table: these rows are names, emails
-- and phone numbers.

create or replace view public.people_directory as
with pay as (
  select
    coalesce(lower(nullif(o."customerEmail", '')), lower(u.email)) as email,
    coalesce(sum(o."totalInCents") filter (
      where o."paymentStatus" = 'PAID'
        and o.status not in ('CANCELLED', 'REFUNDED')
    ), 0)::bigint as paid,
    coalesce(sum(o."totalInCents") filter (
      where o."paymentStatus" = 'UNPAID'
        and o.status not in ('CANCELLED', 'REFUNDED')
    ), 0)::bigint as awaiting
  from public."Order" o
  left join public."User" u
    on u."deletedAt" is null and u."clerkId" = nullif(o."clerkUserId", '')
  group by 1
),
codes as (
  select lower(g.email) as email, count(*)::integer as held
  from public.discount_grants g
  where g."usedAt" is null
    and (g."expiresAt" is null or g."expiresAt" > now())
  group by 1
),
news as (
  select distinct on (lower(n.email))
    lower(n.email) as email, n.id, n.status, n.source, n.locale,
    n."consentAt", n."unsubscribedAt", n."createdAt"
  from public."NewsletterSubscriber" n
  order by lower(n.email), n."updatedAt" desc
),
known as (
  select
    d.id,
    d."clerkId",
    d.email,
    d.name,
    d.phone,
    d."hasAccount",
    d."orderCount",
    coalesce(p.paid, 0)     as "paidInCents",
    coalesce(p.awaiting, 0) as "awaitingInCents",
    d."lastOrderAt",
    d."joinedAt",
    d.locale,
    d."marketingOptIn"      as "accountOptIn",
    d."marketingOptInAt"    as "accountOptInAt",
    n.status::text          as "newsletterStatus",
    n.source::text          as "newsletterSource",
    case when n.status::text = 'SUBSCRIBED' then n."consentAt" else n."unsubscribedAt" end
                            as "newsletterAt",
    n."consentAt"           as newsletter_joined
  from public.customer_directory d
  left join pay  p on p.email = d.email
  left join news n on n.email = d.email
),
granted as (
  select lower(g.email) as email, min(g."issuedAt") as first_issued, max(g."issuedAt") as last_issued
  from public.discount_grants g
  group by 1
),
-- Addresses the house holds but nobody has bought or registered with: the
-- newsletter list, and anyone given a private code (a welcome gift claimed in
-- the popup, a code given at the Desk).
contacts as (
  select email from news
  union
  select email from granted
),
newsletter_only as (
  select
    'sub:' || coalesce(n.id::text, 'code:' || k.email) as id,
    null::text              as "clerkId",
    k.email,
    null::text              as name,
    null::text              as phone,
    false                   as "hasAccount",
    0                       as "orderCount",
    0::bigint               as "paidInCents",
    0::bigint               as "awaitingInCents",
    null::timestamptz       as "lastOrderAt",
    coalesce(n."consentAt", n."createdAt", gr.first_issued) as "joinedAt",
    coalesce(n.locale::text, 'en') as locale,
    false                   as "accountOptIn",
    null::timestamptz       as "accountOptInAt",
    n.status::text          as "newsletterStatus",
    n.source::text          as "newsletterSource",
    case when n.status::text = 'SUBSCRIBED' then n."consentAt" else n."unsubscribedAt" end
                            as "newsletterAt",
    coalesce(n."consentAt", gr.last_issued) as newsletter_joined
  from contacts k
  left join news n     on n.email = k.email
  left join granted gr on gr.email = k.email
  where not exists (
    select 1 from public.customer_directory d where d.email = k.email
  )
),
everyone as (
  select * from known
  union all
  select * from newsletter_only
)
select
  e.id,
  e."clerkId",
  e.email,
  e.name,
  e.phone,
  e."hasAccount",
  e."orderCount",
  e."paidInCents",
  e."awaitingInCents",
  e."lastOrderAt",
  e."joinedAt",
  e.locale,
  e."accountOptIn",
  e."accountOptInAt",
  e."newsletterStatus",
  e."newsletterSource",
  e."newsletterAt",
  (e."newsletterStatus" = 'SUBSCRIBED' or e."accountOptIn") is true as "onNewsletter",
  coalesce(c.held, 0) as "codesHeld",
  greatest(e."lastOrderAt", case when e."hasAccount" then e."joinedAt" end, e.newsletter_joined)
    as "lastActivityAt",
  case
    when e."lastOrderAt" is not null
     and e."lastOrderAt" = greatest(e."lastOrderAt", case when e."hasAccount" then e."joinedAt" end, e.newsletter_joined)
      then 'ORDER'
    when e."hasAccount"
     and e."joinedAt" = greatest(e."lastOrderAt", e."joinedAt", e.newsletter_joined)
      then 'ACCOUNT'
    when e.newsletter_joined is not null and e."newsletterStatus" is not null
      then 'NEWSLETTER'
    when e.newsletter_joined is not null
      then 'CODE'
    else null
  end as "lastActivityKind"
from everyone e
left join codes c on c.email = e.email;

-- ── people_summary ──────────────────────────────────────────
--
-- filter: '' | customers | registered | guest | newsletter | newsletter_only
--         | codes | no_order. Anything else is treated as ''.
-- sort_by: 'newest' (joined) | 'recent' (last activity).
-- The search term is compared with position(), never spliced into a pattern.

create or replace function public.people_summary(
  search_term  text default '',
  filter_by    text default '',
  sort_by      text default 'newest',
  limit_count  integer default 50,
  offset_count integer default 0
)
returns table (
  id text, "clerkId" text, email text, name text, phone text,
  "hasAccount" boolean, "orderCount" integer,
  "paidInCents" bigint, "awaitingInCents" bigint,
  "lastOrderAt" timestamptz, "joinedAt" timestamptz, locale text,
  "accountOptIn" boolean, "accountOptInAt" timestamptz,
  "newsletterStatus" text, "newsletterSource" text, "newsletterAt" timestamptz,
  "onNewsletter" boolean, "codesHeld" integer,
  "lastActivityAt" timestamptz, "lastActivityKind" text,
  "totalCount" bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with needle as (
    select
      lower(btrim(coalesce(search_term, ''))) as q,
      coalesce(filter_by, '')                 as f,
      (coalesce(sort_by, '') = 'recent')      as by_recent
  ),
  matched as (
    select p.*
      from public.people_directory p, needle n
     where (n.q = ''
            or position(n.q in lower(coalesce(p.name,  ''))) > 0
            or position(n.q in lower(coalesce(p.email, ''))) > 0
            or position(n.q in lower(coalesce(p.phone, ''))) > 0)
       and case n.f
             when 'customers'       then p."orderCount" > 0
             when 'registered'      then p."hasAccount"
             when 'guest'           then p."orderCount" > 0 and not p."hasAccount"
             when 'newsletter'      then p."onNewsletter"
             when 'newsletter_only' then not p."hasAccount" and p."orderCount" = 0 and p."newsletterStatus" is not null
             when 'codes'           then p."codesHeld" > 0
             when 'no_order'        then p."hasAccount" and p."orderCount" = 0
             else true
           end
  )
  select
    m.id, m."clerkId", m.email, m.name, m.phone,
    m."hasAccount", m."orderCount",
    m."paidInCents", m."awaitingInCents",
    m."lastOrderAt", m."joinedAt", m.locale,
    m."accountOptIn", m."accountOptInAt",
    m."newsletterStatus", m."newsletterSource", m."newsletterAt",
    m."onNewsletter", m."codesHeld",
    m."lastActivityAt", m."lastActivityKind",
    count(*) over () as "totalCount"
  from matched m, needle n
  order by
    case when n.by_recent then m."lastActivityAt" end desc nulls last,
    m."joinedAt" desc nulls last,
    m.id
  limit greatest(1, least(coalesce(limit_count, 50), 200))
  offset greatest(0, coalesce(offset_count, 0));
$$;

-- ── people_counts ───────────────────────────────────────────

create or replace function public.people_counts()
returns table (
  everyone bigint, customers bigint, registered bigint, guest bigint,
  newsletter bigint, newsletter_only bigint, codes bigint, no_order bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    count(*),
    count(*) filter (where "orderCount" > 0),
    count(*) filter (where "hasAccount"),
    count(*) filter (where "orderCount" > 0 and not "hasAccount"),
    count(*) filter (where "onNewsletter"),
    count(*) filter (where not "hasAccount" and "orderCount" = 0 and "newsletterStatus" is not null),
    count(*) filter (where "codesHeld" > 0),
    count(*) filter (where "hasAccount" and "orderCount" = 0)
  from public.people_directory;
$$;

-- ── Privileges ──────────────────────────────────────────────
-- Names, emails and phone numbers: the service role only, as in 0024.

revoke all on public.people_directory from public, anon, authenticated;
grant select on public.people_directory to service_role;

revoke all on function public.people_summary(text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.people_summary(text, text, text, integer, integer) to service_role;

revoke all on function public.people_counts() from public, anon, authenticated;
grant execute on function public.people_counts() to service_role;
