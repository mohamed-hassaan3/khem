"use client";

/**
 * Admin → Settings → Gifting: the two gift services, each its own switch
 * (prompts/gift-wrap-message.md, 0104).
 *
 * What an editor needs to know before flipping one, and why the descriptions
 * say it: the storefront follows at once; the database applies the same rule to
 * every order it writes, so a page left open cannot order a service that is
 * off; and nothing already ordered changes — a card promised last night is
 * still written today.
 */

import { useState, useTransition } from "react";

import { setGiftService } from "@/src/actions/admin/settings";
import { AdminNotice, AdminResultNotice, AdminToggle } from "@/src/components/admin/fields";
import type { GiftSettings } from "@/src/lib/gift";
import { useAdminToast } from "@/src/providers/admin-toast-provider";

export default function GiftingSettings({ settings: initial }: { settings: GiftSettings }) {
  const [settings, setSettings] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { toast } = useAdminToast();

  const flip = (service: keyof GiftSettings, enabled: boolean) => {
    // Optimistic, then corrected — the same contract as the Discovery Credit switch.
    setSettings((current) => ({ ...current, [service]: enabled }));
    setError(null);

    startTransition(async () => {
      const outcome = await setGiftService({ service, enabled });
      if (outcome.ok) {
        toast(outcome.message);
        return;
      }
      setSettings((current) => ({ ...current, [service]: !enabled }));
      setError(outcome.message);
    });
  };

  const offered = settings.cards || settings.wrap;

  return (
    <div className="max-w-3xl space-y-4">
      <AdminResultNotice result={error ? { ok: false, message: error } : null} />

      <div className="space-y-4 border border-ground-border px-5 py-5">
        <AdminToggle
          id="giftCardsEnabled"
          label="Hand-written gift cards"
          description="On, a shopper can add a card with a name and a message (up to 150 characters) to any bottle, and your team writes it by hand. Off, the card option disappears from the product page, the bag and checkout; gifts already in a bag go wrapped without their card."
          checked={settings.cards}
          disabled={isPending}
          onChange={(next) => flip("cards", next)}
        />
        <AdminToggle
          id="giftWrapEnabled"
          label="Gift wrapping"
          description="On, every gift is wrapped by hand, free, with no prices inside. Off, gifts are sent as a card only and the “Gift wrapping — Complimentary” line disappears; a gift with no card is no longer offered."
          checked={settings.wrap}
          disabled={isPending}
          onChange={(next) => flip("wrap", next)}
        />
      </div>

      <AdminNotice tone={offered ? "success" : "warning"}>
        {offered
          ? settings.cards && settings.wrap
            ? "Shoppers see “Make it a gift” on every product page, with a card and wrapping."
            : settings.cards
              ? "Shoppers can add a hand-written card; nothing is wrapped."
              : "Shoppers can have a bottle gift-wrapped; no cards are offered."
          : "Gifting is off: “Make it a gift” is hidden everywhere. Orders already placed keep their gifts."}
      </AdminNotice>
    </div>
  );
}
