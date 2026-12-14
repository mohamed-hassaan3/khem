"use client";

/**
 * The search box above a dashboard list.
 *
 * The term lives in the URL (`?q=…`), not in component state, for three
 * reasons: a filtered list is linkable and survives a reload, the back button
 * behaves the way an editor expects, and the filtering itself stays on the
 * server where the rows already are.
 *
 * `router.replace` rather than `push`, debounced: typing eight characters
 * should not put eight entries in the browser's history for the back button to
 * walk out of one at a time. `scroll: false` keeps the page where it was —
 * jumping to the top on every keystroke is disorienting when the thing you are
 * reading is a table.
 *
 * Submitting does nothing beyond blurring: there is no round trip to wait for
 * that the debounce has not already started.
 */

import { Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { usePublicPathname } from "@/src/hooks/use-public-pathname";

/** Long enough to finish a word, short enough not to feel laggy. */
const DEBOUNCE_MS = 250;

/** How many of its own writes the box remembers (see `written`). */
const WRITTEN_MEMORY = 50;

export default function AdminSearch({
  placeholder,
  label,
}: {
  /**
   * The greyed-out text in the empty field. Keep it short — it sits between a
   * 44 px leading icon and a 40 px trailing button, and a sentence long enough
   * to name every searchable column runs under both of them on a phone. That is
   * what the label below is for.
   */
  placeholder: string;
  /**
   * What the field is called, for screen readers. Defaults to the placeholder;
   * pass it when the placeholder had to be shortened, so the full "searchable
   * by…" wording is still announced.
   */
  label?: string;
}) {
  const router = useRouter();
  const pathname = usePublicPathname();
  const searchParams = useSearchParams();

  const urlTerm = searchParams.get("q") ?? "";
  const [term, setTerm] = useState(urlTerm);

  /**
   * Every term *this component* has written to the URL since the last change
   * that came from elsewhere — capped, newest last.
   *
   * State rather than a ref, even though nothing renders it: the comparison
   * below happens *during* render, and a ref read during render is both
   * lint-flagged and genuinely unsafe — React does not guarantee a render that
   * reads a mutable ref will re-run when it changes.
   */
  const [written, setWritten] = useState<readonly string[]>([]);
  const [isPending, startTransition] = useTransition();

  /*
   * Follow the URL when it changes from outside this input — the back button,
   * or a link into an already-filtered list.
   *
   * Adjusted during render rather than in an effect. An effect would set state
   * after the browser had already been handed a paint with the stale term,
   * causing a visible flash and a cascading render; React re-runs this
   * component immediately instead, before anything is shown.
   *
   * ⚠ This is what makes fast typing work; get it wrong and characters vanish.
   * Each debounced write navigates, and that navigation arrives back here as a
   * *changed* `urlTerm` some time later — by which time more has been typed,
   * and on a slow connection a *second* write may already be in flight. The
   * echoes can also land out of order: "ab" can come back after "abc" was
   * sent, even after "abc" itself has come back. Remembering only the last
   * term written (as this once did) read a late "ab" as an outside change and
   * "restored" the box to it, deleting the "c". So every term written is
   * remembered: a `urlTerm` that is one of them is our own echo, however late,
   * and leaves the input alone. Only a term this box never wrote — the back
   * button, a link into a filtered list — replaces what is in it, and starts
   * the memory afresh.
   */
  const [lastUrlTerm, setLastUrlTerm] = useState(urlTerm);
  if (urlTerm !== lastUrlTerm) {
    setLastUrlTerm(urlTerm);
    if (!written.includes(urlTerm)) {
      setWritten([]);
      setTerm(urlTerm);
    }
  }

  /**
   * What the URL should hold for what is in the box — a blank or
   * spaces-only box means no `q` at all.
   */
  const target = term.trim().length === 0 ? "" : term;

  useEffect(() => {
    if (target === urlTerm) return;

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString());
      if (target.length === 0) {
        next.delete("q");
      } else {
        next.set("q", target);
      }

      // Recorded before navigating, so the render that observes the resulting
      // `urlTerm` can recognise it as ours.
      setWritten((terms) => [...terms.slice(-(WRITTEN_MEMORY - 1)), target]);

      const query = next.toString();
      // A transition: React keeps the current list on screen until the new
      // one is ready, and `isPending` says so, instead of the page blanking.
      startTransition(() => {
        router.replace(query.length > 0 ? `${pathname}?${query}` : pathname, {
          scroll: false,
        });
      });
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [target, urlTerm, pathname, router, searchParams]);

  /*
   * While a search is in flight — debouncing or fetching — the results under
   * the field are dimmed (`#admin-panel[data-pending]` in `globals.css`), so
   * the old list never passes for the answer to the new term. The panel is
   * the shell's, not this component's, hence the attribute rather than a prop.
   */
  const searching = isPending || target !== urlTerm;
  useEffect(() => {
    const panel = document.getElementById("admin-panel");
    if (!panel) return;
    if (searching) panel.setAttribute("data-pending", "");
    else panel.removeAttribute("data-pending");
    return () => panel.removeAttribute("data-pending");
  }, [searching]);

  return (
    <form
      role="search"
      onSubmit={(event) => event.preventDefault()}
      className="relative mb-6 max-w-md"
    >
      <label htmlFor="admin-search" className="sr-only">
        {label ?? placeholder}
      </label>

      <Search
        size={14}
        strokeWidth={1.25}
        aria-hidden
        className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ground-subtle"
      />

      <input
        id="admin-search"
        type="search"
        value={term}
        placeholder={placeholder}
        onChange={(event) => setTerm(event.target.value)}
        /*
         * `text-ellipsis` with `overflow-hidden` is the guard, not the fix: the
         * insets already reserve room for both icons, and text that still does
         * not fit is clipped with an ellipsis inside them rather than drawn
         * under them. `appearance-none` goes with it — WebKit's `searchfield`
         * appearance overrides parts of the box model on `type="search"`, which
         * is how the padding ended up ignored on Safari in the first place.
         */
        className="h-11 w-full appearance-none overflow-hidden text-ellipsis rounded-lg border border-ground-border bg-ivory py-3 pe-24 ps-11 text-[14px] text-ground transition-colors duration-300 placeholder:text-ground-subtle focus:border-gold/60 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />

      <span
        role="status"
        className={`pointer-events-none absolute end-10 top-1/2 -translate-y-1/2 text-[11px] text-ground-accent transition-opacity duration-300 ${searching ? "opacity-100" : "opacity-0"}`}
      >
        {searching ? "Searching…" : ""}
      </span>

      {term.length > 0 ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => setTerm("")}
          className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-ground-muted transition-colors duration-300 hover:text-ground-accent focus:outline-none"
        >
          <X size={14} strokeWidth={1.25} />
        </button>
      ) : null}
    </form>
  );
}
