-- KHEM — Room Spray becomes Hair Mist, sold from Body Care
-- (prompts/hair-mist-under-body-care.md, approved 2026-12-03).
--
-- The four room sprays keep their names and photographs and become hair mists:
-- type HAIR_MIST, 100 ml, new SKU, new wording in English and Arabic, a
-- collection of their own under Body Care. Body Mist also moves to 100 ml.
-- Home Fragrance is left with no collection and is disabled, not deleted.
--
-- Requires 0083 (the enum value) and the application code that knows
-- HAIR_MIST: the storefront validates every row's type against its own list,
-- so this must not run before that code is deployed.
--
-- Order matters. Renaming a collection's slug cascades into "Product" and fires
-- `product_type_matches_kind()` on every product in it, so the collection
-- moves to Body Care first (kind follows the category through
-- `collection_kind_from_category()`), the products are re-typed second, and
-- the slugs are renamed last.
--
-- Idempotent: every statement is keyed on the old slug or guarded, so a second
-- run changes nothing. A snapshot of every touched row was taken first with
-- `scripts/backup-hair-mist-rows.ts`.

-- 1. The type rule: HAIR_MIST is measured in millilitres and sold from a BODY
--    collection. ROOM_SPRAY keeps its rule for any row that still carries it.
create or replace function public.product_type_matches_kind()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kind public."CollectionKind";
  v_type text := new."productType"::text;
begin
  if v_type is null or v_type in ('PERFUME', 'BODY_MIST', 'HAIR_MIST', 'ROOM_SPRAY') then
    if new."volumeMl" is null then
      raise exception
        'Product %: a % needs a volume in millilitres.',
        new.slug, coalesce(v_type, 'fragrance');
    end if;
  end if;

  if v_type is null then
    return new;
  end if;

  if v_type not in ('BODY_MIST', 'HAIR_MIST', 'ROOM_SPRAY') then
    return new;
  end if;

  select kind into v_kind
    from public."Collection"
   where slug = new."collectionSlug";

  if v_kind is null then
    raise exception 'Product %: collection % does not exist.',
      new.slug, new."collectionSlug";
  end if;

  if v_type in ('BODY_MIST', 'HAIR_MIST') and v_kind <> 'BODY' then
    raise exception 'Product %: % belongs to a BODY collection, not %.',
      new.slug, v_type, v_kind;
  end if;

  if v_type = 'ROOM_SPRAY' and v_kind <> 'HOME' then
    raise exception 'Product %: ROOM_SPRAY belongs to a HOME collection, not %.',
      new.slug, v_kind;
  end if;

  return new;
end;
$$;

revoke all on function public.product_type_matches_kind() from public, anon, authenticated;

-- 2. The one product-slug foreign key that did not follow a rename.
alter table public."ScentProfileProduct"
  drop constraint if exists "ScentProfileProduct_productSlug_fkey";
alter table public."ScentProfileProduct"
  add constraint "ScentProfileProduct_productSlug_fkey"
  foreign key ("productSlug") references public."Product"(slug)
  on update cascade on delete cascade;

-- 3. The collection moves to Body Care (its kind becomes BODY with it).
update public."Collection"
   set "categorySlug" = 'body-care',
       name = 'Hair Mist',
       name_ar = 'بخّاخ الشعر',
       description = $t$The KHEM accords, made for the hair. Lighter than the perfume, a hair mist moves when you move and leaves the scent where you have been.$t$,
       description_ar = $t$أكوردات كِيم مصنوعة للشعر. أخفّ من العطر، يتحرّك رذاذ الشعر مع حركتك ويترك العطر حيث مررت.$t$,
       subdescription = $t$The four Signature accords for the hair, worn alone or over their matching eau de parfum.$t$,
       subdescription_ar = $t$أكوردات Signature الأربعة للشعر، تُرتدى وحدها أو فوق ماء العطر المطابق لها.$t$,
       -- Until the owner uploads new collection photography in admin.
       "bannerUrl" = 'https://res.cloudinary.com/co1xzkhf/image/upload/v1790500142/room-spray-onyx-night.jpg',
       "bannerAlt" = 'The ONYX NIGHT hair mist bottle in low light',
       "bannerAlt_ar" = 'زجاجة بخّاخ الشعر ONYX NIGHT في ضوء خافت',
       "cardUrl" = 'https://res.cloudinary.com/co1xzkhf/image/upload/v1790500142/room-spray-onyx-night.jpg',
       "cardAlt" = 'The ONYX NIGHT hair mist bottle in low light',
       "cardAlt_ar" = 'زجاجة بخّاخ الشعر ONYX NIGHT في ضوء خافت',
       "updatedAt" = now()
 where slug = 'room-spray';

