import { twoNotes } from "./copy";
import type { FlowBottle } from "./types";

/** Top · Heart · Base, two notes each — the mockup's pyramid. */
export default function Pyramid({
  bottle,
  tiers,
}: {
  bottle: Pick<FlowBottle, "top" | "heart" | "base">;
  tiers: { top: string; heart: string; base: string };
}) {
  const rows = [
    { label: tiers.top, notes: bottle.top },
    { label: tiers.heart, notes: bottle.heart },
    { label: tiers.base, notes: bottle.base },
  ].filter((row) => row.notes.length > 0);
  if (rows.length === 0) return null;
  return (
    <dl className="kf-pyramid">
      {rows.map((row) => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd dir="auto">{twoNotes(row.notes)}</dd>
        </div>
      ))}
    </dl>
  );
}
