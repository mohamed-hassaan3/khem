/**
 * Prose for the order emails, per locale.
 *
 * Sibling of `./copy.ts` and bound by the same three rules:
 *
 *  - **Not in `src/lib/i18n/dictionaries/*`.** Those ship to the browser in
 *    every page bundle; this is read only by the server, and keeping it here
 *    costs the visitor nothing.
 *  - **`Record<Locale, …>`**, so a third language is a compile error until it
 *    is translated rather than a silent fallback to English.
 *  - **Every string is trusted, author-written content** and is interpolated
 *    into HTML *without* escaping. Visitor input never appears in this file and
 *    must never be added to it. Names, addresses and product names are escaped
 *    at the point they enter a template, in `./order-templates.ts`.
 *
 * ## Which language a message is written in
 *
 * `"Order"."locale"` — a column, not a request property. A shipping notice is
 * sent days after checkout, from an English-only dashboard, so there is no
 * request to infer a language from. See `supabase/sql/0016_checkout.sql`.
 */

import type { Locale } from "@/src/lib/i18n/config";

/**
 * The five moments a customer hears from the house about one order.
 *
 * Five messages, five statuses. `PROCESSING` — where an order begins — takes
 * `confirmation`, which is what checkout would have said: the house has the
 * order and is getting to it. See `mailKindForStatus()` in
 * `./send-order-mail.ts` for the mapping.
 */
export type OrderMailKind =
  | "confirmation"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export interface OrderMessageCopy {
  /** Inbox subject. Supports `{orderNumber}`. */
  subject: string;
  /** Preview line beside the subject. */
  preheader: string;
  eyebrow: string;
  /** Supports `{name}`. */
  headline: string;
  intro: string;
  /** The one operational sentence — what happens next, or what already did. */
  detail: string;
  cta: string;
  signoff: string;
}

/** Labels shared by every order email: the receipt table and the panels. */
export interface OrderLabelCopy {
  orderNumber: string;
  placedOn: string;
  items: string;
  quantity: string;
  subtotal: string;
  delivery: string;
  complimentary: string;
  total: string;
  paymentMethod: string;
  card: string;
  cash: string;
  /** Supports `{amount}`. The one line a cash-on-delivery buyer needs. */
  cashInstruction: string;
  deliverTo: string;
  tracking: string;
  /** Supports `{code}`. */
  trackingCode: string;
  yourNote: string;
  /** Heading over the gift cards (0101). */
  giftCards: string;
  /** "For {name}" on one card. */
  giftFor: string;
  /** One line under the cards: wrapped free, no prices inside. */
  giftPromise: string;
  /** A bottle wrapped as a gift with no card (0102). */
  giftWrapOnly: string;
  /** The closing line when wrapping was switched off (0104). */
  giftPromiseCardOnly: string;
  /** Feedback letter: the heading above the linked item list. */
  shareYourThoughts: string;
  /** Feedback letter: the link beside each item. */
  leaveAComment: string;
}

