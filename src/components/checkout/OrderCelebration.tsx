"use client";

/**
 * The moment after the money moves.
 *
 * ## What "celebrate" means here
 *
 * Not confetti. Expensive and festive are close to opposites, and a shower of
 * particles on an obsidian page would undo every restraint the rest of the site
 * exercises. The celebration is **light**: a hairline draws itself, the seal
 * settles, and a slow gold bloom rises behind it and stays. It reads as a
 * spotlight coming up on an object in a vitrine, which is the register the
 * whole house is written in.
 *
 * Every transition is `cubic-bezier(0.16, 1, 0.3, 1)` — `--ease-luxury-bezier`
 * — with zero spring and zero bounce, as AGENTS.md §2.2 requires.
 *
 * ## The sequence
 *
 * ```
 *    0ms  gold hairline draws outward from centre to 56px      600ms
 *  400ms  seal fades in, settles from scale(1.04) to scale(1)  900ms
 *  900ms  radial bloom rises to 18% opacity and stays         1200ms
 * 1100ms  eyebrow, headline, order number — 120ms stagger
 * 1800ms  the order card, as one block
 * 2100ms  the two calls to action
 * ```
 *
 * Implemented as CSS `animation` with `animation-delay` rather than a chain of
 * `setTimeout` and state updates: the compositor runs it, the timings cannot
 * drift under load, and there is no re-render per step. The keyframes live in
 * `src/app/globals.css` beside the site's other motion.
 *
 * ## Reduced motion
 *
 * Honoured properly. Under `prefers-reduced-motion: reduce` every element is
 * rendered in its final state with only opacity fading in — no transforms, no
 * draws, no bloom animation. The bloom itself stays, because it is a static
 * gradient once it has stopped moving, and removing it would leave the seal
 * floating in a void.
 *
 * ## Clearing the bag
 *
 * Not done here. `CheckoutView.goToConfirmation()` calls `clear()` before
 * navigating, which is the only place that knows the order actually succeeded.
 * Doing it in an effect on this page would empty the bag of anybody who lands
 * on the URL — including someone re-opening the link from their email.
 */

import Image from "next/image";
import { Gift } from "lucide-react";

import InnerCircleInvite from "@/src/components/account/InnerCircleInvite";
import LocaleLink from "@/src/components/i18n/LocaleLink";
import { formatPrice } from "@/src/lib/format";
import type { Locale } from "@/src/lib/i18n/config";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { ACCOUNT_PATHS, AUTH_PATHS } from "@/src/lib/routes";
import { useDictionary } from "@/src/providers/i18n-provider";
import type { OrderConfirmation } from "@/src/types/checkout";

export interface OrderCelebrationProps {
  order: OrderConfirmation;
  /** Signed-in visitors are sent to the portal; guests are offered an account. */
  isSignedIn: boolean;
  /** `en-US` formatted date string, built on the server. */
  placedOnLabel: string;
  /** Signed in and not yet in the Inner Circle (prompts/inner-circle-invitations.md). */
  inviteToCircle?: boolean;
  locale?: Locale;
}

