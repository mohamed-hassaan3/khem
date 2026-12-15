"use client";

/**
 * Give a private code — to one person, to a group, or by pasting addresses.
 *
 * (prompts/admin-people-and-benefits.md, Stage 4.) One form in three places:
 * a code's own page (code fixed), a person's page and a filtered People list
 * (both via `/admin/customers/give`, people filled in).
 *
 * The letter is on by default, with "Don't email" for codes the Desk will hand
 * over itself (WhatsApp, a phone call). The optional note is the Desk's own
 * words, printed in the letter above the code; "Preview letter" opens exactly
 * what the customer will receive, in English or Arabic.
 *
 * It decides nothing: `giveDiscountCode` validates every address and
 * `issue_discount_grant()` decides who may hold the code.
 */

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { giveDiscountCode } from "@/src/actions/admin/discounts";
import {
  AdminButton,
  AdminInput,
  AdminResultNotice,
  AdminSelect,
  AdminTextarea,
} from "@/src/components/admin/fields";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";

const MAX = 50;

function split(raw: string): string[] {
  return [...new Set(raw.split(/[\s,;]+/).map((value) => value.trim().toLowerCase()).filter(Boolean))];
}

export default function GiveCodeForm({
  codes,
  fixedCode,
  initialEmails = "",
  previewPath,
  lockedPeople = false,
}: {
  /** Private codes to choose from; ignored when `fixedCode` is set. */
  codes: readonly { code: string; label: string }[];
  fixedCode?: string;
  /** Prefilled addresses, one per line. */
  initialEmails?: string;
  /** Locale-prefixed path of the letter preview route. */
  previewPath: string;
  /** True when the people come from a person's page or a People filter. */
  lockedPeople?: boolean;
}) {
  const router = useRouter();
  const { toast } = useAdminToast();

  const [code, setCode] = useState(fixedCode ?? codes[0]?.code ?? "");
  const [emails, setEmails] = useState(initialEmails);
  const [days, setDays] = useState("");
  const [notify, setNotify] = useState(true);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const count = useMemo(() => split(emails).length, [emails]);
  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};
  const preview = (locale: "en" | "ar") =>
    `${previewPath}?${new URLSearchParams({ code, note, locale }).toString()}`;

  function submit() {
    setResult(null);
    startTransition(async () => {
      const outcome = await giveDiscountCode({ code, emails, expiresInDays: days, notify, note });
      if (outcome.ok) {
        toast(outcome.message);
        if (!lockedPeople) setEmails("");
        setNote("");
        router.refresh();
      }
      setResult(outcome.ok ? null : outcome);
    });
  }

  if (!fixedCode && codes.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-ground-border px-5 py-8 text-center text-[13px] leading-relaxed text-ground-muted">
        There is no private code to give yet. Create one under Benefits → Codes and switch on
        &ldquo;Private code&rdquo;.
      </p>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="space-y-5"
    >
      <AdminResultNotice result={result} />

      {fixedCode ? null : (
        <AdminSelect
          id="give-code"
          label="Code"
          value={code}
          onChange={setCode}
          options={codes.map((item) => ({ value: item.code, label: item.label }))}
          error={fieldErrors.code}
          hint="Only private codes can be given. A public code works for anyone who types it."
        />
      )}

      <AdminTextarea
        id="give-emails"
        label={lockedPeople ? `People (${count})` : "Email addresses"}
        value={emails}
        onChange={setEmails}
        rows={lockedPeople ? Math.min(8, Math.max(2, count)) : 4}
        error={fieldErrors.emails}
        hint={
          count > MAX
            ? `That is ${count} addresses; at most ${MAX} at a time.`
            : "One per line, or separated by commas. Each address can use the code once it is given."
        }
      />

      <AdminInput
        id="give-days"
        label="Valid for, in days"
        value={days}
        onChange={setDays}
        error={fieldErrors.expiresInDays}
        hint="Leave empty to let it run until the code itself ends."
      />

      <fieldset className="space-y-2">
        <legend className="mb-2 font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">Letter</legend>
        {[
          { value: true, title: "Email it to them", text: "The house letter, in each person’s language, with the code and its terms." },
          { value: false, title: "Don’t email", text: "I’ll tell them myself — WhatsApp, a call, or in person." },
        ].map((option) => (
          <label
            key={String(option.value)}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 transition-colors duration-300 ${
              notify === option.value ? "border-gold/60 bg-gold/5" : "border-ground-border"
            }`}
          >
            <input
              type="radio"
              name="give-notify"
              checked={notify === option.value}
              onChange={() => setNotify(option.value)}
              className="mt-1 accent-[var(--color-gold)]"
            />
            <span>
              <span className="block text-[13px] text-ground">{option.title}</span>
              <span className="block text-[12px] text-ground-muted">{option.text}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {notify ? (
        <div className="space-y-2">
          <AdminTextarea
            id="give-note"
            label="A note from you (optional)"
            value={note}
            onChange={setNote}
            rows={3}
            error={fieldErrors.note}
            hint={`Printed in the letter above the code, exactly as written — e.g. “Thank you for your Ramadan order.” ${note.length}/400`}
          />
          <p className="flex flex-wrap gap-4 text-[12px]">
            <span className="text-ground-muted">Preview letter:</span>
            <a href={preview("en")} target="_blank" rel="noreferrer" className="text-ground-accent">
              English
            </a>
            <a href={preview("ar")} target="_blank" rel="noreferrer" className="text-ground-accent">
              Arabic
            </a>
          </p>
        </div>
      ) : null}

      <AdminButton type="submit" disabled={isPending || count === 0 || count > MAX || !code}>
        {isPending
          ? notify
            ? "Giving and sending…"
            : "Giving…"
          : `Give ${code || "code"} to ${count} ${count === 1 ? "person" : "people"}`}
      </AdminButton>
    </form>
  );
}
