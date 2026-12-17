"use client";

import { useKhemSession } from "@/src/providers/session-provider";
import { useEffect, useId, useState, useTransition, type FormEvent } from "react";

import CommentImageUploader from "@/src/components/ecommerce/CommentImageUploader";
import CommentRow from "@/src/components/ecommerce/CommentRow";
import StarRatingInput from "@/src/components/ecommerce/StarRatingInput";
import { postProductComment } from "@/src/actions/comments";
import { formatRating } from "@/src/lib/format";
import type { Locale } from "@/src/lib/i18n/config";
import { interpolate } from "@/src/lib/i18n/interpolate";
import {
  COMMENT_MAX_LENGTH,
  COMMENT_MIN_LENGTH,
  type CommentImageUpload,
} from "@/src/schemas/comments";
import { useDictionary } from "@/src/providers/i18n-provider";
import type { ProductComment } from "@/src/types/comments";

/**
 * Leave a comment on a fragrance.
 *
 * There is no name field, by design. A signed-in visitor is attributed from
 * their Clerk session and a signed-out one as "Guest" — both decided inside
 * `actions/comments.ts`, which means the byline below is a *preview* of what
 * the server will write, never an input to it. `useUser()` here is cosmetic;
 * if it were wrong, the stored comment would still be right.
 *
 * ## Three ways to say something
 *
 * Stars alone, words alone, or both. The rating sits above the textarea because
 * it is the cheaper act: a visitor who only wants to say "five stars" should
 * meet that control first and never have to touch the one below it. What the
 * form refuses is an empty submission — the same rule the schema enforces and
 * the database carries as `product_comment_has_content`.
 *
 * The length and photograph checks are the same UX affordance `ContactForm`
 * makes: the schema re-validates every submission inside the action, the action
 * re-sniffs every uploaded byte, and the database carries the same bounds.
 */

/* The shared primitives. See `globals.css` — `.field`, `.label`. */
const FIELD_CLASS = "field resize-y leading-relaxed";

const LABEL_CLASS = "label";

export interface CommentFormProps {
  slug: string;
  locale: Locale;
  /** Translated "Guest", for the byline preview and for guest rows. */
  guestLabel: string;
  /** Comment ids already rendered by the server list. */
  storedIds: string[];
  /**
   * The rating summary, drawn at the start of the row whose end holds the
   * "Write a review" toggle. The form itself stays closed until asked for
   * (Stage 2, `prompts/storefront-redesign-stage-2.md` D7).
   */
  summary?: React.ReactNode;
}

