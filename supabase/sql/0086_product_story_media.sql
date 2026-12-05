-- KHEM — the perfume page's story, materials and media
-- (prompts/pdp-materials-story.md, approved 2026-12-04).
--
-- 1. "Product": a film per perfume and a bottle cut-out for the bottom bar.
-- 2. "ProductMaterial": three materials per perfume, one per stage of the
--    pyramid, each a row of the existing "Ingredient" library plus a line of
--    its own.
-- 3. "OilsStory" + "OilsStep": the natural-oils block shown on every perfume
--    page, editable in Admin → Content → Natural oils. The supplier is never
--    named (owner, 2026-12-03).
--
-- Additive and idempotent: old code ignores the new columns and tables, so
-- this can be applied before the code that reads them is deployed.

-- 1. Product media ------------------------------------------------------------
alter table public."Product"
  add column if not exists "filmUrl" text,
  add column if not exists "bottleCutoutUrl" text,
  add column if not exists "bottleCutoutAlt" text,
  add column if not exists "bottleCutoutAlt_ar" text;

-- Re-grant every column but the cost, as 0062 established: a new column is
-- otherwise invisible to the storefront's publishable key.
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

-- 2. Materials ----------------------------------------------------------------
create table if not exists public."ProductMaterial" (
  id text primary key default gen_random_uuid()::text,
  "productSlug" text not null references public."Product"(slug)
    on update cascade on delete cascade,
  "ingredientId" text not null references public."Ingredient"(id)
    on update cascade on delete restrict,
  tier text not null check (tier in ('TOP', 'HEART', 'BASE')),
  line text,
  line_ar text,
  "updatedAt" timestamptz not null default now(),
  unique ("productSlug", tier)
);

create index if not exists product_material_product_idx
  on public."ProductMaterial" ("productSlug");

alter table public."ProductMaterial" enable row level security;

drop policy if exists "Product materials are readable with their product" on public."ProductMaterial";
create policy "Product materials are readable with their product"
  on public."ProductMaterial" for select to anon, authenticated
  using (
    exists (
      select 1 from public."Product" p
       where p.slug = "ProductMaterial"."productSlug"
         and p."isArchived" = false
         and p."deletedAt" is null
    )
  );

grant select on public."ProductMaterial" to anon, authenticated;
grant all on public."ProductMaterial" to service_role;

-- 3. The natural-oils block ---------------------------------------------------
create table if not exists public."OilsStory" (
  id text primary key default 'house' check (id = 'house'),
  eyebrow text not null,
  eyebrow_ar text,
  title text not null,
  title_ar text,
  body text not null,
  body_ar text,
  pillars jsonb not null default '[]'::jsonb
    check (jsonb_typeof(pillars) = 'array'),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."OilsStep" (
  id text primary key,
  "sortOrder" integer not null default 0,
  title text not null,
  title_ar text,
  body text not null,
  body_ar text,
  "imageUrl" text,
  "imageAlt" text,
  "imageAlt_ar" text,
  "updatedAt" timestamptz not null default now()
);

alter table public."OilsStory" enable row level security;
alter table public."OilsStep" enable row level security;

drop policy if exists "Oils story is public" on public."OilsStory";
create policy "Oils story is public" on public."OilsStory"
  for select to anon, authenticated using (true);
drop policy if exists "Oils steps are public" on public."OilsStep";
create policy "Oils steps are public" on public."OilsStep"
  for select to anon, authenticated using (true);

grant select on public."OilsStory", public."OilsStep" to anon, authenticated;
grant all on public."OilsStory", public."OilsStep" to service_role;

insert into public."OilsStory" (id, eyebrow, eyebrow_ar, title, title_ar, body, body_ar, pillars)
values (
  'house',
  'What is inside the bottle',
  'ما في داخل القارورة',
  'Natural oils, from Grasse.',
  'زيوت طبيعية من غراس.',
  $t$Every KHEM creation is built on natural, certified oils from a perfumery-oil house in Grasse, France. The journey from flower to flacon is short, and every step can be named.$t$,
  $t$كل إبداع من كِيم مبنيّ على زيوت طبيعية معتمدة من دار زيوت عطرية في غراس بفرنسا. الرحلة من الزهرة إلى القارورة قصيرة، ويمكن تسمية كل خطوة فيها.$t$,
  $j$[
    {"title": "Natural", "title_ar": "طبيعي", "text": "Botanical oils", "text_ar": "زيوت نباتية"},
    {"title": "Certified", "title_ar": "معتمد", "text": "Certified sources", "text_ar": "مصادر معتمدة"},
    {"title": "Grasse", "title_ar": "غراس", "text": "Distilled in France", "text_ar": "مقطّرة في فرنسا"}
  ]$j$::jsonb
)
on conflict (id) do nothing;

insert into public."OilsStep" (id, "sortOrder", title, title_ar, body, body_ar, "imageUrl", "imageAlt", "imageAlt_ar")
values
  ('botanicals', 0, 'The botanicals', 'النباتات',
   $t$Frankincense, rose, oud, jasmine, saffron — the materials the house is named for, grown where they have always grown.$t$,
   $t$اللبان والورد والعود والياسمين والزعفران — المواد التي تحمل الدار اسمها، تُزرع حيث نمت دائمًا.$t$,
   '/home/gallery/ingredients.jpg', 'Blue lotus, jasmine, rose, frankincense, saffron, oud and amber resin on marble', 'لوتس أزرق وياسمين وورد ولبان وزعفران وعود وعنبر على رخام'),
  ('grasse', 1, 'Distilled in Grasse', 'مقطّرة في غراس',
   $t$Natural, certified perfume oils from a perfumery-oil house in Grasse, the French capital of perfume.$t$,
   $t$زيوت عطرية طبيعية معتمدة من دار زيوت عطرية في غراس، عاصمة العطر الفرنسية.$t$,
   '/home/gallery/ingredients.jpg', 'Amber resin and rose petals on marble', 'عنبر وبتلات ورد على رخام'),
  ('composed', 2, 'Composed by KHEM', 'من تركيب كِيم',
   $t$The house writes the accord: the Egyptian ritual, told in French oils.$t$,
   $t$تكتب الدار الأكورد: الطقس المصري، مرويًّا بزيوت فرنسية.$t$,
   '/home/gallery/heritage.jpg', 'A temple hall in warm light', 'قاعة معبد في ضوء دافئ'),
  ('finished', 3, 'Finished by hand', 'مُتمَّمة يدويًا',
   $t$Blown glass, gilded leaf by leaf, sealed before it reaches you.$t$,
   $t$زجاج منفوخ، مذهَّب ورقةً ورقة، ومختوم قبل أن يصل إليك.$t$,
   '/home/gallery/craft.jpg', 'Gold leaf laid on a flacon by hand', 'ورق ذهب يوضع على قارورة يدويًا')
on conflict (id) do nothing;

notify pgrst, 'reload schema';
