"use client";

import { Gift } from "lucide-react";
import { useId, useState } from "react";

import {
  GIFT_MESSAGE_MAX,
  GIFT_MESSAGE_MAX_LINES,
  GIFT_RECIPIENT_MAX,
  cleanGiftMessage,
} from "@/src/lib/gift";
import { interpolate } from "@/src/lib/i18n/interpolate";
import { useGiftSettings } from "@/src/providers/gift-settings-provider";
import { useDictionary } from "@/src/providers/i18n-provider";

/**
 * A gift, as the shopper sets it up: wrapped (always, free) and — unless they
 * switch it off — a hand-written card, beside a live preview of either.
 *
 * Shared by the product page ("Make it a gift") and the bag (edit a gift).
 * The text is trimmed and bounded here for the shopper's benefit only; the
 * provider, the checkout schema and `place_order()` apply the same limits
 * again (src/lib/gift.ts). An empty message means "wrapped, no card" (0102).
 */
export interface GiftCardFormProps {
  initial?: { recipient: string; message: string };
  /** The action when a card is included. */
  submitLabel: string;
  /** The action when the gift goes wrapped with no card. Defaults to `submitLabel`. */
  wrappedLabel?: string;
  /** Return `false` to keep the form open (e.g. no bottle left to gift). */
  onSubmit: (card: { recipient: string; message: string }) => boolean;
  onCancel?: () => void;
  /** Shown under the actions when `onSubmit` refuses. */
  refusal?: string;
  /** Compact layout for the bag drawer: preview above the fields. */
  compact?: boolean;
}

