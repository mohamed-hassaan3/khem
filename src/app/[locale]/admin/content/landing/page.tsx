import { AdminPageHeader } from "@/src/components/admin/AdminTable";
import ContentBackLink from "@/src/components/admin/ContentBackLink";
import ContentRowsEditor from "@/src/components/admin/ContentRowsEditor";
import HeroForm from "@/src/components/admin/HeroForm";
import NewArrivalForm from "@/src/components/admin/NewArrivalForm";
import type { CopyDefaults } from "@/src/components/admin/home/copy-config";
import HomeSectionsList from "@/src/components/admin/home/HomeSectionsList";
import HomeStylePicker from "@/src/components/admin/home/HomeStylePicker";
import SectionCopyForm from "@/src/components/admin/home/SectionCopyFields";
import {
  STEP_CARD,
  STEP_LEDE,
  STEP_NUMBER,
  STEP_TITLE,
} from "@/src/components/admin/home/ui";
import {
  createCraftPillar,
  deleteCraftPillar,
  updateCraftPillar,
} from "@/src/actions/admin/content";
import { requireAdmin } from "@/src/lib/admin/auth";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { ar } from "@/src/lib/i18n/dictionaries/ar";
import { en } from "@/src/lib/i18n/dictionaries/en";
import {
  HOME_STYLE_LABELS,
  HOME_STYLES,
  SECTION_COPY_FIELDS,
  SECTION_REGISTRY,
  homeStyleSlug,
  type HomeStyle,
  type LandingSectionKey,
} from "@/src/lib/landing-sections";
import { listAdminProducts } from "@/src/services/admin/catalog";
import { getAdminHero, listAdminCraftPillars } from "@/src/services/admin/content";
import { getAdminSettings } from "@/src/services/admin/settings";
import { getLandingSections } from "@/src/services/content";
import { getHomeStyle } from "@/src/services/settings";

export const dynamic = "force-dynamic";

/**
 * The house wording for every editable field, in both languages — what the
 * storefront prints while a field is empty, and so what the editor shows as
 * its placeholder.
 */
function copyDefaults(key: LandingSectionKey): CopyDefaults {
  const pair = (pick: (dict: typeof en) => string) => ({ en: pick(en), ar: pick(ar) });

  switch (key) {
    case "hero":
      return { eyebrow: pair((d) => d.home.editorial.heroEyebrow) };
    case "collections":
      return {
        eyebrow: pair((d) => d.home.collections.eyebrow),
        heading: pair((d) => d.home.collections.heading),
      };
    case "essences":
      return {
        eyebrow: pair((d) => d.home.essences.eyebrow),
        heading: pair((d) => d.home.essences.heading),
      };
    case "story":
      return {
        eyebrow: pair((d) => d.home.story.eyebrow),
        heading: pair((d) => `${d.home.story.headingLine1} ${d.home.story.headingLine2}`),
        body1: pair((d) => d.home.story.body1),
        body2: pair((d) => d.home.story.body2),
        ctaLabel: pair((d) => d.home.story.cta),
        imageAlt: pair((d) => d.home.story.imageAlt),
      };
    case "craft":
      return {
        eyebrow: pair((d) => d.home.craft.eyebrow),
        heading: pair((d) => d.home.craft.heading),
        intro: pair((d) => d.home.craft.lede),
      };
    case "featured":
      return {
        eyebrow: pair((d) => d.home.featured.eyebrow),
        title: { en: "", ar: "Same as the English title" },
        description: { en: "", ar: "Same as the English paragraph" },
        ctaLabel: { en: "", ar: "Same as the English button" },
      };
    case "ingredients":
      return {
        eyebrow: pair((d) => d.home.ingredients.eyebrow),
        heading: pair((d) => d.home.ingredients.heading),
      };
    case "journal":
      return {
        eyebrow: pair((d) => d.home.journal.eyebrow),
        heading: pair((d) => d.home.journal.heading),
      };
    case "newsletter":
      return {
        eyebrow: pair((d) => d.home.newsletter.eyebrow),
        heading: pair((d) => d.home.newsletter.heading),
        intro: pair((d) => d.home.newsletter.lede),
      };
    default:
      return {};
  }
}

function Step({
  number,
  title,
  lede,
  id,
  children,
  flush = false,
}: {
  number: number;
  title: string;
  lede: React.ReactNode;
  id: string;
  children: React.ReactNode;
  /** The sections list runs edge to edge under its header. */
  flush?: boolean;
}) {
  return (
    <section aria-labelledby={id} className={STEP_CARD}>
      <header className="flex items-start gap-3.5 px-5 pt-5.5 pb-4.5 sm:px-6">
        <span className={STEP_NUMBER} aria-hidden="true">
          {number}
        </span>
        <div className="min-w-0">
          <h2 id={id} className={STEP_TITLE}>
            <span className="sr-only">Step {number}: </span>
            {title}
          </h2>
          <p className={STEP_LEDE}>{lede}</p>
        </div>
      </header>
      <div className={flush ? "" : "px-5 pb-6 sm:px-6"}>{children}</div>
    </section>
  );
}

