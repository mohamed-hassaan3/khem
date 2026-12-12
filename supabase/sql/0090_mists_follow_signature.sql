-- KHEM — the mists belong to the Signature fragrances, not the Gemstone ones.
-- Applied by `npm run db:migrate`. Data only, idempotent.
-- (prompts/boutique-opening-soon-and-mist-ingredients.md, approved 2026-12-12.)
--
-- The body and hair mists were first made for the Gemstone accords (Amber,
-- Opal, Lapis, Turquoise) and later renamed onto the four Signature perfumes
-- (0046, 0084). One fragrance is now one product in three forms: eau de
-- parfum, body mist and hair mist. The renames left Gemstone content behind;
-- 0089 fixed the descriptions, and this file fixes the rest:
--
--   1. Key ingredients ("IngredientUsage"): each mist gets exactly its
--      perfume's rows (same ingredient, same order). Silk Serenity's perfume
--      has none, so its mists end up with none and the block hides itself,
--      instead of showing Lapis's and Turquoise's.
--   2. Scent families ("ScentProfileProduct"): a mist keeps only the families
--      its perfume belongs to. Silk Serenity is skipped: its perfume belongs to
--      no family yet (set it in the admin; see the note at the end).
--   3. Body mist stories (EN + AR): rewritten around the perfume's accord; each
--      is guarded on the Gemstone text it replaces.
--   4. Body mist photo descriptions (alt, alt_ar): the Arabic ones still named
--      Amber/Opal/Lapis/Turquoise, and the English ones described scenes the
--      photographs do not show. Rewritten from the photographs themselves.
--   5. The contact page: the boutique line says it is opening soon, and the
--      hours line loses a typo and a wrong time zone.
--
-- NOT changed: the hair mist photographs. All twelve show the old ROOM SPRAY
-- bottle and box; they need new photography, not a data fix.
--
-- After applying:
--   - run `npm run embed`. The story is part of "search_document" (0004), so
--     0073 clears the four body mists' embeddings; until then they fall back to
--     lexical search.
--   - run `npm run db:dump` to bring `supabase/seed/*.json` back in line (the
--     seed is an export of the database, not hand-edited).
--   - no PostgREST reload (no schema change). 0087 stamps "updatedAt" on the
--     touched products; pages pick the change up within their 15-min window.

-- One transaction: `npm run db:migrate` wraps each file in its own.

-- 1. Key ingredients ----------------------------------------------------------

delete from public."IngredientUsage"
 where "productSlug" in ('onyx-night-body-mist', 'onyx-night-hair-mist', 'sunlit-citrine-body-mist', 'sunlit-citrine-hair-mist', 'ivory-temple-body-mist', 'ivory-temple-hair-mist', 'silk-serenity-body-mist', 'silk-serenity-hair-mist');

insert into public."IngredientUsage" (id, "ingredientId", "productSlug", name, "sortOrder")
select u."ingredientId" || '-' || m.slug, u."ingredientId", m.slug, m.name, u."sortOrder"
  from public."IngredientUsage" u
  join public."Product" m
    on m.slug in (u."productSlug" || '-body-mist', u."productSlug" || '-hair-mist')
 where u."productSlug" in ('onyx-night', 'sunlit-citrine', 'ivory-temple', 'silk-serenity')
on conflict ("ingredientId", "productSlug") do nothing;

-- 2. Scent families -----------------------------------------------------------

delete from public."ScentProfileProduct" s
 where s."productSlug" in ('onyx-night-body-mist', 'onyx-night-hair-mist', 'sunlit-citrine-body-mist', 'sunlit-citrine-hair-mist', 'ivory-temple-body-mist', 'ivory-temple-hair-mist')
   and not exists (
     select 1 from public."ScentProfileProduct" p
      where p."profileSlug" = s."profileSlug"
        and p."productSlug" = regexp_replace(s."productSlug", '-(body|hair)-mist$', '')
   );

-- 3. Body mist stories --------------------------------------------------------

update public."Product"
   set story = 'Frankincense was burned in temple courtyards long before anyone wore it, something a room wore, not a person. The body mist is the house''s concession to a modern morning: the same frankincense, black oud and amber as ONYX NIGHT, loosened until they sit on skin without announcing themselves. Sprayed at the shoulders it holds through a working day, and it deepens rather than fades when the eau de parfum goes over it.',
       story_ar = 'كان اللبان يُحرق في أفنية المعابد قبل أن يرتديه أحد بزمن طويل — عطرًا ترتديه الغرفة لا الإنسان. وهذا الرذاذ هو تنازل الدار للصباح المعاصر: اللبان والعود الأسود والعنبر نفسها في ONYX NIGHT، مخفَّفة حتى تستقرّ على البشرة دون أن تعلن عن نفسها. رشّة عند الكتفين تكفي ليوم عمل كامل، ويزداد عمقًا - لا خفوتًا - حين يأتي ماء العطر فوقه.'
 where slug = 'onyx-night-body-mist'
   and story like 'Amber began%';

