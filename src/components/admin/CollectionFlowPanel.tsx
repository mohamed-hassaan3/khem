"use client";

/**
 * "Collection flow" — the admin's control over a fragrance collection's
 * animated pages (`prompts/collections-flow-admin.md`).
 *
 * Every field starts at what the storefront draws today: the admin's override
 * where one is stored, else the design (`palettes.ts`), marked "Design". The
 * whole panel is sent on Save; the action drops whatever equals the design, so
 * saving an untouched panel stores nothing. "Use the design" puts a group back.
 *
 * Structure follows `CollectionForm`: local state, `useTransition`, the result
 * rendered inline and as a toast, and the unsaved-changes guard.
 */

import Image from "next/image";
import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type CSSProperties } from "react";

import AdminCard from "@/src/components/admin/AdminCard";
import Link from "@/src/components/admin/AdminLink";
import {
  AdminButton,
  AdminField,
  AdminInput,
  AdminResultNotice,
  AdminSelect,
  AdminToggle,
  FIELD_CLASS,
} from "@/src/components/admin/fields";
import { updateCollectionFlow } from "@/src/actions/admin/collection-flow";
import {
  HOUR_KEYS,
  ROTUNDA_DEFAULT,
  atmosphereStyle,
  houseStyle,
  skyCss,
  stoneDesign,
  sunCss,
  sunDesign,
  swatchCss,
  type HourKey,
} from "@/src/components/collections/flow/palettes";
import {
  designedBottlePosition,
  designedHousePosition,
  mergeSunStop,
  type BottleFlowStyle,
  type HouseFlowStyle,
} from "@/src/lib/collections/flow-style";
import { trimmedCutoutUrl } from "@/src/lib/cutout";
import { localizePath, type Locale } from "@/src/lib/i18n/config";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";
import type { AdminCollectionFlow } from "@/src/services/admin/collection-flow";

type Edition = "signature" | "gemstone" | "noir" | "other";

interface BottleState {
  slug: string;
  name: string;
  cutoutUrl: string | null;
  position: string;
  hour: HourKey | "none";
  ink: "dark" | "light";
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sun: string;
  tone: string;
  stone: string;
  iridescent: boolean;
  /** The Rotunda's light (collections without an opening of their own). */
  light: string;
}

/** The fields as the storefront draws them now: override, else design. */
function bottleState(house: string, b: AdminCollectionFlow["bottles"][number]): BottleState {
  const merged = mergeSunStop(b.slug, b.style);
  const stone = stoneDesign(b.slug);
  const position = b.style.position ?? designedBottlePosition(house, b.slug);
  return {
    slug: b.slug,
    name: b.name,
    cutoutUrl: b.cutoutUrl,
    position: position === null ? "" : String(position),
    hour: merged.hour ?? "none",
    ink: merged.ink,
    skyTop: merged.sky.top,
    skyMid: merged.sky.mid,
    skyBottom: merged.sky.bottom,
    sun: b.style.sun ?? sunDesign(b.slug).sun.core,
    tone: merged.tone,
    stone: b.style.stone ?? stone.hue,
    iridescent: b.style.iridescent ?? stone.iridescent,
    light: b.style.light ?? ROTUNDA_DEFAULT.light,
  };
}

function designSignature(slug: string): Pick<BottleState, "hour" | "ink" | "skyTop" | "skyMid" | "skyBottom" | "sun" | "tone"> {
  const d = sunDesign(slug);
  return { hour: d.hour ?? "none", ink: d.ink, skyTop: d.sky.top, skyMid: d.sky.mid, skyBottom: d.sky.bottom, sun: d.sun.core, tone: d.tone };
}

const HEX = /^#[0-9a-f]{6}$/i;
const toPosition = (value: string): number | undefined => (value.trim() === "" ? undefined : Number(value));