export default async function AdminLandingContentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await requireAdmin();

  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";
  const path = (to: string) => localizePath(activeLocale, to);

  const [hero, pillars, sections, settings, products, liveStyle] = await Promise.all([
    getAdminHero(),
    listAdminCraftPillars(),
    getLandingSections(),
    getAdminSettings(),
    listAdminProducts(),
    getHomeStyle(),
  ]);

  const featurable = products
    .filter((product: { isArchived: boolean }) => !product.isArchived)
    .map((product: { slug: string; name: string }) => ({
      slug: product.slug,
      name: product.name,
    }));

  const byKey = new Map(sections.map((section) => [section.key, section]));
  const heroRow = byKey.get("hero");
  const showMedia = heroRow?.settings.showMedia !== false;

  const previewHrefs = Object.fromEntries(
    HOME_STYLES.map((style) => [style, path(`/home-preview/${homeStyleSlug(style)}`)]),
  ) as Record<HomeStyle, string>;

  /* ── What "Live now" says ─────────────────────────────── */

  const firstScreen = !hero
    ? "Not set up"
    : !showMedia
      ? "Text only"
      : hero.mediaType === "VIDEO"
        ? hero.videoUrl
          ? "Video"
          : "Text only"
        : hero.slides.length === 0
          ? "Text only"
          : hero.slides.length === 1
            ? "1 image"
            : `${hero.slides.length} images`;
  const shownCount = sections.filter((section) => section.isEnabled).length;

  /* ── Each section's editor, opened from its row ───────── */

  const sourceHrefs: Partial<Record<LandingSectionKey, string>> = {};
  for (const section of sections) {
    const href = SECTION_REGISTRY[section.key].sourceHref;
    if (href) sourceHrefs[section.key] = path(href);
  }

  const copyForm = (
    key: LandingSectionKey,
    extra?: { withImage?: "story" | "backdrop" },
  ) => (
    <SectionCopyForm
      sectionKey={key}
      fields={SECTION_COPY_FIELDS[key]}
      copy={byKey.get(key)?.copy ?? {}}
      defaults={copyDefaults(key)}
      withImage={extra?.withImage}
    />
  );

  const editors: Partial<Record<LandingSectionKey, React.ReactNode>> = {
    collections: copyForm("collections", { withImage: "backdrop" }),
    essences: copyForm("essences", { withImage: "backdrop" }),
    story: copyForm("story", { withImage: "story" }),
    craft: (
      <>
        {copyForm("craft", { withImage: "backdrop" })}
        <div className="border-t border-ground-border pt-6">
          <h3 className="mb-1 text-[13px] font-semibold text-ground">The four pillars</h3>
          <p className="mb-4 text-[12px] text-ground-muted">
            The number is written in Western digits in both languages.
          </p>
          <ContentRowsEditor
            rows={pillars}
            headingField="title"
            entityLabel="pillar"
            emptyMessage="No pillars yet. The section stays hidden until one is added."
            onCreate={createCraftPillar}
            onUpdate={updateCraftPillar}
            onDelete={deleteCraftPillar}
            fields={[
              { name: "number", label: "Number", hint: "01, 02 …" },
              { name: "title", label: "Title" },
              { name: "title_ar", label: "Title — Arabic", isTranslation: true },
              { name: "description", label: "Description", kind: "textarea" },
              {
                name: "description_ar",
                label: "Description — Arabic",
                kind: "textarea",
                isTranslation: true,
              },
            ]}
          />
        </div>
      </>
    ),
    featured: (
      <>
        <NewArrivalForm
          settings={byKey.get("featured")?.settings ?? {}}
          featuredProductSlug={settings?.featuredProductSlug ?? null}
          products={featurable}
        />
        <div className="border-t border-ground-border pt-6">
          <h3 className="mb-4 text-[13px] font-semibold text-ground">Arabic wording</h3>
          <SectionCopyForm
            sectionKey="featured"
            fields={SECTION_COPY_FIELDS.featured}
            copy={byKey.get("featured")?.copy ?? {}}
            defaults={copyDefaults("featured")}
            languages="ar"
            saveLabel="Save Arabic wording"
            note="The Arabic page shows these in place of the English label, title, paragraph and button above. Empty keeps showing the English."
          />
        </div>
      </>
    ),
    ingredients: copyForm("ingredients", { withImage: "backdrop" }),
    journal: copyForm("journal", { withImage: "backdrop" }),
    newsletter: copyForm("newsletter", { withImage: "backdrop" }),
  };

  return (
    <>
      <ContentBackLink href={path("/admin/content")} label="Content" />

      <AdminPageHeader
        title="Home page"
        description="Three steps: pick how the page looks, set the first screen, then choose which sections show and in what order. Each part saves on its own and goes live straight away."
        action={
          <a
            href={path("/")}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-10 items-center rounded-md border border-ground-border bg-ivory px-4 text-[13px] text-ground no-underline transition-colors duration-300 hover:border-gold/50"
          >
            Open home page ↗
          </a>
        }
      />

      {/* Phone and tablet: the "Live now" summary as two pills. */}
      <div className="mb-5 flex flex-wrap gap-2 text-[12px] xl:hidden">
        <span className="rounded-full border border-ground-border bg-stone px-3 py-1.5">
          Live: <strong>{HOME_STYLE_LABELS[liveStyle]}</strong>
        </span>
        <span className="rounded-full border border-ground-border bg-stone px-3 py-1.5">
          {shownCount} of {sections.length} sections shown
        </span>
      </div>

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-6">
          <Step
            number={1}
            id="step-style"
            title="Page style"
            lede="How the home page looks. Both styles show the same content from steps 2 and 3, so switching never loses anything."
          >
            <HomeStylePicker live={liveStyle} previewHrefs={previewHrefs} />
          </Step>

          <Step
            number={2}
            id="step-hero"
            title="First screen"
            lede="What visitors see before they scroll. In Classic it fills the screen; in Gallery the first image fills the screen behind the headline."
          >
            {hero ? (
              <HeroForm
                hero={hero}
                showMedia={showMedia}
                copy={heroRow?.copy ?? {}}
                copyDefaults={copyDefaults("hero")}
              />
            ) : (
              <p className="rounded-md border border-ground-border bg-ivory px-4 py-3 text-[13px] leading-relaxed text-ground-muted">
                The first-screen settings could not be read. Apply the database
                migrations (<code>npm run db:migrate</code>) and reload.
              </p>
            )}
          </Step>

          <Step
            number={3}
            id="step-sections"
            title="Sections"
            flush
            lede={
              <>
                Top to bottom, as visitors scroll. Use the arrows to move a
                section, the switch to show or hide it, and{" "}
                <strong className="text-ground">Edit</strong> to change its
                wording. The items inside come from the page named under each one.
              </>
            }
          >
            <HomeSectionsList
              sections={sections}
              editors={editors}
              sourceHrefs={sourceHrefs}
            />
          </Step>
        </div>

        {/* Wide screens: what is live, and the page's shape at a glance. */}
        <aside aria-label="Summary" className="sticky top-24 hidden space-y-4 xl:block">
          <div className="rounded-xl border border-ground-border bg-ivory p-5">
            <p className="text-[11px] uppercase tracking-[0.14em] text-ground-muted">Live now</p>
            <dl className="mt-3.5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-[13px]">
              <dt className="text-ground-muted">Style</dt>
              <dd className="m-0 font-semibold text-ground">{HOME_STYLE_LABELS[liveStyle]}</dd>
              <dt className="text-ground-muted">First screen</dt>
              <dd className="m-0 font-semibold text-ground">{firstScreen}</dd>
              <dt className="text-ground-muted">Sections</dt>
              <dd className="m-0 font-semibold text-ground">
                {shownCount} of {sections.length} shown
              </dd>
            </dl>
          </div>

          <div className="rounded-xl border border-ground-border bg-ivory p-5">
            <p className="mb-3.5 text-[11px] uppercase tracking-[0.14em] text-ground-muted">
              Page outline
            </p>
            <ol className="m-0 flex list-none flex-col gap-1 p-0 text-[12px]">
              {sections.map((section) => (
                <li
                  key={section.key}
                  className={`flex items-center rounded px-2.5 ${
                    section.key === "hero"
                      ? "h-10 bg-ink text-ivory"
                      : section.isEnabled
                        ? "h-5.5 bg-sand text-ground"
                        : "h-5.5 border border-dashed border-dim text-ground-subtle line-through"
                  }`}
                >
                  {SECTION_REGISTRY[section.key].name}
                  {section.isEnabled ? null : <span className="sr-only"> (hidden)</span>}
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-ground-border bg-ivory p-5 text-[12px] leading-relaxed text-ground-muted">
            <p className="mb-2 text-[13px] font-semibold text-ground">Good to know</p>
            Hiding a section only takes it off the page — its content stays and
            comes back when you show it again. The Arabic page follows the same
            order and style.
          </div>
        </aside>
      </div>
    </>
  );
}
