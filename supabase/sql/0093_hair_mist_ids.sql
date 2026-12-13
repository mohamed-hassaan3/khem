-- KHEM — the mists lose their Room Spray and Gemstone leftovers; new photos
-- (prompts/hair-mist-ids-and-photos-cleanup.md, approved 2026-12-13).
--
-- Room Spray became Hair Mist in 0084 and the mists moved from the Gemstone
-- accords to the Signature fragrances in 0046/0084/0090, but only slugs, names
-- and copy followed. What still carried the old identity:
--
--   1. "Product".id of the four hair mists        (`*-room-spray`)
--   2. "Collection".id of Hair Mist                (`room-spray`)
--   3. "ProductImage".id of each mist's primary photo, named for a Gemstone
--      accord that is not even the same fragrance (`amber-room-spray-image-0`
--      is Ivory Temple's)
--   4. the 24 mist photographs and the Hair Mist banner/card — the owner
--      deleted the old Cloudinary files (ROOM SPRAY packaging) and uploaded new
--      WebP ones under new names
--   5. body-mist SKUs that still encode old sizes (-150/-200; all are 100 ml)
--   6. six sold hair-mist lines in the sales ledger labelled "Room Spray"
--   7. the enum values `"ProductType".ROOM_SPRAY` and `"CollectionKind".HOME`,
--      which no row uses, and the trigger branches that still allowed them
--
-- Every foreign key in the schema points at `slug` (ON UPDATE CASCADE), never
-- at `id`, so renaming ids touches no other table. The storefront's cart
-- (localStorage) stores "Product".id: a bag holding a hair mist right now
-- drops that line once — never charges for it. Done before the Merchant feed
-- (which sends "Product".id as the Google item id) goes live.
--
-- Not a search_document change, so no re-embed. Applied by
-- `npm run db:migrate` in ONE transaction; idempotent — every step is guarded
-- on the old value. Afterwards: one save in Admin → Navigation clears the page
-- cache (see the 0084 note in supabase/README.md), and `npm run db:dump`.

-- 1. Hair mist product ids ----------------------------------------------------
update public."Product"
   set id = replace(id, '-room-spray', '-hair-mist')
 where id in ('ivory-temple-room-spray', 'onyx-night-room-spray',
              'silk-serenity-room-spray', 'sunlit-citrine-room-spray')
   and not exists (
     select 1 from public."Product" p2
      where p2.id = replace(public."Product".id, '-room-spray', '-hair-mist'));

-- 2. Hair Mist collection id --------------------------------------------------
update public."Collection"
   set id = 'hair-mist'
 where id = 'room-spray'
   and not exists (select 1 from public."Collection" where id = 'hair-mist');

-- 3. Primary image ids named for Gemstone accords -----------------------------
update public."ProductImage" i
   set id = i."productSlug" || '-image-0'
 where i.id ~ '^(amber|opal|lapis|turquoise)-(room-spray|body-mist)-image-0$'
   and not exists (
     select 1 from public."ProductImage" x where x.id = i."productSlug" || '-image-0');

-- 4. New photographs (gallery order kept: 0 bottle, 1 box, 2 bottle + box) ----
update public."ProductImage" i
   set url = 'https://res.cloudinary.com/co1xzkhf/image/upload/' || v.path
  from (values
    ('ivory-temple-hair-mist',   0, 'v1797147384/bottle-ivory-temple-hair.webp'),
    ('ivory-temple-hair-mist',   1, 'v1797147386/box-ivory-temple-hair.webp'),
    ('ivory-temple-hair-mist',   2, 'v1797147383/Bottle-box-ivory-temple-hair.webp'),
    ('sunlit-citrine-hair-mist', 0, 'v1797147385/bottle-Sunlit-Citrine-hair.webp'),
    ('sunlit-citrine-hair-mist', 1, 'v1797147388/box-sunlit-citrine-hair.webp'),
    ('sunlit-citrine-hair-mist', 2, 'v1797147384/Bottle-box-sunlit-citrine-hair.webp'),
    ('onyx-night-hair-mist',     0, 'v1797147385/bottle-onyx-night-hair.webp'),
    ('onyx-night-hair-mist',     1, 'v1797147386/box-onyx-night-hair.webp'),
    ('onyx-night-hair-mist',     2, 'v1797147384/Bottle-box-onyx-night-hair.webp'),
    ('silk-serenity-hair-mist',  0, 'v1797147385/bottle-silk-serinty-hair.webp'),
    ('silk-serenity-hair-mist',  1, 'v1797147387/box-silk-serenity-hair.webp'),
    ('silk-serenity-hair-mist',  2, 'v1797147384/Bottle-box-silk-serenity-hair.webp'),
    ('ivory-temple-body-mist',   0, 'v1797147134/body-mist-ivory-temple.webp'),
    ('ivory-temple-body-mist',   1, 'v1797147135/box-ivory-temple-body.webp'),
    ('ivory-temple-body-mist',   2, 'v1797147134/bottle-box-ivory-temple-body.webp'),
    ('sunlit-citrine-body-mist', 0, 'v1797147134/body-mist-sunlit-citrine.webp'),
    ('sunlit-citrine-body-mist', 1, 'v1797147135/box-sunlit-citrine-body.webp'),
    ('sunlit-citrine-body-mist', 2, 'v1797147135/bottle-box-sunlit-citrine-body.webp'),
    ('onyx-night-body-mist',     0, 'v1797147132/body-mist-onyx-night_1.webp'),
    ('onyx-night-body-mist',     1, 'v1797147135/box-onyx-night-body.webp'),
    ('onyx-night-body-mist',     2, 'v1797147135/bottle-box-onyx-night-body.webp'),
    ('silk-serenity-body-mist',  0, 'v1797147134/body-mist-silk-serenity.webp'),
    ('silk-serenity-body-mist',  1, 'v1797147135/box-silk-serenity-body.webp'),
    ('silk-serenity-body-mist',  2, 'v1797147134/bottle-box-silk-serenity-body.webp')
  ) as v(slug, sort_order, path)
 where i."productSlug" = v.slug
   and i."sortOrder"   = v.sort_order
   and i.url is distinct from 'https://res.cloudinary.com/co1xzkhf/image/upload/' || v.path;

update public."Collection"
   set "bannerUrl" = 'https://res.cloudinary.com/co1xzkhf/image/upload/v1797147385/bottle-onyx-night-hair.webp',
       "cardUrl"   = 'https://res.cloudinary.com/co1xzkhf/image/upload/v1797147385/bottle-onyx-night-hair.webp'
 where slug = 'hair-mist'
   and ("bannerUrl" ~ 'room-spray' or "cardUrl" ~ 'room-spray');

-- 5. Body-mist SKUs say 100 ml ------------------------------------------------
update public."Product" p
   set sku = v.new_sku
  from (values
    ('onyx-night-body-mist',     'KHEM-BOD-ONX-100'),
    ('sunlit-citrine-body-mist', 'KHEM-BOD-SUN-100'),
    ('ivory-temple-body-mist',   'KHEM-BOD-IVO-100'),
    ('silk-serenity-body-mist',  'KHEM-BOD-SIL-100')
  ) as v(slug, new_sku)
 where p.slug = v.slug
   and p.sku is distinct from v.new_sku;

-- 6. Sales ledger: the hair mists' collection label (amounts untouched) -------
update public.order_item_sales_ledger
   set "collectionSlug" = 'hair-mist',
       "collectionName" = 'Hair Mist'
 where "collectionSlug" = 'room-spray';

-- 7. Retire ROOM_SPRAY and HOME -----------------------------------------------
-- Postgres cannot drop an enum value, so each type is rebuilt: rename the old
-- one, create the new one from the old labels minus the dead value (order
-- kept), move the columns across, drop the old. The one dependant besides the
-- columns and their indexes is the ScentProfileProduct read policy (0085),
-- dropped here and recreated verbatim below. Nothing happens if the value is
-- already gone; it refuses if any row still uses it. Two triggers name the
-- columns in `UPDATE OF …`, which also blocks the type change: they are
-- dropped here and recreated with their exact definitions after the rebuild.
drop policy if exists "Scent profile products are readable with products" on public."ScentProfileProduct";
drop trigger if exists product_type_matches_kind on public."Product";
drop trigger if exists category_kind_cascade on public."Category";
-- `related_products(text, int, "CollectionKind"[])` takes the type as a
-- parameter, so it is dropped too and recreated verbatim (live definition as
-- of 2026-12-13, i.e. 0078's) with its grants.
drop function if exists public.related_products(text, integer, public."CollectionKind"[]);

do $$
declare
  v_labels text;
begin
  if exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
              join pg_namespace n on n.oid = t.typnamespace
              where n.nspname = 'public' and t.typname = 'ProductType'
                and e.enumlabel = 'ROOM_SPRAY') then
    if exists (select 1 from public."Product" where "productType"::text = 'ROOM_SPRAY') then
      raise exception 'A product still has productType ROOM_SPRAY.';
    end if;

    select string_agg(quote_literal(e.enumlabel), ', ' order by e.enumsortorder)
      into v_labels
      from pg_enum e
     where e.enumtypid = 'public."ProductType"'::regtype
       and e.enumlabel <> 'ROOM_SPRAY';

    alter type public."ProductType" rename to "ProductType_0093";
    execute format('create type public."ProductType" as enum (%s)', v_labels);
    alter table public."Product"
      alter column "productType" type public."ProductType"
      using "productType"::text::public."ProductType";
    drop type public."ProductType_0093";
  end if;

  if exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
              join pg_namespace n on n.oid = t.typnamespace
              where n.nspname = 'public' and t.typname = 'CollectionKind'
                and e.enumlabel = 'HOME') then
    if exists (select 1 from public."Collection" where kind::text = 'HOME')
       or exists (select 1 from public."Category" where kind::text = 'HOME') then
      raise exception 'A collection or category still has kind HOME.';
    end if;

    select string_agg(quote_literal(e.enumlabel), ', ' order by e.enumsortorder)
      into v_labels
      from pg_enum e
     where e.enumtypid = 'public."CollectionKind"'::regtype
       and e.enumlabel <> 'HOME';

    alter type public."CollectionKind" rename to "CollectionKind_0093";
    execute format('create type public."CollectionKind" as enum (%s)', v_labels);
    alter table public."Category"
      alter column kind type public."CollectionKind"
      using kind::text::public."CollectionKind";
    alter table public."Collection"
      alter column kind type public."CollectionKind"
      using kind::text::public."CollectionKind";
    drop type public."CollectionKind_0093";
  end if;
