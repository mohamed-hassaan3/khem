# Supabase — the database behind KHEM

Everything the site renders lives here: the catalog, the editorial content, the
legal documents, the stockist directory, the contact details, and the product
comments. `src/data/` no longer exists — `src/services/` queries Postgres, and
no component or page knows the difference.

## Layout

```
sql/     schema, applied in filename order by `npm run db:migrate`
seed/    a generated export of the database — written by `npm run db:dump`,
         loaded back by `npm run db:seed`
```

| File | What it creates |
| :--- | :--- |
| `sql/0001_catalog.sql` | `Collection`, `Product`, `ProductImage`, the three catalog enums, RLS |
| `sql/0002_content.sql` | `Testimonial`, `Ingredient` (+ `IngredientFamily`, `IngredientUsage`), `Article`, `TimelineEvent`, `BrandValue`, `MissionStatement`, `CraftPillar`, `CraftStep`, `CraftStat`, `CraftQuote` |
| `sql/0003_directory.sql` | `Stockist`, `ContactChannel`, `SocialProfile`, `EnquirySubject`, `BoutiqueSetting`, `LegalDocument` |
| `sql/0004_search.sql` | pgvector + full-text columns, HNSW index, `hybrid_search_products()`, `related_products()`, the embedding-invalidation trigger |
| `sql/0005_comments.sql` | `product_comment`, with a real foreign key onto `Product(slug)` |
| `sql/0006_privileges.sql` | revokes the write grants Supabase hands `anon`/`authenticated` by default |
| `sql/0015_orders.sql` | `Order`, `OrderItem`, the three order enums, `place_order()` / `restock_order()` / `set_order_status()`, and the sales reports — readable with the **secret key only** |
| `sql/0016_checkout.sql` | `PaymentMethod`, the shipping-address and `locale` columns on `Order`, the Stripe intent id, `settle_order_payment()` and `expire_unpaid_orders()` — the storefront half of `0015`, and it replaces `place_order()` in place |
| `sql/0054_stripe_webhook_events.sql` | `StripeWebhookEvent` and `record_stripe_event()` — one row per Stripe event already acted on, so a redelivered webhook is recognised and ignored. Service-role only, like every other order table |
| `sql/0062_sales_ledger.sql` | `"Product"."costInCents"`, `order_item_sales_ledger`, the `"SalesLedgerRow"` view and the two reporting functions — one immutable row per sold line carrying the list value, what each of the five benefits took off, what was paid, the cost snapshot and the profit. Written by `place_order()` in the same transaction as the order. Service-role only, and the cost column is revoked from the public roles by name |
| `sql/0063_finance.sql` | `expense_categories`, `expense_recurring_rules`, `expenses`, `financial_targets`, and the six reporting functions — the operating-expense ledger, monthly targets, and the joins that turn `0062`'s gross profit into a net one. It **reads** `"SalesLedgerRow"` and writes nothing to it: revenue and COGS still come from the sales ledger, and rent is never a cost of goods. Service-role only, like every table above it |
| `sql/0075_arabic_search.sql` | `ar_fold()` (strips «ال», diacritics, alef/ya/ta-marbuta variants) applied to `search_vector_ar` and to Arabic queries; `hybrid_search_products` picks the Arabic index for any Arabic query; `fragrance_notes` — the bilingual glossary of every note, seeded from the products' own EN/AR pairs, embedded by `npm run embed` |
| `sql/0076_search_match_notes.sql` | `search_match_notes()` — for a meaning-based search, each result's own notes closest to the query (floor + window), in the page language. Powers the "Matches" lines |
| `sql/0077_cairo_report_days.sql` | Report days run from Cairo midnight: `DailySales`, `daily_sales`, `product_sales`, `channel_split`, the `finance_*` functions, `generate_recurring_expenses` and the `search_*` report functions use `Africa/Cairo` instead of UTC (prompts/cairo-time-zone.md) |
| `sql/0074_search_events.sql` | `search_events` — one anonymous row per committed search (query, locale, result count, mode, time; no identity), the three `/admin/search` report functions and `purge_search_events()` (90-day retention, daily cron). Service-role only |
| `sql/0070_claim_guest_orders.sql` | `claim_guest_orders()` — atomic, service-role-only claim of unowned online orders matching an explicitly verified Clerk primary email |

