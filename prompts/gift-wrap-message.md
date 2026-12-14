# Gift per item — "Make it a gift" on the product page (Phase 1)

Branch: `feat/gift-wrap-message` (from `feat/arabic-content-review` @ `f0925b8`).

## Goal

Let a shopper turn any bottle into a gift from its product page: a hand-written
card with the recipient's name and a short message, free gift wrapping, and no
prices inside the parcel. Several gifts of the same perfume can carry different
cards (Ramadan / Eid buyers sending to many people). The atelier sees every
card to write; the buyer sees them in the email and in their account.

Research summary (owner-approved Phase 1, 2026-12-13): Dior, Diptyque, Jo
Malone and Byredo all give **free wrapping** and a **personal message**;
product-level personalisation is what makes the gift feel unique. Engraving /
custom labels are Phase 2 (paid, non-returnable) — out of scope here.

## Owner decisions

| Topic | Decision |
|---|---|
| Where | Per item, on the product page (and editable in the bag). |
| Wrapping | **Free**, automatically on for every gift. No price, total, Paymob, finance or refund change. |
| Card | Recipient name (optional, 40 chars) + message (150 chars, max 4 lines). |
| Same perfume, different cards | Supported. |
| Payment | **Both methods stay open** (owner, 2026-12-13). With a gift + cash on delivery, show one gentle note that the courier collects from whoever receives the parcel; card/wallet keeps the surprise. Never blocked. |
| Visible in | Admin order · confirmation email · customer account order. |
| Prices inside parcel | Never, for any order with a gift (team instruction on the admin order). |

## Design — gifts attach to a line, they do not split it

The bag keeps its current shape (`{ productId, quantity }` per product), so
pricing, stock holds, discounts, offers, points, credit and `place_order()`'s
item handling are untouched. Gifts are a separate list:

```ts
interface GiftCard { id: string; productId: string; recipient: string; message: string }
```

- Stored in the browser beside the bag (`khem.gifts.v1`), validated like the
  cart blob; at most one card per unit (`cards for a product ≤ its quantity`).
- "Make it a gift" on the PDP adds **one unit + one card**. Removing a unit in
  the bag that would leave more cards than units removes the newest card.
- Removing the product removes its cards; clearing the bag clears them.

## Existing code inspected

- `src/providers/cart-provider.tsx` (lines keyed by `productId`, persisted via
  `src/lib/storage.ts` `createPersistentStore`).
- `src/schemas/checkout.ts` (`items` unique by product, `note`, `paymentMethod`),
  `src/actions/checkout.ts` (`place_order` payload).
- `place_order(payload jsonb)` — latest in `0062_sales_ledger.sql`; the new
  migration starts from the **live** definition (`pg_get_functiondef`).
- PDP purchase block `src/components/ecommerce/ProductPurchase.tsx` /
  `src/components/product/ProductDetail.tsx`; bag `CartDrawer`, cart page;
  checkout `CheckoutView`, payment step; admin order page; order email copy +
  templates (`escape.ts`); account order views.

## Files likely to change

- `supabase/sql/0101_order_gifts.sql` — table `"OrderGift"` + `place_order()`.
- `src/providers/gift-provider.tsx` (new) + `src/lib/storage.ts` key.
- `src/components/product/GiftOption.tsx` (new) in the PDP purchase block.
- Bag: gift cards under each line (edit / remove), "Gift wrapping —
  Complimentary" row.
- Checkout: gifts review block; gentle note under cash on delivery when gifts
  exist (both methods stay open); schema + action.
- `src/schemas/db/orders.ts`, admin order page, account order detail, order
  emails, both dictionaries.

## Implementation requirements

### Database (0101)
- `"OrderGift"`: `id uuid pk`, `orderId` → `"Order"(id)` on delete cascade,
  `productSlug text not null`, `recipient text null (≤ 40)`,
  `message text not null (1–150)`, `createdAt`. RLS enabled with the same
  policies as the order-items table (customer reads own order's rows; service
  role writes).