export default function CollectionFlowPanel({
  slug,
  flow,
  hourLabels,
  locale,
}: {
  slug: string;
  flow: AdminCollectionFlow;
  hourLabels: Record<HourKey, string>;
  locale: Locale;
}) {
  const router = useRouter();
  const { toast } = useAdminToast();
  const edition: Edition = slug === "signature" || slug === "gemstone" || slug === "noir" ? slug : "other";

  const designDoor = houseStyle(slug).door ?? null;
  const fallbackCentre = flow.bottles[0]?.slug ?? "";
  const startDoor = flow.style.door ?? designDoor ?? { left: null, centre: fallbackCentre, right: null };
  const designHousePos = designedHousePosition(slug);

  const [hidden, setHidden] = useState(flow.style.hidden ?? false);
  const [housePosition, setHousePosition] = useState(
    flow.style.position !== undefined ? String(flow.style.position) : designHousePos !== null ? String(designHousePos) : "",
  );
  const [atmosphere, setAtmosphere] = useState(flow.style.atmosphere ?? "");
  const [door, setDoor] = useState({ left: startDoor.left ?? "", centre: startDoor.centre, right: startDoor.right ?? "" });
  const [bottles, setBottles] = useState<BottleState[]>(() => flow.bottles.map((b) => bottleState(slug, b)));

  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  const house: HouseFlowStyle = {
    ...(toPosition(housePosition) !== undefined ? { position: toPosition(housePosition) } : null),
    ...(hidden ? { hidden: true } : null),
    ...(atmosphere ? { atmosphere } : null),
    // A house without a designed door keeps its default (the first bottle) unstored.
    ...(door.centre && (designDoor !== null || door.left || door.right || door.centre !== fallbackCentre)
      ? { door: { left: door.left || null, centre: door.centre, right: door.right || null } }
      : null),
  };
  const payload = {
    slug,
    house,
    bottles: bottles.map((b) => {
      const style: BottleFlowStyle = {};
      const position = toPosition(b.position);
      if (position !== undefined) style.position = position;
      if (edition === "signature") {
        Object.assign(style, { hour: b.hour, ink: b.ink, skyTop: b.skyTop, skyMid: b.skyMid, skyBottom: b.skyBottom, sun: b.sun, tone: b.tone });
      }
      if (edition === "gemstone") Object.assign(style, { stone: b.stone, iridescent: b.iridescent });
      if (edition === "other") style.light = b.light;
      return { slug: b.slug, style };
    }),
  };

  const { markSaved } = useUnsavedGuard({ payload, save: () => persist(), pending: isPending });

  async function persist(): Promise<boolean> {
    setResult(null);
    const outcome = await updateCollectionFlow(payload);
    if (outcome.ok) {
      toast(outcome.message);
      markSaved();
      router.refresh();
    }
    setResult(outcome.ok ? null : outcome);
    return outcome.ok;
  }

  const patch = (index: number, next: Partial<BottleState>) =>
    setBottles((all) => all.map((b, k) => (k === index ? { ...b, ...next } : b)));

  if (!flow.available) {
    return (
      <section className="mt-10 max-w-3xl border-t border-ground-border pt-8 md:mt-16">
        <h2 className="font-heading text-[10px] uppercase tracking-[0.25em] text-ground-accent">Collection flow</h2>
        <p className="mt-3 text-[12px] leading-relaxed text-ground-muted">
          Not available yet: the database needs migration 0119 (supabase/sql/0119_collection_flow_style.sql). Until
          then the pages show the design.
        </p>
      </section>
    );
  }

  const doorOptions = [
    { value: "", label: "None" },
    ...flow.bottles.map((b) => ({ value: b.slug, label: b.name })),
  ];
  const room = atmosphere ? atmosphereStyle(atmosphere) : houseStyle(slug);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          await persist();
        });
      }}
      className="mt-10 max-w-3xl space-y-4 border-t border-ground-border pt-8 md:mt-16"
    >
      <header>
        <h2 className="font-heading text-[10px] uppercase tracking-[0.25em] text-ground-accent">Collection flow</h2>
        <p className="mt-2 text-[12px] leading-relaxed text-ground-muted">
          The animated opening of this collection&apos;s page and its place in The Houses on /collections. Every field
          starts at what the shop shows now; values marked <DesignMark /> are the original design.
        </p>
      </header>

      <AdminResultNotice result={result} />

      <AdminCard title="The house" hint="How this collection appears among the houses at the top of /collections.">
        <AdminToggle
          id="flow-hidden"
          label="Hide from The Houses"
          description="Takes this collection out of the opening, the moving line of bottles and the doors on /collections. Its own page is not affected."
          checked={hidden}
          onChange={setHidden}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminInput
            id="house.position"
            label="Position in The Houses"
            type="number"
            min={1}
            value={housePosition}
            error={fieldErrors["house.position"]}
            hint={
              designHousePos !== null
                ? `1 comes first. Design: ${designHousePos}.`
                : "1 comes first. Empty: after the others, in sort order."
            }
            onChange={setHousePosition}
          />
          <ColourField
            id="house.atmosphere"
            label="Atmosphere colour"
            value={atmosphere}
            emptyLabel="Design"
            fallback="#6b5130"
            error={fieldErrors["house.atmosphere"]}
            hint={edition === "other" ? "Tints the room and floor of this collection's turning ring, and its glow and door on /collections." : "Lights the background, the glow behind the bottles and the door."}
            onChange={setAtmosphere}
            onReset={() => setAtmosphere("")}
          />
        </div>

        <div className="grid items-end gap-4 sm:grid-cols-[1fr_7rem]">
          <div className="grid gap-4 sm:grid-cols-3">
            <AdminSelect id="house.door.left" label="Door — left" value={door.left} options={doorOptions} error={fieldErrors["house.door.left"]} onChange={(left) => setDoor({ ...door, left })} />
            <AdminSelect
              id="house.door.centre"
              label="Door — centre"
              required
              value={door.centre}
              options={doorOptions.slice(1)}
              error={fieldErrors["house.door.centre"]}
              onChange={(centre) => setDoor({ ...door, centre })}
            />
            <AdminSelect id="house.door.right" label="Door — right" value={door.right} options={doorOptions} error={fieldErrors["house.door.right"]} onChange={(right) => setDoor({ ...door, right })} />
          </div>
          {/* The door's room as the shop draws it. */}
          <div
            aria-hidden="true"
            className="mx-auto h-32 w-24 overflow-hidden rounded-t-full border border-gold/30"
            style={{ background: room.room, filter: !atmosphere ? (houseStyle(slug).roomFilter ?? undefined) : undefined }}
          />
        </div>
        <ResetRow
          visible={
            atmosphere !== "" ||
            hidden ||
            (designDoor !== null &&
              (door.left !== (designDoor.left ?? "") || door.centre !== designDoor.centre || door.right !== (designDoor.right ?? ""))) ||
            housePosition !== (designHousePos !== null ? String(designHousePos) : "")
          }
          onReset={() => {
            setAtmosphere("");
            setHidden(false);
            if (designDoor) setDoor({ left: designDoor.left ?? "", centre: designDoor.centre, right: designDoor.right ?? "" });
            setHousePosition(designHousePos !== null ? String(designHousePos) : "");
          }}
        />
      </AdminCard>

      {bottles.length === 0 ? (
        <p className="text-[12px] text-ground-muted">No perfumes in this collection yet.</p>
      ) : null}

      {bottles.map((b, k) => {
        const designPos = designedBottlePosition(slug, b.slug);
        const sig = designSignature(b.slug);
        const stone = stoneDesign(b.slug);
        // Zod reports a perfume's field at `bottles.<k>.style.<field>`; ownership at `bottles.<k>.slug`.
        const err = (field: string) => fieldErrors[field === "slug" ? `bottles.${k}.slug` : `bottles.${k}.style.${field}`];
        const sunPreview = sunCss({ ...sunDesign(b.slug).sun, ...(b.sun !== sig.sun ? { core: b.sun, glow: b.sun } : null) });
        return (
          <AdminCard
            key={b.slug}
            title={
              <span className="flex items-center gap-3">
                {b.cutoutUrl ? (
                  <Image src={trimmedCutoutUrl(b.cutoutUrl)} alt="" width={18} height={44} className="h-11 object-contain" style={{ width: "auto" }} />
                ) : null}
                {b.name}
              </span>
            }
            hint={
              <>
                Bottle photo: set in the perfume&apos;s{" "}
                <Link href={localizePath(locale, `/admin/products/${b.slug}`)} className="text-ground-accent underline-offset-4 hover:underline">
                  story editor
                </Link>
                .
              </>
            }
          >
            {err("slug") ? <p className="field-error" role="alert">{err("slug")}</p> : null}
            <div className="grid gap-4 sm:grid-cols-3">
              <AdminInput
                id={`bottles.${k}.position`}
                label="Position in the flow"
                type="number"
                min={1}
                value={b.position}
                error={err("position")}
                hint={designPos !== null ? `Design: ${designPos}.` : "Empty: after the others."}
                onChange={(position) => patch(k, { position })}
              />
              {edition === "signature" ? (
                <>
                  <AdminSelect
                    id={`bottles.${k}.hour`}
                    label="Time of day"
                    value={b.hour}
                    error={err("hour")}
                    hint={`Design: ${sig.hour === "none" ? "none" : hourLabels[sig.hour]}.`}
                    options={[{ value: "none", label: "None" }, ...HOUR_KEYS.map((h) => ({ value: h, label: hourLabels[h] }))]}
                    onChange={(hour) => patch(k, { hour: hour as HourKey | "none" })}
                  />
                  <AdminSelect
                    id={`bottles.${k}.ink`}
                    label="Text on the sky"
                    value={b.ink}
                    error={err("ink")}
                    hint={`Design: ${sig.ink}. Light text for dark skies.`}
                    options={[
                      { value: "dark", label: "Dark" },
                      { value: "light", label: "Light" },
                    ]}
                    onChange={(ink) => patch(k, { ink: ink as "dark" | "light" })}
                  />
                </>
              ) : null}
            </div>

            {edition === "signature" ? (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <ColourField id={`bottles.${k}.skyTop`} label="Sky — top" value={b.skyTop} design={sig.skyTop} error={err("skyTop")} onChange={(skyTop) => patch(k, { skyTop })} />
                  <ColourField id={`bottles.${k}.skyMid`} label="Sky — middle" value={b.skyMid} design={sig.skyMid} error={err("skyMid")} onChange={(skyMid) => patch(k, { skyMid })} />
                  <ColourField id={`bottles.${k}.skyBottom`} label="Sky — bottom" value={b.skyBottom} design={sig.skyBottom} error={err("skyBottom")} onChange={(skyBottom) => patch(k, { skyBottom })} />
                  <ColourField id={`bottles.${k}.sun`} label="Sun" value={b.sun} design={sig.sun} error={err("sun")} onChange={(sun) => patch(k, { sun })} />
                  <ColourField id={`bottles.${k}.tone`} label="Scene tone" value={b.tone} design={sig.tone} error={err("tone")} hint="The card under the sun path." onChange={(tone) => patch(k, { tone })} />
                </div>
                {/* The sky as the sun path draws it. */}
                <div
                  aria-hidden="true"
                  className="relative h-24 overflow-hidden border border-ground-border"
                  style={{ background: HEX.test(b.skyTop) && HEX.test(b.skyMid) && HEX.test(b.skyBottom) ? skyCss({ top: b.skyTop, mid: b.skyMid, midAt: sunDesign(b.slug).sky.midAt, bottom: b.skyBottom }) : undefined }}
                >
                  <span className="absolute left-1/2 top-3 h-20 w-20 -translate-x-1/2 rounded-full" style={{ background: HEX.test(b.sun) ? sunPreview : undefined }} />
                  <span
                    className="absolute bottom-2 start-3 font-heading text-[11px] uppercase tracking-[0.2em]"
                    style={{ color: b.ink === "light" ? "#f7f4ec" : "#1b150d" }}
                  >
                    {b.hour === "none" ? b.name : `${hourLabels[b.hour]} · ${b.name}`}
                  </span>
                </div>
                <ResetRow
                  visible={(Object.keys(sig) as (keyof typeof sig)[]).some((key) => b[key] !== sig[key])}
                  onReset={() => patch(k, sig)}
                />
              </>
            ) : null}

            {edition === "other" ? (
              <>
                <div className="grid items-end gap-4 sm:grid-cols-[1fr_6rem]">
                  <ColourField
                    id={`bottles.${k}.light`}
                    label="Light colour"
                    value={b.light}
                    design={ROTUNDA_DEFAULT.light}
                    error={err("light")}
                    hint="The beam and the pool of light when this perfume stands at the front of the turning ring."
                    onChange={(light) => patch(k, { light })}
                  />
                  {/* The beam over the room, as the Rotunda draws them. */}
                  <span
                    aria-hidden="true"
                    className="relative mb-1 block h-20 w-24 overflow-hidden border border-ground-border"
                    style={{ background: `radial-gradient(ellipse at 50% 100%, ${HEX.test(atmosphere) ? atmosphere : ROTUNDA_DEFAULT.atmosphere}, #070707 80%)` }}
                  >
                    <span
                      className="absolute inset-x-0 top-0 bottom-0"
                      style={{
                        clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)",
                        background: HEX.test(b.light) ? `linear-gradient(180deg, transparent, ${b.light})` : undefined,
                        opacity: 0.75,
                      }}
                    />
                  </span>
                </div>
                <ResetRow visible={b.light !== ROTUNDA_DEFAULT.light} onReset={() => patch(k, { light: ROTUNDA_DEFAULT.light })} />
              </>
            ) : null}

            {edition === "gemstone" ? (
              <>
                <div className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_4rem]">
                  <ColourField id={`bottles.${k}.stone`} label="Stone colour" value={b.stone} design={stone.hue} error={err("stone")} hint="The light in the vitrine and the shelf dot." onChange={(value) => patch(k, { stone: value })} />
                  <AdminToggle
                    id={`bottles.${k}.iridescent`}
                    label="Iridescent"
                    description="A play of colour, as for opal."
                    checked={b.iridescent}
                    onChange={(iridescent) => patch(k, { iridescent })}
                  />
                  <span
                    aria-hidden="true"
                    className="mb-1 h-14 w-14 rounded-full border border-ground-border"
                    style={{ background: HEX.test(b.stone) ? swatchCss({ hue: b.stone, iridescent: b.iridescent }, "dot") : undefined }}
                  />
                </div>
                <ResetRow
                  visible={b.stone !== stone.hue || b.iridescent !== stone.iridescent}
                  onReset={() => patch(k, { stone: stone.hue, iridescent: stone.iridescent })}
                />
              </>
            ) : null}
          </AdminCard>
        );
      })}

      <div className="flex gap-3">
        <AdminButton type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save collection flow"}
        </AdminButton>
      </div>
    </form>
  );
}

