/**
 * Arabic dictionary.
 *
 * Typed as `Dictionary`, so a missing or misspelled key is a compile error
 * rather than a silent English fallback at runtime.
 *
 * Register: Modern Standard Arabic in an editorial, luxury voice — the Arabic
 * equivalent of the Cinzel/Inter register used in English, not a literal
 * word-for-word rendering. Punctuation follows Arabic convention (`،` for
 * comma, `؛` for semicolon, `؟` for question mark).
 *
 * The brand name is kept as the Latin "KHEM" in headings that sit beside the
 * logo, and rendered as "كِيم" only inside running Arabic prose.
 */

import type { Dictionary } from "./en";

export const ar: Dictionary = {
  adminInventory: {
    initialStock: "المخزون الأولي",
    initialStockHelper: "يُسجَّل المخزون الأولي في سجل المخزون بوصفه الحركة الأولى. لإضافة المزيد لاحقًا، استخدم صفحة المخزون.",
    online: "المخزون",
    addStock: "إضافة مخزون",
    quantityToAdd: "الكمية المراد إضافتها",
    correctStock: "تصحيح المخزون",
    saveCorrection: "حفظ التصحيح",
    quantityWhole: "أدخل عددًا صحيحًا.",
    quantityPositive: "أدخل عددًا صحيحًا أكبر من صفر.",
    quantityNonNegative: "أدخل صفرًا أو عددًا صحيحًا موجبًا.",
    saved: "تم تسجيل حركة المخزون.",
    failed: "تعذّر تحديث المخزون. يُرجى المحاولة مجددًا.",
  },
  adminProduct: {
    newDescription: "الصور اختيارية هنا، ويمكن إضافتها أو تغييرها لاحقًا من صفحة المنتج.",
    gallerySaveFailed: "تم إنشاء المنتج، لكن تعذّر حفظ الصور. أضفها من هنا.",
    regenerateSku: "إعادة إنشاء الرمز من الاسم",
    skuChangedWarning: "يؤثر تغيير الرمز في تقارير المبيعات المستقبلية. وتحتفظ سجلات المبيعات السابقة بالرمز المسجّل وقت البيع.",
  },
  common: {
    readMore: "اقرأ المزيد",
    discover: "اكتشف",
    explore: "استكشف",
    shopNow: "تسوّق الآن",
    viewAll: "عرض الكل",
    learnMore: "اعرف المزيد",
    back: "رجوع",
    close: "إغلاق",
    loading: "جارٍ التحميل",
    comingSoon: "قريبًا",
    minRead: "مدة القراءة: {minutes} د",
  },

  nav: {
    collections: "المجموعات",
    worldOfKhem: "عالم كِيم",
    stockists: "نقاط البيع",
    menu: "القائمة",
    discover: "اكتشف",
    boutique: "البوتيك",
    featured: "المميّز",
    quickAccess: "وصول سريع",
    newArrival: "وصل حديثًا",
    ourCollections: "مجموعاتنا",
    search: "بحث",
    cart: "حقيبة التسوّق",
    cartCount: "حقيبة التسوّق، {count} من القطع",
    cartCountOne: "حقيبة التسوّق، عنصر واحد",
    account: "الحساب",
    accountMenu: "قائمة الحساب",
    dashboard: "لوحة حسابك",
    adminDashboard: "لوحة الإدارة",
    signIn: "تسجيل الدخول",
    signOut: "تسجيل الخروج",
    openMenu: "فتح القائمة",
    closeMenu: "إغلاق القائمة",
    back: "العودة إلى {name}",
    checkoutLabel: "إتمام الطلب",
    backToBag: "العودة إلى حقيبتك",
    secure: "دفع آمن",
    featuredProduct: "SUNLIT CITRINE",
    featuredCollectionAlt: "مجموعة سيجنتشر",
    fromTheJournal: "من المجلّة",
    journalLabel: "المجلّة",
    featuredArticleTitle: "كيمياء العطر في مصر القديمة",
    featuredArticleAlt: "التراث",
    collectionItems: {
      allProducts: {
        label: "كل المنتجات",
        desc: "عالم كِيم كاملًا في مكان واحد",
      },
      signature: {
        label: "مجموعة سيجنتشر",
        desc: "توقيع يُكتب بالعطر",
      },
      gemstone: {
        label: "مجموعة الأحجار الكريمة",
        desc: "بريق الأحجار الكريمة في عطر",
      },
      noir: {
        label: "مجموعة نور",
        desc: "الوجه الأعمق للدار",
      },
      oriental: {
        label: "شرقي",
        desc: "حيث يتحوّل الغموض إلى عطر",
      },
      floral: {
        label: "زهري",
        desc: "حيث تخفي البتلات أسرارها",
      },
      fresh: {
        label: "منعش",
        desc: "نفَس من النقاء الخالد",
      },
      woody: {
        label: "خشبي",
        desc: "حيث تلتقي الأرض بالخلود",
      },
      gourmand: {
        label: "حلو",
        desc: "دفء شهيّ بأناقة هادئة",
      },
      allFragrances: {
        label: "كل العطور",
        desc: "كل عطور كِيم في مكان واحد",
      },
      allScentProfiles: {
        label: "كل العائلات العطرية",
        desc: "العائلات الخمس جنبًا إلى جنب",
      },
      bodyCare: {
        label: "كل منتجات العناية بالجسم",
        desc: "طقوس للبشرة",
      },
      bodyMist: {
        label: "معطّر الجسم",
        desc: "عطرك المفضّل بلمسة أخفّ",
      },
      hairMist: {
        label: "معطّر الشعر",
        desc: "عطرك المفضّل يرافق شعرك",
      },
    },
    /** "All {name}" — the first row of a category disclosure without one. */
    allOf: "كل {name}",
    collectionGroups: {
      fragrances: "العطور",
      scentProfiles: "العائلات العطرية",
      bodyCare: "العناية بالجسم",
    },
    worldItems: {
      heritage: { label: "تراثنا" },
      craftsmanship: { label: "الحرفية" },
      ingredients: { label: "المكوّنات" },
      journal: { label: "المجلّة" },
      about: { label: "عن كِيم" },
    },
    quickAccessItems: {
      newArrival: "وصل حديثًا",
      discoverySets: "أطقم الاكتشاف",
      giftSets: "أطقم الهدايا",
      bestSellers: "الأكثر مبيعًا",
    },
  },

  footer: {
    brandBlurb:
      "دار عطور مصرية فاخرة تحوّل التاريخ والأسطورة والحرفة القديمة إلى عطور معاصرة لا يطويها الزمن.",
    collections: "المجموعات",
    worldOfKhem: "عالم كِيم",
    myAccount: "حسابي",
    // The New Cairo flagship is not open yet (owner, 2026-12-12).
    boutique: "البوتيك · يُفتتح قريبًا",
    boutiqueAddress: "القاهرة الجديدة\nالقاهرة، مصر",
    rights: "© {year} دار عطور كِيم. جميع الحقوق محفوظة.",
    craftedIn: "صُنع بإتقان في القاهرة",
    logoAlt: "عطور كِيم — جوهر التراث",
    links: {
      theJournal: "المجلّة",
      stockists: "نقاط البيع",
      contact: "تواصل معنا",
      myAccount: "حسابي",
      myOrders: "طلباتي",
      trackOrder: "تتبّع الطلب",
      returns: "الإرجاع والاستبدال",
      privacyPolicy: "سياسة الخصوصية",
      termsConditions: "الشروط والأحكام",
      cookiePolicy: "سياسة ملفات تعريف الارتباط",
    },
  },

  home: {
    meta: {
      // The brand as a title is "عطور كيم" — the `[locale]` title template,
      // the Organization `alternateName` — with the Latin "KHEM" beside it, so
      // the Arabic home page names the brand in the script on the bottles too
      // (prompts/google-merchant-feed.md, D13). Running prose keeps "كِيم".
      title: "عطور كيم KHEM | عطور مصرية فاخرة",
      description:
        "كِيم دار عطور مصرية فاخرة من القاهرة، تستلهم عطورها من مصر القديمة. اكتشف مجموعات سيجنتشر ونور والأحجار الكريمة، مع توصيل داخل مصر خلال 3 أيام.",
    },
    hero: {
      tagline: "جوهر التراث",
      exploreCollections: "استكشف المجموعات",
      findScent: "اعثر على عطرك",
      ourStory: "قصّتنا",
      scroll: "مرّر للأسفل",
      /** انظر التعليق في النسخة الإنجليزية: أدوات واجهة الحملة المصوّرة. */
      region: "الحملة المميّزة",
      slide: "اعرض الشريحة {index} من {total}",
      pause: "أوقف العرض مؤقتًا",
      play: "استأنف العرض",
      video: "فيلم حملة كِيم",
    },
    collections: {
      eyebrow: "مجموعاتنا",
      heading: "عالم من العطور",
      ordinal: "المجموعة {ordinal}",
      pieces: "{count} من القطع",
      piecesOne: "قطعة واحدة",
      byScent: "تسوّق حسب العائلة العطرية",
      all: "الكل",
      sliderLabel: "مجموعاتنا",
      previous: "المجموعة السابقة",
      next: "المجموعة التالية",
    },
    essences: {
      sliderLabel: "الأكثر مبيعًا",
      previous: "العطر السابق",
      next: "العطر التالي",
      eyebrow: "الأكثر حبًّا",
      heading: "الأكثر مبيعًا",
      viewAll: "عرض الكل",
      empty: "يجري تحضير عطور جديدة. نرجو العودة قريبًا.",
    },
    story: {
      eyebrow: "تراثنا",
      headingLine1: "وُلدت من",
      headingLine2: "مهد الحضارة",
      body1:
        "تستمدّ كِيم اسمها من «كيميت»، الاسم المصري القديم للأرض السوداء — تربة النيل الخصبة التي قامت عليها واحدة من أعظم حضارات التاريخ. ومن هذا الإرث نحوّل المكوّنات المقدّسة والعمارة والرموز المصرية القديمة إلى عطور فاخرة معاصرة.",
      body2:
        "كل عطر ذكرى تُروى من جديد — جسر بين الماضي والحاضر.",
      cta: "اكتشف قصّتنا",
      imageAlt: "نقوش مصرية قديمة في ضوء خافت دافئ",
    },
    craft: {
      eyebrow: "الحرفة",
      heading: "إتقان في كل قطرة",
      lede: "من الزيوت الطبيعية القادمة من غراس إلى الزجاجة التي تُنهى يدويًا في القاهرة، كل تفصيل محسوب بعناية.",
      cta: "اعرف المزيد",
    },
    featured: {
      eyebrow: "وصل حديثًا",
      cta: "اكتشف {name}",
    },
    ingredients: {
      eyebrow: "المكوّنات",
      heading: "أنفَس ما في الطبيعة",
      viewAll: "عرض كل المكوّنات",
      from: "من {origin}",
    },
    journal: {
      sliderLabel: "من المجلّة",
      previous: "المقال السابق",
      next: "المقال التالي",
      eyebrow: "مجلّة كِيم",
      heading: "حكايات العطر",
      cta: "اقرأ المجلّة",
    },
    newsletter: {
      eyebrow: "دعوة خاصة",
      heading: "انضم إلى الدائرة الخاصة",
      lede: "كن أول من يعرف بالعطور الجديدة، واحصل على عروض خاصة وحكايات من أتيليه كِيم.",
    },
    editorial: {
      heroEyebrow: "دار عطور · القاهرة",
      heroLede:
        "عطور مصرية فاخرة، مستوحاة من خمسة آلاف عام من تاريخ العطر في مصر.",
      discover: "اكتشف",
      read: "اقرأ",
    },
    gallery: {
      rail: "الأقسام",
      allCollections: "كل المجموعات",
      findBoutique: "نقاط البيع",
      voices: "آراء",
    },
  },

  collections: {
    /* انظر التعليق في النسخة الإنجليزية. */
    campaign: "{count} من القطع بسعر مخفّض.",
    campaignOne: "قطعة واحدة بسعر مخفّض.",
    meta: {
      title: "المجموعات",
      description:
        "كتالوج كِيم كاملًا: تصفّح حسب المجموعة — سيجنتشر ونور والأحجار الكريمة — إلى جانب العناية بالجسم وأطقم الاكتشاف والهدايا.",
      ogTitle: "المجموعات | عطور كِيم كاملة",
      ogDescription:
        "كل ما تصنعه كِيم في مكان واحد: ثلاث مجموعات عطرية، والعناية بالجسم، وأطقم الاكتشاف والهدايا.",
    },
    all: {
      name: "كل المنتجات",
      description:
        "كل ما تصنعه الدار في مكان واحد: العطور، والعناية بالجسم، وأطقم الهدايا.",
    },
    home: "الرئيسية",
    countLabel: "{count} من العطور",
    countLabelAll: "{count} من القطع",
    filterLabel: "تصفية الكتالوج",
    facets: {
      "new-arrivals": "وصل حديثًا",
      "best-sellers": "الأكثر مبيعًا",
    },
    activeState: {
      filteredBy: "التصفية: {name}",
      sortedBy: "الترتيب: {name}",
      clear: "إلغاء",
    },
    merchPages: {
      "best-sellers": {
        name: "الأكثر مبيعًا",
        description:
          "القطع التي لا تبقى على الرفّ طويلًا — اختارها عملاؤنا من كل مجموعاتنا.",
        bannerAlt: "رخام أسود يضيئه ضوء جانبي، تتخلله عروق ذهبية شاحبة",
        meta: {
          title: "الأكثر مبيعًا",
          description:
            "أكثر قطع كِيم طلبًا من كل المجموعات: العطور، والعناية بالجسم، وأطقم الهدايا.",
          ogTitle: "الأكثر مبيعًا | KHEM",
          ogDescription: "ما يختاره عملاؤنا أكثر من غيره، من كل مجموعات كِيم.",
        },
      },
    },
    productTypes: {
      bodyMist: {
        name: "معطّر الجسم",
        description:
          "عطور سيجنتشر بلمسة أخفّ للبشرة. رذاذ ناعم تستخدمه وحده طوال اليوم، أو قبل العطر الذي يحمل الاسم نفسه ليدوم أطول.",
        meta: {
          title: "معطّر الجسم",
          description:
            "معطّرات الجسم من كِيم بعطور سيجنتشر الأربعة: ONYX NIGHT، SUNLIT CITRINE، IVORY TEMPLE، SILK SERENITY. خفيفة بما يكفي لتُستخدم وحدها، ومصنوعة لتُرشّ قبل العطر الذي يحمل الاسم نفسه.",
          ogTitle: "معطّر الجسم | كِيم",
          ogDescription:
            "عطور سيجنتشر، أخفّ وأقرب إلى البشرة.",
        },
      },
      hairMist: {
        name: "معطّر الشعر",
        description:
          "عطور كِيم مصنوعة للشعر. أخفّ من العطر، يتحرّك مع شعرك ويترك أثره حيث تمرّ.",
        meta: {
          title: "معطّر الشعر",
          description:
            "معطّرات الشعر من كِيم بعطور سيجنتشر الأربعة. تُستخدم وحدها أو مع العطر الذي يحمل الاسم نفسه.",
          ogTitle: "معطّر الشعر | كِيم",
          ogDescription:
            "عطور كِيم، يحملها شعرك.",
        },
      },
    },
    scentProfiles: {
      oriental: {
        name: "شرقي",
        description:
          "عالم من الدفء والعمق والغموض. تتكشف العطور الشرقية عبر الراتنجات الغنية، والأخشاب النفيسة، والتوابل، والعنبر، والمسك الحسي؛ لتصنع أثراً آسراً يلتقي فيه سحر الماضي برقيّ الحاضر.",
        bannerAlt: "نقش معبد محفور لحاملي القرابين بأوانيهم",
        meta: {
          title: "العطور الشرقية",
          description:
            "تركيبات كِيم القائمة على الراتنج والعنبر والبخور — الدفء الذي بدأت به الدار.",
          ogTitle: "شرقي | KHEM",
          ogDescription: "راتنج وعنبر وبخور. أدفأ عطور كِيم.",
        },
      },
      floral: {
        name: "زهري",
        description:
          "تعبير عن الجمال في أبهى لحظاته. تكشف العطور الزهرية عن طبقات من الورد والياسمين والسوسن وزهر البرتقال والبتلات الرقيقة، لتنتقل من إشراقة ناعمة إلى أناقة عميقة آسرة.",
        bannerAlt: "زهرة زعفران متفتّحة في ظلّ عميق",
        meta: {
          title: "العطور الزهرية",
          description:
            "تركيبات كِيم القائمة على الياسمين والورد وزهر البرتقال، بأناقة هادئة.",
          ogTitle: "زهري | KHEM",
          ogDescription: "ياسمين وورد وزهر برتقال، بلمسة ناعمة.",
        },
      },
      fresh: {
        name: "منعش",
        description:
         "خفيف، نابض بالحياة، وراقٍ بلا تكلّف. توقظ العطور المنعشة الحواس بنفحات الحمضيات والأعشاب العطرية واللمسات المائية والخضراء؛ مستحضرةً إحساس الهواء النقي، والضوء، والبدايات المتجددة.",
        bannerAlt: "موج فيروزي ينكسر على رمل شاحب، مرئيًّا من علٍ",
        meta: {
          title: "العطور المنعشة",
          description:
            "تركيبات كِيم القائمة على الحمضيات ونسيم البحر والأوراق الخضراء — خفيفة ومنعشة وثابتة.",
          ogTitle: "منعش | KHEM",
          ogDescription: "حمضيات ونسيم بحر وأوراق خضراء. خفّة تدوم.",
        },
      },
      woody: {
        name: "خشبي",
        description:
          "متجذّر في الطبيعة، صاغه الزمن. تكشف العطور الخشبية عن شخصية الأرز والصندل والفيتيفر والعود والأخشاب العميقة، في تركيبات تعبّر عن الدفء والقوة والرقي الهادئ.",
        bannerAlt: "ضوء شمس منخفض يتخلّل غابة صنوبر",
        meta: {
          title: "العطور الخشبية",
          description:
            "تركيبات كِيم القائمة على العود والصندل والأرز — المواد التي تمنح العطر ثباته.",
          ogTitle: "خشبي | KHEM",
          ogDescription: "عود وصندل وأرز. أساس عطور كِيم.",
        },
      },
      gourmand: {
        name: "حلو",
        description:
          "احتفاء بالثراء والإغراء. تحوّل نفحات الفانيليا والكراميل والكاكاو والبرالين والعسل والتوابل الدافئة إلى تركيبات عطرية راقية تستحضر المتعة والدفء ورغبةً يصعب نسيانها.",
        bannerAlt: "كوب عسل إلى جانب زهر وفاكهة مجفّفة في ضوء خافت",
        meta: {
          title: "العطور الحلوة",
          description:
            "تركيبات كِيم القائمة على العسل والفانيليا والفاكهة المجفّفة — دافئة وشهيّة دون إفراط في الحلاوة.",
          ogTitle: "حلو | KHEM",
          ogDescription: "عسل وفانيليا وفاكهة مجفّفة.",
        },
      },
    },
    sortBy: "الترتيب:",
    resultCount: "{count} نتيجة",
    resultCountOne: "نتيجة واحدة",
    showing: "عرض {shown} من {total}",
    showMore: "عرض المزيد",
    sortOptions: {
      featured: "المميّزة",
      priceAsc: "السعر: من الأقل إلى الأعلى",
      priceDesc: "السعر: من الأعلى إلى الأقل",
    },
    tabAll: "الكل",
    addToBag: "أضف {name} إلى الحقيبة",
    soldOut: "نفدت كمية {name}",
    empty: "يجري تحضير عطور جديدة. عد إلينا قريبًا.",
    card: {
      turn: "اقلب بطاقة {name}",
      add: "أضف",
      families: "العائلات العطرية",
      naturalOils: "زيوت طبيعية · غراس",
    },
  },

  about: {
    meta: {
      title: "عن الدار",
      description:
        "تأسّست كِيم في القاهرة عام 2025 لصناعة عطور استثنائية من مكوّنات استثنائية، مستوحاة من الحضارة التي أهدت العالم العطر.",
      ogTitle: "عن كِيم | إرث عريق برؤية معاصرة",
      ogDescription:
        "المؤسّس والرسالة والرؤية وراء كِيم — دار عطور مصرية فاخرة تصل خمسة آلاف عام من فن العطر بعالم اليوم.",
    },
    hero: {
      eyebrow: "عن كِيم",
      headingLine1: "إرثٌ عريق",
      headingLine2: "برؤية معاصرة",
      lede: "تأسّست كِيم في القاهرة عام 2025 برسالة واحدة: صناعة عطور استثنائية من أجود المكوّنات، مستوحاة من أعظم حضارة عرفها التاريخ.",
      primary: "حكايتنا",
      secondary: "تسوّق المجموعات",
      foundedLabel: "التأسيس",
      foundedValue: "القاهرة، مصر · 2025",
      taglineLabel: "الشعار",
      taglineValue: "جوهر التراث",
      imageAlt:
        "زجاجة KYPHI من كِيم على قاعدة من الرخام الأسود، تحت قوس حجري منقوش يغمره ضوء ذهبي",
    },
    marquee: [
      "كيميت",
      "الأرض السوداء",
      "جوهر التراث",
      "صُنع في القاهرة",
      "فخامة مصرية معاصرة",
    ],
    name: {
      eyebrow: "الاسم",
      word: "كيميت",
      subtitle: "أرض التربة السوداء",
      lead: "تستمدّ كِيم اسمها من «كيميت»، الاسم المصري القديم للأرض السوداء — تربة النيل الخصبة التي أهدت العالم أولى عطوره.",
      body: "نستلهم خمسة آلاف عام من فن العطر المصري، من بخور الكيفي في المعابد إلى مجموعة نور. لا نراه قطعة في متحف، بل لغة حيّة نصوغها بأسلوب اليوم.",
      link: "اكتشف تراثنا",
    },
    facts: {
      heading: "كِيم بالأرقام",
    },
    founders: {
      eyebrow: "المؤسّس",
      heading: "محمد حسّان",
      role: "المؤسّس وصانع العطور · دبي — القاهرة",
      body1:
        "محمد حسّان صانع عطور ومؤسس كِيم. بدأ مسيرته في دبي، حيث عمل مع عملاء من أنحاء العالم واكتسب خبرة واسعة في ابتكار العطور لدور عطور راقية.",
      body2:
        "وكرّس شغفه لأعرق تقاليد العطر في التاريخ، فأعاد إحياء إرث العطور المصرية القديمة بروح فاخرة معاصرة.",
      quote:
        "نحن لا نعيد صناعة التاريخ، بل نترجمه إلى لغة يستطيع الحاضر أن يشعر بها.",
      quoteAuthor: "محمد حسّان",
      imageAlt:
        "محمد حسّان إلى طاولة الأتيليه، يقطّر زيتًا عطريًا في قارورة من الكريستال",
    },
    principles: {
      eyebrow: "ما نؤمن به",
      heading: "مبادئ الدار",
      lede: "القناعات التي توجّه كل عطر من كِيم، من أول مادة خام حتى الفحص الأخير.",
    },
    timeline: {
      eyebrow: "تاريخ العطر",
      heading: "خمسة آلاف عام، وخيط واحد",
      link: "اكتشف تراثنا",
    },
    craft: {
      eyebrow: "الحرفية",
      heading: "إتقان في كل قطرة",
      link: "استكشف المراحل",
    },
    promise: {
      eyebrow: "وعد كِيم",
      heading: "فخامة مصرية معاصرة",
      lede: "عطور تليق بالتاريخ — تُركَّب في القاهرة بروح معاصرة.",
    },
    visit: {
      eyebrow: "من القاهرة إلى العالم",
      heading: "اختبر كِيم عن قرب",
      boutiqueTitle: "البوتيك",
      boutiqueLink: "يُفتتح قريبًا · نقاط البيع",
      consultationTitle: "استشارة خاصة",
      consultationBody:
        "يرافقك خبراء العطور لدينا بين عطور كِيم كلها لتجد عطرك.",
      consultationLink: "احجز موعدًا",
      stockistsTitle: "نقاط البيع",
      stockistsBody: "بوتيك كِيم الأول في القاهرة الجديدة يُفتتح قريبًا، ويليه بوتيك دبي.",
      stockistsLink: "ابحث عن نقطة بيع",
    },
    cta: {
      heading: "اختبر كِيم",
      lede: "ابدأ بعطر واحد، أو اكتشف عطور الدار كلها مع طقم الاكتشاف.",
      primary: "تسوّق الآن",
      secondary: "تراثنا",
    },
  },

  contact: {
    meta: {
      title: "تواصل معنا",
      description:
        "تواصل مع كِيم للاستفسار عن العطور أو دعم الطلبات أو الطلبات الخاصة أو لحجز استشارة خاصة.",
      ogTitle: "تواصل مع كِيم",
      ogDescription:
        "تواصل مع فريق كِيم في القاهرة: الاستفسارات، ودعم الطلبات، والصحافة، والبيع بالجملة، والاستشارات الخاصة.",
    },
    hero: {
      eyebrow: "نحن هنا",
      headingLine1: "تواصل مع",
      headingLine2: "كِيم",
      lede: "فريقنا جاهز للإجابة عن أسئلتك حول عطورنا، ومساعدتك في طلباتك، وترتيب استشارات خاصة، أو مناقشة الطلبات المصمّمة خصيصًا.",
    },
    form: {
      eyebrow: "أرسل رسالة",
      headingLine1: "كيف يمكننا",
      headingLine2: "خدمتك؟",
    },
    consultation: {
      eyebrow: "استشارة خاصة",
      heading: "اختبر كِيم عن قرب",
      body: "احجز استشارة عطرية خاصة، وسيرافقك خبراء العطور لدينا بين عطور كِيم كلها حتى تجد عطرك.",
      cta: "اطلب موعدًا",
    },
    social: {
      eyebrow: "تابع كِيم",
      profileLabel: "كِيم على {platform}",
    },
  },

  craftsmanship: {
    meta: {
      title: "الحرفية",
      description:
        "ست مراحل ومعيار واحد لا يقبل المساومة: زيوت طبيعية من غراس، وتركيب في القاهرة، وتعبئة وختم باليد، وتغليف، وفحص أخير بأنف صانع العطر.",
      ogTitle: "الحرفية | إتقان في كل قطرة",
      ogDescription:
        "كيف يُصنع عطر كِيم: ثلاثة أشهر، وأكثر من مئة تجربة تركيب، وزجاجة تُنهى باليد.",
    },
    hero: {
      eyebrow: "فن كِيم",
      headingLine1: "إتقان في",
      headingLine2: "كل قطرة",
      lede: "ست مراحل. معيار واحد لا يقبل المساومة. صناعة عطر من كِيم رحلة تمتدّ ثلاثة أشهر، وتطلب الدقّة في كل خطوة.",
      scrollHint: "استكشف المراحل",
    },
    steps: {
      label: "المرحلة {number}",
    },
    cta: {
      eyebrow: "النتيجة",
      heading: "عطور تليق بالتاريخ",
      lede: "ثلاثة أشهر من العمل. مئات القرارات. زجاجة واحدة. اكتشف العطور التي تستحق كل خطوة.",
      primary: "تسوّق المجموعات",
      secondary: "مكوّناتنا",
    },
  },

  heritage: {
    meta: {
      title: "تراثنا",
      description:
        "تستمدّ كِيم اسمها من «كيميت»، الاسم المصري القديم للأرض السوداء. خمسة آلاف عام من فن العطر المصري، من الكيفي إلى مجموعة نور.",
      ogTitle: "تراثنا | أرض الطين الأسود",
      ogDescription:
        "خط زمني للعطر يمتد خمسة آلاف عام من كيفي المعابد وبردية إيبرس إلى تأسيس كِيم في القاهرة.",
    },
    hero: {
      eyebrow: "تراثنا",
      headingLine1: "أرض",
      headingLine2: "الطين الأسود",
      lede: "تستمدّ كِيم اسمها من «كيميت»، الاسم المصري القديم لمصر، ومعناه «الأرض السوداء» — التربة الداكنة الخصبة التي كان يتركها فيضان النيل كل عام. ومن هذه الأرض نبدأ.",
    },
    philosophy: {
      eyebrow: "الفلسفة",
      heading: "«نحن لا نستعيد الماضي، بل نستحضر روحه في الحاضر».",
      body1:
        "لم يكن العطر في مصر القديمة زينةً فحسب، بل كان جزءًا من العبادة والطبّ والطقوس والهوية. كانت المعابد تحرق الكيفي عند الغروب، ويُدهن الموتى بالزيوت الثمينة. كان العطر لغة المقدّس.",
      body2:
        "في كِيم نقترب من هذا الإرث باحترام. ندرس التركيبات القديمة والمواد التي قامت عليها، ونصوغ عطورنا من زيوت طبيعية من غراس، لنصنع ما يكرّم الماضي دون أن يبقى أسيرًا له.",
    },
    quoteBand:
      "كل نقش كان دعاءً، وكل طقس كان قصيدة، وكل عطر كان جسرًا بين الإنسان والمقدّس.",
    timeline: {
      eyebrow: "خمسة آلاف عام",
      heading: "خط زمني للعطر",
    },
    values: {
      eyebrow: "قيمنا",
      heading: "بماذا نؤمن",
    },
    cta: {
      eyebrow: "استكشف عالمنا",
      heading: "ابدأ رحلتك",
      primary: "تسوّق المجموعات",
      secondary: "حرفيّتنا",
    },
  },

  ingredients: {
    meta: {
      title: "المكوّنات",
      description:
        "العود واللبان والزعفران والنيرولي والعنبر والسوسن الأسود — المواد الطبيعية النادرة وراء كل عطر من كِيم ومن أين يأتي كل منها.",
      ogTitle: "المكوّنات | أنفَس ما في الطبيعة",
      ogDescription:
        "المواد الخام في كِيم: منشؤها، وعائلتها العطرية، وندرتها، والعطور التي تبنيها.",
    },
    hero: {
      eyebrow: "المواد الخام",
      headingLine1: "أنفَس ما",
      headingLine2: "في الطبيعة",
      lede: "يبدأ كل عطر من كِيم بالتزام لا يقبل المساومة بجودة المكوّنات. نعتمد على زيوت طبيعية معتمدة من دار زيوت عطرية في غراس بفرنسا.",
    },
    cta: {
      eyebrow: "اختبرها بنفسك",
      heading: "مكوّنات نادرة. عطور حيّة.",
      lede: "تجتمع هذه المواد في عطور كِيم، في تركيبات مستلهمة من خمسة آلاف عام من تاريخ العطر في مصر.",
      primary: "اكتشف العطور",
    },
  },

  journal: {
    meta: {
      title: "المجلّة",
      description:
        "مجلّة كِيم — مقالات عطرية عن فن العطور المصري، والمكوّنات النادرة، والحرفة وراء كل قارورة.",
      ogTitle: "مجلّة كِيم | حكايات العطر",
      ogDescription:
        "مقالات تحريرية عن فن العطور المصري القديم، واستقدام المواد النادرة، والحياة داخل أتيليه كِيم.",
    },
    eyebrow: "مجلّة كِيم",
    heading: "حكايات العطر",
    featured: "مقال مميّز",
    readArticle: "اقرأ المقال",
    read: "اقرأ",
    empty: "لا توجد مقالات في هذا التصنيف بعد. نرجو العودة قريبًا.",

    article: {
      journal: "المجلّة",
      breadcrumbLabel: "مسار التصفّح",
      backToJournal: "العودة إلى المجلّة",
      related: {
        eyebrow: "تابع القراءة",
        heading: "من المجلّة",
      },
    },
  },

  stockists: {
    meta: {
      title: "نقاط البيع",
      description:
        "اعثر على كِيم على أرض الواقع: البوتيك الرئيسي في القاهرة الجديدة، يُفتتح قريبًا، وشركاء البيع الذين يقتنون عطور الدار.",
      ogTitle: "نقاط البيع | اعثر على كِيم",
      ogDescription:
        "أين تختبر كِيم بنفسك: البوتيك الرئيسي في القاهرة الجديدة، يُفتتح قريبًا، وكل شريك بيع يقتني عطور الدار.",
    },
    hero: {
      eyebrow: "اعثر على كِيم",
      heading: "نقاط البيع",
    },
    filterLabel: "تصفية حسب المنطقة",
    regionAll: "كل المناطق",
    regions: {
      middleEast: "الشرق الأوسط",
      europe: "أوروبا",
      americas: "الأمريكتان",
      asiaPacific: "آسيا والمحيط الهادئ",
    },
    types: {
      flagship: "البوتيك الرئيسي",
      boutique: "بوتيك",
      retailPartner: "شريك بيع",
      departmentStore: "متجر متعدد الأقسام",
    },
    countOne: "موقع واحد",
    countOther: "{count} من المواقع",
    openingSoon: "بوتيكاتنا تُفتتح قريبًا",
    address: "العنوان",
    telephone: "الهاتف",
    hours: "ساعات العمل",
    directions: "احصل على الاتجاهات",
    directionsFor: "احصل على الاتجاهات إلى {name}",
    comingSoon: "يفتح قريبًا",
    empty:
      "لا توجد نقاط بيع في هذه المنطقة بعد. يُعلن عن البوتيكات الجديدة هنا أولًا.",
    partners: {
      eyebrow: "شركاؤنا",
      heading: "شركاء البيع",
    },
    wholesale: {
      eyebrow: "اقتنِ كِيم",
      heading: "استفسارات الجملة والشراكات",
      lede: "نختار شركاءنا بعناية من تجار التجزئة الذين يشاركوننا التزامنا بالفخامة والأصالة وأرقى معايير تجربة العميل.",
      cta: "تواصل مع فريق التجارة",
    },
  },

  ingredientsExplorer: {
    closeDetails: "إغلاق تفاصيل {name}",
    foundIn: "يدخل في",
    rareFacts: "حقائق نادرة",
    showAll: "عرض الكل ({count})",
    showLess: "عرض أقل",
  },

  contactForm: {
    successHeading: "تم استلام رسالتك",
    successBody: "سنردّ عليك خلال 24 ساعة. شكرًا لتواصلك معنا.",
    yourName: "اسمك",
    emailAddress: "البريد الإلكتروني",
    nameRequired: "يرجى إدخال اسمك.",
    nameTooLong: "يرجى اختصار الاسم.",
    emailInvalid: "يرجى إدخال بريد إلكتروني صحيح.",
    subjectInvalid: "يرجى اختيار موضوع من القائمة.",
    messageRequired: "يرجى كتابة رسالتك.",
    messageTooShort: "يرجى كتابة عشرة أحرف على الأقل.",
    messageTooLong: "يرجى اختصار رسالتك إلى 4000 حرف أو أقل.",
  },

  legal: {
    cookiePolicy: {
      title: "سياسة ملفات تعريف الارتباط",
      description:
        "كل ملف تعريف ارتباط تستخدمه كِيم ووظيفته — الأساسية والتفضيلات — وكيف نُحصي الزيارات دونها. لا ملفات إعلانية ولا شبكات إعلانات.",
      ogTitle: "سياسة ملفات تعريف الارتباط | كِيم",
      ogDescription:
        "صفحة قصيرة، لأننا نستخدم عددًا قليلًا من ملفات تعريف الارتباط. إليك كل ملف ووظيفته.",
    },
    privacyPolicy: {
      title: "سياسة الخصوصية",
      description:
        "ما تجمعه كِيم من بيانات ولماذا، وكيف تتحكّم فيها — ومع من نشاركها، وكم نحتفظ بها.",
      ogTitle: "سياسة الخصوصية | كِيم",
      ogDescription:
        "كيف تتعامل دار عطور كِيم مع معلوماتك الشخصية، وما لك من حقوق عليها.",
    },
    returnExchange: {
      title: "الإرجاع والاستبدال",
      description:
        "كيفية إلغاء طلب من كِيم أو إرجاعه أو استبداله، وما ينبغي فعله إذا وصل الطرد تالفًا أو خاطئًا.",
      ogTitle: "الإرجاع والاستبدال | كِيم",
      ogDescription:
        "الإلغاء والإرجاع والاستبدال واسترداد المبالغ والطلبات التالفة — كل ما تحتاج معرفته.",
    },
    termsConditions: {
      title: "الشروط والأحكام",
      description:
        "الاتفاق بينك وبين دار عطور كِيم عند تقديم طلب — التسعير والتوصيل ومعلومات المنتج وسلامة العطور والقانون الحاكم.",
      ogTitle: "الشروط والأحكام | كِيم",
      ogDescription:
        "ما نلتزم به تجاهك وما نطلبه منك عند الطلب من دار عطور كِيم في القاهرة.",
    },
    document: {
      lastUpdated: "آخر تحديث {date}",
      contents: "المحتويات",
      questions: "أسئلة",
      questionsBody:
        "إن كان أي شيء في هذه الصفحة غير واضح، فراسلنا ويسعدنا أن نوضّحه لك.",
      emailUs: "راسلنا",
    },
  },

  product: {
    /* انظر التعليق في النسخة الإنجليزية: مبلغ التوفير ونسبته معًا. */
    promotion: {
      saving: "وفّر {amount} · خصم {percent}%",
    },
    collectionLabel: "مجموعة {name}",
    home: "الرئيسية",
    collections: "المجموعات",
    quantity: "الكمية",
    decreaseQuantity: "إنقاص الكمية",
    increaseQuantity: "زيادة الكمية",
    addToCart: "أضف إلى الحقيبة",
    buyNow: "اشترِ الآن",
    added: "أُضيف إلى الحقيبة",
    stickyBar: "شراء {name}",
    ratingLink: "التقييم {rating} من 5 بناءً على {count} من المراجعات. اقرأ المراجعات",
    keyIngredient: "المكوّن الأساسي · {name}",
    deliveryReturns: "التوصيل والإرجاع",
    deliveryReturnsLink: "اقرأ سياسة الإرجاع",
    deliveryTime: "يصل طلبك خلال {days} أيام",
    soldOut: "نفدت الكمية",
    inStock: "متوفر. يصل خلال {days} أيام",
    lowStock: "لم يتبقَّ سوى {count}",
    storyHeading: "الحكاية",
    includesHeading: "ما بداخل الصندوق",
    pyramidHeading: "هرم العطر",
    topNotes: "النفحات العليا",
    heartNotes: "نفحات القلب",
    baseNotes: "النفحات القاعدية",
    ingredientsHeading: "المكوّنات الأساسية",
    ingredientOrigin: "من {origin}",
    scentProfileHeading: "الطابع العطري",
    gallery: {
      label: "معرض صور {name}",
      thumbnail: "عرض الصورة {index} من {total}",
    },
    concentrations: {
      PARFUM: "بارفان",
      EXTRAIT_DE_PARFUM: "إكستريه دو بارفان",
      EAU_DE_PARFUM: "أو دو بارفان",
      ATTAR_OIL: "عطر زيتي",
    },
    productTypes: {
      PERFUME: "عطر",
      GIFT: "هدية",
      BOX: "طقم هدايا",
      ANTIQUE: "قطعة أثرية",
      DECORATIVE: "قطعة زينة",
      BODY_MIST: "معطّر الجسم",
      HAIR_MIST: "معطّر الشعر",
    },
    collectionKinds: {
      FRAGRANCE: "عطر",
      BODY: "العناية بالجسم",
      DISCOVERY: "طقم الاكتشاف",
      GIFT: "طقم هدايا",
    },
    trust: {
      delivery: {
        title: "توصيل مجاني",
        // `{amount}` — the stored minimum, formatted by the component. See the
        // note on the English tree.
        desc: "لجميع الطلبات التي تتجاوز {amount}",
      },
      packaging: {
        title: "تغليف فاخر",
        desc: "جاهز للإهداء",
      },
      noBlindBuy: {
        title: "لا شراء دون تجربة",
        desc: "جرّب العيّنة المرفقة قبل فتح الزجاجة",
      },
      // ⚠ See the English tree: `RETURN_WINDOW_DAYS`, the policy page and Merchant Center.
      returns: {
        title: "إرجاع خلال 7 أيام",
        desc: "للمنتجات المغلقة وغير المستخدمة",
      },
    },
    related: {
      eyebrow: "قد يعجبك أيضًا",
      heading: "اكتشف المجموعة",
    },
    comments: {
      eyebrow: "بكلماتهم",
      writeReview: "اكتب مراجعة",
      closeForm: "إغلاق",
      heading: "انطباعات",
      postingAs: "تكتب باسم {name}",
      guest: "ضيف",
      placeholder: "شاركنا كيف يستقر هذا العطر على بشرتك…",
      srLabel: "تعليقك",
      submit: "نشر التعليق",
      submitting: "جارٍ النشر",
      sent: "شكرًا لك. نُشر انطباعك.",
      bodyTooShort: "أضف بضع كلمات من فضلك",
      bodyTooLong: "يرجى ألا يتجاوز التعليق 1,200 حرف",
      deliveryError: "تعذّر نشر تعليقك. يرجى المحاولة مرة أخرى.",
      contentRequired: "اترك تقييمًا، أو بضع كلمات، أو كليهما",

      ratingLabel: "تقييمك",
      ratingOptional: "اختياري",
      ratingOutOf: "{rating} من 5",
      ratingClear: "مسح التقييم",
      ratingInvalid: "يرجى اختيار تقييم بين نجمة وخمس نجوم",
      ratingSummaryLabel: "متوسط التقييم",
      ratingCount: "{count} من التقييمات",
      ratingCountOne: "تقييم واحد",
      submitRating: "نشر التقييم",

      addPhotos: "إضافة صور",
      removePhoto: "إزالة الصورة {index}",
      photoLimit: "حتى 3 صور لكل تعليق",
      photoTooLarge: "يجب ألا يتجاوز حجم كل صورة 5 ميغابايت",
      photoType: "يجب أن تكون الصور بصيغة JPEG أو PNG أو WebP",
      photoAlt: "الصورة {index} من {name}",
      viewPhoto: "عرض الصورة {index} من {total}",
      lightboxLabel: "صور من {name}",
      photoCounter: "{index} / {total}",
      photoClose: "إغلاق الصور",
      photoPrevious: "الصورة السابقة",
      photoNext: "الصورة التالية",
    },
  },

  /** انظر التعليق في النسخة الإنجليزية: «اجعلها هدية». */
  gift: {
    open: "اجعلها هدية",
    openHint: "بطاقة مكتوبة بخط اليد · تغليف هدية مجاني",
    close: "إغلاق",
    to: "إلى",
    toPlaceholder: "اسم المُهدى إليه (اختياري)",
    message: "رسالتك",
    messageHint: "نكتبها بخط اليد على البطاقة.",
    messagePlaceholder: "كل عام وأنت بخير — مع حبي…",
    counter: "{count} / {max}",
    promise: "تغليف هدية مجاني · دون أي أسعار بالداخل",
    withCard: "أضف بطاقة مكتوبة بخط اليد",
    withCardHint: "أو أرسلها مغلّفة دون بطاقة.",
    addWrapped: "أضفها مغلّفة كهدية",
    wrapOnly: "تغليف هدية · بدون بطاقة",
    wrapOnlyPreview: "مغلّفة يدويًا، دون بطاقة بالداخل.",
    addCard: "أضف بطاقة",
    openHintCardOnly: "بطاقة مكتوبة بخط اليد، مجانًا",
    openHintWrapOnly: "تغليف هدية مجاني · دون أي أسعار بالداخل",
    promiseCardOnly: "مكتوبة بخط اليد · دون أي أسعار بالداخل",
    checkoutLedeCardOnly: "نكتب كل بطاقة بخط اليد في الأتيليه، ولا نضع أي أسعار داخل الطرد.",
    checkoutLedeWrapOnly: "نغلّف كل هدية يدويًا في الأتيليه، ولا نضع أي أسعار داخل الطرد.",
    preview: "البطاقة",
    previewEmpty: "ستظهر كلماتك هنا.",
    add: "أضفها كهدية",
    added: "أُضيفت كهدية",
    save: "حفظ البطاقة",
    cancel: "إلغاء",
    edit: "تعديل البطاقة",
    remove: "إلغاء الهدية",
    cardFor: "هدية إلى {name}",
    cardNoName: "بطاقة هدية",
    count: "بطاقات الهدايا: {count}",
    countOne: "بطاقة هدية واحدة",
    wrapRow: "تغليف الهدية",
    complimentary: "مجاني",
    messageRequired: "اكتب بضع كلمات للبطاقة.",
    unavailable: "لا تتوفّر زجاجات أخرى لإهدائها.",
    checkoutHeading: "هداياك",
    checkoutLede: "نغلّف كل هدية يدويًا في الأتيليه ونكتب كل بطاقة بخط اليد، ولا نضع أي أسعار داخل الطرد.",
    editInBag: "تعديل في الحقيبة",
    cashNote:
      "ملاحظة: في الدفع عند الاستلام سيطلب المندوب المبلغ ممن يستلم الطرد. إذا كانت الهدية ستصل مباشرةً إلى صاحبها، فالدفع بالبطاقة أو المحفظة يحافظ على المفاجأة.",
    confirmedHeading: "هداياك",
    confirmedNote: "تفاصيل هداياك موجودة أيضًا في رسالة التأكيد. إن لم تجدها في البريد الوارد، فألقِ نظرة على مجلد الرسائل غير المرغوب فيها.",
    badge: "هدية",
  },

  bodyCare: {
    meta: {
      title: "العناية بالجسم",
      description:
        "معطّرات للجسم والشعر تحمل عطور كِيم إلى ما هو أبعد من الزجاجة.",
      ogTitle: "العناية بالجسم | KHEM",
      ogDescription:
        "عرف المصريون القدماء أن الجمال طقس يومي. اجعل العطر جزءًا منه.",
    },
    eyebrow: "الطقس",
    titleLead: "العناية",
    titleAccent: "بالجسم",
    description:
      "عرف المصريون القدماء أن الجمال طقس يومي. تمتدّ مجموعة العناية بالجسم بعطور كِيم إلى ما هو أبعد من الزجاجة، لتبقى قريبة من بشرتك وشعرك.",
    ritual: {
      layering: {
        title: "طبقات العطر",
        body: "استخدم منتجات الجسم قبل عطرك لتضاعف حضوره وتطيل بقاءه طوال اليوم.",
      },
      natural: {
        title: "زيوت طبيعية",
        body: "زيوت عطرية طبيعية من غراس، في تركيبة خفيفة تناسب الاستخدام اليومي.",
      },
      practice: {
        title: "ممارسة الطقس",
        body: "صُمّم كل منتج ليجعل روتينك اليومي لحظة عناية بنفسك.",
      },
    },
    empty: "يجري تحضير طقوس جديدة. نرجو العودة قريبًا.",
  },


  ritual: {
    meta: {
      title: "الطقس",
      description:
        "العناية بالجسم من كِيم — كل منتج معروض بمكوّناته والحكاية التي وراءه.",
      ogTitle: "الطقس | KHEM",
      ogDescription:
        "صور وحكاية قصيرة لكل معطّر للجسم والشعر تصنعه الدار.",
    },
  },

  collectionsFlow: {
    controls: { previous: "السابق", next: "التالي", pause: "إيقاف مؤقت", play: "تشغيل" },
    tiers: { top: "المقدمة", heart: "القلب", base: "القاعدة" },
    numbers: [
      "صفر", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة",
      "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر", "عشرون",
    ],
    counts: { one: "عطر واحد", two: "عطران", few: "{count} عطور", many: "{count} عطرًا" },
    addToBag: "أضف إلى الحقيبة",
    addNamed: "أضف {name}",
    discover: "اكتشف",
    houses: {
      label: "المجموعات",
      choose: "اختر مجموعة",
      houseOf: "المجموعة {n} من {total}",
      compositions: "عطور",
      each: "للعطر",
      eachVolume: "للعطر، {volume}",
      from: "ابتداءً من",
      enter: "ادخل {name}",
      summary: "{houses} مجموعات · {count} عطرًا",
      procession: {
        eyebrow: "الموكب",
        title: "كل قنينة تصنعها الدار\nفي صف واحد.",
        body: "يتحرك الصف باستمرار. مرّر المؤشر فوقه ليتوقف، ثم اختر قنينة لتفتح صفحتها.",
      },
      door: {
        house: "المجموعة {n}",
        each: "للعطر",
        from: "ابتداءً من",
        enter: "ادخل المجموعة",
      },
    },
    signature: {
      label: "{name}، {count} عطور",
      choose: "اختر عطرًا",
      eyebrow: "{name} · {hour} · {n} / {total}",
      eyebrowNoHour: "{name} · {n} / {total}",
      hours: {
        dawn: "الفجر",
        morning: "الصباح",
        noon: "الظهيرة",
        afternoon: "العصر",
        sunset: "الغروب",
        night: "الليل",
      },
      show: "اعرض {name}",
      scenesEyebrow: "{name} · {count} مشاهد",
      scenesTitle: "على كل قنينة لوحة.\nوهنا تراها جنبًا إلى جنب.",
      scenesBody: "أول مجموعة للدار، صُنعت لتُوضع كل يوم. مرّر المؤشر فوق المشهد لترى نوتاته، واختره لتفتح صفحته.",
    },
    gemstone: {
      label: "{name}، {count} أحجار",
      choose: "اختر حجرًا",
      specimen: "القطعة رقم {n} / {total}",
      cabinetEyebrow: "الخزانة · {count} قطع",
      cabinetTitle: "قنينة شفافة واحدة.\n{count} أحجار من مصر القديمة.",
      cabinetBody: "الزجاج واحد لكل الأحجار، والحجر هو ما يحدد العطر. كل بطاقة تفتح صفحتها.",
    },
    noir: {
      label: "{name}، {count} عطور",
      choose: "اختر عطرًا",
      eyebrow: "الدار في أعمق ظلالها",
      ledgerEyebrow: "جنبًا إلى جنب",
      ledgerTitle: "{count} عطور مركّزة.\nاقرأها متقابلة.",
      ledgerBody: "بخور وراتنج وأخشاب نادرة، صُنعت للمساء. ومع عطرين فقط، أوضح مساعدة هي المقارنة المباشرة.",
      story: "الحكاية",
      price: "السعر",
    },
    rotunda: {
      label: "{name}، {count} عطور",
      choose: "اختر عطرًا",
      eyebrow: "المجموعة",
      counter: "{n} من {total} · {name}",
    },
    mists: {
      counter: "{kind} · {n} من {total}",
      label: "{name}، {count} معطّرات",
      trail: { eyebrow: "يبقى في الشعر", choose: "اختر معطّر الشعر" },
      hammam: { eyebrow: "لحظة ما بعد الماء", choose: "اختر معطّر الجسم" },
      threshold: {
        eyebrow: "الشعر والبشرة، تركيبة واحدة",
        label: "{name}، {count} تركيبات",
        choose: "اختر تركيبة",
        counter: "التركيبة · {n} من {total}",
        hair: "في الشعر",
        skin: "على البشرة",
        seam: "حرّك الفاصل بين الشعر والبشرة",
        even: "بالتساوي",
        moreHair: "مساحة أكبر للشعر",
        moreSkin: "مساحة أكبر للبشرة",
      },
      ledger: {
        eyebrow: "تركيبة واحدة، طقسان",
        title: "كل تركيبة للشعر وللبشرة",
        lede: "صُنعت كل تركيبة مرتين: مرة لتبقى في الشعر، ومرة لتستقر بخفة على البشرة. اختر واحدة، أو استخدم الاثنتين معًا.",
      },
    },
  },

  editions: {
    meta: {
      fragrances: "العطور",
      pieces: "الإبداعات",
      flacon: "القارورة",
      from: "ابتداءً من",
    },
    eyebrows: {
      signature: "الفصل الأول · أو دو بارفان",
      noir: "الفصل الثاني · عطور الليل",
      gemstone: "الفصل الثالث · الأحجار",
    },
    manifestoEyebrow: "الفصل",
    manifestos: {
      signature: "عطور لساعات النهار، من أول ضوء الصباح حتى وهج الظهيرة.",
      noir: "عمق الليل في زجاجة — للساعات التي تطلب المزيد.",
    },
    posters: {
      eyebrow: "المواد",
      title: "ممّا صُنع",
      kicker: "المادة",
      open: "اكتشف {name}",
    },
    spotlight: {
      eyebrow: "تحت الضوء",
      discover: "اكتشف",
    },
    stones: {
      label: "اختر حجرًا",
      all: "كل الأحجار",
      kicker: "الحجر",
    },
    sets: {
      eyebrow: "مُقدَّمة",
      title: "أطقم {name}",
    },
    discovery: {
      eyebrow: "ما زلت تختار؟",
      cta: "ابدأ بالطقم",
    },
    services: "خدمات الدار",
    shelf: "الرفّ",
    families: {
      eyebrow: "العائلات العطرية",
      title: "ابحث بما تحبّ",
      open: "افتح {name}",
      label: "اختر عائلة عطرية",
      page: {
        title: "العائلات العطرية",
        lede: "خمس عائلات، وخمس طرق مختلفة للإحساس بالعطر — اختر واحدة لترى عطورها ومعطّراتها ومكوّناتها.",
        metaDescription: "عائلات كِيم العطرية الخمس — الشرقية والزهرية والمنعشة والخشبية والحلوة — مع عطور ومعطّرات كل منها.",
      },
    },
    chapters: {
      label: "الفصول",
      number: "الفصل {n}",
      enter: "ادخل الفصل",
    },
    library: "مكتبة العطور",
    overview: "كل الإبداعات",
    profile: {
      eyebrow: "عائلة عطرية",
      groups: {
        wear: { title: "ارتدِه", sub: "الأو دو بارفان" },
        layer: { title: "اجعله طبقة", sub: "معطّرات الجسم" },
        carry: { title: "احمله", sub: "معطّرات الشعر" },
        other: { title: "أيضًا في العائلة", sub: "أطقم وغيرها" },
      },
    },
    body: {
      eyebrows: {
        bodyCare: "العناية بالجسم · طقسان",
        bodyMist: "العناية بالجسم · الفصل الأول · البشرة",
        hairMist: "العناية بالجسم · الفصل الثاني · الشعر",
      },
      mists: "المعطّرات",
      door: "ادخل",
      allRituals: "الطقسان معًا",
      filterLabel: "اعرض طقسًا",
      gestures: {
        eyebrow: "طريقة الاستخدام",
        skinTitle: "ثلاث لحظات للبشرة",
        hairTitle: "ثلاث لحظات للشعر",
        skin: [
          { title: "بعد الاستحمام", text: "على بشرة دافئة ورطبة، ليستقرّ العطر قبل أن ترتدي ملابسك." },
          { title: "قبل العطر", text: "رشّه حيث ستضع العطر، فيدوم كلاهما أطول." },
          { title: "خلال اليوم", text: "رشّة خفيفة تجدّد العطر — أخفّ منه، ولا تطغى عليه." },
        ],
        hair: [
          { title: "الفرشاة", text: "رشّ الفرشاة، ثم مرّرها في شعر جاف." },
          { title: "الرفع", text: "من مسافة كفّ، على الأطراف — لا على الجذور." },
          { title: "الحركة", text: "يتبعك العطر حين تلتفت، ويبقى حيث مررت." },
        ],
      },
      accord: {
        otherForms: "العطر نفسه بصيغ أخرى",
        here: "هذه الصفحة",
        lighter: "العطر نفسه، بتركيز أخفّ للشعر.",
        lighterSkin: "العطر نفسه، بتركيز أخفّ للبشرة.",
      },
    },
  },

  productStory: {
    chapters: {
      label: "في هذه الصفحة",
      story: "الحكاية",
      materials: "المواد",
      film: "الفيلم",
      ritual: "الطقس",
      reviews: "الآراء",
      oils: "الزيوت",
    },
    storyEyebrow: "الحكاية",
    materialsEyebrow: "المواد · من الدقيقة الأولى إلى الأثر الأخير",
    materialsTitle: "ثلاث مواد، ثلاث مراحل",
    tiers: {
      TOP: "النفحة العليا",
      HEART: "نفحة القلب",
      BASE: "نفحة القاعدة",
    },
    tierShort: { TOP: "العليا", HEART: "القلب", BASE: "القاعدة" },
    stage: "المرحلة",
    alongside: "إلى جانبها",
    origin: "المنشأ",
    filmEyebrow: "الفيلم",
    filmTitle: "{name} في حركة",
    play: "تشغيل الفيلم",
    pause: "إيقاف الفيلم",
    ritualEyebrow: "الطقس",
    ritualTitle: "ارتده · ضعه طبقات · احمله معك",
    ritualIntro: "العطر نفسه بثلاث صيغ. كل منها يُستخدم وحده، ومعًا يدوم العطر أطول.",
    verbs: { wear: "ارتده", layer: "طبقة فوق طبقة", carry: "احمله معك" },
    when: {
      wear: "على نقاط النبض، التركيبة كاملة.",
      layer: "بعد الاستحمام على بشرة دافئة، ليستقرّ العطر أولًا.",
      carry: "على شعر ممشّط. يتحرّك العطر حين تتحرّك.",
    },
    addOne: "أضف {name} إلى الحقيبة",
    addAll: "أضف الثلاثة",
    addBoth: "أضف الاثنين",
    addedAll: "أُضيفت إلى حقيبتك",
    reviewsEmpty: "كن أول من يكتب رأيه",
    seal: "زيوت طبيعية · غراس · كِيم ·",
  },

  set: {
    meta: {
      title: "الأطقم",
      description:
        "أطقم الاكتشاف والهدايا من كِيم — كل طقم معروض كاملًا مع ما يحتويه.",
      ogTitle: "الأطقم | KHEM",
      ogDescription: "عطور الدار في صندوق واحد، للاكتشاف أو للإهداء.",
    },
    eyebrow: {
      DISCOVERY: "طقم الاكتشاف",
      GIFT: "طقم هدايا",
    },
  },

  newArrival: {
    meta: {
      title: "وصل حديثًا",
      description:
        "أحدث عطور كِيم — معروضة كاملة، بحكاياتها وأهرامها العطرية.",
      ogTitle: "وصل حديثًا | KHEM",
      ogDescription: "أحدث عطور أتيليه كِيم في القاهرة. تراها هنا أولًا.",
    },
    eyebrow: "وصل للتو",
    titleLead: "التركيبات",
    titleAccent: "الجديدة",
    description:
      "أحدث ما أضافه الأتيليه إلى الدار — كل عطر معروض كاملًا كما يليق به.",
    heroImageAlt: "رخام داكن تتخلله عروق معدنية شاحبة",
    count: "{count} من التركيبات الجديدة",
    countOne: "تركيبة جديدة واحدة",
    indexLabel: "إصدار",
    notes: {
      top: "النفحات العليا",
      heart: "نفحات القلب",
      base: "النفحات القاعدية",
    },
    cta: "اكتشف العطر",
    closing: {
      eyebrow: "المكتبة الكاملة",
      heading: "كل ما تصنعه الدار أيضًا",
      body: "ثلاث مجموعات عطرية، والعناية بالجسم، وأطقم الهدايا — في مكان واحد.",
      cta: "تصفّح المجموعة",
    },
    empty: "يجري تحضير الإصدار القادم. نرجو العودة قريبًا.",
  },

  quickAccess: {
    sets: {
      showMore: "+ {count} أخرى",
      showLess: "عرض أقل",
      vialUnit: "قوارير",
      pieceUnit: "قطع",
      credit: "يُحتسب رصيدًا عند شراء الزجاجة بالحجم الكامل",
    },
    arrival: {
      eyebrow: "كُشف عنه للتو",
      fromCollection: "من مجموعة {name}",
      scroll: "مرّر لتكتشف",
      headliner: "الإصدار الأبرز",
      lineupEyebrow: "الإصدار",
      lineupBody:
        "كل عطر جديد معروض كاملًا في الأسفل — اختر واحدًا لتدخل عالمه.",
      chapter: "الفصل {number}",
      readStory: "اقرأ الحكاية كاملة",
      addToBag: "أضف إلى الحقيبة",
      band: {
        eyebrow: "مُركّب بعد حلول الظلام",
        heading: "صُنع في القاهرة، لساعة ما بعد منتصف الليل",
        film: "شاهد الفيلم",
      },
      releaseSet: {
        eyebrow: "لم تحسم بعد؟",
        cta: "استكشف العلبة",
      },
      notify: {
        eyebrow: "الإصدار القادم",
        heading: "كن أول من يعلم",
        body: "يعرف المشتركون بالإصدار القادم قبل الكشف عنه هنا.",
      },
      bandImageAlt: "خيط واحد من دخان البخور يرتفع في الظلام",
      heroImageAlt: "دخان بخور يلتف على خلفية سوداء",
    },
    bestSellers: {
      empty: "تُحصى مفضّلات الدار الآن. نرجو العودة قريبًا.",
      eyebrow: "مفضّلات الدار",
      signature: "الأكثر حبًّا",
      rank: "المرتبة {rank}",
      reviews: "{count} من التقييمات",
      reviewsOne: "تقييم واحد",
      rating: "التقييم {rating} من 5",
      listEyebrow: "القائمة الكاملة",
      listHeading: "كل المفضّلات",
      insert: {
        eyebrow: "لم تقرر بعد؟",
        heading: "ابدأ بطقم اكتشاف",
        body: "عطور الدار في قوارير صغيرة — جرّب كل عطر قبل أن تختار زجاجتك.",
        cta: "أطقم الاكتشاف",
      },
      gift: {
        eyebrow: "مُصاغة للإهداء",
        heading: "أهدِ عطرًا مفضّلًا",
        body: "علبة مطليّة باللّك، وختم من الشمع، وبطاقة مكتوبة باليد.",
        cta: "أطقم الهدايا",
      },
      arrival: {
        eyebrow: "كُشف عنه للتو",
        heading: "أحدث التركيبات",
        body: "مفضّلات الغد، صدرت هذا الموسم.",
        cta: "وصل حديثًا",
      },
    },
    discovery: {
      cta: "اختر طقمك",
      listEyebrow: "الأطقم",
      listHeading: "اختر طقمك",
      closing: {
        eyebrow: "مُصاغة للإهداء",
        heading: "لقاء أول، مُهدى",
        body: "طقم الاكتشاف هدية مثالية لمن لا تعرف عطره بعد.",
        cta: "أطقم الهدايا",
      },
      closingImageAlt: "ضوء ذهبي ينساب عبر ممر معبد منقوش",
    },
    gift: {
      cta: "اختر هدية",
      ritualCta: "كيف تصل",
      featured: "هدية الدار",
      listEyebrow: "الهدايا",
      listHeading: "مُصاغة للإهداء",
      ritualEyebrow: "كيف تصل",
      ritualHeading: "طقس التقديم",
      closing: {
        eyebrow: "لا تعرف ما يضعه من عطر؟",
        heading: "أهدِ طقم اكتشاف",
        body: "يختار زجاجته لاحقًا — طقم الاكتشاف هو الخطوة الأولى.",
        cta: "أطقم الاكتشاف",
      },
      closingImageAlt: "ضوء ذهبي ينساب عبر ممر معبد منقوش",
    },
  },

  giftSet: {
    meta: {
      title: "أطقم الهدايا",
      description:
        "عطور بالحجم الكامل في علبة مطليّة يدويًا، مختومة بالشمع، مع بطاقة مكتوبة باليد — جاهزة للإهداء.",
      ogTitle: "أطقم الهدايا | KHEM",
      ogDescription:
        "عطور كِيم هدية: علب مطليّة، وأختام من الشمع، وبطاقات تُكتب باليد.",
    },
    eyebrow: "مُصاغة للإهداء",
    titleLead: "أطقم",
    titleAccent: "الهدايا",
    description:
      "العطر هدية تبقى في الذاكرة. يجمع كل طقم عطورًا بالحجم الكامل في تغليف يُنجز يدويًا في الأتيليه — العلبة والختم والبطاقة جزء من الهدية نفسها.",
    note: "تغليف مجاني وبطاقة مكتوبة بخط اليد مع كل طقم.",
    ritual: {
      presentation: {
        title: "عناية يدوية",
        body: "نغلّف كل طقم ونختمه يدويًا في الأتيليه، ليصل جاهزًا للإهداء.",
      },
      message: {
        title: "رسالة شخصية",
        body: "ترافق كلماتك الهدية مكتوبة بخط اليد، بلمسة شخصية تشبه العطر نفسه.",
      },
      delivery: {
        title: "توصيل بخصوصية",
        body: "تُشحن الأطقم دون أي أسعار بداخلها، ويمكنك تحديد يوم وصولها.",
      },
    },
    empty: "يجري تحضير أطقم هدايا جديدة. نرجو العودة قريبًا.",
  },

  discovery: {
    meta: {
      title: "أطقم الاكتشاف",
      description:
        "أطقم عيّنات منتقاة — جرّب عطور كِيم قبل أن تختار زجاجتك بالحجم الكامل.",
      ogTitle: "أطقم الاكتشاف | KHEM",
      ogDescription:
        "كل رحلة مع كِيم تبدأ بالاكتشاف. وتُحتسب قيمة كل طقم لصالح طلبك بالحجم الكامل.",
    },
    eyebrow: "ابدأ من هنا",
    titleLead: "أطقم",
    titleAccent: "الاكتشاف",
    description:
      "أفضل بداية مع كِيم هي الاكتشاف. أطقمنا المنتقاة تتيح لك تجربة عطورنا قبل أن تختار زجاجتك بالحجم الكامل.",
    note: "تُحتسب قيمة كل طقم اكتشاف لصالح طلبات الحجم الكامل.",
    includes: "يحتوي على",
    empty: "يجري تحضير أطقم اكتشاف جديدة. نرجو العودة قريبًا.",
    promise: {
      eyebrow: "عهد كِيم",
      heading: "من الاكتشاف إلى الحجم الكامل",
      steps: {
        choose: {
          title: "اختر طقمك",
          body: "اختر طقم الاكتشاف الأقرب إلى ما تودّ استكشافه: الدفء والإرث، أم العتمة والغموض، أم عالم كِيم بأكمله.",
        },
        discover: {
          title: "اكتشف توقيعك",
          body: "جرّب كل قارورة في أيام ومناسبات مختلفة. تتطوّر عطور كِيم تطوّرًا لافتًا على البشرة، فامنح كل واحدة وقتها قبل أن تقرّر.",
        },
        unlock: {
          title: "استرد قيمتك",
          body: "عند شراء زجاجة بالحجم الكامل من أي عطر جرّبته، تُحتسب قيمة طقم الاكتشاف رصيدًا لصالحها.",
        },
      },
    },
    compare: {
      eyebrow: "قارن",
      heading: "أي طقم يناسبك؟",
      caption: "مقارنة أطقم الاكتشاف من حيث المحتويات والحجم والتقديم والسعر.",
      rows: {
        vials: "القوارير المتضمَّنة",
        volume: "الحجم الإجمالي",
        box: "علبة المقتنين",
        booklet: "كتيّب الحكاية",
        credit: "يُحتسب للحجم الكامل",
        price: "السعر",
      },
      yes: "متضمَّن",
      no: "غير متضمَّن",
    },
  },

  cart: {
    meta: {
      title: "حقيبة التسوّق",
      description:
        "راجع العطور في حقيبتك قبل إتمام الطلب — توصيل مجاني للطلبات المؤهّلة.",
    },
    eyebrow: "اختيارك",
    heading: "الحقيبة",
    itemCountOne: "قطعة واحدة",
    itemCount: "{count} من القطع",
    summary: "ملخّص الطلب",
    subtotal: "المجموع الفرعي",
    /* انظر التعليق في النسخة الإنجليزية: تخفيض الحملة، لا رمز الخصم. */
    promotion: "عرض ترويجي",
    offer: "عرض",
    shipping: "الشحن",
    complimentary: "مجاني",
    freeShippingNudge: "أضف {amount} لتحصل على توصيل مجاني.",
    total: "الإجمالي",
    taxNote: "الأسعار شاملة الضريبة",
    restore: {
      done: "عاد اختيارك من الطلب {order} إلى حقيبتك.",
      bagDone: "حقيبتك كما تركتها.",
      unavailable: "لم تعد {count} قطعة متاحة، فلم نُضِفها.",
      expired: "انتهت صلاحية هذا الرابط. حقيبتك كما تركتها.",
      dismiss: "إغلاق",
    },
    checkout: "إتمام الطلب",
    continueShopping: "متابعة التسوّق",
    removeLabel: "حذف",
    remove: "احذف {name} من الحقيبة",
    updated: "تم تحديث الحقيبة: {count} من القطع، {total}.",
    drawer: {
      heading: "حقيبتك",
      close: "إغلاق حقيبة التسوّق",
      viewBag: "عرض الحقيبة",
      error: "تعذّر تحميل حقيبتك في الوقت الحالي.",
      unlockedLead: "لقد حصلت على",
      unlockedPerk: "توصيل مجاني",
      checkoutTotal: "إتمام الطلب · {amount}",
    },
    empty: {
      heading: "حقيبتك فارغة",
      body: "اكتشف عطورنا الفاخرة وابدأ رحلتك مع كِيم.",
      cta: "استكشف المجموعات",
    },
  },

  checkout: {
    meta: {
      title: "إتمام الطلب",
      description:
        "أكمل طلبك من كِيم — بالبطاقة أو المحفظة الإلكترونية أو الدفع عند الاستلام، مُغلَّفًا ومختومًا في القاهرة.",
    },
    eyebrow: "الخطوة الأخيرة",
    heading: "إتمام الطلب",

    progressLabel: "مراحل إتمام الطلب",
    steps: {
      contact: "بيانات التواصل",
      delivery: "التوصيل",
      payment: "الدفع",
    },

    contact: {
      name: "الاسم الكامل",
      namePlaceholder: "كما يُكتب على الشحنة",
      email: "البريد الإلكتروني",
      emailPlaceholder: "you@example.com",
      emailHint: "يصلك الإيصال وكل التحديثات على هذا العنوان.",
      phone: "رقم الهاتف",
      phonePlaceholder: "+20 1X XXX XXXX",
      phoneHint: "يتصل بك مندوب التوصيل قبل الوصول.",
      signedInAs: "مسجّل الدخول باسم {email}",
      guestNote:
        "تطلب كضيف. يمكنك إنشاء حساب بعد إتمام الطلب لمتابعته.",
    },

    delivery: {
      line1: "العنوان",
      line1Placeholder: "المبنى، الشارع، الشقة",
      line2: "علامة مميزة أو تفاصيل إضافية",
      line2Placeholder: "اختياري",
      city: "المدينة",
      cityPlaceholder: "اختر مدينتك",
      cityOther: "مدينة أخرى",
      cityOtherLabel: "اسم المدينة",
      cityOtherPlaceholder: "اكتب اسم مدينتك",
      state: "المحافظة",
      postalCode: "الرمز البريدي",
      postalCodePlaceholder: "اختياري",
      country: "الدولة",
      countryDetected: "اختيرت وفق موقعك. يمكنك تغييرها إن لم تكن صحيحة.",
      countryGroup: "دول أخرى",
      countryOther: "دولة أخرى",
      outsideEgyptTitle: "نوصل داخل مصر",
      outsideEgyptBody:
        "نوصّل حاليًا داخل مصر فقط، لذا لا يمكن إتمام الطلب إلى الدولة المختارة. إن كنت في مصر فاختر «مصر» من القائمة وتابع طلبك. وإن لم تكن، فراسلنا وسنخبرك فور توسّعنا.",
      note: "تعليمات التوصيل",
      notePlaceholder: "اختياري: رقم البوابة أو وقت مفضّل للتوصيل",
      savedHeading: "العناوين المحفوظة",
      savedDefault: "الافتراضي",
      newAddress: "+ عنوان جديد",
      noteToggle: "علامة مميزة أو ملاحظة للتوصيل (اختياري)",
      deliveryRow: "التوصيل",
      savedNotice:
        "تمّت تعبئته من عناوينك المحفوظة. أي تعديل هنا يخص هذا الطلب فقط.",
      saveToProfile: "احفظ هذا العنوان في ملفي الشخصي",
      saveToProfileHint: "يُضاف إلى دفتر عناوينك بعد إتمام الطلب.",
    },

    payment: {
      heading: "كيف تودّ الدفع؟",
      card: {
        title: "البطاقة أو المحفظة الإلكترونية",
        body: "فيزا وماستركارد وميزة والمحافظ الإلكترونية. تُكمل الدفع على صفحة Paymob الآمنة ثم تعود إلى هنا.",
      },
      cash: {
        title: "الدفع عند الاستلام",
        body: "ادفع نقدًا لمندوب التوصيل عند وصول شحنتك.",
      },
      cardUnavailable: "الدفع بالبطاقة غير متاح مؤقتًا.",
      cashNotice:
        "يُرجى تجهيز المبلغ بالضبط، فقد لا تتوفّر فكّة مع مندوب التوصيل.",
      settlement:
        "يُحصَّل المبلغ بالجنيه المصري ({amount})، أيًّا كانت العملة التي تتصفّح بها.",
      securedBy: "مؤمَّن بواسطة Paymob",
    },

    discount: {
      heading: "كود الخصم",
      lede: "إن كانت الدار قد منحتك كودًا، أدخله هنا وطبّقه قبل الدفع.",
      placeholder: "أدخل الكود",
      applied: "الخصم",
      apply: "تطبيق",
      applying: "جارٍ التحقق",
      remove: "إزالة",
      appliedCode: "تم تطبيق {code}",
      saved: "وفّرت",
      stale: "تغيّر طلبك. طبّق الكود مرة أخرى لاستخدامه.",
      blockedByCredit:
        "عرض واحد في كل طلب: لا يمكن الجمع بين كود الخصم ورصيد الاكتشاف. أزل الرصيد أعلاه لإدخال كود.",

      reason: {
        NO_CODE: "أدخل الكود أولًا.",
        NOT_RECOGNISED: "هذا الكود غير صالح.",
        INACTIVE: "لم يعد هذا الكود ساريًا.",
        NOT_STARTED: "لم يبدأ العمل بهذا الكود بعد.",
        EXPIRED: "انتهت صلاحية هذا الكود.",
        BELOW_MINIMUM: "يتطلب هذا الكود طلبًا بقيمة أكبر.",
        NOT_GRANTED: "هذا الكود متاح بدعوة خاصة فقط.",
        ALREADY_USED: "سبق أن استخدمت هذا الكود.",
        FULLY_REDEEMED: "بلغ هذا الكود حدّ استخدامه.",
        CUSTOMER_LIMIT: "سبق أن استخدمت هذا الكود.",
        NOTHING_ELIGIBLE: "لا ينطبق هذا الكود على أي شيء في حقيبتك.",
        ZERO_AMOUNT: "لا يخصم هذا الكود شيئًا من هذا الطلب.",
      },

      /*
       * الصيغة المفصّلة، تُعرض حين ترسل `resolve_discount()` التفاصيل — انظر
       * `src/lib/discount-message.ts`. لا تصل إليها إلا الأكواد العامة؛ أما
       * الكود المخصص بدعوة فيبقى على الجملة العامة أعلاه حتى لا تُقرأ شروط
       * حملة خاصة من رسالة رفض.
       */
      reasonDetail: {
        BELOW_MINIMUM: "ينطبق هذا الكود على الطلبات من {amount} فأكثر.",
        COLLECTIONS_ONE: "هذا الكود صالح لمجموعة {names} وحدها.",
        COLLECTIONS_MANY: "هذا الكود صالح لمجموعات مختارة: {names}.",
        PRODUCTS_ONE: "هذا الكود صالح لعطر {names} وحده، وهو ليس في حقيبتك.",
        PRODUCTS_MANY: "هذا الكود صالح لعطور مختارة: {names}.",
        /** يُلحق حين يشمل الكود أكثر من الثلاثة المذكورة. */
        andMore: " وغيرها {count}.",
      },

      vouchers: {
        show: "عرض قسائمي المتاحة",
        hide: "إخفاء قسائمي",
        heading: "قسائمك",
        use: "استخدام هذا الكود",
        minimum: "الحد الأدنى للطلب",
        expires: "تنتهي في {date}",
        mismatch:
          "صادرة لـ {email}. استخدم هذا البريد أعلاه، وإلا سيُرفض الكود.",
      },
    },

    credit: {
      heading: "رصيد الاكتشاف",
      lede: "لديك رصيد من مجموعة الاكتشاف. يُستخدم لعطر واحد بالحجم الكامل ويُستهلك بالكامل.",
      none: "عدم استخدام رصيد",
      use: "استخدام {amount}",
      applied: "رصيد الاكتشاف",
      expires: "ينتهي في {date}",
      forfeitNotice: "قيمة هذا الرصيد أعلى من قيمة حقيبتك، والفرق لا يُرحَّل.",
      deliveryStillCharged: "الرصيد لا يغطي رسوم التوصيل.",
    },

    points: {
      heading: "مكافآت KHEM",
      lede: "لديك {points} نقطة KHEM، بقيمة {amount}.",
      spending: "إنفاق {points} نقطة",
      max: "حتى {points}",
      clear: "بدون نقاط",
      applied: "نقاط KHEM",
      nothingToReduce: "لم يتبقّ في هذا الطلب ما يمكن للنقاط أن تخصمه.",
      deliveryStillCharged: "النقاط لا تغطّي التوصيل.",
      blockedByCode: "لا يمكن الجمع بين نقاط KHEM وكود الخصم. أزل الكود لاستخدام النقاط.",
      blockedByOffer: "هناك عرض مطبَّق على هذه الحقيبة، ولا يمكن الجمع بينه وبين النقاط.",
      blockedByCredit: "لا يمكن الجمع بين نقاط KHEM ورصيد الاكتشاف. اختر أحدهما.",
      blockedByPromotion: "تتضمّن حقيبتك سعرًا ترويجيًا، ولا يمكن الجمع بينه وبين النقاط.",
    },

    review: {
      heading: "طلبك",
      edit: "تعديل الحقيبة",
      itemCountOne: "قطعة واحدة",
      itemCount: "{count} من القطع",
      subtotal: "المجموع الفرعي",
      discount: "الخصم",
      offer: "عرض",
      delivery: "التوصيل",
      complimentary: "مجاني",
      total: "الإجمالي",
      taxNote: "جميع الأسعار شاملة الضريبة.",
    },

    submit: {
      cash: "تأكيد الطلب",
      cashTotal: "تأكيد الطلب · {amount}",
      card: "ادفع {amount}",
      working: "جارٍ تأكيد طلبك",
      preparing: "جارٍ فتح صفحة الدفع الآمنة",
    },

    empty: {
      heading: "حقيبتك فارغة",
      body: "لا يوجد ما يمكن إتمامه بعد. اختر عطرًا ثم عد إلى هنا.",
      cta: "استكشف المجموعات",
    },

    errors: {
      name: "من فضلك أخبرنا لمن هذا الطلب.",
      nameLong: "هذا الاسم طويل جدًا.",
      email: "من فضلك أدخل بريدًا إلكترونيًا صحيحًا.",
      phone: "من فضلك أدخل رقم هاتف يمكن لمندوب التوصيل الاتصال به.",
      line1: "من فضلك أدخل العنوان.",
      line1Long: "سطر العنوان هذا طويل جدًا.",
      line2Long: "هذا السطر طويل جدًا.",
      city: "من فضلك أدخل المدينة.",
      cityLong: "اسم المدينة طويل جدًا.",
      state: "من فضلك أدخل المحافظة.",
      stateLong: "اسم المحافظة طويل جدًا.",
      postalCodeLong: "الرمز البريدي طويل جدًا.",
      country: "من فضلك أدخل الدولة.",
      countryLong: "اسم الدولة طويل جدًا.",
      outsideEgypt: "كِيم توصل داخل مصر فقط. اختر مصر كدولتك لمتابعة الطلب.",
      noteLong: "يرجى إبقاء تعليمات التوصيل في حدود 500 حرف.",
      quantity: "إحدى الكميات غير صحيحة.",
      paymentMethod: "من فضلك اختر طريقة الدفع.",
      gifts: "إحدى بطاقات الهدايا تحتاج إلى مراجعة. من فضلك راجعها في الحقيبة.",
      locale: "حدث خطأ في إعداد اللغة.",

      validation: "بعض البيانات تحتاج إلى مراجعتك.",
      emptyCart: "حقيبتك فارغة.",
      tooManyLines: "عدد العناصر أكبر مما يتسع له طلب واحد.",
      duplicateLines: "العطر نفسه مكرر في حقيبتك.",
      outOfStock: "أحد عطورك لم يعد متاحًا بهذه الكمية.",
      unavailable: "أحد عطورك لم يعد متاحًا.",
      creditRejected: "تعذّر تطبيق رصيد الاكتشاف الخاص بك.",
      pointsRejected: "تعذّر تطبيق نقاط KHEM الخاصة بك.",
      discountRejected: "تعذّر تطبيق كود الخصم.",
      discountNotApplied:
        "طبّق كود الخصم قبل إتمام الطلب، أو امسح الحقل.",
      cartChanged:
        "لم تعد حقيبتك مطابقة لكتالوجنا. من فضلك راجعها ثم حاول مجددًا.",
      rateLimited: "محاولات كثيرة. انتظر بضع دقائق ثم حاول مجددًا.",
      unconfigured: "لا يمكن استقبال الطلبات حاليًا. من فضلك تواصل مع الدار.",
      server: "حدث خطأ من جانبنا. لم يتم خصم أي مبلغ من بطاقتك.",
      payment: "تعذّر إتمام الدفع. من فضلك حاول مجددًا.",
      paymentSetup: "تعذّر فتح صفحة دفع آمنة. حاول بعد لحظات.",
    },

    confirmed: {
      meta: {
        title: "تم تأكيد الطلب",
        description: "تم استلام طلبك من كِيم.",
      },
      payment: {
        confirmingHeading: "جارٍ تأكيد الدفع",
        confirmingBody: "الطلب {order} محجوز لك. ننتظر تأكيد البنك، ويستغرق ذلك عادةً ثوانيَ قليلة.",
        failedHeading: "لم تكتمل عملية الدفع",
        failedBody: "لم يُخصم أي مبلغ للطلب {order}. ما اخترته ما زال محجوزًا لك لدقائق قليلة.",
        retry: "إعادة محاولة الدفع",
        retrying: "جارٍ فتح صفحة الدفع الآمنة",
        retryUnavailable: "انتهت مدة الحجز. يرجى العودة إلى حقيبتك وإتمام الطلب من جديد.",
        backToBag: "العودة إلى الحقيبة",
      },
      eyebrow: "شكرًا لك",
      heading: "تم تأكيد طلبك",
      headingCash: "تم تأكيد طلبك",
      body: "وصل طلبك إلى الدار في القاهرة، ونجهّزه الآن يدويًا. يصلك خلال 3 أيام.",
      bodyCash:
        "وصل طلبك إلى الدار في القاهرة، ونجهّزه الآن يدويًا. يصلك خلال 3 أيام، ويُرجى تجهيز مبلغ {amount} لمندوب التوصيل.",
      orderNumber: "الطلب",
      placedOn: "تاريخ الطلب",
      total: "الإجمالي",
      paymentMethod: "الدفع",
      card: "بطاقة",
      cash: "الدفع عند الاستلام",
      emailSent: "رسالة التأكيد في طريقها إلى {email}.",
      emailSentGeneric: "رسالة التأكيد في طريقها إليك.",
      junkNotice: "رسالة التأكيد في طريقها إليك. إذا لم تجدها، فتحقّق من مجلد الرسائل غير المرغوب فيها وحدّدها كـ «ليست رسالة غير مرغوب فيها».",
      trackCta: "تتبّع طلبك",
      createAccountCta: "أنشئ حسابًا لمتابعة الطلب",
      continueCta: "متابعة التسوّق",
      notFound: {
        heading: "لم نعثر على هذا الطلب",
        body: "قد يكون الرقم مكتوبًا بشكل خاطئ. إن كانت لديك رسالة تأكيد، فالرقم الموجود بها هو الصحيح.",
        cta: "العودة للرئيسية",
      },
    },
  },

  auth: {
    load: {
      busy: "جارٍ تجهيز النموذج",
      still: "اتصالك بطيء، والنموذج ما زال في الطريق.",
      slowTitle: "الباب يحتاج لحظة",
      slowBody: "اتصالك بطيء، فلم يكتمل تحميل النموذج. غالبًا ما يفتح في المحاولة الثانية.",
      retry: "حاول مرة أخرى",
    },
    signIn: {
      meta: {
        title: "تسجيل الدخول",
        description:
          "سجّل الدخول إلى حسابك في كِيم لمتابعة طلباتك وعناوينك وقسائمك.",
      },
      eyebrow: "الدار",
      heading: "ادخل الدار",
      body: "سجّل الدخول لمتابعة طلباتك وعناوينك وقسائمك.",
    },
    signUp: {
      meta: {
        title: "إنشاء حساب",
        description:
          "أنشئ حسابًا في كِيم لتعرف بالإصدارات الجديدة أولًا، وتصلك دعوات فعالياتنا الخاصة.",
      },
      eyebrow: "انضم إلى الدائرة",
      heading: "إنشاء حساب",
      body: "تعرف بالإصدارات الجديدة أولًا، وتصلك دعوات فعالياتنا الخاصة.",
    },
    marketing: {
      label: "انضم إلى الدائرة الخاصة",
      note: "أول من يعلم بالعطور الجديدة والعروض الخاصة. يمكنك المغادرة في أي وقت.",
    },
    guestLead: "تتصفّح فقط؟ لا حاجة إلى حساب.",
    guestCart: "حقيبتك",
    guestCollections: "اكتشف المجموعات",
  },

  account: {
    meta: {
      title: "الحساب",
      description: "حسابك في كِيم.",
    },
    eyebrow: "أهلًا بعودتك",
    heading: "{name}",
    headingFallback: "حسابك",

    hub: {
      tabs: {
        label: "أقسام الحساب",
        home: "الرئيسية",
        orders: "الطلبات",
        wallet: "المحفظة",
        profile: "الملف الشخصي",
      },
      member: "عضو",
      points: "نقاط",
      credit: "رصيد",
      vouchers: "قسائم",
      creditExpires: "ينتهي الرصيد في {date}",
      openWallet: "المحفظة",
      openWalletLabel: "افتح محفظتك",
      onItsWay: "في الطريق إليك",
      latestOrder: "أحدث طلب",
      allOrders: "كل الطلبات",
      placed: "تم الطلب في {date}",
      tracking: "رقم التتبع {code}",
      copyTracking: "نسخ رقم التتبع {code}",
      copied: "تم النسخ",
      copyFailed: "تعذّر النسخ",
      activity: "آخر المستجدات",
      seeAll: "عرض الكل",
      noActivity: "لا جديد من الدار بعد.",
      glance: "نظرة سريعة",
      defaultAddress: "عنوان التوصيل الافتراضي",
      noAddress: "لم تحفظ عنوان توصيل بعد",
      addAddress: "أضف عنوانًا",
      letters: "رسائل من الدار",
      lettersOn: "مفعّلة · رسالة واحدة شهريًا",
      lettersOff: "متوقفة",
      region: "اللغة والعملة",
      regionHint: "غيّرهما من أعلى الصفحة",
      help: "لديك سؤال عن طلب؟",
      helpCta: "راسل الدار",
      recentOrders: "أحدث الطلبات",
      noOrders: "سيظهر طلبك الأول هنا.",
      shop: "استكشف المجموعات",
      orders: {
        summaryOne: "طلب واحد",
        summary: "{count} من الطلبات",
        allTime: "منذ البداية",
        filterLabel: "تصفية الطلبات",
        all: "الكل",
        active: "قيد التنفيذ",
        completed: "مكتملة",
        noneActive: "لا توجد طلبات قيد التنفيذ.",
        noneCompleted: "لا توجد طلبات مكتملة بعد.",
        quantity: "× {count}",
        order: "الطلب",
        date: "التاريخ",
        items: "القطع",
        status: "الحالة",
        total: "الإجمالي",
      },
      wallet: {
        eyebrow: "امتيازاتك",
        heading: "المحفظة",
        intro: "كل ما هنا يُطبَّق عند الدفع، دون أن تتذكر شيئًا.",
        vouchers: "القسائم",
        readyOne: "قسيمة جاهزة",
        ready: "جاهزة: {count}",
        noVouchers: "لا قسائم بعد. ستظهر هنا العروض الخاصة من الدار.",
        credit: "رصيد الاكتشاف",
        dayLeft: "يوم واحد متبقٍ",
        daysLeft: "متبقٍّ: {count} يوم",
        points: "نقاط KHEM",
        worth: "قيمتها",
        activity: "الحركة",
        tagPoints: "نقاط",
        tagCredit: "رصيد",
        noActivity: "لم تتحرك محفظتك بعد.",
      },
      profile: {
        account: "الحساب",
        details: "البريد الإلكتروني",
        detailsHint: "غيّر عنوانك أو أكّده",
        manage: "إدارة",
        photo: "الصورة الشخصية",
        photoHint: "تظهر في قائمة حسابك",
        photoUploading: "جارٍ تحديث صورتك…",
        photoAddLabel: "أضف صورة شخصية",
        photoChangeLabel: "غيّر صورتك الشخصية",
        photoRemove: "حذف",
        photoSaved: "تم تحديث الصورة",
        photoRemoved: "تم حذف الصورة",
        photoWrongType: "اختر صورة بصيغة JPG أو PNG أو WebP أو GIF.",
        photoTooBig: "اختر صورة أصغر من ١٠ ميغابايت.",
        photoFailed: "تعذّر تحديث صورتك. حاول مرة أخرى.",
        name: "الاسم",
        nameEmpty: "أضف اسمك",
        firstName: "الاسم الأول",
        lastName: "اسم العائلة",
        nameRequired: "أدخل اسمك الأول.",
        nameSaved: "تم حفظ الاسم",
        nameFailed: "تعذّر حفظ اسمك. حاول مرة أخرى.",
        add: "إضافة",
        edit: "تعديل",
        save: "حفظ",
        cancel: "إلغاء",
        saving: "جارٍ الحفظ…",
        security: "كلمة المرور وتسجيل الدخول",
        phone: "الهاتف",
        phoneEmpty: "أضف رقمًا لتنسيق التوصيل",
        phoneLabel: "رقم الهاتف",
        phonePlaceholder: "+20 100 000 0000",
        phoneHint: "نستخدمه لتنسيق التوصيل فقط، ويُكتب لك تلقائيًا عند إتمام الطلب.",
        phoneSaved: "تم حفظ رقم الهاتف",
        phoneRemoved: "تم حذف رقم الهاتف",
        phoneRemove: "حذف الرقم",
        phoneInvalid: "أدخل رقم هاتف من ٧ أرقام على الأقل.",
        phoneFailed: "تعذّر حفظ الرقم. حاول مرة أخرى.",
        connected: "{providers} متصل",
        sessionOne: "جلسة نشطة واحدة",
        sessions: "الجلسات النشطة: {count}",
        addresses: "عناوين التوصيل",
        communication: "التواصل",
        region: "المنطقة",
        close: "إغلاق",
      },
    },
    nav: {
      label: "أقسام الحساب",
      overview: "نظرة عامة",
      profile: "الملف الشخصي",
      orders: "طلباتي",
      /* Still named here: the sections exist as routes and as headings on
         the profile, they are simply no longer entries on the rail. */
      addresses: "العناوين",
      vouchers: "القسائم والرصيد",
      notifications: "الإشعارات",
      preferences: "التفضيلات",
    },
    stats: {
      orders: "إجمالي الطلبات",
      spent: "إجمالي الإنفاق",
      allTime: "منذ البداية",
    },
    recentOrder: "أحدث طلب",
    viewAllOrders: "عرض الكل",
    benefits: {
      heading: "مزايا حصرية للأعضاء",
      body: "بصفتك عضوًا في كِيم، تعرف بالإصدارات الجديدة أولًا، وتصلك دعوات فعالياتنا الخاصة.",
    },

    bell: {
      label: "الإشعارات",
      labelWithCount: "الإشعارات، غير المقروءة: {count}",
      heading: "من الدار إليك",
      markAll: "تحديد الكل كمقروء",
      viewAll: "عرض الكل",
      empty: "لا جديد بعد.",
      justNow: "الآن",
    },

    privileges: {
      eyebrow: "في رصيدك",
      credit: "رصيد كِيم",
      creditCountOne: "رصيد واحد",
      creditCount: "الأرصدة: {count}",
      vouchers: "القسائم",
      voucherCountOne: "قسيمة متاحة",
      voucherCount: "القسائم المتاحة: {count}",
      expires: "تنتهي في {date}",
      view: "عرض",
    },
    orders: {
      meta: {
        title: "طلباتي",
        description: "سجلّ طلباتك في كِيم.",
      },
      eyebrow: "سجلّ الطلبات",
      heading: "طلباتي",
      tracking: "رقم التتبّع: {code}",
      latest: "الأحدث",
      tracker: {
        label: "مسار الطلب",
        trigger: "تتبّع الطلب",
        hide: "إخفاء التتبّع",
        PROCESSING: "قيد التجهيز",
        SHIPPED: "في الطريق إليك",
        DELIVERED: "تم التسليم",
        CANCELLED: "مُلغى",
        REFUNDED: "مُسترد",
      },
      status: {
        PROCESSING: "قيد التجهيز",
        SHIPPED: "تم الشحن",
        DELIVERED: "تم التسليم",
        CANCELLED: "مُلغى",
        REFUNDED: "مُسترد",
      },
      empty: {
        heading: "لا توجد طلبات بعد",
        body: "عند إتمام طلبك الأول، سيظهر هنا مع تفاصيل تتبّعه.",
        cta: "استكشف المجموعات",
      },
    },
    addresses: {
      meta: {
        title: "العناوين",
        description: "عناوين التوصيل المحفوظة في كِيم.",
      },
      eyebrow: "مواقع محفوظة",
      heading: "العناوين",
      default: "الافتراضي",
      edit: "تعديل",
      remove: "حذف",
      add: "+ إضافة عنوان جديد",
      makeDefault: "اجعله الافتراضي",
      confirmRemove: "تأكيد الحذف",
      empty: {
        heading: "لا توجد عناوين محفوظة",
        body: "ستُحفظ هنا العناوين التي تستخدمها عند إتمام الطلب لتستعملها لاحقًا.",
        cta: "استكشف المجموعات",
      },
      none: "لم تحفظ أي عنوان بعد.",
      form: {
        addHeading: "عنوان جديد",
        editHeading: "تعديل العنوان",
        label: "التسمية",
        labelHint: "ما تسمّي به هذا المكان — المنزل، المكتب.",
        recipient: "المُستلِم",
        makeDefault: "التوصيل إلى هنا افتراضيًا",
        save: "حفظ العنوان",
        saving: "جارٍ الحفظ",
        saved: "تم حفظ عنوانك.",
        cancel: "إلغاء",
        failed: "تعذّر الحفظ. من فضلك حاول مرة أخرى.",
        removeFailed: "تعذّر الحذف. من فضلك حاول مرة أخرى.",
        errors: {
          required: "هذا الحقل مطلوب.",
          tooShort: "هذا قصير جدًا.",
          tooLong: "هذا طويل جدًا.",
          invalid: "من فضلك راجع هذا الحقل.",
        },
      },
    },
    profile: {
      meta: {
        title: "الملف الشخصي",
        description: "تفاصيل ملفك الشخصي في كِيم.",
      },
      eyebrow: "بياناتك",
      heading: "الملف الشخصي",
      sections: {
        account: "بياناتك",
        addresses: "عناوين التوصيل",
        preferences: "التفضيلات",
      },
    },

    vouchers: {
      meta: {
        title: "المحفظة",
        description: "رصيدك وقسائمك في كِيم.",
      },
      eyebrow: "امتيازاتك",
      heading: "القسائم والرصيد",

      credit: {
        heading: "رصيد كِيم",
        available: "متاح للاستخدام",
        terms:
          "يُستخدم كل رصيد بكامله على عطر واحد بالحجم الكامل، ولا يُجمع مع أي خصم، ولا قيمة نقدية له.",
        countOne: "رصيد واحد",
        count: "الأرصدة: {count}",
        fromOrder: "من الطلب {order}",
        expires: "متاح حتى {date}",
        awaitingDelivery: "يصبح متاحًا فور تسليم طقم الاكتشاف",
        emptyHeading: "لا يوجد رصيد بعد",
        emptyBody:
          "يعيد إليك طقم الاكتشاف قيمته كاملةً رصيدًا لعطر بالحجم الكامل، صالحًا ستين يومًا من يوم وصوله إليك.",
        emptyCta: "استكشف أطقم الاكتشاف",
        status: {
          PENDING_DELIVERY: "في انتظار التسليم",
          AVAILABLE: "متاح",
          REDEEMED: "مستخدم",
          EXPIRED: "منتهي",
          CANCELLED: "ملغى",
        },
      },

      rewards: {
        heading: "مكافآت كِيم",
        available: "مكافآت KHEM الخاصة بك",
        points: "{points} نقطة KHEM",
        worth: "متاحة",
        toNext: "تبعد {points} نقطة عن مكافأتك التالية.",
        readyToSpend: "جاهزة للاستخدام عند الدفع.",
        empty: "لم تكسب نقاط KHEM بعد. تصلك مع طلبك الأول.",
        lifetimeEarned: "المكتسب حتى الآن",
        lifetimeRedeemed: "المستخدم",
        expired: "المنتهي",
      },

      rewardLedger: {
        heading: "حركة النقاط",
        date: "التاريخ",
        description: "الوصف",
        type: "النوع",
        amount: "النقاط",
        empty: "لم تتحرّك نقاطك بعد.",
        kind: {
          PURCHASE: "شراء",
          SIGNUP: "ترحيب",
          FIRST_PURCHASE: "الطلب الأول",
          REVIEW: "مراجعة",
          REFERRAL: "إحالة",
          ADMIN_ADJUSTMENT: "تعديل",
          REFUND_REVERSAL: "استرداد",
          REDEMPTION: "استخدام",
          EXPIRATION: "انتهاء",
        },
        reason: {
          PURCHASE: "مكتسبة من الطلب {order}",
          PURCHASEPlain: "مكتسبة من طلب",
          SIGNUP: "أهلاً بك في KHEM",
          SIGNUPPlain: "أهلاً بك في KHEM",
          FIRST_PURCHASE: "مكافأة الطلب الأول، مع الطلب {order}",
          FIRST_PURCHASEPlain: "مكافأة الطلب الأول",
          REVIEW: "شكرًا لمراجعتك",
          REVIEWPlain: "شكرًا لمراجعتك",
          REFERRAL: "إحالة",
          REFERRALPlain: "إحالة",
          ADMIN_ADJUSTMENT: "تعديل من الدار",
          ADMIN_ADJUSTMENTPlain: "تعديل من الدار",
          REFUND_REVERSAL: "تعديل بعد استرداد الطلب {order}",
          REFUND_REVERSALPlain: "تعديل بعد استرداد",
          REDEMPTION: "مستخدمة في الطلب {order}",
          REDEMPTIONPlain: "مستخدمة",
          EXPIRATION: "انتهت صلاحية النقاط",
          EXPIRATIONPlain: "انتهت صلاحية النقاط",
        },
      },

      ledger: {
        heading: "حركة الرصيد",
        date: "التاريخ",
        description: "البيان",
        type: "النوع",
        amount: "المبلغ",
        empty: "لم تُسجَّل أي حركة على رصيدك بعد.",
        kind: {
          EARNED: "مكتسب",
          USED: "مستخدم",
          REFUNDED: "مُعاد",
          EXPIRED: "منتهٍ",
          ADJUSTED: "مُعدَّل",
        },
        reason: {
          EARNED: "رصيد مكتسب من الطلب {order}",
          EARNEDPlain: "رصيد مكتسب",
          USED: "استُخدم في الطلب {order}",
          USEDPlain: "استُخدم في أحد الطلبات",
          REFUNDED: "أُعيد من الطلب {order}",
          REFUNDEDPlain: "رصيد مُعاد",
          EXPIRED: "انتهت صلاحية الرصيد",
          EXPIREDPlain: "انتهت صلاحية الرصيد",
          ADJUSTED: "تعديل من الدار",
          ADJUSTEDPlain: "تعديل من الدار",
        },
      },

      list: {
        heading: "قسائمي",
        percentOff: "خصم {value}%",
        off: "خصم",
        minimum: "الحد الأدنى للطلب",
        expires: "تنتهي في {date}",
        expired: "انتهت في {date}",
        opens: "متاحة من {date}",
        used: "استُخدمت في {date}",
        noExpiry: "بلا تاريخ انتهاء",
        scope: {
          ALL: "صالحة على كل منتجات الدار",
          PRODUCTS: "صالحة على قطع مختارة",
          COLLECTIONS: "صالحة على مجموعات مختارة",
        },
        status: {
          AVAILABLE: "متاحة",
          SCHEDULED: "لم تبدأ بعد",
          UNAVAILABLE: "غير متاحة",
          EXPIRED: "منتهية",
          USED: "مستخدمة",
        },
        copy: "نسخ الرمز",
        copyLabel: "نسخ رمز القسيمة {code}",
        copied: "تم نسخ رمز القسيمة.",
        copyFailed: "تعذّر النسخ. حدّد الرمز وانسخه يدويًا.",
        emptyHeading: "لا توجد قسائم بعد",
        emptyBody:
          "ستُحفظ هنا الامتيازات التي تمنحها لك الدار، كعرض ترحيبي أو رمز خاص، جاهزةً للاستخدام عند إتمام الطلب.",
        emptyCta: "استكشف المجموعات",
      },
    },

    notifications: {
      meta: {
        title: "الإشعارات",
        description: "رسائل من دار كِيم.",
      },
      eyebrow: "من الدار إليك",
      heading: "الإشعارات",
      markAll: "تحديد الكل كمقروء",
      unread: "جديدة: {count}",
      unreadOne: "إشعار جديد",
      kind: {
        ORDER_STATUS: "طلبك",
        CREDIT_EARNED: "رصيد كِيم",
        VOUCHER_GRANTED: "امتياز لك",
      },
      status: {
        PROCESSING: "يجري تجهيز الطلب {order}.",
        SHIPPED: "الطلب {order} في طريقه إليك.",
        DELIVERED: "تم تسليم الطلب {order}.",
        CANCELLED: "أُلغي الطلب {order}.",
        REFUNDED: "تم ردّ قيمة الطلب {order}.",
      },
      creditEarned: "حصلت على رصيد كِيم مع الطلب {order}.",
      creditEarnedPlain: "حصلت على رصيد كِيم.",
      voucherGranted: "الرمز {code} بانتظارك في حسابك.",
      view: "عرض",
      emptyHeading: "لا جديد بعد",
      emptyBody:
        "تتجمّع هنا تحديثات الطلبات والأرصدة والعروض الخاصة. كما تصلك رسائل الدار عبر البريد: كل تأكيد وكل شحنة وكل إشعار تسليم.",
    },

    preferences: {
      meta: {
        title: "التفضيلات",
        description: "كيف تخاطبك دار كِيم.",
      },
      eyebrow: "اختياراتك",
      heading: "التفضيلات",
      marketing: {
        heading: "الدائرة الخاصة",
        body: "أخبار العطور الجديدة، والعروض الخاصة، والوصول المبكر إلى إصدارات الدار القادمة، وتذكير واحد لطيف إن تركت شيئًا في حقيبتك.",
        label: "أرسلوا لي الأخبار والعروض الخاصة",
        transactional:
          "أما رسائل طلباتك وحسابك فتصلك في الحالتين: التأكيدات وإشعارات الشحن والتسليم ليست رسائل تسويقية.",
        saving: "جارٍ الحفظ",
        saved: "تم حفظ تفضيلك.",
        failed: "تعذّر الحفظ. من فضلك حاول مجددًا.",
      },
      language: {
        heading: "اللغة والعملة",
        body: "تختارهما من أعلى أي صفحة، وتبقيان معك في كل أنحاء الموقع.",
      },
    },
  },

  testimonials: {
    showFrom: "عرض شهادة {author}",
  },

  innerCircle: {
    eyebrow: "الدائرة الخاصة",
    heading: "كن أول من يسمع من الدار.",
    body: "العطور الجديدة قبل أي أحد، والعروض الخاصة، ورسائل من المشغل. يمكنك المغادرة في أي وقت.",
    join: "انضم إلى الدائرة الخاصة",
    joining: "جارٍ الانضمام",
    joined: "أصبحت الآن في الدائرة الخاصة.",
    joinedNote: "يمكنك تغيير ذلك في أي وقت من حسابك.",
    failed: "لم ينجح ذلك. يرجى المحاولة مرة أخرى.",
  },

  newsletter: {
    successHeading: "أهلًا بك في كِيم",
    successBody: "ستصلك رسالة تأكيد قريبًا.",
  },

  /** انظر التعليق في النسخة الإنجليزية. */
  announcementBar: {
    label: "إعلانات",
    previous: "الإعلان السابق",
    next: "الإعلان التالي",
  },

  /** انظر التعليق في النسخة الإنجليزية: ثلاث صيغ لعرض ترحيبي واحد. */
  offerPopup: {
    close: "إغلاق",
    eyebrow: "دعوة خاصة",
    percentOffer: "اشترك واحصل على خصم {percent}% على طلبك الأول.",
    amountOffer: "اشترك واحصل على خصم {amount} على طلبك الأول.",
    pointsOffer: "أنشئ حسابك وابدأ برصيد {points} نقطة KHEM.",
    plainOffer: "أخبار خاصة عن التركيبات الجديدة قبل أي أحد.",
    emailLabel: "البريد الإلكتروني",
    emailPlaceholder: "بريدك الإلكتروني",
    submit: "انضم إلى كِيم",
    submitting: "لحظة من فضلك",
    successHeading: "أهلًا بك في الدائرة",
    successBody: "ترقّب رسالتنا. تحمل لك عرض الترحيب.",
    successBodyPoints: "ترقّب رسالتنا. نقاط KHEM مضافة بالفعل إلى حسابك.",
    successBodyPlain: "ترقّب رسالتنا. أنت الآن على القائمة.",
    successCode: "رمزك هو {code}. أدخله عند إتمام الطلب.",
    alreadyBody: "أنت معنا بالفعل، ولم يتغيّر شيء.",
    disclaimer: "رسالة واحدة شهريًا. يمكنك إلغاء الاشتراك متى شئت.",
    notNow: "ليس الآن",
    copy: "نسخ",
    copied: "تم النسخ",
    continue: "متابعة التصفح",
    successEyebrow: "أهلًا بك",
  },

  unsubscribe: {
    meta: {
      title: "مغادرة الدائرة الخاصة",
      description: "إدارة اشتراكك في الدائرة الخاصة من كِيم.",
    },
    eyebrow: "الدائرة الخاصة",
    confirmHeading: "هل ترغب في مغادرة الدائرة الخاصة؟",
    confirmBody:
      "لن تصلك بعد الآن أخبار العطور الجديدة ولا دعوات الاستشارات الخاصة ولا رسائل صانع العطور. لن يتأثّر حسابك ولا طلباتك.",
    confirmButton: "إلغاء الاشتراك",
    working: "لحظة من فضلك",
    doneHeading: "تمت إزالة بريدك.",
    doneBody:
      "لن نراسلك مرة أخرى. وإن كان ذلك عن طريق الخطأ، فأهلًا بك في أي وقت من أسفل أي صفحة.",
    alreadyHeading: "أنت غير مشترك بالفعل.",
    alreadyBody: "لا حاجة لأي إجراء، فلن تصلك منّا رسائل تسويقية.",
    invalidHeading: "هذا الرابط غير صالح.",
    invalidBody:
      "ربما استُخدم من قبل أو تغيّر أثناء الإرسال. راسل الدار وسيساعدك أحد أفراد الفريق.",
    failedBody: "حدث خطأ ما. يرجى تجربة الرابط مرة أخرى.",
    home: "العودة إلى الدار",
  },

  forms: {
    name: "الاسم",
    email: "البريد الإلكتروني",
    subject: "الموضوع",
    message: "الرسالة",
    send: "إرسال الرسالة",
    sending: "جارٍ الإرسال",
    subscribe: "اشترك",
    newsletterPlaceholder: "بريدك الإلكتروني",
    required: "هذا الحقل مطلوب",
    invalidEmail: "يرجى إدخال بريد إلكتروني صحيح",
    successMessage: "شكرًا لك. سنعاود التواصل قريبًا.",
    errorMessage: "حدث خطأ ما. يرجى المحاولة مرة أخرى.",
    rateLimited: "رسائل كثيرة في وقت قصير. يرجى المحاولة بعد بضع دقائق.",
    deliveryFailed:
      "تعذّر إرسال رسالتك. يرجى المحاولة مرة أخرى، أو المراسلة مباشرة على info@khemperfumes.com.",
  },

  search: {
    meta: {
      title: "البحث",
      titleWithQuery: "البحث: {query}",
      description:
        "ابحث في عطور كِيم بالاسم أو النفحة أو الإحساس — مجموعات سيجنتشر ونور والأحجار الكريمة، إلى جانب العناية بالجسم والأطقم.",
      ogTitle: "البحث | عطور كِيم",
      ogDescription: "اعثر على عطرك باسمه أو بنفحاته أو بالمزاج الذي تبحث عنه.",
    },

    dialogLabel: "البحث في كِيم",
    inputLabel: "ابحث في العطور والنفحات والمجموعات",
    placeholder: "صِف العطر الذي تبحث عنه…",
    close: "إغلاق البحث",
    closeHint: "ESC",
    clear: "مسح البحث",

    eyebrow: "البحث",
    headingEmpty: "البحث",
    submit: "بحث",

    recent: "عمليات البحث الأخيرة",
    clearRecent: "مسح",
    popular: "الأكثر بحثًا",
    collections: "المجموعات",
    products: "العطور",

    loading: "جارٍ البحث",
    resultCount: "{count} نتيجة",
    resultCountOne: "نتيجة واحدة",
    resultCountNone: "لا توجد نتائج",

    noResults: "لا توجد نتائج لـ «{query}»",
    noResultsHint: "جرّب نفحة كالعود أو العنبر أو الياسمين، أو الإحساس الذي تبحث عنه.",
    error: "البحث غير متاح في هذه اللحظة. يرجى المحاولة مرة أخرى.",
    enterHint: "اضغط Enter لعرض كل النتائج",

    emptyPrompt: "عمّ تبحث؟",
    emptyPromptBody:
      "ابحث بالاسم أو بالنفحة أو بالإحساس الذي تريده. «عطر دخاني لليالي الشتاء» تنفع تمامًا مثل «عود».",
    browseCta: "تصفّح المجموعات",

    /*
     * البحث بالذكاء الاصطناعي — انظر التعليق المقابل في `en.ts`. الشارة وكل سطر
     * "يطابق" لا يظهران إلا حين يعمل البحث بالمعنى فعلًا.
     */
    ai: {
      badge: "بالذكاء الاصطناعي",
      help: "يفهم الوصف كما يفهم الأسماء — مزاجًا أو مناسبة أو موسمًا أو نفحة تحبّها. بالعربية أو الإنجليزية.",
      rankedByMeaning: "مرتّبة حسب المعنى",
      rankedByMeaningAnnouncement: "مرتّبة حسب المعنى.",
      matches: "يطابق",
      reading: "نقرأ وصفك…",
      howItWorksHeading: "كيف يعمل",
      howItWorksBody:
        "فهم البحث وصفك ورتّب العطور حسب معناه، لا حسب الكلمات وحدها. وكل نتيجة تذكر النفحات الأقرب إلى ما طلبت.",
      seeAll: "عرض كل النتائج ({count})",
      seeAllOne: "عرض النتيجة",
      examplesGroups: [
        {
          heading: "المزاج",
          items: ["عطر دافئ للمساء", "ناعم ونظيف وبودري", "داكن وراتنجي وغامض"],
        },
        {
          heading: "المناسبة",
          items: ["عطر فاخر لليلة زفاف", "هادئ وأنيق للعمل", "هدية لمحبّ العود"],
        },
        {
          heading: "الموسم",
          items: ["منعش ليوم صيفي", "دافئ لليالي الشتاء", "أخضر ومشرق للربيع"],
        },
      ],
      refineHeading: "دقّق وصفك",
      refinements: [
        { label: "…مع العود", suffix: " مع العود" },
        { label: "…أخفّ، للنهار", suffix: " أخفّ للنهار" },
        { label: "…كهدية", suffix: " كهدية" },
      ],
      noResultsHeading: "لا يطابق شيء في المجموعة «{query}» بعد.",
      noResultsBody: "يفهم البحث الوصف كما يفهم الأسماء. أخبرنا كيف تريد أن يكون إحساسه، أو ابدأ بأحد هذه.",
      tryDifferently: "جرّب وصفه بطريقة أخرى",
      orCollection: "أو ابدأ بمجموعة",
      favourites: "مفضّلات الدار",
    },

    /*
     * `term` بالإنجليزية لأن بيانات الكتالوج مخزّنة بالإنجليزية؛ `label` وحده
     * هو ما يُعرض. انظر التعليق المقابل في `en.ts`.
     */
    popularTerms: [
      { label: "عود", term: "oud" },
      { label: "عنبر", term: "amber" },
      { label: "ياسمين", term: "jasmine" },
      { label: "بخور", term: "incense" },
      { label: "أطقم الهدايا", term: "gift set" },
      { label: "أطقم الاكتشاف", term: "discovery" },
    ],
  },

  /*
   * The 404 page. Rendered by `src/app/[locale]/not-found.tsx`, which reads
   * these through `useDictionary()` rather than printing English of its own.
   *
   * The two calls to action reuse the house wordings already established
   * elsewhere in this tree (`العودة للرئيسية` and `استكشف المجموعات`), so a
   * visitor who has seen either button anywhere else reads the same phrase
   * here.
   */
  notFound: {
    heading: "الصفحة غير موجودة",
    body: "هذه الصفحة لم تعد موجودة. ربما نُقلت، أو ربما كُتب العنوان خطأً.",
    primary: "العودة للرئيسية",
    secondary: "استكشف المجموعات",
  },

  regionSwitcher: {
    label: "اللغة والدولة",
    language: "اللغة",
    country: "الدولة",
    international: "دولي",
    shortNames: {
      AE: "الإمارات",
      GB: "بريطانيا",
      SA: "السعودية",
    },
    europe: "أوروبا",
    // Gender-neutral on purpose: it follows مصر and دولي alike.
    current: "حاليًا",
    note: "تُعرض الأسعار بعملة الدولة التي تختارها.",
  },

  currencySwitcher: {
    names: {
      USD: "دولار أمريكي",
      EGP: "جنيه مصري",
      EUR: "يورو",
      GBP: "جنيه إسترليني",
      AED: "درهم إماراتي",
      SAR: "ريال سعودي",
    },
    conversionNote:
      "معروض بـ{currency} بسعر تقريبي. يُحصَّل طلبك بالجنيه المصري.",
  },

  cookieConsent: {
    regionLabel: "الموافقة على ملفات تعريف الارتباط",
    eyebrow: "الخصوصية",
    title: "ملفات تعريف الارتباط في كِيم",
    body: "نستخدم عدداً محدوداً من ملفات تعريف الارتباط للحفاظ على حقيبتك وتذكّر تفضيلاتك. وتُحصى الزيارات دون الكشف عن هويتك، بلا ملفات تعريف ارتباط. لا نستخدم أي ملفات إعلانية، ولا نتعامل مع أي شبكات إعلانات، ولا يُباع تصفّحك أو يُشارك مع أحد.",
    bodyShort:
      "ملفات قليلة تحفظ حقيبتك وتفضيلاتك، ونُحصي الزيارات دون ملفات تعريف ارتباط. لا إعلانات، ولا بيع لبياناتك.",
    policyLink: "اقرأ سياسة ملفات تعريف الارتباط",
    settingsLink: "إعدادات ملفات تعريف الارتباط",
    acceptAll: "قبول الكل",
    decline: "رفض",
    managePreferences: "إدارة التفضيلات",
    hidePreferences: "إخفاء التفضيلات",
    savePreferences: "حفظ التفضيلات",
    alwaysActive: "مُفعّلة دائماً",
    lastUpdated: "آخر تحديث {date}",
    categories: {
      essential: {
        name: "أساسية",
        description:
          "تُبقيك مسجّلاً للدخول، وتحافظ على حقيبتك، وتُؤمّن إتمام الطلب. لا يمكن إيقافها.",
      },
      preferences: {
        name: "التفضيلات",
        description:
          "تتذكّر لغتك ومنطقتك والعطور التي اطّلعت عليها مؤخراً.",
      },
    },
  },
};