- `place_order()`: accept `payload.gifts` (array, ≤ 20). Inside the same
  transaction: reject if any card's product is not in `items`, if cards for a
  product exceed its quantity. Cash on delivery is allowed with gifts.
  Insert rows after the order row. No other change.

### Product page (EN / AR)
- Under Add to bag: a quiet link-button **"Make it a gift"** / «اجعلها هدية»
  with a gift icon (Lucide `Gift`, stroke 1.25).
- Opens an inline panel (height/opacity, ease-luxury, no bounce):
  - "To" / «إلى» (optional), "Your message — we write it by hand" /
    «رسالتك — نكتبها بخط اليد», counter `0/150`.
  - Line: "Gift wrapped, free · No prices inside" /
    «تغليف هدية مجاني · دون أي أسعار بالداخل».
  - Button **"Add as a gift"** / «أضفها كهدية» (disabled until a message).
- Toast/drawer confirms "Added as a gift".
- Not shown for sold-out products; works for perfumes, mists and sets.

### Bag
- Under a line with cards: "Gift for Sara — 'Happy birthday…'" per card,
  edit (same panel) and remove.
- Summary row "Gift wrapping — Complimentary" when any card exists.

### Checkout
- "Your gifts" block listing every card (editable link back to the bag).
- Both payment methods stay available. When cards exist **and** cash on
  delivery is selected, show a quiet note under the cash option: "With cash on
  delivery, the courier collects the amount from whoever receives the parcel.
  If the gift goes straight to its recipient, paying by card or wallet keeps
  the surprise." / «ملاحظة: في الدفع عند الاستلام سيطلب المندوب المبلغ ممن
  يستلم الطرد. إذا كانت الهدية ستصل مباشرةً إلى صاحبها، فالدفع بالبطاقة أو
  المحفظة يحافظ على المفاجأة.»
- `checkoutSchema.gifts`: array ≤ 20 of `{ productId, recipient ≤ 40,
  message 1–150, ≤ 4 lines }`, control characters stripped; refine: per-product
  count ≤ quantity. Error keys in both dictionaries.

### Display
- **Admin order:** gold "GIFT" badge; "Gift cards to write" list (product,
  recipient, message with line breaks); instruction "Wrap each gift · no prices
  inside the parcel".
- **Confirmation email (EN/AR):** "Your gift cards" block, escaped.
- **Account order:** "Gift" chip + the cards.

## Security requirements

- Card text is customer input: React text only, `escape.ts` in emails, Zod
  limits **and** DB check constraints; no HTML, no links rendered.
- No new endpoint; gifts travel only through the existing checkout Server
  Action → `place_order()` (server-side rules repeated in SQL).
- `"OrderGift"` RLS mirrors order items; no anon write.
- No change to price, discount, credit, points, stock or Paymob amount logic.

## Acceptance criteria

- A bag without gifts behaves exactly as today (payload, totals, cash allowed).
- PDP adds 1 unit + 1 card; two cards on the same perfume = quantity 2.
- Bag/checkout show cards; removing units trims cards; clearing clears.
- Gifts + cash on delivery: order allowed, the note is shown; card/wallet: no note.
- Order stores cards; admin, email (EN/AR) and account show them correctly.
- RTL correct; phone width safe; no layout shift on panel open.
- `tsc`, eslint, unit tests (new: gift schema rules), `next build` pass;
  0101 dry-run (rolled back) clean before applying.

## Checks to run

```
npx tsc --noEmit
npx eslint <changed files>
npx tsx --conditions=react-server --test scripts/*.test.ts
npx next build
```

## Manual test steps (after implementation)

1. `/ar/perfume/onyx-night` → «اجعلها هدية» → write «إلى سارة / كل عام وأنتِ
   بخير» → «أضفها كهدية». Bag shows ONYX NIGHT ×1 with the card.
2. Add a second card for another name on the same perfume → quantity 2, two
   cards.
3. Lower quantity to 1 → one card remains.
4. Checkout: "Your gifts" lists the card; choose cash on delivery → the gift
   note appears and the order goes through; switch to card (Paymob sandbox) →
   note disappears, amount equals the bag total.
