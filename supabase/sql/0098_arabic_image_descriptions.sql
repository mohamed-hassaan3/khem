-- KHEM — Arabic descriptions for the remaining photographs
-- (prompts/arabic-content-review.md, follow-up to 0097, 2026-12-13).
--
-- Alt text only: what screen readers and image search read. 0097 left 14
-- distinct product photographs without Arabic, two Arabic leftovers («قنينة»,
-- Latin "Signature"), and the four hero slides described by their file names
-- in both languages. No visible copy, price or order data changes.

update "ProductImage" p set alt_ar = m.ar
from (values
  ($k$Crimson Sun throwing warm colour across dark stone$k$, $k$زجاجة CRIMSON SUN تنثر لونًا دافئًا على حجر داكن$k$),
  ($k$Desert Lily photographed on sun-warmed sand$k$, $k$زجاجة DESERT LILY على رمل دافئ تحت الشمس$k$),
  ($k$Frankincense resin beside the Onyx Night flacon$k$, $k$راتنج اللبان بجوار زجاجة ONYX NIGHT$k$),
  ($k$Ivory Temple photographed against a warm ochre backdrop$k$, $k$زجاجة IVORY TEMPLE على خلفية بلون المغرة الدافئ$k$),
  ($k$Mendesian resting on wet stone under flat daylight$k$, $k$زجاجة MENDESIAN على حجر مبلّل في ضوء النهار$k$),
  ($k$Opal photographed against a pearl-grey surface$k$, $k$زجاجة OPAL على سطح رمادي لؤلؤي$k$),
  ($k$Silk Serenity in flat morning light on a white surface$k$, $k$زجاجة SILK SERENITY في ضوء الصباح على سطح أبيض$k$),
  ($k$Sunlit Citrine held against a low golden horizon$k$, $k$زجاجة SUNLIT CITRINE أمام أفق ذهبي منخفض$k$),
  ($k$The Amber flacon glowing against warm sand$k$, $k$زجاجة AMBER تتوهّج على رمل دافئ$k$),
  ($k$The Emerald flacon against deep green shadow$k$, $k$زجاجة EMERALD في ظل أخضر عميق$k$),
  ($k$The Kyphi flacon beside burning resin$k$, $k$زجاجة KYPHI بجوار راتنج مشتعل$k$),
  ($k$The Lapis flacon reading almost ultramarine against dark stone$k$, $k$زجاجة LAPIS بلون أزرق لازوردي على حجر داكن$k$),
  ($k$The Sapphire flacon almost lost against an unlit background$k$, $k$زجاجة SAPPHIRE تكاد تختفي في خلفية معتمة$k$),
  ($k$Turquoise lit from behind, the glass reading almost sea-blue$k$, $k$زجاجة TURQUOISE مضاءة من الخلف بلون أزرق كالبحر$k$)
) as m(en, ar)
where p.alt = m.en and coalesce(trim(p.alt_ar), '') = '';

update "ProductImage" set alt_ar = $k$مجموعة سيجنتشر أمام جدار داخلي داكن$k$
where id = 'temple-hearth-set-image-0';

update "Category" set "bannerAlt_ar" = $k$زجاجة ذهبية مضاءة من الجانب على خلفية داكنة دافئة$k$, "updatedAt" = now()
where slug = 'fragrances';

update "HeroSlide" h set alt = m.en, alt_ar = m.ar
from (values
  ($k$dark-glossy-obsidian-black$k$, $k$Glossy black obsidian catching a thread of light$k$, $k$حجر سبج أسود لامع يلتقط خيطًا من الضوء$k$),
  ($k$flowing-underwater$k$, $k$Water flowing slowly in deep shadow$k$, $k$ماء يتدفّق ببطء في ظل عميق$k$),
  ($k$petals-veined-leaves-cracked$k$, $k$Petals and veined leaves on cracked earth$k$, $k$بتلات وأوراق بعروقها على أرض متشقّقة$k$),
  ($k$translucent_smoke$k$, $k$Translucent smoke rising against black$k$, $k$دخان شفاف يتصاعد على خلفية سوداء$k$)
) as m(old, en, ar)
where h.alt = m.old;
