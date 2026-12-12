-- KHEM — "Product"."excludeFromShopping"; mists are Parfum
-- (prompts/google-merchant-feed.md, D3, approved 2026-12-12).
--
-- The Google Merchant Center feed (`/feeds/google-merchant.xml`) lists every
-- sellable product. Until now there was no way to keep a product that is live
-- on the site — a test row, a piece not meant to be advertised — out of it.
-- This flag does exactly that and nothing else: the product page, the grids and
-- the checkout are unchanged. The admin product form sets it ("Hide from Google
-- Shopping").
--
-- No GTIN column: the house confirmed (2026-12-12) its products carry no
-- registered GS1 barcodes, so the feed sends brand + MPN (the SKU) instead.
--
-- 1. The column, default false — every existing product stays in the feed.
-- 2. The publishable key's column grant is rebuilt, as 0062 and 0086 do: the
--    storefront reads "Product" through a per-column grant that excludes
--    "costInCents", and a new column is invisible to it until re-granted.
--
-- 3. Every body and hair mist is a Parfum (owner, 2026-12-12). The rows carried
--    a mix — body mists ATTAR_OIL, hair mists PARFUM — that the site never
--    prints (mist pages, grids and search name the range), but the Merchant
--    feed states a product's concentration, so it has to be right. Not part of
--    "search_document" (0004), so no re-embed is needed. Afterwards run
--    `npm run db:dump` if the seed should follow.
--
-- Side effect, accepted: 0087's trigger counts this column as content, so
-- toggling it stamps "updatedAt" (the sitemap's <lastmod>). Harmless.
--
-- Idempotent. Apply by hand in the Supabase SQL Editor, then reload the
-- PostgREST schema cache (last line) — without it the feed's select of the new
-- column fails and the feed answers 503 until the cache is reloaded.

-- 1. The flag ----------------------------------------------------------------
alter table public."Product"
  add column if not exists "excludeFromShopping" boolean not null default false;

comment on column public."Product"."excludeFromShopping" is
  'True keeps the product out of the Google Merchant Center feed. The product page is unaffected.';

-- 2. Re-grant every column but the cost --------------------------------------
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

-- 3. Mists are Parfum ----------------------------------------------------------
update public."Product"
   set concentration = 'PARFUM'
 where "productType" in ('BODY_MIST', 'HAIR_MIST')
   and concentration is distinct from 'PARFUM';

-- Verification (run after applying):
--   select count(*) filter (where "excludeFromShopping") as excluded,
--          count(*)                                     as total
--     from public."Product";
--   -- → excluded = 0, total = your product count
--   select has_column_privilege('anon', 'public."Product"', 'excludeFromShopping', 'select');
--   -- → true
--   select has_column_privilege('anon', 'public."Product"', 'costInCents', 'select');
--   -- → false
--   select "productType", concentration, count(*) from public."Product"
--    where "productType" in ('BODY_MIST', 'HAIR_MIST') group by 1, 2;
--   -- → BODY_MIST | PARFUM | 4  and  HAIR_MIST | PARFUM | 4

notify pgrst, 'reload schema';
