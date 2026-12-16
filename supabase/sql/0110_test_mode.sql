-- 0110 — Test mode (2026-12-16, prompts/admin-test-mode.md).
--
-- The owner can switch Desk test mode on. While it is on, an order placed at
-- the storefront checkout by a signed-in admin is a TEST order:
--
--   * numbered TEST-YYYY-NNNN from its own counter, so KHEM-… never skips;
--   * "paymentTest" = true from the moment it is written, so every money
--     report leaves it out (0109) and its card payment, if any, goes to the
--     Paymob sandbox keys;
--   * otherwise a real order: it holds stock, sends its emails, uses codes —
--     and `delete_test_orders()` gives all of that back.
--
-- Customers are never affected: the flag is decided on the server from the
-- admin's own session and passed to `place_order()`, which only the server
-- (service_role) may call. Desk phone/WhatsApp orders never pass it.

-- Owner decision (2026-12-16): with test mode, the "Counting from" mark of
-- 0109 is not needed — test orders are never KHEM-numbered and never counted.
-- Reports keep leaving out every test order (paymentTest); the mark goes.
-- Same signature, so the views and functions of 0109 that call it are untouched.
create or replace function public.order_counts_in_reports(p_payment_test boolean, p_placed_at timestamptz)
returns boolean
language sql
immutable
as $$
  select not coalesce(p_payment_test, false);
$$;

drop function if exists public.reports_start_at();
alter table public."BoutiqueSetting" drop column if exists "reportsFromOrderId";

-- And real numbering starts at 1000: the next real order is …-1000. The three
-- real orders cancelled before launch keep their numbers (1142, 1152, 1209) in
-- history; cancelled, they hold no stock and count as nothing. Moves only from
-- the value it holds now (1002), so a re-run or a later run changes nothing.
do $$
begin
  if (select last_value from public.order_number_seq) = 1002 then
    perform setval('public.order_number_seq', 999, true);
  else
    raise notice 'order_number_seq left as is (not at 1002)';
  end if;
end $$;

alter table public."BoutiqueSetting"
  add column if not exists "testMode" boolean not null default false;

comment on column public."BoutiqueSetting"."testMode" is
  'Desk test mode: storefront orders by signed-in admins become TEST-… orders. Customers are unaffected.';

create sequence if not exists public.test_order_number_seq start 1;
revoke all on sequence public.test_order_number_seq from public, anon, authenticated;
grant usage on sequence public.test_order_number_seq to service_role;

-- place_order(): the live definition, changed only in the declare block and
-- the "Order" insert (explicit number + test flag).