update public."Collection"
   set subdescription = $t$Light Signature accords for the skin, worn alone or layered beneath their matching fragrance.$t$,
       subdescription_ar = $t$أكوردات Signature الخفيفة للبشرة، تُرتدى وحدها أو تحت عطرها المطابق.$t$,
       "updatedAt" = now()
 where slug = 'body-mist'
   and subdescription like 'Light Gemstone accords%';

-- 4. The products become hair mists. Shared fields first, then each one's copy.
update public."Product"
   set "productType" = 'HAIR_MIST',
       "volumeMl" = 100,
       format = 'Hair Mist',
       format_ar = 'رذاذ للشعر',
       subtitle = 'Carried in the hair · Light · Everyday',
       subtitle_ar = 'يرافق الشعر · خفيف · ليومك',
       sku = replace(replace(sku, 'KHEM-HOM-', 'KHEM-HAI-'), '-200', '-100'),
       "updatedAt" = now()
 where "collectionSlug" = 'room-spray'
   and slug like '%-room-spray';

update public."Product" set
  description = $t$The ONYX NIGHT accord made for the hair: frankincense, black oud and amber, lighter than the eau de parfum. Misted over brushed hair, it moves when you move and leaves the incense where you have been.$t$,
  description_ar = $t$أكورد ONYX NIGHT مصنوع للشعر: اللبان والعود الأسود والعنبر، أخفّ من ماء العطر. يُرذّ على الشعر بعد تمشيطه، فيتحرّك معك ويترك أثر البخور حيث مررت.$t$,
  story = $t$Hair holds scent longer than skin and gives it back every time it moves. The hair mist carries the same frankincense and black oud as the eau de parfum, loosened so it sits lightly. Mist it from arm's length over dry, brushed hair, and wear the perfume of the same name on the skin beneath it.$t$,
  story_ar = $t$يحتفظ الشعر بالعطر أطول من البشرة، ويعيده مع كل حركة. يحمل رذاذ الشعر اللبان والعود الأسود ذاتهما في ماء العطر، بتركيز أخفّ يستقرّ برفق. رُذّه من مسافة ذراع على شعر جاف ممشّط، وضع العطر الذي يحمل الاسم نفسه على البشرة تحته.$t$
 where slug = 'onyx-night-room-spray';

update public."Product" set
  description = $t$The IVORY TEMPLE accord made for the hair: solar musk, saffron and jasmine sambac over white amber. Bright and warm, it catches the morning light every time the hair moves.$t$,
  description_ar = $t$أكورد IVORY TEMPLE مصنوع للشعر: المسك الشمسي والزعفران والياسمين السامباك فوق العنبر الأبيض. مشرق ودافئ، يلتقط ضوء الصباح مع كل حركة للشعر.$t$,
  story = $t$Ivory Temple was composed for the first light on the temple stone. In the hair it becomes a trail rather than a presence: solar musk and jasmine lifted each time the head turns, white amber settling underneath. Mist it after styling, over the eau de parfum, for a day that begins early and ends late.$t$,
  story_ar = $t$رُكِّب IVORY TEMPLE لأول ضوء يلامس حجر المعبد. وفي الشعر يصير أثراً لا حضوراً: مسك شمسي وياسمين يرتفعان مع كل التفاتة، وعنبر أبيض يستقرّ تحتهما. رُذّه بعد تصفيف الشعر، فوق ماء العطر، ليوم يبدأ مبكراً وينتهي متأخراً.$t$
 where slug = 'ivory-temple-room-spray';

update public."Product" set
  description = $t$The SILK SERENITY accord made for the hair: white lotus, water lily and white musk. Clean and cool, the lightest way to wear the accord, and the one for warm days.$t$,
  description_ar = $t$أكورد SILK SERENITY مصنوع للشعر: اللوتس الأبيض وزنبق الماء والمسك الأبيض. نقيّ وبارد، وهو أخفّ طريقة لارتداء الأكورد، والأنسب للأيام الدافئة.$t$,
  story = $t$The lotus closes at night and opens again with the sun; Silk Serenity keeps that freshness. In the hair, white lotus and water lily read as something just washed, with white musk holding them close. Mist it over dry hair after the shower or the sea, and again whenever you let your hair down.$t$,
  story_ar = $t$يُغلق اللوتس ليلاً ويتفتّح مع الشمس، وSILK SERENITY يحتفظ بهذه النضارة. في الشعر يبدو اللوتس الأبيض وزنبق الماء كشيء اغتُسل للتوّ، والمسك الأبيض يبقيهما قريبين. رُذّه على شعر جاف بعد الاستحمام أو البحر، وجدّده كلما أرخيت شعرك.$t$
 where slug = 'silk-serenity-room-spray';

