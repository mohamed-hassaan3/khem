-- KHEM — body mist descriptions carry their own fragrance's notes.
-- Applied by `npm run db:migrate`. Idempotent. (prompts/seo-ai-search.md,
-- follow-up approved by the owner 2026-12-12.)
--
-- One fragrance, three forms: eau de parfum, body mist, hair mist. The hair
-- mists already describe their perfume's accord; the four body mists did not —
-- each named another fragrance's notes (Onyx Night's said "the Amber accord,
-- blood orange, red amber, and benzoin"; Sunlit Citrine's Opal's; Ivory
-- Temple's Lapis's; Silk Serenity's Turquoise's). Copy written for the
-- Gemstone accords, then renamed.
--
-- The notes below are the perfume's own (`"Product"."topNotes"` /
-- `heartNotes` / `baseNotes` on the eau de parfum, the same ones its hair mist
-- names). Sentence shape and length are kept; only the notes, and any
-- character line that described the wrong fragrance, change.
--
-- Each update is guarded on the wrong copy it replaces, so a second apply
-- matches nothing and a description an editor has since rewritten in the
-- admin is left alone.
--
-- After applying:
--   - `0087_product_updated_at.sql` stamps "updatedAt", so the sitemap dates
--     the four pages; the product pages pick the text up within their 15-min
--     ISR window (an SQL edit announces nothing).
--   - `0073_product_embedding_invalidation.sql` clears the four embeddings
--     because the search text changed: run `npm run embed` to restore them
--     (until then those four fall back to lexical search).
--   - No table or column changes: no PostgREST reload needed.
--
-- NOT changed here: the four mists' "IngredientUsage" rows (the "key
-- ingredients" block) also differ between a perfume and its mists. Which
-- materials each form really contains is a house decision, not a copy fix.

update public."Product"
   set description    = 'A fine mist carrying the ONYX NIGHT accord, frankincense, black oud, and amber, over skin and hair. Light enough to wear on its own through the day, and made to be layered beneath the eau de parfum it shares its heart with.',
       description_ar = 'رذاذ رفيع يحمل أكورد ONYX NIGHT — لبان، وعود أسود، وعنبر — على البشرة والشعر. خفيف بما يكفي ليُرتدى وحده طوال النهار، ومصنوع ليُطبَّق تحت ماء العطر الذي يشاركه قلبه.'
 where slug = 'onyx-night-body-mist'
   and description like 'A fine mist carrying the Amber accord%';

update public."Product"
   set description    = 'The SUNLIT CITRINE accord as a mist of golden amber, saffron, and immortelle, sprayed over skin and hair. Warm and almost weightless, it settles differently on everyone who wears it.',
       description_ar = 'أكورد SUNLIT CITRINE رذاذًا — عنبر ذهبي، وزعفران، وخالدة، يُرشّ على البشرة والشعر. دافئ ولا وزن له تقريبًا، ويستقرّ على كل من يرتديه استقرارًا مختلفًا.'
 where slug = 'sunlit-citrine-body-mist'
   and description like '%aldehydes, silver iris, and white amber%';

update public."Product"
   set description    = 'The IVORY TEMPLE accord as a mist of solar musk, saffron, and white amber. Bright and soft on the skin, and the one to reach for when a full eau de parfum would be too much.',
       description_ar = 'أكورد IVORY TEMPLE رذاذًا — مسك شمسي، وزعفران، وعنبر أبيض. مشرق وناعم على البشرة، وهو ما تمدّ يدك إليه حين يكون ماء العطر الكامل أكثر من اللازم.'
 where slug = 'ivory-temple-body-mist'
   and description like '%blue iris, violet leaf, and cashmere wood%';

update public."Product"
   set description    = 'The SILK SERENITY accord is a mist of white lotus, water lily, and white musk, misted over skin and hair after sun or shower. The lightest thing the house makes, and the one that disappears fastest in the heat.',
       description_ar = 'أكورد SILK SERENITY رذاذًا — لوتس أبيض، وزنبق الماء، ومسك أبيض، يُرذّ على البشرة والشعر بعد الشمس أو الاستحمام. أخفّ ما تصنعه الدار، وأسرعها تلاشيًا في الحرّ.'
 where slug = 'silk-serenity-body-mist'
   and description like '%neroli, sea salt, and white musk%';

-- Verify (read-only):
--   select slug, left(description, 80) from public."Product"
--    where slug like '%-body-mist' order by slug;
