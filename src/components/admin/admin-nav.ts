import {
  BarChart3,
  Boxes,
  Compass,
  FileText,
  Gift,
  House,
  LayoutGrid,
  LayoutList,
  Library,
  MapPin,
  Megaphone,
  Package,
  PackagePlus,
  Receipt,
  Search,
  Send,
  Settings,
  Sparkles,
  Store,
  Tag,
  BadgePercent,
  Users,
  Wallet,
  type LucideIcon,
  Mail,
} from "lucide-react";

/**
 * The Desk's information architecture — one table for the desktop rail, the
 * phone menu, the phone tab bar, the section tabs and the jump search, so no
 * two of them can ever disagree about where something lives
 * (prompts/admin-redesign-stage-6.md).
 *
 * Grouped by the job an admin is doing, named in plain words, each with a
 * one-line description. **No route moved**: every `href` is the URL it always
 * was, so bookmarks, emails and the in-code references keep working. Several
 * old rail rows now live as tabs inside one entry (Points + Credits are
 * "Loyalty"; Collections, Categories and Scent families are one entry), which
 * is what `tabs` and `match` express.
 *
 * Regrouped 2026-12-15 (prompts/admin-people-and-benefits.md, Stage 1): one
 * People entry (customers, invitations, the newsletter list) and one Benefits
 * group (sale prices, bundles, codes, loyalty). The old words — subscribers,
 * welcome offers, discount codes, grant — stay in `keywords` for jump search.
 */

export interface AdminTab {
  label: string;
  href: string;
  /** Extra path prefixes that light this tab (sub-pages that are not under `href`). */
  match?: readonly string[];
}

export interface AdminNavEntry {
  key: string;
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  /** Every path prefix this entry owns. Defaults to `[href]`. */
  match?: readonly string[];
  /** Shown as a tab row above the page while inside this entry. */
  tabs?: readonly AdminTab[];
  /** Extra words the jump search should find this entry by. */
  keywords?: string;
}

export interface AdminNavGroup {
  key: string;
  /** `null` for the ungrouped Today row. */
  label: string | null;
  entries: readonly AdminNavEntry[];
}

