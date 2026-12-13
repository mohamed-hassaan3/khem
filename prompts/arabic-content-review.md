# Arabic content review — every word an Egyptian shopper reads

Branch: `feat/arabic-content-review` (from `c3994be`, which carries the 3-day
delivery and mist changes not yet in `main`).

## Goal

Walk the whole storefront as a native Egyptian Arabic shopper and make every
Arabic word clear, correct, consistent and human. At the same time, make the
**story logical and true in both languages** and the **policies match how the
house actually operates** (Egypt only, delivery within 3 days, 14-day returns,
EGP 80 change-of-mind return shipping).

Nothing visible to an Arabic visitor may stay English by accident, broken, or
contradicting another page.

## Owner decisions (2026-12-13)

| Topic | Decision |
|---|---|
| Arabic register | Simple, clear فصحى. Warm and human, not literary, **no Egyptian slang** anywhere (the craftsmanship page currently slips into it). |
| Noir | **نور** everywhere, never «نوار», never Latin "Noir" inside Arabic text. It is a name, not "light", so it is never explained or translated. |
| Signature | **سيجنتشر** everywhere (drop «سيغنتشر», «بصمة», Latin "Signature" inside Arabic prose). |
| Gemstone | **الأحجار الكريمة** (fix «الاحجار الكريمه»). |
| Body / hair mist | **معطّر الجسم** / **معطّر الشعر** everywhere (drop بخّاخ / رذاذ as product names; «رذاذ» is still fine as a verb/noun for the spray itself in prose). |
| Perfume names | Stay in Latin capitals as on the bottle (ONYX NIGHT). Never glued to an Arabic letter («وSunlit Citrine» → «و ONYX NIGHT» / rephrase). |
| Brand in prose | «كِيم» in running Arabic, "KHEM" beside the logo (existing rule in `ar.ts` header). Email copy uses «كيم» without kasra — align to «كِيم». |
| Tagline | «جوهر التراث» everywhere (emails say «عبق التراث» — fix). |
| Story claims | **Keep only what is true.** One coherent story: founder Mohamed Hassaan (perfumer, career began in Dubai), house founded in Cairo in 2025, natural certified oils from a perfumery-oil house in Grasse, accords composed by KHEM in Cairo, ~6 months and 100+ trials per fragrance, finished by hand. Remove or soften everything unverified, in **both** languages. |
| Initiation Set | **Arabic list is correct**: 6 × 3 ml Signature — Onyx Night, Ivory Temple, Sunlit Citrine, Silk Serenity, Desert Lily, Crimson Sun. Fix English `includes`, `format` ("6 × 3 ML Vials"), description ("six" not "five") and story. |
| Complete Library | **English is correct**: 12 × 3 ml — 6 Signature + 6 Gemstone, **no Noir**. Fix Arabic `includes`/`format` and remove the Noir line from the story in both languages. Box / booklet / wax seal extras stay out unless the owner confirms them. |
| Gilded Offering | **OPEN — ask the owner** (EN: Sapphire + Lapis; AR: Onyx Night + Ivory Temple). Do not change until answered. |

## Skills read

None of the listed skills applies: this is copy and content, no Clerk,
Supabase API, or AI SDK work. Supabase migration conventions were taken from
`supabase/README.md`, existing content migrations (`0089`–`0093`) and
`scripts/db.ts`.

## Existing code and content inspected

- `src/lib/i18n/dictionaries/ar.ts` (all 2,386 lines) and the claims in `en.ts`.
- `src/lib/email/{order-copy,copy,welcome-copy,campaign-copy}.ts`.
- `src/lib/merchant/policy.ts` (3-day delivery, 14-day returns, EGP 80
  change-of-mind return), `src/lib/shipping.ts` (Egypt only),
  `"DeliverySetting"` (ONLINE: fee EGP 80, free from EGP 1,000).
- `src/lib/i18n/resolve.ts`: a missing `_ar` silently falls back to English.
- `src/lib/landing-sections.ts` + `src/schemas/db/landing.ts`: the home
  "featured" band override (`settings.eyebrow/title/description/ctaLabel`) has
  **no Arabic field**, so the Arabic home shows "OUR CRAFT / KHEM HOUSE / Each
  KHEM fragrance…" in English.
