-- KHEM — online only: the offline stock count is retired and held at zero.
--
-- prompts/admin-people-benefits-stage-2.md. Since 2026-12-15 the shop sells
-- online only. `0042_inventory_channels.sql` split stock into
-- "inventoryOnline" and "inventoryOffline"; the Desk no longer reads or writes
-- the second, and every product was set to 0 offline on 2026-12-15.
--
-- This constraint makes that permanent at the database: nothing — a stray
-- `set_channel_stock(…, 'OFFLINE', n)`, `transfer_stock`, `record_offline_sale`,
-- or a `place_order()` called without a channel (it falls back to OFFLINE) —
-- can put a unit back on a shelf that no longer exists. Such a call now fails
-- loudly instead of quietly selling from, or stocking, a count nobody sees.
--
-- `place_order()` and every other function are unchanged. Reversible:
--   alter table public."Product" drop constraint product_offline_stock_retired;

do $$
begin
  if exists (select 1 from public."Product" where "inventoryOffline" <> 0) then
    raise exception 'Some products still hold offline stock; set them to 0 before applying 0106.';
  end if;
end $$;

alter table public."Product"
  drop constraint if exists product_offline_stock_retired;

alter table public."Product"
  add constraint product_offline_stock_retired check ("inventoryOffline" = 0);
