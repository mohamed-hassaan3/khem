import { Suspense } from "react";
import { SearchX } from "lucide-react";
import NavGround from "@/src/components/NavGround";
import type { Metadata } from "next";

import PaymentReturn from "@/src/components/checkout/PaymentReturn";
import OrderCelebration from "@/src/components/checkout/OrderCelebration";
import EmptyState from "@/src/components/ecommerce/EmptyState";
import { getUserId } from "@/src/lib/auth";
import { isLocale } from "@/src/lib/i18n/config";
import { getDictionary } from "@/src/lib/i18n/get-dictionary";
import { localeMetadata } from "@/src/lib/i18n/metadata";
import { marketingOptInForUser } from "@/src/services/notifications";
import { getOrderForConfirmation } from "@/src/services/orders";

/**
 * The confirmation.
 *
 * Reached by both payment methods — a card order on its way back from Paymob's
 * hosted checkout (the intention's `redirection_url`) — always as
 * `?order=KHEM-2026-1043`.
 *
 * ## The order is read on the server, from a deliberately thin projection
 *
 * Not passed through the URL as data, and not read from the client. An order
 * number is sequential and therefore guessable, so this page has to be safe to
 * open with somebody else's number — which is what
 * `getOrderForConfirmation()` is designed for: no address, no phone, no name,
 * no note, and an email masked before it leaves the server. See that function's
 * header before widening anything here.
 *
 * ## Why the status is not asserted
 *
 * A card order arrives here back from Paymob, often *before* Paymob's callback
 * has run — so the row may still say UNPAID for a second or two. The page never
 * claims a payment it has not verified: `<PaymentReturn>` shows "confirming"
 * and re-reads the row until it says PAID (then the usual celebration), or
 * offers a retry when the payment did not complete. The emails, sent from the
 * callback, carry the confirmation that money moved.
 */
export const dynamic = "force-dynamic";

const PATH = "/checkout/confirmed";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(activeLocale);

  return {
    ...localeMetadata({
      locale: activeLocale,
      path: PATH,
      title: dict.checkout.confirmed.meta.title,
      description: dict.checkout.confirmed.meta.description,
    }),
    // Never indexed and never followed: a crawler that finds one of these has
    // found somebody's receipt.
    robots: { index: false, follow: false },
  };
}

export default async function CheckoutConfirmedPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ order?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const activeLocale = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(activeLocale);

  const orderNumber = typeof query.order === "string" ? query.order.trim() : "";

  const [order, userId] = await Promise.all([
    orderNumber ? getOrderForConfirmation(orderNumber) : Promise.resolve(null),
    getUserId(),
  ]);

  if (!order) {
    return (
      <div className="ground-ivory min-h-screen">
        <NavGround ground="ivory" />
        <EmptyState
          icon={SearchX}
          heading={dict.checkout.confirmed.notFound.heading}
          body={dict.checkout.confirmed.notFound.body}
          cta={dict.checkout.confirmed.notFound.cta}
          href="/"
        />
      </div>
    );
  }

  /*
   * Formatted here rather than in the client component, for the reason
   * `src/lib/format.ts` gives about dates: the server already knows the value
   * and the locale, and formatting on the client would mean the first paint
   * differs from the hydrated one.
   *
   * `en-US` on both trees, matching `formatArticleDate` — the Arabic tree keeps
   * Western digits rather than switching to Arabic-Indic mid-page.
   */
  // A signed-in customer not yet in the Inner Circle is invited, once, here.
  const inviteToCircle = userId !== null && !(await marketingOptInForUser(userId));

  const placedOnLabel = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(order.placedAt));

  return (
    <div className="ground-ivory min-h-screen">
      <NavGround ground="ivory" />
      <Suspense fallback={null}>
        <PaymentReturn order={order}>
          <OrderCelebration
            order={order}
            isSignedIn={userId !== null}
            placedOnLabel={placedOnLabel}
            inviteToCircle={inviteToCircle}
            locale={activeLocale}
          />
        </PaymentReturn>
      </Suspense>
    </div>
  );
}