update public."Product"
   set story = 'SUNLIT CITRINE was composed for the hour after bathing, when skin is warm and takes scent too readily. Golden amber and pink pepper give it its light; saffron and immortelle keep that warmth from going thin. It is the lightest way into the accord; worn alone it reads almost as sun on skin, and layered it turns the eau de parfum quieter and longer.',
       story_ar = 'رُكِّب SUNLIT CITRINE للساعة التي تلي الاستحمام، حين تكون البشرة دافئة وتلتقط العطر بسهولة مفرطة. العنبر الذهبي والفلفل الوردي يمنحانه ضوءه، والزعفران والخالدة يحفظان ذلك الدفء من أن يرقّ. هو أخفّ مدخل إلى الأكورد — وحده يكاد يُقرأ كشمس على البشرة؛ وفوق ماء العطر يجعله أهدأ وأطول بقاءً.'
 where slug = 'sunlit-citrine-body-mist'
   and story like '%Aldehydes and silver iris%';

update public."Product"
   set story = 'IVORY TEMPLE was composed for the first light on the temple stone. Solar musk, saffron and white amber keep something of that dawn warmth; the mist sits a little away from the skin rather than melting into it. It is the one to reach for on a day too warm for the eau de parfum, and the one that layers cleanest beneath it.',
       story_ar = 'رُكِّب IVORY TEMPLE لأول ضوء يلامس حجر المعبد. يحتفظ المسك الشمسي والزعفران والعنبر الأبيض بشيء من دفء ذلك الفجر، فيستقرّ الرذاذ على مبعدة قليلة من البشرة بدل أن يذوب فيها. هو ما تختاره في يوم أدفأ من أن يحتمل ماء العطر، وهو الأنظف حين يُطبَّق تحته.'
 where slug = 'ivory-temple-body-mist'
   and story like '%Blue iris, violet leaf and cashmere wood%';

update public."Product"
   set story = 'The lightest thing the house makes, and deliberately so. White lotus, water lily and white musk, misted over skin after sun or shower, where anything heavier would sit wrongly. It does not last the day and is not meant to; this is the fragrance of the hour just after water, and the house would rather it were reapplied than made to endure.',
       story_ar = 'أخفّ ما تصنعه الدار، وعن قصد. لوتس أبيض وزنبق الماء ومسك أبيض، تُرذّ على البشرة بعد الشمس أو الاستحمام، حيث يستقرّ أي شيء أثقل في غير موضعه. لا يدوم اليوم كلّه، ولم يُصنع ليدوم. هذا عطر الساعة التي تلي الماء مباشرة، والدار تفضّل أن يُعاد رشّه على أن يُثقَل ليبقى.'
 where slug = 'silk-serenity-body-mist'
   and story like '%Neroli, sea salt and white musk%';

-- 4. Body mist photo descriptions ---------------------------------------------
--
-- The three photographs per body mist, by file name: the bottle alone
-- (body-mist-*), the gift tube alone (box-*-body), and the two together
-- (bottle-box-*-body).

update public."ProductImage"
   set alt = 'The ONYX NIGHT body mist: a deep blue bottle with a black wooden cap on pale stone, beside dark rock and white blossoms', alt_ar = 'بخّاخ الجسم ONYX NIGHT: زجاجة زرقاء داكنة بغطاء خشبي أسود على حجر فاتح، بجانب صخرة داكنة وأزهار بيضاء'
 where "productSlug" = 'onyx-night-body-mist'
   and lower(url) like '%/body-mist-%';

update public."ProductImage"
   set alt = 'The ONYX NIGHT body mist in its ivory gift tube, on pale stone beside white blossoms', alt_ar = 'بخّاخ الجسم ONYX NIGHT في أنبوب الهدية العاجي، على حجر فاتح بجانب أزهار بيضاء'
 where "productSlug" = 'onyx-night-body-mist'
   and lower(url) like '%/box-onyx-night-body.%';

update public."ProductImage"
   set alt = 'The ONYX NIGHT body mist bottle beside its ivory gift tube, on pale stone', alt_ar = 'زجاجة بخّاخ الجسم ONYX NIGHT بجانب أنبوب الهدية العاجي، على حجر فاتح'
 where "productSlug" = 'onyx-night-body-mist'
   and lower(url) like '%/bottle-box-onyx-night-body.%';

update public."ProductImage"
   set alt = 'The SUNLIT CITRINE body mist: a deep blue bottle with a black wooden cap on pale stone, beside dark rock and white blossoms', alt_ar = 'بخّاخ الجسم SUNLIT CITRINE: زجاجة زرقاء داكنة بغطاء خشبي أسود على حجر فاتح، بجانب صخرة داكنة وأزهار بيضاء'
 where "productSlug" = 'sunlit-citrine-body-mist'
   and lower(url) like '%/body-mist-%';

update public."ProductImage"
   set alt = 'The SUNLIT CITRINE body mist in its ivory gift tube, on pale stone beside white blossoms', alt_ar = 'بخّاخ الجسم SUNLIT CITRINE في أنبوب الهدية العاجي، على حجر فاتح بجانب أزهار بيضاء'
 where "productSlug" = 'sunlit-citrine-body-mist'
   and lower(url) like '%/box-sunlit-citrine-body.%';

