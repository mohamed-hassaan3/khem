-- KHEM — hair mists are readable in their scent families.
--
-- Regression from 0084 (Room Spray → Hair Mist): the anon/authenticated read
-- policy on "ScentProfileProduct" (0072a) still listed ROOM_SPRAY and the HOME
-- kind, so the four hair mists — 16 membership rows — stopped being readable
-- and fell out of the family pages (Oriental, Floral, …) and every surface that
-- reads membership through the public client. Found 2026-12-04.
--
-- The policy now mirrors `isScentItem()` in src/lib/product-types.ts exactly:
-- PERFUME, BODY_MIST, HAIR_MIST, or an untyped product in a FRAGRANCE or BODY
-- collection; never a DISCOVERY or GIFT collection.
--
-- Policy only; no data changes. Idempotent.

drop policy if exists "Scent profile products are readable with products" on public."ScentProfileProduct";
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

notify pgrst, 'reload schema';