- Live DB, read-only dump of every `_ar` column beside its English
  (scratchpad): Product, ProductImage, ProductMaterial, Collection, Category,
  MerchPage, NavLink, ScentProfile, Ingredient, Article, LegalDocument,
  TimelineEvent, MissionStatement, BrandValue, CraftPillar/Quote/Stat/Step,
  OilsStory/Step, Testimonial, Stockist, ContactChannel, EnquirySubject,
  IngredientFamily, HeroSetting, MarketingSetting, Announcement, offers,
  promotions, LandingSection, BenefitSetting.
- Discovery-credit copy is already hidden while `discoveryCreditEnabled=false`
  (verified in `CategoryView`, `set/[slug]`, `new-arrival`, `FragranceEdition`).

## Findings — what is wrong today

### A. Facts and policies (both languages)

1. **Privacy Policy partners table** lists **Stripe** and **Vercel**. Payments
   are Paymob; hosting is a Hostinger VPS in Germany behind Cloudflare;
   analytics is self-hosted Umami. Fix rows: Paymob (card & wallet payments),
   Clerk, Supabase, Cloudinary, Resend, Hostinger (server hosting, Germany),
   Cloudflare (network & security).
2. **Terms → Pricing**: "If your order travels outside Egypt, customs…". The
   house delivers in Egypt only. Replace with an Egypt-only statement, the
   delivery fee (EGP 80, free from EGP 1,000; read from the stored row at
   write time) and cash on delivery / card / wallet.
3. **Terms → Shipping**: no delivery time stated, and "business days from
   dispatch". State plainly: delivered **within 3 days** of order
   confirmation, anywhere in Egypt; the courier calls before arriving.
4. **Returns → procedure** says "we issue a prepaid return label". In Egypt
   the house arranges a **courier pickup**. Change-of-mind return shipping is
   **EGP 80** (`CHANGE_OF_MIND_RETURN_SHIPPING_IN_CENTS`), deducted from the
   refund; faulty / damaged / wrong items are collected free. The page never
   states the EGP 80 today.
5. **Returns → refunds**: add cash-on-delivery refunds (bank transfer or
   wallet, since there is no card to refund to). Keep "within 14 days of the
   item reaching us".
6. **Returns** lists "personalised, engraved or bespoke pieces". The house
   sells none; drop the line.
7. **Product page** `product.inStock`: "In stock. Ships within 48 hours" next
   to "Arrives within 3 days" → one promise: "In stock · Delivered within 3
   days" (EN + AR).
8. **Sign-up page / account benefits**: "complimentary delivery on every
   order" (EN + AR) is false. Replace with "free delivery on orders over
   {amount}" or drop the clause (the sign-up text is static; drop it).
9. **Cart** says "Taxes calculated at checkout", checkout says "All prices
   include tax". Cart → "Prices include tax" (EN + AR).
10. **Collections meta** mentions **room sprays** (removed). Drop.
11. **Emails**: order confirmation should say delivery within 3 days; the
    "shipped" email says "usually within three days" from dispatch. Align to
    "within 3 days of your order". Refund email "5–10 business days" vs policy
    "14 days" — align to "your bank may take a few extra days".
12. **Temple Hearth set** badge "For the Home" / «للمنزل» on a perfume gift
    set → "Gift" / «هدية».
13. **Opal** English notes contain "Candy" and "Ice Cream" (Arabic and story
    say Bergamot and White Amber). Fix English to match.
14. **Noir Initiation Set**: Arabic lists a booklet the English does not.
    Remove from Arabic (no unverified extras).
15. **Offer** label "Chose 3, Pay for 2" → "Choose 3, Pay for 2" + Arabic
    «اختر 3 وادفع ثمن 2».

### B. Story contradictions (resolve to the true, coherent story)

- Founder: About = Mohamed Hassaan, founder; CraftQuote = "Co-Founder";
  Timeline = "a gathering of perfumers, historians and craftspeople". → one
  founder, Mohamed Hassaan, in all three.
- Time & trials: CraftStat "6 months / 100+ trials"; BrandValue "years of
  refinement"; Mendesian story "took three years"; Onyx Night article "three
  years and two hundred trials", "first eighteen months wasted". → months, not
  years; 100+ trials.
- Sourcing: OilsStory "natural certified oils from a Grasse oil house" vs
  CraftStep "perfumer travels personally to Oman, Laos, Iran, Grasse",
  Ingredient "we source neroli exclusively from the Nile Delta", oud article
  "we buy in Laos and Cambodia and age it 18 months". → the Grasse oil house
  is the source; ingredient pages describe where each material traditionally
  comes from, not a personal buying trip.
