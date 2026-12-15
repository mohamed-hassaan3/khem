-- KHEM — a campaign may be narrowed to one People group.
--
-- prompts/admin-people-and-benefits.md, Stage 7 (owner "go", 2026-12-16).
--
-- The audience is still chosen from the same two stored sources —
-- the newsletter list and `customer_directory` (everyone who has bought or
-- opened an account, the soft opt-in decided in 0055) — plus addresses named
-- by hand. What is new is an optional **group** that narrows the two sources
-- to one People filter (`people_directory`, 0107): guests, account holders
-- with no order, people holding a private code, and so on.
--
-- ## What does not change
--
--  * Who *may* be written to. A group only narrows; it never adds anybody the
--    two sources would not already reach. Somebody who was only given a code and
--    never joined the newsletter or bought is still outside every campaign.
--  * The language rule, one letter per address (`distinct on`), and the
--    suppression list subtracted from every source, named addresses included.
--  * Named addresses are added on top and are **not** narrowed by the group:
--    the Desk named them on purpose.
--  * `campaign_audience()` and `campaign_audience_breakdown()` read this
--    function and need no change.
--
-- The body below is 0081's `campaign_audience_all` with one predicate added to
-- the `subscribers` and `customers` sources. Diff against it before changing.

alter table public.campaigns
  add column if not exists "audienceGroup" text;

alter table public.campaigns
  drop constraint if exists campaigns_audience_group_check;

alter table public.campaigns
  add constraint campaigns_audience_group_check check (
    "audienceGroup" is null or "audienceGroup" in (
      'customers', 'registered', 'guest', 'newsletter',
      'newsletter_only', 'codes', 'no_order'
    )
  );

-- One People-group test, shared by both sources so they cannot disagree.
create or replace function public.campaign_in_group(person_email text, group_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select group_key is null or exists (
    select 1
      from public.people_directory p
     where p.email = person_email
       and case group_key
             when 'customers'       then p."orderCount" > 0
             when 'registered'      then p."hasAccount"
             when 'guest'           then p."orderCount" > 0 and not p."hasAccount"
             when 'newsletter'      then p."onNewsletter"
             when 'newsletter_only' then not p."hasAccount" and p."orderCount" = 0 and p."newsletterStatus" is not null
             when 'codes'           then p."codesHeld" > 0
             when 'no_order'        then p."hasAccount" and p."orderCount" = 0
             else false
           end
  );
$$;

create or replace function public.campaign_audience_all(campaign_id text)
 returns table(email text, "subscriberId" text, kind "CampaignRecipientKind")
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with campaign as (
    select id, locale, "toSubscribers", "toCustomers", "audienceGroup"
      from public.campaigns
     where id = campaign_id
  ),
  subscribers as (
    select lower(s.email) as email, s.id as subscriber_id,
           'SUBSCRIBER'::public."CampaignRecipientKind" as kind, 1 as rank
      from public."NewsletterSubscriber" s, campaign c
     where c."toSubscribers"
       and s.status = 'SUBSCRIBED'
       and s.locale = c.locale
       and public.campaign_in_group(lower(s.email), c."audienceGroup")
  ),
  customers as (
    select d.email, null::text as subscriber_id,
           'CUSTOMER'::public."CampaignRecipientKind" as kind, 2 as rank
      from public.customer_directory d, campaign c
     where c."toCustomers"
       -- No consent predicate. See the header of 0055 before adding one.
       and d.email is not null
       and coalesce(
             (select s.locale
                from public."NewsletterSubscriber" s
               where lower(s.email) = d.email
               limit 1),
             d.locale
           ) = c.locale
       and public.campaign_in_group(d.email, c."audienceGroup")
  ),
  specific as (
    select r.email, null::text as subscriber_id,
           'SPECIFIC'::public."CampaignRecipientKind" as kind, 3 as rank
      from public.campaign_recipients r
     where r."campaignId" = campaign_id
  ),
  everyone as (
    select * from subscribers
    union all select * from customers
    union all select * from specific
  )
  select distinct on (e.email) e.email, e.subscriber_id, e.kind
    from everyone e
   where not exists (
     select 1 from public.email_suppressions x where x.email = e.email
   )
   order by e.email, e.rank;
$function$;

revoke all on function public.campaign_in_group(text, text) from public, anon, authenticated;
grant execute on function public.campaign_in_group(text, text) to service_role;
