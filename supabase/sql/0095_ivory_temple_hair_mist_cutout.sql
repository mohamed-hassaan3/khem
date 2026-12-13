-- KHEM — the Ivory Temple hair mist's bottle cut-out, held back from 0094
-- because the first file still printed "ROOM SPRAY". The owner re-exported it
-- with the Hair Mist label (prompts/ritual-pdp-perfume-parity.md). Idempotent.
update public."Product"
   set "bottleCutoutUrl"    = 'https://res.cloudinary.com/co1xzkhf/image/upload/v1797159897/trans-bottle-ivory-temple-hair.webp',
       "bottleCutoutAlt"    = 'The ' || name || ' hair mist bottle',
       "bottleCutoutAlt_ar" = 'زجاجة بخّاخ الشعر ' || name,
       "updatedAt"          = now()
 where slug = 'ivory-temple-hair-mist'
   and "bottleCutoutUrl" is distinct from
       'https://res.cloudinary.com/co1xzkhf/image/upload/v1797159897/trans-bottle-ivory-temple-hair.webp';
