"use client";

/**
 * Create or edit a product.
 *
 * The one screen where the schema's shape is genuinely visible to a person, so
 * the grouping does the explaining: identity, then editorial copy, then the
 * fragrance pyramid, then commerce. A single flat column of twenty inputs would
 * be the same fields and a much worse tool.
 *
 * Two rules the storefront depends on and this form has to make legible:
 *
 * - **Concentration or format, never neither.** A fragrance has a strength; a
 *   hair mist has a format line. The database enforces it
 *   (`product_strength_or_format`); the hint under the field says which one to
 *   fill in for what.
 * - **Notes are ordered.** The card grids render `topNotes[1]`, so the list
 *   editor never sorts on the editor's behalf.
 *
 * Price is typed in EGP and converted to piastres inside `schemas/admin.ts` —
 * this component never multiplies by 100, which is what keeps a rounding
 * difference from appearing between what was typed and what was stored.
 */

import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";

import { createProduct, saveProductImages, updateProduct } from "@/src/actions/admin/catalog";
import {
  AdminButton,
  AdminInput,
  AdminNotice,
  AdminResultNotice,
  AdminSelect,
  AdminStringList,
  AdminTextarea,
  AdminToggle,
} from "@/src/components/admin/fields";
import Link from "@/src/components/admin/AdminLink";
import ProductImageEditor, {
  type ProductImageDraftRow,
} from "@/src/components/admin/ProductImageEditor";

import { localizePath, type Locale } from "@/src/lib/i18n/config";
import { generateProductSku } from "@/src/lib/admin/sku";
import {
  PRODUCT_TYPE_LABELS,
  PRODUCT_TYPE_VALUES,
  typeHasContents,
  typeIsScented,
  typeTakesVolume,
  isScentItem,
  type ProductType,
} from "@/src/lib/product-types";
import { useUnsavedGuard } from "@/src/hooks/useUnsavedGuard";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import { useDictionary } from "@/src/providers/i18n-provider";
import type { AdminActionResult } from "@/src/schemas/admin";
import { saveProductImagesSchema } from "@/src/schemas/admin";
import type { AdminCollection, AdminProduct } from "@/src/schemas/db/admin";
import { SCENT_PROFILE_SLUGS } from "@/src/lib/scent-profiles";

/**
 * What the object is, in the order an editor is most likely to want.
 *
 * Blank first, and it stays a real choice rather than a placeholder: the
 * catalogue predates this column, so an existing fragrance opens with no type
 * and must be able to be saved that way. `typeTakesVolume(null)` reads a blank
 * as "measured in millilitres", which is what every product written before today
 * actually is.
 */
const PRODUCT_TYPE_OPTIONS = [
  { value: "", label: "Not stated" },
  ...PRODUCT_TYPE_VALUES.map((value) => ({
    value,
    label: PRODUCT_TYPE_LABELS[value],
  })),
] as const;


const CONCENTRATION_OPTIONS = [
  { value: "", label: "None — this is not a fragrance" },
  { value: "PARFUM", label: "Parfum" },
  { value: "EXTRAIT_DE_PARFUM", label: "Extrait de Parfum" },
  { value: "EAU_DE_PARFUM", label: "Eau de Parfum" },
  { value: "ATTAR_OIL", label: "Attar Oil" },
] as const;

const TAG_OPTIONS = [
  { value: "NEW_ARRIVAL", label: "New arrival", hint: "Appears on /new-arrival." },
] as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/** Piastres back to the EGP string the input shows. */
function toEgpString(priceInCents: number): string {
  return (priceInCents / 100).toFixed(2);
}

/** A spare empty row, so a fresh product does not start with no way to type. */
function withSpare(values: string[]): string[] {
  return values.length > 0 ? values : [""];
}

