/**
 * English dictionary — the reference locale.
 *
 * This file defines the `Dictionary` shape. Every other locale is typed
 * against it, so adding a key here is a compile error everywhere else until
 * it is translated.
 *
 * Scope is UI chrome and page-level editorial copy that lives in JSX. The
 * long-form records in Postgres (testimonials, timeline, craft steps,
 * ingredient detail, legal documents, products) are NOT translated here ,
 * they stay English for both locales until that content layer moves to a CMS.
 */

import type { ProductType } from "@/src/lib/product-types";
import type { CollectionKind, Concentration } from "@/src/types/catalog";

export const en = {
  adminInventory: {
    initialStock: "Initial stock",
    initialStockHelper: "Initial stock is recorded in Stock History as the first movement. To add more later, use Inventory.",
    online: "Stock",
    addStock: "Add stock",
    quantityToAdd: "Quantity to add",
    correctStock: "Correct stock",
    saveCorrection: "Save correction",
    quantityWhole: "Enter a whole number.",
    quantityPositive: "Enter a positive whole number.",
    quantityNonNegative: "Enter zero or a positive whole number.",
    saved: "Stock movement recorded.",
    failed: "Stock could not be updated. Please try again.",
  },
  adminProduct: {
    newDescription: "Photographs are optional here and can be added or changed later from the product page.",
    gallerySaveFailed: "Product created, but the photographs could not be saved. Add them here.",
    regenerateSku: "Regenerate from name",
    skuChangedWarning: "Changing the SKU affects future sales reporting. Past sales-ledger entries keep the SKU recorded at sale.",
  },
  common: {
    readMore: "Read More",
    discover: "Discover",
    explore: "Explore",
    shopNow: "Shop Now",
    viewAll: "View All",
    learnMore: "Learn More",
    back: "Back",
    close: "Close",
    loading: "Loading",
    comingSoon: "Coming Soon...",
    minRead: "{minutes} min read",
  },

  nav: {
    collections: "Collections",
    worldOfKhem: "World of KHEM",
    stockists: "Stockists",
    menu: "Menu",
    discover: "Discover",
    boutique: "Boutique",
    featured: "Featured",
    quickAccess: "Quick Access",
    newArrival: "New Arrival",
    ourCollections: "Our Collections",
    search: "Search",
    cart: "Shopping bag",
    /** Accessible label for the bag link once it holds something. */
    cartCount: "Shopping bag, {count} items",
    cartCountOne: "Shopping bag, 1 item",
    account: "Account",
    /** Accessible label for the avatar button once a session exists. */
    accountMenu: "Account menu",
    /** The account menu's destination for every customer. */
    dashboard: "Dashboard",
    /** Drawn only for a session the server confirms is an administrator. */
    adminDashboard: "Admin Dashboard",
    signIn: "Sign In",
    signOut: "Sign Out",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    /** Phone header on a product page: the chevron back to its collection. */
    back: "Back to {name}",
    /** The checkout's task header. */
    checkoutLabel: "Checkout",
    backToBag: "Back to your bag",
    secure: "Secure",
    featuredProduct: "NOIR",
    featuredCollectionAlt: "Signature Collection",
    fromTheJournal: "From the Journal",
    journalLabel: "Journal",
    featuredArticleTitle: "The Alchemy of Ancient Egyptian Perfumery",
    featuredArticleAlt: "Heritage",
    /*
     * The "Our Collections" column, in the order it is printed: the whole shelf
     * first, then the three fragrance chapters, the five olfactive cuts, and the
     * two non-perfume ranges. New Arrival and the sets sit in Quick Access
     * instead — a way of buying is not a chapter of the library.
     */
    collectionItems: {
      allProducts: {
        label: "All Products",
        desc: "The World of KHEM, Revealed",
      },
      signature: {
        label: "Signature Collection",
        desc: "Timeless expressions of Egyptian heritage",
      },
      gemstone: {
        label: "Gemstone Collection",
        desc: "Mineral light made wearable",
      },
      noir: {
        label: "Noir Collection",
        desc: "A darker, more exclusive chapter",
      },
      oriental: {
        label: "Oriental",
        desc: "Where Mystery Becomes Scent",
      },
      floral: {
        label: "Floral",
        desc: "Where Petals Hold Their Secrets",
      },
      fresh: {
        label: "Fresh",
        desc: "A Breath of Timeless Clarity",
      },
      woody: {
        label: "Woody",
        desc: "Where Earth Meets Eternity",
      },
      gourmand: {
        label: "Gourmand",
        desc: "An Indulgence Worth Remembering",
      },
      allFragrances: {
        label: "All Fragrances",
        desc: "The complete KHEM fragrance collection",
      },
      allScentProfiles: {
        label: "All Scent Profiles",
        desc: "The five families, side by side",
      },
      bodyCare: {
        label: "All Body Care",
        desc: "Rituals for the skin",
      },
      bodyMist: {
        label: "Body Mist",
        desc: "The accords, worn closer and lighter",
      },
      hairMist: {
        label: "Hair Mist",
        desc: "The accords, carried in the hair",
      },
    },
    /*
     * The label of the one collection *group* — a disclosure in the menu, not a
     * destination, so it has no `desc` and no path and cannot be a
     * `collectionItems` entry.
     */
    collectionGroups: {
      fragrances: "Fragrances",
      scentProfiles: "Scent Profiles",
      bodyCare: "Body Care",
    },
    /** "All {name}" — the first row of a category disclosure without one. */
    allOf: "All {name}",
    worldItems: {
      heritage: { label: "Our Heritage" },
      craftsmanship: { label: "Craftsmanship" },
      ingredients: { label: "Ingredients" },
      journal: { label: "Journal" },
      about: { label: "About KHEM" },
    },
    /*
     * Quick Access, in the order it is printed — the ways in. The newest work
     * first, then the two set categories, which are ways of buying rather than
     * chapters of the library, and Best Sellers, which crosses every collection
     * at once. See `src/constants/navigation-pages.ts` for why Key Ingredients
     * is no longer among them, and why All Products moved up into Our
     * Collections.
     */
    quickAccessItems: {
      newArrival: "New Arrival",
      discoverySets: "Discovery Sets",
      giftSets: "Gift Sets",
      bestSellers: "Best Sellers",
    },
  },

  footer: {
    brandBlurb:
      "A luxury Egyptian fragrance house that transforms history, mythology, and ancient craftsmanship into timeless modern scents.",
    collections: "Collections",
    worldOfKhem: "The World of KHEM",
    myAccount: "My Account",
    // The New Cairo flagship is not open yet (owner, 2026-12-12).
    boutique: "Boutique · Opening Soon",
    boutiqueAddress: "New Cairo\nCairo, Egypt",
    rights: "© {year} KHEM Fragrance House. All rights reserved.",
    craftedIn: "Crafted with reverence in Cairo",
    logoAlt: "KHEM Perfumes — Essence of Heritage",
    /*
     * The Collections column is no longer listed here: it is rendered from the
     * same `collections` / `quickAccess` tables the Nav uses, so the two
     * surfaces cannot drift apart. What remains is copy the Footer alone prints.
     */
    links: {
      theJournal: "The Journal",
      stockists: "Stockists",
      contact: "Contact",
      myAccount: "My Account",
      myOrders: "My Orders",
      trackOrder: "Track Order",
      returns: "Returns & Exchanges",
      privacyPolicy: "Privacy Policy",
      termsConditions: "Terms & Conditions",
      cookiePolicy: "Cookie Policy",
    },
  },

  home: {
    meta: {
      title: "KHEM Perfumes | Luxury Egyptian Perfumes",
      description:
        "Discover KHEM Perfumes, a luxury Egyptian fragrance house inspired by Ancient Egypt. Explore premium Eau de Parfum collections crafted with timeless elegance.",
    },
    hero: {
      tagline: "Essence of Heritage",
      exploreCollections: "Explore Collections",
      /** The hero's second way in: the AI scent search. */
      findScent: "Find your scent",
      ourStory: "Our Story",
      scroll: "Scroll",
      /*
       * The campaign hero's chrome, used only when the house has configured
       * one. `slide` names each progress segment for a screen reader ,
       * "Show slide 2 of 5" — because the segments are real buttons, not
       * decoration, and a hero whose only heading is switched off would
       * otherwise ship a page with an unlabelled control on it.
       */
      region: "Featured campaign",
      slide: "Show slide {index} of {total}",
      /*
       * The one control that is not a slide. Its name changes with its state
       * rather than staying "Play/pause" — a screen reader announces what
       * pressing it will do, not what it is.
       */
      pause: "Pause slideshow",
      play: "Resume slideshow",
      /** Read by assistive technology in place of the film itself. */
      video: "KHEM campaign film",
    },
    collections: {
      eyebrow: "Our Collections",
      heading: "Worlds of Scent",
      ordinal: "Collection {ordinal}",
      /** Under each collection in the phone rail. */
      pieces: "{count} pieces",
      piecesOne: "1 piece",
      /** Short "see all" link on the phone band headers. */
      all: "All",
      /** The scent-family chips under the collections. */
      byScent: "Shop by scent",
      /* Names the slider's scroll region and its two pointer controls. */
      sliderLabel: "Our collections",
      previous: "Previous collection",
      next: "Next collection",
    },
    essences: {
      /* Names the rail's scroll region and its two pointer controls. */
      sliderLabel: "Best sellers",
      previous: "Previous fragrance",
      next: "Next fragrance",
      eyebrow: "Most Loved",
      heading: "Best Sellers",
      viewAll: "View All",
      empty: "New fragrances are being prepared. Please return shortly.",
    },
    story: {
      eyebrow: "Our Heritage",
      headingLine1: "Born from the",
      headingLine2: "Cradle of Civilization",
      body1:
        "KHEM takes its name from the ancient Egyptian word for black earth — the fertile soil of the Nile delta that gave birth to one of history's greatest civilizations. In this spirit, we transform the sacred ingredients, architectural forms, and mythological symbols of Ancient Egypt into modern luxury fragrances.",
      body2:
        "Every fragrance is a meditation on memory — a bridge between the timeless and the contemporary, the sacred and the sensual.",
      cta: "Discover Our Story",
      imageAlt: "Ancient Egyptian relief carvings in warm low light",
    },
    craft: {
      eyebrow: "The Craft",
      heading: "Mastery in Every Drop",
      lede: "From natural oils sourced in Grasse to a bottle finished by hand in Cairo, every detail is considered.",
      cta: "Learn More",
    },
    featured: {
      eyebrow: "New Arrival",
      cta: "Discover {name}",
    },
    ingredients: {
      eyebrow: "The Ingredients",
      heading: "Nature's Finest",
      viewAll: "View All Ingredients",
      from: "From {origin}",
    },
    journal: {
      sliderLabel: "From the journal",
      previous: "Previous article",
      next: "Next article",
      eyebrow: "The KHEM Journal",
      heading: "Stories of Scent",
      cta: "Read the Journal",
    },
    newsletter: {
      eyebrow: "Private Access",
      heading: "Join the Inner Circle",
      lede: "Receive exclusive previews of new fragrances, early access to each release, and intimate stories from the KHEM atelier.",
    },
    /**
     * The Editorial style's own defaults (prompts/home-page-style-switch.md).
     * Each is the fallback for a field the desk can type over in
     * Content → Home page; Classic does not print them.
     */
    editorial: {
      heroEyebrow: "Maison de Parfum · Cairo",
      heroLede:
        "Luxury Egyptian perfumes, composed from five thousand years of ritual and the rarest materials of the Nile.",
      discover: "Discover",
      read: "Read",
    },
    /** The Gallery style's own words (prompts/home-page-gallery-style.md). */
    gallery: {
      rail: "Sections",
      allCollections: "All Collections",
      findBoutique: "Our Stockists",
      voices: "Voices",
    },
  },

  collections: {
    /*
     * The campaign line under a collection hero. Two forms because "1 pieces"
     * is a bug the interpolation cannot hide, and Arabic needs the singular for
     * a different reason than English does.
     */
    campaign: "{count} pieces at a reduced price.",
    campaignOne: "One piece at a reduced price.",
    meta: {
      title: "Collections",
      description:
        "The complete KHEM catalogue — browse by collection: Signature, Noir, and Gemstone alongside body care, discovery sets, and gift sets.",
      ogTitle: "Collections | The Complete KHEM Library",
      ogDescription:
        "Browse everything KHEM makes in one place — three fragrance collections, body care, and sets.",
    },
    all: {
      name: "The Complete Library",
      description:
        "Every piece the house makes, in one place — fragrance, body care, and the sets composed for giving.",
    },
    home: "Home",
    countLabel: "{count} Fragrances",
    /** The overview lists more than fragrances, so it counts neutrally. */
    countLabelAll: "{count} Pieces",
    /** Accessible name for the one filter row — the facet chips. */
    filterLabel: "Filter the catalogue",
    /*
     * Keyed by `ProductFacet` (`src/lib/facets.ts`) — kebab-case because the
     * key is also the `?facet=` value, and one spelling for both is one fewer
     * mapping to keep in step. Declared in chip order, which `FACET_ORDER`
     * owns; this object only supplies the words.
     */
    /*
     * The two merchandising cuts, and only those.
     *
     * The seven collection labels that used to sit here are gone: the chips in
     * between these two are `"Category"` rows now, and their names come from
     * the rows themselves in both languages — so a category created in the
     * dashboard is a chip immediately, and one renamed is renamed everywhere.
     * See `facetVocabulary()` in `src/lib/facets.ts`.
     */
    facets: {
      "new-arrivals": "New Arrival",
      "best-sellers": "Best Sellers",
    },
    /*
     * The state line above the grid on `/collections`. Both the filter and the
     * sort can be arrived at rather than chosen — a shared `?facet=` URL, a sort
     * left set from earlier in the visit — so the page says what it is showing
     * instead of leaving a two-thirds shorter catalogue unexplained.
     */
    activeState: {
      filteredBy: "Filtered by {name}",
      sortedBy: "Sorted by {name}",
      clear: "Clear",
    },
    /*
     * The merchandising cut that has a page of its own — see
     * `MERCH_PAGE_FACETS` in `src/lib/facets.ts`. Keyed by facet, like
     * `facets` above, and carrying what a `Collection` row would have supplied
     * for a seeded collection: a name, a description, and the alt text of a
     * hero it has no column to store.
     */
    merchPages: {
      "best-sellers": {
        name: "Best Sellers",
        description:
          "The pieces the house cannot keep on the shelf — chosen by our customers rather than by us, and drawn from every collection we make.",
        bannerAlt: "Black marble lit from one side, veined with pale gold",
        meta: {
          title: "Best Sellers",
          description:
            "The most sought-after KHEM pieces, across every collection — fragrance, body care, and the sets composed for giving.",
          ogTitle: "Best Sellers | KHEM",
          ogDescription:
            "What our customers reach for most, drawn from every KHEM collection.",
        },
      },
    },
    /*
     * The five scent-profile pages — see `src/lib/scent-profiles.ts`. Keyed by
     * slug, and carrying what a `Collection` row would have supplied: a name, a
     * description, and the alt text of a hero it has no column to store.
     *
     * This is the *fallback*. `"ScentProfile"` is seeded with the same copy and
     * is what the pages render when the database is reachable, so an editor can
     * rewrite a profile's story without a deploy.
     */
    /*
     * The product-type pages — `/collections/body-mist`, `/collections/hair-mist`.
     *
     * A type is what the object *is*, where the range above is where it is
     * sold; `src/lib/product-types.ts` explains why that distinction is a typed
     * column and not a second collection. The banner is inherited from the
     * parent range, so a new type needs copy here and nothing else.
     */
    productTypes: {
      bodyMist: {
        name: "Body Mist",
        description:
          "The Signature accords, made to be worn closer and lighter. A fine mist for the skin that can be worn alone through the day or layered beneath the eau de parfum it shares its heart with.",
        meta: {
          title: "Body Mist",
          description:
            "KHEM body mists in the four Signature accords: Onyx Night, Sunlit Citrine, Ivory Temple and Silk Serenity. Light enough to wear alone, made to layer beneath the fragrance they share a heart with.",
          ogTitle: "Body Mist | KHEM",
          ogDescription:
            "The Signature accords, worn closer and lighter on the skin.",
        },
      },
      hairMist: {
        name: "Hair Mist",
        description:
          "The KHEM accords, made for the hair. Lighter than the perfume, a hair mist moves when you move and leaves the scent where you have been.",
        meta: {
          title: "Hair Mist",
          description:
            "KHEM hair mists in the four Signature accords. Worn alone or over their matching eau de parfum.",
          ogTitle: "Hair Mist | KHEM",
          ogDescription:
            "The KHEM accords, carried in the hair.",
        },
      },
    },
    scentProfiles: {
      oriental: {
        name: "Oriental",
        description:
          "A world of warmth, depth, and intrigue. Oriental fragrances unfold through rich resins, precious woods, spices, amber, and sensual musks—creating an alluring trail where ancient elegance meets modern sophistication",
        bannerAlt: "A carved temple relief of offering bearers with their vessels",
        meta: {
          title: "Oriental Fragrances",
          description:
            "KHEM compositions built on resin, amber and incense — the warm, long-staying register the house was founded on.",
          ogTitle: "Oriental | KHEM",
          ogDescription:
            "Resin, amber and incense. The warmest register in the KHEM library.",
        },
      },
      floral: {
        name: "Floral",
        description:
          "An expression of beauty in bloom. Floral fragrances reveal layers of rose, jasmine, iris, orange blossom, and delicate petals, moving from luminous freshness to deep, captivating elegance",
        bannerAlt: "A single crocus in bloom against deep shadow",
        meta: {
          title: "Floral Fragrances",
          description:
            "KHEM compositions built on jasmine, rose and orange blossom — petals treated as material, and given shadow enough to stay serious.",
          ogTitle: "Floral | KHEM",
          ogDescription:
            "Jasmine picked before dawn, rose distilled the day it is cut.",
        },
      },
      fresh: {
        name: "Fresh",
        description:
          "Light, vibrant, and effortlessly refined. Fresh fragrances awaken the senses with citrus, aromatic herbs, aquatic notes, and crisp green accords—capturing the feeling of open air, sunlit landscapes, and renewed energy",
        bannerAlt: "Turquoise surf breaking over pale sand, seen from above",
        meta: {
          title: "Fresh Fragrances",
          description:
            "KHEM compositions built on citrus, sea air and green stems — light on the skin, and built over something that holds.",
          ogTitle: "Fresh | KHEM",
          ogDescription:
            "Citrus peel, sea air and cut green stems. Light, but never thin.",
        },
      },
      woody: {
        name: "Woody",
        description:
          "Rooted in nature, shaped by time. Woody fragrances reveal the character of cedar, sandalwood, vetiver, oud, and earthy woods, creating a refined composition of warmth, strength, and quiet sophistication",
        bannerAlt: "Low sunlight through a stand of pines",
        meta: {
          title: "Woody Fragrances",
          description:
            "KHEM compositions built on oud, sandalwood and cedar — the materials that decide how a perfume behaves in its last hour.",
          ogTitle: "Woody | KHEM",
          ogDescription:
            "Oud, sandalwood and cedar. The bones of a KHEM composition.",
        },
      },
      gourmand: {
        name: "Gourmand",
        description:
          "A celebration of irresistible richness. Gourmand fragrances transform notes of vanilla, caramel, cocoa, praline, honey, and warm spices into sophisticated compositions that evoke pleasure, comfort, and unforgettable desire",
        bannerAlt: "A glass of honey beside blossom and dried fruit in low light",
        meta: {
          title: "Gourmand Fragrances",
          description:
            "KHEM compositions built on honey, vanilla and dried fruit — appetite rather than dessert, worn close to the skin.",
          ogTitle: "Gourmand | KHEM",
          ogDescription:
            "Honey, vanilla and dried fruit, kept dry and kept adult.",
        },
      },
    },
    sortBy: "Sort:",
    /** The toolbar's count, under the chips. */
    resultCount: "{count} results",
    resultCountOne: "1 result",
    /** "Show more" progress under the grid. */
    showing: "Showing {shown} of {total}",
    showMore: "Show more",
    sortOptions: {
      featured: "Featured",
      priceAsc: "Price: Low to High",
      priceDesc: "Price: High to Low",
    },
    tabAll: "All",
    /** Accessible name of the add-to-bag control overlaid on each card. */
    addToBag: "Add {name} to bag",
    /** The same control when the product has no stock left. */
    soldOut: "{name} is sold out",
    empty: "New fragrances are being prepared. Please return shortly.",
    /*
     * Product card v2 (`prompts/pdp-materials-story.md`, Stage C). The turn
     * button's accessible names, the short visible "Add" on the desktop pill,
     * and the two fixed lines on the card's back.
     */
    card: {
      turn: "Turn the card of {name}",
      add: "Add",
      families: "Scent families",
      naturalOils: "Natural oils · Grasse",
    },
  },

  about: {
    meta: {
      title: "About",
      description:
        "KHEM was founded in Cairo in 2025 to create extraordinary fragrances from extraordinary ingredients, inspired by the civilization that gave the world perfume.",
      ogTitle: "About KHEM | A House of Ancient Futures",
      ogDescription:
        "The founder, the mission, and the vision behind KHEM — a luxury Egyptian fragrance house bridging five millennia of perfumery and the modern world.",
    },
    hero: {
      eyebrow: "About KHEM",
      headingLine1: "A House of",
      headingLine2: "Ancient Futures",
      lede: "KHEM was founded in Cairo in 2025 with a single mission: to create the world's most extraordinary fragrances using the most extraordinary ingredients, inspired by the most extraordinary civilization in human history.",
      primary: "Our Story",
      secondary: "Shop Collections",
      foundedLabel: "Founded",
      foundedValue: "Cairo, Egypt · 2025",
      taglineLabel: "Tagline",
      taglineValue: "Essence of Heritage",
      imageAlt:
        "A KHEM flacon of Kyphi on a black marble plinth, beneath a carved stone arch lit in gold",
    },
    /** Decorative ribbon under the hero. Hidden from assistive technology. */
    marquee: [
      "Kemet",
      "The Black Land",
      "Essence of Heritage",
      "Crafted in Cairo",
      "Modern Egyptian Luxury",
    ],
    name: {
      eyebrow: "The Name",
      word: "Kemet",
      subtitle: "The Land of Black Earth",
      lead: "KHEM takes its name from Kemet, the ancient Egyptian name for the Black Land — the fertile soil of the Nile that gave the world its first perfumes.",
      body: "We draw on five thousand years of Egyptian perfumery, from the temple Kyphi to our own Noir chapter. Not as a museum piece, but as a living language, translated for the way the world wears fragrance today.",
      link: "Discover our heritage",
    },
    facts: {
      /** Visually hidden heading for the figures strip. */
      heading: "KHEM in figures",
    },
    founders: {
      eyebrow: "The Founder",
      heading: "Mohamed Hassaan",
      role: "Founder & Perfumer · Dubai — Cairo",
      body1:
        "Mohamed Hassaan is a perfumer and the founder of KHEM. He began his career in Dubai, working with clients from around the world and building deep experience creating fragrances for refined houses.",
      body2:
        "He dedicated his passion to exploring the most profound fragrance tradition in human history, reviving the legacy of ancient Egyptian perfumery to infuse it with contemporary luxury.",
      quote:
        "We are not recreating history. We are translating it into a language the present can feel.",
      quoteAuthor: "Mohamed Hassaan",
      imageAlt:
        "Mohamed Hassaan at the atelier bench, measuring a drop of oil into a crystal flacon",
    },
    principles: {
      eyebrow: "What We Stand For",
      heading: "The House Principles",
      lede: "The convictions that guide every KHEM creation, from the first raw material to the final assessment.",
    },
    timeline: {
      eyebrow: "A Timeline of Scent",
      heading: "Five Thousand Years, One Thread",
      link: "Discover our heritage",
    },
    craft: {
      eyebrow: "Craftsmanship",
      heading: "Mastery in Every Drop",
      link: "Explore the process",
    },
    promise: {
      eyebrow: "The KHEM Promise",
      heading: "Modern Egyptian Luxury",
      lede: "Fragrances worthy of history — composed in Cairo, in a modern spirit.",
    },
    visit: {
      eyebrow: "From Cairo to the World",
      heading: "Experience KHEM in Person",
      boutiqueTitle: "The Boutique",
      boutiqueLink: "Opening soon · Stockists",
      consultationTitle: "Private Consultation",
      consultationBody:
        "Our perfumers guide you through the complete KHEM library to find your signature scent.",
      consultationLink: "Request appointment",
      stockistsTitle: "Stockists",
      stockistsBody: "Our first boutique opens soon in New Cairo, followed by Dubai.",
      stockistsLink: "Find a stockist",
    },
    cta: {
      heading: "Experience KHEM",
      lede: "Begin with a single scent, or explore the full library with a Discovery Set.",
      primary: "Shop Now",
      secondary: "Our Heritage",
    },
  },

  contact: {
    meta: {
      title: "Contact",
      description:
        "Contact KHEM for fragrance enquiries, order support, bespoke commissions, or to arrange a private consultation.",
      ogTitle: "Contact KHEM",
      ogDescription:
        "Reach the KHEM team in Cairo — enquiries, order support, press, wholesale, and private fragrance consultations.",
    },
    hero: {
      eyebrow: "We Are Here",
      headingLine1: "Contact",
      headingLine2: "KHEM",
      lede: "Our team is available to answer questions about our fragrances, assist with orders, arrange private consultations, or discuss bespoke commissions.",
    },
    form: {
      eyebrow: "Send a Message",
      headingLine1: "How can we",
      headingLine2: "assist you?",
    },
    consultation: {
      eyebrow: "Private Consultation",
      heading: "Experience KHEM in Person",
      body: "Arrange a private fragrance consultation. Our perfumers will guide you through the complete KHEM library and help you discover your signature scent.",
      cta: "Request Appointment",
    },
    social: {
      eyebrow: "Follow KHEM",
      profileLabel: "KHEM on {platform}",
    },
  },

  craftsmanship: {
    meta: {
      title: "Craftsmanship",
      description:
        "Six stages and one uncompromising standard: natural oils from Grasse, composition in Cairo, filling and sealing by hand, packaging, and a final check by the perfumer's own nose.",
      ogTitle: "Craftsmanship | Mastery in Every Drop",
      ogDescription:
        "How a KHEM fragrance is made: three months, more than a hundred formulation trials, and a bottle finished by hand.",
    },
    hero: {
      eyebrow: "The Art of KHEM",
      headingLine1: "Mastery in",
      headingLine2: "Every Drop",
      lede: "Six stages. One uncompromising standard. Creating a KHEM fragrance takes three months and demands precision at every step.",
      scrollHint: "Explore the Process",
    },
    steps: {
      label: "Step {number}",
    },
    cta: {
      eyebrow: "The Result",
      heading: "Fragrances Worthy of History",
      lede: "Three months of work. Hundreds of decisions. One bottle. Discover the fragrances worth every step.",
      primary: "Shop Collections",
      secondary: "Our Ingredients",
    },
  },

  heritage: {
    meta: {
      title: "Our Heritage",
      description:
        "KHEM takes its name from Kemet, the ancient Egyptian name for the Black Land. Five thousand years of Egyptian perfumery, from the first KYPHI to the Noir chapter.",
      ogTitle: "Our Heritage | The Land of Black Earth",
      ogDescription:
        "A timeline of scent spanning five millennia — from temple KYPHI and the Ebers Papyrus to the founding of KHEM in Cairo.",
    },
    hero: {
      eyebrow: "Our Heritage",
      headingLine1: "The Land of",
      headingLine2: "Black Earth",
      lede: "KHEM takes its name from Kemet, the ancient Egyptian name for Egypt itself, meaning “the Black Land”. a reference to the fertile dark soil left by the Nile's annual flood. In this spirit, we cultivate something extraordinary from the richest cultural soil in human history.",
    },
    philosophy: {
      eyebrow: "Philosophy",
      heading:
        "“We do not recreate the past. We invoke its spirit within the present.”",
      body1:
        "Ancient Egypt did not merely use fragrance as adornment. Scent was woven into the fabric of spiritual practice, healing, ritual, and identity. The temples burned KYPHI at sunset. The dead were anointed with precious oils. Fragrance was the language of divinity.",
      body2:
        "At KHEM, we approach this legacy with respect. We study the ancient formulas and the materials they relied on, and compose with natural oils from Grasse, to create something that honours the past without being trapped by it.",
    },
    quoteBand:
      "Every hieroglyph was a prayer. Every ritual was a poem. Every scent was a bridge between the human and the divine.",
    timeline: {
      eyebrow: "Five Thousand Years",
      heading: "A Timeline of Scent",
    },
    values: {
      eyebrow: "Our Values",
      heading: "What We Believe",
    },
    cta: {
      eyebrow: "Explore Our World",
      heading: "Begin Your Journey",
      primary: "Shop Collections",
      secondary: "Our Craftsmanship",
    },
  },

  ingredients: {
    meta: {
      title: "Ingredients",
      description:
        "Oud, frankincense, saffron, neroli, ambergris, and black iris — the rare natural materials behind every KHEM fragrance, and where each one comes from.",
      ogTitle: "Ingredients | Nature's Finest",
      ogDescription:
        "The raw materials of KHEM: their origin, olfactive family, rarity, and the perfumes they build.",
    },
    hero: {
      eyebrow: "The Raw Materials",
      headingLine1: "Nature's",
      headingLine2: "Finest",
      lede: "Every KHEM fragrance begins with an uncompromising commitment to ingredient quality. We build on natural, certified oils from a perfumery-oil house in Grasse, France.",
    },
    cta: {
      eyebrow: "Experience Them",
      heading: "Rare Ingredients. Living Fragrances.",
      lede: "Each KHEM fragrance uses these extraordinary materials in combinations informed by five thousand years of Egyptian perfumery tradition.",
      primary: "Discover the Fragrances",
    },
  },

  journal: {
    meta: {
      title: "Journal",
      description:
        "The KHEM Journal — olfactory essays on Egyptian perfumery, rare ingredients, and the craft behind every flacon.",
      ogTitle: "The KHEM Journal | Stories of Scent",
      ogDescription:
        "Editorial essays on ancient Egyptian perfumery, the sourcing of rare materials, and life inside the KHEM atelier.",
    },
    eyebrow: "The KHEM Journal",
    heading: "Stories of Scent",
    featured: "Featured",
    readArticle: "Read Article",
    read: "Read",
    empty: "No essays in this category yet. Please return shortly.",

    /* The detail page at `/journal/[slug]`. Article text itself is stored in
     * Postgres and is English-only — only the chrome around it is translated. */
    article: {
      journal: "Journal",
      breadcrumbLabel: "Breadcrumb",
      backToJournal: "Back to the Journal",
      related: {
        eyebrow: "Continue Reading",
        heading: "From the Journal",
      },
    },
  },

  stockists: {
    meta: {
      title: "Stockists",
      description:
        "Find KHEM in person: the New Cairo flagship, opening soon, and the retail partners that carry the house.",
      ogTitle: "Stockists | Find KHEM",
      ogDescription:
        "Where to experience KHEM in person: the New Cairo flagship, opening soon, and every retail partner that carries the house.",
    },
    hero: {
      eyebrow: "Find KHEM",
      heading: "Our Stockists",
    },
    filterLabel: "Filter by region",
    regionAll: "All Regions",
    regions: {
      middleEast: "Middle East",
      europe: "Europe",
      americas: "Americas",
      asiaPacific: "Asia Pacific",
    },
    types: {
      flagship: "Flagship",
      boutique: "Boutique",
      retailPartner: "Retail Partner",
      departmentStore: "Department Store",
    },
    /*
     * Two keys rather than an ICU plural: `interpolate()` is deliberately not
     * a message formatter (see its doc comment), and Arabic's plural system is
     * not solved by a `{count}` placeholder. When a third form is needed, this
     * becomes `Intl.PluralRules`.
     */
    countOne: "{count} Location Worldwide",
    countOther: "{count} Locations Worldwide",
    /** The map panel while every listed boutique is still forthcoming. */
    openingSoon: "Boutiques Opening Soon",
    address: "Address",
    telephone: "Telephone",
    hours: "Hours",
    directions: "Get Directions",
    directionsFor: "Get directions to {name}",
    /*
     * Not `common.comingSoon` ("Coming Soon..."): the ellipsis and the tense
     * are wrong for a location badge, which states a fact about a boutique
     * rather than teasing unfinished copy.
     */
    comingSoon: "Opening Soon",
    empty:
      "No stockists in this region yet. New boutiques are announced here first.",
    partners: {
      eyebrow: "Our Partners",
      heading: "World-Class Retail Partners",
    },
    wholesale: {
      eyebrow: "Carry KHEM",
      heading: "Wholesale & Partnership Enquiries",
      lede: "We partner selectively with retailers who share our commitment to luxury, authenticity, and the highest standards of customer experience.",
      cta: "Contact Our Trade Team",
    },
  },

  ingredientsExplorer: {
    closeDetails: "Close {name} details",
    foundIn: "Found in",
    rareFacts: "Rare Facts",
    showAll: "Show all {count}",
    showLess: "Show less",
  },

  contactForm: {
    successHeading: "Message Received",
    successBody: "We will respond within 24 hours. Thank you for your enquiry.",
    yourName: "Your Name",
    emailAddress: "Email Address",
    nameRequired: "Please enter your name.",
    nameTooLong: "Please shorten your name.",
    emailInvalid: "Please enter a valid email address.",
    subjectInvalid: "Please choose a subject from the list.",
    messageRequired: "Please enter a message.",
    messageTooShort: "Please write at least ten characters.",
    messageTooLong: "Please shorten your message to 4,000 characters or fewer.",
  },

  legal: {
    cookiePolicy: {
      title: "Cookie Policy",
      description:
        "Every cookie KHEM uses and what it does — essential and preferences — and how visits are counted without cookies. No advertising cookies, no ad networks.",
      ogTitle: "Cookie Policy | KHEM",
      ogDescription:
        "A short page, because we use few cookies. Here is every one of them and what it does.",
    },
    privacyPolicy: {
      title: "Privacy Policy",
      description:
        "What KHEM collects, why we collect it, and the control you keep over it — including who we share data with and how long we keep it.",
      ogTitle: "Privacy Policy | KHEM",
      ogDescription:
        "How KHEM Fragrance House handles your personal information, and the rights you hold over it.",
    },
    returnExchange: {
      title: "Returns & Exchanges",
      description:
        "How to cancel, return, or exchange a KHEM order, and what to do if a parcel arrives damaged or incorrect.",
      ogTitle: "Returns & Exchanges | KHEM",
      ogDescription:
        "Cancellations, returns, exchanges, refunds, and damaged orders — the full KHEM customer care procedure.",
    },
    termsConditions: {
      title: "Terms & Conditions",
      description:
        "The agreement between you and KHEM Fragrance House when you place an order — pricing, delivery, product information, fragrance safety, and governing law.",
      ogTitle: "Terms & Conditions | KHEM",
      ogDescription:
        "What we owe you and what we ask in return when you order from KHEM Fragrance House, Cairo.",
    },
    /** The furniture shared by the four policy pages. */
    document: {
      lastUpdated: "Last updated {date}",
      contents: "Contents",
      questions: "Questions",
      questionsBody:
        "If anything on this page is unclear, write to us. We would rather explain it than have you guess.",
      emailUs: "Email Us",
    },
  },

  product: {
    collectionLabel: "{name} Collection",
    /*
     * The offer line under the price on a product page. Two figures rather than
     * one because they answer different questions — "how much less do I pay"
     * and "how deep is the cut" — and a shopper comparing houses reads the
     * second while a shopper comparing bottles reads the first.
     */
    promotion: {
      saving: "Save {amount} · {percent}% off",
    },
    home: "Home",
    collections: "Collections",
    quantity: "Quantity",
    decreaseQuantity: "Decrease quantity",
    increaseQuantity: "Increase quantity",
    addToCart: "Add to Bag",
    buyNow: "Buy Now",
    added: "Added to Cart",
    /* Accessible name for the bar that follows the visitor down the page. */
    stickyBar: "Purchase {name}",
    /** The rating beside the product title, read aloud. */
    ratingLink: "Rated {rating} out of 5 from {count} reviews. Read the reviews",
    /** Accordion title when the product has exactly one key ingredient. */
    keyIngredient: "Key ingredient · {name}",
    deliveryReturns: "Delivery & returns",
    deliveryReturnsLink: "Read the returns policy",
    /**
     * `{days}` is `DELIVERY_MAX_DAYS` (`src/lib/merchant/policy.ts`) — the
     * window the product structured data states, so the page says it too.
     */
    deliveryTime: "Delivered within {days} days",
    soldOut: "Sold Out",
    /* `{days}` is `DELIVERY_MAX_DAYS` — the same promise as `deliveryTime` and the Merchant feed. */
    inStock: "In stock. Delivered within {days} days",
    lowStock: "Only {count} remaining",
    storyHeading: "The Story",
    /* `/set/[slug]` only — the contents of a discovery or gift set. */
    includesHeading: "What Is Inside",
    pyramidHeading: "Fragrance Pyramid",
    topNotes: "Top Notes",
    heartNotes: "Heart Notes",
    baseNotes: "Base Notes",
    ingredientsHeading: "Key Ingredients",
    ingredientOrigin: "From {origin}",
    /*
     * The "Scent Profile" line lists the profiles assigned directly to the product.
     * The names themselves come from `collections.scentProfiles`, so the chip
     * and the page it links to cannot disagree.
     */
    scentProfileHeading: "Scent Profile",
    gallery: {
      label: "{name} gallery",
      thumbnail: "View image {index} of {total}",
    },
    /*
     * Keyed by the `Concentration` union so a new enum member is a compile
     * error here rather than a raw SCREAMING_SNAKE string in the UI.
     */
    concentrations: {
      PARFUM: "Parfum",
      EXTRAIT_DE_PARFUM: "Extrait de Parfum",
      EAU_DE_PARFUM: "Eau de Parfum",
      ATTAR_OIL: "Attar Oil",
    } satisfies Record<Concentration, string>,
    /*
     * What an object *is*, printed wherever a name alone would be ambiguous ,
     * the "Found in" list on `/ingredients` and in the home rail's panel, where
     * a perfume, a body mist and a hair mist can all be called the same thing.
     *
     * Keyed by `ProductType` for the reason `concentrations` is keyed by
     * `Concentration`: an eighth value added to the enum is a compile error
     * here rather than a blank token on a card.
     *
     * `PRODUCT_TYPE_LABELS` in `src/lib/product-types.ts` is the dashboard's
     * copy of this and stays English-only. The two are allowed to differ — one
     * is a control's option list, the other is what a reader is told.
     */
    productTypes: {
      PERFUME: "Perfume",
      GIFT: "Gift",
      BOX: "Gift Box",
      ANTIQUE: "Antique",
      DECORATIVE: "Decorative",
      BODY_MIST: "Body Mist",
      HAIR_MIST: "Hair Mist",
    } satisfies Record<ProductType, string>,
    /*
     * The fallback for a product whose type was never stated — the column is
     * nullable, and everything catalogued before it existed carries none. A
     * range is coarser than a type, but it is never nothing.
     */
    collectionKinds: {
      FRAGRANCE: "Perfume",
      BODY: "Body Care",
      DISCOVERY: "Discovery Set",
      GIFT: "Gift Set",
    } satisfies Record<CollectionKind, string>,
    trust: {
      /*
       * `{amount}` is the stored free-delivery minimum, formatted in the
       * visitor's display currency by whichever component prints this badge.
       *
       * It used to be the literal "EGP 2,000", with a comment in
       * `src/lib/cart.ts` asking whoever changed the threshold to remember to
       * change this line too. Since `0053_delivery_terms.sql` the figure is a
       * row an editor can change from the dashboard, and a promise in prose that
       * nobody remembered to update would be a promise the checkout then broke.
       */
      delivery: {
        title: "Complimentary Delivery",
        desc: "On all orders over {amount}",
      },
      packaging: {
        title: "Luxury Packaging",
        desc: "Gift-ready presentation",
      },
      /*
       * Ordered as two pairs, because the grid prints them two-up: delivery and
       * packaging are what the house does to the parcel, and these two are what
       * it offers the buyer who is not yet sure.
       */
      noBlindBuy: {
        title: "No Blind Buy",
        desc: "Try the tester before the seal is broken",
      },
      /*
       * ⚠ The window is `RETURN_WINDOW_DAYS` in `src/lib/merchant/policy.ts`,
       * the published Returns & Exchanges page and Merchant Center — and the
       * product structured data states it. Seven days since 2026-12-16
       * (prompts/return-window-7-days.md); change all of them together.
       */
      returns: {
        title: "7-Day Returns",
        desc: "Unworn, sealed items",
      },
    },
    related: {
      eyebrow: "You May Also Love",
      heading: "Explore the Collection",
    },
    /*
     * Visitor comments. `guest` is the attribution for anyone not signed in ,
     * it is a *label*, never stored text, so the same row reads "Guest" here
     * and "ضيف" in the Arabic tree.
     */
    comments: {
      eyebrow: "In Their Words",
      writeReview: "Write a review",
      closeForm: "Close",
      heading: "Reflections",
      postingAs: "Writing as {name}",
      guest: "Guest",
      placeholder: "Share how this fragrance wears on you…",
      srLabel: "Your comment",
      submit: "Post Comment",
      submitting: "Posting",
      sent: "Thank you. Your reflection is published.",
      bodyTooShort: "A little more, please",
      bodyTooLong: "Please keep your comment under 1,200 characters",
      deliveryError: "We could not post your comment. Please try again.",
      contentRequired: "Leave a rating, or a few words, or both",

      /*
       * Stars. `ratingOutOf` is the accessible name of every star row ,
       * readonly or interactive — so a screen reader hears a number rather
       * than five unlabelled controls.
       */
      ratingLabel: "Your Rating",
      ratingOptional: "Optional",
      ratingOutOf: "{rating} out of 5",
      ratingClear: "Clear rating",
      ratingInvalid: "Please choose between one and five stars",
      ratingSummaryLabel: "Average rating",
      ratingCount: "{count} ratings",
      ratingCountOne: "1 rating",
      submitRating: "Post Rating",

      /* Photographs. */
      addPhotos: "Add photos",
      removePhoto: "Remove photo {index}",
      photoLimit: "Up to 3 photos per comment",
      photoTooLarge: "Each photo must be under 5 MB",
      photoType: "Photos must be JPEG, PNG or WebP",
      photoAlt: "Photo {index} from {name}",
      viewPhoto: "View photo {index} of {total}",
      lightboxLabel: "Photos from {name}",
      photoCounter: "{index} / {total}",
      photoClose: "Close photos",
      photoPrevious: "Previous photo",
      photoNext: "Next photo",
    },
  },

  /**
   * "Make it a gift" — a hand-written card on one bottle, complimentary wrap
   * (prompts/gift-wrap-message.md, src/lib/gift.ts). Limits are interpolated
   * from `src/lib/gift.ts` so the copy and the rule cannot drift.
   */
  gift: {
    open: "Make it a gift",
    openHint: "A hand-written card · gift wrapped, free",
    close: "Close",
    to: "To",
    toPlaceholder: "Their name (optional)",
    message: "Your message",
    messageHint: "We write it by hand on the card.",
    messagePlaceholder: "Happy birthday — with love…",
    counter: "{count} / {max}",
    promise: "Gift wrapped, free · No prices inside",
    withCard: "Add a hand-written card",
    withCardHint: "Or send it wrapped, with no card inside.",
    addWrapped: "Add gift-wrapped",
    wrapOnly: "Gift-wrapped · no card",
    wrapOnlyPreview: "Wrapped by hand, no card inside.",
    addCard: "Add a card",
    /* When the house offers only one of the two (Admin → Settings → Gifting). */
    openHintCardOnly: "A hand-written card, free",
    openHintWrapOnly: "Gift wrapped, free · No prices inside",
    promiseCardOnly: "Written by hand · No prices inside",
    checkoutLedeCardOnly: "Every card is written by hand at the atelier, and no prices travel inside the parcel.",
    checkoutLedeWrapOnly: "Every gift is wrapped by hand at the atelier, and no prices travel inside the parcel.",
    preview: "The card",
    previewEmpty: "Your words will appear here.",
    add: "Add as a gift",
    added: "Added as a gift",
    save: "Save card",
    cancel: "Cancel",
    edit: "Edit card",
    remove: "Remove gift",
    cardFor: "Gift for {name}",
    cardNoName: "Gift card",
    count: "{count} gift cards",
    countOne: "1 gift card",
    wrapRow: "Gift wrapping",
    complimentary: "Complimentary",
    messageRequired: "Write a few words for the card.",
    unavailable: "No more bottles are available to gift.",
    checkoutHeading: "Your gifts",
    checkoutLede: "Every gift is wrapped by hand at the atelier, every card written by hand, and no prices travel inside the parcel.",
    editInBag: "Edit in bag",
    cashNote:
      "With cash on delivery, the courier collects the amount from whoever receives the parcel. If the gift goes straight to its recipient, paying by card or wallet keeps the surprise.",
    confirmedHeading: "Your gifts",
    confirmedNote: "Your gift details are in the confirmation email too. Not in your inbox? Have a look in spam.",
    badge: "Gift",
  },

  bodyCare: {
    meta: {
      title: "Body Care",
      description:
        "Body and hair mists that carry KHEM's fragrances beyond the bottle.",
      ogTitle: "Body Care | KHEM",
      ogDescription:
        "KHEM Body Mists offer a refreshing veil of fragrance for effortless moments throughout the day.",
    },
    eyebrow: "The Ritual",
    titleLead: "Body",
    titleAccent: "Care",
    description:
      "Extend the KHEM experience beyond perfume. Discover refined body rituals created to envelop the skin in softness, elegance, and beautifully lingering fragrance.",
    ritual: {
      layering: {
        title: "Fragrance Layering",
        body: "Apply body products before your fragrance to amplify and extend the scent throughout the day.",
      },
      natural: {
        title: "Natural Formulas",
        body: "Natural perfume oils from Grasse, in a light formula made for every day.",
      },
      practice: {
        title: "Ritual Practice",
        body: "Each product is designed to transform a routine into a ceremony of self-care.",
      },
    },
    empty: "New rituals are being prepared. Please return shortly.",
  },


  /**
   * `/ritual/[slug]` — the body-care detail page (body and hair mists).
   *
   * Only the fallback metadata: the page itself is `<ProductDetail>`, the same
   * as a perfume's, and speaks with `product` copy.
   */
  ritual: {
    meta: {
      title: "The Ritual",
      description:
        "Body care from KHEM — each object presented with the materials it is made from and the story behind it.",
      ogTitle: "The Ritual | KHEM",
      ogDescription:
        "Three photographs and a short story for every body mist and hair mist the house makes.",
    },
  },

  /**
   * `/set/[slug]` — the discovery and gift-set detail page.
   *
   * Its own block rather than entries under `ritual`, for the same reason the
   * route is its own: the two pages carry different goods and their copy should
   * be free to diverge without one of them acquiring a key it never prints.
   */
  /**
   * The perfume page as a story of its materials (prompts/pdp-materials-story.md,
   * Stage B). The story, the materials and the oils block are content in the
   * database; only the frame around them lives here.
   */
  /*
   * The collection flows (`prompts/collections-bottle-flow.md`): the animated
   * openings of `/collections`, Signature, Gemstone and Noir. Names, notes and
   * prices are the database's; these are only the words around them.
   */
  collectionsFlow: {
    controls: { previous: "Previous", next: "Next", pause: "Pause", play: "Play" },
    tiers: { top: "Top", heart: "Heart", base: "Base" },
    /** 0–20 as words, for "Six compositions"; larger counts print as digits. */
    numbers: [
      "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
      "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty",
    ],
    /** A count of fragrances, by grammatical form (Arabic has a dual). */
    counts: { one: "One composition", two: "Two compositions", few: "{count} compositions", many: "{count} compositions" },
    addToBag: "Add to bag",
    addNamed: "Add {name}",
    discover: "Discover",
    houses: {
      label: "The houses",
      choose: "Choose a house",
      houseOf: "House {n} of {total}",
      compositions: "Compositions",
      each: "Each",
      eachVolume: "Each, {volume}",
      from: "From",
      enter: "Enter {name}",
      summary: "{houses} houses · {count} compositions",
      procession: {
        eyebrow: "The procession",
        title: "Every flacon the house makes,\nin one line.",
        body: "The line keeps walking. Hover over it to stop it, then choose a bottle to open its page.",
      },
      door: {
        house: "House {n}",
        each: "each",
        from: "from",
        enter: "Enter the house",
      },
    },
    signature: {
      label: "{name}, {count} compositions",
      choose: "Choose a composition",
      eyebrow: "{name} · {hour} · {n} / {total}",
      eyebrowNoHour: "{name} · {n} / {total}",
      hours: {
        dawn: "Dawn",
        morning: "Morning",
        noon: "Noon",
        afternoon: "Afternoon",
        sunset: "Sunset",
        night: "Night",
      },
      show: "Show {name}",
      scenesEyebrow: "{name} · {count} scenes",
      scenesTitle: "Every bottle carries a painting.\nHere they are side by side.",
      scenesBody: "The house's first collection, made to be worn every day. Hover over a scene for its notes; choose one to open its page.",
    },
    gemstone: {
      label: "{name}, {count} stones",
      choose: "Choose a stone",
      specimen: "Specimen No. {n} / {total}",
      cabinetEyebrow: "The cabinet · {count} specimens",
      cabinetTitle: "One clear bottle.\n{count} stones of ancient Egypt.",
      cabinetBody: "The glass is the same for every stone. The stone decides the scent. Each card opens its own page.",
    },
    noir: {
      label: "{name}, {count} compositions",
      choose: "Choose a composition",
      eyebrow: "The house at its darkest",
      ledgerEyebrow: "Side by side",
      ledgerTitle: "{count} concentrated fragrances.\nRead them across.",
      ledgerBody: "Incense, resin and rare woods, made for the evening. With so few, the clearest help is a straight comparison.",
      story: "Story",
      price: "Price",
    },
    /** The Rotunda — any collection without an opening of its own (prompts/collections-rotunda.md). */
    rotunda: {
      label: "{name}, {count} compositions",
      choose: "Choose a composition",
      eyebrow: "The collection",
      counter: "{n} of {total} · {name}",
    },
    /** The mist openings (`prompts/mist-openings.md`). */
    mists: {
      counter: "{kind} · {n} of {total}",
      label: "{name}, {count} mists",
      trail: { eyebrow: "Carried in the hair", choose: "Choose a hair mist" },
      hammam: { eyebrow: "The hour after water", choose: "Choose a body mist" },
      threshold: {
        eyebrow: "Hair and skin, one accord",
        label: "{name}, {count} accords",
        choose: "Choose an accord",
        counter: "The accord · {n} of {total}",
        hair: "In the hair",
        skin: "On the skin",
        seam: "Move between hair and skin",
        even: "Even",
        moreHair: "More hair",
        moreSkin: "More skin",
      },
      ledger: {
        eyebrow: "One accord, two rituals",
        title: "Every accord, for the hair and for the skin",
        lede: "Each accord is made twice: once to be carried in the hair, once to sit lightly on the skin. Choose one, or wear both.",
      },
    },
  },

  /*
   * The collection editions (`prompts/collection-pages-journeys.md`). Bands
   * reuse `productStory` for the ritual and `product.trust` for the services;
   * these are the lines only the collection pages print.
   */
  editions: {
    meta: {
      fragrances: "Fragrances",
      pieces: "Creations",
      flacon: "Flacon",
      from: "From",
    },
    eyebrows: {
      signature: "Chapter I · Eaux de Parfum",
      noir: "Chapter II · Extraits for the night",
      gemstone: "Chapter III · The stones",
    },
    /** The small line above the Signature manifesto. */
    manifestoEyebrow: "The chapter",
    manifestos: {
      signature: "Fragrances for the hours of the sun, from the first light on resin to the kingship of noon.",
      noir: "Darkness, distilled — for the hours that ask for more.",
    },
    posters: {
      eyebrow: "The materials",
      title: "What it is made of",
      kicker: "The material",
      open: "Discover {name}",
    },
    spotlight: {
      eyebrow: "In the spotlight",
      discover: "Discover",
    },
    stones: {
      label: "Choose a stone",
      all: "All stones",
      kicker: "The stone",
    },
    sets: {
      eyebrow: "Presented",
      title: "The {name} sets",
    },
    discovery: {
      eyebrow: "Still choosing?",
      cta: "Begin with the set",
    },
    services: "The house services",
    /** Visually hidden heading over a product grid (heading order h1 → h2 → card h3). */
    shelf: "The shelf",
    families: {
      eyebrow: "Scent families",
      title: "Find it by what you like",
      open: "Open {name}",
      label: "Choose a scent family",
      page: {
        title: "Scent Families",
        lede: "Five families, five ways a fragrance can feel — choose one and its perfumes, mists and materials gather beneath it.",
        metaDescription: "The five KHEM scent families — oriental, floral, fresh, woody and gourmand — with the perfumes and mists of each.",
      },
    },
    chapters: {
      label: "The chapters",
      number: "Chapter {n}",
      enter: "Enter the chapter",
    },
    library: "The perfume library",
    overview: "Every creation",
    profile: {
      eyebrow: "Scent family",
      groups: {
        wear: { title: "Wear it", sub: "The Eaux de Parfum" },
        layer: { title: "Layer it", sub: "Body mists" },
        carry: { title: "Carry it", sub: "Hair mists" },
        other: { title: "Also in the family", sub: "Sets and more" },
      },
    },
    body: {
      eyebrows: {
        bodyCare: "Body care · Two rituals",
        bodyMist: "Body care · Chapter I · The skin",
        hairMist: "Body care · Chapter II · The hair",
      },
      mists: "Mists",
      door: "Enter",
      allRituals: "Both rituals",
      filterLabel: "Show a ritual",
      gestures: {
        eyebrow: "The gestures",
        skinTitle: "Three gestures for the skin",
        hairTitle: "Three gestures for the hair",
        skin: [
          { title: "After the bath", text: "On warm, damp skin, so the accord settles before you dress." },
          { title: "Before the perfume", text: "Mist where you will wear the Eau de Parfum; the two hold each other longer." },
          { title: "Through the day", text: "A veil to renew the accord — lighter than the perfume, never louder." },
        ],
        hair: [
          { title: "Brush", text: "Mist the brush, then draw it through dry hair." },
          { title: "Lift", text: "From a hand's length, over the lengths — never the roots." },
          { title: "Move", text: "The scent follows when you turn, and stays where you have been." },
        ],
      },
      accord: {
        otherForms: "The same accord in other forms",
        here: "This page",
        lighter: "The heart of the Eau de Parfum, made lighter for the hair.",
        lighterSkin: "The heart of the Eau de Parfum, made lighter for the skin.",
      },
    },
  },

  productStory: {
    chapters: {
      label: "On this page",
      story: "The story",
      materials: "The materials",
      film: "The film",
      ritual: "The ritual",
      reviews: "Reviews",
      oils: "The oils",
    },
    storyEyebrow: "The story",
    materialsEyebrow: "The materials · from first minute to last trace",
    materialsTitle: "Three materials, three stages",
    tiers: {
      TOP: "The top note",
      HEART: "The heart note",
      BASE: "The base note",
    },
    tierShort: { TOP: "Top", HEART: "Heart", BASE: "Base" },
    stage: "Stage",
    alongside: "Alongside",
    origin: "Origin",
    filmEyebrow: "The film",
    filmTitle: "{name}, in motion",
    play: "Play the film",
    pause: "Pause the film",
    ritualEyebrow: "The ritual",
    ritualTitle: "Wear it · Layer it · Carry it",
    ritualIntro: "The same accord, made three ways. Each can be worn alone; together they last longer and travel further.",
    verbs: { wear: "Wear it", layer: "Layer it", carry: "Carry it" },
    when: {
      wear: "On the pulse points, the composition in full.",
      layer: "After bathing, on warm skin, so the accord settles first.",
      carry: "Over brushed hair. The scent moves when you do.",
    },
    addOne: "Add {name} to bag",
    addAll: "Add all three",
    addBoth: "Add both",
    addedAll: "Added to your bag",
    reviewsEmpty: "Be the first to review",
    seal: "Natural oils · Grasse · KHEM ·",
  },

  set: {
    meta: {
      title: "The Sets",
      description:
        "Discovery and gift sets from KHEM — every composition presented in full, with the pieces it contains.",
      ogTitle: "The Sets | KHEM",
      ogDescription:
        "A boxed introduction to the house, and the gifts built from it.",
    },
    /* Only `DISCOVERY` and `GIFT` reach this page. */
    eyebrow: {
      DISCOVERY: "The Discovery Set",
      GIFT: "The Gift Set",
    } satisfies Record<Extract<CollectionKind, "DISCOVERY" | "GIFT">, string>,
  },

  newArrival: {
    meta: {
      title: "New Arrivals",
      description:
        "The newest KHEM compositions — presented in full, with their stories, their pyramids, and the run they were released in.",
      ogTitle: "New Arrivals | KHEM",
      ogDescription:
        "The newest fragrances from the KHEM atelier in Cairo. Seen first, here.",
    },
    eyebrow: "Just Arrived",
    titleLead: "The New",
    titleAccent: "Compositions",
    description:
      "The newest additions to the house — each one presented in full, as it deserves to be.",
    heroImageAlt: "Dark marble veined with pale mineral light",
    /** Small counter under the hero — "Two new compositions". */
    count: "{count} new compositions",
    countOne: "One new composition",
    indexLabel: "Release",
    notes: {
      top: "Top",
      heart: "Heart",
      base: "Base",
    },
    cta: "Discover the Fragrance",
    closing: {
      eyebrow: "The Full Library",
      heading: "Everything else the house makes",
      body: "Three fragrance collections, body care, and the sets composed for giving — all in one place.",
      cta: "Browse the Collection",
    },
    empty: "The next release is being prepared. Please return shortly.",
  },

  /*
   * The Quick Access pages — New Arrival, Best Sellers, Discovery Sets and
   * Gift Sets as rebuilt in `prompts/quick-access-pages-redesign.md`. The
   * pages' older copy (`newArrival`, `discovery`, `giftSet`,
   * `collections.merchPages`) is still read; this block holds only what the
   * new compositions added.
   */
  quickAccess: {
    sets: {
      showMore: "+ {count} more",
      showLess: "Show less",
      vialUnit: "Vials",
      pieceUnit: "Pieces",
      credit: "Credited toward a full-size flacon",
    },
    arrival: {
      eyebrow: "Just Unveiled",
      fromCollection: "From the {name} collection",
      scroll: "Scroll to unveil",
      headliner: "Headliner",
      lineupEyebrow: "The Release",
      lineupBody:
        "Each new composition is presented in full below — choose one to step inside.",
      chapter: "Chapter {number}",
      readStory: "Read the full story",
      addToBag: "Add to Bag",
      band: {
        eyebrow: "Composed after dark",
        heading: "Made in Cairo, for the hour after midnight",
        film: "Watch the film",
      },
      releaseSet: {
        eyebrow: "Not sure yet?",
        cta: "Explore the set",
      },
      notify: {
        eyebrow: "The next release",
        heading: "Be the first to know",
        body: "Subscribers hear about the next release before it is unveiled here.",
      },
      bandImageAlt: "A single wisp of incense smoke rising through darkness",
      heroImageAlt: "Incense smoke curling against a black ground",
    },
    bestSellers: {
      empty: "The house favourites are being counted. Please return shortly.",
      eyebrow: "The House Favourites",
      signature: "Most loved",
      rank: "Rank {rank}",
      reviews: "{count} reviews",
      reviewsOne: "1 review",
      rating: "Rated {rating} out of 5",
      listEyebrow: "The complete list",
      listHeading: "Every favourite",
      insert: {
        eyebrow: "Undecided?",
        heading: "Begin with a discovery set",
        body: "The house in vials — wear each one before choosing a flacon.",
        cta: "Discovery Sets",
      },
      gift: {
        eyebrow: "Composed for giving",
        heading: "Give a favourite",
        body: "A lacquered box, a wax seal and a card written by hand.",
        cta: "Gift Sets",
      },
      arrival: {
        eyebrow: "Just unveiled",
        heading: "The newest compositions",
        body: "Tomorrow's favourites, released this season.",
        cta: "New Arrival",
      },
    },
    discovery: {
      cta: "Find your set",
      listEyebrow: "The sets",
      listHeading: "Choose your set",
      closing: {
        eyebrow: "Composed for giving",
        heading: "A first meeting, offered",
        body: "A discovery set is the kindest gift for someone whose fragrance you do not yet know.",
        cta: "Gift Sets",
      },
      closingImageAlt: "Golden light falling through a carved temple passage",
    },
    gift: {
      cta: "Choose a gift",
      ritualCta: "How it arrives",
      featured: "The house gift",
      listEyebrow: "The gifts",
      listHeading: "Composed for giving",
      ritualEyebrow: "How it arrives",
      ritualHeading: "The ritual of presentation",
      closing: {
        eyebrow: "Not sure what they wear?",
        heading: "Give a discovery set",
        body: "They choose their flacon later — the discovery set is the first step.",
        cta: "Discovery Sets",
      },
      closingImageAlt: "Golden light falling through a carved temple passage",
    },
  },

  giftSet: {
    meta: {
      title: "Gift Sets",
      description:
        "Full-size fragrances in a hand-lacquered box, sealed in wax, with a card written by hand — ready to give.",
      ogTitle: "Gift Sets | KHEM",
      ogDescription:
        "The house presented as an offering. Lacquered boxes, wax seals, and cards written by hand.",
    },
    eyebrow: "Composed for Giving",
    titleLead: "Gift",
    titleAccent: "Sets",
    description:
      "A gift of fragrance is a gift of memory. Each set brings together full-size fragrances in presentation finished by hand at the atelier — the box, the seal, and the card are part of the gift.",
    note: "Complimentary wrapping and a hand-written card with every set.",
    ritual: {
      presentation: {
        title: "Prepared by Hand",
        body: "Every set is wrapped and sealed by hand at our atelier, so it arrives ready to be given.",
      },
      message: {
        title: "A Personal Note",
        body: "Your words travel with the gift, written by hand — as personal as the fragrance itself.",
      },
      delivery: {
        title: "Discreet Delivery",
        body: "Sets ship without pricing enclosed, and can be scheduled to arrive on the day you choose.",
      },
    },
    empty: "New gift sets are being prepared. Please return shortly.",
  },

  discovery: {
    meta: {
      title: "Discovery Sets",
      description:
        "Curated sample sets — explore the full KHEM olfactory world before committing to a full-size flacon.",
      ogTitle: "Discovery Sets | KHEM",
      ogDescription:
        "Every journey into KHEM should begin with discovery. Each purchase may be applied to a full-size order.",
    },
    eyebrow: "Begin Here",
    titleLead: "Discovery",
    titleAccent: "Sets",
    description:
      "Every journey into KHEM should begin with discovery. Our curated sets allow you to explore the full range of our olfactory world before committing to a full-size flacon.",
    note: "Each discovery purchase may be applied to full-size orders.",
    includes: "Includes",
    empty: "New discovery sets are being prepared. Please return shortly.",
    promise: {
      eyebrow: "The KHEM Promise",
      heading: "Discovery to Full Size",
      steps: {
        choose: {
          title: "Choose Your Set",
          body: "Choose the discovery set that matches what you want to explore: warmth and heritage, darkness and mystery, or the complete KHEM world.",
        },
        discover: {
          title: "Discover Your Signature",
          body: "Wear each vial across different days and occasions. KHEM fragrances evolve dramatically on skin, so give each one time before deciding.",
        },
        unlock: {
          title: "Unlock Your Credit",
          body: "When you purchase a full-size flacon of any fragrance you discovered, your discovery set purchase price is applied as a credit toward the full bottle.",
        },
      },
    },
    compare: {
      eyebrow: "Compare",
      heading: "Which Set Is Right for You?",
      caption:
        "Discovery sets compared by contents, volume, presentation, and price.",
      rows: {
        vials: "Vials Included",
        volume: "Total Volume",
        box: "Collector's Box",
        booklet: "Story Booklet",
        credit: "Applies to Full Size",
        price: "Price",
      },
      yes: "Included",
      no: "Not included",
    },
  },

  cart: {
    meta: {
      title: "Shopping Bag",
      /*
       * No figure here at all, unlike the trust badge above.
       *
       * This is page metadata, rendered by `generateMetadata()` before any cart
       * exists, and it is cached and syndicated by crawlers for as long as they
       * please. A number in it would go stale the first time the desk changed the
       * terms, in a place nothing revalidates and nobody looks.
       */
      description:
        "Review the fragrances in your KHEM bag before checkout — complimentary delivery on qualifying orders.",
    },
    eyebrow: "Your Selection",
    heading: "Your Bag",
    /*
     * Two forms rather than `Intl.PluralRules`: the counts on this page are
     * small, and neither locale needs the full category set to read correctly
     * at those sizes. Revisit alongside the note in `interpolate.ts` if a
     * quantity ever reaches the teens.
     */
    itemCountOne: "1 item",
    itemCount: "{count} items",
    summary: "Order Summary",
    /*
     * The campaign line in the bag and the review panel.
     *
     * "Promotion", not "Discount": a code entered at checkout already owns that
     * word one row below, and two rows reading "Discount" would leave the
     * customer unable to tell which reduction is which.
     */
    promotion: "Promotion",
    /** Fallback row label when a campaign carries no customer-facing line. */
    offer: "Offer",
    subtotal: "Subtotal",
    shipping: "Shipping",
    complimentary: "Complimentary",
    freeShippingNudge: "Add {amount} more for complimentary delivery.",
    total: "Total",
    taxNote: "Prices include tax",
    /**
     * The "Complete your order" link from the payment-not-completed letter
     * (`BagRestore`). `expired` covers every refusal on purpose: it must not
     * tell a stranger whether the order number they tried is real.
     */
    restore: {
      done: "Your selection from order {order} is back in your bag.",
      bagDone: "Your bag is as you left it.",
      unavailable: "{count} piece(s) are no longer available and were left out.",
      expired: "This link has expired. Your bag is as you left it.",
      dismiss: "Dismiss",
    },
    checkout: "Proceed to Checkout",
    continueShopping: "Continue Shopping",
    /** Visible label on the button; `remove` is its accessible name. */
    removeLabel: "Remove",
    remove: "Remove {name} from your bag",
    /** Announced when a quantity or total changes. */
    updated: "Bag updated. {count} items, {total}.",
    /**
     * The slide-in panel. It shares every other string on this block with
     * `/cart` — the two surfaces list the same bag and must not drift into
     * two vocabularies for it — and adds only what a panel needs that a page
     * does not.
     */
    drawer: {
      heading: "Your bag",
      close: "Close shopping bag",
      /** Leads out of the panel to the full `/cart` page. */
      viewBag: "View Bag",
      error: "We could not load your bag just now.",
      /** The delivery strip once the threshold is met: lead + gold perk. */
      unlockedLead: "You've unlocked",
      unlockedPerk: "complimentary delivery",
      checkoutTotal: "Checkout · {amount}",
    },
    empty: {
      heading: "Your Cart is Empty",
      body: "Discover our collection of luxury fragrances and begin your journey with KHEM.",
      cta: "Explore Collections",
    },
  },

  /**
   * Checkout.
   *
   * `errors` is keyed by what `src/schemas/checkout.ts` puts in a Zod message.
   * That file writes **keys**, not sentences — unlike the admin schemas, whose
   * one reader is an English-only dashboard — so a validation message with no
   * entry here is a lookup miss the client shows as `errors.server`. Adding a
   * rule there means adding a line here and in `ar.ts`.
   */
  checkout: {
    meta: {
      title: "Checkout",
      description:
        "Complete your KHEM order — card or cash on delivery, wrapped and sealed in Cairo.",
    },
    eyebrow: "Final Step",
    heading: "Checkout",

    /** The phone checkout's step trail, read aloud. */
    progressLabel: "Checkout progress",
    steps: {
      contact: "Contact",
      delivery: "Delivery",
      payment: "Payment",
    },

    contact: {
      name: "Full Name",
      namePlaceholder: "As it should appear on the parcel",
      email: "Email Address",
      emailPlaceholder: "you@example.com",
      emailHint: "Your receipt and every update are sent here.",
      phone: "Phone Number",
      phonePlaceholder: "+20 1X XXX XXXX",
      phoneHint: "The courier calls ahead before delivering.",
      signedInAs: "Signed in as {email}",
      guestNote:
        "Ordering as a guest. Create an account after checkout to follow this order.",
    },

    delivery: {
      line1: "Street Address",
      line1Placeholder: "Building, street, apartment",
      line2: "Landmark or Additional Detail",
      line2Placeholder: "Optional",
      city: "City",
      cityPlaceholder: "Select your city",
      cityOther: "Other city",
      cityOtherLabel: "City Name",
      cityOtherPlaceholder: "Type your city",
      state: "Governorate",
      postalCode: "Postal Code",
      postalCodePlaceholder: "Optional",
      country: "Country",
      /** Under the country field once it has been resolved from the request. */
      countryDetected: "Chosen from your location. Change it if that is not right.",
      /** Group label under Egypt in the country list. */
      countryGroup: "Elsewhere",
      /** The last option: any country not on the short list. */
      countryOther: "Another country",
      outsideEgyptTitle: "We deliver within Egypt",
      outsideEgyptBody:
        "The house does not ship to the country above yet, so this order cannot be completed. If you are in Egypt, choose it from the list to carry on. Otherwise, write to us and we will tell you the moment that changes.",
      note: "Delivery Instructions",
      notePlaceholder: "Optional: a gate code, a preferred hour",
      /** Above the chips, when a customer has two or more saved addresses. */
      savedHeading: "Saved Addresses",
      /** Beside the first saved address, which is the default. */
      savedDefault: "Default",
      newAddress: "+ New",
      noteToggle: "Landmark or delivery note (optional)",
      deliveryRow: "Delivery",
      /** Under the prefilled fields. Says out loud that editing is safe. */
      savedNotice:
        "Filled in from your saved addresses. Changes here apply to this order only.",
      saveToProfile: "Save this address to my profile",
      saveToProfileHint: "Added to your address book after you place the order.",
    },

    payment: {
      heading: "How would you like to pay?",
      card: {
        title: "Card or Mobile Wallet",
        body: "Visa, Mastercard, Meeza and mobile wallets. You complete payment on Paymob's secure page, then return here.",
      },
      cash: {
        title: "Cash on Delivery",
        body: "Pay the courier in cash when your parcel arrives.",
      },
      /** Shown in place of the card option when online payment is off. */
      cardUnavailable: "Card payment is temporarily unavailable.",
      cashNotice:
        "Please have the exact amount ready. Our courier does not carry change.",
      settlement:
        "Charged in Egyptian pounds ({amount}), whichever currency you are browsing in.",
      securedBy: "Secured by Paymob",
    },

    discount: {
      heading: "Discount Code",
      lede: "If the house has given you a code, enter it here and apply it before you pay.",
      placeholder: "Enter your code",
      applied: "Discount",
      apply: "Apply",
      applying: "Checking",
      remove: "Remove",
      /** The confirmed state, above the saving. */
      appliedCode: "{code} applied",
      saved: "You saved",
      /*
       * Shown when the bag, the email, or the credit selection has moved since
       * the code was checked — the estimate no longer describes the order that
       * would be placed, so it is dropped rather than quietly kept.
       */
      stale: "Your order changed. Apply your code again to use it.",
      blockedByCredit:
        "One offer at a time: a discount code cannot be combined with a Discovery Credit. Remove the credit above to enter a code.",

      /*
       * Keyed by the `DiscountRefusalCode` union, which
       * `supabase/sql/0029_discount_preview.sql` returns beside its English
       * sentence. A refusal this build cannot name falls back to that sentence
       * rather than to a generic apology — see `DiscountStep`.
       */
      reason: {
        NO_CODE: "Enter a code first.",
        NOT_RECOGNISED: "This code is not valid.",
        INACTIVE: "This code is no longer active.",
        NOT_STARTED: "This code is not available yet.",
        EXPIRED: "This code has expired.",
        BELOW_MINIMUM: "This code needs a larger order.",
        NOT_GRANTED: "This code is available by invitation only.",
        ALREADY_USED: "You have already used this code.",
        FULLY_REDEEMED: "This code has reached its limit.",
        CUSTOMER_LIMIT: "You have already used this code.",
        NOTHING_ELIGIBLE: "This code does not apply to anything in your bag.",
        ZERO_AMOUNT: "This code takes nothing off this order.",
      },

      /*
       * The fuller sentence, shown when `resolve_discount()` sent the
       * specifics — see `src/lib/discount-message.ts`. Only a code whose terms
       * are public ever reaches these; an invitation-only code keeps the plain
       * sentence above, which is what stops a private campaign being read off a
       * refusal.
       */
      reasonDetail: {
        BELOW_MINIMUM: "This code applies to orders of {amount} or more.",
        COLLECTIONS_ONE: "This code is valid only for the {names} collection.",
        COLLECTIONS_MANY:
          "This code is valid only for selected collections: {names}.",
        PRODUCTS_ONE: "This code is valid only for {names}, which is not in your bag.",
        PRODUCTS_MANY:
          "This code is valid only for selected fragrances: {names}.",
        /** Appended when more sets qualify than the three that are named. */
        andMore: " And {count} more.",
      },

      /** The signed-in customer's own vouchers, offered instead of remembered. */
      vouchers: {
        show: "View my available vouchers",
        hide: "Hide my vouchers",
        heading: "Your Vouchers",
        use: "Use this code",
        minimum: "Minimum order",
        expires: "Expires {date}",
        /*
         * A grant is addressed to an email, and the order's address is what the
         * database matches. Saying so beforehand is kinder than the refusal.
         */
        mismatch:
          "Issued to {email}. Use that address above, or this code will be refused.",
      },
    },

    credit: {
      heading: "Discovery Credit",
      lede: "You have credit from a Discovery Set. It pays for one full-size fragrance and is used in full.",
      none: "Do not use a credit",
      use: "Apply {amount}",
      applied: "Discovery Credit",
      expires: "Expires {date}",
      forfeitNotice:
        "This credit is worth more than your bag. The difference is not carried over.",
      deliveryStillCharged: "Delivery is not covered by a credit.",
    },

    /**
     * Spending KHEM Points at the checkout.
     *
     * The four `blockedBy*` sentences each name the *other* benefit rather than
     * saying "points cannot be used", because a customer who is told which
     * instrument is in the way can act on it — remove the code, deselect the
     * credit — and one who is told a bare refusal cannot.
     */
    points: {
      heading: "KHEM Rewards",
      lede: "You have {points} KHEM Points, worth {amount}.",
      spending: "Spending {points} points",
      max: "Up to {points}",
      clear: "Use none",
      applied: "KHEM Points",
      nothingToReduce:
        "There is nothing left on this order for points to reduce.",
      deliveryStillCharged: "Delivery is not covered by points.",
      blockedByCode: "KHEM Points cannot be combined with a discount code. Remove the code to spend points instead.",
      blockedByOffer: "An offer is already applied to this bag, and points cannot be combined with one.",
      blockedByCredit: "KHEM Points cannot be combined with a Discovery Credit. Choose one or the other.",
      blockedByPromotion: "Your bag includes a promotional price, and points cannot be combined with one.",
    },

    review: {
      heading: "Your Order",
      edit: "Edit bag",
      itemCountOne: "1 item",
      itemCount: "{count} items",
      subtotal: "Subtotal",
      discount: "Discount",
      offer: "Offer",
      delivery: "Delivery",
      complimentary: "Complimentary",
      total: "Total",
      taxNote: "All prices include tax.",
    },

    submit: {
      cash: "Place Order",
      /** The phone's sticky action, which carries the total. */
      cashTotal: "Place order · {amount}",
      card: "Pay {amount}",
      working: "Securing your order",
      /** Between placing the order and leaving for Paymob's page. */
      preparing: "Opening secure payment",
    },

    empty: {
      heading: "Your Cart is Empty",
      body: "There is nothing to check out yet. Choose a fragrance and return here.",
      cta: "Explore Collections",
    },

    errors: {
      /* Field-level, keyed by the Zod messages in `src/schemas/checkout.ts`. */
      name: "Please tell us who this order is for.",
      nameLong: "That name is too long.",
      email: "Please enter a valid email address.",
      phone: "Please enter a phone number the courier can reach.",
      line1: "Please enter the street address.",
      line1Long: "That address line is too long.",
      line2Long: "That line is too long.",
      city: "Please enter the city.",
      cityLong: "That city name is too long.",
      state: "Please enter the governorate.",
      stateLong: "That governorate name is too long.",
      postalCodeLong: "That postal code is too long.",
      country: "Please enter the country.",
      countryLong: "That country name is too long.",
      outsideEgypt:
        "KHEM delivers within Egypt only. Choose Egypt as your country to continue.",
      noteLong: "Please keep delivery instructions under 500 characters.",
      quantity: "One of the quantities is not valid.",
      paymentMethod: "Please choose how you would like to pay.",
      gifts: "One of your gift cards needs another look. Please review it in your bag.",
      locale: "Something went wrong with your language setting.",

      /* Form-level. */
      validation: "Some details need your attention.",
      emptyCart: "Your bag is empty.",
      tooManyLines: "That is more lines than one order can hold.",
      duplicateLines: "The same fragrance appears twice in your bag.",
      outOfStock:
        "One of your fragrances is no longer available in that quantity.",
      unavailable: "One of your fragrances is no longer available.",
      creditRejected: "Your Discovery Credit could not be applied.",
      pointsRejected: "Your KHEM Points could not be applied.",
      discountRejected: "That discount code could not be applied.",
      /* Typed but never applied — see `handleSubmit` in `CheckoutView`. */
      discountNotApplied:
        "Apply your discount code before placing the order, or clear the field.",
      cartChanged:
        "Your bag no longer matches our catalogue. Please review it and try again.",
      rateLimited: "Too many attempts. Please wait a few minutes and try again.",
      unconfigured:
        "Orders cannot be taken on this deployment. Please contact the house.",
      server: "Something went wrong on our side. Your card was not charged.",
      /* Card-specific, from the intent route or Paymob. */
      payment: "Your payment could not be completed. Please try again.",
      paymentSetup:
        "We could not open a secure payment. Please try again in a moment.",
    },

    confirmed: {
      meta: {
        title: "Order Confirmed",
        description: "Your KHEM order has been received.",
      },
      /** A card order back from Paymob before (or without) its payment confirming. */
      payment: {
        confirmingHeading: "Confirming your payment",
        confirmingBody: "Order {order} is reserved for you. We're waiting for the bank's confirmation — this usually takes a few seconds.",
        failedHeading: "Your payment wasn't completed",
        failedBody: "No money was taken for order {order}. Your selection is still reserved for a few minutes.",
        retry: "Try Payment Again",
        retrying: "Opening secure payment",
        retryUnavailable: "This reservation has expired. Please return to your bag and check out again.",
        backToBag: "Return to Your Bag",
      },
      eyebrow: "Thank You",
      heading: "Your order is confirmed",
      /** Cash orders. */
      headingCash: "Your order is confirmed",
      body: "It has reached the house in Cairo and is being prepared by hand. It will reach you within 3 days.",
      bodyCash:
        "It has reached the house in Cairo and is being prepared by hand. It will reach you within 3 days — please have {amount} ready for the courier.",
      orderNumber: "Order",
      placedOn: "Placed",
      total: "Total",
      paymentMethod: "Payment",
      card: "Card",
      cash: "Cash on delivery",
      emailSent: "A confirmation is on its way to {email}.",
      emailSentGeneric: "A confirmation is on its way to you.",
      junkNotice: "A confirmation email is on its way. If you don't see it, check your Junk or Spam folder and mark it as “Not junk”.",
      trackCta: "Track Your Order",
      createAccountCta: "Create an Account to Track It",
      continueCta: "Continue Exploring",
      notFound: {
        heading: "We cannot find that order",
        body: "The reference may be mistyped. If you have a confirmation email, its number is the one to use.",
        cta: "Return Home",
      },
    },
  },

  auth: {
    load: {
      busy: "Preparing the form",
      still: "Your connection is slow. The form is still on its way.",
      slowTitle: "The door is taking a moment",
      slowBody: "Your connection is slow, so the form did not finish loading. It usually opens on a second try.",
      retry: "Try again",
    },
    signIn: {
      meta: {
        title: "Sign In",
        description:
          "Sign in to your KHEM account to follow your orders, your addresses, and your vouchers.",
      },
      eyebrow: "The House",
      heading: "Enter the House",
      body: "Sign in to follow your orders, your addresses, and your vouchers.",
    },
    signUp: {
      meta: {
        title: "Create Account",
        description:
          "Create a KHEM account for early access to new releases and invitations to private events.",
      },
      eyebrow: "Join the Circle",
      heading: "Create an Account",
      body: "Early access to new releases and invitations to private events.",
    },
    marketing: {
      label: "Join the Inner Circle",
      note: "First word on new fragrances and private offers. You can leave at any time.",
    },
    /** Guest routes offered beneath the form — neither needs a session. */
    guestLead: "Just browsing? No account needed.",
    guestCart: "Your Bag",
    guestCollections: "Explore the Collections",
  },

  account: {
    meta: {
      title: "Account",
      description: "Your KHEM account.",
    },
    eyebrow: "Welcome Back",
    /** Greets by first name; falls back to `headingFallback` when unnamed. */
    heading: "{name}",
    headingFallback: "Your Account",

    /*
     * The redesigned account ("The Private Salon", prompts/account-redesign-
     * stage-1.md). New labels only — everything the redesign could say with an
     * existing key still uses it.
     */
    hub: {
      tabs: {
        label: "Account sections",
        home: "Home",
        orders: "Orders",
        wallet: "Wallet",
        profile: "Profile",
      },
      member: "Member",
      points: "Points",
      credit: "Credit",
      vouchers: "Vouchers",
      creditExpires: "Credit expires {date}",
      openWallet: "Wallet",
      openWalletLabel: "Open your wallet",
      onItsWay: "On its way",
      latestOrder: "Latest order",
      allOrders: "All orders",
      placed: "Placed {date}",
      tracking: "Tracking {code}",
      copyTracking: "Copy tracking code {code}",
      copied: "Copied",
      copyFailed: "Could not copy",
      activity: "Recent activity",
      seeAll: "See all",
      noActivity: "Nothing new from the house yet.",
      glance: "At a glance",
      defaultAddress: "Default delivery address",
      noAddress: "No delivery address saved yet",
      addAddress: "Add an address",
      letters: "Letters from the house",
      lettersOn: "On · one letter a month",
      lettersOff: "Off",
      region: "Language & currency",
      regionHint: "Change them from the header",
      help: "Questions about an order?",
      helpCta: "Write to the house",
      recentOrders: "Recent orders",
      noOrders: "Your first order will appear here.",
      shop: "Explore collections",
      orders: {
        summaryOne: "1 order",
        summary: "{count} orders",
        allTime: "all time",
        filterLabel: "Filter orders",
        all: "All",
        active: "In progress",
        completed: "Completed",
        noneActive: "No orders are in progress.",
        noneCompleted: "No completed orders yet.",
        quantity: "× {count}",
        order: "Order",
        date: "Date",
        items: "Items",
        status: "Status",
        total: "Total",
      },
      wallet: {
        eyebrow: "Your privileges",
        heading: "Wallet",
        intro: "Everything here is applied at checkout. Nothing to remember.",
        vouchers: "Vouchers",
        readyOne: "1 ready",
        ready: "{count} ready",
        noVouchers: "No vouchers yet. Private offers from the house will appear here.",
        credit: "Discovery credit",
        dayLeft: "1 day left",
        daysLeft: "{count} days left",
        points: "KHEM Points",
        worth: "Worth",
        activity: "Activity",
        tagPoints: "Points",
        tagCredit: "Credit",
        noActivity: "Nothing has moved in your wallet yet.",
      },
      profile: {
        account: "Account",
        details: "Email",
        detailsHint: "Change or verify your address",
        manage: "Manage",
        photo: "Profile photo",
        photoHint: "Shown in your account menu",
        photoUploading: "Updating your photo…",
        photoAddLabel: "Add a profile photo",
        photoChangeLabel: "Change your profile photo",
        photoRemove: "Remove",
        photoSaved: "Photo updated",
        photoRemoved: "Photo removed",
        photoWrongType: "Choose a JPG, PNG, WebP or GIF image.",
        photoTooBig: "Choose an image under 10 MB.",
        photoFailed: "We could not update your photo. Please try again.",
        name: "Name",
        nameEmpty: "Add your name",
        firstName: "First name",
        lastName: "Last name",
        nameRequired: "Enter your first name.",
        nameSaved: "Name saved",
        nameFailed: "We could not save your name. Please try again.",
        add: "Add",
        edit: "Edit",
        save: "Save",
        cancel: "Cancel",
        saving: "Saving…",
        security: "Password & sign-in",
        phone: "Phone",
        phoneEmpty: "Add a number for your deliveries",
        phoneLabel: "Phone number",
        phonePlaceholder: "+20 100 000 0000",
        phoneHint: "Used only to arrange your deliveries, and filled in for you at checkout.",
        phoneSaved: "Phone number saved",
        phoneRemoved: "Phone number removed",
        phoneRemove: "Remove number",
        phoneInvalid: "Enter a phone number with at least 7 digits.",
        phoneFailed: "We could not save your number. Please try again.",
        connected: "{providers} connected",
        sessionOne: "1 active session",
        sessions: "{count} active sessions",
        addresses: "Delivery addresses",
        communication: "Communication",
        region: "Region",
        close: "Close",
      },
    },
    nav: {
      label: "Account sections",
      overview: "Overview",
      profile: "Profile",
      orders: "My Orders",
      /* Still named here: the sections exist as routes and as headings on
         the profile, they are simply no longer entries on the rail. */
      addresses: "Addresses",
      vouchers: "Vouchers & Credits",
      notifications: "Notifications",
      preferences: "Preferences",
    },
    stats: {
      orders: "Total Orders",
      spent: "Total Spent",
      allTime: "All time",
    },
    recentOrder: "Recent Order",
    viewAllOrders: "View All",
    benefits: {
      heading: "Exclusive Member Benefits",
      body: "As a KHEM member, you receive early access to new releases and invitations to private events.",
    },

    /*
     * The header bell.
     *
     * Its own block rather than a reuse of `notifications`, because the panel
     * says less than the page does: a kind, a line, and when. The page beneath
     * it keeps the full wording.
     */
    bell: {
      label: "Notifications",
      labelWithCount: "Notifications, {count} unread",
      heading: "Word From the House",
      markAll: "Mark all as read",
      viewAll: "View all",
      empty: "Nothing to read yet.",
      justNow: "Just now",
    },

    /*
     * The band above the overview's two figures.
     *
     * It is rendered only when the customer actually holds something, so none
     * of these strings has a zero case to word.
     */
    privileges: {
      eyebrow: "Yours to Spend",
      credit: "KHEM Credit",
      creditCountOne: "1 credit",
      creditCount: "{count} credits",
      vouchers: "Vouchers",
      voucherCountOne: "1 available",
      voucherCount: "{count} available",
      expires: "Expires {date}",
      view: "View",
    },
    orders: {
      meta: {
        title: "My Orders",
        description: "Your KHEM order history.",
      },
      eyebrow: "Order History",
      heading: "My Orders",
      tracking: "Tracking: {code}",
      /** Marks the newest order in the list; the service does the sorting. */
      latest: "Latest",
      /*
       * The station rail. Keyed by the `OrderStatus` union like `status`
       * above, so a seventh status is a compile error rather than a blank
       * stop — but worded as *stops on a journey* rather than as states: a
       * customer reads "On Its Way", not "Shipped".
       */
      tracker: {
        label: "Order progress",
        /* The disclosure that holds the rail. The station name sits beside it,
           so a closed card still answers "where is it". */
        trigger: "Track order",
        hide: "Hide tracking",
        PROCESSING: "Being Prepared",
        SHIPPED: "On Its Way",
        DELIVERED: "Delivered",
        CANCELLED: "Cancelled",
        REFUNDED: "Refunded",
      },
      status: {
        PROCESSING: "Processing",
        SHIPPED: "Shipped",
        DELIVERED: "Delivered",
        CANCELLED: "Cancelled",
        REFUNDED: "Refunded",
      },
      empty: {
        heading: "No Orders Yet",
        body: "When you place your first order, it will appear here with its tracking details.",
        cta: "Explore Collections",
      },
    },
    addresses: {
      meta: {
        title: "Addresses",
        description: "Your saved KHEM delivery addresses.",
      },
      eyebrow: "Saved Locations",
      heading: "Addresses",
      default: "Default",
      edit: "Edit",
      remove: "Remove",
      add: "+ Add New Address",
      makeDefault: "Make default",
      confirmRemove: "Confirm removal",
      empty: {
        heading: "No Saved Addresses",
        body: "Addresses you use at checkout will be kept here for next time.",
        cta: "Explore Collections",
      },
      /* The panel's own empty line — shorter than the page's, because the
         "Add" control is directly beneath it. */
      none: "You have not saved an address yet.",
      form: {
        addHeading: "New address",
        editHeading: "Edit address",
        label: "Label",
        labelHint: "What you call this place — Home, Office.",
        recipient: "Recipient",
        /* Street, landmark, city and country are worded by
           `checkout.delivery`: the form renders the checkout's own fields. */
        makeDefault: "Deliver here by default",
        save: "Save address",
        saving: "Saving",
        saved: "Your address has been saved.",
        cancel: "Cancel",
        failed: "That could not be saved. Please try again.",
        removeFailed: "That could not be removed. Please try again.",
        /* Keyed by `AddressErrorCode` — a fifth code is a compile error. */
        errors: {
          required: "This is needed.",
          tooShort: "That is too short.",
          tooLong: "That is too long.",
          invalid: "Please check this.",
        },
      },
    },
    profile: {
      meta: {
        title: "Profile",
        description: "Your KHEM profile details.",
      },
      eyebrow: "Your Details",
      heading: "Profile",
      /* The two panels that folded into this page. Addresses and Preferences
         were rail entries of their own; both were one short section. */
      sections: {
        account: "Your Details",
        addresses: "Delivery Addresses",
        preferences: "Preferences",
      },
    },

    /*
     * Vouchers & Credits.
     *
     * Two instruments, deliberately worded as two. A KHEM Credit is earned by a
     * Discovery Set and spent whole against one fragrance; a voucher is a
     * privilege addressed to one person. Copy that blurred them into a single
     * "balance" would misdescribe both.
     */
    vouchers: {
      meta: {
        title: "Wallet",
        description: "Your KHEM vouchers, credit and points.",
      },
      eyebrow: "Your Privileges",
      heading: "Vouchers & Credits",

      credit: {
        heading: "KHEM Credit",
        available: "Available to spend",
        /** The instrument's terms, in one line. Policy 4–6 of the ledger. */
        terms:
          "Each credit is spent whole against one full-size fragrance. It cannot be combined with a discount, and it has no cash value.",
        countOne: "1 credit",
        count: "{count} credits",
        fromOrder: "Earned with order {order}",
        expires: "Available until {date}",
        awaitingDelivery: "Available once your Discovery Set is delivered",
        emptyHeading: "No credit yet",
        emptyBody:
          "A Discovery Set returns its full price to you as credit towards a full-size fragrance, yours for sixty days from the day the Set arrives.",
        emptyCta: "Explore the Discovery Sets",
        /* Keyed by the `CreditStatus` union, so a sixth state is a compile error. */
        status: {
          PENDING_DELIVERY: "Awaiting Delivery",
          AVAILABLE: "Available",
          REDEEMED: "Redeemed",
          EXPIRED: "Expired",
          CANCELLED: "Cancelled",
        },
      },

      /**
       * KHEM Points, in the four lines §10 of the specification asks for.
       *
       * `points` carries the unit because "340" alone is not a quantity of
       * anything; `worth` is the word beside the converted figure, kept separate
       * so `<Price>` can resolve the display currency in the browser.
       */
      rewards: {
        heading: "KHEM Rewards",
        available: "Your KHEM Rewards",
        points: "{points} KHEM Points",
        worth: "available",
        toNext: "{points} points away from your next reward.",
        readyToSpend: "Ready to spend at checkout.",
        empty:
          "You have not earned KHEM Points yet. They arrive with your first order.",
        lifetimeEarned: "Earned to date",
        lifetimeRedeemed: "Redeemed",
        expired: "Expired",
      },

      /** The points ledger. `CreditLedger`'s twin, keyed by `PointsSource`. */
      rewardLedger: {
        heading: "Points Activity",
        date: "Date",
        description: "Description",
        type: "Type",
        amount: "Points",
        empty: "Nothing has moved on your points yet.",
        kind: {
          PURCHASE: "Purchase",
          SIGNUP: "Welcome",
          FIRST_PURCHASE: "First order",
          REVIEW: "Review",
          REFERRAL: "Referral",
          ADMIN_ADJUSTMENT: "Adjusted",
          REFUND_REVERSAL: "Refund",
          REDEMPTION: "Redeemed",
          EXPIRATION: "Expired",
        },
        reason: {
          PURCHASE: "Earned on order {order}",
          PURCHASEPlain: "Earned on an order",
          SIGNUP: "Welcome to KHEM",
          SIGNUPPlain: "Welcome to KHEM",
          FIRST_PURCHASE: "First order bonus, with order {order}",
          FIRST_PURCHASEPlain: "First order bonus",
          REVIEW: "Thank you for your review",
          REVIEWPlain: "Thank you for your review",
          REFERRAL: "Referral",
          REFERRALPlain: "Referral",
          ADMIN_ADJUSTMENT: "Adjusted by the house",
          ADMIN_ADJUSTMENTPlain: "Adjusted by the house",
          REFUND_REVERSAL: "Adjusted after order {order} was refunded",
          REFUND_REVERSALPlain: "Adjusted after a refund",
          REDEMPTION: "Redeemed against order {order}",
          REDEMPTIONPlain: "Redeemed",
          EXPIRATION: "Points lapsed",
          EXPIRATIONPlain: "Points lapsed",
        },
      },

      ledger: {
        heading: "Credit Activity",
        date: "Date",
        description: "Description",
        type: "Type",
        amount: "Amount",
        empty: "Nothing has moved on your credit yet.",
        /* Keyed by the `CreditTransactionKind` union. */
        kind: {
          EARNED: "Earned",
          USED: "Used",
          REFUNDED: "Refunded",
          EXPIRED: "Expired",
          ADJUSTED: "Adjusted",
        },
        /*
         * What each movement means, in plain words. `{order}` is filled where
         * the movement names one; the `…Plain` variant is what prints when it
         * does not, which is why both exist for every kind that can go either
         * way.
         */
        reason: {
          EARNED: "Credit earned with order {order}",
          EARNEDPlain: "Credit earned",
          USED: "Applied to order {order}",
          USEDPlain: "Applied to an order",
          REFUNDED: "Returned from order {order}",
          REFUNDEDPlain: "Credit returned",
          EXPIRED: "Credit lapsed",
          EXPIREDPlain: "Credit lapsed",
          ADJUSTED: "Adjusted by the house",
          ADJUSTEDPlain: "Adjusted by the house",
        },
      },

      list: {
        heading: "My Vouchers",
        percentOff: "{value}% OFF",
        off: "OFF",
        minimum: "Minimum order",
        expires: "Expires {date}",
        expired: "Expired {date}",
        opens: "Available from {date}",
        used: "Used {date}",
        noExpiry: "No expiry",
        scope: {
          ALL: "Valid across the house",
          PRODUCTS: "Valid on selected pieces",
          COLLECTIONS: "Valid on selected collections",
        },
        /* Keyed by the `VoucherStatus` union. */
        status: {
          AVAILABLE: "Available",
          SCHEDULED: "Not Yet Active",
          UNAVAILABLE: "Unavailable",
          EXPIRED: "Expired",
          USED: "Used",
        },
        copy: "Copy Code",
        copyLabel: "Copy voucher code {code}",
        copied: "Voucher code copied.",
        copyFailed: "Could not copy. Select the code and copy it by hand.",
        emptyHeading: "No vouchers yet",
        emptyBody:
          "Any privilege the house extends to you, such as a welcome offer or a private code, is kept here and ready to use at checkout.",
        emptyCta: "Explore Collections",
      },
    },

    notifications: {
      meta: {
        title: "Notifications",
        description: "Word from KHEM House.",
      },
      eyebrow: "Word From the House",
      heading: "Notifications",
      markAll: "Mark all as read",
      unread: "{count} new",
      unreadOne: "1 new",
      /* Keyed by `CustomerNotificationKind` — a fourth kind is a compile error. */
      kind: {
        ORDER_STATUS: "Your order",
        CREDIT_EARNED: "KHEM Credit",
        VOUCHER_GRANTED: "A privilege for you",
      },
      /*
       * Worded as stops on a journey rather than as states, matching the order
       * tracker: a customer reads "on its way", never "SHIPPED".
       */
      status: {
        PROCESSING: "{order} is being prepared.",
        SHIPPED: "{order} is on its way to you.",
        DELIVERED: "{order} has been delivered.",
        CANCELLED: "{order} was cancelled.",
        REFUNDED: "{order} has been refunded.",
      },
      creditEarned: "You earned KHEM Credit with {order}.",
      creditEarnedPlain: "You earned KHEM Credit.",
      voucherGranted: "{code} is waiting in your account.",
      view: "View",
      emptyHeading: "Nothing to read yet",
      emptyBody:
        "Order updates, credits and private offers gather here. The house also writes to you by email: every confirmation, dispatch and delivery note reaches your inbox.",
    },

    preferences: {
      meta: {
        title: "Preferences",
        description: "How KHEM House speaks to you.",
      },
      eyebrow: "Your Choices",
      heading: "Preferences",
      marketing: {
        heading: "The Inner Circle",
        body: "News of new compositions, private offers, early access to what the house releases next, and one gentle reminder if you leave something in your bag.",
        label: "Write to me with news and private offers",
        /* The line that stops a customer fearing they will lose their receipts. */
        transactional:
          "Letters about your orders and your account are sent either way. Confirmations, dispatch notes and delivery updates are never marketing.",
        saving: "Saving",
        saved: "Your preference has been saved.",
        failed: "That could not be saved. Please try again.",
      },
      language: {
        heading: "Language & Currency",
        body: "Both are chosen from the header of any page, and follow you across the house.",
      },
    },
  },

  testimonials: {
    showFrom: "Show testimonial from {author}",
  },

  /**
   * The invitation shown to a signed-in customer who has not joined the Inner
   * Circle (prompts/inner-circle-invitations.md): order confirmed, account.
   * One tap, never pre-ticked; joining is the Preferences switch turned on.
   */
  innerCircle: {
    eyebrow: "The Inner Circle",
    heading: "Hear from the house first.",
    body: "New fragrances before anyone else, private offers, and notes from the atelier. You can leave at any time.",
    join: "Join the Inner Circle",
    joining: "Joining",
    joined: "You are in the Inner Circle.",
    joinedNote: "You can change this any time in your account.",
    failed: "That did not work. Please try again.",
  },

  newsletter: {
    successHeading: "Welcome to the Circle",
    successBody: "You will receive a confirmation shortly.",
  },

  /**
   * The strip above the header. `label` names the region for a screen reader,
   * which is the whole of its accessibility: the messages themselves are
   * ordinary prose and the rotation is announced politely, never assertively.
   */
  announcementBar: {
    label: "Announcements",
    previous: "Previous announcement",
    next: "Next announcement",
  },

  /**
   * The subscribe-and-earn popup.
   *
   * Three different offer sentences because the welcome campaign may be a
   * percentage, a fixed amount, or absent entirely — and a popup that promised
   * "10% off" while the house was running "EGP 200 off" would be advertising a
   * campaign the checkout does not honour. The percentage is never written into
   * this file; it is interpolated from the live discount row.
   */
  offerPopup: {
    close: "Close",
    eyebrow: "An Invitation",
    percentOffer: "Subscribe and receive {percent}% off your first order.",
    amountOffer: "Subscribe and receive {amount} off your first order.",
    /**
     * The signup benefit as KHEM Points.
     *
     * Rendered instead of the percentage when the house has chosen Rewards as
     * what signing up is worth. Under the third setting — Off — no offer line is
     * rendered at all, which is why there is no fourth string here.
     */
    pointsOffer: "Create your account and begin with {points} KHEM Points.",
    plainOffer:
      "Private word of new compositions, before anyone else.",
    emailLabel: "Email address",
    emailPlaceholder: "Your email address",
    submit: "Join KHEM",
    submitting: "One moment",
    successHeading: "Welcome to the Circle",
    successBody: "Look for our letter. It carries your welcome offer.",
    successBodyPoints: "Look for our letter. Your KHEM Points are already on your account.",
    successBodyPlain: "Look for our letter. You are on the list.",
    successCode: "Your code is {code}. Enter it at checkout.",
    alreadyBody: "You are already with us. Nothing has changed.",
    disclaimer: "One letter a month. Leave whenever you wish.",
    /** The full-photo card (prompts/offer-popup-redesign.md). */
    notNow: "Not now",
    copy: "Copy",
    copied: "Copied",
    continue: "Continue browsing",
    successEyebrow: "Welcome",
  },

  unsubscribe: {
    meta: {
      title: "Leave the Inner Circle",
      description: "Manage your KHEM Inner Circle subscription.",
    },
    eyebrow: "The Inner Circle",
    confirmHeading: "Leave the Inner Circle?",
    confirmBody:
      "You will stop receiving word of new compositions, private consultations, and notes from the perfumer. Your orders and account are untouched.",
    confirmButton: "Unsubscribe",
    working: "One moment",
    doneHeading: "You have been removed.",
    doneBody:
      "We will not write to you again. If it was a mistake, you are welcome back at any time from the foot of any page.",
    alreadyHeading: "You are already unsubscribed.",
    alreadyBody: "There is nothing further to do. The house is not writing to you.",
    invalidHeading: "That link is not valid.",
    invalidBody:
      "It may have already been used, or been altered in transit. Write to the house and a person will help.",
    failedBody: "Something went wrong. Please try that link once more.",
    home: "Return to the house",
  },

  forms: {
    name: "Name",
    email: "Email",
    subject: "Subject",
    message: "Message",
    send: "Send Message",
    sending: "Sending",
    subscribe: "Subscribe",
    newsletterPlaceholder: "Your email address",
    required: "This field is required",
    invalidEmail: "Please enter a valid email address",
    successMessage: "Thank you. We will respond shortly.",
    errorMessage: "Something went wrong. Please try again.",
    rateLimited: "Too many messages just now. Please try again in a few minutes.",
    deliveryFailed:
      "We could not send your message. Please try again, or write to info@khemperfumes.com directly.",
  },

  search: {
    meta: {
      title: "Search",
      titleWithQuery: "Search: {query}",
      description:
        "Search the KHEM library by name, note, or feeling — the Signature, Noir, and Gemstone fragrances alongside body care and sets.",
      ogTitle: "Search | KHEM Perfumes",
      ogDescription: "Find a fragrance by its name, its notes, or the mood you are after.",
    },

    dialogLabel: "Search KHEM",
    inputLabel: "Search fragrances, notes, and collections",
    placeholder: "Describe the scent you’re looking for…",
    close: "Close search",
    closeHint: "ESC",
    clear: "Clear search",

    eyebrow: "Search",
    headingEmpty: "Search",
    submit: "Search",

    recent: "Recent Searches",
    clearRecent: "Clear",
    popular: "Popular Searches",
    collections: "Collections",
    products: "Fragrances",

    loading: "Searching",
    resultCount: "{count} results",
    resultCountOne: "1 result",
    resultCountNone: "No results",

    noResults: "No matches for “{query}”",
    noResultsHint:
      "Try a note like oud, amber or jasmine, or the feeling you are after.",
    error: "Search is unavailable for a moment. Please try again.",
    enterHint: "Press Enter for all results",

    emptyPrompt: "What are you searching for?",
    emptyPromptBody:
      "Search by name, by note, or by the mood you want to wear. “Something smoky for a winter night” works as well as “oud”.",
    browseCta: "Browse the Collections",

    /*
     * AI search (prompts/ai-search-redesign.md). The badge and every
     * meaning-based line render only when the semantic pass actually ran.
     */
    ai: {
      badge: "AI-powered",
      help: "Understands descriptions as well as names — a mood, an occasion, a season, or a note you love. In English or Arabic.",
      rankedByMeaning: "Ranked by meaning",
      rankedByMeaningAnnouncement: "Ranked by meaning.",
      matches: "Matches",
      reading: "Reading your description…",
      howItWorksHeading: "How this works",
      howItWorksBody:
        "KHEM read your description and ranked the collection by what it means, not only the words. Each match names the notes in the bottle that are closest to what you asked for.",
      seeAll: "See all {count} results",
      seeAllOne: "See the result",
      examplesGroups: [
        {
          heading: "Mood",
          items: ["warm smoky evening", "soft, clean and powdery", "dark, resinous and mysterious"],
        },
        {
          heading: "Occasion",
          items: ["a rich scent for a wedding night", "quiet and elegant for the office", "a gift for someone who loves oud"],
        },
        {
          heading: "Season",
          items: ["fresh summer day", "something warm for winter nights", "green and bright for spring"],
        },
      ],
      refineHeading: "Refine your description",
      refinements: [
        { label: "…with oud", suffix: " with oud" },
        { label: "…lighter, for daytime", suffix: " lighter, for daytime" },
        { label: "…for a gift", suffix: " for a gift" },
      ],
      noResultsHeading: "Nothing in the collection matches “{query}” yet.",
      noResultsBody: "Search understands descriptions as well as names. Try telling us how you want it to feel, or begin with one of these.",
      tryDifferently: "Try describing it differently",
      orCollection: "Or begin with a collection",
      favourites: "House favourites",
    },

    /*
     * The chip's `term` is what gets searched and the `label` is what is shown.
     * They are separate because the catalog is stored in English: an Arabic
     * chip has to display Arabic and search English, or it would return nothing.
     */
    popularTerms: [
      { label: "Oud", term: "oud" },
      { label: "Amber", term: "amber" },
      { label: "Jasmine", term: "jasmine" },
      { label: "Incense", term: "incense" },
      { label: "Gift Sets", term: "gift set" },
      { label: "Discovery", term: "discovery" },
    ],
  },

  notFound: {
    heading: "Page Not Found",
    body: "This page is no longer here. It may have moved, or the address may have been mistyped.",
    primary: "Return Home",
    secondary: "Explore Collections",
  },

  /*
   * The one control that carries both the language the site is read in and the
   * country its prices are drawn for.
   *
   * They were two controls in two places — a language rail in the header and a
   * currency select in the footer — which asked the visitor to know that the
   * currency lives at the bottom of the page, and that it is really a question
   * about where they are. One trigger, two lists, one decision.
   *
   * The country *names* are not written here: `Intl.DisplayNames` produces them
   * in the reading locale, the same way `src/lib/shipping.ts` names countries
   * at checkout — so this block holds only what a formatter cannot supply.
   */
  regionSwitcher: {
    label: "Language and country",
    language: "Language",
    country: "Country",
    /** Neither a country nor a claim about one — see `INTERNATIONAL`. */
    international: "International",
    /*
     * The countries this house calls by their short name.
     *
     * Only where the short form is the *ordinary* one: nobody says "United Arab
     * Emirates" in a header, and a trigger sized by the longest member of the
     * list is a trigger that wobbles. Everything absent from this map keeps the
     * name CLDR gives it (`Intl.DisplayNames`), which already shortens what it
     * can — "UK" for GB — and leaves "Germany" and "Saudi Arabia" alone,
     * because those *are* the short names.
     */
    shortNames: {
      AE: "UAE",
      GB: "UK",
      // Already short in English; listed so Arabic can shorten it to
      // "السعودية", which CLDR leaves as the full المملكة العربية السعودية.
      SA: "Saudi Arabia",
    },
    /** The eurozone as one switcher row, see `EUROPE` in `src/lib/currency.ts`. */
    europe: "Europe",
    /** Beside the active language and country rows. */
    current: "Current",
    note: "Prices are shown in the currency of the country you choose.",
  },

  /*
   * Display currency. The names are the visitor's own words for their currency,
   * not the ISO code — "Egyptian Pound", not "EGP" — because the switcher is
   * chrome, and chrome is translated. The prices themselves keep the ISO symbol
   * Intl gives them (`src/lib/format.ts`).
   */
  currencySwitcher: {
    names: {
      USD: "US Dollar",
      EGP: "Egyptian Pound",
      EUR: "Euro",
      GBP: "British Pound",
      AED: "UAE Dirham",
      SAR: "Saudi Riyal",
    },
    /*
     * Shown wherever a non-USD price is committed to — the buy block and the
     * bag. Prices outside USD are converted at an indicative rate, and saying
     * so is not optional: the card is charged in dollars.
     */
    conversionNote:
      "Shown in {currency} at an indicative rate. Your order is charged in Egyptian Pounds.",
  },

  /*
   * Cookie consent. The category names and descriptions deliberately echo the
   * table in the published Cookie Policy (the `"LegalDocument"` row) — the banner and
   * the policy must never describe different sets of cookies.
   *
   * There is no Analytics category: visits are counted by Umami, which sets no
   * cookies and is not affected by this banner (Cookie Policy, "Visitor
   * Statistics, Without Cookies"). The body says so, so the banner never
   * implies a choice it does not offer.
   */
  cookieConsent: {
    regionLabel: "Cookie consent",
    eyebrow: "Privacy",
    title: "Cookies at KHEM",
    body: "We use a small number of cookies to keep your bag intact and remember your preferences. Visits are counted anonymously, without cookies. We run no advertising cookies and work with no ad networks. Your browsing is never sold or shared.",
    /*
     * The same statement at phone width, where the card is the full width of
     * the viewport and the long version is five lines of it. Not a teaser: it
     * still says what is stored and still says nothing is sold, because a
     * shortened consent notice that drops the second half is a worse notice.
     */
    bodyShort:
      "A few cookies keep your bag intact and your preferences remembered. Visits are counted without cookies. No advertising, never sold.",
    policyLink: "Read the Cookie Policy",
    settingsLink: "Cookie Settings",
    acceptAll: "Accept All",
    decline: "Decline",
    managePreferences: "Manage Preferences",
    hidePreferences: "Hide Preferences",
    savePreferences: "Save Preferences",
    alwaysActive: "Always Active",
    lastUpdated: "Last updated {date}",
    categories: {
      essential: {
        name: "Essential",
        description:
          "Keeps you signed in, keeps your bag intact, and secures checkout. These cannot be switched off.",
      },
      preferences: {
        name: "Preferences",
        description:
          "Remembers your language, region, and the fragrances you have recently viewed.",
      },
    },
  },
};

/**
 * The contract every locale must satisfy.
 *
 * Deliberately inferred without `as const`: values widen to `string`, so other
 * locales are checked for *shape* (every key present, none extra) rather than
 * being forced to equal the English text.
 */
export type Dictionary = typeof en;
