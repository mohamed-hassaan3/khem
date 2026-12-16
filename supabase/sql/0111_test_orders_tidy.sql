-- 0111 — Delete test orders, tidier (2026-12-16, prompts/admin-test-mode.md).
--
-- Same as 0110's delete_test_orders(), plus: the bell's "read" markers for the
-- deleted orders go too, and once no TEST order is left the TEST counter starts
-- again at 0001. The real KHEM counter is never touched.

create or replace function public.delete_test_orders()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_count integer := 0;
begin
  for v_order in
    select id, status from public."Order"
     where "paymentTest" and "orderNumber" like 'TEST-%'
     for update
  loop
    if v_order.status not in ('CANCELLED', 'REFUNDED') then
      perform public.set_order_status(v_order.id, 'CANCELLED');
    end if;
    delete from public."InventoryMovement" where "orderId" = v_order.id;
    delete from public.admin_notification_reads where "entityId" = v_order.id;
    delete from public.customer_notification_reads where "entityId" = v_order.id;
    delete from public."Order" where id = v_order.id;
    v_count := v_count + 1;
  end loop;

  -- None left: the next test order is TEST-…-0001 again. Only the TEST counter;
  -- the real one is never touched here.
  if not exists (select 1 from public."Order" where "orderNumber" like 'TEST-%') then
    perform setval('public.test_order_number_seq', 1, false);
  end if;

  return v_count;
end;
$$;

revoke all on function public.delete_test_orders() from public, anon, authenticated;
grant execute on function public.delete_test_orders() to service_role;