export default function ProductForm({
  product,
  collections,
  locale,
  scentProfileSlugs = [],
  embedded = false,
}: {
  /** `null` when creating. */
  product: AdminProduct | null;
  collections: readonly AdminCollection[];
  locale: Locale;
  scentProfileSlugs?: readonly string[];
  /**
   * On the tabbed product page (Stage 8.2) the page-wide Save bar saves this
   * form with the gallery and the story editor, so its own button is hidden.
   */
  embedded?: boolean;
}) {
  const router = useRouter();
  const dictionary = useDictionary();
  const isEdit = product !== null;

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [subtitle, setSubtitle] = useState(product?.subtitle ?? "");
  // Arabic twins (Stage 8.2, prompts/admin-catalogue-redesign.md).
  const [subtitleAr, setSubtitleAr] = useState(product?.subtitle_ar ?? "");
  const [formatAr, setFormatAr] = useState(product?.format_ar ?? "");
  const [badgeAr, setBadgeAr] = useState(product?.badge_ar ?? "");
  const [includesAr, setIncludesAr] = useState<string[]>(product?.includes_ar ?? []);
  const [topNotesAr, setTopNotesAr] = useState<string[]>(withSpare(product?.topNotes_ar ?? []));
  const [heartNotesAr, setHeartNotesAr] = useState<string[]>(withSpare(product?.heartNotes_ar ?? []));
  const [baseNotesAr, setBaseNotesAr] = useState<string[]>(withSpare(product?.baseNotes_ar ?? []));
  const [description, setDescription] = useState(product?.description ?? "");
  const [descriptionAr, setDescriptionAr] = useState(product?.description_ar ?? "");
  const [story, setStory] = useState(product?.story ?? "");
  const [storyAr, setStoryAr] = useState(product?.story_ar ?? "");
  const [collectionSlug, setCollectionSlug] = useState(
    product?.collectionSlug ?? collections[0]?.slug ?? "",
  );
  const [selectedScentProfiles, setSelectedScentProfiles] = useState<string[]>([...scentProfileSlugs]);
  const [productType, setProductTypeState] = useState<string>(
    product?.productType ?? "",
  );
  const [concentration, setConcentration] = useState<string>(product?.concentration ?? "");
  const [format, setFormat] = useState(product?.format ?? "");
  const [includes, setIncludes] = useState<string[]>(product?.includes ?? []);
  const [badge, setBadge] = useState(product?.badge ?? "");
  const [tags, setTags] = useState<string[]>(product?.tags ?? []);
  const [topNotes, setTopNotes] = useState<string[]>(withSpare(product?.topNotes ?? []));
  const [heartNotes, setHeartNotes] = useState<string[]>(withSpare(product?.heartNotes ?? []));
  const [baseNotes, setBaseNotes] = useState<string[]>(withSpare(product?.baseNotes ?? []));
  const [volumeMl, setVolumeMl] = useState(String(product?.volumeMl ?? ""));
  const [priceEgp, setPriceEgp] = useState(
    product ? toEgpString(product.priceInCents) : "",
  );
  /*
   * Blank when the desk has never stated one, and blank is a real answer.
   *
   * `?? ""` rather than a zero: the ledger reads a missing cost as unknown and
   * prints "Cost unavailable", which is honest, whereas a zero would report the
   * next sale of this bottle as pure profit.
   */
  const [costEgp, setCostEgp] = useState(
    product?.costInCents != null ? toEgpString(product.costInCents) : "",
  );
  const [sku, setSku] = useState(product?.sku ?? "");
  const [skuTouched, setSkuTouched] = useState(isEdit);
  const [skuAutoGenerated, setSkuAutoGenerated] = useState(false);
  const [isBestseller, setIsBestseller] = useState(product?.isBestseller ?? false);
  const [excludeFromShopping, setExcludeFromShopping] = useState(
    product?.excludeFromShopping ?? false,
  );
  const [sortOrder, setSortOrder] = useState(String(product?.sortOrder ?? 0));
  const [initialInventoryOnline, setInitialInventoryOnline] = useState("0");
  const [galleryRows, setGalleryRows] = useState<ProductImageDraftRow[]>([]);
  const [galleryErrors, setGalleryErrors] = useState<Record<string, string>>({});
  const [galleryMessage, setGalleryMessage] = useState<string | undefined>();
  const onGalleryChange = useCallback((rows: ProductImageDraftRow[]) => {
    setGalleryRows(rows);
    setGalleryErrors({});
    setGalleryMessage(undefined);
  }, []);

  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  const collectionOptions = collections.map((collection) => ({
    value: collection.slug,
    label: `${collection.name} — ${collection.kind.toLowerCase()}`,
  }));

  /*
   * What this type of object has, restated from `src/lib/product-types.ts` so
   * the form and `checkProductRules` in `schemas/admin.ts` cannot disagree about
   * which fields apply. The schema is what refuses a save; these decide what is
   * worth asking for in the first place.
   */
  const asType = (productType === "" ? null : productType) as ProductType | null;
  const selectedCollection = collections.find((collection) => collection.slug === collectionSlug);
  const scentEligible = isScentItem({ productType: asType, collectionKind: selectedCollection?.kind ?? null });
  const takesVolume = typeTakesVolume(asType);
  const isScented = typeIsScented(asType);
  const hasContents = typeHasContents(asType);

  function rebuildSkuIfUntouched(
    next: {
      name?: string;
      collectionSlug?: string;
      volumeMl?: string;
      volumeVisible?: boolean;
    } = {},
  ) {
    if (isEdit || skuTouched) return;

    const generated = generateProductSku({
      collectionSlug: next.collectionSlug ?? collectionSlug,
      name: next.name ?? name,
      volumeMl: next.volumeMl ?? volumeMl,
      volumeVisible: next.volumeVisible ?? takesVolume,
    });
    setSku(generated);
    setSkuAutoGenerated(generated.length > 0);
  }

  function regenerateSkuFromName() {
    if (!isEdit) return;
    const generated = generateProductSku({
      collectionSlug,
      name,
      volumeMl,
      volumeVisible: takesVolume,
    });
    if (generated && generated !== sku) setSku(generated);
  }

  /**
   * Change the type, and empty what the new type does not have.
   *
   * Clearing here rather than only on the server is what keeps the screen
   * honest: a hidden input still holding "100 ML" from before the type changed
   * would be a value the editor cannot see, cannot correct, and would not expect
   * to be discarded. The schema clears the same fields again on the way in —
   * this is the courtesy, that is the guarantee.
   */
  function setProductType(next: string) {
    setProductTypeState(next);

    const nextType = (next === "" ? null : next) as ProductType | null;
    const nextTakesVolume = typeTakesVolume(nextType);

    if (!nextTakesVolume) setVolumeMl("");
    rebuildSkuIfUntouched({
      volumeMl: nextTakesVolume ? volumeMl : "",
      volumeVisible: nextTakesVolume,
    });

    if (!typeIsScented(nextType)) {
      setConcentration("");
      setTopNotes([""]);
      setHeartNotes([""]);
      setBaseNotes([""]);
      setTopNotesAr([""]);
      setHeartNotesAr([""]);
      setBaseNotesAr([""]);
    }
    if (!typeHasContents(nextType)) {
      setIncludes([]);
      setIncludesAr([]);
    }
    if (!isScentItem({ productType: nextType, collectionKind: selectedCollection?.kind ?? null })) setSelectedScentProfiles([]);
  }

  function toggleTag(tag: string) {
    setTags((current) =>
      current.includes(tag) ? current.filter((value) => value !== tag) : [...current, tag],
    );
  }

  /*
   * Hoisted out of `submit()` so it can be compared as well as posted. This one
   * object is both what the action receives and what `useUnsavedGuard` watches
   * — which is what makes "has this been edited?" impossible to get wrong: a
   * field that reaches the server necessarily reaches the comparison too.
   */
  const payload = {
    slug,
    name,
    subtitle,
    subtitle_ar: subtitleAr,
    format_ar: formatAr,
    badge_ar: badgeAr,
    includes_ar: includesAr,
    topNotes_ar: topNotesAr,
    heartNotes_ar: heartNotesAr,
    baseNotes_ar: baseNotesAr,
    description,
    description_ar: descriptionAr,
    story,
    story_ar: storyAr,
    productType,
    concentration,
    format,
    includes,
    badge,
    tags,
    topNotes,
    heartNotes,
    baseNotes,
    volumeMl,
    priceEgp,
    costEgp,
    sku,
    isBestseller,
    excludeFromShopping,
    collectionSlug,
    scentProfiles: scentEligible ? selectedScentProfiles : [],
    sortOrder,
    initialInventoryOnline,
  };

  const { toast } = useAdminToast();

  const { markSaved } = useUnsavedGuard({
    payload: isEdit
      ? payload
      : { ...payload, galleryRows, skuAutoGenerated },
    save: () => persist(),
    pending: isPending,
  });

  /** Saves and reports whether it worked. Awaited by the leave-page dialog. */
  async function persist(): Promise<boolean> {
    setResult(null);

    let imagesToSave: ProductImageDraftRow[] = [];
    if (!isEdit && galleryRows.length > 0) {
      imagesToSave = galleryRows.map((row, index) => ({
        ...row,
        isPrimary: galleryRows.some((image) => image.isPrimary)
          ? row.isPrimary
          : index === 0,
      }));

      const galleryValidation = saveProductImagesSchema.safeParse({
        productSlug: "draft-product",
        images: imagesToSave,
      });
      if (!galleryValidation.success) {
        const nextErrors: Record<string, string> = {};
        let nextMessage: string | undefined;
        for (const issue of galleryValidation.error.issues) {
          const path = issue.path.join(".");
          if (/^images\.\d+\.(url|alt)$/.test(path)) {
            nextErrors[path] = issue.message;
          } else {
            nextMessage ??= issue.message;
          }
        }
        setGalleryErrors(nextErrors);
        setGalleryMessage(nextMessage);
        return false;
      }
    }

    if (!isEdit) {
      const initialErrors: Record<string, string> = {};
      if (!/^(0|[1-9]\d*)$/.test(initialInventoryOnline)) {
        initialErrors.initialInventoryOnline = dictionary.adminInventory.quantityNonNegative;
      }
      if (Object.keys(initialErrors).length > 0) {
        setResult({
          ok: false,
          message: "Some fields need attention.",
          fieldErrors: initialErrors,
        });
        return false;
      }
    }

    const outcome = isEdit
      ? await updateProduct(payload)
      : await createProduct({ ...payload, skuAutoGenerated });
    /*
     * Successes leave, failures stay. A receipt has done its job the moment it
     * is read; a refusal names a field and has to be acted on, so it keeps its
     * place above the form. See `admin-toast-provider.tsx`.
     */
    if (outcome.ok) toast(outcome.message);
    setResult(outcome.ok ? null : outcome);

    if (!outcome.ok) return false;

    let gallerySaveFailed = false;
    if (!isEdit && imagesToSave.length > 0) {
      try {
        const galleryOutcome = await saveProductImages({
          productSlug: outcome.slug,
          images: imagesToSave,
        });
        gallerySaveFailed = !galleryOutcome.ok;
      } catch (error) {
        console.error(`[admin] gallery save threw after product create (${outcome.slug})`, error);
        gallerySaveFailed = true;
      }
    }

    // The form now matches the row, so leaving is no longer losing anything.
    markSaved();

    if (!isEdit) {
      const editPath = localizePath(locale, `/admin/products/${outcome.slug}`);
      router.push(
        gallerySaveFailed ? `${editPath}?gallery=save-failed` : editPath,
      );
      return true;
    }

    router.refresh();
    return true;
  }

  function submit() {
    /*
     * The callback stays `async` and awaits: React 19 keeps `isPending` true for
     * the life of an async transition, and a synchronous callback that merely
     * *starts* the promise would drop the flag immediately — the save button
     * would stop saying "Saving" the instant it was pressed.
     */
    startTransition(async () => {
      await persist();
    });
  }

  /** Margin from the two figures on screen, for the Price & stock card. */
  const priceValue = Number(priceEgp);
  const costValue = Number(costEgp);
  const marginLabel =
    costEgp.trim() !== "" && priceValue > 0 && Number.isFinite(costValue)
      ? `${Math.round(((priceValue - costValue) / priceValue) * 100)}%`
      : "—";

  /*
   * Layout (Stage 8.6, prompts/admin-catalogue-redesign.md): titled cards with
   * compact fields, every English text beside its Arabic twin. Each card
   * carries `data-tab`, so on the product page only the active tab's cards
   * show (ProductEditor); on New product every card shows, in order. Same
   * fields, same state, same save — only the arrangement changed.
   */
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="product-form space-y-4"
    >
      <AdminResultNotice result={result} />

      {collections.length === 0 ? (
        <AdminNotice tone="error">
          There are no collections yet. A product must belong to one — create a
          collection first.
        </AdminNotice>
      ) : null}

      {/* ── Essentials ─────────────────────────────────── */}
      <EditorCard tab="essentials" title="Identity" hint="What it is called, and where it is sold.">
        <div className="grid gap-3 sm:grid-cols-2">
          <AdminInput
            id="name"
            label="Name"
            required
            value={name}
            error={fieldErrors.name}
            onChange={(value) => {
              setName(value);
              if (!slugTouched) setSlug(slugify(value));
              rebuildSkuIfUntouched({ name: value });
            }}
          />
          <AdminInput
            id="slug"
            label="Web address"
            required
            value={slug}
            readOnly={isEdit}
            error={fieldErrors.slug}
            hint={isEdit ? "Fixed — saved bags point at it." : "Becomes /perfume/<this>. It cannot change later."}
            onChange={(value) => {
              setSlugTouched(true);
              setSlug(value);
            }}
          />
          <AdminSelect
            id="collectionSlug"
            label="Collection"
            required
            value={collectionSlug}
            options={collectionOptions}
            error={fieldErrors.collectionSlug}
            onChange={(value) => {
              setCollectionSlug(value);
              const nextCollection = collections.find((collection) => collection.slug === value);
              if (!isScentItem({ productType: asType, collectionKind: nextCollection?.kind ?? null })) setSelectedScentProfiles([]);
              rebuildSkuIfUntouched({ collectionSlug: value });
            }}
          />
          <AdminSelect
            id="productType"
            label="Type"
            value={productType}
            options={PRODUCT_TYPE_OPTIONS}
            error={fieldErrors.productType}
            hint="Perfumes and mists state a volume; sets and gifts list their contents."
            onChange={setProductType}
          />
        </div>
      </EditorCard>

      <EditorCard tab="essentials" title="Price & stock" hint="What it sells for, what it costs the house, and how many are left.">
        <div className="grid gap-3 sm:grid-cols-3">
          <AdminInput
            id="priceEgp"
            label="Price (EGP)"
            required
            type="number"
            step="0.01"
            min={0}
            value={priceEgp}
            error={fieldErrors.priceEgp}
            onChange={setPriceEgp}
          />
          <AdminInput
            id="costEgp"
            label="Cost (EGP)"
            type="number"
            step="0.01"
            min={0}
            value={costEgp}
            error={fieldErrors.costEgp}
            hint={costEgp.trim() === "" ? "Not set — Finance can't show profit." : "Never shown to customers."}
            onChange={setCostEgp}
          />
          <div>
            <span className="label">Margin</span>
            <p className={`flex h-[38px] items-center rounded-[var(--radius-sm)] border border-dashed border-ground-border px-3 text-[14px] tabular-nums ${marginLabel === "—" ? "text-ground-subtle" : "text-success"}`}>
              {marginLabel}
            </p>
          </div>
          {takesVolume ? (
            <AdminInput
              id="volumeMl"
              label="Volume (ml)"
              required
              type="number"
              min={1}
              value={volumeMl}
              error={fieldErrors.volumeMl}
              onChange={(value) => {
                setVolumeMl(value);
                rebuildSkuIfUntouched({ volumeMl: value });
              }}
            />
          ) : null}
          <div>
            <AdminInput
              id="sku"
              label="SKU"
              required
              value={sku}
              error={fieldErrors.sku}
              onChange={(value) => {
                setSkuTouched(true);
                setSkuAutoGenerated(false);
                setSku(value);
              }}
            />
            {isEdit ? (
              <button
                type="button"
                onClick={regenerateSkuFromName}
                className="mt-1.5 cursor-pointer bg-transparent p-0 text-[11px] text-ground-accent underline-offset-4 hover:underline"
              >
                {dictionary.adminProduct.regenerateSku}
              </button>
            ) : null}
            {isEdit && sku !== product.sku ? (
              <p className="mt-1 text-[11px] leading-relaxed text-warning">{dictionary.adminProduct.skuChangedWarning}</p>
            ) : null}
          </div>
          <div>
            {product ? (
              <>
                <span className="label">In stock</span>
                <p className="flex h-[38px] items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-dashed border-ground-border px-3 text-[14px] tabular-nums text-ground">
                  {product.inventoryOnline}
                  <Link href={localizePath(locale, `/admin/inventory/${product.slug}`)} className="text-[11px] text-ground-accent">
                    History
                  </Link>
                </p>
                <Link href={localizePath(locale, "/admin/inventory")} className="mt-1.5 inline-block text-[11px] text-ground-accent">
                  Add or correct stock →
                </Link>
              </>
            ) : (
              <AdminInput
                id="initialInventoryOnline"
                label={dictionary.adminInventory.initialStock}
                type="number"
                min={0}
                step="1"
                value={initialInventoryOnline}
                error={fieldErrors.initialInventoryOnline}
                hint="Recorded as the first line in stock history."
                onChange={setInitialInventoryOnline}
              />
            )}
          </div>
        </div>
      </EditorCard>

      {/* ── Words · EN / AR ────────────────────────────── */}
      <EditorCard tab="words" title="Words customers read" hint="Each English text beside its Arabic. An empty Arabic box means the Arabic shop shows the English.">
        <PairRow title="Subtitle" note="The gold line under the name">
          <AdminInput id="subtitle" label="English" value={subtitle} error={fieldErrors.subtitle} onChange={setSubtitle} />
          <ArabicInput id="subtitle_ar" label="العربية" value={subtitleAr} english={subtitle} error={fieldErrors.subtitle_ar} onChange={setSubtitleAr} />
        </PairRow>
        <PairRow title="Description" note="Under the name on cards and the product page" required>
          <AdminTextarea id="description" label="English" required rows={3} value={description} error={fieldErrors.description} onChange={setDescription} />
          <ArabicTextarea id="description_ar" label="العربية" rows={3} value={descriptionAr} english={description} error={fieldErrors.description_ar} onChange={setDescriptionAr} />
        </PairRow>
        <PairRow title="Story" note="The editorial passage on the product page">
          <AdminTextarea id="story" label="English" rows={5} value={story} error={fieldErrors.story} onChange={setStory} />
          <ArabicTextarea id="story_ar" label="العربية" rows={5} value={storyAr} english={story} error={fieldErrors.story_ar} onChange={setStoryAr} />
        </PairRow>
        <PairRow title="Format line" note={isScented ? 'For non-fragrances: "Hair Mist", "6 × 3 ML Vials"' : "Required for this type — stands where a concentration would"} required={!isScented}>
          <AdminInput id="format" label="English" required={!isScented} value={format} error={fieldErrors.format} onChange={setFormat} />
          <ArabicInput id="format_ar" label="العربية" value={formatAr} english={format} error={fieldErrors.format_ar} onChange={setFormatAr} />
        </PairRow>
        <PairRow title="Badge" note='Short label on the card, e.g. "Most loved"'>
          <AdminInput id="badge" label="English" value={badge} error={fieldErrors.badge} onChange={setBadge} />
          <ArabicInput id="badge_ar" label="العربية" value={badgeAr} english={badge} error={fieldErrors.badge_ar} onChange={setBadgeAr} />
        </PairRow>
        {hasContents ? (
          <PairRow title="Set contents" note="One line per item in the set, same order in both languages">
            <AdminStringList label="English" values={includes} onChange={setIncludes} error={fieldErrors.includes} placeholder="Onyx Night — 3 ML" addLabel="Add item" />
            <div dir="rtl">
              <AdminStringList label="العربية" values={includesAr} onChange={setIncludesAr} error={fieldErrors.includes_ar} placeholder="نور — ٣ مل" addLabel="Add item" />
            </div>
          </PairRow>
        ) : null}
      </EditorCard>

      {/* ── Scent ──────────────────────────────────────── */}
      {isScented || scentEligible ? (
        <EditorCard tab="scent" title="Character" hint="How it is classified on the shop's scent pages.">
          <div className="grid gap-3 sm:grid-cols-2">
            {isScented ? (
              <AdminSelect
                id="concentration"
                label="Concentration"
                value={concentration}
                options={CONCENTRATION_OPTIONS}
                error={fieldErrors.concentration}
                onChange={setConcentration}
              />
            ) : null}
            {scentEligible ? (
              <fieldset>
                <legend className="label">Scent families</legend>
                <div className="flex flex-wrap gap-1.5">
                  {SCENT_PROFILE_SLUGS.map((profile) => {
                    const active = selectedScentProfiles.includes(profile);
                    return (
                      <button
                        key={profile}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedScentProfiles((current) => (active ? current.filter((value) => value !== profile) : [...current, profile]))}
                        className={`h-[38px] cursor-pointer rounded-full border px-3.5 text-[12px] capitalize transition-colors ${
                          active ? "border-gold/60 bg-gold/10 text-ground-accent" : "border-ground-border bg-transparent text-ground-muted hover:border-gold/30 hover:text-ground"
                        }`}
                      >
                        {profile.toLowerCase()}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}
          </div>
        </EditorCard>
      ) : null}

      {isScented ? (
        <EditorCard tab="scent" title="Notes pyramid" hint="Top notes open the scent, heart notes carry it, base notes stay. The cards print the second top note.">
          <div className="grid gap-4 lg:grid-cols-3">
            {[
              { key: "top", title: "Top", en: topNotes, setEn: setTopNotes, enError: fieldErrors.topNotes, ar: topNotesAr, setAr: setTopNotesAr, arError: fieldErrors.topNotes_ar, place: "Bergamot", placeAr: "البرغموت" },
              { key: "heart", title: "Heart", en: heartNotes, setEn: setHeartNotes, enError: fieldErrors.heartNotes, ar: heartNotesAr, setAr: setHeartNotesAr, arError: fieldErrors.heartNotes_ar, place: "Damask Rose", placeAr: "الورد الدمشقي" },
              { key: "base", title: "Base", en: baseNotes, setEn: setBaseNotes, enError: fieldErrors.baseNotes, ar: baseNotesAr, setAr: setBaseNotesAr, arError: fieldErrors.baseNotes_ar, place: "Oud", placeAr: "العود" },
            ].map((tier) => (
              <div key={tier.key} className="space-y-3 rounded-lg border border-ground-border bg-ground-bg/50 p-3">
                <p className="font-heading text-[11px] uppercase tracking-[0.2em] text-ground-accent">{tier.title}</p>
                <AdminStringList label="English" values={tier.en} onChange={tier.setEn} error={tier.enError} placeholder={tier.place} addLabel="Add note" />
                <div dir="rtl">
                  <AdminStringList label="العربية" values={tier.ar} onChange={tier.setAr} error={tier.arError} placeholder={tier.placeAr} addLabel="Add note" />
                </div>
              </div>
            ))}
          </div>
        </EditorCard>
      ) : null}

      {/* ── Visibility ─────────────────────────────────── */}
      <EditorCard tab="visibility" title="On the shop" hint="Where it appears and in what order. Archiving is below and takes effect at once.">
        <div className="grid gap-2">
          {TAG_OPTIONS.map((option) => (
            <AdminToggle
              key={option.value}
              id={`tag-${option.value}`}
              label={option.label}
              description={option.hint}
              checked={tags.includes(option.value)}
              onChange={() => toggleTag(option.value)}
            />
          ))}
          <AdminToggle
            id="isBestseller"
            label="Bestseller"
            description="Fills any empty place in Best Sellers (chosen from the last 90 days of sales)."
            checked={isBestseller}
            onChange={setIsBestseller}
          />
          <AdminToggle
            id="excludeFromShopping"
            label="Hide from Google Shopping"
            description="Leaves it out of the Google product feed. The shop itself is unchanged."
            checked={excludeFromShopping}
            onChange={setExcludeFromShopping}
          />
        </div>
        <div className="max-w-[12rem]">
          <AdminInput
            id="sortOrder"
            label="Order in its collection"
            type="number"
            min={0}
            value={sortOrder}
            error={fieldErrors.sortOrder}
            hint="Lower comes first."
            onChange={setSortOrder}
          />
        </div>
      </EditorCard>

      {!isEdit ? (
        <EditorCard tab="photos" title="Photos" hint="The primary photo is what every card shows; the order is the order on the product page.">
          <ProductImageEditor
            images={[]}
            productName={name}
            draft
            onChange={onGalleryChange}
            validationErrors={galleryErrors}
            validationMessage={galleryMessage}
          />
        </EditorCard>
      ) : null}

      <div className={embedded ? "hidden" : "flex gap-3 pt-2"}>
        <AdminButton type="submit" disabled={isPending || collections.length === 0}>
          {isPending ? "Saving…" : isEdit ? "Save product" : "Create product"}
        </AdminButton>
      </div>
    </form>
  );
}

/**
 * A titled card (Stage 8.6). `tab` decides which product tab shows it.
 */
export function EditorCard({
  tab,
  title,
  hint,
  children,
}: {
  tab: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section data-tab={tab} className="space-y-4 rounded-xl border border-ground-border bg-stone/40 p-4 sm:p-5">
      <header>
        <h3 className="font-heading text-[13px] uppercase tracking-[0.16em] text-ground">{title}</h3>
        {hint ? <p className="mt-1 text-[12px] leading-relaxed text-ground-muted">{hint}</p> : null}
      </header>
      {children}
    </section>
  );
}

/** One text with its English and Arabic side by side (Stage 8.6). */
function PairRow({
  title,
  note,
  required = false,
  children,
}: {
  title: string;
  note?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-ground-border pt-4 first:border-t-0 first:pt-0">
      <p className="mb-2 text-[13px] text-ground">
        {title}
        {required ? <span className="text-danger"> *</span> : null}
        {note ? <span className="ms-2 text-[12px] text-ground-muted">{note}</span> : null}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </div>
  );
}

/**
 * An Arabic twin field: right-to-left, and flagged when the English beside it
 * has words but the Arabic is still empty (the shop then shows the English).
 */
function ArabicInput({
  id,
  label,
  value,
  english,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  english: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const missing = english.trim() !== "" && value.trim() === "";
  return (
    <div dir="rtl">
      <AdminInput
        id={id}
        label={label}
        value={value}
        error={error}
        hint={missing ? "Missing — the Arabic shop shows the English until this is written." : undefined}
        onChange={onChange}
      />
    </div>
  );
}

function ArabicTextarea({
  id,
  label,
  value,
  english,
  error,
  rows,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  english: string;
  error?: string;
  rows: number;
  onChange: (value: string) => void;
}) {
  const missing = english.trim() !== "" && value.trim() === "";
  return (
    <div dir="rtl">
      <AdminTextarea
        id={id}
        label={label}
        rows={rows}
        value={value}
        error={error}
        hint={missing ? "Missing — the Arabic shop shows the English until this is written." : undefined}
        onChange={onChange}
      />
    </div>
  );
}
