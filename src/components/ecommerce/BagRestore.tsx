"use client";

import { X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { restoreToBag } from "@/src/actions/bag";
import { usePublicPathname } from "@/src/hooks/use-public-pathname";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useCart } from "@/src/providers/cart-provider";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * `/cart?restore=KHEM-…&t=…&sig=…` — "Complete your order" in the
 * payment-not-completed letter — and `/cart?bag=…&t=…&sig=…` — "Return to your
 * bag" in the bag reminder (prompts/payment-and-bag-reminders.md).
 *
 * Asks the server for the order's bottles (the signature is checked there),
 * then **merges** them into this browser's bag. A product already in the bag is
 * left exactly as it is: on the device that tried to pay, the bag still holds
 * the selection, and restoring on top of it would double every bottle.
 *
 * The query string is dropped once read, so a refresh or a shared screenshot of
 * the address bar never restores twice.
 *
 * Renders nothing until there is something to say.
 */
type Notice = { tone: "done" | "expired"; text: string } | null;

export default function BagRestore() {
  const dict = useDictionary();
  const copy = dict.cart.restore;
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePublicPathname();
  const { lines, isHydrated, addLine, addGift } = useCart();

  const [notice, setNotice] = useState<Notice>(null);
  const started = useRef(false);

  // `restore` — an unpaid order (payment-not-completed letter);
  // `bag` — a saved bag (bag-reminder letter).
  const orderRef = searchParams.get("restore");
  const bagRef = searchParams.get("bag");
  const ref = orderRef ?? bagRef;
  const kind = orderRef ? "order" : "bag";
  const issuedAt = searchParams.get("t");
  const sig = searchParams.get("sig");

  useEffect(() => {
    // The bag must be read before merging into it, and this runs once.
    if (!isHydrated || started.current || !ref) return;
    started.current = true;

    const present = new Set(lines.map((line) => line.productId));

    void restoreToBag({ kind, ref, issuedAt, sig }).then((result) => {
      router.replace(pathname, { scroll: false });

      if (!result.ok) {
        setNotice({ tone: "expired", text: copy.expired });
        return;
      }

      for (const line of result.lines) {
        if (present.has(line.productId)) continue;

        const cards = result.gifts.filter((gift) => gift.productId === line.productId);
        const plain = line.quantity - cards.length;
        if (plain > 0) addLine(line.productId, plain, line.maxQuantity);

        for (const card of cards) {
          const added = addGift(
            line.productId,
            { recipient: card.recipient, message: card.message },
            line.maxQuantity,
          );
          // A card the bag refuses still brings its bottle back.
          if (!added) addLine(line.productId, 1, line.maxQuantity);
        }
      }

      // An LTR island: an order number dropped into an Arabic sentence otherwise
      // reorders around its hyphens.
      const text =
        result.orderNumber === null
          ? copy.bagDone
          : interpolate(copy.done, { order: `\u2068${result.orderNumber}\u2069` });
      setNotice({
        tone: "done",
        text:
          result.dropped > 0
            ? `${text} ${interpolate(copy.unavailable, { count: result.dropped })}`
            : text,
      });
    });
    // `lines` is read once, at the moment of restoring — not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, ref]);

  if (notice === null) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4"
      style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
    >
      <div
        role="status"
        className="pointer-events-auto flex w-full max-w-md items-start justify-between gap-4 border border-gold/40 bg-background/95 px-5 py-4 shadow-luxury backdrop-blur-md"
      >
        <p
          className={
            notice.tone === "done"
              ? "text-sm leading-relaxed text-ivory"
              : "text-sm leading-relaxed text-ivory/70"
          }
        >
          {notice.text}
        </p>
        <button
          type="button"
          onClick={() => setNotice(null)}
          aria-label={copy.dismiss}
          className="-m-1 shrink-0 p-1 text-ivory/60 transition-colors duration-500 ease-out hover:text-gold"
        >
          <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.25} />
        </button>
      </div>
    </div>
  );
}
