# Stage 6 — Benefits overview and Loyalty

Part of `prompts/admin-people-and-benefits.md`. Owner: "go" (2026-12-16).

## Benefits → Overview (`/admin/benefits`)

Six cards (Welcome gift, Sale prices, Bundles, Codes, Points, Discovery
credits): what is running, what it costs, link to manage. Then "Can a customer
use these together?" — all ten pairs, stated exactly as checkout runs them
(read from `place_order()`, `resolve_offer()`, `offer_units_for_cart()` on
2026-12-16):

| Pair | Rule | Where |
|---|---|---|
| Sale price + Bundle | always (bundle values the sale price) | — |
| Sale price + Code | `promotions.stacksWithCodes` | each sale |
| Sale price + Points | `pointsStackWithPromotions` | switch here |
| Sale price + Credit | always (credit pays the sale price) | — |
| Bundle + Code | `offers.stacksWithCodes` | each bundle |
| Bundle + Points | `pointsStackWithOffers` | switch here |
| Bundle + Credit | `offers.stacksWithCredit` | each bundle |
| Code + Points | `pointsStackWithCodes` | switch here |
| Code + Credit | never (0027) | — |
| Points + Credit | `pointsStackWithCredit` | switch here |

`setPointsStacking` (new, `actions/admin/benefits.ts`) writes exactly one
column. No checkout logic changed.

## Loyalty → Points

The programme in one sentence (rates, % back, expiry, combining, bonuses),
then Outstanding and Balances; the full rules form moved into "Edit rules"
(open by default while the programme is off).

## Tested

Overview renders live data (OPENING DAY correctly shown as not running: it
ended 26 Nov). Points page sentence: "Spend EGP 100 → earn 10 points. 100
points = EGP 50 off (about 5% back)…". tsc + lint clean. Points switches not
flipped on the live DB.