update public."Product" set
  description = $t$The SUNLIT CITRINE accord made for the hair: golden amber, pink pepper and saffron over tonka bean. Warm and luminous, it moves with you through the day.$t$,
  description_ar = $t$أكورد SUNLIT CITRINE مصنوع للشعر: العنبر الذهبي والفلفل الوردي والزعفران فوق حبة التونكا. دافئ ومضيء، يتحرّك معك طوال اليوم.$t$,
  story = $t$Sunlit Citrine is the season's first light on resin. In the hair, golden amber and pink pepper rise first; saffron and orris give it its glow, and tonka keeps it warm into the evening. Mist it over brushed hair and wear the eau de parfum of the same name on the skin.$t$,
  story_ar = $t$SUNLIT CITRINE هو أول ضوء للموسم على الراتنج. في الشعر يرتفع العنبر الذهبي والفلفل الوردي أولاً، ويمنحه الزعفران والسوسن توهّجه، وتُبقيه حبة التونكا دافئاً حتى المساء. رُذّه على شعر ممشّط، وضع ماء العطر الذي يحمل الاسم نفسه على البشرة.$t$
 where slug = 'sunlit-citrine-room-spray';

-- Body Mist: 100 ml. Copy unchanged.
update public."Product"
   set "volumeMl" = 100, "updatedAt" = now()
 where "collectionSlug" = 'body-mist' and "volumeMl" = 200;

-- 5. Photographs: descriptions and captions spoke of rooms.
update public."ProductImage" set
  alt = 'The IVORY TEMPLE hair mist bottle against a warm wall',
  alt_ar = 'زجاجة بخّاخ الشعر IVORY TEMPLE أمام جدار دافئ'
 where "productSlug" = 'ivory-temple-room-spray';
update public."ProductImage" set
  caption = $t$Warm light on a warm wall — the hour this accord was composed for.$t$,
  caption_ar = $t$ضوء دافئ على جدار دافئ — الساعة التي رُكِّب لها هذا الأكورد.$t$
 where "productSlug" = 'ivory-temple-room-spray' and caption is not null;

update public."ProductImage" set
  alt = 'The ONYX NIGHT hair mist bottle in low light',
  alt_ar = 'زجاجة بخّاخ الشعر ONYX NIGHT في ضوء خافت'
 where "productSlug" = 'onyx-night-room-spray';
update public."ProductImage" set
  caption = $t$Low light, where the incense in it reads best.$t$,
  caption_ar = $t$ضوء خافت، حيث يُقرأ البخور فيه على أوضح وجه.$t$
 where "productSlug" = 'onyx-night-room-spray' and caption is not null;

update public."ProductImage" set
  alt = 'The SILK SERENITY hair mist bottle throwing blue light across dark stone',
  alt_ar = 'زجاجة بخّاخ الشعر SILK SERENITY تبعثر ضوءًا أزرق على حجر داكن'
 where "productSlug" = 'silk-serenity-room-spray';

update public."ProductImage" set
  alt = 'The SUNLIT CITRINE hair mist bottle against pale sea-lit stone',
  alt_ar = 'زجاجة بخّاخ الشعر SUNLIT CITRINE أمام حجر شاحب يضيئه البحر'
 where "productSlug" = 'sunlit-citrine-room-spray';
update public."ProductImage" set
  caption = $t$Pale stone, sea light — the morning this accord belongs to.$t$,
  caption_ar = $t$حجر شاحب وضوء بحر — الصباح الذي ينتمي إليه هذا الأكورد.$t$
 where "productSlug" = 'sunlit-citrine-room-spray' and caption is not null;

-- 6. Ingredient links carry a display name; some still read "Opal" / "Amber".
update public."IngredientUsage" u
   set name = p.name
  from public."Product" p
 where p.slug = u."productSlug"
   and u."productSlug" like '%-room-spray';

