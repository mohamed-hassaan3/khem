-- KHEM — Silk Serenity: one set of key ingredients and scent families for all
-- three forms. Applied by `npm run db:migrate`, after 0090. Data only,
-- idempotent.
--
-- 0090 copies each Signature perfume's ingredients and families onto its two
-- mists, but Silk Serenity's perfume had none, so 0090 left its mists without
-- ingredients and skipped its families. The owner confirmed on 2026-12-12 that
-- the values on the Silk Serenity body mist are the right ones for the whole
-- fragrance:
--
--   key ingredients  Neroli, Ambergris (in that order)
--   scent families   Floral, Fresh, Oriental
--
-- They are written out here rather than copied from the body mist, because
-- 0090 has already replaced the body mist's rows by the time this runs.
--
-- After applying: `npm run embed` is not needed (neither table is in the search
-- text). 0087 stamps "updatedAt" on the three products.

-- Key ingredients: the same two rows on the perfume and both mists.
delete from public."IngredientUsage"
 where "productSlug" in ('silk-serenity', 'silk-serenity-body-mist', 'silk-serenity-hair-mist');

insert into public."IngredientUsage" (id, "ingredientId", "productSlug", name, "sortOrder")
select i.id || '-' || p.slug, i.id, p.slug, p.name, i.sort
  from (values ('neroli', 3), ('ambergris', 6)) as i(id, sort)
  cross join public."Product" p
 where p.slug in ('silk-serenity', 'silk-serenity-body-mist', 'silk-serenity-hair-mist')
on conflict ("ingredientId", "productSlug") do nothing;

-- Scent families: exactly Floral, Fresh, Oriental on all three.
delete from public."ScentProfileProduct"
 where "productSlug" in ('silk-serenity', 'silk-serenity-body-mist', 'silk-serenity-hair-mist')
   and "profileSlug" not in ('floral', 'fresh', 'oriental');

-- A new member goes to the end of its family's running order.
insert into public."ScentProfileProduct" ("profileSlug", "productSlug", "sortOrder")
select f.slug, p.slug,
       coalesce((select max(s."sortOrder") from public."ScentProfileProduct" s
                  where s."profileSlug" = f.slug), -1)
         + row_number() over (partition by f.slug order by p.slug)
  from (values ('floral'), ('fresh'), ('oriental')) as f(slug)
  cross join public."Product" p
 where p.slug in ('silk-serenity', 'silk-serenity-body-mist', 'silk-serenity-hair-mist')
   and not exists (select 1 from public."ScentProfileProduct" s
                    where s."profileSlug" = f.slug and s."productSlug" = p.slug);

-- Verify (read-only):
--   select "productSlug", string_agg("ingredientId", ', ' order by "sortOrder")
--     from public."IngredientUsage" where "productSlug" like 'silk-serenity%' group by 1;
--   select "productSlug", string_agg("profileSlug", ', ' order by "profileSlug")
--     from public."ScentProfileProduct" where "productSlug" like 'silk-serenity%' group by 1;
