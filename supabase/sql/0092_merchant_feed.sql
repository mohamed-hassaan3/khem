-- KHEM — "Product"."excludeFromShopping"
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

-- Verification (run after applying):
--   select count(*) filter (where "excludeFromShopping") as excluded,
--          count(*)                                     as total
--     from public."Product";
--   -- → excluded = 0, total = your product count
--   select has_column_privilege('anon', 'public."Product"', 'excludeFromShopping', 'select');
--   -- → true
--   select has_column_privilege('anon', 'public."Product"', 'costInCents', 'select');
--   -- → false

notify pgrst, 'reload schema';