export const ORDER_LABELS: Record<Locale, OrderLabelCopy> = {
  en: {
    orderNumber: "Order",
    placedOn: "Placed",
    items: "Your Selection",
    quantity: "Qty",
    subtotal: "Subtotal",
    delivery: "Delivery",
    complimentary: "Complimentary",
    total: "Total",
    paymentMethod: "Payment",
    card: "Card",
    cash: "Cash on delivery",
    cashInstruction:
      "Please have {amount} ready for the courier. Payment is collected at your door.",
    deliverTo: "Delivered To",
    tracking: "Tracking",
    trackingCode: "Your tracking reference is {code}.",
    yourNote: "Your Note",
    giftCards: "Your Gifts",
    giftFor: "For {name}",
    giftWrapOnly: "Gift-wrapped, no card",
    giftPromiseCardOnly: "Each card is written by hand. No prices travel inside the parcel.",
    giftPromise: "Every gift is wrapped by hand, free, and each card is written by hand. No prices travel inside the parcel.",
    shareYourThoughts: "What You Chose",
    leaveAComment: "Share your thoughts",
  },
  ar: {
    orderNumber: "الطلب",
    placedOn: "تاريخ الطلب",
    items: "اختيارك",
    quantity: "الكمية",
    subtotal: "المجموع الفرعي",
    delivery: "التوصيل",
    complimentary: "مجاني",
    total: "الإجمالي",
    paymentMethod: "الدفع",
    card: "بطاقة",
    cash: "الدفع عند الاستلام",
    cashInstruction:
      "يرجى تجهيز مبلغ {amount} لمندوب التوصيل. يتم تحصيل المبلغ عند بابك.",
    deliverTo: "عنوان التوصيل",
    tracking: "التتبع",
    trackingCode: "رقم تتبع شحنتك هو {code}.",
    yourNote: "ملاحظتك",
    giftCards: "هداياك",
    giftFor: "إلى {name}",
    giftWrapOnly: "مغلّفة كهدية، دون بطاقة",
    giftPromiseCardOnly: "نكتب كل بطاقة بخط اليد، ولا نضع أي أسعار داخل الطرد.",
    giftPromise: "نغلّف كل هدية يدويًا مجانًا ونكتب كل بطاقة بخط اليد، ولا نضع أي أسعار داخل الطرد.",
    shareYourThoughts: "ما اخترته",
    leaveAComment: "شاركنا رأيك",
  },
};

/*
 * The five status letters (prompts/email-redesign.md). `{name}` and
 * `{orderNumber}` are supported in subject, headline and intro; `{amount}` in
 * the refund preheader. Every promise here must stay true: delivery days come
 * from `DELIVERY_MAX_DAYS`, the return window from `RETURN_WINDOW_DAYS`.
 */
