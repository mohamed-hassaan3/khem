/**
 * Prose for the two account letters: the welcome and the invitation.
 *
 * ## Why not `./copy.ts`
 *
 * That file already exports a `WELCOME_COPY`, and it is the **Inner Circle**
 * welcome — the letter a newsletter subscriber receives. This is a different
 * letter to a different person about a different thing, and two constants called
 * welcome in one module is how the wrong one eventually gets imported.
 *
 * Everything else follows that file's rules exactly, because they are good ones:
 *
 *  - `Record<Locale, …>`, so a third language is a compile error until it is
 *    translated rather than a silent fallback to English.
 *  - Server-only prose. It is never in a page bundle, which is why it does not
 *    live in `src/lib/i18n/dictionaries/*`.
 *  - **Every string here is trusted, author-written content**, interpolated into
 *    HTML without escaping. Visitor input never appears in this file. The one
 *    visitor-supplied value either letter renders — a first name — arrives as a
 *    parameter and is escaped at the point it is written.
 */

import type { Locale } from "@/src/lib/i18n/config";

export interface AccountWelcomeCopy {
  subject: string;
  preheader: string;
  eyebrow: string;
  /** Supports `{name}`; the unnamed variant is used when Clerk holds no name. */
  headline: string;
  headlineNoName: string;
  intro: string;
  /** What the house is, in two sentences. §7.3's "short introduction". */
  house: string;
  /** Introduces the voucher block. Omitted entirely when there is no code. */
  privilegeLead: string;
  privilegeLabel: string;
  /** Supports `{date}`. */
  privilegeExpiry: string;
  privilegeNoExpiry: string;
  /** How to use it, in one line. */
  privilegeHow: string;
  cta: string;
  /** Shown in place of the privilege block when no welcome offer is running. */
  noPrivilege: string;
  signoff: string;
}

export interface InvitationCopy {
  subject: string;
  preheader: string;
  eyebrow: string;
  headline: string;
  intro: string;
  house: string;
  cta: string;
  /** Supports `{days}`. */
  expiry: string;
  /** For the plain-text part, where a bare URL has nowhere else to go. */
  linkLabel: string;
  signoff: string;
}

export const ACCOUNT_WELCOME_COPY: Record<Locale, AccountWelcomeCopy> = {
  en: {
    subject: "Welcome to KHEM House",
    preheader: "A world where heritage, craftsmanship and fragrance meet.",
    eyebrow: "Welcome to the House",
    headline: "Welcome, {name}.",
    headlineNoName: "Welcome to KHEM House.",
    intro: "Your account keeps your orders, your addresses and the privileges we set aside for you.",
    house:
      "KHEM was founded in Cairo in 2025 to bring Egypt's oldest art back into everyday life. Our oils come from a perfumery house in Grasse. Each composition takes around three months and more than a hundred trials before it is bottled, then it is finished by hand, in small numbers.",
    privilegeLead:
      "As a welcome to our House, we are pleased to offer you a private privilege.",
    privilegeLabel: "Your welcome code",
    privilegeExpiry: "Yours until {date}.",
    privilegeNoExpiry: "Yours to use whenever you are ready.",
    privilegeHow:
      "Enter it at checkout, or choose it from your account. It is already waiting there.",
    cta: "Explore KHEM House",
    noPrivilege:
      "Your account is ready whenever you are. New compositions and private offers reach you here first.",
    signoff: "With warm regards,",
  },
  ar: {
    subject: "أهلًا بك في دار كِيم",
    preheader: "عالم يلتقي فيه التراث والحرفة والعطر.",
    eyebrow: "أهلًا بك في الدار",
    headline: "أهلًا بك، {name}.",
    headlineNoName: "أهلًا بك في دار كِيم.",
    intro: "يحفظ حسابك طلباتك وعناوينك والامتيازات التي نخصّصها لك.",
    house:
      "تأسست كِيم في القاهرة عام 2025 لتعيد أقدم فنون مصر إلى الحياة اليومية. تأتي زيوتنا من دار عطور في غراس، وتستغرق كل تركيبة نحو ثلاثة أشهر وأكثر من مئة تجربة قبل تعبئتها، ثم تُنهى يدويًا وبأعداد محدودة.",
    privilegeLead: "ترحيبًا بك في دارنا، يسعدنا أن نمنحك امتيازًا خاصًا.",
    privilegeLabel: "رمزك الترحيبي",
    privilegeExpiry: "صالح لك حتى {date}.",
    privilegeNoExpiry: "استخدمه متى شئت.",
    privilegeHow:
      "أدخله عند إتمام الطلب، أو اختره من حسابك؛ فهو في انتظارك هناك.",
    cta: "تعرّف على دار كِيم",
    noPrivilege:
      "حسابك جاهز متى أردت. التركيبات الجديدة والعروض الخاصة تصلك هنا أولًا.",
    signoff: "مع أطيب التحيات،",
  },
};

