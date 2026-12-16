-- 0112 — The first real order is …-1001 (owner, 2026-12-16).
--
-- Applied by hand on 2026-12-16 (counter moved from 999 to 1000, so the next
-- real order is KHEM-2027-1001). Kept as a file so a fresh database matches.
-- Moves only from 999 — on the live database it is already 1000, so this does
-- nothing there, and it never rewinds a counter real orders have advanced.
do $$
begin
  if (select last_value from public.order_number_seq) = 999 then
    perform setval('public.order_number_seq', 1000, true);
  end if;
end $$;