`manual/claim-guest-orders.sql` is a separate, preview-only legacy backfill
script. It is outside `sql/`, so `npm run db:migrate` never applies it. Its
mapping must be populated from verified Clerk identities and its commented
UPDATE requires separate review and approval.

## Commands

```bash
npm run db:migrate    # apply sql/*.sql — idempotent, safe to re-run

npm run db:seed       # load seed/*.json — upserts, never deletes
npm run db:dump       # write seed/*.json back out of the database
npm run db:verify     # counts, integrity, and the security assertions
npm run db:test:sales # the sales-ledger pricing scenarios — always rolls back
npm run db:test:finance # the finance calculations — always rolls back
npm run embed         # fill Product.embedding through the AI Gateway
npm run embed -- --check   # non-zero exit if any product lacks a vector
```

`db:test:sales` places real orders through `place_order()` — a coupon, a
promotion, a Buy 2 Get 1, a Discovery Credit, a points redemption, a refund —
and asserts what `order_item_sales_ledger` recorded for each, then rolls the
whole transaction back. It is safe against a live database; the only trace it
leaves is a gap in `order_number_seq`, which is a sequence and does not roll
back.

`db:test:finance` does the same for Finance: it places an order, records
expenses, generates a recurring rule, sets a target and refunds an order, then
asserts what each one moved — including that Finance and Sales & Profit report
**identical** revenue for the same window, which is the guarantee that Finance
never became a second sales engine. It also checks the pure pace and comparison
arithmetic in `src/lib/admin/finance.ts` against the worked examples in
`src/docs/Finance-Expenses.md`. Same rollback, same sequence caveat.

A fresh project is `db:migrate`, `db:seed`, `embed`, in that order.

## Moving the project to another region

`npm run db:dump` is **not** a migration tool: it exports the catalog, content
and directory only, and would lose orders, customers, finance and campaigns.
Supabase's "Restore to a new project" keeps the source region. A region move is
a whole-schema `pg_dump`/`psql` of `public` plus a file copy of Storage:

```bash
PG=/Applications/Postgres.app/Contents/Versions/17/bin   # pg_dump 17 for Postgres 17
$PG/pg_dump "$SOURCE" --schema=public --schema-only --no-owner --no-publications -f schema.sql
$PG/pg_dump "$SOURCE" --schema=public --data-only   --no-owner --no-publications -f data.sql
# drop CREATE SCHEMA public / COMMENT ON SCHEMA public from schema.sql, enable
# vector + pg_trgm in schema `extensions` on the target, then:
$PG/psql "$TARGET" --single-transaction -v ON_ERROR_STOP=1 -f schema.sql \
     -c 'SET session_replication_role = replica' -f data.sql \
     -c "notify pgrst, 'reload schema'"
npm run db:copy-storage            # files; `-- --check` to compare
```

**Then restore the grants.** A new project's default privileges give `anon`
and `authenticated` `TRUNCATE`, `REFERENCES`, `TRIGGER` and `MAINTAIN` on every
table created by the restore, and the dump does not revoke them. `TRUNCATE`
ignores RLS. Revoke them on existing tables and for future ones, then diff
`pg_class.relacl` and `pg_default_acl` against the source. Both must be identical:

```sql
revoke truncate, references, trigger, maintain on all tables in schema public from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables from anon, authenticated;
notify pgrst, 'reload schema';
```

Also strip the `ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin` lines from
`schema.sql`: the new project already has them, and `postgres` may not set them.

Use **session-pooler (port 5432)** URLs for both. Dumps contain customer PII:
write them outside the repository and delete them afterwards. The Tokyo →
Frankfurt move of Nov 2026 is written up in `prompts/supabase-region-migration.md`.

## Migrations applied out of order (Nov 2026)

On the Frankfurt database `schema_migrations` ends at `0071`, but:

- `0072a_scent_profile_product.sql` **is applied** (by hand, before the move) and
  not recorded. It is idempotent.
