"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";

import { usePublicPathname } from "@/src/hooks/use-public-pathname";
import { subscribeForOffer } from "@/src/actions/marketing";
import { useIsHydrated } from "@/src/hooks/use-is-hydrated";
import {
  OFFER_STORAGE_KEY,
  isStoredOffer,
  mayShowOffer,
  toOfferRecord,
  type OfferOutcome,
} from "@/src/lib/marketing";
import { stripLocale } from "@/src/lib/i18n/config";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { readStored, writeStored } from "@/src/lib/storage";
import { useConsent } from "@/src/providers/consent-provider";
import { useCurrency } from "@/src/providers/currency-provider";
import { useDictionary, useLocale } from "@/src/providers/i18n-provider";
import type { SignupBenefit } from "@/src/types/benefits";
import type { MarketingSettings } from "@/src/types/marketing";
import { lockPageScroll } from "@/src/lib/scroll-lock";

/**
 * The subscribe-and-earn offer, as a modal.
 *
 * ## When it appears, and when it does not
 *
 * Four gates, all of which must open:
 *
 *  1. the house has it switched on (`offerPopupEnabled`);
 *  2. the visitor has not subscribed, and has not dismissed it inside the snooze
 *     window (`src/lib/marketing.ts`);
 *  3. the cookie banner has been answered — two modals arriving together is
 *     precisely the aggression the brief rules out;
 *  4. either the delay has elapsed **or** the visitor has read far enough down a
 *     page to count as engaged.
 *
 * (4) is why this is not simply a `setTimeout`. A visitor who has scrolled a
 * quarter of the way through a collection is interested now; one who opened the
 * tab and left is not, and the timer alone cannot tell them apart. Whichever
 * signal arrives first opens it, and neither is armed until (1)–(3) hold.
 *
 * ## What crosses to the browser, and what does not
 *
 * The **promise** does — the percentage, or the points, or nothing at all,
 * decided by `"BenefitSetting"."signupBenefit"` and handed here already resolved
 * as a {@link SignupBenefit}. The **code** does not, until somebody has actually
 * subscribed and the server has written a grant in their name. Nothing here
 * computes an entitlement: `subscribeForOffer()` puts the address on the list
 * and `claim_subscriber_offer()` issues the grant — and issues none unless the
 * mode is `WELCOME_DISCOUNT` — both server-side, and this component renders
 * whichever code comes back.
 *
 * ## Stacking
 *
 * `z-1200` — above every other overlay on the site, including the search panel
 * (`z-1100`) and the cart drawer (`z-1050`). It is the only surface that takes
 * the whole viewport and traps focus, so anything rendering over it would be
 * unreachable rather than merely on top.
 *
 * ## Focus
 *
 * A real dialog: `role="dialog"` and `aria-modal`, focus moved to the panel on
 * open and returned to whatever had it on close, Escape closes, and Tab is
 * trapped inside. The body's scroll is locked while it is open, because a modal
 * that scrolls the page behind it is a modal somebody will close by accident.
 */

const EASE_LUXURY: [number, number, number, number] = [0.16, 1, 0.3, 1];