end $$;

create policy "Scent profile products are readable with products"
  on public."ScentProfileProduct" for select to anon, authenticated
  using (
    exists (
      select 1
        from public."Product" p
        join public."Collection" c on c.slug = p."collectionSlug"
       where p.slug = "ScentProfileProduct"."productSlug"
         and p."isArchived" = false
         and p."deletedAt" is null
         and c.kind not in ('DISCOVERY', 'GIFT')
         and (
           p."productType" in ('PERFUME', 'BODY_MIST', 'HAIR_MIST')
           or (p."productType" is null and c.kind in ('FRAGRANCE', 'BODY'))
         )
    )
  );

-- The type-vs-collection rule without its ROOM_SPRAY / HOME branches (0084).
create or replace function public.product_type_matches_kind()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_kind public."CollectionKind";
  v_type text := new."productType"::text;
begin
  if v_type is null or v_type in ('PERFUME', 'BODY_MIST', 'HAIR_MIST') then
    if new."volumeMl" is null then
      raise exception
        'Product %: a % needs a volume in millilitres.',
        new.slug, coalesce(v_type, 'fragrance');
    end if;
  end if;

  if v_type is null or v_type not in ('BODY_MIST', 'HAIR_MIST') then
    return new;
  end if;

  select kind into v_kind
    from public."Collection"
   where slug = new."collectionSlug";

  if v_kind is null then
    raise exception 'Product %: collection % does not exist.',
      new.slug, new."collectionSlug";
  end if;

  if v_kind <> 'BODY' then
    raise exception 'Product %: % belongs to a BODY collection, not %.',
      new.slug, v_type, v_kind;
  end if;

  return new;