- Glass: "mouth-blown in Murano", "crystal", "onyx / obsidian stoppers",
  "100% hand-assembled", "gilded leaf by leaf". → keep "finished and sealed by
  hand in Cairo"; drop Murano, crystal, stone stoppers and gold leaf unless
  confirmed.
- Unverifiable claims to remove: tree planted per bottle, fair-trade,
  recycled packaging (BrandValue Sustainability → rewrite to what is true or
  unpublish); "work with Egyptologists / historians / archaeologists";
  "launched to critical acclaim"; "award-winning"; "numbered run, produced once
  a year"; "run of six hundred, not repeated"; gift sets "scheduled to arrive
  on the day you choose", "hand-written card", "lacquered box, wax seal";
  "worldwide stockists" ("world-class retail partners" while none exist).
- **Testimonials** (Yasmine Al-Rashid, James Whitmore "Condé Nast", Sofia
  Marchetti): unpublish (`isPublished=false`) — named press endorsements that
  cannot be confirmed are a legal and trust risk. Owner can republish real
  ones from the admin.
- **Journal**: "with Egyptologist Dr. Amira Soltan" → remove the named
  expert; first-person buying/ageing claims in the oud and saffron articles →
  rewrite as general knowledge.

### C. Arabic language errors (examples — fix all of this kind)

- Wrong words: «نفذت الكمية» → «نفدت الكمية»; «اشترِي الآن» → «اشترِ الآن»;
  «أكتشف الدار» → «اكتشف الدار»; «جارٍي» → «جارٍ»; «أعلي» → «أعلى»;
  «أثلى التوابل» → «أغلى التوابل»; «نجاح الهند» / «النشر» → «نجيل الهند»;
  «الكرعوس» → «الكروكوس»; «لاوس و كمبودي» → «لاوس وكمبوديا»;
  «مئوية وخمسين» → «مئة وخمسين»; «قاروراتان» → «قارورتان».
- Typos with ه for ة: «الزجاجه»، «العائله»، «الحرافيه»، «ثقافه»، «مجموعه»،
  «الاحجار الكريمه»، «زهره»، «معاصره».
