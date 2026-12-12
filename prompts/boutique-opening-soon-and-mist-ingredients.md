# Boutique "opening soon" everywhere + mists share their perfume's key ingredients

Requested by the owner on 2026-12-12, after `prompts/seo-ai-search.md`. **Audit
done; nothing changed yet.** This prompt is the plan to approve.

## Goal

1. Every body mist and hair mist shows **its perfume's** key ingredients, copied
   exactly (one fragrance, three forms).
2. Nothing on the site implies the New Cairo boutique is open. It is **opening
   soon**: no phone (email only), planned hours **10:00–24:00**, online
   shopping 24/7.

## Skills read

- `AGENTS.md` §1, §2, §9 (migrations: the owner applies them; `npm run db:migrate`).
- `supabase` skill: data-only migration, no schema change, no PostgREST reload.
- No Clerk / AI SDK involvement.

## Audit (2026-12-12, live site + database, read-only)

### Key ingredients (`"IngredientUsage"`)

The mist rows are leftovers from the products they were renamed from. The row
ids still say `lapis-body-mist`, `opal-room-spray`, `turquoise-room-spray`, and
the `name` snapshot still says "Lapis", "Amber", "Opal" or "Turquoise" on several.

| Perfume (source of truth) | Its rows | Body mist today | Hair mist today |
| :-- | :-- | :-- | :-- |
| onyx-night | frankincense (2), ambergris (6) | frankincense, ambergris, **oud** | **black-iris**, ambergris, frankincense |
| sunlit-citrine | frankincense (10) | **black-iris, ambergris**, frankincense | **neroli, ambergris**, frankincense |
| ivory-temple | rose-absolute (5), frankincense (8) | rose-absolute, **haitian-vetiver, black-iris**, frankincense | rose-absolute, **ambergris**, frankincense |
| silk-serenity | **none** | **neroli, ambergris** | **haitian-vetiver, black-iris** |

### Boutique, as visitors see it

| Where | Shows today | Problem |
| :-- | :-- | :-- |
| Footer, every page (`dict.footer.boutique` / `boutiqueAddress`) | "Boutique · New Cairo, Cairo, Egypt" | Reads as an open shop |
| Footer link (`findBoutique`) | "Find a Boutique →" | No boutique to find yet |
| `/about` visit card (`about.visit`) | "The Boutique · New Cairo … · **Get directions**" | Directions to a shop that isn't open |
| `/contact` meta, hero lede, consultation block | "…private consultation**s at our Cairo boutique**" | Location isn't open |
| `/contact` stored rows (`"ContactChannel"`) | Boutique "New Cairo City, Cairo Governorate, Egypt." · **Telephone "+20 00 000 0000" → `tel:+201123456789`** · Hours "10:00 AM – 10:00 PM (GMT+2)" | ⚠ **A placeholder phone, linked to a real-looking number, is live.** Hours are wrong. GMT+2 is wrong in summer (Egypt observes DST) |
| `/stockists` meta | "…flagship boutique … with addresses, opening hours, and directions" | Overstates; the page itself already says Opening Soon |
| Newsletter line (`plainOffer`, footer/offer) | "…before they reach the boutique." | Minor; implies a shop |
| `/stockists` body, stockist rows | "KHEM Flagship Boutique · Opening Soon" | ✅ already right; unchanged |

## Decisions (defaults; the owner can overrule)

- **I1. Copy the perfume's rows exactly.** Delete every `IngredientUsage` row on
  the 8 mists and insert one row per perfume row: same `ingredientId`, same
  `sortOrder`, `id = <ingredientId>-<mist slug>`, `name` = the mist's product
  name (that column is the product-name snapshot).
- **I2. Silk Serenity:** the perfume has no key ingredients, so its two mists end
  up with none, and the block hides itself (`ingredients.length > 0`). That is
  more honest than the Lapis/Turquoise rows they carry now. To give all three a
  block, add the ingredients to the **perfume** in the admin. The mists then
  need the same rows; re-running this copy is one SQL statement, included as a
  comment in the migration.
- **B1. Wording** (EN / AR). Boutique lines say "opening soon". Location
  promises become neutral. The private consultation stays offered (the request
  form exists) but without a place:
  - footer: label "Boutique · Opening Soon" / "البوتيك · يُفتتح قريبًا";
    address line unchanged.
  - `findBoutique`: "Our Stockists" / "نقاط البيع".
  - about card: link "Opening soon, see Stockists" / "يُفتتح قريبًا، نقاط البيع"
    (still → `/stockists`).
  - contact meta / lede / consultation: drop "at our Cairo boutique" /
    "في بوتيك القاهرة" (the consultation is arranged by the team; no venue claimed).
  - stockists meta: "Find KHEM in person: the New Cairo flagship, opening soon,
    and the retail partners that carry the house." (+ AR).
  - `plainOffer`: "…before anyone else." / "…قبل أي أحد."