-- 7. Rename the slugs. Every reference follows (ON UPDATE CASCADE): images,
--    ingredient links, scent profiles, order lines, promotions, nav links.
update public."Product"
   set slug = replace(slug, '-room-spray', '-hair-mist')
 where slug in ('onyx-night-room-spray', 'ivory-temple-room-spray',
                'silk-serenity-room-spray', 'sunlit-citrine-room-spray');

update public."Collection"
   set slug = 'hair-mist'
 where slug = 'room-spray';

-- 8. The Temple Hearth gift set holds two Signature perfumes (owner,
--    2026-12-03) — no room spray, candle or incense. Its English contents
--    list already said so; the rest of the record did not.
update public."Product" set
  subtitle_ar = 'عطر Signature، يُهدى كاملاً',
  description = $t$Two Signature eaux de parfum, presented together: Onyx Night, the temple incense, and Sunlit Citrine, the season's first light on resin. Night and morning, given in one box.$t$,
  description_ar = $t$عطران من مجموعة Signature في علبة واحدة: ONYX NIGHT بخور المعبد، وSUNLIT CITRINE أول ضوء للموسم على الراتنج. الليل والصباح في هدية واحدة.$t$,
  format = 'Two Eaux de Parfum · 100 ml each',
  format_ar = 'عطران · 100 مل لكل منهما',
  includes = array['Onyx Night · Eau de Parfum 100 ml', 'Sunlit Citrine · Eau de Parfum 100 ml'],
  includes_ar = array['ONYX NIGHT · ماء عطر 100 مل', 'SUNLIT CITRINE · ماء عطر 100 مل'],
  "updatedAt" = now()
 where slug = 'temple-hearth-set'
   and format like 'Room Spray%';

update public."ProductImage"
   set alt_ar = 'مجموعة Signature أمام جدار داخلي داكن'
 where "productSlug" = 'temple-hearth-set'
   and alt_ar like '%للمكان%';

-- 9. The catalogue page no longer promises home scents.
update public."MerchPage" set
  description = $t$The complete KHEM catalogue: every fragrance, body care piece, discovery set and gift set in one place.$t$,
  description_ar = $t$كتالوج كِيم الكامل: كل العطور والعناية بالجسم وأطقم الاكتشاف والهدايا في مكان واحد.$t$,
  "updatedAt" = now()
 where slug = 'all-collections'
   and description like '%home scent%';

-- 10. Home Fragrance is removed (owner, 2026-12-03). It holds no collection
--     now; its nav link goes with it (ON DELETE CASCADE). Both rows are in
--     the snapshot. The HOME value of "CollectionKind" stays in the enum —
--     enum values cannot be dropped safely — but no row carries it.
delete from public."NavLink" where id = 'nav-home-fragrance';
delete from public."Category"
 where slug = 'home-fragrance'
   and not exists (select 1 from public."Collection" where "categorySlug" = 'home-fragrance');

-- 11. Refuse to commit a half-finished move.
do $$
begin
  if exists (select 1 from public."Product" where slug like '%-room-spray') then
    raise exception 'Room spray products remain after 0084.';
  end if;
  if exists (select 1 from public."Category" where slug = 'home-fragrance')
     or exists (select 1 from public."Collection" where kind = 'HOME') then
    raise exception 'Home Fragrance remains after 0084.';
  end if;
  if exists (select 1 from public."Product"
              where format ilike '%room spray%' or format_ar like '%للمكان%') then
    raise exception 'A product still names a room spray after 0084.';
  end if;
  if (select count(*) from public."Product"
       where "collectionSlug" = 'hair-mist' and "productType" = 'HAIR_MIST' and "volumeMl" = 100) <> 4 then
    raise exception 'Expected four 100 ml hair mists in hair-mist after 0084.';
  end if;
  if exists (select 1 from public."Collection" where slug = 'hair-mist' and kind <> 'BODY') then
    raise exception 'hair-mist is not a BODY collection after 0084.';
  end if;
end;
$$;

notify pgrst, 'reload schema';

-- Rollback (by hand, from the JSON snapshot): re-insert the Category and
-- NavLink rows, rename the slugs back, restore the Product / Collection /
-- ProductImage / IngredientUsage / MerchPage columns from the snapshot, and set
-- the collection's categorySlug back to 'home-fragrance'. The function change
-- in step 1 and the foreign key in step 2 are safe to leave in place.