- `0072b_drop_ingredient_families.sql` is **not applied**. It is destructive and
  waits until the scent-profile code is verified.
- `0073_product_embedding_invalidation.sql` **is applied** directly with
  `psql --single-transaction` (2026-11-18) and not recorded, so that applying it
  did not also run `0072b`. It is idempotent.
- `0074_search_events.sql` (search tracking) **is applied** the same way
  (2026-11-18). It is idempotent.
- `0075_arabic_search.sql` (Arabic folding, script-aware search, the
  `fragrance_notes` glossary) and `0076_search_match_notes.sql` ("Matches"
  explanations) **are applied** the same way (2026-11-18). Both are idempotent.
- `0077_cairo_report_days.sql` (Cairo report days) **is applied** the same way
  (2026-11-19). It is idempotent.
- `0078_catalog_rpc_projection.sql` (search and related-products projection,
  460 → 13 ms) **is applied** the same way (2026-11-19). It is idempotent.
- `0079_hero_mobile_video.sql` (`HeroSetting."videoMobileUrl"`) **is applied**
  the same way (2026-11-19), with the PostgREST reload. It is idempotent.
  **The column is unused since 2026-11-19**: the owner chose one film link per
  section, with both cuts built by Cloudinary
  (`prompts/single-video-auto-renditions.md`). Nothing reads or writes it, and
  it held no value when the code stopped reading it. Leave it, or drop it in a
  later cleanup migration.

- `0082_home_style_and_section_copy.sql` (`BoutiqueSetting."homeStyle"`, the
  `LandingSection.settings.copy` guard) **is applied** the same way
  (2026-11-28), with the PostgREST reload. It is idempotent.

**Update (checked on the live database, 2026-11-28):** `npm run db:migrate`
was run on 2026-11-23 and recorded everything from `0072a` through `0081` in
`public.schema_migrations` — **including `0072b`**. Its targets are gone: no
`families` column on `"Ingredient"` or `"ScentProfile"`, no
`assert_ingredient_families()`, no family indexes or triggers.
`"IngredientFamily"` (7 rows) and `"ScentProfileProduct"` (53 rows) remain,
as 0072b intended. `npm run db:migrate` is safe to use again.

`0082` was applied directly (above) and is not in the ledger; the next
`npm run db:migrate` re-runs it harmlessly (it is idempotent) and records it.
**Done 2026-12-03:** `npm run db:migrate` re-ran `0082` (no rows changed —
`homeStyle` stayed `EDITORIAL`) and recorded it together with `0083`.

- `0083_hair_mist_type.sql` (the `HAIR_MIST` value of `"ProductType"`) **is
  applied** (2026-12-03, through `npm run db:migrate`). Additive; harmless to
  code that does not know the value, because no row carries it until `0084`.

- `0084_hair_mist_range.sql` — Room Spray becomes Hair Mist under Body Care
  (`prompts/hair-mist-under-body-care.md`). **Apply only after the code that
  knows `HAIR_MIST` is deployed**: the storefront validates every product's
  type against `PRODUCT_TYPE_VALUES`, and the old build would reject the
  re-typed rows. Take a snapshot first:
  `npx tsx --env-file-if-exists=.env.local scripts/backup-hair-mist-rows.ts <dir outside the repo>`.
  Rehearsed on 2026-12-03 inside a rolled-back transaction on production —
  every statement, trigger and the closing assertions passed, and a second run
  changed nothing. **Applied 2026-12-04**, after the deploy; `npm run embed`
  run (5 products). A migration writes behind the admin's back, so nothing
  revalidates: pages *and* the fetch cache they were built from keep the old
  rows until their ISR window ends — a fresh `next build` reuses
  `.next/cache/fetch-cache` and bakes them in again. One save in
  **Admin → Navigation** (`revalidateNavigation()` → the whole `[locale]`
  tree) clears both.