export const INVITATION_COPY: Record<Locale, InvitationCopy> = {
  en: {
    subject: "An invitation to KHEM House",
    preheader: "Your place at the house is waiting.",
    eyebrow: "A Private Invitation",
    headline: "You are invited.",
    intro:
      "The house has opened a place for you at KHEM. Accept the invitation below and your account will be ready in a moment, with the privileges the house extends to its members.",
    house:
      "KHEM composes fragrance in Cairo, drawing on five millennia of Egyptian perfumery. Each bottle is finished by hand, and each composition is made in small number.",
    cta: "Accept Invitation",
    expiry: "This invitation is yours for {days} days.",
    linkLabel: "Accept your invitation:",
    signoff: "With warm regards,",
  },
  ar: {
    subject: "دعوة إلى دار كِيم",
    preheader: "مكانك في الدار بانتظارك.",
    eyebrow: "دعوة خاصة",
    headline: "أنت مدعو.",
    intro:
      "فتحت الدار لك مكانًا في كِيم. اقبل الدعوة أدناه ليصبح حسابك جاهزًا في لحظات، بما تحمله من امتيازات تمنحها الدار لأعضائها.",
    house:
      "تصنع كِيم عطورها في القاهرة، مستلهمةً خمسة آلاف عام من فنّ العطر المصري. كل زجاجة تُنهى يدويًا، وكل تركيبة تُصنع بأعداد محدودة.",
    cta: "قبول الدعوة",
    expiry: "هذه الدعوة صالحة لك لمدة {days} يومًا.",
    linkLabel: "اقبل دعوتك:",
    signoff: "مع أطيب التحيات،",
  },
};

/**
 * The redesign's additions to the two account letters
 * (prompts/email-redesign.md): "Where to begin", the invitation's quote, and
 * why an invitation reached somebody who did not ask for it.
 */
export interface AccountLetterExtras {
  picksLabel: string;
  picks: readonly { slug: string; name: string; text: string; image: string }[];
  discover: string;
  quote: string;
  quoteBy: string;
  invitationWhy: string;
  houseName: string;
}

const BOTTLE = "https://res.cloudinary.com/co1xzkhf/image/upload/c_fill,g_auto,w_536,h_616,q_auto:good,f_jpg";

export const ACCOUNT_LETTER_EXTRAS: Record<Locale, AccountLetterExtras> = {
  en: {
    picksLabel: "Where to begin",
    picks: [
      { slug: "onyx-night", name: "Onyx Night", text: "Frankincense, smoked incense, black pepper. Evening, and quiet.", image: `${BOTTLE}/hero-onyx_night.webp` },
      { slug: "ivory-temple", name: "Ivory Temple", text: "Solar musk, bergamot, clean aldehydes. Morning light on stone.", image: `${BOTTLE}/hero-ivory_temple.webp` },
    ],
    discover: "Discover",
    quote: "We make few bottles, and we finish each one by hand.",
    quoteBy: "The House of KHEM",
    invitationWhy:
      "You received this because someone at KHEM House invited this address. If it was not meant for you, simply ignore it.",
    houseName: "The House of KHEM, Cairo",
  },
  ar: {
    picksLabel: "من أين تبدأ",
    picks: [
      { slug: "onyx-night", name: "Onyx Night", text: "لبان، وبخور مدخّن، وفلفل أسود. للمساء والسكينة.", image: `${BOTTLE}/hero-onyx_night.webp` },
      { slug: "ivory-temple", name: "Ivory Temple", text: "مسك شمسي، وبرغموت، وألدهيدات نقية. ضوء الصباح على الحجر.", image: `${BOTTLE}/hero-ivory_temple.webp` },
    ],
    discover: "اكتشف",
    quote: "نصنع زجاجات قليلة، ونُنهي كل واحدة منها يدويًا.",
    quoteBy: "دار كِيم",
    invitationWhy:
      "وصلتك هذه الرسالة لأن أحدًا في دار كِيم دعا هذا العنوان. إن لم تكن موجّهة إليك، فتجاهلها ببساطة.",
    houseName: "دار كِيم، القاهرة",
  },
};
