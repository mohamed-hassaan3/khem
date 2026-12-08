# Quick Access banners — AI image prompts

These prompts generate banner images to replace the temporary Unsplash photos,
and the stored banners that clash with the new pages
(`prompts/quick-access-pages-redesign.md`). Each one is written for the page it
sits on, so the image works with the page's type, scrim and layout instead of
fighting them.

Every image is **atmosphere, not product**. The pages draw the flacons
themselves from the catalogue (cut-out or photograph), so a banner showing a
bottle would put a second, different bottle next to the real one. Never
generate a KHEM bottle, a logo, a label or any text.

## How to use

1. Generate at the size given (or larger at the same ratio). Export JPG or WebP
   at quality 80–85, under ~600 KB.
2. Upload to Cloudinary (the house account the admin already uses).
3. Put it where the **Where it goes** line says:
   - **Admin field:** paste the Cloudinary URL into that field. The page
     refreshes on save.
   - **Code constant:** replace the Unsplash URL in the named file and deploy.
     `res.cloudinary.com` is already an allowed image host.
4. Check the page at 390 px and 1440 px wide. The safe zone below must stay
   quiet, because that is where the type sits.

## House style (prepend to every prompt)

> Editorial luxury fragrance photography for an Egyptian perfume house. Warm
> obsidian blacks (#0d0d0d), soft pale gold light (#c8a96a / #d4b77a), antique
> champagne highlights. Single directional light source, deep shadow, rich
> texture, shallow depth of field, medium-format film look, subtle grain.
> Museum-quiet, cinematic, restrained. No text, no logos, no people, no bottles,
> no brand marks.

**Negative prompt (all):** text, letters, watermark, logo, label, perfume bottle,
flacon, people, hands, faces, cartoon, illustration, 3D render look, neon,
saturated colours, blue tint, pink, purple, lens flare, HDR halo, clutter.

---

## 1. New Arrival — hero

- **Where it goes:** code constant `HERO_IMAGE` in
  `src/app/[locale]/new-arrival/page.tsx`. Also reused by the New Arrival panel
  on Best Sellers (`BEST_SELLERS_ARRIVAL_IMAGE` in
  `src/app/[locale]/collections/[slug]/page.tsx`); update both.
- **Size:** 2400 × 1350 (16:9). The page crops to the screen, so keep the
  interest in the middle 60 %.
- **Safe zone:** the centre column (bottle + halo) and the lower third (name,
  price, buttons) must be dark and uncluttered. The light lives in the upper
  middle, behind where the hollow collection name sits.
- **Mood:** the Noir release. Midnight, incense, temple stone.

> A single thread of incense smoke rising slowly through absolute darkness,
> lit from above by a narrow shaft of warm gold light, as if through a gap in a
> temple roof. The smoke curls once at the top of the frame and dissolves.
> Faint suggestion of dark basalt stone at the very bottom edge, almost black.
> Vast negative space, the whole frame in deep warm black with the gold light
> as the only accent. Centred composition, 16:9.

## 2. New Arrival — band between the chapters

- **Where it goes:** code constant `BAND_IMAGE` in
  `src/app/[locale]/new-arrival/page.tsx`.
- **Size:** 2400 × 1000 (12:5).
- **Safe zone:** the left half (right half in Arabic, so keep both sides calm)
  carries "Made in Cairo, for the hour after midnight". Put the subject on the
  right third.

> Close study of incense smoke turning in a slow spiral, side-lit in pale gold
> against black, photographed like silk in motion. The smoke occupies the right
> third of the frame; the left two thirds fall away into soft black. Very fine
> detail in the smoke's edges, gentle motion blur, 12:5 panoramic.

## 3. Best Sellers — page banner

- **Where it goes:** Admin → **Collections → Best Sellers** (the merchandising
  row in that table) → banner (`"MerchPage".bannerUrl`). The current banner (gold silk folds) works.
  Replace it only if you want a more "house" image.
- **Size:** 2400 × 1200 (2:1).
- **Safe zone:** the bottom 40 % sits under a dark scrim and is covered by the
  podium cards. The title sits in the upper left, the description upper right.
  Keep the top band textured but even.

> Polished black marble with fine gold-champagne veining, lit by a soft raking
> light from the upper left so the veins glow and the stone falls into shadow
> towards the bottom. Slight sheen, no reflections of objects. Feels like the
> plinth of a museum display case. Flat, frontal view, 2:1.

## 4. Discovery Sets — page banner

- **Where it goes:** Admin → **Categories → Discovery Sets** → banner
  (category `discovery`, the page the menu links to). Admin → **Collections →
  Discovery Sets** (`discovery-sets`) has its own banner; set both to the same
  image.
- **Size:** 2400 × 1350 (16:9).
- **Safe zone:** the title is centred. Keep the centre calm and mid-dark; the
  detail belongs at the edges and corners.

> Overhead view of a dark lacquered tray scattered with raw perfumery
> materials arranged at the edges of the frame — frankincense tears, dried rose
> petals, a curl of oud wood, saffron threads, blue lotus petals — on black
> velvet, lit by a soft warm gold light from the top. The centre of the frame
> is empty velvet in shadow. Sense of a collector's cabinet being opened.
> 16:9.

## 5. Gift Sets — page banner

- **Where it goes:** Admin → **Categories → Gift Sets** → banner (category
  `gift-set`). Admin → **Collections → Gift Sets** (`gift-sets`) has its own;
  set both.
  **Recommended:** the current banner (pastel boxes on a pale blue sky) is the
  one image that fights the new dark page. This one replaces it.
- **Size:** 2000 × 2500 (4:5) works best: the page shows it framed beside the
  title on desktop and full-bleed behind the title on phones.
- **Safe zone:** on phones the lower half carries the title and buttons, so the
  object belongs in the upper half.

> A single black lacquered gift box with its lid lifted and resting against it
> at an angle, closed with a black wax seal stamped with a falcon, a heavy
> cream card with gold-embossed edges leaning against the box. Soft tissue
> paper in champagne inside. Placed on dark travertine, lit by one warm gold
> window light from the left, deep shadow on the right. The object sits in the
> upper half of a 4:5 frame. Still life, quiet and expensive.

## 6. Discovery / Gift — closing band (temple passage)

- **Where it goes:** code constant `TEMPLE_PASSAGE_IMAGE` in
  `src/components/sets/SetsClosing.tsx` (both set pages use it).
- **Size:** 2400 × 1100.
- **Safe zone:** centred text over a 72 % black scrim, so the centre should be
  the darkest part.

> A long carved sandstone passage in an ancient Egyptian temple at dusk, walls
> covered in shallow hieroglyphic reliefs, a warm gold light entering from a
> doorway at the far end and grazing the carvings. The foreground in deep
> shadow, the centre of the frame dim. Fine sand on the floor. Symmetrical
> one-point perspective, quiet and monumental, panoramic.

---

## Current temporary images (Unsplash, free licence)

| Slot | Unsplash photo | Used in |
| --- | --- | --- |
| New Arrival hero | `photo-1723997774348-545a51f8f50b` (smoke wisp on black) | `new-arrival/page.tsx`, Best Sellers panel |
| New Arrival band | `photo-1516360298927-576d6d4d5004` (smoke swirl) | `new-arrival/page.tsx` |
| Set pages closing | `photo-1678287714479-adaa0cfbe6c6` (temple passage) | `sets/SetsClosing.tsx` |

Branded bottles (Chanel, YSL and others) were rejected from the Unsplash
results on purpose. Never use a photograph of another house's product.
