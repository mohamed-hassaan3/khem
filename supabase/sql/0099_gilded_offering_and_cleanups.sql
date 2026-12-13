-- KHEM — owner follow-ups to the Arabic content review (2026-12-13,
-- prompts/arabic-content-review.md):
--
--   * Gilded Offering holds two Signature fragrances: Onyx Night + Ivory Temple
--     (50 ml), not Sapphire + Lapis.
--   * Announcement: the ancient-calendar date "TŪT 6268" becomes 2026.
--   * Rose absolute fact: the crusaders brought the Damask rose from the East,
--     not from Egypt (English now matches the Arabic).
--   * Gilded Offering photo: «قنينتان» → «زجاجتان».
-- Content only; no price, stock or order data. One transaction.

update "Product" set
  description = $k$The two Signature fragrances that opened the house, Onyx Night and Ivory Temple, in full 50 ml size — laid in a lacquered box with a gold-embossed card written by hand at the atelier.$k$,
  description_ar = $k$ONYX NIGHT وIVORY TEMPLE، العطران اللذان افتتحت بهما الدار من مجموعة سيجنتشر، بالحجم الكامل 50 مل — في علبة مطليّة باللّك مع بطاقة مذهّبة مكتوبة بخط اليد في الأتيليه.$k$,
  includes = array[$k$Onyx Night 50ml$k$, $k$Ivory Temple 50ml$k$, $k$Lacquered gift box$k$, $k$Gold-embossed card, written by hand$k$]::text[],
  includes_ar = array[$k$ONYX NIGHT · 50 مل$k$, $k$IVORY TEMPLE · 50 مل$k$, $k$علبة هدايا مطليّة باللّك$k$, $k$بطاقة مذهّبة مكتوبة بخط اليد$k$]::text[],
  "updatedAt" = now()
where slug = 'gilded-offering-set';

update "ProductImage" set alt_ar = $k$زجاجتان بالحجم الكامل بلون عنبري، جنبًا إلى جنب$k$
where id = 'gilded-offering-set-image-0';

update "Announcement" set
  message = $k$A NEW CHAPTER BEGINS · 2026 · ESSENCE OF HERITAGE$k$,
  message_ar = $k$فصل جديد يبدأ · 2026 · جوهر التراث$k$,
  "updatedAt" = now()
where id = 'ffffe6c6-00c6-41ab-80f9-2b0869ce91e0';

update "Ingredient" set
  facts = array_replace(facts,
    $k$The Damascus rose was brought to Europe by crusaders returning from Egypt$k$,
    $k$The Damask rose reached Europe from the East with returning crusaders$k$)
where slug = 'rose-absolue';