CREATE OR REPLACE FUNCTION public.place_order(payload jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_order_id   text;
  v_number     text;
  v_subtotal   int := 0;
  v_ship       int := coalesce((payload->>'shipInCents')::int, 0);
  v_channel    public."OrderChannel" :=
                 coalesce((payload->>'channel')::public."OrderChannel", 'OFFLINE');
  v_method     public."PaymentMethod" :=
                 coalesce((payload->>'paymentMethod')::public."PaymentMethod", 'CASH');
  v_locale     text := coalesce(nullif(payload->>'locale', ''), 'en');
  v_item       jsonb;
  v_slug       text;
  v_qty        int;
  v_product    record;
  -- Promotion pricing, restored from 0035.
  v_promo      record;
  v_promo_id   text;
  v_unit       int;
  -- Credits, 0027.
  v_credit_id  text := nullif(payload->>'creditId', '');
  v_owner      text := nullif(payload->>'clerkUserId', '');
  v_credit     record;
  v_applied    int := 0;
  v_eligible   int := 0;
  -- Discounts, 0028/0040.
  v_code       text := upper(btrim(coalesce(payload->>'discountCode', '')));
  v_discount   jsonb;
  v_disc_id    text;
  v_disc_code  text;
  v_disc_amt   int := 0;
  v_email      text := lower(nullif(payload->>'customerEmail', ''));
  -- Offers, 0060.
  v_offer      jsonb;
  v_offer_id   text;
  v_offer_lbl  text;
  v_offer_amt  int := 0;
  -- Points, 0059.
  v_asked      int := greatest(0, coalesce((payload->>'pointsToRedeem')::int, 0));
  v_points     jsonb;
  v_points_qty int := 0;
  v_points_amt int := 0;
  v_settings   public."BenefitSetting";
  -- What is left of the merchandise as each benefit takes its share.
  v_remaining  int := 0;
  v_promoted   boolean := false;
  -- Gift cards, 0101.
  v_gift       jsonb;
  v_gift_slug  text;
  v_gift_msg   text;
  v_gift_to    text;
  v_gift_units int;
  v_gift_used  int;
  v_gift_n     int := 0;
  -- The house's switches, 0104. Read here, never taken from the payload.
  v_gift_cards boolean := true;
  v_gift_wrap  boolean := true;
  -- Test mode, 0110. Set only by the storefront checkout for a signed-in admin
  -- while Desk test mode is on (or a card order on Paymob test keys). The
  -- function is callable by service_role only, so a browser can never set it.
  v_test       boolean := coalesce((payload->>'testOrder')::boolean, false);
begin
  if jsonb_typeof(payload->'items') <> 'array'
     or jsonb_array_length(payload->'items') = 0 then
    raise exception 'An order needs at least one line.'
      using errcode = 'check_violation';
  end if;

  if v_locale not in ('en', 'ar') then
    v_locale := 'en';
  end if;

  insert into public."Order" (
    "orderNumber", "paymentTest",
    "customerName", "customerEmail", "customerPhone", "clerkUserId",
    note, channel, "paymentMethod", locale,
    "shipLine1", "shipLine2", "shipCity", "shipState", "shipPostalCode", "shipCountry",
    "subtotalInCents", "shipInCents", "totalInCents"
  ) values (
    -- A test order draws from its own counter, so real numbers never skip.
    case when v_test
      then 'TEST-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.test_order_number_seq')::text, 4, '0')
      else 'KHEM-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_number_seq')::text, 4, '0')
    end,
    v_test,
    payload->>'customerName',
    nullif(payload->>'customerEmail', ''),
    nullif(payload->>'customerPhone', ''),
    nullif(payload->>'clerkUserId', ''),
    nullif(payload->>'note', ''),
    v_channel,
    v_method,
    v_locale,
    nullif(payload->>'shipLine1', ''),
    nullif(payload->>'shipLine2', ''),
    nullif(payload->>'shipCity', ''),
    nullif(payload->>'shipState', ''),
    nullif(payload->>'shipPostalCode', ''),
    nullif(payload->>'shipCountry', ''),
    0, v_ship, 0
  )
  returning id, "orderNumber" into v_order_id, v_number;

  -- The opening event. `PROCESSING` since 0051.
  insert into public."OrderStatusEvent" ("orderId", status)
  values (v_order_id, 'PROCESSING');

  for v_item in
    select value
    from jsonb_array_elements(payload->'items')
    order by value->>'slug'
  loop
    v_slug := v_item->>'slug';
    v_qty  := (v_item->>'quantity')::int;

    if v_qty is null or v_qty < 1 then
      raise exception 'Quantity must be at least 1.'
        using errcode = 'check_violation';
    end if;

    select slug, name, "priceInCents", "isArchived"
      into v_product
      from public."Product"
     where slug = v_slug
     for update;

    if not found then
      raise exception 'No product with the slug %.', v_slug
        using errcode = 'foreign_key_violation';
    end if;

    if v_product."isArchived" then
      raise exception '% is archived and cannot be sold.', v_product.name
        using errcode = 'check_violation';
    end if;

    /*
     * ── The price ─────────────────────────────────────────
     *
     * Restored from 0035, after four migrations without it. This is the
     * sentence the marketing work exists to serve: the browser sends slugs and
     * quantities, and what each of those costs is decided here, from rows this
     * transaction has locked.
     *
     * Looked up **after** the `for update` on the product, so a price edit and
     * a campaign edit racing this order serialise behind the same lock rather
     * than half-landing.
     *
     * The `found` check is load-bearing and the `v_promo_id := null` above it
     * doubly so: `select into` leaves the previous iteration's row in `v_promo`
     * when it matches nothing, so reading it unconditionally would price a
     * second bottle at the first one's campaign.
     */
    v_promo_id := null;

    select *
      into v_promo
      from public.active_product_promotions
     where "productSlug" = v_product.slug;

    if found then
      v_unit     := v_promo."priceInCents";
      v_promo_id := v_promo."promotionId";
      v_promoted := true;
    else
      v_unit := v_product."priceInCents";
    end if;

    insert into public."OrderItem" (
      "orderId", "productSlug", "productName", quantity, "priceInCents",
      "listPriceInCents", "promotionId"
    ) values (
      v_order_id, v_product.slug, v_product.name, v_qty, v_unit,
      -- Recorded only when it differs, so a plain sale carries no misleading
      -- "was" price on the order it becomes.
      case when v_promo_id is null then null else v_product."priceInCents" end,
      v_promo_id
    );

    /*
     * The decrement, the shortfall check and the ledger row are one call, and
     * they draw from the counter this order belongs to (0042).
     */
    perform public.move_stock(
      v_product.slug, v_channel, 'SALE', -v_qty,
      'Order ' || v_number, nullif(payload->>'clerkUserId', ''), v_order_id
    );

    v_subtotal := v_subtotal + (v_qty * v_unit);
  end loop;

  /*
   * ── 1b. Gift cards (0101; wrap-only 0102; switches 0104) ──
   *
   * A card rides on a unit already in the order: it never adds a line, a price
   * or a unit, so nothing below this block reads it. The rules are repeated
   * here because the browser that sent them is not trusted: every card names a
   * product in this order, a product carries no more cards than bottles, and
   * the text is bounded. Wrapping is complimentary and therefore not a column.
   */
  select coalesce("giftCardsEnabled", true), coalesce("giftWrapEnabled", true)
    into v_gift_cards, v_gift_wrap
    from public."BoutiqueSetting"
   where id = 'default';
  v_gift_cards := coalesce(v_gift_cards, true);
  v_gift_wrap  := coalesce(v_gift_wrap, true);

  -- Both switched off: the house offers no gifting, so any card sent is
  -- ignored rather than refused — the order itself is still wanted.
  if (v_gift_cards or v_gift_wrap)
     and payload ? 'gifts' and jsonb_typeof(payload->'gifts') = 'array' then
    if jsonb_array_length(payload->'gifts') > 20 then
      raise exception 'An order can carry at most 20 gift cards.'
        using errcode = 'check_violation', hint = 'GIFT:TOO_MANY';
    end if;

    for v_gift in select value from jsonb_array_elements(payload->'gifts')
    loop
      v_gift_slug := v_gift->>'slug';
      -- Cards switched off (0104): whatever was typed is dropped, the gift is
      -- wrapped only.
      v_gift_msg  := case when v_gift_cards
                          then btrim(coalesce(v_gift->>'message', ''))
                          else '' end;
      v_gift_to   := nullif(btrim(coalesce(v_gift->>'recipient', '')), '');

      -- An empty message is a wrapped gift with no card (0102): nothing to
      -- write, so no name to write it to either.
      if v_gift_msg = '' then
        v_gift_msg := null;
        v_gift_to  := null;
      elsif char_length(v_gift_msg) > 150 then
        raise exception 'A gift message must be at most 150 characters.'
          using errcode = 'check_violation', hint = 'GIFT:MESSAGE';
      end if;

      if v_gift_to is not null and char_length(v_gift_to) > 40 then
        raise exception 'A gift recipient name must be at most 40 characters.'
          using errcode = 'check_violation', hint = 'GIFT:RECIPIENT';
      end if;

      -- Wrapping switched off and no card: nothing left to prepare.
      continue when v_gift_msg is null and not v_gift_wrap;

      select coalesce(sum(quantity), 0)::int
        into v_gift_units
        from public."OrderItem"
       where "orderId" = v_order_id and "productSlug" = v_gift_slug;

      select count(*)::int
        into v_gift_used
        from public."OrderGift"
       where "orderId" = v_order_id and "productSlug" = v_gift_slug;

      if v_gift_units = 0 or v_gift_used >= v_gift_units then
        raise exception 'More gift cards than bottles of %.', coalesce(v_gift_slug, '?')
          using errcode = 'check_violation', hint = 'GIFT:COUNT';
      end if;

      insert into public."OrderGift" ("orderId", "productSlug", recipient, message, wrapped, "sortOrder")
      values (v_order_id, v_gift_slug, v_gift_to, v_gift_msg, v_gift_wrap, v_gift_n);

      v_gift_n := v_gift_n + 1;
    end loop;
  end if;

  v_remaining := v_subtotal;

  select * into v_settings from public.points_settings();

  -- ── 2. Offer ──────────────────────────────────────────────
  --
  -- The house's own benefit, chosen by the house. Nothing in the payload names
  -- one — that is the difference between an offer and a coupon.
  --
  -- Resolved before the coupon so the automatic benefit is weighed against the
  -- bag as it stands. `resolve_offer()` is given the code the customer typed and
  -- whether they are spending a credit, and declines itself when either would
  -- stack against its own switches: an offer nobody asked for yields quietly
  -- rather than refusing an order.

  v_offer := public.resolve_offer(jsonb_build_object(
    'orderId', v_order_id,
    'clerkUserId', v_owner,
    'email', v_email,
    'discountCode', v_code,
    'usingCredit', v_credit_id is not null
  ));

  if coalesce((v_offer->>'ok')::boolean, false) then
    v_offer_id  := v_offer->>'offerId';
    v_offer_lbl := v_offer->>'label';
    v_offer_amt := least((v_offer->>'amountInCents')::int, v_remaining);

    if v_offer_amt > 0 then
      insert into public.offer_redemptions (
        "offerId", "orderId", email, "clerkUserId", "amountInCents",
        "rewardProductSlug", "rewardUnitPriceInCents"
      ) values (
        v_offer_id, v_order_id, v_email, v_owner, v_offer_amt,
        v_offer->>'rewardProductSlug',
        (v_offer->>'rewardUnitPriceInCents')::int
      );

      v_remaining := v_remaining - v_offer_amt;
    else
      v_offer_id  := null;
      v_offer_lbl := null;
    end if;
  end if;

  -- ── 3. Discount ───────────────────────────────────────────
  --
  -- The 0051 block, unchanged. `resolve_discount()` judges the minimum against
  -- the **subtotal before any reduction** (0028) — judging it after would let a
  -- discount disqualify itself — and holds the lock that makes the caps real for
  -- the rest of this transaction.

  if v_code <> '' then
    v_discount := public.resolve_discount(jsonb_build_object(
      'code', v_code,
      'orderId', v_order_id,
      'email', v_email,
      'clerkUserId', v_owner,
      'subtotalInCents', v_subtotal
    ));

    if not coalesce((v_discount->>'ok')::boolean, false) then
      raise exception '%', coalesce(v_discount->>'reason', 'That code cannot be used.')
        using errcode = 'check_violation',
              hint = 'DISCOUNT:' || coalesce(v_discount->>'reasonCode', 'UNKNOWN');
    end if;

    v_disc_id   := v_discount->>'discountId';
    v_disc_code := v_discount->>'code';
    -- Capped against what the offer left, so the two together can never take off
    -- more than the merchandise is worth.
    v_disc_amt  := least((v_discount->>'amountInCents')::int, v_remaining);

    insert into public.discount_redemptions
      ("discountId", "orderId", email, "clerkUserId", "amountInCents")
    values (v_disc_id, v_order_id, v_email, v_owner, v_disc_amt);

    update public.discount_grants
       set "usedAt" = now(),
           "usedOrderId" = v_order_id
     where "discountId" = v_disc_id
       and email = v_email
       and "usedAt" is null;

    v_remaining := v_remaining - v_disc_amt;
  end if;

  -- ── 4. Points ─────────────────────────────────────────────
  --
  -- A count, never an amount: what those points are worth is decided by
  -- `resolve_points_redemption()` from `"BenefitSetting"`, against a balance read
  -- under the advisory lock taken here. Two checkouts racing one balance
  -- serialise on that lock, then the second reads a balance the first has
  -- already reduced.

  if v_asked > 0 then
    if v_owner is null then
      raise exception 'KHEM Points belong to an account. Sign in to redeem them.'
        using errcode = 'check_violation', hint = 'BENEFIT:POINTS_NOT_SIGNED_IN';
    end if;

    /*
     * The ladder, stated as four refusals rather than one, because "points
     * cannot be used here" tells a customer nothing they can act on.
     *
     * Every switch is read through `coalesce(…, false)`. `"BenefitSetting"` is
     * seeded by 0058 and its primary key admits exactly one row, so an absent
     * row should be impossible — but `not null` is `null`, which is not `true`,
     * so a missing row would silently *permit* every combination the house has
     * refused. A guard about money fails closed or it is not a guard.
     */
    if v_disc_id is not null
       and not coalesce(v_settings."pointsStackWithCodes", false) then
      raise exception 'KHEM Points cannot be combined with a discount code.'
        using errcode = 'check_violation', hint = 'BENEFIT:POINTS_WITH_CODE';
    end if;

    if v_promoted
       and not coalesce(v_settings."pointsStackWithPromotions", false) then
      raise exception 'KHEM Points cannot be combined with a promotional price.'
        using errcode = 'check_violation', hint = 'BENEFIT:POINTS_WITH_PROMOTION';
    end if;

    if v_offer_id is not null
       and not coalesce(v_settings."pointsStackWithOffers", false) then
      raise exception 'KHEM Points cannot be combined with an offer.'
        using errcode = 'check_violation', hint = 'BENEFIT:POINTS_WITH_OFFER';
    end if;

    if v_credit_id is not null
       and not coalesce(v_settings."pointsStackWithCredit", false) then
      raise exception 'KHEM Points cannot be combined with a Discovery Credit.'
        using errcode = 'check_violation', hint = 'BENEFIT:POINTS_WITH_CREDIT';
    end if;

    perform pg_advisory_xact_lock(hashtext('khem.points:' || v_owner));

    v_points := public.resolve_points_redemption(jsonb_build_object(
      'clerkUserId', v_owner,
      'points', v_asked,
      'remainingInCents', v_remaining
    ));

    if not coalesce((v_points->>'ok')::boolean, false) then
      raise exception '%', coalesce(v_points->>'reason', 'Those points cannot be redeemed.')
        using errcode = 'check_violation',
              hint = 'BENEFIT:POINTS_' || coalesce(v_points->>'reasonCode', 'UNKNOWN');
    end if;

    v_points_qty := (v_points->>'points')::int;
    v_points_amt := (v_points->>'amountInCents')::int;

    insert into public.points_transactions
      ("clerkUserId", amount, source, "orderId", note)
    values (
      v_owner, -v_points_qty, 'REDEMPTION', v_order_id,
      'Redeemed against ' || v_number
    );

    v_remaining := v_remaining - v_points_amt;
  end if;

  -- ── 5. Discovery Credit ───────────────────────────────────
  --
  -- The 0051 block, unchanged but for the cap, which now subtracts what the
  -- offer and the points took as well as the discount.
  --
  -- Deliberately **not** gated on `"BenefitSetting"."discoveryCreditEnabled"`. A
  -- credit is a promise the house has already made; withdrawing it because a
  -- switch moved would be the same harm as deleting it. The switch stops
  -- issuance, in `issue_discovery_credits()`.

  if v_credit_id is not null then
    if v_owner is null then
      raise exception 'A Discovery Credit belongs to an account. Sign in to use it.'
        using errcode = 'check_violation';
    end if;

    perform 1
      from public.customer_credits c
     where c.id = v_credit_id
       for update;

    if not found then
      raise exception 'That credit does not exist.'
        using errcode = 'foreign_key_violation';
    end if;

    select b."clerkUserId", b.status, b."balanceInCents"
      into v_credit
      from public.credit_balances b
     where b.id = v_credit_id;

    if v_credit."clerkUserId" is distinct from v_owner then
      raise exception 'That credit belongs to another account.'
        using errcode = 'check_violation';
    end if;

    if v_credit.status = 'PENDING_DELIVERY' then
      raise exception 'That credit becomes available when your Discovery Set is delivered.'
        using errcode = 'check_violation';
    end if;

    if v_credit.status = 'EXPIRED' then
      raise exception 'That credit has passed its sixty-day window.'
        using errcode = 'check_violation';
    end if;

    if v_credit.status = 'CANCELLED' then
      raise exception 'That credit was cancelled when its Discovery Set was refunded.'
        using errcode = 'check_violation';
    end if;

    if v_credit.status <> 'AVAILABLE' or v_credit."balanceInCents" <= 0 then
      raise exception 'That credit has already been used.'
        using errcode = 'check_violation';
    end if;

    select count(*)
      into v_eligible
      from public."OrderItem" i
      join public."Product" p on p.slug = i."productSlug"
      join public."Collection" col on col.slug = p."collectionSlug"
     where i."orderId" = v_order_id
       and col.kind = 'FRAGRANCE';

    if v_eligible = 0 then
      raise exception 'A Discovery Credit pays for a full-size fragrance. Add one to your bag.'
        using errcode = 'check_violation';
    end if;

    -- The 0027 rule, unchanged and still the strictest adjacency in the system.
    if v_disc_id is not null then
      raise exception 'A Discovery Credit cannot be combined with a promotional discount.'
        using errcode = 'check_violation';
    end if;

    v_applied := least(v_credit."balanceInCents", v_remaining);

    /*
     * The ledger row is written for the credit's **whole** balance, not for the
     * amount applied. That difference is the forfeit: a credit has no cash value
     * and does not carry a remainder.
     */
    insert into public.credit_transactions
      ("creditId", kind, "amountInCents", "orderId", note)
    values (
      v_credit_id,
      'USED',
      -v_credit."balanceInCents",
      v_order_id,
      'Redeemed against ' || v_number
    );

    v_remaining := v_remaining - v_applied;
  end if;

  update public."Order"
     set "subtotalInCents"      = v_subtotal,
         "offerId"              = v_offer_id,
         "offerLabel"           = v_offer_lbl,
         "offerDiscountInCents" = v_offer_amt,
         "discountId"           = v_disc_id,
         "discountCode"         = v_disc_code,
         "discountInCents"      = v_disc_amt,
         "pointsRedeemed"       = v_points_qty,
         "pointsInCents"        = v_points_amt,
         "creditId"             = v_credit_id,
         "creditAppliedInCents" = v_applied,
         -- Every reduction was capped against what the one before it left, so
         -- this can never fall below `"shipInCents"` and never below zero.
         "totalInCents"         = v_subtotal + v_ship
                                  - v_offer_amt - v_disc_amt
                                  - v_points_amt - v_applied,
         "updatedAt"            = now()
   where id = v_order_id;

  /*
   * ── 6. The sales ledger ───────────────────────────────────
   *
   * New in 0062, and the last thing this function does. Everything it reads has
   * just been written, and it is inside this transaction, so an order that
   * fails leaves no analytical row behind and an order that succeeds always has
   * one per line.
   *
   * It records; it decides nothing. No figure above depends on it.
   */
  perform public.record_sales_ledger(v_order_id);

  return v_number;
end;
$function$;


-- Delete every TEST order, giving back what it took.
--
-- Each open one is first cancelled through set_order_status(), which restocks
-- it and reverses Discovery Credits, discount, bundle and points use — the
-- same path the Desk's Cancel takes. Its stock-history lines (the sale and the
-- release, which net to zero) are removed so Stock history shows only real
-- movement. Then the order is deleted; its lines, events, ledger rows,
-- redemptions and gift cards go with it (ON DELETE CASCADE).
--
-- Only rows that are BOTH numbered TEST-… and flagged paymentTest qualify, so
-- no real order can ever be removed by it.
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
    delete from public."Order" where id = v_order.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke all on function public.delete_test_orders() from public, anon, authenticated;
grant execute on function public.delete_test_orders() to service_role;

-- Verify:
--   select last_value, is_called from public.order_number_seq;  -- 999, true → next …-1000
--   select "testMode" from public."BoutiqueSetting";            -- false
--   select last_value, is_called from public.test_order_number_seq;  -- 1, false
-- Then: notify pgrst, 'reload schema';