export default function OrderCelebration({
  order,
  isSignedIn,
  placedOnLabel,
  inviteToCircle = false,
  locale,
}: OrderCelebrationProps) {
  const dict = useDictionary();
  const copy = dict.checkout.confirmed;

  const isCash = order.paymentMethod === "CASH";

  return (
    <section className="relative flex min-h-[80vh] flex-col items-center justify-center overflow-hidden px-4 md:px-6 py-14 md:py-24">
      {/*
       * The bloom. `pointer-events-none` and behind everything, sized in `vmin`
       * so it stays circular and proportionate from a 360px phone to a desktop.
       */}
      <div
        aria-hidden="true"
        className="khem-bloom pointer-events-none absolute left-1/2 top-[34%] h-[90vmin] w-[90vmin] -translate-x-1/2 -translate-y-1/2"
      />

      <div className="relative flex w-full max-w-lg flex-col items-center text-center">
        {/* 1. The hairline. */}
        <span
          aria-hidden="true"
          className="khem-rule-draw mb-6 md:mb-10 block h-px bg-gold"
        />

        {/* 2. The seal. */}
        <div className="khem-seal-settle mb-6 md:mb-10">
          <Image
            src="/email/khem-logo.png"
            alt=""
            width={128}
            height={128}
            loading="eager"
            fetchPriority="high"
            className="h-28 w-28 sm:h-32 sm:w-32"
          />
        </div>

        {/* 3. The words, staggered. */}
        <p className="eyebrow khem-rise mb-4" style={{ animationDelay: "1100ms" }}>
          {copy.eyebrow}
        </p>

        <h1
          className="khem-rise mb-5 font-heading text-3xl font-normal leading-tight text-ground sm:text-4xl"
          style={{ animationDelay: "1220ms" }}
        >
          {isCash ? copy.headingCash : copy.heading}
        </h1>

        <p
          className="khem-rise mb-6 md:mb-10 max-w-md text-[13px] leading-loose text-ground-muted"
          style={{ animationDelay: "1340ms" }}
        >
          {isCash
            ? interpolate(copy.bodyCash, {
                amount: formatPrice(order.totalInCents),
              })
            : copy.body}
        </p>

        {/* 4. The card. */}
        <div
          className="khem-rise w-full border border-ground-border bg-stone px-4 py-8 sm:px-9"
          style={{ animationDelay: "1800ms" }}
        >
          <p className="mb-1.5 text-[10px] uppercase tracking-[0.24em] text-ground-accent/60">
            {copy.orderNumber}
          </p>
          {/*
           * An LTR island: `KHEM-2026-1043` is a code, not a sentence, and
           * letting it reflow in Arabic puts the year in the wrong place.
           */}
          <p
            dir="ltr"
            className="mb-8 font-heading text-2xl tracking-[0.14em] text-ground-accent"
          >
            {order.orderNumber}
          </p>

          <dl className="flex flex-col gap-3 border-t border-ground-border pt-6 text-start">
            <Row label={copy.placedOn} value={placedOnLabel} />
            <Row
              label={copy.paymentMethod}
              value={isCash ? copy.cash : copy.card}
            />
            <Row
              label={copy.total}
              value={formatPrice(order.totalInCents)}
              emphasis
            />
          </dl>

          <ul className="mt-6 flex flex-col gap-2 border-t border-ground-border pt-6 text-start">
            {order.lines.map((line) => (
              <li
                key={`${line.productName}-${line.quantity}`}
                className="flex items-baseline justify-between gap-4 text-[12px]"
              >
                <span className="text-ground-muted">{line.productName}</span>
                <span className="tabular-nums text-ground-muted/70">
                  &times;&nbsp;{line.quantity}
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-7 border-t border-ground-border pt-6 text-[11px] leading-relaxed text-ground-muted/70">
            {order.maskedEmail
              ? interpolate(copy.emailSent, { email: order.maskedEmail })
              : copy.emailSentGeneric}
          </p>
          {order.giftCount > 0 ? (
            /*
             * The gift note replaces the generic junk notice rather than
             * stacking on it: one short line, and it already says "spam".
             */
            <div className="mt-3 flex items-start gap-3 rounded-md border border-gold/40 bg-gradient-to-br from-white to-ivory px-3.5 py-3 text-start">
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold-soft to-gold-deep text-white"
              >
                <Gift size={13} strokeWidth={1.5} />
              </span>
              <p className="text-xs leading-relaxed text-ground">
                <span className="block font-heading text-[10px] uppercase tracking-[0.2em] text-ground-accent rtl:text-[12px] rtl:normal-case rtl:tracking-normal">
                  {dict.gift.confirmedHeading}
                </span>
                {dict.gift.confirmedNote}
              </p>
            </div>
          ) : (
            <p className="mt-3 rounded-md border-s-2 border-ground-accent bg-ivory px-3.5 py-3 text-start text-xs leading-relaxed text-ground">
              {copy.junkNotice}
            </p>
          )}
        </div>

        {/* The Inner Circle, for a signed-in customer who has not joined. */}
        {inviteToCircle && locale ? (
          <div className="khem-rise mt-6 w-full" style={{ animationDelay: "1900ms" }}>
            <InnerCircleInvite locale={locale} compact />
          </div>
        ) : null}

        {/* 5. The way onward. */}
        <div
          className="khem-rise mt-6 md:mt-10 flex w-full flex-col items-center gap-4"
          style={{ animationDelay: "2100ms" }}
        >
          <LocaleLink
            href={isSignedIn ? ACCOUNT_PATHS.orders : AUTH_PATHS.signUp}
            className="btn btn-primary w-full justify-center"
          >
            {isSignedIn ? copy.trackCta : copy.createAccountCta}
          </LocaleLink>

          <LocaleLink
            href="/collections"
            className="font-heading text-[11px] tracking-[0.15em] text-ground-muted/70 no-underline transition-colors duration-300 ease-out hover:text-ground-muted focus-visible:text-ground-accent focus-visible:outline-none"
          >
            {copy.continueCta}
          </LocaleLink>
        </div>
      </div>
    </section>
  );
}

function Row({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-[11px] tracking-[0.08em] text-ground-muted">{label}</dt>
      <dd
        className={
          emphasis
            ? "font-heading text-base tabular-nums text-ground-accent"
            : "text-[12px] tabular-nums text-ground-muted"
        }
      >
        {value}
      </dd>
    </div>
  );
}