export const ADMIN_NAV: readonly AdminNavGroup[] = [
  {
    key: "today",
    label: null,
    entries: [
      {
        key: "today",
        label: "Today",
        description: "What needs you now, and the last 30 days",
        href: "/admin",
        icon: House,
        keywords: "dashboard home overview",
      },
    ],
  },
  {
    key: "sell",
    label: "Sell",
    entries: [
      {
        key: "orders",
        label: "Orders",
        description: "Open, prepare, ship, refund",
        href: "/admin/orders",
        icon: Receipt,
        keywords: "fulfil ship refund manual order",
      },
    ],
  },
  {
    key: "people",
    label: "People",
    entries: [
      {
        key: "people",
        label: "People",
        description: "Customers, accounts, invitations and the newsletter list",
        href: "/admin/customers",
        icon: Users,
        match: ["/admin/customers", "/admin/newsletter"],
        tabs: [
          { label: "Everyone", href: "/admin/customers" },
          { label: "Invitations", href: "/admin/customers/invitations" },
          { label: "Newsletter list", href: "/admin/newsletter" },
        ],
        keywords:
          "customers clients invite invitation walk-in guest subscribers newsletter inner circle list",
      },
    ],
  },
  {
    key: "benefits",
    label: "Benefits",
    entries: [
      {
        key: "benefits-overview",
        label: "Overview",
        description: "What customers get today, and what combines at checkout",
        href: "/admin/benefits",
        icon: LayoutGrid,
        keywords: "benefits discounts stacking combine together overview",
      },
      {
        key: "welcome",
        label: "Welcome gift",
        description: "What new people get, and the popup that promises it",
        href: "/admin/benefits/welcome",
        icon: Gift,
        keywords: "welcome offer signup sign-up popup offer popup first order gift",
      },
      {
        key: "sales",
        label: "Sale prices",
        description: "Lower prices on bottles, shown on the card",
        href: "/admin/promotions",
        icon: BadgePercent,
        keywords: "promotions promotion sale price reduction",
      },
      {
        key: "bundles",
        label: "Bundles",
        description: "Buy X, get Y — applied in the bag automatically",
        href: "/admin/offers",
        icon: PackagePlus,
        keywords: "offers offer buy get free bundle",
      },
      {
        key: "codes",
        label: "Codes",
        description: "Public codes and private codes given to people",
        href: "/admin/discounts",
        icon: Tag,
        keywords: "discount codes voucher coupon private grant welcome code",
      },
      {
        key: "loyalty",
        label: "Loyalty",
        description: "Points and Discovery credits",
        href: "/admin/rewards",
        icon: Sparkles,
        match: ["/admin/rewards", "/admin/credits"],
        tabs: [
          { label: "Points", href: "/admin/rewards" },
          { label: "Discovery credits", href: "/admin/credits" },
        ],
        keywords: "rewards points credits balance",
      },
    ],
  },
  {
    key: "marketing",
    label: "Marketing",
    entries: [
      {
        key: "campaigns",
        label: "Email campaigns",
        description: "Write, test, schedule, see who got it",
        href: "/admin/campaigns",
        icon: Send,
        keywords: "email letter newsletter send",
      },
    ],
  },
  {
    key: "catalogue",
    label: "Catalogue",
    entries: [
      {
        key: "products",
        label: "Products",
        description: "Fragrances, sets, prices, photos",
        href: "/admin/products",
        icon: Package,
        keywords: "perfume fragrance price sku",
      },
      {
        key: "collections",
        label: "Collections",
        description: "The ranges — Signature, Noir, Gemstone…",
        href: "/admin/collections",
        icon: Library,
        keywords: "collection range shelf",
      },
      {
        key: "categories",
        label: "Categories",
        description: "The shelves — Fragrances, Body Care, Sets",
        href: "/admin/categories",
        icon: LayoutGrid,
        match: ["/admin/categories"],
        keywords: "category shelf",
      },
      {
        key: "scent-families",
        label: "Scent families",
        description: "Oriental, Floral, Fresh, Woody, Gourmand",
        href: "/admin/categories/scent-families",
        icon: Sparkles,
        keywords: "scent family profile oriental floral fresh woody gourmand",
      },
      {
        key: "stock",
        label: "Stock",
        description: "Quantities, deliveries and stock history",
        href: "/admin/inventory",
        icon: Boxes,
        tabs: [
          { label: "Quantities", href: "/admin/inventory" },
          { label: "Receive a delivery", href: "/admin/inventory/receive" },
          { label: "History", href: "/admin/inventory/history" },
        ],
        keywords: "inventory quantity low stock movement delivery shipment receive restock",
      },
    ],
  },
  {
    key: "website",
    label: "Website",
    entries: [
      {
        key: "landing",
        label: "Home page",
        description: "Hero, bands and their order",
        href: "/admin/content/landing",
        icon: LayoutList,
        keywords: "landing hero",
      },
      {
        key: "announcements",
        label: "Announcement bar",
        description: "The line at the top of every page, and the pop-up's look",
        href: "/admin/announcements",
        icon: Megaphone,
        keywords: "banner marquee announcement popup",
      },
      {
        key: "story",
        label: "Story pages",
        description: "Heritage, craft, ingredients, about, journal",
        href: "/admin/content/world",
        icon: FileText,
        match: [
          "/admin/content/world",
          "/admin/content/heritage",
          "/admin/content/craftsmanship",
          "/admin/content/ingredients",
          "/admin/content/about",
          "/admin/journal",
        ],
        tabs: [
          { label: "Overview", href: "/admin/content/world" },
          { label: "Heritage", href: "/admin/content/heritage" },
          { label: "Craftsmanship", href: "/admin/content/craftsmanship" },
          { label: "Ingredients", href: "/admin/content/ingredients" },
          { label: "About", href: "/admin/content/about" },
          { label: "Journal", href: "/admin/journal" },
          { label: "Testimonials", href: "/admin/content/world/testimonials" },
        ],
        keywords: "world of khem heritage craftsmanship ingredients about journal articles testimonials",
      },
      {
        key: "shop-pages",
        label: "Shop pages",
        description: "Best Sellers, All collections, New arrivals",
        href: "/admin/shop-pages",
        icon: Store,
        keywords: "best sellers bestsellers all collections new arrivals merchandising pages",
      },
      {
        key: "navigation",
        label: "Menu & footer",
        description: "The site's navigation links",
        href: "/admin/navigation",
        icon: Compass,
        keywords: "navigation nav menu footer links",
      },
      {
        key: "emails",
        label: "Emails",
        description: "The photograph in each letter the house sends",
        href: "/admin/content/emails",
        icon: Mail,
        keywords: "email letter banner photo picture image order confirmation welcome invitation newsletter test",
      },
      {
        key: "stockists",
        label: "Stockists",
        description: "Boutiques and partners",
        href: "/admin/stockists",
        icon: MapPin,
        keywords: "stores boutiques map",
      },
    ],
  },
  {
    key: "money",
    label: "Money & reports",
    entries: [
      {
        key: "sales-profit",
        label: "Sales & profit",
        description: "Revenue, margins, items sold",
        href: "/admin/sales",
        icon: BarChart3,
        match: ["/admin/sales", "/admin/analytics"],
        tabs: [
          { label: "Overview", href: "/admin/sales" },
          { label: "Trend", href: "/admin/analytics" },
          { label: "Items sold", href: "/admin/sales/items" },
        ],
        keywords: "analytics revenue profit margin items sold ledger",
      },
      {
        key: "finance",
        label: "Finance",
        description: "Expenses, targets, monthly reports",
        href: "/admin/finance",
        icon: Wallet,
        tabs: [
          { label: "Overview", href: "/admin/finance" },
          {
            label: "Expenses",
            href: "/admin/finance/expenses",
            match: ["/admin/finance/recurring", "/admin/finance/categories"],
          },
          { label: "Targets", href: "/admin/finance/targets" },
          { label: "Reports", href: "/admin/finance/reports" },
        ],
        keywords: "expenses targets reports money",
      },
      {
        key: "search",
        label: "Site search",
        description: "What visitors look for",
        href: "/admin/search",
        icon: Search,
        keywords: "queries visitors search terms",
      },
    ],
  },
  {
    key: "system",
    label: null,
    entries: [
      {
        key: "settings",
        label: "Settings",
        description: "Delivery, store details, marketing defaults",
        href: "/admin/settings",
        icon: Settings,
        keywords: "delivery shipping store configuration",
      },
    ],
  },
];