- `0085_scent_profile_hair_mist.sql` — **applied 2026-12-04**. Fixes a
  regression from 0084: the public read policy on `"ScentProfileProduct"`
  still listed `ROOM_SPRAY`/`HOME`, so the hair mists' 16 family memberships
  were invisible to visitors. Policy now mirrors `isScentItem()`. Verified
  through the publishable key: 16 rows readable.

- `0093_hair_mist_ids.sql` — **applied 2026-12-13** through `npm run db:migrate`
  (which also recorded `0092`, applied by hand on 2026-12-12; idempotent re-run).
  The last Room Spray / Gemstone leftovers on the mists: hair-mist product ids
  and the Hair Mist collection id follow their slugs; the mists' Gemstone-named
  primary image ids become `<slug>-image-0`; all 24 mist photos point at the
  owner's new WebP uploads (the old files were deleted in Cloudinary); body-mist
  SKUs end `-100`; six ledger lines relabelled Hair Mist; `"ProductType"` loses
  `ROOM_SPRAY` and `"CollectionKind"` loses `HOME` (types rebuilt; the
  `ScentProfileProduct` read policy, two triggers and
  `related_products(text, int, "CollectionKind"[])` are dropped and recreated
  verbatim). Rehearsed in a rolled-back transaction first, twice-run safe.

## After a migration: reload the schema cache

`npm run db:migrate` changes Postgres. It does **not** tell Supabase's API layer
about it.

PostgREST — everything reached through `@supabase/supabase-js`, which is every
storefront and dashboard read — serves from a cached copy of the schema. A
migration that creates or renames a table, adds a column the API must return, or
changes a view or function signature leaves that cache stale, and the client
answers:

```
Could not find the table 'public.X' in the schema cache
```

The failure is quiet in the worst way. Services here are written to degrade
rather than throw, so a stale cache does not produce an error page: the home
page falls back to its shipped section order, a grid renders empty, a setting
looks unsaved. The feature appears to have been built wrong.

**`npm run db:migrate` now does this for you.** Its last statement, outside the
migration transaction, is:

```sql
notify pgrst, 'reload schema';
```

and it says so on success: *"Schema applied. PostgREST schema cache reload
signalled."* If you do not see that line, the reload did not happen.

It is automated rather than documented because the failure is invisible: a green
migration and a broken page look identical, and the rule only helps the person
who remembers it. Applying schema by any other route — the Supabase SQL editor,
`psql`, a dashboard migration — leaves the cache stale, so run the `notify`
yourself or restart the API (Settings → API → Restart) before validating
anything.

## Where content is edited

**In Supabase — never in `seed/`.** The table editor and the admin dashboard
are the only places content changes. The JSON under `seed/` is a
*generated export*, kept in git so a fresh project (a preview branch, a restored
backup, a new environment) can be rebuilt from the repository rather than by
hand. It is not a second, editable copy of the catalog.

That makes the loop:

```bash
# 1. edit in the Supabase table editor or /admin
npm run db:dump              # 2. pull the change into seed/*.json
git diff supabase/seed/       # 3. read it — this is your changelog
git commit                    # 4. keep it
```

`db:dump` is read-only, so it is safe against production, and it refuses to
write an empty catalog — pointing it at the wrong project fails loudly instead
of replacing the export with `[]`. Dumping an unedited database produces no
diff at all, so any diff is a real change.

The direction that has teeth is the other one: `db:seed` writes the file *into*
the database. Run it after a dump, not before, or you will push a stale export
over live edits. It only ever upserts — a row deleted in Supabase is not deleted
by seeding — so deletions stay deliberate.

`db:dump` covers all three files — the catalog, the editorial content, and the
directory — including every `_ar` translation and every `isPublished` flag. An
article unpublished in the dashboard stays unpublished through a seed; a
translation written on the platform survives one. Nothing here is edited in the
repository any more.

The only field the database does not own is *which* enquiry subjects exist:
`src/schemas/contact.ts` validates a submitted subject against the
`ENQUIRY_SUBJECTS` constant, so a subject added in Supabase would be rejected by
the form it appeared on. Add one in the constant. Its Arabic label is ordinary
content and round-trips like everything else.

### Connecting

