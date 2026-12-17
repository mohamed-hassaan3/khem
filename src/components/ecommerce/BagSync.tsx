"use client";

import { useEffect, useRef } from "react";

import { saveBag } from "@/src/actions/bag";
import type { Locale } from "@/src/lib/i18n/config";
import { useCart } from "@/src/providers/cart-provider";
import { useKhemSession } from "@/src/providers/session-provider";

/**
 * Keeps a copy of a signed-in customer's bag on the server, for the one
 * reminder the house sends when a bag is left for a day
 * (prompts/payment-and-bag-reminders.md, part 2).
 *
 * Renders nothing. Three rules:
 *
 *  - **Signed in only.** A guest's bag never leaves their browser.
 *  - **Changes only.** The first bag this page sees is remembered, not sent. A
 *    laptop with an empty bag opening the site must not overwrite the bag the
 *    same customer filled on their phone an hour ago.
 *  - **Debounced and silent.** Two seconds after the last change, one save. A
 *    failed save changes nothing the customer can see; the bag in the browser
 *    is the truth.
 */
const DEBOUNCE_MS = 2_000;

export default function BagSync({ locale }: { locale: Locale }) {
  const { lines, gifts, isHydrated } = useCart();
  const { status } = useKhemSession();
  const signedIn = status === "signed-in";

  const signature = JSON.stringify([lines, gifts]);
  const seen = useRef<string | null>(null);

  useEffect(() => {
    if (!isHydrated || !signedIn) return;

    // The first bag observed while signed in is the baseline, not a change.
    if (seen.current === null) {
      seen.current = signature;
      return;
    }
    if (seen.current === signature) return;
    seen.current = signature;

    const timer = window.setTimeout(() => {
      void saveBag({ lines, gifts, locale }).catch(() => undefined);
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
    // `signature` stands for `lines` and `gifts`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, isHydrated, signedIn, locale]);

  return null;
}