end;
$function$;

create trigger product_type_matches_kind
  before insert or update of "productType", "collectionSlug", "volumeMl"
  on public."Product"
  for each row execute function public.product_type_matches_kind();

create trigger category_kind_cascade
  after update of kind on public."Category"
  for each row execute function public.category_kind_cascade();

create or replace function public.related_products(
  product_slug text,
  match_limit integer default 3,
  kinds public."CollectionKind"[] default '{FRAGRANCE}'::public."CollectionKind"[]
)
returns setof public."Product"
language sql
stable security definer
set search_path to ''
as $function$
  with source as (
    select p.slug, p.embedding, p."collectionSlug", c.kind
    from public."Product" p
    join public."Collection" c on c.slug = p."collectionSlug"
    where p.slug = product_slug
      and p."isArchived" = false
      and p."deletedAt" is null
  )
  select r.*
  from public."Product" p
  join public."Collection" c on c.slug = p."collectionSlug"
  cross join source s
  cross join lateral pg_catalog.jsonb_populate_record(
    null::public."Product",
    pg_catalog.to_jsonb(p) - 'costInCents'
  ) as r
  where c.kind = any(kinds)
    and p.slug <> s.slug
    and p."isArchived" = false
    and p."deletedAt" is null
  order by
    (p.embedding is null or s.embedding is null),
    case
      when p.embedding is not null and s.embedding is not null
      then p.embedding OPERATOR(extensions.<=>) s.embedding
    end nulls last,
    (c.kind <> s.kind),
    (p."collectionSlug" <> s."collectionSlug"),
    p."sortOrder",
    p.slug
  limit match_limit;