export const ORDER_COPY: Record<Locale, Record<OrderMailKind, OrderMessageCopy>> = {
  en: {
    confirmation: {
      subject: "Your order is confirmed · {orderNumber}",
      preheader: "Your order has reached the house and is being prepared by hand in Cairo.",
      eyebrow: "Order Confirmed",
      headline: "Thank you, {name}.",
      intro:
        "Your order has reached the house. Over the next day it will be prepared by hand in Cairo: each bottle checked, sealed in wax and wrapped before it leaves us.",
      detail: "We will write again the moment your parcel is with the courier.",
      cta: "View Your Order",
      signoff: "With warm regards,",
    },
    shipped: {
      subject: "On its way · {orderNumber}",
      preheader: "Your parcel has left the house and is with the courier.",
      eyebrow: "On Its Way",
      headline: "Your parcel has left the house.",
      intro:
        "Your order has been wrapped, sealed and handed to our courier. It is now making its way to you.",
      detail: "We will write once more when it arrives.",
      cta: "Track Your Order",
      signoff: "With warm regards,",
    },
    delivered: {
      subject: "It has arrived, {name}",
      preheader: "Your KHEM order has been delivered. A few things worth knowing.",
      eyebrow: "Delivered",
      headline: "It has arrived, {name}.",
      intro:
        "We hope the first impression is everything you hoped for. A fragrance is best met unhurried, in the quiet of your own room.",
      detail: "",
      cta: "View Your Order",
      signoff: "With warm regards,",
    },
    cancelled: {
      subject: "Your order {orderNumber} has been cancelled",
      preheader: "Nothing further is owed. Here is what happens to your payment.",
      eyebrow: "Order Cancelled",
      headline: "Your order has been cancelled.",
      intro: "{name}, this order has been cancelled and will not be sent. Nothing further is owed.",
      detail: "If you did not expect this, reply to this letter and we will look into it ourselves.",
      cta: "Write To Us",
      signoff: "With our apologies,",
    },
    refunded: {
      subject: "Your refund for {orderNumber} is on its way",
      preheader: "{amount} is on its way back to you.",
      eyebrow: "Refund Issued",
      headline: "Your refund is on its way.",
      intro: "{name}, we have refunded this order in full. It returns by the same method you paid with.",
      detail:
        "If it has not appeared after ten working days, write to us with your order number and we will send the bank reference.",
      cta: "View Your Order",
      signoff: "With thanks for your patience,",
    },
  },
  ar: {
    confirmation: {
      subject: "تم تأكيد طلبك · {orderNumber}",
      preheader: "وصل طلبك إلى الدار، ونجهّزه الآن يدويًا في القاهرة.",
      eyebrow: "تم تأكيد الطلب",
      headline: "شكرًا لك، {name}.",
      intro:
        "وصل طلبك إلى الدار، ونجهّزه الآن يدويًا في القاهرة. نفحص كل زجاجة ونختمها بالشمع ونغلّفها قبل أن تغادرنا.",
      detail: "سنراسلك فور تسليم طلبك إلى مندوب الشحن.",
      cta: "عرض طلبك",
      signoff: "مع أطيب التحيات،",
    },
    shipped: {
      subject: "في الطريق إليك · {orderNumber}",
      preheader: "غادرت شحنتك الدار وهي الآن مع مندوب الشحن.",
      eyebrow: "في الطريق إليك",
      headline: "غادرت شحنتك الدار.",
      intro: "تم تغليف طلبك وختمه وتسليمه إلى مندوب الشحن، وهو الآن في طريقه إليك.",
      detail: "سنراسلك مرة أخرى عند وصوله.",
      cta: "تتبع طلبك",
      signoff: "مع أطيب التحيات،",
    },
    delivered: {
      subject: "لقد وصل، {name}",
      preheader: "تم تسليم طلبك من كِيم. إليك بعض ما يستحق المعرفة.",
      eyebrow: "تم التسليم",
      headline: "لقد وصل، {name}.",
      intro:
        "نرجو أن يكون الانطباع الأول كما تمنيت. فالعطر يُستقبل على مهل، في هدوء غرفتك.",
      detail: "",
      cta: "عرض طلبك",
      signoff: "مع أطيب التحيات،",
    },
    cancelled: {
      subject: "تم إلغاء طلبك {orderNumber}",
      preheader: "لا توجد أي مستحقات عليك. إليك ما يحدث لمبلغ الدفع.",
      eyebrow: "تم إلغاء الطلب",
      headline: "تم إلغاء طلبك.",
      intro: "{name}، أُلغي هذا الطلب ولن يُشحن. لا توجد أي مستحقات عليك.",
      detail: "إن لم يكن هذا ما توقعته، رُدّ على هذه الرسالة وسننظر في الأمر بأنفسنا.",
      cta: "اكتب إلينا",
      signoff: "مع اعتذارنا،",
    },
    refunded: {
      subject: "المبلغ المسترد لطلبك {orderNumber} في الطريق إليك",
      preheader: "مبلغ {amount} في طريقه إليك.",
      eyebrow: "تم رد المبلغ",
      headline: "المبلغ المسترد في طريقه إليك.",
      intro: "{name}، قمنا برد كامل قيمة هذا الطلب، ويعود إليك بنفس وسيلة الدفع التي استخدمتها.",
      detail:
        "إن لم يظهر المبلغ بعد عشرة أيام عمل، اكتب إلينا برقم طلبك وسنرسل إليك مرجع البنك.",
      cta: "عرض طلبك",
      signoff: "مع شكرنا لتفهّمك،",
    },
  },
};

/**
 * Everything the redesigned order letters say that is not a letter's own prose
 * (prompts/email-redesign.md): the progress line, the panels, the tips.
 */
export interface OrderLetterCopy {
  /** Order number line above the masthead. Supports `{orderNumber}`. */
  topline: string;
  progress: readonly [string, string, string, string];
  expected: string;
  arrivingShortly: string;
  /** Supports `{code}`. */
  courierReference: string;
  yourSelection: string;
  inThisParcel: string;
  /** Supports `{count}`. */
  qty: string;
  totalPaid: string;
  /** Supports `{name}`. On an item line. */
  giftNoteCard: string;
  giftNoteWrap: string;
  /** Supports `{name}`. Over the card preview. */
  yourCardFor: string;
  yourCard: string;
  deliveringTo: string;
  payment: string;
  paidCard: string;
  cashDue: string;
  cashSettled: string;
  promises: readonly [string, string, string];
  firstWear: string;
  firstWearTips: readonly { lead: string; text: string }[];
  worthKnowing: string;
  worthKnowingNotes: readonly { lead: string; text: string }[];
  yourPayment: string;
  /** Supports `{amount}`. */
  released: string;
  releasedNote: string;
  refunded: string;
  refundNote: string;
  theOrder: string;
  houseName: string;
  /** Item facts. */
  ml: string;
  concentrations: Readonly<Record<string, string>>;
  productTypes: Readonly<Record<string, string>>;
  /** Feedback letter. */
  writeComment: string;
  rateIt: string;
}

