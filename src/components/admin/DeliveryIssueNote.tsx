/**
 * An email delivery problem, shown next to the address it affects
 * (prompts/email-delivery-alerts.md). Presentational only — no hooks, no
 * server imports — so both the client Invitations list and the server
 * customer page render it.
 */

import { AlertTriangle } from "lucide-react";

import { DELIVERY_ISSUE_COPY } from "@/src/lib/email/delivery-events";
import { SHOP_TIME_ZONE } from "@/src/lib/shop-time";
import type { DeliveryIssue } from "@/src/schemas/db/email-delivery";

function when(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: SHOP_TIME_ZONE,
  }).format(date);
}

export default function DeliveryIssueNote({ issue }: { issue: DeliveryIssue }) {
  const copy = DELIVERY_ISSUE_COPY[issue.kind];
  const stamp = when(issue.lastEventAt);
  return (
    <span role="note" className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-danger">
      <AlertTriangle size={13} strokeWidth={1.25} aria-hidden className="mt-[3px] shrink-0" />
      <span>
        <span className="font-medium">Email {copy.label.toLowerCase()}</span>
        {stamp ? <span className="text-ground-muted"> · {stamp}</span> : null}
        {issue.subject ? (
          <span className="text-ground-muted">
            {" "}
            · &ldquo;<span dir="auto">{issue.subject}</span>&rdquo;
          </span>
        ) : null}
        {issue.reason ? <span className="text-ground-muted"> · {issue.reason}</span> : null}
        <span className="block text-ground-muted">{copy.advice}</span>
      </span>
    </span>
  );
}