5. Admin → order: GIFT badge, card text exactly as typed, wrap/no-prices line.
6. Confirmation email (Arabic) shows the card; Account → order shows it.
7. A bag with no gifts shows no gift note and orders exactly as before.

## Outcome (2026-12-13)

- **0101 applied**: `"OrderGift"` (RLS on, browser key refused — verified) and
  `place_order()` reading `payload.gifts` with the rules repeated in SQL.
  Tested in a rolled-back transaction: 2 cards stored (Arabic line break
  kept), 3 cards on 2 bottles refused, an order without gifts unchanged,
  totals unchanged. Order numbers KHEM-2026-1198…1200 were consumed by the test.
- Bag: cards ride beside the lines (`khem.gifts.v1`), fitted on every change
  (`fitGiftsToLines`); "Buy now" carries none.
- UI: `GiftOption` (PDP, all products incl. sets), `GiftCardForm` with a live
  card preview, `GiftLineCards` (drawer + /cart), wrap row, `CheckoutGifts`,
  cash note under cash on delivery (both methods open), admin GIFT badge and
  "Gift cards to write" first in the column, account chip + cards, confirmation
  email block (+ plain text) and team slip, order-confirmed gift note with a
  short spam hint (count only on that public page).
- `.gift-script` (globals.css): italic book serif on English pages — Cinzel is
  capitals only; Amiri on Arabic pages.
- Checks: tsc, eslint, 130/130 unit tests (new `scripts/gift.test.ts`),
  `next build`; browser-tested AR + EN, desktop + phone (PDP panel, add, two
  cards, quantity trim, cart, checkout); emails rendered with hostile text →
  escaped. Not done: a real end-to-end order (writes production) — owner's
  manual test.

## Follow-up: gift wrap without a card (owner, 2026-12-13)

- **0102 applied**: `"OrderGift".message` nullable (null = wrapped, no card;
  then no recipient either — constraint `OrderGift_no_card_no_name`);
  `place_order()` stores an empty message as null instead of refusing it.
  Tested rolled back (order numbers 1201–1203 consumed).
- Form: "Add a hand-written card" switch (on by default). Off → fields fold
  away, preview becomes a ribbon-tied box, button "Add gift-wrapped". Editing a
  wrap-only gift in the bag offers "Add a card"; "Remove gift" removes the
  gift (the bottle stays).
- Bag / checkout / account / admin / emails: "Gift-wrapped · no card"; admin
  section "Gifts to prepare", team slip "Wrap only — no card". Headings now
  "Your gifts" so they fit both kinds.
- Checks: tsc, eslint, 131/131 tests, build, browser (AR), email render.

## Follow-up: admin switches (owner, 2026-12-14)

- **Admin → Settings → Gifting** (beside Delivery): two instant switches,
  "Hand-written gift cards" and "Gift wrapping" (`GiftingSettings`, action
  `setGiftService`, `requireAdmin()` first, Zod, `revalidateGifting()`).
- **0104 applied** (with the other session's 0103, owner-approved):
  `"BoutiqueSetting"."giftCardsEnabled"/"giftWrapEnabled"`, `"OrderGift".wrapped`
  (+ check: a card or a wrap, never neither); `place_order()` reads the switches
  itself — cards off → wrap-only; wrap off → cards unwrapped, wrap-only gifts
  skipped; both off → gifts ignored, order proceeds. Dry-run of all four
  combinations rolled back before applying; `place_order` grants unchanged.
- Storefront: `GiftSettingsProvider` from the `[locale]` layout
  (`getGiftSettings()`, own select, fails to "both on"); one rule
  `giftsForSettings()` shared by bag, summary and checkout; the PDP option
  hides when both are off; the card switch only shows when both are on.
- Team: admin order and team email say "Card only — do not wrap" when a gift
  was ordered with wrapping off; instruction line adapts.
- Checks: tsc, eslint, 132/132 tests, build, public key = SELECT only on
  `"BoutiqueSetting"`. Not done: flipping the live switches (a production write)
  — owner's manual test.