- **B2. Contact rows** via migration, each guarded on its exact current value
  (a no-op if the owner already fixed it in the admin):
  - **delete** the `telephone` row (placeholder);
  - `hours` → "10:00 AM – 12:00 AM (midnight), Cairo time · Online orders 24/7"
    / "10:00 صباحًا – 12:00 منتصف الليل بتوقيت القاهرة · الطلب أونلاين على مدار الساعة";
  - `boutique` → "New Cairo, Cairo, opening soon." / "القاهرة الجديدة، القاهرة، يُفتتح قريبًا."

## Files likely to change

- `supabase/sql/0090_mist_ingredients_and_contact.sql` (new, data only)
- `supabase/seed/content.json` / `directory.json` (keep seeds in step, if they hold these rows)
- `src/lib/i18n/dictionaries/en.ts`, `ar.ts` (copy only)

No component, layout, schema, pricing, auth or payment changes.

## Security requirements

Data-only migration; every statement scoped by explicit slug/id and guarded on
the current value. No service-role use in app code. No secrets.

## Acceptance criteria

1. Each of the 8 mists has exactly its perfume's ingredient set and order; the
   Silk Serenity mists have none.
2. `/contact` shows no telephone and no `tel:` link; hours read 10:00 AM – 12:00 AM.
3. No visible text calls the boutique open, offers directions to it, or places
   the consultation there; the footer reads "Boutique · Opening Soon" in both
   languages.
4. Build, lint, tsc and unit tests green; the SEO crawl from
   `prompts/seo-ai-search.md` stays clean (titles/descriptions unique).

## Checks to run

`npx tsc --noEmit`, `npx eslint`, `npx tsx --test scripts/*.test.ts`,
`next build`; the local crawl; SQL verify queries at the end of 0090.

## Manual test steps (after the owner applies 0090)

1. `/contact`: no Telephone row; Hours "10:00 AM – 12:00 AM…".
2. `/ritual/onyx-night-hair-mist`: key ingredients = Frankincense, Ambergris,
   as on `/perfume/onyx-night`.
3. `/ritual/silk-serenity-body-mist`: no key-ingredients block.
4. Footer on any page, EN and `/ar`: "Boutique · Opening Soon".
5. `/about`: boutique card link reads "Opening soon, see Stockists".

## Owner answers and widened scope (2026-12-12)

- The telephone row was removed and the hours updated **in the admin** by the
  owner. 0090 only fixes the Arabic typo ("12 :00") and the time zone (Egypt
  is GMT+3 in summer), guarded on that exact text.
- **The mists were first made for the Gemstone perfumes and are now the
  Signature perfumes' body and hair mists.** Audit everything confused by that.
- robots.txt: **option A**, `Content-Signal: search=yes, ai-input=yes, ai-train=no`.

### What the Gemstone → Signature audit found

| Item | Finding | Action |
| :-- | :-- | :-- |
| Key ingredients | Gemstone rows (ids `lapis-body-mist`, `opal-room-spray`…) | 0090 §1: copy each perfume's rows |
| Scent families | Mists in families their perfume isn't (e.g. Onyx Night mists in *fresh*, *floral*) | 0090 §2: keep only the perfume's families (Silk Serenity skipped: its perfume has none) |
| Body mist **stories** EN + AR | All four tell the Gemstone story ("Amber began as a resin…", "aldehydes and silver iris", "the stone… ground for eyelids", "neroli, sea salt") | 0090 §3: rewritten around the Signature accord |
| Body mist photo descriptions | Arabic named "Amber/Opal/Lapis/Turquoise"; English described scenes not in the photos ("deep blue in low light", "sea-lit stone") | 0090 §4: written from the photographs |
| `collections.productTypes.bodyMist` copy (EN + AR) | "The Gemstone accords… Amber, Opal, Lapis and Turquoise" | Dictionary corrected to Signature |
| Arabic catalogue / search copy | Still lists "عطور المكان" (home fragrance, a range that no longer exists); EN line 359 said "home" | Removed |
| Mist note pyramids | Empty on 7 of 8; the cards already borrow the perfume's pyramid (`cardPyramid()`) | No change, consistent on screen |
| **Hair mist photographs (all 12)** | Show the old **ROOM SPRAY** bottle and box | ⚠ Needs new photography, can't be fixed in data |
| **Volume** | Boxes in the photos say **200 ml**; every mist is stored as **100 ml** (shown on the page and in the Product markup); body-mist SKUs end -150/-200 | ⚠ Owner to confirm the real size |
| Seed JSON | Pre-0084 export (room sprays, no hair mists) | Not hand-edited; `npm run db:dump` after 0090 |

## Outcome (2026-12-12)

- `supabase/sql/0090_mists_follow_signature.sql`, dry-run on an embedded
  Postgres loaded with a read-only copy of today's live rows, applied twice:
  idempotent; every mist's ingredients equal its perfume's; families match the
  perfume (Silk Serenity untouched); 0 Gemstone stories or photo descriptions
  left; contact rows as above.
- Copy: footer "Boutique · Opening Soon", "Our Stockists" link, about card
  "Opening soon · Stockists", no "at our Cairo boutique" on `/contact`,
  stockists meta, newsletter line, body-mist type copy, home-fragrance leftovers.
  All of it EN + AR.
- `src/app/robots.ts` → `src/app/robots.txt/route.ts`: the same rules plus
  `Content-Signal`.