update public."ProductImage"
   set alt = 'The SUNLIT CITRINE body mist bottle beside its ivory gift tube, on pale stone', alt_ar = 'زجاجة بخّاخ الجسم SUNLIT CITRINE بجانب أنبوب الهدية العاجي، على حجر فاتح'
 where "productSlug" = 'sunlit-citrine-body-mist'
   and lower(url) like '%/bottle-box-sunlit-citrine-body.%';

update public."ProductImage"
   set alt = 'The IVORY TEMPLE body mist: a deep blue bottle with a black wooden cap on pale stone, beside dark rock and white blossoms', alt_ar = 'بخّاخ الجسم IVORY TEMPLE: زجاجة زرقاء داكنة بغطاء خشبي أسود على حجر فاتح، بجانب صخرة داكنة وأزهار بيضاء'
 where "productSlug" = 'ivory-temple-body-mist'
   and lower(url) like '%/body-mist-%';

update public."ProductImage"
   set alt = 'The IVORY TEMPLE body mist in its ivory gift tube, on pale stone beside white blossoms', alt_ar = 'بخّاخ الجسم IVORY TEMPLE في أنبوب الهدية العاجي، على حجر فاتح بجانب أزهار بيضاء'
 where "productSlug" = 'ivory-temple-body-mist'
   and lower(url) like '%/box-ivory-temple-body.%';

update public."ProductImage"
   set alt = 'The IVORY TEMPLE body mist bottle beside its ivory gift tube, on pale stone', alt_ar = 'زجاجة بخّاخ الجسم IVORY TEMPLE بجانب أنبوب الهدية العاجي، على حجر فاتح'
 where "productSlug" = 'ivory-temple-body-mist'
   and lower(url) like '%/bottle-box-ivory-temple-body.%';

update public."ProductImage"
   set alt = 'The SILK SERENITY body mist: a deep blue bottle with a black wooden cap on pale stone, beside dark rock and white blossoms', alt_ar = 'بخّاخ الجسم SILK SERENITY: زجاجة زرقاء داكنة بغطاء خشبي أسود على حجر فاتح، بجانب صخرة داكنة وأزهار بيضاء'
 where "productSlug" = 'silk-serenity-body-mist'
   and lower(url) like '%/body-mist-%';

update public."ProductImage"
   set alt = 'The SILK SERENITY body mist in its ivory gift tube, on pale stone beside white blossoms', alt_ar = 'بخّاخ الجسم SILK SERENITY في أنبوب الهدية العاجي، على حجر فاتح بجانب أزهار بيضاء'
 where "productSlug" = 'silk-serenity-body-mist'
   and lower(url) like '%/box-silk-serenity-body.%';

update public."ProductImage"
   set alt = 'The SILK SERENITY body mist bottle beside its ivory gift tube, on pale stone', alt_ar = 'زجاجة بخّاخ الجسم SILK SERENITY بجانب أنبوب الهدية العاجي، على حجر فاتح'
 where "productSlug" = 'silk-serenity-body-mist'
   and lower(url) like '%/bottle-box-silk-serenity-body.%';

-- 5. The contact page's boutique line ------------------------------------------
--
-- Guarded on the old value: if it was already edited in the admin
-- (Settings → Contact channels), this matches nothing.

update public."ContactChannel"
   set value    = 'New Cairo, Cairo. Opening soon.',
       value_ar = 'القاهرة الجديدة، القاهرة. يُفتتح قريبًا.'
 where id = 'boutique'
   and value = 'New Cairo City, Cairo Governorate, Egypt.';

-- The hours, as edited in the admin on 2026-12-12, carried a stray space in
-- the Arabic ("12 :00") and "GMT+2", which is wrong half the year: Egypt moves
-- to GMT+3 in summer. Guarded on that exact text.

update public."ContactChannel"
   set value    = '10:00 AM – 12:00 AM (midnight), Cairo time · Online orders 24/7',
       value_ar = '10:00 صباحًا – 12:00 منتصف الليل بتوقيت القاهرة · الطلب أونلاين على مدار الساعة'
 where id = 'hours'
   and value = '10:00 AM – 12:00 AM (GMT+2)'
   and value_ar = '10:00 صباحًا – 12 :00 صباحًا (توقيت غرينتش +2)';


-- Verify (read-only):
--
--   select "productSlug", string_agg("ingredientId", ', ' order by "sortOrder")
--     from public."IngredientUsage"
--    where "productSlug" similar to '(onyx-night|sunlit-citrine|ivory-temple|silk-serenity)%'
--    group by 1 order by 1;
--   -- each mist lists exactly what its perfume lists.
--
-- When Silk Serenity's perfume gets its ingredients and families in the admin,
-- copy them to its two mists by re-running sections 1 and 2 above with
-- 'silk-serenity' added to the family list in section 2.