/** Every entry, flattened, in menu order. */
export const ADMIN_ENTRIES: readonly AdminNavEntry[] = ADMIN_NAV.flatMap(
  (group) => group.entries,
);

/** True when `path` (locale-stripped) is `prefix` or below it. */
function under(path: string, prefix: string): boolean {
  if (prefix === "/admin") return path === "/admin";
  return path === prefix || path.startsWith(`${prefix}/`);
}

/**
 * The entry a (locale-stripped) path belongs to: the longest matching prefix
 * over every entry, so `/admin/categories/scent-families` is Collections &
 * categories and `/admin/content` (the old hub) falls to Story pages.
 */
export function activeEntry(path: string): AdminNavEntry | null {
  let best: { entry: AdminNavEntry; length: number } | null = null;

  for (const entry of ADMIN_ENTRIES) {
    for (const prefix of [...(entry.match ?? [entry.href]), ...(entry.tabs ?? []).flatMap((tab) => [tab.href, ...(tab.match ?? [])])]) {
      if (under(path, prefix) && (!best || prefix.length > best.length)) {
        best = { entry, length: prefix.length };
      }
    }
  }

  if (best) return best.entry;
  // The old Content hub has no row of its own; it opens onto the story pages.
  if (under(path, "/admin/content")) {
    return ADMIN_ENTRIES.find((entry) => entry.key === "story") ?? null;
  }
  return null;
}

/** The tab of `entry` the path is on: longest match wins. */
export function activeTab(entry: AdminNavEntry, path: string): AdminTab | null {
  let best: { tab: AdminTab; length: number } | null = null;
  for (const tab of entry.tabs ?? []) {
    for (const prefix of [tab.href, ...(tab.match ?? [])]) {
      if (under(path, prefix) && (!best || prefix.length > best.length)) {
        best = { tab, length: prefix.length };
      }
    }
  }
  return best?.tab ?? null;
}

/** The group key of an entry. */
export function groupOf(entry: AdminNavEntry | null): string | null {
  if (!entry) return null;
  return ADMIN_NAV.find((group) => group.entries.includes(entry))?.key ?? null;
}

/** An order number as the house writes it, e.g. `KHEM-2026-1192`. */
export const ORDER_NUMBER = /^khem-\d{4}-\d+$/i;
