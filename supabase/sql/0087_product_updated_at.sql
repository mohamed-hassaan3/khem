-- KHEM — "Product"."updatedAt" kept by the database
-- (prompts/seo-sitemap.md, decision 4, approved 2026-12-08).
--
-- The column has existed since 0001 but nothing kept it honest: the admin set
-- it by hand on the product form, archive and story saves, while photograph,
-- material and note changes — and every edit made in the SQL Editor or by a
-- migration — left it behind. The sitemap now publishes it as <lastmod>, so it
-- has to be true.
--
-- 1. A BEFORE UPDATE trigger on "Product" stamps now() whenever anything the
--    page shows changed. It ignores the columns that are not content:
--      embedding, search_document, search_document_ar  (search plumbing; a
--        re-embed is not an edit — and 0073's nested "embedding = null"
--        update must not count as one),
--      search_vector, search_vector_ar                 (generated),
--      "updatedAt"                                      (itself).
--    A statement that changes only those keeps whatever "updatedAt" it set, so
--    the app's existing explicit writes keep working unchanged.
-- 2. AFTER INSERT/UPDATE/DELETE triggers on the three tables a product page
--    reads beside its own row — "ProductImage", "ProductMaterial",
--    "IngredientUsage" — touch the parent product. On an UPDATE both the old
--    and the new slug are touched, so moving a row between products dates both.
--    `now()` is the transaction's start time, so replacing four photographs in
--    one transaction writes the product once, not eight times.
--
-- Stock changes count as changes (an out-of-stock page *is* a different page);
-- the stock RPCs in 0042 already stamped "updatedAt" themselves.
--
-- Idempotent (create or replace / drop trigger if exists). No table or column
-- changes, nothing the API exposes changes, so no PostgREST reload is needed.
-- Safe to apply before or after the code that reads it is deployed.

-- 1. "Product" -------------------------------------------------------------------

create or replace function public.product_touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  -- Columns whose change is not a change to the page.
  ignored constant text[] := array[
    'embedding',
    'search_document',
    'search_document_ar',
    'search_vector',
    'search_vector_ar',
    'updatedAt'
  ];
begin
  if (pg_catalog.to_jsonb(new) operator(pg_catalog.-) ignored)
     is distinct from
     (pg_catalog.to_jsonb(old) operator(pg_catalog.-) ignored)
  then
    new."updatedAt" := pg_catalog.now();
  end if;
  return new;
end;
$$;

drop trigger if exists product_touch_updated_at on public."Product";
create trigger product_touch_updated_at
  before update on public."Product"
  for each row
  execute function public.product_touch_updated_at();

-- 2. The tables a product page reads beside its own row ---------------------------

create or replace function public.product_child_touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op in ('INSERT', 'UPDATE') then
    update public."Product"
       set "updatedAt" = pg_catalog.now()
     where slug = new."productSlug"
       and "updatedAt" is distinct from pg_catalog.now();
  end if;

  if tg_op = 'DELETE'
     or (tg_op = 'UPDATE' and old."productSlug" is distinct from new."productSlug")
  then
    update public."Product"
       set "updatedAt" = pg_catalog.now()
     where slug = old."productSlug"
       and "updatedAt" is distinct from pg_catalog.now();
  end if;

  return null;
end;
$$;

drop trigger if exists product_image_touch_product on public."ProductImage";
create trigger product_image_touch_product
  after insert or update or delete on public."ProductImage"
  for each row
  execute function public.product_child_touch_updated_at();

drop trigger if exists product_material_touch_product on public."ProductMaterial";
create trigger product_material_touch_product
  after insert or update or delete on public."ProductMaterial"
  for each row
  execute function public.product_child_touch_updated_at();

drop trigger if exists ingredient_usage_touch_product on public."IngredientUsage";
create trigger ingredient_usage_touch_product
  after insert or update or delete on public."IngredientUsage"
  for each row
  execute function public.product_child_touch_updated_at();

-- Verify after applying (read-only):
--
--   select tgname, tgrelid::regclass
--     from pg_trigger
--    where tgname in ('product_touch_updated_at', 'product_image_touch_product',
--                     'product_material_touch_product', 'ingredient_usage_touch_product');
--   -- → 4 rows
--
--   select slug, "updatedAt" from public."Product" order by "updatedAt" desc limit 3;
--   -- after changing a product's photo order in the admin, that product is first.