function DesignMark() {
  return (
    <span className="inline-block border border-gold/30 px-1.5 py-px font-heading text-[8.5px] uppercase tracking-[0.2em] text-ground-accent">
      Design
    </span>
  );
}

function ResetRow({ visible, onReset }: { visible: boolean; onReset: () => void }) {
  if (!visible) return null;
  return (
    <div>
      <AdminButton variant="ghost" onClick={onReset}>
        <RotateCcw size={12} strokeWidth={1.25} aria-hidden="true" />
        Use the design
      </AdminButton>
    </div>
  );
}

/**
 * A colour: the system picker beside a hex field. `design` marks the field
 * "Design" while it holds the designed value; `emptyLabel` is for a colour whose
 * design is not one colour (a house's atmosphere), where empty means design.
 */
function ColourField({
  id,
  label,
  value,
  design,
  emptyLabel,
  fallback = "#c8a96a",
  error,
  hint,
  onChange,
  onReset,
}: {
  id: string;
  label: string;
  value: string;
  design?: string;
  emptyLabel?: string;
  fallback?: string;
  error?: string;
  hint?: string;
  onChange: (value: string) => void;
  onReset?: () => void;
}) {
  const isDesign = design !== undefined ? value.toLowerCase() === design : value === "";
  return (
    <AdminField
      label={label}
      htmlFor={id}
      error={error}
      hint={hint}
    >
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} — picker`}
          value={HEX.test(value) ? value.toLowerCase() : fallback}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-10 shrink-0 cursor-pointer border border-ground-border bg-transparent p-0.5"
          style={{ colorScheme: "dark" } as CSSProperties}
        />
        <input
          id={id}
          value={value}
          placeholder={emptyLabel}
          spellCheck={false}
          onChange={(event) => onChange(event.target.value.trim())}
          aria-invalid={error ? true : undefined}
          className={`${FIELD_CLASS} min-w-0 font-mono text-[12px]`}
        />
        {isDesign ? <DesignMark /> : null}
        {onReset && !isDesign ? (
          <button
            type="button"
            onClick={onReset}
            aria-label={`${label}: use the design`}
            className="shrink-0 p-1 text-ground-muted transition-colors duration-300 hover:text-ground-accent focus:outline-none focus-visible:text-ground-accent"
          >
            <RotateCcw size={14} strokeWidth={1.25} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </AdminField>
  );
}
