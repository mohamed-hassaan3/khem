-- 0119 — Collection flow styles: the admin's overrides for the collection
-- flows' art direction (prompts/collections-flow-admin.md, approved 2026-12-17).
--
-- "Collection"."flowStyle" — per house: position in The Houses, hidden from
--   them, atmosphere colour, door bottles.
-- "Product"."flowStyle"    — per perfume: position in its flow; Signature's
--   hour, ink, sky, sun and tone; Gemstone's stone colour and iridescence.
--
-- Both hold only what the admin changed: the designed values live in code
-- (src/components/collections/flow/palettes.ts) and an empty column means
-- "as designed". The shape is validated by zod on write and on read
-- (src/lib/collections/flow-style.ts); the database only insists on an object.
--
-- Additive and idempotent: old code ignores both columns, and the storefront
-- falls back to the design if this has not been applied yet.
-- (0114–0118 are taken: payment reminders and email banners.)

alter table public."Collection"
  add column if not exists "flowStyle" jsonb;

alter table public."Product"
  add column if not exists "flowStyle" jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'Collection_flowStyle_object') then
    alter table public."Collection"
      add constraint "Collection_flowStyle_object"
      check ("flowStyle" is null or jsonb_typeof("flowStyle") = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'Product_flowStyle_object') then
    alter table public."Product"
      add constraint "Product_flowStyle_object"
      check ("flowStyle" is null or jsonb_typeof("flowStyle") = 'object');
  end if;
end $$;

-- "Collection" is granted table-wide (0001), so its new column is already
-- readable. "Product" is granted column by column, every column but the cost
-- (0062): re-grant, or the storefront's publishable key cannot see the new one.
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

-- Checks: both columns exist, the cost is still hidden, the new column is visible.
do $$
begin
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'Collection' and column_name = 'flowStyle') then
    raise exception '0119: "Collection"."flowStyle" missing';
  end if;
  if not has_column_privilege('anon', 'public."Product"', 'flowStyle', 'select') then
    raise exception '0119: anon cannot read "Product"."flowStyle"';
  end if;
  if has_column_privilege('anon', 'public."Product"', 'costInCents', 'select') then
    raise exception '0119: anon can read "Product"."costInCents"';
  end if;
end $$;

notify pgrst, 'reload schema';
