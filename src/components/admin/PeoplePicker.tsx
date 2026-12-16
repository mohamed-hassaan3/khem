"use client";

import { Search } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { searchPeopleForCampaign } from "@/src/actions/admin/campaigns";

type Found = Awaited<ReturnType<typeof searchPeopleForCampaign>>[number];

/**
 * "Add from People" — type a name or email, click a person to add their
 * address. (Stage 7, prompts/admin-people-and-benefits.md.) Replaces having to
 * remember and type an address; typing one by hand still works below it.
 */
export default function PeoplePicker({
  onAdd,
  added,
}: {
  onAdd: (email: string) => void;
  /** Lowercased addresses already on the list, shown as added. */
  added: readonly string[];
}) {
  const [term, setTerm] = useState("");
  const [found, setFound] = useState<Found[]>([]);
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const query = term.trim();
    if (query.length < 2) {
      timer.current = setTimeout(() => setFound([]), 0);
      return;
    }
    timer.current = setTimeout(() => {
      startTransition(async () => {
        setFound(await searchPeopleForCampaign(query));
      });
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [term]);

  return (
    <div className="space-y-2">
      <label htmlFor="people-picker" className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">
        Add from People
      </label>
      <div className="flex h-11 items-center gap-2 rounded-lg border border-ground-border bg-ground-bg/60 px-3 focus-within:border-gold/50">
        <Search size={14} strokeWidth={1.5} aria-hidden="true" className="text-ground-subtle" />
        <input
          id="people-picker"
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Name, email or phone"
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-[13px] text-ground outline-none placeholder:text-ground-subtle"
        />
        {isPending ? <span className="text-[11px] text-ground-subtle">Searching…</span> : null}
      </div>

      {found.length > 0 ? (
        <ul className="overflow-hidden rounded-lg border border-ground-border bg-ivory">
          {found.map((person) => {
            const already = added.includes(person.email.toLowerCase());
            return (
              <li key={person.email} className="border-b border-ground-border last:border-b-0">
                <button
                  type="button"
                  disabled={already}
                  onClick={() => onAdd(person.email)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 bg-transparent px-3 py-2.5 text-start transition-colors duration-300 hover:bg-gold/5 disabled:cursor-default disabled:opacity-60"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] text-ground">{person.name ?? person.email}</span>
                    {person.name ? <span dir="ltr" className="block truncate text-[11px] text-ground-muted">{person.email}</span> : null}
                  </span>
                  <span className="shrink-0 text-[11px] text-ground-accent">{already ? "Added" : "Add"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : term.trim().length >= 2 && !isPending ? (
        <p className="text-[12px] text-ground-subtle">Nobody matches. You can still type an address below.</p>
      ) : null}
    </div>
  );
}