export default function GiftCardForm({
  initial,
  submitLabel,
  wrappedLabel,
  onSubmit,
  onCancel,
  refusal,
  compact = false,
}: GiftCardFormProps) {
  const dict = useDictionary();
  const copy = dict.gift;
  const id = useId();

  /*
   * The house's switches (Admin → Settings → Gifting). The card switch is only
   * offered when both services are on; with one of them off, the gift simply
   * is the other.
   */
  const settings = useGiftSettings();
  const offersChoice = settings.cards && settings.wrap;

  // A new gift starts with a card; editing a wrap-only gift starts without.
  const [cardChosen, setWithCard] = useState(initial ? initial.message !== "" : true);
  const withCard = offersChoice ? cardChosen : settings.cards;
  const [recipient, setRecipient] = useState(initial?.recipient ?? "");
  const [message, setMessage] = useState(initial?.message ?? "");
  const [error, setError] = useState<string | null>(null);

  const length = [...message].length;
  const canSubmit = !withCard || cleanGiftMessage(message).length > 0;

  const handleMessage = (value: string) => {
    // Hard stops while typing: the line and character limits are visible rules,
    // not errors discovered on submit.
    const lines = value.replace(/\r\n?/g, "\n").split("\n");
    const bounded = lines.slice(0, GIFT_MESSAGE_MAX_LINES).join("\n");
    setMessage([...bounded].slice(0, GIFT_MESSAGE_MAX).join(""));
    setError(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) {
      setError(copy.messageRequired);
      return;
    }
    // Switched off, the card is dropped — but what was typed stays in the
    // fields, so switching back on does not lose it.
    const accepted = onSubmit(withCard ? { recipient, message } : { recipient: "", message: "" });
    setError(accepted ? null : (refusal ?? copy.unavailable));
  };

  const fieldClass =
    "mt-1.5 block w-full rounded-md border border-ground-border bg-white/70 px-3 text-sm text-ground placeholder:text-ground-subtle transition-colors duration-300 focus:border-ground-accent focus:outline-none focus-visible:ring-1 focus-visible:ring-ground-accent/40";

  return (
    <form
      onSubmit={handleSubmit}
      className={compact ? "flex flex-col gap-4" : "grid gap-5 sm:grid-cols-[1fr_minmax(0,0.9fr)] sm:gap-6"}
    >
      <div className={compact ? "order-2 flex flex-col gap-3.5" : "flex flex-col gap-3.5"}>
        {/* ── The card switch, when both services are offered ── */}
        {offersChoice ? (
        <button
          type="button"
          role="switch"
          aria-checked={withCard}
          onClick={() => {
            setWithCard((value) => !value);
            setError(null);
          }}
          className="group flex w-full items-center gap-3 rounded-md border border-ground-border bg-white/60 px-3 py-2.5 text-start transition-colors duration-300 hover:border-gold/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent"
        >
          <span
            aria-hidden="true"
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-500 ease-luxury-bezier ${
              withCard ? "bg-gradient-to-r from-gold-soft to-gold-deep" : "bg-ground-border"
            }`}
          >
            <span
              className={`absolute top-0.5 size-4 rounded-full bg-white shadow-[0_1px_3px_rgba(36,35,33,0.35)] transition-[inset-inline-start] duration-500 ease-luxury-bezier ${
                withCard ? "start-[18px]" : "start-0.5"
              }`}
            />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] text-ground">{copy.withCard}</span>
            <span className="block text-[11px] text-ground-muted">{copy.withCardHint}</span>
          </span>
        </button>
        ) : null}

        {/* ── The card fields, folding away when there is no card ── */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-500 ease-luxury-bezier motion-reduce:transition-none ${
            withCard ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
          inert={!withCard}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="flex flex-col gap-3.5 px-px pb-px">
              <label className="block">
                <span className="font-heading text-[10px] uppercase tracking-[0.22em] text-ground-accent">
                  {copy.to}
                </span>
                <input
                  type="text"
                  dir="auto"
                  value={recipient}
                  maxLength={GIFT_RECIPIENT_MAX}
                  onChange={(event) => setRecipient(event.target.value)}
                  placeholder={copy.toPlaceholder}
                  autoComplete="off"
                  className={`${fieldClass} h-11`}
                />
              </label>

              <label className="block">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-heading text-[10px] uppercase tracking-[0.22em] text-ground-accent">
                    {copy.message}
                  </span>
                  <span
                    id={`${id}-count`}
                    aria-live="polite"
                    className={`text-[10px] tabular-nums ${length >= GIFT_MESSAGE_MAX ? "text-ground-accent" : "text-ground-subtle"}`}
                    dir="ltr"
                  >
                    {interpolate(copy.counter, { count: String(length), max: String(GIFT_MESSAGE_MAX) })}
                  </span>
                </span>
                <textarea
                  dir="auto"
                  rows={4}
                  value={message}
                  onChange={(event) => handleMessage(event.target.value)}
                  placeholder={copy.messagePlaceholder}
                  aria-describedby={`${id}-count ${id}-hint`}
                  aria-invalid={error !== null}
                  className={`${fieldClass} resize-none py-2.5 leading-relaxed`}
                />
                <span id={`${id}-hint`} className="mt-1 block text-[11px] text-ground-muted">
                  {copy.messageHint}
                </span>
              </label>
            </div>
          </div>
        </div>

        <p className="flex items-center gap-2 text-[11px] tracking-[0.04em] text-ground-muted">
          <span aria-hidden="true" className="h-px w-5 bg-ground-accent/50" />
          {settings.wrap ? copy.promise : copy.promiseCardOnly}
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="submit"
            disabled={!canSubmit}
            className="btn btn-primary h-11 justify-center rounded-md px-5 text-[11px] tracking-[0.2em] whitespace-nowrap disabled:pointer-events-none disabled:opacity-40"
          >
            <Gift size={14} strokeWidth={1.25} aria-hidden="true" />
            {withCard ? submitLabel : (wrappedLabel ?? submitLabel)}
          </button>
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="h-11 px-3 text-[11px] uppercase tracking-[0.2em] text-ground-muted transition-colors duration-300 hover:text-ground"
            >
              {copy.cancel}
            </button>
          ) : null}
        </div>

        {error ? (
          <p role="alert" className="text-[12px] text-danger">
            {error}
          </p>
        ) : null}
      </div>

      <div className={compact ? "order-1" : undefined}>
        {withCard ? (
          <GiftCardPreview recipient={recipient} message={message} label={copy.preview} empty={copy.previewEmpty} />
        ) : (
          <GiftWrapPreview caption={copy.wrapOnlyPreview} />
        )}
      </div>
    </form>
  );
}

/**
 * The card as the atelier will write it — ivory stock, a gold hairline, the
 * house seal. Purely visual: the text shown is exactly what is stored.
 */
export function GiftCardPreview({
  recipient,
  message,
  label,
  empty,
}: {
  recipient: string;
  message: string;
  label: string;
  empty: string;
}) {
  const dict = useDictionary();
  const shown = cleanGiftMessage(message);
  const to = recipient.trim();

  return (
    <figure aria-label={label} className="relative">
      <div className="relative overflow-hidden rounded-[6px] border border-gold/45 bg-white px-5 pb-6 pt-7 shadow-[0_18px_40px_-24px_rgba(36,35,33,0.45)] transition-transform duration-700 ease-luxury-bezier motion-safe:sm:-rotate-[1.2deg] motion-safe:sm:hover:rotate-0">
        {/* Inner hairline, the second frame of a pressed card. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-[3px] border border-gold/25" />
        {/* The seal. */}
        <span
          aria-hidden="true"
          className="absolute end-4 top-4 grid size-9 place-items-center rounded-full bg-gradient-to-br from-gold-soft to-gold-deep text-white shadow-[inset_0_1px_2px_rgba(255,255,255,0.35),0_4px_10px_-4px_rgba(138,106,63,0.8)]"
        >
          <Gift size={15} strokeWidth={1.25} />
        </span>

        <p className="font-heading text-[9px] uppercase tracking-[0.35em] text-gold-deep">KHEM</p>

        <div className="mt-5 min-h-[7.5rem]">
          {to ? (
            <p dir="auto" className="gift-script text-[15px] text-ink">
              {interpolate(dict.gift.cardFor, { name: to })}
            </p>
          ) : null}
          <p
            dir="auto"
            className={`mt-2 whitespace-pre-line break-words gift-script text-[16px] leading-relaxed ${shown ? "text-ink" : "text-ink-subtle"}`}
          >
            {shown || empty}
          </p>
        </div>

        <span aria-hidden="true" className="mx-auto mt-4 block h-px w-12 bg-gold/50" />
      </div>
      <figcaption className="mt-2 text-center font-heading text-[9px] uppercase tracking-[0.3em] text-ground-subtle">
        {label}
      </figcaption>
    </figure>
  );
}

/**
 * A wrapped gift with no card: an ivory box tied with a gold ribbon, the seal
 * at the knot. Built from borders and gradients — no image to load.
 */
export function GiftWrapPreview({ caption }: { caption: string }) {
  return (
    <figure aria-label={caption} className="relative">
      <div className="relative mx-auto aspect-[5/4] w-full max-w-[18rem] overflow-hidden rounded-[6px] border border-gold/40 bg-gradient-to-br from-white via-ivory to-stone shadow-[0_18px_40px_-24px_rgba(36,35,33,0.45)] motion-safe:sm:rotate-[1deg]">
        {/* Lid line. */}
        <span aria-hidden="true" className="absolute inset-x-0 top-[22%] h-px bg-gold/25" />
        {/* The ribbon, crossing. */}
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 bg-gradient-to-r from-gold-deep via-gold-soft to-gold-deep opacity-90"
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 bg-gradient-to-b from-gold-deep via-gold-soft to-gold-deep opacity-90"
        />
        {/* The seal at the knot. */}
        <span
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gradient-to-br from-gold-soft to-gold-deep text-white shadow-[inset_0_1px_2px_rgba(255,255,255,0.35),0_6px_14px_-6px_rgba(138,106,63,0.9)]"
        >
          <Gift size={17} strokeWidth={1.25} />
        </span>
        <span className="absolute bottom-3 start-4 font-heading text-[9px] uppercase tracking-[0.35em] text-gold-deep">
          KHEM
        </span>
      </div>
      <figcaption className="mt-2 text-center text-[11px] text-ground-muted">{caption}</figcaption>
    </figure>
  );
}
