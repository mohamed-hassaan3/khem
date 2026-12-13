-- KHEM — customers newest first; a phone the house stored survives Clerk syncs
-- (prompts/admin-newest-search-phone-auth-loading.md, approved by the owner
-- 2026-12-13).
--
--   1. customer_summary(): a fourth parameter, `sort_by`.
--        'newest' (default) — "joinedAt" desc: the person who signed up or
--                             first bought most recently is on top. A new
--                             account with no orders used to sink to the
--                             bottom of the directory.
--        'recent'           — the previous order: most recent purchase first.
--      Both end on `id`, so a page boundary never repeats or skips a row when
--      two customers share a timestamp. Anything else is treated as 'newest';
--      the value is compared with literals, never interpolated.
--
--      The 3-argument function is dropped and the 4-argument one created with
--      a default, so a caller that still sends three named arguments (the code
--      deployed before this migration) resolves to it unchanged.
--
--   2. sync_clerk_user(): on update, `phone` keeps the stored value when Clerk
--      sends none. Phone is not a Clerk field on this instance — the customer
--      enters it in Account → Profile or at checkout — and every `user.updated`
--      webhook (a name change, a new password) used to overwrite it with null.
--      A phone Clerk *does* send still wins. The body is the live 0059
--      definition with that one line changed.
--
-- Applied by `npm run db:migrate` in one transaction.

-- ── customer_summary ────────────────────────────────────────

drop function if exists public.customer_summary(text, int, int);

create or replace function public.customer_summary(
  search_term  text default '',
  limit_count  int  default 50,
  offset_count int  default 0,
  sort_by      text default 'newest'
)
returns table (
  id                     text,
  "clerkId"              text,
  email                  text,
  name                   text,
  phone                  text,
  "hasAccount"           boolean,
  "marketingOptIn"       boolean,
  "marketingOptInAt"     timestamptz,
  "orderCount"           int,
  "lifetimeSpendInCents" bigint,
  "lastOrderAt"          timestamptz,
  "joinedAt"             timestamptz,
  "totalCount"           bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with needle as (
    select
      lower(btrim(coalesce(search_term, ''))) as q,
      (coalesce(sort_by, '') = 'recent')       as by_recent
  ),
  matched as (
    select d.*
      from public.customer_directory d, needle n
     where n.q = ''
        or position(n.q in lower(coalesce(d.name,  ''))) > 0
        or position(n.q in lower(coalesce(d.email, ''))) > 0
        or position(n.q in lower(coalesce(d.phone, ''))) > 0
  )
  select
    m.id, m."clerkId", m.email, m.name, m.phone,
    m."hasAccount", m."marketingOptIn", m."marketingOptInAt",
    m."orderCount", m."lifetimeSpendInCents", m."lastOrderAt", m."joinedAt",
    count(*) over () as "totalCount"
  from matched m, needle n
  order by
    -- 'recent': most recent purchase first; never-ordered accounts after, in
    -- registration order. A null key is the same for every row in 'newest'
    -- mode, so this term then orders nothing.
    case when n.by_recent then m."lastOrderAt" end desc nulls last,
    m."joinedAt" desc nulls last,
    m.id
  limit greatest(1, least(coalesce(limit_count, 50), 200))
  offset greatest(0, coalesce(offset_count, 0));
$$;

revoke all on function public.customer_summary(text, int, int, text) from public, anon, authenticated;
grant execute on function public.customer_summary(text, int, int, text) to service_role;

-- ── sync_clerk_user ─────────────────────────────────────────

create or replace function public.sync_clerk_user(payload jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clerk text    := nullif(payload->>'clerkId', '');
  v_email text    := lower(nullif(payload->>'email', ''));
  v_opt   boolean := coalesce((payload->>'marketingOptIn')::boolean, false);
  v_id    text;
  v_prev  boolean;
begin
  if v_clerk is null or v_email is null then
    raise exception 'A user needs a clerkId and an email.'
      using errcode = 'check_violation';
  end if;

  select u.id, u."marketingOptIn"
    into v_id, v_prev
    from public."User" u
   where u."clerkId" = v_clerk;

  if v_id is null then
    insert into public."User" (
      "clerkId", email, "firstName", "lastName", phone,
      "marketingOptIn", "marketingOptInAt"
    ) values (
      v_clerk,
      v_email,
      nullif(payload->>'firstName', ''),
      nullif(payload->>'lastName', ''),
      nullif(payload->>'phone', ''),
      v_opt,
      case when v_opt then now() else null end
    )
    returning id into v_id;

    -- A new account. Awards nothing unless the house is running Rewards *and*
    -- has chosen points as the signup benefit.
    perform public.award_signup_points(v_clerk);

    return v_id;
  end if;

  update public."User"
     set email              = v_email,
         "firstName"        = nullif(payload->>'firstName', ''),
         "lastName"         = nullif(payload->>'lastName', ''),
         -- Kept when Clerk has none: the customer set it on the site.
         phone              = coalesce(nullif(payload->>'phone', ''), phone),
         "marketingOptIn"   = v_opt,
         "marketingOptInAt" = case
                                when v_opt is distinct from v_prev then now()
                                else "marketingOptInAt"
                              end,
         "deletedAt"        = null,
         "updatedAt"        = now()
   where id = v_id;

  return v_id;
end;
$$;

revoke all on function public.sync_clerk_user(jsonb) from public, anon, authenticated;
