-- KHEM — the Hair Mist product type (prompts/hair-mist-under-body-care.md).
--
-- The four Room Sprays become Hair Mists sold from Body Care. That needs a
-- product type of their own: a hair mist is a body product, and
-- `product_type_matches_kind()` holds `ROOM_SPRAY` to a `HOME` collection.
--
-- Its own file because Postgres will not let a new enum value be used inside
-- the transaction that adds it; `0084_hair_mist_range.sql` is where it is used.
--
-- Additive and harmless to the running site: no row carries the value until
-- 0084 runs, and `ROOM_SPRAY` stays (enum values cannot be dropped safely).

alter type public."ProductType" add value if not exists 'HAIR_MIST';