export const ORDER_LETTER_COPY: Record<Locale, OrderLetterCopy> = {
  en: {
    topline: "Order {orderNumber}",
    progress: ["Confirmed", "Prepared", "With courier", "Delivered"],
    expected: "Expected delivery",
    arrivingShortly: "Arriving shortly",
    courierReference: "Courier reference {code}",
    yourSelection: "Your Selection",
    inThisParcel: "In This Parcel",
    qty: "Qty {count}",
    totalPaid: "Total",
    giftNoteCard: "Gift-wrapped, card for {name}",
    giftNoteWrap: "Gift-wrapped, no card",
    yourCardFor: "Your card, for {name}",
    yourCard: "Your card",
    deliveringTo: "Delivering To",
    payment: "Payment",
    paidCard: "Card · paid in full",
    cashDue: "Cash on delivery · please have {amount} ready for the courier",
    cashSettled: "Cash on delivery",
    promises: ["Wax-sealed by hand", "A sample in every parcel", "7 days to return"],
    firstWear: "Your First Wear",
    firstWearTips: [
      { lead: "Two sprays", text: "on the pulse points: the inside of the wrists, the base of the throat." },
      { lead: "Give it ten minutes", text: "before you judge it. The first minute is the brightest, not the truest." },
      { lead: "Do not rub", text: "your wrists together. It warms the top notes away too quickly." },
    ],
    worthKnowing: "Worth Knowing",
    worthKnowingNotes: [
      { lead: "Keep it from heat and daylight.", text: "A drawer, or the box it came in, keeps it as it was made." },
      { lead: "The sample in your parcel", text: "is chosen by the house. Try it on another day, on its own." },
      { lead: "Something not right?", text: "You have 7 days to return it. Write to us and we will arrange it." },
    ],
    yourPayment: "Your payment",
    released: "{amount} released",
    releasedNote: "Any amount held on your card is released by your bank, usually within 5 to 10 working days.",
    refunded: "Refunded",
    refundNote: "Card refunds usually appear within 5 to 10 working days, depending on your bank.",
    theOrder: "The Order",
    houseName: "The House of KHEM, Cairo",
    ml: "ml",
    concentrations: {
      PARFUM: "Parfum",
      EXTRAIT_DE_PARFUM: "Extrait de Parfum",
      EAU_DE_PARFUM: "Eau de Parfum",
      ATTAR_OIL: "Attar Oil",
    },
    productTypes: { BODY_MIST: "Body Mist", HAIR_MIST: "Hair Mist", ROOM_SPRAY: "Room Spray" },
    writeComment: "Write your comment →",
    rateIt: "Rate it",
  },
  ar: {
    topline: "الطلب {orderNumber}",
    progress: ["تم التأكيد", "قيد التجهيز", "مع المندوب", "تم التسليم"],
    expected: "الموعد المتوقع للوصول",
    arrivingShortly: "يصل قريبًا",
    courierReference: "مرجع الشحن {code}",
    yourSelection: "اختيارك",
    inThisParcel: "في هذا الطرد",
    qty: "الكمية {count}",
    totalPaid: "الإجمالي",
    giftNoteCard: "مغلّفة كهدية، مع بطاقة إلى {name}",
    giftNoteWrap: "مغلّفة كهدية، دون بطاقة",
    yourCardFor: "بطاقتك إلى {name}",
    yourCard: "بطاقتك",
    deliveringTo: "عنوان التوصيل",
    payment: "الدفع",
    paidCard: "بطاقة · تم الدفع بالكامل",
    cashDue: "الدفع عند الاستلام · يرجى تجهيز مبلغ {amount} لمندوب الشحن",
    cashSettled: "الدفع عند الاستلام",
    promises: ["مختومة بالشمع يدويًا", "عيّنة هدية في كل طرد", "إرجاع خلال 7 أيام"],
    firstWear: "أول استخدام",
    firstWearTips: [
      { lead: "رشّتان", text: "على مواضع النبض: باطن المعصمين، وأسفل العنق." },
      { lead: "امنحه عشر دقائق", text: "قبل أن تحكم عليه. الدقيقة الأولى هي الأكثر إشراقًا، لا الأصدق." },
      { lead: "لا تفرك", text: "معصميك معًا، فذلك يُذهب النفحات الأولى سريعًا." },
    ],
    worthKnowing: "ما يستحق المعرفة",
    worthKnowingNotes: [
      { lead: "احفظه بعيدًا عن الحرارة وضوء النهار.", text: "درج، أو العلبة التي وصل فيها، يحفظه كما صُنع." },
      { lead: "العيّنة في طردك", text: "تختارها الدار. جرّبها في يوم آخر، وحدها." },
      { lead: "هناك ما لا يرضيك؟", text: "لديك 7 أيام لإرجاعه. اكتب إلينا وسنرتّب الأمر." },
    ],
    yourPayment: "مبلغ الدفع",
    released: "تم إلغاء حجز {amount}",
    releasedNote: "يُلغي البنك أي مبلغ محجوز على بطاقتك، عادةً خلال 5 إلى 10 أيام عمل.",
    refunded: "المبلغ المسترد",
    refundNote: "يظهر المبلغ المسترد على البطاقة عادةً خلال 5 إلى 10 أيام عمل، حسب البنك.",
    theOrder: "الطلب",
    houseName: "دار كِيم، القاهرة",
    ml: "مل",
    concentrations: {
      PARFUM: "بارفان",
      EXTRAIT_DE_PARFUM: "إكستريه دو بارفان",
      EAU_DE_PARFUM: "أو دو بارفان",
      ATTAR_OIL: "عطر زيتي",
    },
    productTypes: { BODY_MIST: "معطّر الجسم", HAIR_MIST: "معطّر الشعر", ROOM_SPRAY: "معطّر الغرفة" },
    writeComment: "اكتب تعليقك ←",
    rateIt: "قيّمه",
  },
};