$function$;

grant execute on function public.related_products(text, integer, public."CollectionKind"[])
  to anon, authenticated, service_role;

-- 8. Re-grant every "Product" column but the cost (as 0062/0086/0092) ---------
do $$
declare
  v_cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
    into v_cols
    from information_schema.columns
   where table_schema = 'public'
     and table_name   = 'Product'
     and column_name <> 'costInCents';

  revoke select on public."Product" from anon, authenticated;
  execute format(
    'grant select (%s) on public."Product" to anon, authenticated', v_cols
  );
end $$;
grant all on public."Product" to service_role;

-- Verification (run after applying):
--   select id from public."Product" where id ~ 'room';                       -- 0 rows
--   select id from public."Collection" where id ~ 'room';                    -- 0 rows
--   select id from public."ProductImage"
--    where id ~ '^(amber|opal|lapis|turquoise)-(room-spray|body-mist)';      -- 0 rows
--   select count(*) from public."ProductImage"
--    where "productSlug" ~ '-(hair|body)-mist$' and url ~ '/v179714\d+/.*\.webp$';  -- 24
--   select sku from public."Product" where sku ~ '^KHEM-BOD';                -- 4 × …-100
--   select enum_range(null::public."ProductType"), enum_range(null::public."CollectionKind");
--   select has_column_privilege('anon', 'public."Product"', 'costInCents', 'select');  -- false
--   select count(*) from public."ScentProfileProduct";  -- as before (through anon: hair mists visible)

notify pgrst, 'reload schema';
