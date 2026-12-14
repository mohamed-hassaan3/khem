/**
 * What a Resend webhook event means for an address's delivery record
 * (prompts/email-delivery-alerts.md). Pure — no I/O — so the mapping is unit
 * tested on its own (`scripts/email-delivery-events.test.ts`).
 *
 * Problems: bounced, suppressed, complained, failed. Clearing: a delivery, or
 * the address taken off Resend's suppression list. Everything else (sent,
 * opened, clicked, contacts, domains…) is not ours and maps to nothing.
 */

export type DeliveryIssueKind = "bounced" | "suppressed" | "complained" | "failed";

export interface DeliveryUpdate {
  email: string;
  /** The problem, or null to clear one. */
  kind: DeliveryIssueKind | null;
  reason: string | null;
  subject: string | null;
  resendEmailId: string | null;
  occurredAt: string;
}

/** Never more than this many recipients from one event. */
const MAX_RECIPIENTS = 5;

/** Lowercased and trimmed, or null when it is not plausibly an address. */
export function normaliseAddress(value: unknown): string | null {
  if (typeof value !== "string") return null;
  // Resend may send `Name <addr@x>`; keep the address only.
  const bracketed = /<([^<>]+)>\s*$/.exec(value);
  const email = (bracketed ? bracketed[1] : value).trim().toLowerCase();
  if (email.length < 3 || email.length > 320) return null;
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ? email : null;
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

function joined(parts: unknown[], max: number): string | null {
  return text(
    parts.filter((part): part is string => typeof part === "string" && part.trim().length > 0).join(" · "),
    max,
  );
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function validTime(...candidates: unknown[]): string | null {
  for (const candidate of candidates) {
    if (typeof candidate === "string" && !Number.isNaN(Date.parse(candidate))) {
      return new Date(candidate).toISOString();
    }
  }
  return null;
}

/**
 * The updates one verified event asks for. Empty for anything that is not a
 * delivery event, or that names no usable address or time.
 */
export function deliveryUpdatesFor(event: unknown): DeliveryUpdate[] {
  const root = record(event);
  const type = typeof root.type === "string" ? root.type : "";
  const data = record(root.data);
  const occurredAt = validTime(root.created_at, data.created_at);
  if (!occurredAt) return [];

  // The address taken off Resend's suppression list: clear it.
  if (type === "suppression.removed") {
    const email = normaliseAddress(data.email);
    return email
      ? [{ email, kind: null, reason: null, subject: null, resendEmailId: null, occurredAt }]
      : [];
  }

  let kind: DeliveryIssueKind | null;
  let reason: string | null = null;

  switch (type) {
    case "email.delivered":
      kind = null;
      break;
    case "email.bounced": {
      const bounce = record(data.bounce);
      kind = "bounced";
      reason = joined([bounce.type, bounce.subType], 200);
      break;
    }
    case "email.suppressed": {
      const suppressed = record(data.suppressed);
      kind = "suppressed";
      reason = joined([suppressed.type], 200);
      break;
    }
    case "email.complained":
      kind = "complained";
      break;
    case "email.failed":
      kind = "failed";
      reason = text(record(data.failed).reason, 200);
      break;
    default:
      return [];
  }

  const recipients = Array.isArray(data.to) ? data.to : [];
  const seen = new Set<string>();
  const updates: DeliveryUpdate[] = [];
  for (const recipient of recipients) {
    const email = normaliseAddress(recipient);
    if (!email || seen.has(email)) continue;
    seen.add(email);
    updates.push({
      email,
      kind,
      reason,
      subject: kind ? text(data.subject, 150) : null,
      resendEmailId: text(data.email_id, 100),
      occurredAt,
    });
    if (updates.length >= MAX_RECIPIENTS) break;
  }
  return updates;
}

/** The desk's wording for each problem. Shared by the badge and its notes. */
export const DELIVERY_ISSUE_COPY: Record<DeliveryIssueKind, { label: string; advice: string }> = {
  bounced: {
    label: "Bounced",
    advice: "The receiving mail server refused it. Check the address with the customer, or ask for another one.",
  },
  suppressed: {
    label: "Blocked by Resend",
    advice:
      "Resend will not send to this address after an earlier bounce or spam report. Remove it from Resend → Suppressions, then send again.",
  },
  complained: {
    label: "Marked as spam",
    advice: "The recipient reported a KHEM email as spam. Resend now blocks the address; don't add it back unless they ask.",
  },
  failed: {
    label: "Not sent",
    advice: "Resend could not send it. Check the reason in Resend → Emails.",
  },
};