/**
 * The letter that arrives a day after the parcel did.
 *
 * A sixth message, and deliberately **not** a member of {@link OrderMailKind}.
 * That union is the status mapping — `mailKindForStatus()` switches over it
 * exhaustively so that adding an `OrderStatus` fails to compile — and a member
 * that no status maps to would quietly weaken the one guarantee it gives.
 *
 * It reuses {@link OrderMessageCopy} because the shape is genuinely the same:
 * an eyebrow, a headline addressed by first name, prose, one operational
 * sentence, a button. What differs is that the body between them is a list of
 * what the reader bought, each line linking to that product's comment area.
 *
 * `detail` is where the honesty lives: a comment is public, and somebody about
 * to write one should know that before they write it, not after.
 */
export const FEEDBACK_COPY: Record<Locale, OrderMessageCopy> = {
  en: {
    subject: "How are you finding your KHEM order {orderNumber}?",
    preheader: "A day with your fragrance — we would love to hear how it wears.",
    eyebrow: "A Day Later",
    headline: "How is it wearing, {name}?",
    intro:
      "A fragrance tells the truth on the second day, not the first — after it has met your skin, your rooms and your hours. Now that yours has had a day, we would be glad to know what you found.",
    detail:
      "Each link opens the bottle's page with the comment field ready. Tap a star to add a rating. What you write appears publicly beside it, under your first name or as a guest, and helps the next person choose.",
    // Points at the order itself, as the delivered message does — see
    // `customerFeedbackEmail`. The collections are one click further on.
    cta: "View Your Order",
    signoff: "With warm regards,",
  },
  ar: {
    subject: "كيف تجد طلبك {orderNumber} من كِيم؟",
    preheader: "يوم واحد مع عطرك — يسعدنا أن نعرف كيف وجدته.",
    eyebrow: "بعد يوم",
    headline: "كيف وجدته، {name}؟",
    intro:
      "العطر يكشف حقيقته في اليوم الثاني لا الأول — بعد أن يلتقي ببشرتك وبيتك وساعات يومك. وقد مضى على عطرك يوم، فيسعدنا أن نعرف رأيك.",
    detail:
      "يفتح كل رابط صفحة الزجاجة وحقل التعليق جاهز. اضغط نجمة لتضيف تقييمك. ما تكتبه يظهر علنًا بجوارها، باسمك الأول أو كضيف، ويساعد من يأتي بعدك على الاختيار.",
    cta: "عرض طلبك",
    signoff: "مع أطيب التحيات،",
  },
};