- Mistranslations: «طريق الحساء والحرير» ("Soup and Silk Road") → «طريق
  الحرير»; «عضو العطار / عضو العطور» (perfumer's organ = body organ) → «طاولة
  التركيب»; «المجموعة المكتشفة حديثاً» (discovery set ≠ newly discovered);
  «إمبراطورية عائلية» → «مزرعة عائلية»; «بنيل الشام» (garbled); «القزحية …
  ضد الظل»; «بطاقة إرجاع مدفوعة مسبقًا» (label ≠ card).
- Broken punctuation: the em-dash was stripped from many texts. In `ar.ts`
  it became " , " (e.g. «الأرض السوداء , تربة»); in DB stories it vanished
  ("sixteen ingredients resins, wine…" / «ستة عشر مكوّنًا راتنجات»). Restore
  «—» or rewrite the sentence, **English too**.
- Register: CraftStep is Egyptian slang with random full tashkeel → rewrite
  in the house فصحى, no tashkeel except where it prevents a misreading.
- Plurals: «{count} عطرًا»، «{count} قطع»، «{count} عناصر»، «{count} تقييمات»
  read wrong for most numbers. Use number-safe phrasing (e.g. «القطع: {count}»،
  «{count} منتج» style that is correct for 3–10 and 11+), keep the existing
  `…One` keys.
- Literal, robotic phrasing to rewrite as a human would say it, e.g.
  «ثمّة إنسان يقرأ ذلك البريد»، «ونحن نفضّل أن تكون على ألّا تكون»،
  «لتكون الأسعار التي تراها بمال تعرفه»، «نسخة … لا جردٌ كيميائي».
- Inconsistent terms → one word each: bag **الحقيبة** (not السلة), atelier
  **الأتيليه** (not المرسم / المعمل / محترفنا), flacon **الزجاجة** (not
  القنينة / القارورة in UI), discovery set **طقم الاكتشاف**, gift set
  **طقم الهدايا**, code **كود الخصم** (not رمز), eau de parfum **أو دو بارفان**
  in labels.

### D. Missing Arabic (Arabic visitor sees English today)

- Announcement bar: all 4 messages.
- Contact form subjects (`EnquirySubject`, 7) — needs `label_ar` column? It
  has one; fill it.
- Offer label; IngredientFamily labels (7); Stockist names; Testimonial
  author titles (if any stay published); `ProductMaterial` 3 empty rows (check
  if rendered); notes on Sunlit Citrine body mist and Silk Serenity body &
  hair mist; `HeroSlide` / `HeroSetting.videoAlt`; collection `cardAlt_ar`
  (5 missing); `bottleCutoutAlt` values that are file names ("amber",
  "trans-onyx-night").
- **Home "featured" band** (`LandingSection.featured.settings`): no Arabic
  field exists. Code change below.

## Implementation

### 1. Dictionaries — `src/lib/i18n/dictionaries/ar.ts` (+ `en.ts` for facts)

Go through every key top to bottom and apply the rules above. English changes
are limited to findings A7–A10 and B (facts), plus restoring stripped dashes.
Keep every key and type unchanged (`Dictionary` type must still compile).

### 2. Emails — `src/lib/email/*copy.ts`

Arabic: «كِيم», «جوهر التراث», 3-day promise, refund timing. English: same facts.

### 3. Home featured band Arabic — small code change

- `src/schemas/db/landing.ts`: add `eyebrow_ar`, `title_ar`, `description_ar`,
  `ctaLabel_ar`, `imageAlt_ar` to `settingsSchema` (same limits).
- `src/lib/landing-sections.ts` `resolveNewArrival()`: take `locale`, resolve
  each field with `resolveOptionalText()`.
- Admin form that saves `featured` settings (`NewArrivalForm.tsx` + its
  action): add the Arabic inputs beside the English ones, same Zod limits,
  `requireAdmin()` already first — verify.
- Fill the Arabic values in the migration.

### 4. Database content — one migration `supabase/sql/0094_arabic_content_review.sql`

- `UPDATE … WHERE slug/id = …` only, in one transaction, for every row named
  above. No schema change except none needed (all `_ar` columns exist).
- Before applying: `npm run db:dump` and commit the seed snapshot so the old
  wording is recoverable from git.
- LegalDocument `sections` / `sections_ar`: full rewritten JSON per document;
  bump the document's revision date.
- Testimonials: `isPublished = false`.
- Applied **only after owner OK**:
  `KHEM_MIGRATE_CONFIRM=<host> npm run db:migrate` (reloads PostgREST cache).
- After apply: re-save nothing; on-demand revalidation does not fire for SQL
  edits, so restart the VPS process after deploy (or wait for the 15 min /
  1 h windows).

### 5. Google Merchant consistency

`policy.ts` already says 3 days / 14 days / EGP 80. The policy page text must
now say the same. Remind the owner to check Merchant Center return/shipping
settings match.

## Security requirements

- Admin form change: inputs validated with the existing Zod limits;
  `requireAdmin()` stays the first statement of the action.
- Migration touches content tables only — no `User`, `Order`, `Address`,
  payment or price columns. No prices, stock, discounts or delivery fees are
  changed.
- Never print DB credentials; the scratchpad dump scripts are read-only.

## Acceptance criteria

- No «نوار», «سيغنتشر», «بصمة», «بخّاخ الجسم/الشعر», «رذاذ الجسم/الشعر» as a
  product name, «الاحجار الكريمه», «نفذت», « , » in any Arabic string (grep
  `ar.ts`, email copy, and a post-migration DB scan).
- No Egyptian dialect words (اللي، جوه، بيـ، مش، إيد) in Arabic content.
- No `_ar` field that renders empty / English on a public page (DB scan:
  every row with English text has Arabic text, except brand/product names).
- Privacy, Terms, Returns state the same facts in EN and AR: Egypt only,
  3 days, 14 days, EGP 80 change of mind, free collection for faulty/wrong,
  COD refunds, Paymob.
- Set contents identical in EN and AR, and `format` counts match `includes`.
- The founder / time / sourcing story is the same on About, Heritage,
  Craftsmanship, Ingredients, products and Journal, in both languages.
- `npx tsc --noEmit`, `npm run lint`, `npm test` pass.

## Checks to run

```
npx tsc --noEmit
npm run lint
npm test
rg -n "نوار|سيغنتشر|بصمه|الاحجار الكريمه|نفذت| , " src/lib/i18n/dictionaries/ar.ts src/lib/email
```
Plus a read-only DB scan after the migration for the same strings and for
empty `_ar` beside non-empty English.

## Manual test steps (after implementation)

1. `npm run dev`, open `/ar`. Read the announcement bar, hero, every home band
   (Gallery and Classic via `/home-preview/editorial` and `/classic`): all
   Arabic, featured band in Arabic.
2. Open the menu: collections read سيجنتشر / نور / الأحجار الكريمة / معطّر
   الجسم / معطّر الشعر.
3. `/ar/perfume/onyx-night`: availability line says delivered within 3 days;
   notes, story and trust badges in Arabic.
4. `/ar/set/initiation-set` and `/set/initiation-set`: both show 6 Signature
   vials. Complete Library: 12 vials, no Noir in either language.
5. `/ar/body-mist`, a mist page: notes present, product type «معطّر الجسم».
6. `/ar/return-exchange`, `/ar/terms-conditions`, `/ar/privacy-policy`,
   `/ar/cookie-policy`: read them end to end; compare with the English pages.
7. `/ar/about`, `/ar/heritage`, `/ar/craftsmanship`, `/ar/ingredients`,
   `/ar/journal` and each article: one consistent story, no slang.
8. `/ar/contact`: subject list in Arabic.
9. Add to bag → `/ar/cart` → `/ar/checkout`: tax line, delivery line, errors
   (submit empty form) all Arabic and correct.
10. `/ar/sign-up`: no "free delivery on every order".
11. Admin → Content → Home page → featured band: Arabic fields present and
    saved.

## Owner answers after the plan (2026-12-13)

- Gilded Offering: **English is correct** (Sapphire + Lapis 50 ml).
- Policies: current services (Paymob, Hostinger, Cloudflare); Egypt only;
  mention the delivery charge **without a price**; tell the customer that a
  change-of-mind return's delivery is on them (no amount stated).
- Product page: 3 days (done on `feat/ritual-pdp-parity`). Sign-up: free
  delivery **above EGP 1,000**.
- Creation time is **three months** (not six); 100+ trials kept.
- Gift-set promises are all true (hand-written card, no prices inside, choose
  delivery day, lacquered box + wax seal). Sample in every order, private
  consultations and the Dubai boutique are true. "Award-winning" removed.
- Permission given to apply the content to the live database.

## Outcome

- Branch rebuilt on `35c369e` (`feat/ritual-pdp-parity`); the content migration
  is **0097** because 0094–0096 were taken by that branch and are applied.
- `ar.ts`: ~200 corrections (terms, typos, plurals via «{count} من …», naming,
  facts); every stripped dash restored in `ar.ts` and `en.ts` (" , " → " — ").
- `en.ts`: facts aligned (Grasse oils, three months, no four continents /
  Murano / Egyptologists / award-winning, member delivery over EGP 1,000,
  prices include tax, order confirmed → within 3 days, gift sets wording).
- Emails: «كِيم», «جوهر التراث», 3-day promise in confirmation + shipped.
- Contact form now shows Arabic subjects (`getEnquirySubjects(locale)` returns
  `{ value, label }`; the submitted value is still the English allow-list).
- Featured home band: no code change needed — its Arabic lives in
  `settings.copy.*_ar` (edited in Content → Home page); filled by 0097.
- **0097 applied 2026-12-13** (183 updates, one transaction). Backup of all 28
  touched tables taken first (scratchpad `backup-before-0096.json`). Catalogue
  re-embedded (19 products, 6 articles). Testimonials unpublished.
- Checks: `tsc` clean, eslint clean on changed files, 123/123 unit tests pass.

## Follow-up (owner, 2026-12-13)

- Sign-up and account benefits: the free-delivery line is removed (EN + AR),
  so no threshold is hard-coded anywhere in copy.
- 0099 applied: Gilded Offering = **Onyx Night + Ivory Temple 50 ml** (two
  Signature fragrances); announcement "TŪT 6268" → 2026; rose fact corrected
  in English; Gilded photo alt «زجاجتان». Wax seal on every bottle confirmed
  (copy already says so). Re-embedded; full Arabic scan clean; seeds dumped.
- 0100 applied: heritage timeline rewritten (owner-approved). Kyphi c. 2400 BC,
  Ebers 1550 BC, Cleopatra 41 BC; founded 2025; atelier 2025; Noir & Gemstone
  2026; doors open in Egypt 2027 (New Cairo). Arabic years in Latin digits.