export default function CommentForm({
  slug,
  locale,
  guestLabel,
  storedIds,
  summary,
}: CommentFormProps) {
  const dict = useDictionary();
  const copy = dict.product.comments;
  const formId = useId();
  const [isOpen, setIsOpen] = useState(false);

  const { user } = useKhemSession();
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(0);
  const [images, setImages] = useState<CommentImageUpload[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  /*
   * Arriving from the day-after feedback email (prompts/email-redesign.md):
   * `?comment=open` opens the form, brings it into view and puts the cursor in
   * the field; `&rating=1..5` chooses the stars. Read from `window.location`
   * once, after mount, rather than `useSearchParams`, so the product page stays
   * prerendered. Anything else in the query is ignored.
   */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("comment") !== "open") return;

    const stars = Number(params.get("rating"));
    // One render, from data the browser alone holds: the page was
    // prerendered without the query string.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsOpen(true);
    if (Number.isInteger(stars) && stars >= 1 && stars <= 5) setRating(stars);

    // After the open form has rendered, not before: a hidden field cannot take focus.
    const timer = window.setTimeout(() => {
      document.getElementById("comments")?.scrollIntoView({ block: "start" });
      document.getElementById("comment-body")?.focus({ preventScroll: true });
    }, 80);
    return () => window.clearTimeout(timer);
  }, []);

  /**
   * Comments posted in this session, newest first.
   *
   * Shown until the revalidated server list catches up — see the filter below,
   * which retires each one the moment its id appears there.
   */
  const [posted, setPosted] = useState<ProductComment[]>([]);

  /**
   * Honeypot. Hidden from sight and from the tab order, so only a bot walking
   * the DOM fills it. The action drops any submission where it is non-empty.
   */
  const [company, setCompany] = useState("");

  /** Error codes the action returns, resolved against the dictionary here. */
  const fieldMessages: Record<string, string> = {
    bodyTooShort: copy.bodyTooShort,
    bodyTooLong: copy.bodyTooLong,
    contentRequired: copy.contentRequired,
    ratingInvalid: copy.ratingInvalid,
    imageCount: copy.photoLimit,
    imageTooLarge: copy.photoTooLarge,
    imageType: copy.photoType,
    slugInvalid: copy.deliveryError,
  };

  const stored = new Set(storedIds);
  const pending = posted.filter((comment) => !stored.has(comment.id));

  const trimmed = body.trim();
  const hasBody = trimmed.length >= COMMENT_MIN_LENGTH;
  const hasRating = rating > 0;
  const canSubmit = (hasBody || hasRating) && !isPending;

  const byline = interpolate(copy.postingAs, {
    name: user?.fullName?.trim() || guestLabel,
  });

  /** Clears the field-level notice the moment the visitor changes anything. */
  function touch() {
    if (error) setError(null);
    if (isSent) setIsSent(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    setError(null);
    setIsSent(false);

    // Words are optional now, but *something* is not.
    if (!hasBody && !hasRating) {
      setError(trimmed.length === 0 ? copy.contentRequired : copy.bodyTooShort);
      return;
    }

    startTransition(async () => {
      const result = await postProductComment({
        slug,
        body: hasBody ? trimmed : "",
        rating: hasRating ? rating : undefined,
        images: images.length > 0 ? images : undefined,
        company,
      });

      if (result.ok) {
        setBody("");
        setRating(0);
        setImages([]);
        setIsSent(true);
        // `null` is the honeypot branch: nothing was written, and nothing is
        // shown. A human never reaches it.
        const comment = result.comment;
        if (comment) setPosted((current) => [comment, ...current]);
        return;
      }

      if (result.error === "validation" && result.fieldErrors) {
        const [code] = Object.values(result.fieldErrors);
        setError(fieldMessages[code] ?? dict.forms.errorMessage);
        return;
      }

      setError(
        result.error === "rateLimited"
          ? dict.forms.rateLimited
          : copy.deliveryError,
      );
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        {summary ?? <span />}
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={formId}
          onClick={() => setIsOpen((open) => !open)}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-ground-border px-4 text-[11px] uppercase tracking-[0.14em] text-ground transition-colors duration-300 ease-out hover:border-ground-accent hover:text-ground-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground-accent"
        >
          {isOpen ? copy.closeForm : copy.writeReview}
        </button>
      </div>

      {isSent && !error && !isOpen ? (
        <p role="status" className="mt-4 text-[12px] tracking-wide text-ground-accent">
          {copy.sent}
        </p>
      ) : null}

      <form
        id={formId}
        hidden={!isOpen}
        onSubmit={handleSubmit}
        noValidate
        className="khem-rise relative mt-6"
      >
        {/* Stars first: the cheapest way to say something. */}
        <div className="mb-8">
          <p className={LABEL_CLASS}>
            {copy.ratingLabel}
            <span className="ms-2 text-ground-muted/60">{copy.ratingOptional}</span>
          </p>

          <StarRatingInput
            value={rating}
            onChange={(next) => {
              setRating(next);
              touch();
            }}
            label={copy.ratingLabel}
            optionLabel={(stars) =>
              interpolate(copy.ratingOutOf, {
                rating: formatRating(stars, locale),
              })
            }
            clearLabel={copy.ratingClear}
            disabled={isPending}
          />
        </div>

        <label htmlFor="comment-body" className={LABEL_CLASS}>
          {byline}
        </label>

        <textarea
          id="comment-body"
          name="body"
          rows={3}
          value={body}
          maxLength={COMMENT_MAX_LENGTH}
          placeholder={copy.placeholder}
          onChange={(event) => {
            setBody(event.target.value);
            touch();
          }}
          aria-label={copy.srLabel}
          aria-invalid={error !== null}
          aria-describedby={error ? "comment-error" : undefined}
          className={FIELD_CLASS}
        />

        {/*
          Honeypot: off-screen rather than `display:none`, since some bots skip
          hidden fields. `tabIndex={-1}` and `aria-hidden` keep it away from
          keyboard and screen-reader users, who never encounter it.
        */}
        <div
          className="absolute left-[-9999px] h-0 w-0 overflow-hidden"
          aria-hidden="true"
        >
          <label htmlFor="comment-company">Company</label>
          <input
            id="comment-company"
            name="company"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 md:gap-x-6 gap-y-3">
          <button
            type="submit"
            disabled={!canSubmit}
            aria-busy={isPending}
            className="btn btn-primary min-w-50 justify-center disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending
              ? copy.submitting
              : hasRating && !hasBody
                ? copy.submitRating
                : copy.submit}
          </button>

          <CommentImageUploader
            images={images}
            onChange={(next) => {
              setImages(next);
              touch();
            }}
            onError={(message) => {
              if (message) setIsSent(false);
              setError(message);
            }}
            disabled={isPending}
          />

          {error ? (
            <p
              id="comment-error"
              role="alert"
              className="text-[12px] leading-relaxed text-danger"
            >
              {error}
            </p>
          ) : null}

          {isSent && !error ? (
            <p role="status" className="text-[12px] tracking-wide text-ground-accent">
              {copy.sent}
            </p>
          ) : null}
        </div>
      </form>

      {/* Only what this visitor just wrote, and only until the server list
          carries it. Nothing renders here on a first visit. */}
      {pending.length > 0 ? (
        <div className="mt-4 flex flex-col gap-3">
          {pending.map((comment) => (
            <CommentRow
              key={comment.id}
              comment={comment}
              guestLabel={guestLabel}
              ratingOutOfLabel={copy.ratingOutOf}
              locale={locale}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