/** The feedback subject when the letter is about one bottle. Supports `{product}`. */
export const FEEDBACK_SUBJECT_ONE: Record<Locale, string> = {
  en: "How does {product} wear on you?",
  ar: "كيف تجد {product} عليك؟",
};

/**
 * "Payment not completed" — the letter to a customer whose card payment never
 * arrived and whose order the house has therefore cancelled
 * (prompts/payment-and-bag-reminders.md, supabase/sql/0114_payment_reminders.sql).
 *
 * Not an {@link OrderMailKind}: no status maps to it. A cancellation the desk
 * makes by hand still sends the ordinary cancelled letter; this one goes only to
 * an order `expire_unpaid_orders()` stamped.
 *
 * The first thing it says is that nothing was charged, because that is the
 * first thing the reader worries about. No discount, ever: a letter that pays
 * people for a failed payment teaches them to fail one.
 */
export interface PaymentReminderCopy {
  subject: string;
  /** Supports `{orderNumber}`. */
  preheader: string;
  eyebrow: string;
  /** Supports `{name}`. */
  headline: string;
  /** Supports `{orderNumber}`. */
  intro: string;
  detail: string;
  cta: string;
  /** The alternative, in one line. */
  cash: string;
  signoff: string;
}

export const PAYMENT_REMINDER_COPY: Record<Locale, PaymentReminderCopy> = {
  en: {
    subject: "Your payment did not go through. Your selection is saved",
    preheader: "Nothing was charged for order {orderNumber}. Your selection is one step away.",
    eyebrow: "Payment Not Completed",
    headline: "Your selection is waiting, {name}.",
    intro:
      "The card payment for order {orderNumber} did not go through, so nothing has been charged. This happens most often when a bank asks for a one-time code and the page closes before it is entered.",
    detail:
      "Everything you chose is saved. The button below puts it back in your bag, on any device, so you can pick up where you left off.",
    cta: "Complete Your Order",
    cash: "Prefer to pay at the door? Cash on delivery is available at checkout.",
    signoff: "With warm regards,",
  },
  ar: {
    subject: "لم تكتمل عملية الدفع، واختيارك محفوظ",
    preheader: "لم نخصم أي مبلغ مقابل الطلب {orderNumber}. اختيارك على بُعد خطوة واحدة.",
    eyebrow: "لم يكتمل الدفع",
    headline: "اختيارك بانتظارك، {name}.",
    intro:
      "لم تكتمل عملية الدفع بالبطاقة للطلب {orderNumber}، لذلك لم نخصم أي مبلغ. يحدث هذا غالبًا حين يطلب البنك رمز تحقق لمرة واحدة وتُغلق الصفحة قبل إدخاله.",
    detail:
      "كل ما اخترته محفوظ. يعيده الزر أدناه إلى حقيبتك على أي جهاز، لتكمل من حيث توقفت.",
    cta: "أكمل طلبك",
    cash: "تفضّل الدفع عند الباب؟ الدفع عند الاستلام متاح عند إتمام الطلب.",
    signoff: "مع أطيب التحيات،",
  },
};
