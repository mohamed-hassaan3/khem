-- KHEM — bottle cut-outs for every perfume and mist; the mists carry their
-- perfume's notes (prompts/ritual-pdp-perfume-parity.md, approved 2026-12-13).
--
-- 1. "Product"."bottleCutoutUrl" — the transparent bottle that stands in the
--    product page's bottom bar. The owner made 22 on Cloudinary; 21 are set
--    here. ivory-temple-hair-mist is deliberately left out: its file still
--    prints "ROOM SPRAY" on the label, the packaging 0093 retired. Upload a
--    corrected file from Admin → the product → Story & media.
--    Alt text follows the gallery's own phrasing ("The Kyphi flacon …"); names
--    stay in Latin script on /ar (0008).
--
-- 2. Notes. A mist is its perfume in another form, so each mist's six note
--    columns become a copy of the perfume that shares its name. Four mists
--    had none, and three had English notes without the Arabic. Scent families
--    already match (checked 2026-12-13), so they are not touched.
--
-- Notes are part of "search_document" (0004), so 0073's trigger clears the
-- changed mists' embeddings: run `npm run embed` afterwards. Idempotent;
-- applied by `npm run db:migrate` in one transaction.

-- 1. Bottle cut-outs ---------------------------------------------------------
with cutout(slug, url) as (
  values
    -- Perfumes
    ('amber',          'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157495/trans-amber-bottle.jpg_177bcaf2_2K.webp'),
    ('crimson-sun',    'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157711/trans-hero-crimson_sun.jpg_cf100a29_2K.webp'),
    ('desert-lily',    'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157741/trans-hero-desert_lily.jpg_99d320d4_2K.webp'),
    ('emerald',        'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157545/trans-emerald-bottle.jpg_cc5f2c6c_2K.webp'),
    ('ivory-temple',   'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157771/trans-hero-ivory_temple.jpg_f2b9b8aa_2K.webp'),
    ('kyphi',          'https://res.cloudinary.com/co1xzkhf/image/upload/v1797158220/trans-kyphi.webp'),
    ('lapis',          'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157574/trans-lapis-bottle.jpg_0add3c47_2K.webp'),
    ('mendesian',      'https://res.cloudinary.com/co1xzkhf/image/upload/v1797158240/trans-mendesian.webp'),
    ('onyx-night',     'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157796/trans-hero-onyx_night.jpg_fe2d5c25_2K.webp'),
    ('opal',           'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157599/trans-opal-bottle.jpg_f67fb9dd_2K.webp'),
    ('sapphire',       'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157459/trans-sapphire-bottle.webp'),
    ('silk-serenity',  'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157844/trans-hero-Silk_Serenity.jpg_0013f3ca_2K.webp'),
    ('sunlit-citrine', 'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157874/trans-hero-Sunlit_Citrine.jpg_34845d34_2K.webp'),
    ('turquoise',      'https://res.cloudinary.com/co1xzkhf/image/upload/v1797157644/trans-turquoise-bottle.webp'),
    -- Body mists
    ('ivory-temple-body-mist',   'https://res.cloudinary.com/co1xzkhf/image/upload/v1797149353/trans-body-mist-ivory-temple.webp'),
    ('onyx-night-body-mist',     'https://res.cloudinary.com/co1xzkhf/image/upload/v1797149353/trans-body-mist-onyx-night__1.webp'),
    ('silk-serenity-body-mist',  'https://res.cloudinary.com/co1xzkhf/image/upload/v1797149353/trans-body-mist-silk-serenity.webp'),
    ('sunlit-citrine-body-mist', 'https://res.cloudinary.com/co1xzkhf/image/upload/v1797149353/trans-body-mist-sunlit-citrine.webp'),
    -- Hair mists (ivory-temple-hair-mist: see the header)
    ('onyx-night-hair-mist',     'https://res.cloudinary.com/co1xzkhf/image/upload/v1797149484/trans-onyx-night-hair.webp'),
    ('silk-serenity-hair-mist',  'https://res.cloudinary.com/co1xzkhf/image/upload/v1797149484/trans-silk-serenity-hair.webp'),
    ('sunlit-citrine-hair-mist', 'https://res.cloudinary.com/co1xzkhf/image/upload/v1797149485/trans-sunlit-citrine-hair_2K.webp')
)
update public."Product" p
   set "bottleCutoutUrl" = cutout.url,
       "bottleCutoutAlt" = case p."productType"
         when 'BODY_MIST' then 'The ' || p.name || ' body mist bottle'
         when 'HAIR_MIST' then 'The ' || p.name || ' hair mist bottle'
         else 'The ' || p.name || ' flacon'
       end,
       "bottleCutoutAlt_ar" = case p."productType"
         when 'BODY_MIST' then 'زجاجة بخّاخ الجسم ' || p.name
         when 'HAIR_MIST' then 'زجاجة بخّاخ الشعر ' || p.name
         else 'قنينة ' || p.name
       end,
       "updatedAt" = now()
  from cutout
 where p.slug = cutout.slug
   and p."bottleCutoutUrl" is distinct from cutout.url;

-- 2. Mists carry their perfume's notes ---------------------------------------
update public."Product" mist
   set "topNotes"      = perfume."topNotes",
       "heartNotes"    = perfume."heartNotes",
       "baseNotes"     = perfume."baseNotes",
       "topNotes_ar"   = perfume."topNotes_ar",
       "heartNotes_ar" = perfume."heartNotes_ar",
       "baseNotes_ar"  = perfume."baseNotes_ar",
       "updatedAt"     = now()
  from public."Product" perfume
 where mist."productType" in ('BODY_MIST', 'HAIR_MIST')
   and perfume."productType" = 'PERFUME'
   and lower(perfume.name) = lower(mist.name)
   and perfume."isArchived" = false
   and perfume."deletedAt" is null
   and (mist."topNotes", mist."heartNotes", mist."baseNotes",
        mist."topNotes_ar", mist."heartNotes_ar", mist."baseNotes_ar")
       is distinct from
       (perfume."topNotes", perfume."heartNotes", perfume."baseNotes",
        perfume."topNotes_ar", perfume."heartNotes_ar", perfume."baseNotes_ar");