The scripts read `SUPABASE_DB_URL` from `.env.local` — the **session pooler**
(`aws-0-<region>.pooler.supabase.com:5432`, user `postgres.<ref>`), not
`db.<ref>.supabase.co`. The direct host publishes an AAAA record and no A
record, so on a network without IPv6 it does not resolve at all. Session mode
(port 5432, not 6543) because these scripts issue DDL and hold transactions.

Nothing under `src/` uses that URL. The application talks to the Data API,
where row level security applies.

## Security model

Three things hold, and `npm run db:verify` asserts all three:

1. **RLS is enabled on every table**, with a `select` policy carrying the
   published predicate — `isArchived = false and deletedAt is null` for
   products, `isPublished` for stockists, testimonials, articles and comments.
   The policy is the access control, not a second copy of the query's `where`.
2. **The public roles hold `select` and nothing else.** No insert, update or
   delete policy exists for `anon` or `authenticated` anywhere, and
   `0006_privileges.sql` takes back the DML grants a stock Supabase project
   attaches to every new table in `public`.
3. **Reads use the publishable key, writes use the secret key.** Every
   `src/services/*` read goes through `getSupabasePublic()`, so a policy mistake
   fails loudly instead of being masked by a key that bypasses RLS.
   `getSupabaseAdmin()` — `SUPABASE_SECRET_KEY`, which *does* bypass RLS — is
   reached only by `src/actions/comments.ts` and the `scripts/db-*` tooling, and
   `src/lib/supabase.ts` is guarded by `server-only` so neither key can reach a
   client bundle.

Identity is Clerk's, not Supabase Auth's, so `auth.uid()` is always null and no
policy can express "this row is mine". That is why comment authorship is stamped
server-side from the session rather than enforced in SQL.

## Search and related products

Both run on the same vectors.

`hybrid_search_products()` fuses a full-text ranking with a pgvector
nearest-neighbour ranking using Reciprocal Rank Fusion — exact names stay on top
while conceptual queries ("smoky, for a winter night") reach products that share
no words with them. `related_products()` orders the PDP rail by cosine distance
between product embeddings, so the suggestions are fragrances that actually
smell alike rather than whichever three share a collection.

What gets embedded is `Product.search_document`, a **generated column**. The
full-text index reads the same column, so both halves of a hybrid search
describe the same text — and there is no TypeScript twin of that string to drift
out of step. An AFTER UPDATE trigger (`0073_product_embedding_invalidation.sql`)
nulls `embedding` only when `search_document` really changes — never on stock,
price or status updates — so editing a product's text marks it for re-embedding
and `npm run embed` picks up the nulls.

Until `npm run embed` has run, everything still works: search returns the
full-text ranking and the related rail falls back to own-collection-first
ordering. `EMBEDDING_MODEL`, `EMBEDDING_DIMENSIONS` and `EMBEDDING_VERSION` in
`src/lib/search/config.ts` must stay in step with the `vector(1536)` column —
changing the model to one of a different width is an `alter` plus a full
re-embed.

Credentials: `AI_GATEWAY_API_KEY` (model `cohere/embed-v4.0`) — in `.env.local` locally, and in
`/srv/khem/shared/.env.production` on the VPS.

## Editing content

The database is the source of truth. Edit rows in the Supabase table editor;
`seed/*.json` is a snapshot for rebuilding an empty project, not a place to make
changes. `db:seed` upserts and never deletes, so removing a record from the JSON
does not remove it from the database — unpublish or delete it deliberately.

Two lists are deliberately duplicated in code, and `db:verify` fails if they
drift:

- `ENQUIRY_SUBJECTS` in `src/constants/contact.ts` is the allow-list the contact
  Server Action validates against, because a submitted subject reaches a mail
  header and must not be validated against an editable row.
- The stockist regions and the olfactive families are unions in `src/types/`,
  because the dictionary keys are typed against them.

## Migrating this to the Supabase CLI

The files are written so that adopting the CLI is a copy, not a rewrite.
Migration filenames are generated, never invented:

```bash
supabase migration new catalog     # then paste sql/0001_catalog.sql, and so on
supabase db reset --local
supabase db advisors               # fix everything it reports before committing
```