/** Pragmatic shape check; the authoritative validation is the server's. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Elements that can hold focus inside the panel, for the trap. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

type Phase = "form" | "done";

export default function OfferPopup({
  settings,
  benefit,
}: {
  settings: MarketingSettings;
  /**
   * What the house is currently offering a new subscriber.
   *
   * A discriminated union rather than a percentage, so this component cannot
   * print a promise the house has withdrawn: under `NONE` there is no field to
   * read, which makes stale "20% OFF" messaging a type error rather than
   * something to remember. See `src/types/benefits.ts`.
   */
  benefit: SignupBenefit;
}) {
  const dict = useDictionary();
  const locale = useLocale();
  const { formatPrice } = useCurrency();
  const { hasDecided, isHydrated: consentHydrated } = useConsent();
  const isHydrated = useIsHydrated();
  const prefersReducedMotion = useReducedMotion();
  /*
   * Not while the visitor is mid-purchase. A product, a set, the bag and the
   * checkout are where a modal costs a sale rather than earning a signup, so
   * the popup waits for an editorial or listing page (Stage 2,
   * `prompts/storefront-redesign-stage-2.md` D13). Locale-stripped, so `/ar`
   * is covered. Everything else about when it opens is unchanged.
   */
  const pathname = usePublicPathname();
  const onPurchasePath = /^\/(perfume|set|ritual|cart|checkout)(\/|$)/.test(
    stripLocale(pathname).path,
  );

  const [isOpen, setIsOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("form");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [alreadySubscribed, setAlreadySubscribed] = useState(false);
  const [isPending, startTransition] = useTransition();

  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  /** Guards against the timer and the scroll listener both opening it. */
  const openedRef = useRef(false);

  /** Write the outcome first, then close: a dismissal that is not recorded is
   *  a dismissal that will be ignored on the next page. */
  const remember = useCallback((outcome: OfferOutcome) => {
    writeStored(OFFER_STORAGE_KEY, toOfferRecord(outcome));
  }, []);

  const close = useCallback(() => {
    // Only a dismissal is recorded here; a subscription was already recorded at
    // the moment it succeeded, and re-stamping it would move its timestamp.
    if (phase === "form") remember("dismissed");
    setIsOpen(false);
  }, [phase, remember]);

  // ── The four gates ────────────────────────────────────────
  useEffect(() => {
    if (!settings.offerPopupEnabled) return;
    if (onPurchasePath) return;
    if (!isHydrated || !consentHydrated) return;
    if (!hasDecided) return;
    if (openedRef.current) return;

    const stored = readStored(OFFER_STORAGE_KEY, isStoredOffer, null);
    if (!mayShowOffer(stored, settings.offerPopupSnoozeDays)) return;

    function open() {
      if (openedRef.current) return;
      openedRef.current = true;
      returnFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setIsOpen(true);
    }

    const timer = window.setTimeout(open, settings.offerPopupDelayMs);

    /*
     * The engagement signal. Passive, and it removes itself the moment it
     * fires: a scroll listener that outlives its purpose is a scroll listener
     * running on every frame of every page for nothing.
     */
    const threshold = settings.offerPopupScrollPercent;

    function onScroll() {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const progress = (window.scrollY / scrollable) * 100;
      if (progress >= threshold) open();
    }

    if (threshold > 0) {
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [
    settings.offerPopupEnabled,
    settings.offerPopupDelayMs,
    settings.offerPopupScrollPercent,
    settings.offerPopupSnoozeDays,
    isHydrated,
    consentHydrated,
    hasDecided,
    onPurchasePath,
  ]);

  // ── Escape, the focus trap, and the scroll lock ───────────
  useEffect(() => {
    if (!isOpen) return;

    // <html> and <body> both — see `lockPageScroll`.
    const unlockPage = lockPageScroll();

    panelRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }

      if (event.key !== "Tab") return;

      const panel = panelRef.current;
      if (!panel) return;

      const focusable = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      unlockPage();
      returnFocusRef.current?.focus();
    };
  }, [isOpen, close]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const trimmed = email.trim();

    if (!EMAIL_PATTERN.test(trimmed)) {
      setError(dict.forms.invalidEmail);
      return;
    }

    setError(null);

    startTransition(async () => {
      const result = await subscribeForOffer({
        email: trimmed,
        company,
        locale,
      });

      if (result.ok) {
        setCode(result.code);
        setAlreadySubscribed(result.alreadySubscribed);
        setPhase("done");
        remember("subscribed");
        return;
      }

      setError(
        result.error === "rateLimited"
          ? dict.forms.rateLimited
          : result.error === "validation"
            ? dict.forms.invalidEmail
            : dict.forms.deliveryFailed,
      );
    });
  }

  /*
   * The promise, in the shape the house is currently making it.
   *
   * Never a hard-coded percentage, and now never a hard-coded *kind* either.
   * Three branches, one per setting:
   *
   *   WELCOME_DISCOUNT  the `discounts."isWelcome"` row — a percentage, a fixed
   *                     amount, or (no campaign running) the plain invitation
   *   REWARD_POINTS     what the account will start with
   *   NONE              **null**, and nothing is rendered
   *
   * `null` rather than an empty string: the paragraph is not emitted at all, so
   * the panel's `gap-5` closes over it and no empty row is left behind. That is
   * the same reflow the Discovery banner performs when its own switch goes off.
   */
  const offerLine =
    benefit.mode === "NONE"
      ? null
      : benefit.mode === "REWARD_POINTS"
        ? interpolate(dict.offerPopup.pointsOffer, {
            points: String(benefit.points),
          })
        : benefit.offer === null
          ? dict.offerPopup.plainOffer
          : benefit.offer.kind === "PERCENTAGE"
            ? interpolate(dict.offerPopup.percentOffer, {
                percent: String(benefit.offer.value),
              })
            : interpolate(dict.offerPopup.amountOffer, {
                amount: formatPrice(benefit.offer.value),
              });

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          /*
            Centred at every width, with a margin the scrim shows through on all
            four sides — never a bottom sheet, which reads as part of the page
            and which a thumb dismisses by accident.
          */
          className="fixed inset-0 z-1200 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-md sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: EASE_LUXURY }}
          onClick={(event) => {
            // The scrim closes; the card does not.
            if (event.target === event.currentTarget) close();
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="offer-popup-heading"
            tabIndex={-1}
            initial={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.6, ease: EASE_LUXURY }}
            /*
              The photograph is the card (prompts/offer-popup-redesign.md,
              style B). The invitation sits over it: the heading in the dark
              space above the bottle, the offer and the form over the dark base.

              `ground-obsidian` so shared tokens read light on it. 400 × 660 on
              a laptop; on a phone the full width inside the scrim's margin, up
              to 650px tall. Never taller than the space it was given (`dvh`,
              because a phone's toolbars change the viewport) — a very short
              screen scrolls inside the card instead.
            */
            className="ground-obsidian relative isolate grid h-[min(650px,calc(100dvh-2rem))] w-full max-w-100 overflow-x-hidden overflow-y-auto rounded-[4px] border border-gold-soft/35 bg-[radial-gradient(ellipse_at_50%_30%,#1c1b1a,#0d0d0d_70%)] shadow-[0_30px_80px_rgb(0_0_0/0.45)] focus:outline-none sm:h-auto sm:max-h-[calc(100dvh-3rem)] sm:aspect-[400/660]"
          >
            {/*
              The photograph, 9% from the top and 80% of the card tall, its top
              and bottom edges faded into the card's own ground — so any
              portrait photo sits without a hard line, and the bottle stays in
              the middle band, clear of the heading and the form.
            */}
            {settings.offerPopupImageUrl ? (
              <motion.div
                aria-hidden={settings.offerPopupImageAlt ? undefined : true}
                className="absolute inset-x-0 top-[9%] -z-20 h-[80%] [mask-image:linear-gradient(to_bottom,transparent_0,#000_18%,#000_82%,transparent_100%)]"
                initial={prefersReducedMotion ? false : { scale: 1.05 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.6, ease: EASE_LUXURY }}
              >
                <Image
                  src={settings.offerPopupImageUrl}
                  alt={settings.offerPopupImageAlt}
                  fill
                  sizes="(min-width: 640px) 400px, 100vw"
                  className="object-cover"
                />
              </motion.div>
            ) : null}
            {/* Two scrims: one under the heading, one under the form. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(10_10_11/0.8)_0%,rgb(10_10_11/0.3)_22%,rgb(10_10_11/0)_34%),linear-gradient(to_top,rgb(10_10_11/0.94)_0%,rgb(10_10_11/0.78)_26%,rgb(10_10_11/0)_46%)]"
            />

            <button
              type="button"
              onClick={close}
              aria-label={dict.offerPopup.close}
              className="absolute end-3 top-3 z-2 flex size-10 cursor-pointer items-center justify-center rounded-full border border-ivory/25 bg-ink/40 text-ivory transition-colors duration-300 ease-luxury-bezier hover:bg-ink/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
            >
              <X size={16} strokeWidth={1.25} />
            </button>

            <div className="grid min-h-full grid-rows-[auto_1fr_auto] justify-items-center px-5 pt-6.5 pb-4.5 text-center sm:px-7 sm:pt-7 sm:pb-5">
              {phase === "form" ? (
                <>
                  <div className="grid justify-items-center gap-2.5 px-8">
                    <p
                      dir="auto"
                      className="m-0 font-heading text-[10px] uppercase tracking-[0.32em] text-gold-soft"
                    >
                      {settings.offerPopupEyebrow ?? dict.offerPopup.eyebrow}
                    </p>
                    <h2
                      id="offer-popup-heading"
                      dir="auto"
                      className="m-0 font-heading text-[23px] leading-[1.15] font-normal tracking-[0.02em] text-balance text-ivory sm:text-[27px]"
                    >
                      {settings.offerPopupHeading}
                    </h2>
                    <div aria-hidden="true" className="h-px w-10 bg-gold-soft" />
                  </div>

                  {/* The bottle's band. */}
                  <div aria-hidden="true" className="min-h-40" />

                  <div className="grid w-full justify-items-center gap-2.25">
                    {/*
                      The offer, built from the live campaign — never typed —
                      so it is always true. Absent under NONE. The house
                      paragraph is not printed in this card: it would cover the
                      bottle (decision 4); it stays editable in the admin.
                    */}
                    {offerLine === null ? null : (
                      <p
                        dir="auto"
                        className="m-0 max-w-[32ch] font-heading text-[13px] leading-normal tracking-[0.1em] text-champagne"
                      >
                        {offerLine}
                      </p>
                    )}

                    <form
                      onSubmit={handleSubmit}
                      noValidate
                      className="relative mt-0.5 grid w-full gap-2.5"
                    >
                      <label htmlFor="offer-email" className="sr-only">
                        {dict.offerPopup.emailLabel}
                      </label>
                      <input
                        id="offer-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (error) setError(null);
                        }}
                        placeholder={dict.offerPopup.emailPlaceholder}
                        aria-invalid={error !== null}
                        aria-describedby={error ? "offer-email-error" : undefined}
                        className="min-h-12 w-full rounded-[2px] border border-ivory/30 bg-ivory/8 px-4 text-center text-sm text-ivory backdrop-blur-sm transition-[border-color,box-shadow] duration-300 ease-luxury-bezier placeholder:text-ivory/60 focus:border-gold-soft focus:shadow-[0_0_0_3px_rgb(212_183_122/0.22)] focus:outline-none"
                      />

                      {/* Honeypot — off-screen rather than hidden, matching
                          `ContactForm.tsx`. */}
                      <div
                        className="absolute left-[-9999px] h-0 w-0 overflow-hidden"
                        aria-hidden="true"
                      >
                        <label htmlFor="offer-company">Company</label>
                        <input
                          id="offer-company"
                          name="company"
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          value={company}
                          onChange={(event) => setCompany(event.target.value)}
                        />
                      </div>

                      {error ? (
                        <p
                          id="offer-email-error"
                          role="alert"
                          className="m-0 text-[11px] tracking-wide text-[#f1a99f]"
                        >
                          {error}
                        </p>
                      ) : null}

                      <button
                        type="submit"
                        disabled={isPending}
                        aria-busy={isPending}
                        className="min-h-12 w-full cursor-pointer rounded-[2px] border border-ivory bg-ivory px-8 font-heading text-[11px] uppercase tracking-[0.24em] text-ink transition-colors duration-300 ease-luxury-bezier hover:border-gold-soft hover:bg-gold-soft focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-gold-soft disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isPending
                          ? dict.offerPopup.submitting
                          : dict.offerPopup.submit}
                      </button>
                    </form>

                    <p className="m-0 text-[10.5px] tracking-[0.04em] text-ivory/62">
                      {dict.offerPopup.disclaimer}
                    </p>

                    {/* The same as the ×: it records a dismissal. */}
                    <button
                      type="button"
                      onClick={close}
                      className="min-h-8 cursor-pointer px-2 text-[11px] uppercase tracking-[0.14em] text-ivory/75 underline decoration-ivory/30 underline-offset-4 transition-colors duration-300 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
                    >
                      {dict.offerPopup.notNow}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid justify-items-center gap-2.5 px-8">
                    <p className="m-0 font-heading text-[10px] uppercase tracking-[0.32em] text-gold-soft">
                      {dict.offerPopup.successEyebrow}
                    </p>
                    <h2
                      id="offer-popup-heading"
                      className="m-0 font-heading text-[23px] leading-[1.15] font-normal tracking-[0.02em] text-balance text-ivory sm:text-[27px]"
                    >
                      {dict.offerPopup.successHeading}
                    </h2>
                    <div aria-hidden="true" className="h-px w-10 bg-gold-soft" />
                  </div>

                  <div aria-hidden="true" className="min-h-40" />

                  <div role="status" className="grid w-full justify-items-center gap-3">
                    <p dir="auto" className="m-0 max-w-[34ch] text-[13.5px] leading-[1.7] text-ivory/80">
                      {/*
                        One sentence per mode, because the three are not the
                        same promise: only the welcome discount issues a code.
                      */}
                      {alreadySubscribed
                        ? dict.offerPopup.alreadyBody
                        : benefit.mode === "WELCOME_DISCOUNT"
                          ? dict.offerPopup.successBody
                          : benefit.mode === "REWARD_POINTS"
                            ? dict.offerPopup.successBodyPoints
                            : dict.offerPopup.successBodyPlain}
                    </p>

                    {code ? (
                      /*
                        Shown as well as sent: somebody who has just typed their
                        address is about to shop, not open their inbox. A real
                        grant by now, written by `claim_subscriber_offer()`.
                      */
                      <div className="flex w-full items-center justify-between gap-3 rounded-[2px] border border-dashed border-gold-soft/60 bg-ink/45 py-2.5 ps-4 pe-2.5">
                        <span className="sr-only">
                          {interpolate(dict.offerPopup.successCode, { code })}
                        </span>
                        <CopyCode
                          code={code}
                          labels={{ copy: dict.offerPopup.copy, copied: dict.offerPopup.copied }}
                        />
                      </div>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="min-h-12 w-full cursor-pointer rounded-[2px] border border-ivory bg-ivory px-8 font-heading text-[11px] uppercase tracking-[0.24em] text-ink transition-colors duration-300 ease-luxury-bezier hover:border-gold-soft hover:bg-gold-soft focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-gold-soft"
                    >
                      {dict.offerPopup.continue}
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/**
 * The welcome code and its Copy button.
 *
 * A refused clipboard (a headless or in-app browser, an older Safari) selects
 * the code instead, so the visitor's own Copy works on it at once — the button
 * never just does nothing.
 */
function CopyCode({
  code,
  labels,
}: {
  code: string;
  labels: { copy: string; copied: string };
}) {
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLElement>(null);

  function selectCode() {
    const node = codeRef.current;
    const selection = window.getSelection();
    if (!node || !selection) return;
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  return (
    <>
      <b
        ref={codeRef}
        aria-hidden="true"
        dir="ltr"
        className="font-heading text-[15px] font-medium tracking-[0.2em] text-ivory tabular-nums select-all"
      >
        {code}
      </b>
      <button
        type="button"
        onClick={() => {
          const write = navigator.clipboard?.writeText(code);
          if (!write) {
            selectCode();
            return;
          }
          write.then(() => setCopied(true)).catch(selectCode);
        }}
        className="min-h-9 shrink-0 cursor-pointer rounded-[2px] border border-ivory/50 px-3.5 text-[11px] uppercase tracking-[0.14em] text-ivory transition-colors duration-300 hover:bg-ivory hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
      >
        <span aria-live="polite">{copied ? labels.copied : labels.copy}</span>
      </button>
    </>
  );
}
