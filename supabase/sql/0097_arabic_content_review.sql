-- KHEM — Arabic content review: every Arabic word an Egyptian shopper reads
-- (prompts/arabic-content-review.md, approved by the owner 2026-12-13).
--
-- Content only: no schema change, no price, stock, discount, delivery fee or
-- order data is touched. Applied by `npm run db:migrate` in ONE transaction.
--
--   * Policies (Privacy, Terms, Returns, Cookies) rewritten in EN + AR to how
--     the house runs today: Paymob, Hostinger, Cloudflare; Egypt only; delivery
--     within 3 days; 14-day returns with courier pickup; change-of-mind return
--     delivery paid by the customer (no amounts stated); COD refunds.
--   * One true story: founder Mohamed Hassaan, Cairo 2025, natural oils from a
--     Grasse oil house, three months and 100+ trials per fragrance. Unverified
--     claims removed (Murano, tree planting, named experts, buying trips,
--     numbered runs). Testimonials unpublished until confirmed.
--   * Sets: Initiation = 6 Signature vials; Complete Library = 12 (Signature +
--     Gemstone, no Noir); Gilded Offering = Sapphire + Lapis.
--   * Arabic: Noir = نور, Signature = سيجنتشر, الأحجار الكريمة, معطّر الجسم /
--     معطّر الشعر; plain فصحى, no dialect; missing Arabic filled (announcements,
--     enquiry subjects, offer, stockists, home featured band).
--
-- Product descriptions/stories change, so re-embed the catalogue afterwards
-- (`npx tsx scripts/embed-catalog.ts`), then `npm run db:dump`.

update "LegalDocument" set "sections_ar" = $k$[{"id": "who-we-are", "title": "من نحن", "blocks": [{"kind": "text", "text": "دار عطور كِيم (KHEM Fragrance House) دار عطور مقرّها القاهرة، مصر. حين تتسوّق معنا أو تتصفّح الموقع أو تراسلنا، نكون نحن المسؤولين عن المعلومات الشخصية التي تشاركها معنا."}, {"kind": "text", "text": "لأي سؤال عن هذه الصفحة، راسلنا مباشرة على info@khemperfumes.com. يقرأ فريقنا كل رسالة بنفسه."}, {"kind": "note", "text": "بيانات الشركة: دار عطور كِيم (KHEM Fragrance House)، القاهرة، مصر. سننشر هنا رقم السجل التجاري والبطاقة الضريبية فور صدورهما."}]}, {"id": "what-we-collect", "title": "ما الذي نجمعه", "blocks": [{"kind": "text", "text": "نجمع فقط ما يحتاجه الطلب أو الحساب، لا أكثر."}, {"kind": "list", "items": ["بيانات الحساب — اسمك وبريدك الإلكتروني وكلمة المرور، ويحفظها مزوّد خدمة تسجيل الدخول.", "بيانات الطلب والتوصيل — عنوانك ورقم هاتفك والمنتجات اللازمة لإيصال طلبك إليك.", "تأكيد الدفع — نجاح عملية الدفع، وآخر أربعة أرقام من البطاقة عند الدفع بها. لا نرى رقم بطاقتك كاملًا ولا نحتفظ به؛ يتولّى مزوّد الدفع ذلك بالكامل.", "رسائلك إلينا — ما كتبته والبريد الذي نردّ عليه.", "إحصاءات زيارات مجهولة الهوية — الصفحات التي تُقرأ وطريقة تنقّل الزوّار في الموقع، تُحصى دون ملفات تعريف ارتباط ولا ترتبط باسمك أبدًا."]}]}, {"id": "why-we-use-it", "title": "لماذا نستخدمه", "blocks": [{"kind": "list", "items": ["لاستلام طلبك وتجهيزه وتوصيله، وإبلاغك بحالته.", "لحماية حسابك وتمكينك من تسجيل الدخول إليه.", "للردّ على أسئلتك وحلّ أي مشكلة في طلبك.", "للوفاء بالتزاماتنا وفق قوانين الضرائب والتجارة في مصر.", "لنفهم بشكل عام أي أجزاء الموقع تعمل جيدًا وأيها يحتاج إلى تحسين.", "لإرسال أخبارنا وعروضنا إليك — فقط إن طلبتها، وحتى تطلب منّا التوقّف."]}]}, {"id": "who-we-share-it-with", "title": "مع من نشاركه", "blocks": [{"kind": "text", "text": "لا نبيع بياناتك ولا نشاركها مع المعلنين. لا تصل إلا إلى مزوّدي الخدمات الذين يعمل بهم المتجر، وكلٌّ منهم يحصل فقط على ما يحتاجه:"}, {"kind": "table", "table": {"head": ["الشريك", "دوره"], "rows": [["Paymob", "الدفع بالبطاقة والمحافظ الإلكترونية"], ["Clerk", "تسجيل الدخول وحماية الحساب"], ["Supabase", "استضافة قاعدة البيانات"], ["Cloudinary", "صور المنتجات والمقالات"], ["Resend", "رسائل الطلبات والحساب"], ["Hostinger", "استضافة خادم الموقع (ألمانيا)"], ["Cloudflare", "تشغيل الموقع وحمايته"]]}}, {"kind": "text", "text": "إلى جانب ذلك، نشارك اسمك ورقم هاتفك وعنوانك مع شركة الشحن التي توصّل طلبك، ولا نشارك أي معلومات مع الجهات الرسمية إلا إذا ألزمنا القانون بذلك."}]}, {"id": "how-long-we-keep-it", "title": "مدة الاحتفاظ بالبيانات", "blocks": [{"kind": "table", "table": {"head": ["المعلومة", "مدة الاحتفاظ"], "rows": [["بيانات الحساب", "طالما حسابك مفتوح"], ["سجلات الطلبات والفواتير", "المدة التي تحدّدها قوانين الضرائب والتجارة في مصر"], ["رسائل الدعم", "24 شهرًا من إغلاق استفسارك"], ["الموافقة على الرسائل التسويقية", "حتى تسحبها"], ["إحصاءات الزيارات المجهولة", "مجمّعة، ولا ترتبط بك أبدًا"]]}}]}, {"id": "your-rights", "title": "حقوقك", "blocks": [{"kind": "text", "text": "أينما كنت، يحقّ لك أن تطلب منّا أيًّا مما يلي:"}, {"kind": "list", "items": ["الاطّلاع على المعلومات الشخصية التي نحتفظ بها عنك.", "تصحيح أي معلومة خاطئة أو قديمة.", "حذف حسابك وأي بيانات لا يلزمنا القانون بالاحتفاظ بها.", "الحصول على نسخة من بياناتك بصيغة قابلة للنقل.", "إيقاف استخدام معيّن لمعلوماتك.", "إيقاف الرسائل التسويقية في أي وقت دون ذكر السبب."]}, {"kind": "text", "text": "راسلنا على info@khemperfumes.com لأيٍّ منها. نردّ خلال ثلاثين يومًا، ودون أي مقابل."}]}, {"id": "security", "title": "الأمان", "blocks": [{"kind": "text", "text": "كل صفحات الموقع ونماذجه تعمل عبر اتصال مشفّر. تذهب بيانات بطاقتك مباشرة إلى مزوّد الدفع ولا تمرّ بخوادمنا. ولا يطّلع على سجلات العملاء إلا من يحتاجها لأداء عمله."}, {"kind": "text", "text": "لا يوجد نظام كامل. وإن تأثّرت معلوماتك يومًا باختراق، فسنبلغك فورًا وبوضوح بما حدث وما عليك فعله."}]}, {"id": "changes-to-this-policy", "title": "التعديلات على هذه السياسة", "blocks": [{"kind": "text", "text": "مع نموّ الدار قد تتغيّر هذه السياسة. يوضّح التاريخ أعلى الصفحة النسخة الحالية دائمًا، وسنبلغك مباشرة بأي تغيير يؤثّر عليك بشكل جوهري."}]}]$k$::jsonb, "lede_ar" = $k$ما نجمعه من بيانات، ولماذا، وكيف تبقى متحكّمًا فيها.$k$, "title_ar" = $k$سياسة الخصوصية$k$, "eyebrow_ar" = $k$قانوني$k$, "sections" = $k$[{"id": "who-we-are", "title": "Who We Are", "blocks": [{"kind": "text", "text": "KHEM Fragrance House is a fragrance house based in Cairo, Egypt. When you shop with us, browse the site, or write to us, we are responsible for the personal information you share."}, {"kind": "text", "text": "Questions about anything on this page can go straight to info@khemperfumes.com. A person reads every message."}, {"kind": "note", "text": "Company details: KHEM Fragrance House, Cairo, Egypt. Our commercial registration and tax identification numbers are pending publication and will be listed here once issued."}]}, {"id": "what-we-collect", "title": "What We Collect", "blocks": [{"kind": "text", "text": "Only what an order or an account needs. Nothing more."}, {"kind": "list", "items": ["Account details — your name, email address and password, held by our sign-in provider.", "Order and delivery details — your address, phone number and the items needed to get your order to you.", "Payment confirmation — whether a payment succeeded and, for cards, the last four digits. We never see or store your full card number; our payment provider handles it from start to finish.", "Messages you send us — what you wrote and the address we reply to.", "Anonymous visit statistics — which pages are read and how visitors move through the site, counted without cookies and never linked to your name."]}]}, {"id": "why-we-use-it", "title": "Why We Use It", "blocks": [{"kind": "list", "items": ["To take, prepare and deliver your order, and to keep you updated on it.", "To keep your account secure and let you sign back in.", "To answer your questions and resolve any problem with an order.", "To meet our obligations under Egyptian tax and commercial law.", "To understand, in aggregate, which parts of the site work well and which do not.", "To send you news and offers — only if you asked for them, and only until you ask us to stop."]}]}, {"id": "who-we-share-it-with", "title": "Who We Share It With", "blocks": [{"kind": "text", "text": "We do not sell your data, and we do not share it with advertisers. It reaches only the service providers that make the shop work, and only the part each one needs:"}, {"kind": "table", "table": {"head": ["Partner", "What they handle"], "rows": [["Paymob", "Card and mobile-wallet payments"], ["Clerk", "Account sign-in and security"], ["Supabase", "Database hosting"], ["Cloudinary", "Product and editorial images"], ["Resend", "Order and account emails"], ["Hostinger", "Website server hosting (Germany)"], ["Cloudflare", "Website delivery and protection"]]}}, {"kind": "text", "text": "Beyond these, we share your name, phone number and address with the courier delivering your order, and information with the authorities only where the law requires it."}]}, {"id": "how-long-we-keep-it", "title": "How Long We Keep It", "blocks": [{"kind": "table", "table": {"head": ["Information", "Kept for"], "rows": [["Account details", "As long as your account is open"], ["Order and invoice records", "As long as Egyptian tax and commercial law requires"], ["Support messages", "24 months from the close of your enquiry"], ["Marketing consent", "Until you withdraw it"], ["Anonymous visit statistics", "Aggregated; never linked to you"]]}}]}, {"id": "your-rights", "title": "Your Rights", "blocks": [{"kind": "text", "text": "Wherever you live, you can ask us to do any of the following:"}, {"kind": "list", "items": ["Show you the personal information we hold about you.", "Correct anything that is wrong or out of date.", "Delete your account and any data we are not legally required to keep.", "Send you a copy of your data in a portable format.", "Stop a particular use of your information.", "Stop sending you marketing at any time, without giving a reason."]}, {"kind": "text", "text": "Write to info@khemperfumes.com for any of them. We reply within thirty days, and it is always free."}]}, {"id": "security", "title": "Security", "blocks": [{"kind": "text", "text": "Every page and form on this site is served over an encrypted connection. Card details go directly to our payment provider and never touch our servers. Access to customer records is limited to the people who need it for their work."}, {"kind": "text", "text": "No system is perfect. If a breach ever affects your information, we will tell you promptly and plainly what happened and what to do."}]}, {"id": "changes-to-this-policy", "title": "Changes To This Policy", "blocks": [{"kind": "text", "text": "As the house grows, this policy may change. The date at the top of the page always shows the current version, and we will tell you directly about any change that significantly affects you."}]}]$k$::jsonb, "lede" = $k$What we collect, why we collect it, and the control you keep over it.$k$, "updatedAt" = now() where "slug" = $k$privacy-policy$k$;

update "LegalDocument" set "sections_ar" = $k$[{"id": "who-you-are-buying-from", "title": "ممّن تشتري", "blocks": [{"kind": "text", "text": "كل طلب على هذا الموقع هو اتفاق مع دار عطور كِيم (KHEM Fragrance House)، ومقرّها القاهرة، مصر. وتسري هذه الشروط على كل الطلبات."}, {"kind": "note", "text": "بيانات الشركة: دار عطور كِيم (KHEM Fragrance House)، القاهرة، مصر. سننشر هنا رقم السجل التجاري والبطاقة الضريبية فور صدورهما."}]}, {"id": "orders-and-acceptance", "title": "الطلبات وقبولها", "blocks": [{"kind": "text", "text": "يُعتبر طلبك مقبولًا عندما نرسل إليك رسالة التأكيد بالبريد الإلكتروني، ويجوز لنا قبل ذلك الاعتذار عنه."}, {"kind": "text", "text": "إذا تبيّن أن منتجًا غير متوفّر، أو أن وصفًا أو سعرًا غير صحيح، فقد نلغي الطلب أو نعدّله. وفي هذه الحالة نبلغك فورًا، ونردّ إليك كامل ما دفعته."}]}, {"id": "pricing-and-payment", "title": "الأسعار والدفع", "blocks": [{"kind": "text", "text": "الأسعار بالجنيه المصري وشاملة الضرائب. تُضاف رسوم توصيل تظهر لك عند إتمام الطلب قبل التأكيد، والتوصيل مجاني للطلبات التي تتجاوز حدًّا معيّنًا، وتوضّح لك حقيبة التسوّق كم تبقّى للوصول إليه."}, {"kind": "text", "text": "يمكنك الدفع بالبطاقة أو المحفظة الإلكترونية عبر صفحة Paymob الآمنة، أو نقدًا عند الاستلام. وبإتمامك الطلب تؤكّد أنك مخوَّل باستخدام وسيلة الدفع التي اخترتها."}, {"kind": "text", "text": "إذا ظهر سعر بالخطأ، نتواصل معك قبل تحصيل أي مبلغ، ولك أن تؤكّد الطلب بالسعر الصحيح أو تلغيه. وإن تعذّر الوصول إليك، نلغي الطلب ونردّ المبلغ."}]}, {"id": "shipping-and-delivery", "title": "الشحن والتوصيل", "blocks": [{"kind": "text", "text": "نوصّل حاليًا داخل مصر فقط. يصلك طلبك خلال 3 أيام من تأكيده، ويتصل بك مندوب التوصيل قبل الوصول."}, {"kind": "text", "text": "إذا تأخّر طردك أو فُقد، أخبرنا، وسنتابع الأمر مع شركة الشحن نيابةً عنك حتى يُحلّ."}]}, {"id": "returns", "title": "الإرجاع", "blocks": [{"kind": "text", "text": "لديك أربعة عشر يومًا من الاستلام لإرجاع منتج غير مفتوح ومغلّف في عبوته الأصلية. إذا كان الإرجاع لأنك غيّرت رأيك، فرسوم توصيل الإرجاع على حسابك، أما المنتجات المعيبة أو التالفة أو الخاطئة فنستلمها مجانًا. لا يمكن إرجاع العيّنات وأطقم الاكتشاف، ولا العطر المفتوح لأسباب صحية إلا إذا كان معيبًا."}, {"kind": "link", "text": "الخطوات كاملة، بما فيها الطلبات التالفة أو الخاطئة، موضّحة في", "label": "صفحة الإرجاع والاستبدال", "href": "/return-exchange"}]}, {"id": "product-information", "title": "معلومات المنتج", "blocks": [{"kind": "text", "text": "نصف عطورنا بأكبر قدر من الدقة. النفحات تصف طابع العطر وليست قائمة كيميائية، والصور للتوضيح — فالزجاج والضوء يبدوان على الشاشة بشكل مختلف عنهما في اليد."}, {"kind": "text", "text": "زيوتنا طبيعية، والمواد الطبيعية تختلف قليلًا من حصاد لآخر، لذا قد يختلف العطر اختلافًا بسيطًا بين دفعة وأخرى. هذه طبيعة المكوّنات وليست عيبًا."}]}, {"id": "fragrance-safety", "title": "سلامة الاستخدام", "blocks": [{"kind": "text", "text": "العطر مستحضر تجميلي مركّز. تحمل عبوة كل زجاجة قائمة مكوّناتها كاملة ومسبّبات الحساسية. اقرأها قبل أول استخدام، وإن كانت بشرتك حسّاسة فجرّبه على مساحة صغيرة أولًا."}, {"kind": "text", "text": "أبعد العطر عن العينين وعن متناول الأطفال، وأوقف استخدامه إن ظهر أي تهيّج."}, {"kind": "note", "text": "العطر قابل للاشتعال. احفظه بعيدًا عن أشعة الشمس المباشرة والحرارة واللهب، ولا ترشّه أبدًا بالقرب من النار."}]}, {"id": "intellectual-property", "title": "الملكية الفكرية", "blocks": [{"kind": "text", "text": "اسم كِيم وشعارها، وتصميم زجاجاتنا وعبواتنا، وصورنا، والنصوص على هذا الموقع، كلها ملك لنا. يسعدنا أن تشاركها أو تضع روابط إليها، لكن لا يجوز استخدامها تجاريًا أو بطريقة توحي بأننا نؤيّد شيئًا ما دون إذن كتابي منّا."}]}, {"id": "governing-law", "title": "القانون المطبّق", "blocks": [{"kind": "text", "text": "تخضع هذه الشروط لقوانين جمهورية مصر العربية، وتختص المحاكم المصرية المختصة بالنظر في أي نزاع."}, {"kind": "text", "text": "وقبل أن يصل الأمر إلى ذلك، راسلنا — فمعظم المشكلات تُحلّ بحديث بسيط. نردّ على الشكاوى المرسلة إلى info@khemperfumes.com خلال سبعة أيام عمل."}]}, {"id": "changes-to-these-terms", "title": "التعديلات على هذه الشروط", "blocks": [{"kind": "text", "text": "قد نحدّث هذه الشروط مع نموّ الدار. والنسخة التي تسري على طلبك هي المنشورة يوم طلبته، ويوضّح التاريخ أعلى الصفحة موعد آخر تحديث."}]}]$k$::jsonb, "lede_ar" = $k$الاتفاق بينك وبين كِيم عند الطلب — ما نلتزم به تجاهك، وما نطلبه منك.$k$, "title_ar" = $k$الشروط والأحكام$k$, "eyebrow_ar" = $k$قانوني$k$, "sections" = $k$[{"id": "who-you-are-buying-from", "title": "Who You Are Buying From", "blocks": [{"kind": "text", "text": "Every order placed on this site is an agreement with KHEM Fragrance House, a fragrance house based in Cairo, Egypt. These terms apply to every order."}, {"kind": "note", "text": "Company details: KHEM Fragrance House, Cairo, Egypt. Our commercial registration and tax identification numbers are pending publication and will be listed here once issued."}]}, {"id": "orders-and-acceptance", "title": "Orders And Acceptance", "blocks": [{"kind": "text", "text": "Your order is accepted when we send you a confirmation email. Until then we may decline it."}, {"kind": "text", "text": "If an item turns out to be unavailable, or a description or price is wrong, we may cancel or amend the order. If that happens we will tell you straight away, and anything you have paid is refunded in full."}]}, {"id": "pricing-and-payment", "title": "Pricing And Payment", "blocks": [{"kind": "text", "text": "Prices are in Egyptian pounds and include applicable taxes. A delivery charge applies and is shown at checkout before you confirm; orders above a set amount are delivered free, and your bag shows how close you are."}, {"kind": "text", "text": "You can pay by card or mobile wallet through Paymob's secure page, or in cash on delivery. By placing an order you confirm that you are authorised to use the payment method you choose."}, {"kind": "text", "text": "If a price is listed in error, we will contact you before charging you. You can confirm the order at the correct price or cancel it. If we cannot reach you, we cancel and refund."}]}, {"id": "shipping-and-delivery", "title": "Shipping And Delivery", "blocks": [{"kind": "text", "text": "We currently deliver within Egypt only. Your order reaches you within 3 days of confirmation, and the courier calls before arriving."}, {"kind": "text", "text": "If a parcel is late or goes missing, tell us. We will follow it up with the courier on your behalf until it is resolved."}]}, {"id": "returns", "title": "Returns", "blocks": [{"kind": "text", "text": "You have fourteen days from delivery to return a product that is unopened, sealed and in its original packaging. If you return an item because you changed your mind, the return delivery charge is yours to pay. Faulty, damaged or incorrect items are collected free of charge. Samples and discovery sets cannot be returned, and opened fragrance cannot be returned for hygiene reasons unless it is faulty."}, {"kind": "link", "text": "The full procedure, including damaged and incorrect orders, is on our", "label": "Returns & Exchanges page", "href": "/return-exchange"}]}, {"id": "product-information", "title": "Product Information", "blocks": [{"kind": "text", "text": "We describe our fragrances as accurately as we can. Notes describe the character of a fragrance, not a chemical list, and photographs are a guide — glass and light look different on a screen than in the hand."}, {"kind": "text", "text": "Our oils are natural, and natural materials vary slightly from harvest to harvest, so a fragrance may differ subtly between batches. This is a quality of the ingredients, not a defect."}]}, {"id": "fragrance-safety", "title": "Fragrance Safety", "blocks": [{"kind": "text", "text": "Perfume is a concentrated cosmetic product. Every bottle lists its full ingredients and allergens on the packaging. Read them before first use, and if your skin is sensitive, test a small area first."}, {"kind": "text", "text": "Keep fragrance away from the eyes and out of reach of children. Stop using it if irritation appears."}, {"kind": "note", "text": "Perfume is flammable. Keep it away from direct sunlight, heat and open flame, and never spray it near a flame."}]}, {"id": "intellectual-property", "title": "Intellectual Property", "blocks": [{"kind": "text", "text": "The KHEM name and logo, our bottle and packaging designs, our photography and the writing on this site belong to us. You are welcome to share and link to them, but you may not use them commercially, or in a way that suggests we endorse something, without our written permission."}]}, {"id": "governing-law", "title": "Governing Law", "blocks": [{"kind": "text", "text": "These terms are governed by the laws of the Arab Republic of Egypt, and the competent Egyptian courts have jurisdiction over any dispute."}, {"kind": "text", "text": "Before it ever gets that far, write to us — almost everything is solved with a conversation. Complaints sent to info@khemperfumes.com are answered within seven business days."}]}, {"id": "changes-to-these-terms", "title": "Changes To These Terms", "blocks": [{"kind": "text", "text": "We may update these terms as the house grows. The version that applies to your order is the one published on the day you placed it; the date at the top of this page shows when it last changed."}]}]$k$::jsonb, "lede" = $k$The agreement between you and KHEM when you place an order — what we promise you, and what we ask in return.$k$, "updatedAt" = now() where "slug" = $k$terms-conditions$k$;

update "LegalDocument" set "sections_ar" = $k$[{"id": "cancelling-an-order", "title": "إلغاء الطلب", "blocks": [{"kind": "text", "text": "يمكنك إلغاء طلبك خلال ست ساعات من تقديمه، طالما لم يُشحن بعد. راسلنا على info@khemperfumes.com برقم طلبك، وسنوقفه ونردّ إليك المبلغ كاملًا."}, {"kind": "text", "text": "بعد ذلك يكون الطلب غالبًا قيد التجهيز، فتُطبَّق خطوات الإرجاع الموضّحة أدناه."}]}, {"id": "samples-and-discovery-sets", "title": "العيّنات وأطقم الاكتشاف", "blocks": [{"kind": "text", "text": "لا يمكن إرجاع العيّنات وأطقم الاكتشاف، فهي مخصّصة لتجرّب عطورنا قبل أن تختار زجاجتك بالحجم الكامل."}]}, {"id": "returning-a-product", "title": "إرجاع منتج", "blocks": [{"kind": "text", "text": "لديك أربعة عشر يومًا من يوم استلام طلبك لتطلب الإرجاع. يجب أن يكون المنتج غير مفتوح وغير مستخدم، بغلافه وختمه سليمين، في عبوته الأصلية دون تلف، ومعه كل ما وصل به."}, {"kind": "list", "items": ["راسلنا على info@khemperfumes.com خلال أربعة عشر يومًا، واذكر رقم طلبك والمنتجات التي تريد إرجاعها.", "أخبرنا إن كنت تفضّل استرداد المبلغ أم الاستبدال.", "انتظر تأكيدنا قبل إرسال أي شيء.", "نرسل إليك مندوب شحن لاستلام الطرد من عنوانك."]}, {"kind": "text", "text": "إذا كان الإرجاع لأنك غيّرت رأيك، فرسوم توصيل الإرجاع على حسابك وتُخصم من المبلغ المسترد. أما إذا كان المنتج معيبًا أو تالفًا أو خاطئًا، فنستلمه مجانًا."}, {"kind": "note", "text": "لا يمكننا قبول مرتجع أُرسل دون تأكيدنا أو بطريقة أخرى — فالزجاجات تحتاج إلى عناية في النقل، ولا نضمن إلا الإرجاع الذي نرتّبه بأنفسنا."}]}, {"id": "what-we-cannot-accept", "title": "ما لا يمكننا قبوله", "blocks": [{"kind": "list", "items": ["العطر المفتوح أو المستخدم — قاعدة صحية لا يمكننا التنازل عنها إلا إذا كان المنتج معيبًا.", "العيّنات وأطقم الاكتشاف.", "المرتجعات المرسلة دون تأكيدنا، أو في تغليف غير مناسب.", "المرتجعات الناقصة — دون العلبة الخارجية، أو بأجزاء ناقصة، أو بعد نزع ملصق المنتج."]}]}, {"id": "damaged-or-incorrect-orders", "title": "الطلبات التالفة أو الخاطئة", "blocks": [{"kind": "text", "text": "من فضلك افحص الطرد عند وصوله. إذا كانت العلبة الخارجية مضغوطة أو مفتوحة أو عليها أي أثر عبث، فأخبر المندوب بذلك قبل التوقيع."}, {"kind": "text", "text": "إذا وصلك منتج تالف أو معيب، أبلغنا خلال 48 ساعة من الاستلام على info@khemperfumes.com مع صور للمنتج وعبوته. نستخدمها لتقديم الشكوى لشركة الشحن، ونرسل إليك البديل دون انتظار نتيجتها."}, {"kind": "note", "text": "من فضلك لا تتخلّص من منتج تعتقد أنه معيب قبل أن تتواصل معنا، فإن لم نتمكّن من فحصه قد يؤثّر ذلك على الاسترداد أو الاستبدال."}, {"kind": "text", "text": "إذا أرسلنا إليك منتجًا غير الذي طلبته، فلا تفتحه. أبلغنا وسنستلمه ونرسل إليك المنتج الصحيح على نفقتنا."}]}, {"id": "exchanges", "title": "الاستبدال", "blocks": [{"kind": "text", "text": "يتّبع الاستبدال خطوات الإرجاع نفسها: اطلبه خلال أربعة عشر يومًا، وانتظر تأكيدنا، ثم سلّم المنتج المغلّف لمندوبنا. نرسل إليك المنتج الجديد فور وصول المرتجع وفحصه. وإذا كان الاستبدال لأنك غيّرت رأيك، فرسوم توصيل الإرجاع على حسابك."}, {"kind": "text", "text": "إذا كان المنتج الجديد أعلى سعرًا، نطلب منك دفع الفرق قبل إرساله. وإن كان أقل، نردّ إليك الفرق."}]}, {"id": "refunds", "title": "استرداد المبالغ", "blocks": [{"kind": "text", "text": "نردّ المبلغ خلال أربعة عشر يومًا من وصول المنتج المرتجع إلينا واجتيازه الفحص. يُردّ المدفوع بالبطاقة أو المحفظة إلى البطاقة أو المحفظة نفسها، ويُردّ مبلغ الطلبات المدفوعة عند الاستلام بتحويل بنكي أو إلى محفظة إلكترونية. وقد يستغرق ظهور المبلغ لدى البنك بضعة أيام إضافية."}, {"kind": "text", "text": "إذا كان المنتج معيبًا أو تالفًا أو خاطئًا، نردّ إليك رسوم التوصيل الأصلية أيضًا. أما إذا غيّرت رأيك، فلا تُردّ رسوم التوصيل الأصلية."}]}]$k$::jsonb, "lede_ar" = $k$إذا لم يناسبك العطر، أو وصلك الطرد بحالة غير سليمة، فهذا بالضبط ما يحدث بعد ذلك.$k$, "title_ar" = $k$الإرجاع والاستبدال$k$, "eyebrow_ar" = $k$خدمة العملاء$k$, "sections" = $k$[{"id": "cancelling-an-order", "title": "Cancelling An Order", "blocks": [{"kind": "text", "text": "You can cancel an order within six hours of placing it, as long as it has not been dispatched. Write to info@khemperfumes.com with your order number and we will stop it and refund you in full."}, {"kind": "text", "text": "After that, the order is usually already being prepared, and the return procedure below applies instead."}]}, {"id": "samples-and-discovery-sets", "title": "Samples And Discovery Sets", "blocks": [{"kind": "text", "text": "Samples and discovery sets cannot be returned. They exist so you can try our fragrances before choosing a full-size bottle."}]}, {"id": "returning-a-product", "title": "Returning A Product", "blocks": [{"kind": "text", "text": "You have fourteen days from the day your order arrives to request a return. The product must be unopened and unused, with its seal and wrapping intact, in its original undamaged packaging, and complete with everything it came with."}, {"kind": "list", "items": ["Email info@khemperfumes.com within fourteen days with your order number and the items you want to return.", "Tell us whether you would like a refund or an exchange.", "Wait for our confirmation before sending anything back.", "We arrange a courier to collect the parcel from your address."]}, {"kind": "text", "text": "If you are returning an item because you changed your mind, the return delivery charge is paid by you and deducted from your refund. If the item is faulty, damaged or incorrect, we collect it free of charge."}, {"kind": "note", "text": "Returns sent without our confirmation, or by another method, cannot be accepted — glass bottles need careful handling, and we can only guarantee a return we arranged."}]}, {"id": "what-we-cannot-accept", "title": "What We Cannot Accept", "blocks": [{"kind": "list", "items": ["Fragrance that has been opened or used — a hygiene rule we cannot waive unless the product is faulty.", "Samples and discovery sets.", "Returns sent without our confirmation, or in makeshift packaging.", "Incomplete returns — missing outer box, missing parts, or a removed product label."]}]}, {"id": "damaged-or-incorrect-orders", "title": "Damaged Or Incorrect Orders", "blocks": [{"kind": "text", "text": "Please check your parcel when it arrives. If the outer box is crushed, opened or shows signs of tampering, point it out to the courier before you sign."}, {"kind": "text", "text": "If a product arrives damaged or faulty, tell us within 48 hours of delivery at info@khemperfumes.com, with photos of the product and its packaging. We use them to file the claim with the courier and send your replacement without waiting for the claim to close."}, {"kind": "note", "text": "Please do not throw away a product you believe is faulty before speaking to us. Once it is gone we cannot examine it, and that may affect your refund or replacement."}, {"kind": "text", "text": "If we sent the wrong item, please do not open it. Let us know, and we will collect it and send the correct one at our cost."}]}, {"id": "exchanges", "title": "Exchanges", "blocks": [{"kind": "text", "text": "An exchange follows the same steps as a return: request it within fourteen days, wait for our confirmation, and hand the sealed product to our courier. We send the new item as soon as the return arrives and passes inspection. If you are exchanging because you changed your mind, the return delivery charge is yours to pay."}, {"kind": "text", "text": "If the new item costs more, we will ask you to pay the difference before we send it. If it costs less, we refund the difference."}]}, {"id": "refunds", "title": "Refunds", "blocks": [{"kind": "text", "text": "Refunds are issued within fourteen days of the returned product reaching us and passing inspection. Card and wallet payments are refunded to the same card or wallet; cash-on-delivery orders are refunded by bank transfer or mobile wallet. Your bank may take a few extra days to show it."}, {"kind": "text", "text": "If the product was faulty, damaged or incorrect, we also refund the original delivery charge. If you changed your mind, the original delivery charge is not refunded."}]}]$k$::jsonb, "lede" = $k$If a fragrance is not right, or a parcel arrives in a state it should not, here is exactly what happens next.$k$, "updatedAt" = now() where "slug" = $k$return-exchange$k$;

update "LegalDocument" set "sections_ar" = $k$[{"id": "what-a-cookie-is", "title": "ما ملف تعريف الارتباط؟", "blocks": [{"kind": "text", "text": "ملف تعريف الارتباط (الكوكيز) ملف نصّي صغير يحفظه الموقع على جهازك، ليتعرّف على متصفّحك في زيارتك التالية. بفضله تبقى حقيبة التسوّق كما هي بعد تحديث الصفحة، وتظلّ مسجّل الدخول بين زياراتك."}]}, {"id": "how-we-use-them", "title": "كيف نستخدمها", "blocks": [{"kind": "text", "text": "نستخدم نوعين فقط:"}, {"kind": "table", "table": {"head": ["النوع", "وظيفته"], "rows": [["أساسية", "تُبقيك مسجّل الدخول، وتحفظ حقيبتك، وتعرض الأسعار بعملتك، وتؤمّن إتمام الطلب. لا يمكن إيقافها، فبدونها لا يعمل المتجر."], ["التفضيلات", "تتذكّر منطقتك والعطور التي شاهدتها مؤخرًا."]]}}]}, {"id": "visitor-statistics", "title": "إحصاءات الزيارات دون ملفات تعريف الارتباط", "blocks": [{"kind": "text", "text": "نُحصي الزيارات باستخدام Umami، وهي أداة تحليلات تحترم الخصوصية ولا تستخدم ملفات تعريف الارتباط، ونشغّلها على خادمنا في ألمانيا. تجمع إحصاءات مجهولة الهوية — الصفحات التي تُقرأ، والموقع الذي جئت منه، وبلدك، ونوع جهازك ومتصفّحك — دون أي بيانات شخصية. لا تحفظ شيئًا على جهازك، ولا تحتفظ بعنوان IP، ولا يمكنها التعرّف عليك هنا أو في أي موقع آخر."}, {"kind": "note", "text": "ولأنها لا تستخدم ملفات تعريف الارتباط، لا يتأثّر Umami باختيارك في شريط الموافقة، بل يُحصي كل الزيارات بالطريقة نفسها. لا يطّلع على حسابك أو طلباتك أو أي شيء تكتبه، ولا نشارك ما يجمعه مع أحد. وإذا أرسل متصفّحك إشارة «عدم التتبّع»، فلن تُحصى زياراتك إطلاقًا."}]}, {"id": "the-currency-cookie", "title": "ملف العملة", "blocks": [{"kind": "text", "text": "هناك ملف واحد يستحق شرحًا خاصًا، لأنه الوحيد الذي يعتمد على موقعك. عند وصولك نتعرّف على بلدك من اتصالك، ونحفظ رمز عملة واحدًا من ثلاثة أحرف — EGP أو USD أو EUR أو GBP أو AED أو SAR — باسم khem.currency.v1، لتظهر لك الأسعار بعملة مألوفة لك."}, {"kind": "text", "text": "لا نحفظ عنوان IP الخاص بك ولا بلدك، ولا نسجّل أو نشارك أي معلومة عن موقعك. نحفظ رمز العملة فقط، لمدة سنة، وعلى جهازك وحده. ويمكنك تغيير العملة من أسفل الصفحة في أي وقت، فيحلّ اختيارك محلّ العملة المقترحة."}, {"kind": "note", "text": "نعتبر هذا الملف أساسيًا، فبدونه لا يمكن عرض السعر، ولا يحمل أي معرّف يمكن استخدامه للتعرّف عليك. أسعارنا محدّدة بالجنيه المصري، وتُحوَّل العملات الأخرى بسعر تقريبي، ويُحصَّل طلبك دائمًا بالجنيه المصري."}]}, {"id": "what-we-do-not-do", "title": "ما لا نفعله", "blocks": [{"kind": "note", "text": "لا نستخدم ملفات تعريف ارتباط إعلانية، ولا نتعامل مع شبكات إعلانات، ولا نتتبّعك في مواقع أخرى، ولا نبيع بيانات تصفّحك أو نشاركها مع أي معلن."}, {"kind": "text", "text": "نذكر هذا بوضوح لأن كثيرًا من السياسات تقول عكسه دون أن ينتبه أحد. وإذا تغيّر ذلك يومًا، فستتغيّر هذه الصفحة أولًا، وسنطلب موافقتك قبلها."}]}, {"id": "managing-cookies", "title": "التحكّم في ملفات تعريف الارتباط", "blocks": [{"kind": "text", "text": "تتيح لك كل المتصفّحات الرئيسية عرض الملفات التي يحفظها أي موقع وحذفها ومنع الجديد منها، عادةً من إعدادات الخصوصية. وتشرح صفحات المساعدة في متصفّحك الخطوات بالتفصيل."}, {"kind": "text", "text": "منع ملفات التفضيلات لن يسبّب لك أكثر من إزعاج بسيط، أما منع الملفات الأساسية فسيعطّل حقيبة التسوّق ويمنع إتمام الطلب."}]}, {"id": "how-long-they-last", "title": "مدة بقائها", "blocks": [{"kind": "text", "text": "تُحذف ملفات الجلسة فور إغلاق المتصفّح، أما البقية فتنتهي خلال اثني عشر شهرًا على الأكثر من آخر زيارة لك، وتُحذف تلقائيًا."}]}, {"id": "more-information", "title": "مزيد من المعلومات", "blocks": [{"kind": "link", "text": "بعض الملفات تعالج بيانات شخصية محدودة مثل عنوان IP. تجد طريقة تعاملنا معها وحقوقك فيها في", "label": "سياسة الخصوصية", "href": "/privacy-policy"}, {"kind": "text", "text": "ولأي سؤال آخر، راسلنا على info@khemperfumes.com."}]}]$k$::jsonb, "lede_ar" = $k$صفحة قصيرة، لأننا نستخدم عددًا قليلًا من ملفات تعريف الارتباط. هذا كل ملف ووظيفته.$k$, "title_ar" = $k$سياسة ملفات تعريف الارتباط$k$, "eyebrow_ar" = $k$قانوني$k$, "updatedAt" = now() where "slug" = $k$cookie-policy$k$;

update "Product" set "story" = $k$Kyphi was not a perfume in the modern sense. It was a compound of sixteen ingredients — resins, wine, honey, raisins, myrrh — kneaded, aged and burned in the temples as the sun went down. Its recipe survives on the temple walls at Edfu and Philae.

This is not a reconstruction; a literal one would be unwearable smoke. It is how that ritual smells from across the courtyard: black iris and incense above, patchouli and cistus at the centre, burnt wood and benzoin at the end. The most concentrated fragrance the house makes.$k$, "story_ar" = $k$لم يكن الكيفي عطرًا بالمعنى الحديث، بل خليطًا من ستة عشر مكوّنًا — راتنجات ونبيذ وعسل وزبيب ومُرّ — يُعجن ويُعتّق ثم يُحرق في المعابد مع غروب الشمس. وما زالت وصفته منقوشة على جدران معبدي إدفو وفيلة.

KYPHI ليس نسخة حرفية من تلك الوصفة، فالنسخة الحرفية دخان لا يُحتمل. إنه رائحة ذلك الطقس كما تصلك من طرف الفناء: سوسن أسود وبخور في البداية، وباتشولي ولادن في القلب، وخشب محروق ولبان جاوي في النهاية. وهو أكثر عطور الدار تركيزًا.$k$, "updatedAt" = now() where "slug" = $k$kyphi$k$;

update "Product" set "story" = $k$The Mendesian was made at Mendes in the Nile Delta and traded across the Mediterranean for a thousand years: myrrh, cassia and resin carried in oil, the most expensive perfume of the ancient world.

The modern reading keeps the river rather than the recipe. Papyrus and violet leaf open it green and cool; vetiver, lotus and iris hold the middle; dark musk, driftwood and ambergris close it the way silt settles over stone. It smells of moving water.$k$, "story_ar" = $k$صُنع العطر المنديسي في مدينة منديس بدلتا النيل، وظلّ يُتاجَر به عبر البحر المتوسط ألف عام: مُرّ وقرفة صينية وراتنج في زيت، وكان أغلى عطور العالم القديم.

أما MENDESIAN اليوم فيحتفظ بروح النهر لا بالوصفة. يبدأ أخضر منعشًا بالبردي وورق البنفسج، ويحمل قلبه الفيتيفر واللوتس والسوسن، ثم يستقرّ على المسك الداكن وخشب البحر والعنبر الخام كما يستقرّ الطمي على الحجر. رائحته رائحة ماء يجري.$k$, "description_ar" = $k$بردي وأكورد مائي فوق الفيتيفر واللوتس، يستقرّ على المسك الداكن وخشب البحر.$k$, "updatedAt" = now() where "slug" = $k$mendesian$k$;

update "Product" set "story" = $k$Citrine was the stone the Egyptians cut for the living rather than the dead — worn at the throat, kept in the light, never sealed into a tomb. Sunlit Citrine is built the same way: a fragrance for your waking hours.

It opens bright and dry, pink pepper over mandarin leaf, before the resins arrive. Immortelle and saffron give the heart an almost honeyed warmth, and labdanum, tonka and Haitian vetiver carry it into the skin. The warmest fragrance in the house.$k$, "story_ar" = $k$كان السيترين حجر الأحياء لا الأموات عند المصريين القدماء — يُلبس على العنق ويبقى في الضوء، ولا يُدفن في مقبرة أبدًا. وعلى الفكرة نفسها صُنع SUNLIT CITRINE: عطر لساعات يومك.

يبدأ مشرقًا وجافًا بالفلفل الوردي وورق اليوسفي، ثم تظهر الراتنجات. يمنح الخالدة والزعفران قلبه دفئًا يكاد يشبه العسل، ثم يستقرّ على البشرة باللادن والتونكا والفيتيفر الهايتي. إنه أدفأ عطور الدار.$k$, "description_ar" = $k$عنبر ذهبي يرفعه الزعفران والخالدة، ويستقرّ على اللادن والفيتيفر الهايتي.$k$, "updatedAt" = now() where "slug" = $k$sunlit-citrine$k$;

update "Product" set "story" = $k$Onyx was carved into the amulets laid against the chest — the stone the Egyptians trusted to keep things in place. This fragrance is built on the same idea: an incense that settles rather than rises.

It opens with frankincense and black pepper, smoke without heat. The heart is black oud and a rose so dark it reads as resin, and the base — amber, myrrh, sandalwood — is what remains on the skin the next morning. The most complex formula in the house, and its most requested.$k$, "story_ar" = $k$نُحت الأونيكس في التمائم التي توضع على الصدر، فقد كان الحجر الذي ائتمنه المصريون على حفظ ما يجب أن يبقى. وعلى هذه الفكرة صُنع ONYX NIGHT: بخور يستقرّ ولا يتصاعد.

يبدأ باللبان والفلفل الأسود، دخان بلا حرارة. في قلبه عود أسود ووردة داكنة حتى تكاد تشبه الراتنج، أما قاعدته — العنبر والمُرّ وخشب الصندل — فهي ما يبقى على بشرتك حتى صباح اليوم التالي. أكثر تركيبات الدار تعقيدًا، وأكثرها طلبًا.$k$, "description_ar" = $k$لبان أسود وبخور مدخّن فوق العود الأسود واللادن والورد الداكن.$k$, "updatedAt" = now() where "slug" = $k$onyx-night$k$;

update "Product" set "story" = $k$The limestone of the temple at Deir el-Bahari turns almost white an hour after sunrise and holds its warmth until evening. Ivory Temple is that hour: solar musk and bergamot so bright they read almost colourless.

Beneath them, saffron and neroli warm the composition the way a stone wall warms through the morning. What stays on the skin hours later is white amber and vanilla — not the dawn itself, but the memory of standing in it.$k$, "story_ar" = $k$بعد ساعة من الشروق يكاد حجر معبد الدير البحري يتحوّل إلى الأبيض، ويحتفظ بدفئه حتى المساء. وIVORY TEMPLE هو تلك الساعة: مسك شمسي وبرغموت مشرقان حتى يكادان يبدوان بلا لون.

تحتهما يدفّئ الزعفران والنيرولي العطر كما يدفأ جدار من الحجر مع الصباح. وما يبقى على البشرة بعد ساعات هو العنبر الأبيض والفانيليا — لا الفجر نفسه، بل ذكرى الوقوف فيه.$k$, "description_ar" = $k$إشراقة الفجر الذهبية في مسك شمسي وزعفران وعنبر أبيض.$k$, "updatedAt" = now() where "slug" = $k$ivory-temple$k$;

update "Product" set "story" = $k$The blue lotus closes at dusk, sinks below the water, and opens again at first light — which is why the Egyptians painted it into every scene of rebirth.

Silk Serenity holds that moment of opening. White lotus and a green accord above, aquatic musk and water lily through the middle, cedar and ambrette beneath. The lightest fragrance in the house, and the one most often bought as a gift.$k$, "story_ar" = $k$يُغلق اللوتس الأزرق أوراقه عند الغروب ويغوص تحت الماء، ثم يتفتّح من جديد مع أول ضوء — ولهذا رسمه المصريون في كل مشهد عن البعث.

يلتقط SILK SERENITY لحظة التفتّح هذه: لوتس أبيض ونفحات خضراء في البداية، ومسك مائي وزنبق الماء في القلب، وأرز ومسك نباتي في القاعدة. أخفّ عطور الدار، وأكثرها اختيارًا للإهداء.$k$, "updatedAt" = now() where "slug" = $k$silk-serenity$k$;

update "Product" set "story" = $k$The desert lily flowers after rain that may not come for years — and flowers anyway, which is the closest thing Egyptian botany has to a statement of faith.

The fragrance is built around rose absolute, but it is not a simple rose: pink pepper sharpens the opening, neroli and orris keep the heart from turning sweet, and sandalwood and benzoin hold it close to the skin. It is the fragrance we suggest most often to someone who says they do not wear florals.$k$, "story_ar" = $k$تزهر زنبقة الصحراء بعد مطر قد يغيب سنوات — ومع ذلك تزهر، وكأنها أصدق تعبير عن الإيمان في نباتات مصر.

يقوم DESERT LILY على خلاصة الورد، لكنه ليس عطر ورد تقليديًا: يمنح الفلفل الوردي بدايته حدّة لطيفة، ويحفظ النيرولي وجذر السوسن قلبه من الحلاوة الزائدة، ويُبقيه خشب الصندل واللبان الجاوي قريبًا من البشرة. وهو العطر الذي نرشّحه أولًا لمن يقول إنه لا يحب العطور الزهرية.$k$, "description_ar" = $k$خلاصة الورد والفلفل الوردي فوق النيرولي والياسمين، يستقرّ على خشب الصندل والمسك الأبيض.$k$, "updatedAt" = now() where "slug" = $k$desert-lily$k$;

update "Product" set "story" = $k$The sun the Egyptians carved above a king's head is never yellow in the surviving paint. It is red — the colour of the disc at the moment it touches the horizon.

Crimson Sun is that colour, worn. Saffron and cardamom open it with heat rather than brightness; a gold accord and jasmine sambac hold the centre; amber resin, sandalwood and tonka carry it into the night. Formal, and unmistakably an evening fragrance.$k$, "story_ar" = $k$لم تكن الشمس التي نقشها المصريون فوق رأس الملك صفراء في أي من الألوان التي بقيت، بل حمراء — بلون قرص الشمس لحظة يلامس الأفق.

وCRIMSON SUN هو ذلك اللون عطرًا. يبدأ بالزعفران والهيل بدفء لا بإشراق، ويحمل قلبه أكورد ذهبي وياسمين سامباك، ثم يمتدّ حتى الليل بالعنبر وخشب الصندل والتونكا. عطر رسمي، ومسائي بلا شك.$k$, "description_ar" = $k$زعفران وهيل فوق أكورد ذهبي وياسمين سامباك، يستقرّ على راتنج العنبر.$k$, "updatedAt" = now() where "slug" = $k$crimson-sun$k$;

update "Product" set "story" = $k$Sapphire is the darkest stone the house works with, and this is the darkest fragrance in the Gemstone collection — about the last hour of night rather than the first hour of morning.

It opens cool: night iris, crisp bergamot and a thread of elemi. Then it deepens. Smoked oud and black leather sit at the centre without ever turning sweet, and the drydown is ash wood, grey ambrette and a vetiver so dark it reads as stone.$k$, "story_ar" = $k$الياقوت الأزرق أغمق حجر تعمل عليه الدار، وSAPPHIRE أغمق عطور مجموعة الأحجار الكريمة — عطر عن الساعة الأخيرة من الليل، لا الساعة الأولى من الصباح.

يبدأ باردًا بسوسن الليل والبرغموت المنعش ولمسة من الإيلمي، ثم يزداد عمقًا. في قلبه عود مدخّن وجلد أسود دون أي حلاوة، ويستقرّ على خشب الدردار والمسك النباتي وفيتيفر داكن كالحجر.$k$, "updatedAt" = now() where "slug" = $k$sapphire$k$;

update "Product" set "story" = $k$Every piece of lapis in ancient Egypt travelled six thousand kilometres overland from Badakhshan — and was still ground to powder and laid across the face of a king. No stone was ever worth more trouble.

The fragrance is cool and mineral rather than floral: blue iris and juniper above, violet leaf and orris through the middle, ambergris and cashmere wood beneath. It sits close to the skin and stays there — the quietest fragrance in the Gemstone collection, and the longest-lasting.$k$, "story_ar" = $k$كل قطعة لازورد في مصر القديمة قطعت ستة آلاف كيلومتر برًّا من بدخشان — ومع ذلك كانت تُطحن وتوضع على وجه الملك. لم يستحق حجر عناءً أكبر من هذا.

وLAPIS عطر بارد ومعدني أكثر منه زهري: سوسن أزرق وعرعر في البداية، وورق بنفسج وجذر سوسن في القلب، وعنبر خام وخشب الكشمير في القاعدة. يبقى قريبًا من البشرة طويلًا — أهدأ عطور مجموعة الأحجار الكريمة وأطولها ثباتًا.$k$, "description_ar" = $k$سوسن أزرق وعرعر فوق ورق البنفسج وجذر السوسن، يستقرّ على العنبر الخام وخشب الكشمير.$k$, "updatedAt" = now() where "slug" = $k$lapis$k$;

update "Product" set "story" = $k$Amber is not a stone at all. It is resin that waited forty million years to harden — something the Egyptians understood well enough to burn it as an offering rather than cut it as a gem.

The fragrance keeps that warmth. Blood orange and cinnamon open it, red amber and immortelle hold the centre, cedarwood and tonka close it. It smells warmer on skin than on paper, so wear it for an hour before you decide.$k$, "story_ar" = $k$الكهرمان ليس حجرًا في الحقيقة، بل راتنج انتظر أربعين مليون عام حتى تصلّب — وقد فهم المصريون ذلك، فأحرقوه قربانًا بدل أن ينحتوه جوهرة.

ويحتفظ AMBER بهذا الدفء: يبدأ بالبرتقال الدموي والقرفة، ويحمل قلبه العنبر الأحمر والخالدة، ويستقرّ على خشب الأرز والتونكا. يبدو على البشرة أدفأ منه على الورق، فجرّبه ساعة كاملة قبل أن تقرّر.$k$, "description_ar" = $k$فلفل وردي وبرتقال دموي فوق العنبر الأحمر والورد، يستقرّ على خشب الأرز واللبان الجاوي.$k$, "updatedAt" = now() where "slug" = $k$amber$k$;

update "Product" set "story" = $k$The emerald mines at Sikait, in Egypt's Eastern Desert, are among the oldest worked emerald mines on earth — Cleopatra's mines, their galleries still cut into the rock.

Emerald is the green of the collection, and green in the bold sense: galbanum and fig leaf at the top, sharp and almost bitter, softened slowly by green cardamom and orris. Vetiver, oakmoss and cedar close it. Nothing here is sweet, and nothing tries to be.$k$, "story_ar" = $k$مناجم الزمرد في سكيت بالصحراء الشرقية من أقدم مناجم الزمرد في العالم — إنها مناجم كليوباترا، وما زالت ممرّاتها محفورة في الصخر.

EMERALD هو اللون الأخضر في المجموعة، أخضر جريء: يبدأ بالقلبانوم وورق التين، حادّين يقتربان من المرارة، ثم يليّنهما الهيل الأخضر وجذر السوسن ببطء، ويستقرّ على الفيتيفر وطحلب البلوط والأرز. لا شيء فيه حلو، ولا يحاول أن يكون.$k$, "description_ar" = $k$قلبانوم وورق تين فوق الهيل الأخضر وجذر السوسن، يستقرّ على الفيتيفر والطحلب.$k$, "updatedAt" = now() where "slug" = $k$emerald$k$;

update "Product" set "story" = $k$An opal has no single colour. Turn it and the fire inside moves — which is why the Egyptians set it flat as inlay, where it could be looked at, rather than wearing it as beads.

The fragrance does the same. Aldehydes and white pepper open it almost colourless; silver iris and heliotrope give it a powdery heart that changes from skin to skin; white amber, mineral musk and ambrette close it. Two people wearing Opal rarely smell the same.$k$, "story_ar" = $k$ليس للأوبال لون واحد؛ أدِره فيتحرّك البريق في داخله — ولهذا كان المصريون يرصّعونه مسطّحًا ليُرى، بدل أن يُلبس خرزًا.

وOPAL يفعل الشيء نفسه: يبدأ شفافًا تقريبًا بالألدهيدات والفلفل الأبيض، ثم يمنحه السوسن الفضي والهليوتروب قلبًا بودريًا يختلف من بشرة إلى أخرى، ويستقرّ على العنبر الأبيض والمسك المعدني والمسك النباتي. نادرًا ما تتشابه رائحته على شخصين.$k$, "description_ar" = $k$ألدهيدات وفلفل أبيض فوق السوسن الفضي والهليوتروب، يستقرّ على العنبر الأبيض والمسك المعدني.$k$, "topNotes" = array[$k$Aldehydes$k$,$k$White Pepper$k$,$k$Bergamot$k$]::text[], "baseNotes" = array[$k$White Amber$k$,$k$Mineral Musk$k$,$k$Ambrette$k$]::text[], "updatedAt" = now() where "slug" = $k$opal$k$;

update "Product" set "story" = $k$Turquoise came from Serabit el-Khadim in Sinai, where the miners carved a temple to Hathor into the rock beside the mines and left their names on its walls.

The fragrance is the sea side of the collection: neroli and green mandarin above, sea salt and orange blossom through the middle, white musk and driftwood beneath. Bright and salty, and the house's favourite for summer.$k$, "story_ar" = $k$جاء الفيروز من سرابيط الخادم في سيناء، حيث نحت عمّال المناجم معبدًا للإلهة حتحور في الصخر بجوار المناجم، وتركوا أسماءهم على جدرانه.

وTURQUOISE هو الجانب البحري من المجموعة: نيرولي ويوسفي أخضر في البداية، وملح البحر وزهر البرتقال في القلب، ومسك أبيض وخشب البحر في القاعدة. مشرق ومنعش، وأكثر عطور الدار استخدامًا في الصيف.$k$, "description_ar" = $k$نيرولي ويوسفي أخضر فوق ملح البحر وزهر البرتقال، يستقرّ على المسك الأبيض وخشب البحر.$k$, "updatedAt" = now() where "slug" = $k$turquoise$k$;

update "Product" set "format_ar" = $k$معطّر الجسم$k$, "subtitle_ar" = $k$خفيف · وحده أو مع عطرك · لكل يوم$k$, "description_ar" = $k$رذاذ ناعم يحمل عطر ONYX NIGHT — لبان وعود أسود وعنبر — للبشرة والشعر. خفيف بما يكفي لتستخدمه وحده طوال اليوم، ومصنوع ليُرشّ قبل العطر الذي يحمل الاسم نفسه.$k$, "story_ar" = $k$كان اللبان يُحرق في أفنية المعابد قبل أن يضعه أحد على بشرته بزمن طويل — عطرًا للمكان لا للإنسان. وهذا المعطّر هو نسخة الدار لصباح اليوم: اللبان والعود الأسود والعنبر نفسها في ONYX NIGHT، بتركيز أخفّ يستقرّ على البشرة بهدوء. رشّة على الكتفين تكفي ليوم عمل كامل، ويزداد عمقًا — لا خفوتًا — حين تضع العطر فوقه.$k$, "updatedAt" = now() where "slug" = $k$onyx-night-body-mist$k$;

update "Product" set "format_ar" = $k$معطّر الجسم$k$, "subtitle_ar" = $k$خفيف · وحده أو مع عطرك · لكل يوم$k$, "description_ar" = $k$عطر SUNLIT CITRINE في رذاذ خفيف — عنبر ذهبي وزعفران وخالدة — للبشرة والشعر. دافئ وخفيف جدًا، ويظهر على كل شخص بطريقة مختلفة.$k$, "story_ar" = $k$صُنع SUNLIT CITRINE للحظة التي تلي الاستحمام، حين تكون البشرة دافئة وتلتقط العطر بسهولة. يمنحه العنبر الذهبي والفلفل الوردي إشراقه، ويحفظ الزعفران والخالدة دفأه. وهو أخفّ طريقة لارتداء هذا العطر — وحده يشبه شمسًا على البشرة، ومع العطر يجعله أهدأ وأطول ثباتًا.$k$, "updatedAt" = now() where "slug" = $k$sunlit-citrine-body-mist$k$;

update "Product" set "format_ar" = $k$معطّر الجسم$k$, "subtitle_ar" = $k$خفيف · وحده أو مع عطرك · لكل يوم$k$, "description_ar" = $k$عطر IVORY TEMPLE في رذاذ خفيف — مسك شمسي وزعفران وعنبر أبيض. مشرق وناعم على البشرة، واختيارك حين يكون العطر الكامل أكثر مما تحتاج.$k$, "story_ar" = $k$صُنع IVORY TEMPLE لأول ضوء يلامس حجر المعبد. يحتفظ المسك الشمسي والزعفران والعنبر الأبيض بشيء من دفء ذلك الفجر، ويبقى الرذاذ قريبًا من البشرة دون أن يثقل عليها. اختره في الأيام الحارّة التي لا تحتمل عطرًا كاملًا، وهو الأنسب للرشّ قبل العطر.$k$, "updatedAt" = now() where "slug" = $k$ivory-temple-body-mist$k$;

update "Product" set "format_ar" = $k$معطّر الجسم$k$, "subtitle_ar" = $k$خفيف · وحده أو مع عطرك · لكل يوم$k$, "description_ar" = $k$عطر SILK SERENITY في رذاذ خفيف — لوتس أبيض وزنبق الماء ومسك أبيض — للبشرة والشعر بعد الشمس أو الاستحمام. أخفّ ما تصنعه الدار، وأسرعها تلاشيًا في الحرّ.$k$, "story_ar" = $k$أخفّ ما تصنعه الدار، وعن قصد. لوتس أبيض وزنبق الماء ومسك أبيض تُرشّ على البشرة بعد الشمس أو الاستحمام، حين لا يناسبك أي عطر أثقل. لا يدوم اليوم كله ولم يُصنع لذلك؛ إنه عطر اللحظة التي تلي الماء، ونفضّل أن تجدّده على أن نجعله أثقل.$k$, "updatedAt" = now() where "slug" = $k$silk-serenity-body-mist$k$;

update "Product" set "format_ar" = $k$معطّر الشعر$k$, "subtitle_ar" = $k$لشعرك · خفيف · لكل يوم$k$, "description_ar" = $k$عطر IVORY TEMPLE مصنوع للشعر: مسك شمسي وزعفران وياسمين سامباك فوق العنبر الأبيض. مشرق ودافئ، يلتقط ضوء الصباح مع كل حركة.$k$, "story_ar" = $k$صُنع IVORY TEMPLE لأول ضوء يلامس حجر المعبد. وفي الشعر يصبح أثرًا يتبعك: مسك شمسي وياسمين يفوحان مع كل التفاتة، وعنبر أبيض يستقرّ تحتهما. رشّه بعد تصفيف شعرك ومع العطر نفسه على بشرتك، ليوم يبدأ مبكرًا وينتهي متأخرًا.$k$, "updatedAt" = now() where "slug" = $k$ivory-temple-hair-mist$k$;

update "Product" set "format_ar" = $k$معطّر الشعر$k$, "subtitle_ar" = $k$لشعرك · خفيف · لكل يوم$k$, "description_ar" = $k$عطر ONYX NIGHT مصنوع للشعر: لبان وعود أسود وعنبر، أخفّ من العطر. رشّه على شعر ممشّط، فيتحرّك معك ويترك أثر البخور حيث تمرّ.$k$, "story_ar" = $k$يحتفظ الشعر بالعطر أطول من البشرة، ويفوح به مع كل حركة. يحمل هذا المعطّر اللبان والعود الأسود نفسيهما في عطر ONYX NIGHT، بتركيز أخفّ يستقرّ برفق. رشّه من مسافة ذراع على شعر جاف وممشّط، وضع العطر الذي يحمل الاسم نفسه على بشرتك.$k$, "updatedAt" = now() where "slug" = $k$onyx-night-hair-mist$k$;

update "Product" set "format_ar" = $k$معطّر الشعر$k$, "subtitle_ar" = $k$لشعرك · خفيف · لكل يوم$k$, "description_ar" = $k$عطر SILK SERENITY مصنوع للشعر: لوتس أبيض وزنبق الماء ومسك أبيض. نظيف ومنعش، وأخفّ طريقة لارتداء هذا العطر، والأنسب للأيام الحارّة.$k$, "story_ar" = $k$يُغلق اللوتس ليلًا ويتفتّح مع الشمس، وSILK SERENITY يحتفظ بهذه النضارة. في الشعر يبدو اللوتس الأبيض وزنبق الماء كأنهما خرجا للتوّ من الماء، ويُبقيهما المسك الأبيض قريبين. رشّه على شعر جاف بعد الاستحمام أو البحر، وجدّده كلما فككت شعرك.$k$, "updatedAt" = now() where "slug" = $k$silk-serenity-hair-mist$k$;

update "Product" set "format_ar" = $k$معطّر الشعر$k$, "subtitle_ar" = $k$لشعرك · خفيف · لكل يوم$k$, "description_ar" = $k$عطر SUNLIT CITRINE مصنوع للشعر: عنبر ذهبي وفلفل وردي وزعفران فوق حبة التونكا. دافئ ومضيء، يتحرّك معك طوال اليوم.$k$, "story_ar" = $k$SUNLIT CITRINE هو أول ضوء للموسم على الراتنج. في الشعر يظهر العنبر الذهبي والفلفل الوردي أولًا، ويمنحه الزعفران والسوسن توهّجه، وتُبقيه التونكا دافئًا حتى المساء. رشّه على شعر ممشّط، وضع العطر الذي يحمل الاسم نفسه على بشرتك.$k$, "updatedAt" = now() where "slug" = $k$sunlit-citrine-hair-mist$k$;

update "Product" set "description" = $k$Six Signature vials of 3 ml, one of every fragrance in the founding collection. The complete introduction to the world of KHEM.$k$, "description_ar" = $k$ست قوارير من مجموعة سيجنتشر سعة 3 مل، قارورة لكل عطر في المجموعة الأولى للدار. المدخل الكامل إلى عالم كِيم.$k$, "story" = $k$Every journey into KHEM can begin here. Six 3 ml vials hold the whole Signature collection — Onyx Night, Ivory Temple, Sunlit Citrine, Silk Serenity, Desert Lily and Crimson Sun — so you can wear each one on your own skin before choosing a full bottle.$k$, "story_ar" = $k$من هنا تبدأ رحلتك مع كِيم. ست قوارير سعة 3 مل تضمّ مجموعة سيجنتشر كاملة — ONYX NIGHT وIVORY TEMPLE وSUNLIT CITRINE وSILK SERENITY وDESERT LILY وCRIMSON SUN — لتجرّب كل عطر على بشرتك قبل أن تختار زجاجتك بالحجم الكامل.$k$, "format" = $k$6 × 3 ML Vials$k$, "format_ar" = $k$6 قوارير × 3 مل$k$, "includes" = array[$k$Onyx Night 3ml$k$,$k$Ivory Temple 3ml$k$,$k$Sunlit Citrine 3ml$k$,$k$Silk Serenity 3ml$k$,$k$Desert Lily 3ml$k$,$k$Crimson Sun 3ml$k$]::text[], "includes_ar" = array[$k$ONYX NIGHT · 3 مل$k$,$k$IVORY TEMPLE · 3 مل$k$,$k$SUNLIT CITRINE · 3 مل$k$,$k$SILK SERENITY · 3 مل$k$,$k$DESERT LILY · 3 مل$k$,$k$CRIMSON SUN · 3 مل$k$]::text[], "subtitle_ar" = $k$المدخل الكامل$k$, "badge_ar" = $k$الأكثر طلبًا$k$, "updatedAt" = now() where "slug" = $k$initiation-set$k$;

update "Product" set "description" = $k$Both Noir fragrances, in weighted 10 ml vials. For those drawn to shadow, depth and the more mysterious side of Egyptian heritage.$k$, "description_ar" = $k$عطرا مجموعة نور معًا، في قارورتين ثقيلتين سعة 10 مل. لمن يميل إلى العمق والغموض والوجه الأكثر سرّية من التراث المصري.$k$, "story" = $k$Some fragrances are born of the sun; these two were made for the dark. Kyphi, the temple incense burned at sunset, and Mendesian, the oil of the Delta — the two Noir fragrances, side by side, in weighted vials.$k$, "story_ar" = $k$بعض العطور وُلدت للشمس، وهذان العطران صُنعا للّيل. KYPHI بخور المعابد عند الغروب، وMENDESIAN زيت الدلتا — عطرا مجموعة نور جنبًا إلى جنب، في قارورتين ثقيلتين.$k$, "format_ar" = $k$قارورتان × 10 مل$k$, "includes" = array[$k$Kyphi 10ml$k$,$k$Mendesian 10ml$k$]::text[], "includes_ar" = array[$k$KYPHI · 10 مل$k$,$k$MENDESIAN · 10 مل$k$]::text[], "subtitle_ar" = $k$الوجه الأعمق للدار$k$, "updatedAt" = now() where "slug" = $k$noir-initiation-set$k$;

update "Product" set "description" = $k$Every Signature and Gemstone fragrance in miniature — twelve in all — presented in a lacquered collector's box made to be kept.$k$, "description_ar" = $k$كل عطور مجموعتي سيجنتشر والأحجار الكريمة في قوارير صغيرة — اثنا عشر عطرًا — في علبة مطليّة باللّك صُنعت لتحتفظ بها.$k$, "story" = $k$Twelve fragrances, one box. The six Signature fragrances and the six Gemstone fragrances, each in a 3 ml vial, so you can explore the house at your own pace and find the one that becomes yours.$k$, "story_ar" = $k$اثنا عشر عطرًا في علبة واحدة: عطور سيجنتشر الستة وعطور الأحجار الكريمة الستة، كلٌّ في قارورة سعة 3 مل، لتكتشف الدار على مهل وتجد العطر الذي يصبح عطرك.$k$, "format_ar" = $k$12 قارورة × 3 مل$k$, "includes" = array[$k$Onyx Night 3ml$k$,$k$Ivory Temple 3ml$k$,$k$Sunlit Citrine 3ml$k$,$k$Silk Serenity 3ml$k$,$k$Desert Lily 3ml$k$,$k$Crimson Sun 3ml$k$,$k$Sapphire 3ml$k$,$k$Lapis 3ml$k$,$k$Amber 3ml$k$,$k$Emerald 3ml$k$,$k$Opal 3ml$k$,$k$Turquoise 3ml$k$]::text[], "includes_ar" = array[$k$ONYX NIGHT · 3 مل$k$,$k$IVORY TEMPLE · 3 مل$k$,$k$SUNLIT CITRINE · 3 مل$k$,$k$SILK SERENITY · 3 مل$k$,$k$DESERT LILY · 3 مل$k$,$k$CRIMSON SUN · 3 مل$k$,$k$SAPPHIRE · 3 مل$k$,$k$LAPIS · 3 مل$k$,$k$AMBER · 3 مل$k$,$k$EMERALD · 3 مل$k$,$k$OPAL · 3 مل$k$,$k$TURQUOISE · 3 مل$k$]::text[], "subtitle_ar" = $k$الدار كاملة في قوارير صغيرة$k$, "updatedAt" = now() where "slug" = $k$complete-library-set$k$;

update "Product" set "description" = $k$Sapphire and Lapis, the two blue stones of the Gemstone collection, in full 50 ml size — laid in a lacquered box with a gold-embossed card written by hand at the atelier.$k$, "description_ar" = $k$SAPPHIRE وLAPIS، الحجران الأزرقان في مجموعة الأحجار الكريمة، بالحجم الكامل 50 مل — في علبة مطليّة باللّك مع بطاقة مذهّبة مكتوبة بخط اليد في الأتيليه.$k$, "includes" = array[$k$Sapphire 50ml$k$,$k$Lapis 50ml$k$]::text[], "includes_ar" = array[$k$SAPPHIRE · 50 مل$k$,$k$LAPIS · 50 مل$k$,$k$علبة هدايا مطليّة باللّك$k$,$k$بطاقة مذهّبة مكتوبة بخط اليد$k$]::text[], "subtitle_ar" = $k$عطران بالحجم الكامل في علبة هدية$k$, "format_ar" = $k$زجاجتان × 50 مل$k$, "updatedAt" = now() where "slug" = $k$gilded-offering-set$k$;

update "Product" set "description" = $k$Both Noir fragrances at 30 ml, sealed by hand in black wax and set in a weighted box.$k$, "description_ar" = $k$عطرا مجموعة نور بسعة 30 مل، مختومان يدويًا بالشمع الأسود في علبة ثقيلة.$k$, "includes_ar" = array[$k$KYPHI · 30 مل$k$,$k$MENDESIAN · 30 مل$k$,$k$علبة ثقيلة مختومة بالشمع الأسود$k$]::text[], "subtitle_ar" = $k$مجموعة نور، مختومة بالشمع$k$, "format_ar" = $k$زجاجتان × 30 مل$k$, "updatedAt" = now() where "slug" = $k$obsidian-coffret-set$k$;

update "Product" set "badge" = $k$Gift$k$, "badge_ar" = $k$هدية$k$, "description_ar" = $k$عطران من مجموعة سيجنتشر في علبة واحدة: ONYX NIGHT بخور المعبد، وSUNLIT CITRINE أول ضوء الموسم على الراتنج. الليل والصباح في هدية واحدة.$k$, "subtitle_ar" = $k$عطرا سيجنتشر في هدية واحدة$k$, "format_ar" = $k$عطران · 100 مل لكل منهما$k$, "includes_ar" = array[$k$ONYX NIGHT · أو دو بارفان 100 مل$k$,$k$SUNLIT CITRINE · أو دو بارفان 100 مل$k$]::text[], "updatedAt" = now() where "slug" = $k$temple-hearth-set$k$;

update "Product" set "includes" = array[$k$Sapphire 50ml$k$,$k$Lapis 50ml$k$,$k$Lacquered gift box$k$,$k$Gold-embossed card, written by hand$k$]::text[], "updatedAt" = now() where "slug" = $k$gilded-offering-set$k$;

update "Product" set "includes" = array[$k$Kyphi 30ml$k$,$k$Mendesian 30ml$k$,$k$Weighted box sealed in black wax$k$]::text[], "updatedAt" = now() where "slug" = $k$obsidian-coffret-set$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Amber$k$, "updatedAt" = now() where "slug" = $k$amber$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Crimson Sun$k$, "updatedAt" = now() where "slug" = $k$crimson-sun$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Desert Lily$k$, "updatedAt" = now() where "slug" = $k$desert-lily$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Emerald$k$, "updatedAt" = now() where "slug" = $k$emerald$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Ivory Temple$k$, "updatedAt" = now() where "slug" = $k$ivory-temple$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Kyphi$k$, "updatedAt" = now() where "slug" = $k$kyphi$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Lapis$k$, "updatedAt" = now() where "slug" = $k$lapis$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Mendesian$k$, "updatedAt" = now() where "slug" = $k$mendesian$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Onyx Night$k$, "updatedAt" = now() where "slug" = $k$onyx-night$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Opal$k$, "updatedAt" = now() where "slug" = $k$opal$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Sapphire$k$, "updatedAt" = now() where "slug" = $k$sapphire$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Silk Serenity$k$, "updatedAt" = now() where "slug" = $k$silk-serenity$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Sunlit Citrine$k$, "updatedAt" = now() where "slug" = $k$sunlit-citrine$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة Turquoise$k$, "updatedAt" = now() where "slug" = $k$turquoise$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة معطّر الجسم ONYX NIGHT$k$, "updatedAt" = now() where "slug" = $k$onyx-night-body-mist$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة معطّر الجسم SILK SERENITY$k$, "updatedAt" = now() where "slug" = $k$silk-serenity-body-mist$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة معطّر الشعر SILK SERENITY$k$, "updatedAt" = now() where "slug" = $k$silk-serenity-hair-mist$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة معطّر الجسم SUNLIT CITRINE$k$, "updatedAt" = now() where "slug" = $k$sunlit-citrine-body-mist$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة معطّر الجسم IVORY TEMPLE$k$, "updatedAt" = now() where "slug" = $k$ivory-temple-body-mist$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة معطّر الشعر ONYX NIGHT$k$, "updatedAt" = now() where "slug" = $k$onyx-night-hair-mist$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة معطّر الشعر SUNLIT CITRINE$k$, "updatedAt" = now() where "slug" = $k$sunlit-citrine-hair-mist$k$;

update "Product" set "bottleCutoutAlt_ar" = $k$زجاجة معطّر الشعر IVORY TEMPLE$k$, "updatedAt" = now() where "slug" = $k$ivory-temple-hair-mist$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Desert Lily إلى جانب رؤوس ورد مقطوفة$k$ where "id" = $k$desert-lily-image-0$k$;

update "ProductImage" set "alt_ar" = $k$ست قوارير اكتشاف مرتّبة في صينية تقديم ضحلة$k$ where "id" = $k$initiation-set-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Turquoise أمام حجر شاحب يضيئه البحر$k$ where "id" = $k$turquoise-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Ivory Temple تلتقط ضوءًا ذهبيًّا عند الفجر$k$ where "id" = $k$ivory-temple-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Kyphi إلى جانب راتنج مشتعل$k$ where "id" = $k$kyphi-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Onyx Night واقفة في دخان بخور منخفض$k$ where "id" = $k$onyx-night-image-0$k$;

update "ProductImage" set "alt_ar" = $k$راتنج اللبان إلى جانب زجاجة Onyx Night$k$ where "id" = $k$onyx-night-image-2$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Mendesian واقفة في عتمة شبه كاملة$k$ where "id" = $k$mendesian-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Silk Serenity أمام حجر شاحب يضيئه الماء$k$ where "id" = $k$silk-serenity-image-0$k$;

update "ProductImage" set "alt_ar" = $k$معطّر الجسم ONYX NIGHT في أنبوب الهدية العاجي، على حجر فاتح بجانب أزهار بيضاء$k$ where "id" = $k$0e8f24cc-1c48-4b47-8763-0812eaf33ae7$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Lapis تكاد تُقرأ زرقاء غامقة أمام حجر داكن$k$ where "id" = $k$lapis-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Crimson Sun تتّقد بضوء أحمر منعكس$k$ where "id" = $k$crimson-sun-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Sunlit Citrine مضاءة من أعلى على حجر دافئ$k$ where "id" = $k$sunlit-citrine-image-0$k$;

update "ProductImage" set "alt_ar" = $k$صندوق مقتنيات مطليّ باللاكيه يضمّ القوارير كاملة$k$ where "id" = $k$complete-library-set-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجات مرتّبة على خشب داكن قبل التغليف$k$, "alt" = $k$Flacons arranged on dark wood before packing$k$ where "id" = $k$obsidian-coffret-set-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Amber متوهّجة أمام رمل دافئ$k$ where "id" = $k$amber-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Sapphire تكاد تضيع أمام خلفية غير مضاءة$k$ where "id" = $k$sapphire-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Emerald أمام ظلّ أخضر عميق$k$ where "id" = $k$emerald-image-0$k$;

update "ProductImage" set "alt_ar" = $k$قارورتان سوداوان ثقيلتان على حجر داكن غير مصقول$k$ where "id" = $k$noir-initiation-set-image-0$k$;

update "ProductImage" set "alt_ar" = $k$معطّر الجسم IVORY TEMPLE: زجاجة زرقاء داكنة بغطاء خشبي أسود على حجر فاتح، بجانب صخرة داكنة وأزهار بيضاء$k$ where "id" = $k$ivory-temple-body-mist-image-0$k$;

update "ProductImage" set "alt_ar" = $k$معطّر الجسم IVORY TEMPLE في أنبوب الهدية العاجي، على حجر فاتح بجانب أزهار بيضاء$k$ where "id" = $k$eadce634-8ac3-4818-b731-0fee3106abe8$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة Opal تلتقط ضوءًا شاحبًا متحوّلًا$k$ where "id" = $k$opal-image-0$k$;

update "ProductImage" set "alt_ar" = $k$معطّر الجسم SILK SERENITY في أنبوب الهدية العاجي، على حجر فاتح بجانب أزهار بيضاء$k$ where "id" = $k$b5f79b5e-d38c-4b2c-90c7-fbd4acb55d98$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الجسم SILK SERENITY بجانب أنبوب الهدية العاجي، على حجر فاتح$k$ where "id" = $k$5e1e601b-7747-4850-b2bf-89d033b0ea4d$k$;

update "ProductImage" set "alt_ar" = $k$معطّر الجسم SILK SERENITY: زجاجة زرقاء داكنة بغطاء خشبي أسود على حجر فاتح، بجانب صخرة داكنة وأزهار بيضاء$k$, "caption_ar" = $k$حجر شاحب يضيئه ضوء البحر — الضوء الذي ضُبط الأكورد تحته.$k$ where "id" = $k$silk-serenity-body-mist-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الجسم ONYX NIGHT بجانب أنبوب الهدية العاجي، على حجر فاتح$k$ where "id" = $k$b6861ddc-e1f2-4f02-84c4-2270d66d3ae4$k$;

update "ProductImage" set "alt_ar" = $k$معطّر الجسم SUNLIT CITRINE في أنبوب الهدية العاجي، على حجر فاتح بجانب أزهار بيضاء$k$ where "id" = $k$3f5caf92-f6d4-4694-9d42-54690c65b7af$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الجسم SUNLIT CITRINE بجانب أنبوب الهدية العاجي، على حجر فاتح$k$ where "id" = $k$060eb914-646e-47a8-94ad-0f9afd75a5d2$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الجسم IVORY TEMPLE بجانب أنبوب الهدية العاجي، على حجر فاتح$k$ where "id" = $k$0f3d7603-db4f-4e50-afd1-bcbcdef4a104$k$;

update "ProductImage" set "alt_ar" = $k$معطّر الجسم SUNLIT CITRINE: زجاجة زرقاء داكنة بغطاء خشبي أسود على حجر فاتح، بجانب صخرة داكنة وأزهار بيضاء$k$ where "id" = $k$sunlit-citrine-body-mist-image-0$k$;

update "ProductImage" set "alt_ar" = $k$معطّر الجسم ONYX NIGHT: زجاجة زرقاء داكنة بغطاء خشبي أسود على حجر فاتح، بجانب صخرة داكنة وأزهار بيضاء$k$, "caption_ar" = $k$الزجاجة، مصوَّرة تحت الضوء الخافت نفسه الذي ضُبط فيه الأكورد.$k$ where "id" = $k$onyx-night-body-mist-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر IVORY TEMPLE أمام جدار دافئ$k$ where "id" = $k$ivory-temple-hair-mist-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر ONYX NIGHT في ضوء خافت$k$ where "id" = $k$onyx-night-hair-mist-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر ONYX NIGHT في ضوء خافت$k$ where "id" = $k$b129d879-586a-4b27-9448-f0038b91eae9$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر ONYX NIGHT في ضوء خافت$k$ where "id" = $k$ff346a25-f040-4b78-912c-5087bb238649$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر IVORY TEMPLE أمام جدار دافئ$k$ where "id" = $k$64bdea6a-02f6-4b6f-9e35-397b17c1f302$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر IVORY TEMPLE أمام جدار دافئ$k$ where "id" = $k$22beeae5-ad0d-4cac-b290-6d8239751853$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر SILK SERENITY تبعثر ضوءًا أزرق على حجر داكن$k$ where "id" = $k$df31010d-7e27-4c9d-b61a-70bfc0ec53c9$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر SILK SERENITY تبعثر ضوءًا أزرق على حجر داكن$k$ where "id" = $k$b630fd5d-a30e-4507-8b48-52388c11eeb6$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر SUNLIT CITRINE أمام حجر شاحب يضيئه البحر$k$ where "id" = $k$626d75e0-c4cb-44be-85c9-60673be88c47$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر SUNLIT CITRINE أمام حجر شاحب يضيئه البحر$k$ where "id" = $k$fd96a231-7af2-46d7-99d6-74d557773e8b$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر SUNLIT CITRINE أمام حجر شاحب يضيئه البحر$k$ where "id" = $k$sunlit-citrine-hair-mist-image-0$k$;

update "ProductImage" set "alt_ar" = $k$زجاجة معطّر الشعر SILK SERENITY تبعثر ضوءًا أزرق على حجر داكن$k$ where "id" = $k$silk-serenity-hair-mist-image-0$k$;

update "Collection" set "description" = $k$The house's first collection. Six fragrances shaped by temple warmth, sacred ritual and Egyptian heritage — made to be worn every day.$k$, "description_ar" = $k$المجموعة الأولى للدار: ستة عطور تستلهم دفء المعابد وطقوسها والتراث المصري — صُنعت لتُرتدى كل يوم.$k$, "subdescription_ar" = $k$خزانة عطرية خالدة تستلهم دفء المعابد وطقوسها والتراث المصري.$k$, "cardAlt_ar" = $k$زجاجة ذهبية مضاءة من الجانب على خلفية داكنة دافئة$k$, "bannerAlt_ar" = $k$زجاجة ذهبية مضاءة من الجانب على خلفية داكنة دافئة$k$, "updatedAt" = now() where "slug" = $k$signature$k$;

update "Collection" set "description" = $k$The house at its darkest. Two concentrated fragrances built on incense, resin and rare woods, made for the evening and for those drawn to depth.$k$, "description_ar" = $k$الوجه الأعمق للدار: عطران مركّزان قوامهما البخور والراتنج والأخشاب النادرة، صُنعا للمساء ولمن يميل إلى العمق.$k$, "subdescription_ar" = $k$الدار في أعمق حالاتها: بخور مركّز وأخشاب نادرة وتركيبات لا تمرّ دون أن تُلاحظ.$k$, "cardAlt_ar" = $k$زجاجة عطر من الزجاج الأسود يغمر الظل نصفها$k$, "bannerAlt_ar" = $k$زجاجة عطر من الزجاج الأسود يغمر الظل نصفها$k$, "updatedAt" = now() where "slug" = $k$noir$k$;

update "Collection" set "name_ar" = $k$الأحجار الكريمة$k$, "description" = $k$Six fragrances inspired by the precious stones of ancient Egypt — lapis, turquoise, amber, emerald, sapphire and opal — each with its own character.$k$, "description_ar" = $k$ستة عطور مستوحاة من الأحجار الكريمة في مصر القديمة — اللازورد والفيروز والكهرمان والزمرد والياقوت والأوبال — لكلٍّ منها طابعه الخاص.$k$, "subdescription_ar" = $k$ستة عطور مستوحاة من اللازورد والفيروز والكهرمان والزمرد والياقوت والأوبال.$k$, "cardAlt_ar" = $k$زجاجة متعدّدة الأوجه تنثر ضوءًا ملوّنًا على حجر داكن$k$, "bannerAlt_ar" = $k$زجاجة متعدّدة الأوجه تنثر ضوءًا ملوّنًا على حجر داكن$k$, "updatedAt" = now() where "slug" = $k$gemstone$k$;

update "Collection" set "name_ar" = $k$معطّر الجسم$k$, "description" = $k$The Signature fragrances, lighter and closer to the skin. A fine mist to wear on its own through the day, or before the fragrance of the same name.$k$, "description_ar" = $k$عطور سيجنتشر بلمسة أخفّ وأقرب إلى البشرة. رذاذ ناعم تستخدمه وحده طوال اليوم، أو قبل العطر الذي يحمل الاسم نفسه.$k$, "subdescription_ar" = $k$عطور سيجنتشر بلمسة خفيفة للبشرة، وحدها أو مع العطر المطابق لها.$k$, "cardAlt_ar" = $k$بشرة تلتقط ضوءًا دافئًا خافتًا في غرفة استحمام داكنة$k$, "bannerAlt_ar" = $k$بشرة تلتقط ضوءًا دافئًا خافتًا في غرفة استحمام داكنة$k$, "updatedAt" = now() where "slug" = $k$body-mist$k$;

update "Collection" set "name_ar" = $k$معطّر الشعر$k$, "description_ar" = $k$عطور كِيم مصنوعة للشعر. أخفّ من العطر، يتحرّك مع شعرك ويترك أثره حيث تمرّ.$k$, "subdescription_ar" = $k$عطور سيجنتشر الأربعة لشعرك، وحدها أو مع العطر المطابق لها.$k$, "cardAlt_ar" = $k$زجاجة معطّر الشعر ONYX NIGHT في ضوء خافت$k$, "bannerAlt_ar" = $k$زجاجة معطّر الشعر ONYX NIGHT في ضوء خافت$k$, "updatedAt" = now() where "slug" = $k$hair-mist$k$;

update "Collection" set "description" = $k$Your invitation into the world of KHEM: our fragrances in small vials, so you can find yours before choosing a full-size bottle.$k$, "description_ar" = $k$دعوتك إلى عالم كِيم: عطورنا في قوارير صغيرة، لتجد عطرك قبل أن تختار الزجاجة بالحجم الكامل.$k$, "subdescription_ar" = $k$جرّب عطور كِيم في قوارير منتقاة قبل أن تختار عطرك بالحجم الكامل.$k$, "cardAlt_ar" = $k$صف من قوارير العيّنات الصغيرة على خشب داكن مصقول$k$, "bannerAlt_ar" = $k$صف من قوارير العيّنات الصغيرة على خشب داكن مصقول$k$, "updatedAt" = now() where "slug" = $k$discovery-sets$k$;

update "Collection" set "description" = $k$Full-size fragrances presented in a hand-lacquered box, sealed in wax, with a card written by hand — ready to give.$k$, "description_ar" = $k$عطور بالحجم الكامل في علبة مطليّة يدويًا باللّك، مختومة بالشمع، مع بطاقة مكتوبة بخط اليد — جاهزة للإهداء.$k$, "subdescription_ar" = $k$عطور بالحجم الكامل في تغليف يُنجز يدويًا، لفنّ الإهداء.$k$, "cardAlt_ar" = $k$أوانٍ مصرية قديمة لمزج الزيوت المقدّسة، مرتّبة للعرض$k$, "bannerAlt_ar" = $k$أوانٍ مصرية قديمة لمزج الزيوت المقدّسة، مرتّبة للعرض$k$, "updatedAt" = now() where "slug" = $k$gift-sets$k$;

update "Category" set "description_ar" = $k$تعبيرات خالدة عن التراث المصري: عطور تحمل دفء المعابد وروح طقوسها المقدّسة.$k$, "updatedAt" = now() where "slug" = $k$fragrances$k$;

update "Category" set "description_ar" = $k$امتداد لتجربة كِيم إلى ما بعد العطر: معطّرات للجسم والشعر تمنحك نعومة وأناقة وعطرًا يرافقك برقّة.$k$, "updatedAt" = now() where "slug" = $k$body-care$k$;

update "Category" set "description_ar" = $k$أفضل بداية مع كِيم هي الاكتشاف. أطقمنا المنتقاة تتيح لك تجربة عطورنا قبل أن تختار زجاجتك بالحجم الكامل.$k$, "updatedAt" = now() where "slug" = $k$discovery$k$;

update "Category" set "description_ar" = $k$عطور الدار هدية: زجاجات بالحجم الكامل في تغليف يُنجز يدويًا — صُنعت للحظة يُهدى فيها العطر.$k$, "updatedAt" = now() where "slug" = $k$gift-set$k$;

update "NavLink" set "label_ar" = $k$مجموعة نور$k$, "desc_ar" = $k$الوجه الأعمق للدار$k$, "updatedAt" = now() where "id" = $k$nav-noir$k$;

update "NavLink" set "desc_ar" = $k$بريق الأحجار الكريمة في عطر$k$, "updatedAt" = now() where "id" = $k$nav-gemstone$k$;

update "NavLink" set "desc_ar" = $k$كل عطور كِيم في مكان واحد$k$, "updatedAt" = now() where "id" = $k$nav-fragrances-all$k$;

update "Announcement" set "message_ar" = $k$فصل جديد يبدأ · تأسّست في توت 6268 · جوهر التراث$k$, "updatedAt" = now() where "id" = $k$ffffe6c6-00c6-41ab-80f9-2b0869ce91e0$k$;

update "Announcement" set "message_ar" = $k$حيث يصبح الغموض عطرًا$k$, "updatedAt" = now() where "id" = $k$eb2ed853-cf18-40ec-af84-118dca90e31a$k$;

update "Announcement" set "message_ar" = $k$ماذا لو كان للعطر ذاكرة؟$k$, "updatedAt" = now() where "id" = $k$dd52856f-b2e9-48f5-ad41-b46efe3e3d36$k$;

update "Announcement" set "message_ar" = $k$بداية لشيء لا يزول.$k$, "updatedAt" = now() where "id" = $k$db7b5cfb-5c2a-4e3c-9073-3a226adb39ab$k$;

update "HeroSetting" set "headline_ar" = $k$دار كِيم للعطور الفاخرة$k$, "description_ar" = $k$أن تعود مصر مصدرًا عالميًا للفخامة، وأن تثبت الحضارة التي أهدت العالم العطر والجمال أنها قادرة على قيادة فن العطور من جديد.$k$, "buttonLabel_ar" = $k$اكتشف الدار$k$, "videoAlt" = $k$KHEM campaign film$k$, "videoAlt_ar" = $k$فيلم حملة كِيم$k$, "updatedAt" = now() where "id" = $k$default$k$;

update "MarketingSetting" set "offerPopupEyebrow_ar" = $k$دار كِيم للعطور الفاخرة$k$, "offerPopupHeading_ar" = $k$ادخل عالم كِيم$k$, "offerPopupBody_ar" = $k$انضم إلى كِيم ليصلك عرض خاص، مع حكايات واكتشافات من عالم العطر.$k$, "offerPopupImageAlt_ar" = $k$زجاجة من كِيم في ضوء ذهبي خافت$k$, "updatedAt" = now() where "id" = $k$default$k$;

update "offers" set "label" = $k$Choose 3, Pay for 2$k$, "label_ar" = $k$اختر 3 وادفع ثمن 2$k$, "updatedAt" = now() where "id" = $k$0452985c-3bf3-4205-96ee-1d8d465e0ce5$k$;

update "promotions" set "label_ar" = $k$عرض الافتتاح$k$, "updatedAt" = now() where "id" = $k$efef0790-185d-4973-aad2-9c98d56999cf$k$;

update "Testimonial" set "isPublished" = false where "id" = $k$yasmine-al-rashid$k$;

update "Testimonial" set "isPublished" = false where "id" = $k$james-whitmore$k$;

update "Testimonial" set "isPublished" = false where "id" = $k$sofia-marchetti$k$;

update "Stockist" set "name_ar" = $k$بوتيك كِيم الرئيسي$k$, "imageAlt_ar" = $k$داخل بوتيك كِيم الرئيسي، بإضاءة خافتة على حجر داكن$k$ where "id" = $k$cairo-flagship$k$;

update "Stockist" set "name_ar" = $k$كِيم دبي$k$, "imageAlt_ar" = $k$بوتيك معتم في انتظار افتتاحه$k$ where "id" = $k$dubai-boutique$k$;

update "ContactChannel" set "value_ar" = $k$من 10 صباحًا حتى 12 منتصف الليل بتوقيت القاهرة · الطلب أونلاين على مدار الساعة$k$ where "id" = $k$hours$k$;

update "EnquirySubject" set "label_ar" = $k$استفسار عام$k$ where "label" = $k$General Enquiry$k$;

update "EnquirySubject" set "label_ar" = $k$دعم الطلبات$k$ where "label" = $k$Order Support$k$;

update "EnquirySubject" set "label_ar" = $k$طلب عطر خاص$k$ where "label" = $k$Bespoke Commission$k$;

update "EnquirySubject" set "label_ar" = $k$الصحافة والإعلام$k$ where "label" = $k$Press & Media$k$;

update "EnquirySubject" set "label_ar" = $k$البيع بالجملة ونقاط البيع$k$ where "label" = $k$Wholesale & Stockists$k$;

update "EnquirySubject" set "label_ar" = $k$استشارة خاصة$k$ where "label" = $k$Private Consultation$k$;

update "EnquirySubject" set "label_ar" = $k$أخرى$k$ where "label" = $k$Other$k$;

update "MissionStatement" set "text_ar" = $k$أن نبتكر عطورًا فاخرة معاصرة تصل بين التراث الاستثنائي لمصر القديمة وعالم اليوم، فنرى التاريخ مصدر إلهام حيًّا لا مجرد حنين.$k$ where "id" = $k$mission$k$;

update "MissionStatement" set "text_ar" = $k$أن تعود مصر مصدرًا رائدًا للفخامة في العالم، وأن تثبت الحضارة التي أهدت العالم العطر ومستحضرات التجميل والجمال أنها قادرة على قيادة فن العطور من جديد.$k$ where "id" = $k$vision$k$;

update "BrandValue" set "title_ar" = $k$الاحترام$k$, "description" = $k$We approach Egyptian heritage with deep respect, studying its history and its materials so that every fragrance honours where it comes from.$k$, "description_ar" = $k$نتعامل مع التراث المصري باحترام عميق، وندرس تاريخه ومواده حتى يكرّم كل عطر الأصل الذي جاء منه.$k$ where "id" = $k$reverence$k$;

update "BrandValue" set "description" = $k$Every fragrance is composed by our founder and perfumer, Mohamed Hassaan, and refined over three months and more than a hundred trials before it is worthy of a KHEM bottle.$k$, "description_ar" = $k$يركّب كل عطر مؤسّس الدار وصانع عطورها محمد حسّان، ويُصقل على مدى ثلاثة أشهر وأكثر من مئة تجربة قبل أن يستحق زجاجة كِيم.$k$ where "id" = $k$mastery$k$;

update "BrandValue" set "title" = $k$Natural Materials$k$, "title_ar" = $k$مواد طبيعية$k$, "description" = $k$We build on natural, certified oils from a perfumery-oil house in Grasse, France. The journey from flower to bottle is short, and every step can be named.$k$, "description_ar" = $k$نعتمد على زيوت طبيعية معتمدة من دار زيوت عطرية في غراس بفرنسا. الرحلة من الزهرة إلى الزجاجة قصيرة، ويمكن تسمية كل خطوة فيها.$k$ where "id" = $k$sustainability$k$;

update "CraftPillar" set "description" = $k$Natural, certified oils from a perfumery-oil house in Grasse, France — oud, frankincense, saffron and neroli of the highest grade.$k$, "description_ar" = $k$زيوت طبيعية معتمدة من دار زيوت عطرية في غراس بفرنسا — عود ولبان وزعفران ونيرولي من أجود الدرجات.$k$ where "id" = $k$rare-ingredients$k$;

update "CraftPillar" set "title" = $k$The Perfumer$k$, "title_ar" = $k$صانع العطور$k$, "description" = $k$Every fragrance is composed by our founder, Mohamed Hassaan, and refined over three months until the balance is right.$k$, "description_ar" = $k$يركّب كل عطر مؤسّس الدار محمد حسّان، ويصقله على مدى ثلاثة أشهر حتى يصل إلى التوازن الصحيح.$k$ where "id" = $k$master-perfumers$k$;

update "CraftPillar" set "title" = $k$The Bottle$k$, "title_ar" = $k$الزجاجة$k$, "description" = $k$Each bottle is a sculptural object inspired by ancient Egyptian vessels, finished by hand in Cairo.$k$, "description_ar" = $k$كل زجاجة قطعة فنية مستوحاة من الأواني المصرية القديمة، وتُنهى يدويًا في القاهرة.$k$ where "id" = $k$crystal-flacons$k$;

update "CraftPillar" set "description" = $k$Wrapped in heavy paper, sealed with black wax, and presented in lacquered boxes made to be kept.$k$, "description_ar" = $k$ملفوفة بورق فاخر، ومختومة بالشمع الأسود، في علب مطليّة باللّك صُنعت لتحتفظ بها.$k$ where "id" = $k$ritual-packaging$k$;

update "CraftQuote" set "quote_ar" = $k$العطر لا يُصنع، بل يُكتشف — بالصبر والهدوء، ورفض أي تنازل.$k$, "author_ar" = $k$محمد حسّان$k$, "authorTitle" = $k$Founder & Perfumer, KHEM$k$, "authorTitle_ar" = $k$مؤسّس كِيم وصانع عطورها$k$ where "id" = $k$mohamed-hassaan$k$;

update "CraftStat" set "value" = $k$Grasse$k$, "value_ar" = $k$غراس$k$, "label" = $k$Where our natural oils come from$k$, "label_ar" = $k$منشأ زيوتنا الطبيعية$k$ where "id" = $k$continents-sourced$k$;

update "CraftStat" set "value" = $k$3$k$, "value_ar" = $k$3$k$, "label" = $k$Months to Create Each Fragrance$k$, "label_ar" = $k$أشهر لابتكار كل عطر$k$ where "id" = $k$creation-months$k$;

update "CraftStat" set "label_ar" = $k$تجربة تركيب لكل عطر$k$ where "id" = $k$formulation-trials$k$;

update "CraftStat" set "label_ar" = $k$زجاجات تُنهى يدويًا$k$ where "id" = $k$hand-assembled$k$;

update "CraftStep" set "title" = $k$Natural Oils$k$, "title_ar" = $k$الزيوت الطبيعية$k$, "subtitle" = $k$From Grasse. One Standard.$k$, "subtitle_ar" = $k$من غراس، بمعيار واحد$k$, "body" = $k$Every KHEM fragrance is built on natural, certified oils from a perfumery-oil house in Grasse, the French capital of perfume. Frankincense, oud, saffron, rose — each material is chosen at the highest grade before it reaches our atelier in Cairo.$k$, "body_ar" = $k$يقوم كل عطر من كِيم على زيوت طبيعية معتمدة من دار زيوت عطرية في غراس، عاصمة العطر في فرنسا. لبان وعود وزعفران وورد — نختار كل مادة بأجود درجاتها قبل أن تصل إلى أتيليه كِيم في القاهرة.$k$, "imageAlt_ar" = $k$مواد نباتية خام مفروشة لفرزها قبل الاختيار$k$ where "id" = $k$ingredient-sourcing$k$;

update "CraftStep" set "subtitle" = $k$Three Months. Over a Hundred Trials.$k$, "subtitle_ar" = $k$ثلاثة أشهر، وأكثر من مئة تجربة$k$, "body" = $k$Each KHEM fragrance goes through more than a hundred formulation trials over three months before it is ready. Our perfumer works quietly — revising, adjusting, layering — searching for the balance that honours both the ancient inspiration and the person who will wear it.$k$, "body_ar" = $k$يمرّ كل عطر من كِيم بأكثر من مئة تجربة تركيب على مدى ثلاثة أشهر قبل أن يصبح جاهزًا. يعمل صانع العطور بهدوء — يعدّل ويضبط ويضيف طبقة بعد طبقة — حتى يجد التوازن الذي يكرّم الإلهام القديم ومن سيرتدي العطر اليوم.$k$, "imageAlt_ar" = $k$طاولة صانع العطور وعليها قوارير التجارب أثناء التركيب$k$ where "id" = $k$formulation$k$;

update "CraftStep" set "title" = $k$The Bottle$k$, "title_ar" = $k$الزجاجة$k$, "subtitle" = $k$Designed as an Object. Finished by Hand.$k$, "subtitle_ar" = $k$تُصمَّم كتحفة، وتُنهى باليد$k$, "body" = $k$Each KHEM bottle is conceived as a sculptural object — a vessel worthy of what it holds. Its lines are inspired by the alabaster canopic jars of ancient Egypt and the geometry of temple columns, and every bottle is finished and polished by hand.$k$, "body_ar" = $k$صُمّمت كل زجاجة من كِيم كتحفة فنية تليق بما تحمله. خطوطها مستوحاة من أواني الألباستر المصرية القديمة وهندسة أعمدة المعابد، وتُنهى كل زجاجة وتُلمَّع يدويًا.$k$, "imageAlt" = $k$A KHEM bottle resting after hand-polishing$k$, "imageAlt_ar" = $k$زجاجة من كِيم بعد تلميعها يدويًا$k$ where "id" = $k$crystal-flacon-creation$k$;

update "CraftStep" set "subtitle_ar" = $k$طقس، لا مجرد خطوة$k$, "body" = $k$Each bottle is filled by hand, fitted with its stopper and sealed with black wax stamped with the KHEM falcon.$k$, "body_ar" = $k$تُعبّأ كل زجاجة يدويًا، وتُركّب سدادتها، ثم تُختم بالشمع الأسود المطبوع بشعار صقر كِيم.$k$, "imageAlt" = $k$A bottle being filled by hand and fitted with its stopper$k$, "imageAlt_ar" = $k$زجاجة تُعبّأ يدويًا وتُركّب سدادتها$k$ where "id" = $k$filling-and-sealing$k$;

update "CraftStep" set "title_ar" = $k$التغليف والتقديم$k$, "subtitle_ar" = $k$لحظة فتح العلبة$k$, "body" = $k$KHEM packaging is made to be kept. The outer box is lacquered matte black and embossed in gold with geometry inspired by hieroglyphs. Inside: a printed story card and a wax seal bearing the KHEM falcon.$k$, "body_ar" = $k$صُمّم تغليف كِيم لتحتفظ به. العلبة الخارجية مطليّة باللون الأسود المطفي، ومزيّنة بنقوش ذهبية مستوحاة من الهيروغليفية. وفي داخلها بطاقة تحكي قصة العطر، وختم من الشمع يحمل شعار صقر كِيم.$k$, "imageAlt" = $k$A lacquered black presentation box$k$, "imageAlt_ar" = $k$علبة تقديم سوداء مطليّة باللّك$k$ where "id" = $k$packaging-and-presentation$k$;

update "CraftStep" set "title_ar" = $k$فحص الجودة$k$, "subtitle_ar" = $k$بأنف صانع العطور، في كل مرة$k$, "body" = $k$Before any KHEM bottle leaves the atelier, it is checked by our perfumer — by nose, not by machine. Only bottles that match the original formula in every respect are released.$k$, "body_ar" = $k$قبل أن تغادر أي زجاجة أتيليه كِيم، يفحصها صانع العطور بنفسه — بأنفه لا بآلة. ولا تخرج إلا الزجاجات التي تطابق التركيبة الأصلية تمامًا.$k$, "imageAlt_ar" = $k$زجاجة جاهزة يُقيَّم عطرها على ورقة اختبار قبل خروجها$k$ where "id" = $k$quality-control$k$;

update "OilsStep" set "body" = $k$Filled, sealed and finished by hand in Cairo before it reaches you.$k$, "body_ar" = $k$تُعبّأ وتُختم وتُنهى يدويًا في القاهرة قبل أن تصل إليك.$k$, "imageAlt" = $k$A KHEM flacon being finished by hand$k$, "imageAlt_ar" = $k$زجاجة من كِيم تُنهى يدويًا$k$, "updatedAt" = now() where "id" = $k$finished$k$;

update "OilsStep" set "body_ar" = $k$اللبان والورد والعود والياسمين والزعفران — المواد التي تقوم عليها الدار، من الأماكن التي نمت فيها دائمًا.$k$, "updatedAt" = now() where "id" = $k$botanicals$k$;

update "OilsStory" set "eyebrow_ar" = $k$ما في داخل الزجاجة$k$, "updatedAt" = now() where "id" = $k$house$k$;

update "TimelineEvent" set "description" = $k$Ancient Egyptians develop one of the first complex perfume formulas, Kyphi, from sixteen sacred ingredients. It is burned in the temples at sunset as an offering to the gods.$k$, "description_ar" = $k$طوّر المصريون القدماء واحدة من أولى التركيبات العطرية المعقّدة، الكيفي، من ستة عشر مكوّنًا مقدّسًا، وكان يُحرق في المعابد عند الغروب قربانًا للآلهة.$k$, "title_ar" = $k$ولادة الكيفي$k$ where "id" = $k$birth-of-kyphi$k$;

update "TimelineEvent" set "description_ar" = $k$تسجّل بردية إيبرس مئات الوصفات العطرية باللبان والمُرّ والقرفة والراتنجات النادرة، فيصبح العطر فنًّا مقدّسًا.$k$, "title_ar" = $k$وصفات البردية الكبرى$k$ where "id" = $k$great-papyrus-formulas$k$;

update "TimelineEvent" set "description_ar" = $k$تعطّر كليوباترا السابعة أشرعة سفنها بالورد والياسمين، فيسبقها عطرها قبل أن تظهر. يصبح العطر قوة.$k$ where "id" = $k$the-scented-queen$k$;

update "TimelineEvent" set "title_ar" = $k$تأسيس كِيم$k$, "description" = $k$Perfumer Mohamed Hassaan founds KHEM in Cairo — a fragrance house dedicated to turning ancient Egyptian heritage into modern luxury.$k$, "description_ar" = $k$يؤسّس صانع العطور محمد حسّان دار كِيم في القاهرة — دار عطور تحوّل التراث المصري القديم إلى فخامة معاصرة.$k$ where "id" = $k$khem-is-founded$k$;

update "TimelineEvent" set "title" = $k$The Signature Chapter$k$, "title_ar" = $k$الفصل الأول: مجموعة سيجنتشر$k$, "description" = $k$The Signature collection launches with six fragrances, among them Onyx Night — KHEM's defining fragrance and the most complex formula in the house.$k$, "description_ar" = $k$تنطلق مجموعة سيجنتشر بستة عطور، منها ONYX NIGHT — العطر الأبرز في كِيم وأكثر تركيباتها تعقيدًا.$k$ where "id" = $k$the-first-collection$k$;

update "TimelineEvent" set "title" = $k$The Noir Chapter$k$, "title_ar" = $k$الفصل الثاني: مجموعة نور$k$, "description" = $k$The second collection, Noir, explores the darker, more mysterious side of Egyptian heritage in two concentrated fragrances.$k$, "description_ar" = $k$تستكشف المجموعة الثانية، نور، الوجه الأكثر عمقًا وغموضًا في التراث المصري، في عطرين مركّزين.$k$ where "id" = $k$the-noir-chapter$k$;

update "TimelineEvent" set "title" = $k$The Gemstone Chapter$k$, "title_ar" = $k$الفصل الثالث: مجموعة الأحجار الكريمة$k$, "description" = $k$Gemstones are shaped by time, earth, pressure and light, and become precious through the story they carry. KHEM turns this idea into six fragrances, each crafted like a rare stone that reveals a new facet with every hour.$k$, "description_ar" = $k$تصوغ الأحجار الكريمةَ عواملُ الزمن والأرض والضغط والضوء، فتزداد قيمتها بما تحمله من حكاية. ومن هذه الفكرة صنعت كِيم ستة عطور، كلٌّ منها كحجر نادر يكشف وجهًا جديدًا مع كل ساعة.$k$ where "id" = $k$the-gemstone-chapter$k$;

update "ScentProfile" set "description_ar" = $k$دفء يخفي في داخله شيئًا من الغموض. راتنجات وعنبر وبخور تستقرّ على البشرة وتبقى — الطابع الذي بدأت به كِيم، والذي يلاحظه المكان بعد ساعة من مغادرتك.$k$, "updatedAt" = now() where "slug" = $k$oriental$k$;

update "ScentProfile" set "description" = $k$An expression of beauty in bloom. Floral fragrances reveal layers of rose, jasmine, iris, orange blossom and delicate petals, moving from luminous freshness to deep, captivating elegance.$k$, "updatedAt" = now() where "slug" = $k$floral$k$;

update "ScentProfile" set "description" = $k$Light, vibrant and effortlessly refined. Fresh fragrances awaken the senses with citrus, aromatic herbs, aquatic notes and crisp green accords — capturing open air, sunlight and renewed energy.$k$, "updatedAt" = now() where "slug" = $k$fresh$k$;

update "Ingredient" set "origin_ar" = $k$لاوس وكمبوديا$k$, "description_ar" = $k$يُلقَّب العود بـ«الذهب السائل»، وهو أغلى المكوّنات الطبيعية في صناعة العطور. إنه الخشب الداكن الغني بالراتنج الذي يتكوّن حين تُصاب شجرة الأكويلاريا بنوع معيّن من الفطريات، فتنتج مادة غنية ومعقّدة تجمع بين الدخان والحلاوة والعمق والقداسة.$k$, "imageAlt_ar" = $k$رقائق خشب عود معتّق على حجر داكن$k$ where "slug" = $k$oud$k$;

update "Ingredient" set "name_ar" = $k$اللبان$k$, "description_ar" = $k$اللبان من أقدس المواد العطرية في التاريخ، يُحرق في المعابد ويُستخدم في الطقوس منذ أكثر من خمسة آلاف عام. وأجود أنواعه اللبان الحوجري من عُمان، يُجمع يدويًا بجرح شجرة البوسويليا ساكرا (Boswellia sacra) التي تنمو في جبال ظفار.$k$, "facts_ar" = array[$k$استخدمه المصريون القدماء في طقوس التحنيط$k$,$k$«تنزف» الشجرة راتنجها عند جرحها بشفرة$k$,$k$يُباع اللبان الحوجري الفاخر في المزادات$k$]::text[], "imageAlt_ar" = $k$حبّات راتنج اللبان في ضوء ذهبي خافت$k$ where "slug" = $k$frankincense$k$;

update "Ingredient" set "description_ar" = $k$الزعفران أغلى التوابل في العالم وزنًا، ويمنح العطور الراقية دفئًا لا يُضاهى ولمسة توابل ناعمة. كل خيط منه هو ميسم زهرة الزعفران (Crocus sativus)، التي تُقطف يدويًا عند الفجر قبل أن تتفتّح تمامًا، ويحتاج الجرام الواحد إلى نحو 150 زهرة.$k$, "facts_ar" = array[$k$150 زهرة تعطي جرامًا واحدًا فقط من الزعفران$k$,$k$يُحصد عند الفجر فقط$k$,$k$استُخدم في مستحضرات التجميل المصرية القديمة منذ أكثر من 3,500 عام$k$]::text[], "imageAlt_ar" = $k$خيوط زعفران مقطوفة يدويًا في وعاء داكن$k$ where "slug" = $k$saffron$k$;

update "Ingredient" set "name_ar" = $k$النيرولي$k$, "description" = $k$Distilled from the blossom of the bitter orange tree, neroli has a captivating character that is at once honeyed, green and almost metallic. Some of the finest neroli comes from the orange groves of the Nile Delta, where the soil and climate give it remarkable complexity.$k$, "description_ar" = $k$يُستخلص النيرولي من زهر شجرة البرتقال المرّ، ويتميّز بطابع آسر يجمع بين العسل والخضرة ولمسة تقارب المعدن. ومن أجود أنواعه ما يأتي من بساتين البرتقال في دلتا النيل، حيث تمنحه التربة والمناخ تعقيدًا لافتًا.$k$, "facts_ar" = array[$k$سُمّي على اسم الأميرة آن ماري أورسيني، أميرة نيرولا$k$,$k$طن واحد من الزهر يعطي كيلوجرامًا واحدًا من النيرولي$k$,$k$يُقال إن كليوباترا كانت تستحمّ بماء معطّر بالنيرولي$k$]::text[], "imageAlt_ar" = $k$أزهار النيرولي من البرتقال المرّ المصري$k$ where "slug" = $k$neroli$k$;

update "Ingredient" set "description_ar" = $k$السوسن الأزرق (Iris pallida) من أثمن المكوّنات النباتية في صناعة العطور الراقية، وموطنه حوض البحر المتوسط. تحتاج جذوره إلى سنوات من التجفيف البطيء قبل استخلاص زبدتها العطرية، فتمنح العطر طابعًا بودريًا مخمليًا دافئًا وأناقة لا تُضاهى.$k$, "facts_ar" = array[$k$تُعتّق الجذور من 3 إلى 5 سنوات لتكتسب رائحتها الفريدة$k$,$k$يُلقّب بـ«الذهب الخالد» لصعوبة استخلاصه$k$,$k$رمز للملكية والخلود في حضارات النيل والشام القديمة$k$]::text[], "imageAlt_ar" = $k$زهرة سوسن زرقاء$k$ where "slug" = $k$blue-iris$k$;

update "Ingredient" set "description_ar" = $k$العنبر الخام أندر مثبّتات العطور وأغلاها. يتكوّن في الجهاز الهضمي لحوت العنبر، ويُعثر عليه طافيًا في المحيط بعد سنوات طويلة من التحوّل الطبيعي. يمنح العطر عمقًا وإشراقًا، ويُثبّت بقية النفحات لتدوم أطول على البشرة.$k$, "facts_ar" = array[$k$ينضج في مياه المحيط لمدة قد تصل إلى 30 عامًا قبل استخدامه$k$,$k$طبيعي تمامًا ويُجمع من الشواطئ دون صيد أو أذى للحيتان$k$,$k$قد يتجاوز سعر الجرام من العنبر الفاخر سعر الذهب$k$]::text[], "imageAlt_ar" = $k$قطعة عنبر رمادي صقلها الزمن، في ظل عميق$k$ where "slug" = $k$ambergris$k$;

update "Ingredient" set "name_ar" = $k$الفيتيفر الهايتي$k$, "description_ar" = $k$يُستخلص الفيتيفر (نجيل الهند) من جذور عشبة الفيتيفر، ويُعدّ الفيتيفر الهايتي الأجود في العالم؛ فهو أعمق وأكثر دخانية من نظيريه الجاوي والهندي. مادة استثنائية تثبّت العطر وتمنحه حضورًا ترابيًا عريقًا.$k$, "facts_ar" = array[$k$قد تمتدّ جذوره حتى 3 أمتار في عمق الأرض$k$,$k$يتميّز الفيتيفر الهايتي بطابع دخاني فريد يأتي من تربته$k$,$k$استُخدم قديمًا في معابد الشرق الأوسط$k$]::text[], "imageAlt_ar" = $k$جذور الفيتيفر تجفّ قبل التقطير$k$ where "slug" = $k$haitian-vetiver$k$;

update "Ingredient" set "name_ar" = $k$خلاصة الورد$k$, "description" = $k$The Damask rose (Rosa damascena), the queen of flowers, has been grown in Grasse for perfumery for more than three hundred years. Its absolute is rich and honeyed, and nothing like the synthetic substitutes found in most perfumes.$k$, "description_ar" = $k$الورد الدمشقي (Rosa damascena)، ملك الزهور، يُزرع في غراس لصناعة العطور منذ أكثر من ثلاثمئة عام. خلاصته غنية بطابع عسلي، ولا تشبه أبدًا البدائل الصناعية الموجودة في معظم العطور.$k$, "facts_ar" = array[$k$4 أطنان من الزهور تعطي كيلوجرامًا واحدًا من خلاصة الورد$k$,$k$يُقطف بين الخامسة والعاشرة صباحًا حين يكون تركيز الزيت في ذروته$k$,$k$انتقل الورد الدمشقي إلى أوروبا من الشرق مع العائدين من الحملات الصليبية$k$]::text[], "imageAlt_ar" = $k$بتلات ورد من غراس قبل الاستخلاص$k$ where "slug" = $k$rose-absolue$k$;

update "Ingredient" set "description_ar" = $k$السوسن الأسود، الزهرة الوطنية للأردن، من أندر المكوّنات النباتية في عالم العطور. استخلاصه معقّد وحصيلته قليلة جدًا، والنتيجة نفحة فريدة داكنة تجمع بين البودرة والأخشاب ولمسة معدنية غير مألوفة.$k$, "facts_ar" = array[$k$الزهرة الوطنية للمملكة الأردنية الهاشمية$k$,$k$نباتاته البرية محمية بالقانون$k$,$k$له مكانة خاصة في التراث الشامي$k$]::text[], "imageAlt_ar" = $k$سوسنة داكنة تتفتّح في ظل عميق$k$ where "slug" = $k$black-iris$k$;

update "Article" set "title_ar" = $k$كيمياء العطر في مصر القديمة$k$, "category_ar" = $k$التراث$k$, "excerpt_ar" = $k$كيف ابتكرت حضارة عمرها خمسة آلاف عام تركيبات عطرية بالغة الدقة، ما زال الكيميائيون اليوم يجدون صعوبة في تقليدها بالكامل.$k$, "imageAlt_ar" = $k$أوانٍ مصرية قديمة لمزج الزيوت المقدّسة$k$, "body" = $k$Long before the word *chemistry* existed, the priests of Egypt were practising it. In the temple laboratories at Edfu and Dendera, in rooms whose walls still carry the recipes carved into limestone, they macerated, decanted, filtered and aged. They kept records. They standardised. They failed, adjusted, and tried again. What they produced was not a pleasant smell for a pleasant afternoon; it was a technology of the sacred, and it was made with a rigour that would not look out of place in a modern laboratory.

## The problem of fixation

Every perfumer since has faced the same difficulty: the beautiful part evaporates first. Citrus, herbs, the green top of a composition — these are volatile molecules that lift, announce themselves, and vanish within the hour. The Egyptians solved this four thousand years before anyone could explain why the solution worked.

Their answer was fat. Rather than alcohol, which they did not have in any usable concentration, they built their perfumes on a base of balanite oil, moringa oil, or animal fat rendered to a pale, near-odourless cream. Aromatic material was pressed into this base and left, sometimes for months, in sealed alabaster vessels. The oil held the volatile molecules in suspension and released them slowly against the warmth of the skin.

A modern fixative does exactly this, with a mechanism we can now name. The Egyptians had no vocabulary for molecular weight or vapour pressure. They simply observed, over generations, that a perfume made this way lasted from dawn until well after dark, and one made carelessly did not.

## Kyphi, and the difficulty of copying it

The most famous Egyptian composition is *kyphi*, burned in the temples at nightfall and taken internally as a medicine. Several recipes survive from Edfu, from Philae, and in the accounts of Plutarch and Dioscorides, and no two agree. Depending on the source, it contains between ten and sixteen materials: raisins steeped in wine, honey, resins of frankincense and myrrh, mastic, juniper, calamus, cyperus, mint, cinnamon-like barks, and a quantity of aromatic wood.

> The materials were not merely mixed. They were combined in a sequence, over days, each stage given time to complete before the next began.

That sequence is what makes kyphi difficult to reproduce. The raisins were left in wine until they fermented. The resins were ground separately and worked with honey into a paste. Only then were the two brought together, and the whole left to mature. Reconstructions that combine everything at once produce something recognisably related and unmistakably inferior, flat where the original should be layered, sweet where it should be balsamic and dry.

## What the analyses found

When a sealed vessel from the tomb of Tutankhamun was opened in the 1920s, the contents still carried a detectable scent after three and a half thousand years. Chemical analysis of residues from that and later finds has confirmed a consistent picture: plant oils as carriers, high concentrations of resin, and traces of materials that had to be traded across enormous distances: cinnamon-like barks from Asia, and frankincense from Punt, which required a sea expedition to obtain.

The sophistication was not only in the formula but in the supply chain that fed it. Hatshepsut's expedition to Punt, recorded in relief at Deir el-Bahari, brought back living myrrh trees, roots wrapped in baskets, to be planted in temple gardens. A civilisation does not organise a naval expedition for a luxury it takes lightly.

## Why it still matters

The reason a perfumer reads these texts is not nostalgia. It is that the Egyptians were working with a constraint we have engineered our way out of, and that constraint made them better at something we are worse at.

With no alcohol to carry a composition, everything had to be built for the skin, at body temperature, over hours. Structure could not be faked with a bright volatile opening. The materials themselves had to be worth living with, and the arrangement had to hold together as they unfolded.

At KHEM, every composition is tested first as an oil on skin, before it is ever assessed on a blotter. It is not a ceremonial gesture towards the past. It is the more demanding test, and it is the one the people who invented this craft would have recognised.$k$, "body_ar" = $k$قبل ظهور كلمة "كيمياء" بدهور طويلة، كان كهنة مصر يمارسونها. ففي مختبرات معبدي إدفو ودندرة، في غرف لا تزال جدرانها تحتفظ بالوصفات المنقوشة في الحجر الجيري، كانوا ينقعون، ويروقون، ويصفون، ويراكمون الخبرات عبر الزمن. لقد دوّنوا السجلات. ووضعوا المعايير. وأخفقوا، وعدّلوا، ثم أعادوا المحاولة. لم يكن ما أنتجوه مجرد رائحة زكية لأمسية لطيفة، بل كان تقنية من صميم المقدسات، نُفذت بدقة لا تبدو غريبة عن أي مختبر معاصر.

## معضلة التثبيت

واجه كل صانع عطور جاء بعدهم التحدي ذاته: الجزء الجميل يتبخر أولاً. الحمضيات، والأعشاب، والقمم الخضراء لأي تركيبة عطرية — كلها جزيئات متطايرة تنطلق وتعلن عن نفسها وتتلاشى في غضون ساعة. وقد حل المصريون هذه المعضلة قبل أربعة آلاف سنة من أن يتمكن أي شخص من تفسير سبب نجاح الحل.

كانت إجابتهم هي الدهون. فبدلاً من الكحول، الذي لم تكن تتوفر لديهم منه أي تركيبة قابلة للاستخدام، بنوا عطورهم على أساس من زيت البلانايت، أو زيت المورينغا، أو الدهون الحيوانية المُذابَة لتصبح كريماً شاحباً شبه عديم الرائحة. وكانت المواد العطرية تُضغط في هذا الأساس وتُترك، أحياناً لأشهر، في أوعية محكمة الغلق من الألباستر. كان الزيت يحتفظ بالجزيئات المتطايرة معلقة ويطلقها ببطء مع حرارة البشرة.

إن المثبت الحديث يفعل الشيء ذاته، بآلية بات بإمكاننا تسميتها اليوم. لم يكن لدى المصريين أي مصطلح علمي للوزن الجزيئي أو ضغط البخار. لقد لاحظوا ببساطة، على مدى أجيال، أن العطر المصنوع بهذه الطريقة يدوم من الفجر وحتى ما بعد الظلام، بينما العطر المصنوع بلا مبالاة لا يدوم.

## الكِيفِي، وصعوبة نسخه

أشهر التركيبات المصرية هي "الكِيفِي" (Kyphi)، التي كانت تُحرق في المعابد عند حلول الظلام وتُتناول داخلياً كدواء. وقد نجت عدة وصفات منها من إدفو وفيلة، وفي كتابات بلوتارخ وديوسكوريدس — ولا توجد وصفة تتطابق مع الأخرى تماماً. وبحسب المصدر، فهو يحتوي على ما بين عشر إلى ست عشرة مادة: الزبيب المنقوع، والعسل، وصموغ اللبان والمر، والمستكة، والعرعر، والقصب، والسعد، والنعناع، ولحاءات شبيهة بالقرفة، وكمية من الخشب العطري.

> لم تكن المواد تُخلط مجرد خلط عابر، بل كانت تدمج في تسلسل دقيق على مدى أيام، مع إعطاء كل مرحلة وقتها الكافي لتكتمل قبل أن تبدأ التي تليها.

هذا التسلسل هو ما يجعل الكيفي صعب الاستنساخ. فقد كان الزبيب يُترك حتى يتخمر. وكانت الصموغ تُطحن بشكل منفصل وتُمزج مع العسل لتشكل عجينة. وفقط بعد ذلك يُجمع الطرفان معاً، ويُترك المزيج بأكمله لينضج. أما عمليات إعادة البناء التي تدمج كل شيء دفعة واحدة فتنتج شيئاً مرتبطاً بالأصل ظاهرياً لكنه أدنى جودة بلا شك — مسطحاً حيث يجب أن يكون الأصلي متعدد الطبقات، وحلواً حيث يجب أن يكون بلسمياً وجافاً.

## ما كشفت عنه التحليلات

عندما فُتح وعاء مختوم من مقبرة توت عنخ آمون في عشرينيات القرن الماضي، كان محتواه لا يزال يحمل رائحة واضحة بعد ثلاثة آلاف وخمسمائة عام. وقد أكد التحليل الكيميائي للبقايا المأخوذة من ذلك الاكتشاف وغيره لاحقاً صورة متسقة: زيوت نباتية كحاملات، وتركيزات عالية من الصموغ، وآثار لمواد كان لا بد من جلبها عبر مسافات هائلة — لحاءات شبيهة بالقرفة من آسيا، ولبان من أرض بونت، وهو ما استدعى تنظيم رحلة بحرية للحصول عليها.

لم تكن البراعة تكمن في الوصفة وحدها بل في سلاسل الإمداد التي غذتها. فرحلة حتشبسوت إلى بونت، الموثقة على جدران معبد الدير البحري، عادت بأشجار مر حية بجذورها المغلفة في سلال لتُزرع في حدائق المعابد. إن الحضارة لا تنظم حملة بحرية كاملة من أجل رفاهية تستهين بها.

## لماذا لا يزال الأمر مهمّاً

إن السبب الذي يجعل صانع العطور يقرأ هذه النصوص ليس الحنين إلى الماضي. بل لأن المصريين كانوا يتعاملون مع قيود هندسية تخلصنا منها، وتلك القيود جعلتهم أكثر براعة في أمر نحن اليوم أسوأ فيه.

في غياب الكحول لحمل التركيبة، كان يجب بناء كل شيء ليتفاعل مع البشرة، في درجة حرارة الجسم، وعلى مدار ساعات. لم يكن بالإمكان تزييف البنية عبر افتتاحية متطايرة وبراقة. كان يجب أن تكون المواد نفسها جديرة بأن يعيش المرء معها، وكان يجب أن تتماسك البنية مع تفتح نوتاتها بمرور الوقت.

في دار "كِيم"، يُختبر كل عطر أولاً كزيت على البشرة، قبل تقييمه على أي ورقة تجفيف عطرية. ليس هذا مجرد لفتة احتفالية تجاه الماضي، بل هو الاختبار الأكثر صعوبة، وهو الاختبار الذي كان سيألفه تماماً أولئك الذين ابتكروا هذه الحرفة.$k$ where "slug" = $k$alchemy-of-ancient-egyptian-perfumery$k$;

update "Article" set "title_ar" = $k$الطقس المقدّس للتعطّر في مصر القديمة$k$, "category_ar" = $k$الثقافة$k$, "excerpt_ar" = $k$لم يكن العطر في مصر القديمة مجرد زينة، بل ممارسة روحية وطقسًا يوميًا للتقرّب من المقدّس.$k$, "body" = $k$An Egyptian noblewoman did not apply perfume in the morning and forget about it. She began the day with it, in a sequence of acts that was closer to prayer than to grooming, and the sequence mattered as much as the substance.

## Washing first, always

Nothing was applied to unwashed skin. The morning began with water and *natron*, a naturally occurring mix of sodium carbonate and bicarbonate collected from the dry lake beds of Wadi El Natrun, the same material used in mummification.

This was not incidental. Cleanliness was a condition of approaching anything sacred, and perfume was sacred by definition; it was made in temples, by priests, from materials owned by gods. To put it on a body that had not been prepared was to misuse it.

## The unguent cone

The image is familiar from tomb painting: guests at a banquet with a pale cone balanced on the crown of the head. Egyptologists have argued for a century about whether these were literal objects or a pictorial convention for "this person is perfumed", and the evidence now points, cautiously, to both.

Where they were physical, they were made of fat impregnated with aromatic material — the same fat-based technology that made Egyptian perfume last. Body heat softened the cone through the evening. The scent descended over the hair and shoulders continuously, for hours, rather than being applied once and left to fade.

> The design is quietly brilliant. The wearer becomes the diffuser, and the fragrance is renewed by the warmth of the person wearing it.

## Seven points

Ritual application texts and grave goods point consistently to a small number of anointing points: the crown of the head, the forehead, behind each ear, the hollow of the throat, the inside of each wrist, and the soles of the feet.

Six of these are places where blood runs close to the surface and heat lifts the scent. The seventh is the feet, which have nothing to do with diffusion and everything to do with meaning: a person who has been anointed at the feet walks on ground that has been made ready. Anointing was frequently the last act performed for the dead before burial, and it began at the feet and moved upward.

## The materials belonged to the temple

Perfume was not a consumer good. Production was a temple monopoly, the formulas were controlled, and the finest preparations were reserved for cult use — for anointing statues of the gods each morning, dressing them, and presenting offerings.

What reached private hands did so as a gift, a payment, or a privilege of rank. Jars of unguent appear in tomb inventories alongside gold and lapis, listed by name and quantity, because they were treated as treasure and accounted for as treasure.

## What survives of it

The ritual is gone. The instinct behind it is not, and it is worth naming precisely, because it is not the instinct most modern fragrance is sold on.

Egyptian perfume was not a projection of the self outward. It was a preparation of the self for something — for the day, for an obligation, for the presence of a god. It was applied deliberately, in silence, in a fixed order, and its purpose was to change the state of the person wearing it before anyone else encountered them.

That is a use for fragrance that survives any change in materials or fashion. The cone is not coming back. The two quiet minutes before the day begins are available to anyone.$k$, "body_ar" = $k$**طقوس التطيب عند النبيلات المصريات:**

لم تكن النبيلة المصرية تكتفي بوضع العطر صباحاً ثم تنسى أمره؛ بل كانت تستهل يومها بتسلسل من الأفعال أقرب إلى العبادة منه إلى التزين، حيث كانت للخطوات أولوية تضاهي أهمية المادة نفسها.

## الطهارة أولاً ودائماً

لم يكن يُوضع أي عطر على بشرة غير مغسولة. كان الصباح يبدأ بالماء وملح النطرون — وهو مزيج طبيعي من كربونات الصوديوم وبيكربونات الصوديوم المُستخرج من قيعان البحيرات الجافة في وادي النطرون، وهو ذاته المادة المستخدمة في التحنيط.

لم يكن ذلك أمراً عابراً؛ فالنظافة كانت شرطاً أساسياً للتقرب من أي أمر مقدَّس، والعطر كان مقدساً بحكم التعريف؛ فقد كان يُصنع في المعابد على أيدي الكهنة ومن مواد تملكها الآلهة. وضع العطر على جسد لم يتم إعداده كان يُعد سوء استخدام له.

## مخروط الدهن العطري

الصورة مألوفة من رسوم المقابر: ضيوف في وليمة يعتلي رؤوسهم مخروط شاحب مستقر على قمم هاماتهم. لقد اختلف علماء الآثار المصرية طوال قرن كامل حول ما إذا كانت هذه المخروطات أشياء مادية حقيقية أم مجرد تعبير تصويري يعني "هذا الشخص متعطر"، وتشير الأدلة الآن، بحذر، إلى الأمرين معاً.

حين كانت هذه المخروطات مادية، كانت تُصنع من الدهون المُتشبعة بالمواد العطرية — وهي تقنية الدهون ذاتها التي جعلت العطر المصري يدوم طويلاً. كانت حرارة الجسم تذيب المخروط ببطء طوال الأمسية؛ فينساب العطر وينزل على الشعر والأكتاف باستمرار لساعات، بدلاً من وضعه مرة واحدة ثم تركه يخفت.

> التصميم عبقري بهدوء؛ إذ يتحول مرتديه إلى ناشر للعطر، وتتجدد الرائحة باستمرار بفضل حرارة جسم صاحبه.

## النقاط السبع

تشير نصوص التطيب الطقسية ومقتنيات المقابر باستمرار إلى عدد محدود من نقاط المسح: قمة الرأس، الجبهة، خلف الأذنين، تجويف الحلق، باطن المعصمين، وباطن القدمين.

ستة من هذه المواضع تجري فيها الدورة الدموية بالقرب من السطح وتعمل حرارة الجسم على تصعيد العطر. أما النقطة السابعة فهي القدمان، اللتان لا علاقة لهما بانتشار الرائحة بل بالمعنى؛ فالشخص الذي مُسح عطراً عند قدميه يمشي على أرض مُهيأة. وغالباً ما كان المسح بالدهون آخر ما يُنفذ للمتوفى قبل الدفن، وكان يبدأ من القدمين ويتحرك صعوداً.

## المواد ملك للمعبد

لم يكن العطر سلعة استهلاكية عادية. كان الإنتاج حكراً على المعابد، وتخضع التركيبات لرقابة صارمة، وكانت أفخر المستحضرات مخصصة للعبادة — لمسح تماثيل الآلهة كل صباح، وتزيينها، وتقديم القرابين.

وما وصل إلى الأيدي الخاصة كان يصل إما كهدية، أو أجر، أو امتياز للجاه والمكانة. ولهذا تظهر جرار الدهون العطرية في قوائم ممتلكات المقابر جنباً إلى جنب مع الذهب واللازورد، مسجلة بالاسم والكمية، لأنه كان يُنظر إليها ككنوز ويُحاسب عليها ككنوز.

## ما تبقى من هذا الإرث

الطقوس ولت، لكن الغريزة الكامنة خلفها باقية، وتستحق التسمية بدقة لأنها تختلف تماماً عن الأسس التي تُباع عليها معظم العطور الحديثة.

لم يكن العطر المصري إسقاطاً للذات نحو الخارج، بل كان إعداداً للنفس لغاية ما — لليوم، للواجب، أو لحضور الإله. كان يُوضع بوعي، في صمت، ووفق ترتيب ثابت، وكان هدفه تغيير حالة مرتديه قبل أن يلتقي بأي شخص آخر.

تلك غاية لعطر تتجاوز أي تغيير في المواد أو صيحات الموضة. قد لا يعود المخروط العطري، لكن دقيقتين من الهدوء قبل أن يبدأ اليوم تظل متاحة لكل من يريدها.$k$ where "slug" = $k$sacred-ritual-of-egyptian-perfume$k$;

update "Article" set "title_ar" = $k$على خطى العود عبر طريق الحرير$k$, "category_ar" = $k$المكوّنات$k$, "excerpt" = $k$How the world's most precious aromatic wood is formed, harvested and distilled — and why it belongs underneath a fragrance, not on top of it.$k$, "excerpt_ar" = $k$كيف يتكوّن أثمن خشب عطري في العالم، وكيف يُحصد ويُقطّر — ولماذا مكانه في عمق العطر لا على سطحه.$k$, "imageAlt_ar" = $k$طريق قوافل عند الغروب، على خطى تجارة العود القديمة$k$, "body" = $k$There is no such thing as a healthy oud tree. The aromatic resin the world calls oud, or agarwood, does not exist in an unharmed *Aquilaria*. It is a wound response: the tree's answer to an infection, flooding the damaged wood with a dark, dense resin to seal it off.

## What the wood becomes

Healthy *Aquilaria* wood is pale, light and almost worthless. Where the infection takes hold, it turns from cream to caramel to near-black, and grows heavy enough to sink in water — which is why the finest grade has been called *chén xiāng*, "sinking incense", in Chinese sources for more than a thousand years.

The process cannot be rushed. A useful infection takes eight to twelve years; the pieces collectors travel for take decades. In the wild, perhaps one tree in a hundred carries any resin at all.

> Every gram of wild oud is one tree, in one place, wounded at one moment no one witnessed.

## The route

For centuries oud travelled west along the same routes as silk and spice, from the forests of South-East Asia to the courts of the Middle East and the temples of the Mediterranean. Today most of it comes from two sources: wild trees in the mountains of Laos, still harvested by families who know which slopes hold infected trees, and plantations in Cambodia, where trees are inoculated deliberately and harvested on a schedule.

Plantation oud is not worse; it is different — cleaner, more consistent, less complex. And it protects the wild forests: *Aquilaria* has been listed under CITES Appendix II since 1995, for good reason.

## Distillation and patience

The wood is soaked, ground and distilled slowly. A kilogram of good chips yields only a few millilitres of oil, and the character everyone pays for arrives late, hours into the distillation. Rushed heat makes it burnt and sharp, and no blending can undo that. Left sealed for a year or more, the oil loses its rawness and gains a rounded, resinous sweetness that cannot be manufactured.

## Using it honestly

The temptation with a material this precious is to make it shout. But oud is a base of enormous strength, and used at full power it crushes everything above it.

In KHEM's compositions it sits underneath, at a modest concentration, doing the work resin has always done in Egyptian perfumery: holding the structure together and giving the lighter materials something to rest on. You are meant to notice it late, as the reason the fragrance is still there at midnight.$k$, "body_ar" = $k$لا توجد شجرة عود سليمة. فالراتنج العطري الذي يعرفه العالم باسم العود لا يتكوّن في شجرة الأكويلاريا السليمة، بل هو ردّ فعلها على جرح وعدوى، إذ تغمر الشجرة الخشب المصاب براتنج داكن كثيف لتحميه.

## ما يصير إليه الخشب

خشب الأكويلاريا السليم فاتح وخفيف وقليل القيمة. أما حيث تتمكّن العدوى، فيتحوّل لونه من الكريمي إلى الكراميلي ثم إلى ما يقارب الأسود، ويصبح ثقيلًا حتى يغوص في الماء — ولهذا سُمّيت أجود درجاته في المصادر الصينية منذ أكثر من ألف عام «البخور الغاطس».

ولا يمكن استعجال هذه العملية؛ فالعدوى المفيدة تحتاج من ثماني إلى اثنتي عشرة سنة، أما القطع التي يسافر من أجلها الهواة فتحتاج عقودًا. وفي الغابات البرية قد تحمل شجرة واحدة من كل مئة أيّ راتنج.

> كل جرام من العود البري هو شجرة واحدة، في مكان واحد، جُرحت في لحظة لم يشهدها أحد.

## الطريق

على مدى قرون سافر العود غربًا على طرق الحرير والتوابل نفسها، من غابات جنوب شرق آسيا إلى قصور الشرق الأوسط ومعابد البحر المتوسط. واليوم يأتي معظمه من مصدرين: أشجار برية في جبال لاوس، ما زالت عائلات بعينها تعرف المنحدرات التي تخفيها، ومزارع في كمبوديا تُصاب فيها الأشجار عمدًا وتُحصد وفق جدول محدّد.

عود المزارع ليس أقل جودة، بل مختلف — أنقى وأكثر ثباتًا وأقل تعقيدًا. وهو يحمي الغابات البرية؛ فشجرة الأكويلاريا مدرجة في الملحق الثاني لاتفاقية «سايتس» منذ عام 1995، ولسبب وجيه.

## التقطير والصبر

يُنقع الخشب ويُطحن ثم يُقطّر ببطء. كيلوجرام من الرقائق الجيدة لا يعطي إلا بضعة مليلترات من الزيت، والطابع الذي يدفع الجميع ثمنه لا يظهر إلا بعد ساعات من التقطير. والحرارة المستعجلة تجعله محروقًا حادًّا لا يصلحه أي مزج. وإذا تُرك الزيت مغلقًا عامًا أو أكثر، فقد حدّته واكتسب حلاوة راتنجية مستديرة لا يمكن صنعها.

## استخدامه بصدق

الإغراء مع مادة بهذه القيمة أن تجعلها تطغى على كل شيء. لكن العود قاعدة شديدة القوة، وإذا استُخدم بكامل طاقته سحق كل ما فوقه.

في عطور كِيم يستقرّ العود في العمق، بتركيز معتدل، ويؤدّي الدور الذي أدّاه الراتنج دائمًا في العطور المصرية: يربط التركيبة ويمنح المواد الأخفّ ما ترتكز عليه. لن تلاحظه إلا متأخرًا، حين تكتشف أنه السبب في بقاء العطر حتى منتصف الليل.$k$ where "slug" = $k$following-oud-along-the-silk-road$k$;

update "Article" set "title_ar" = $k$هيروغليفية الأنف: قراءة وصفات العطور المصرية القديمة$k$, "category_ar" = $k$التراث$k$, "excerpt" = $k$The perfume formulas carved into the walls of the Temple of Edfu — what they tell us, what they cannot, and what a perfumer takes from them.$k$, "excerpt_ar" = $k$وصفات العطور المنقوشة على جدران معبد إدفو — ما تخبرنا به، وما لا تستطيع قوله، وما يتعلّمه منها صانع العطور.$k$, "imageAlt_ar" = $k$نقوش هيروغليفية في ضوء جانبي خافت$k$, "body" = $k$In the Temple of Horus at Edfu there is a small room the Egyptologists call the laboratory. Its walls are covered, floor to ceiling, in recipes: the preparation of temple oils and incense, written out step by step in hieroglyphs.

## What is written on the wall

The texts are not poems. They are working instructions — quantities, soaking times, the order in which materials are added, and how long each stage must rest before the next begins. Some preparations take weeks. Identical formulas appear in other temples hundreds of kilometres away.

> These were not local traditions. They were a standard, kept across a whole country for longer than the time that separates us from the Roman Empire.

## The identification problem

Reading the formulas is the easy part. Knowing what the words meant is harder. Many plant names have no certain modern equivalent, and a single word may cover several resins. Scholars can identify most of a typical formula with confidence; the rest includes materials that, if guessed wrongly, would change the character entirely.

An honest reconstruction says so.

## What was clearly deliberate

What survives clearly is the structure. Resins were prepared separately and patiently. Oils were infused, not simply mixed. Every stage was given time. Whatever the exact materials, the method shows a deep understanding of how a scent is built to last.

## The scent we did not reproduce

A perfumer does not take a formula from these walls. What can be taken is a set of proportions, a philosophy of structure, and a reminder that the people who wrote it expected their work to be smelled long after them. That is the part KHEM carries into every fragrance.$k$, "body_ar" = $k$في معبد حورس بإدفو غرفة صغيرة يسمّيها علماء المصريات «المعمل». جدرانها مغطّاة من الأرض حتى السقف بالوصفات: طريقة تحضير زيوت المعبد وبخوره، مكتوبة خطوة بخطوة بالهيروغليفية.

## ما هو مكتوب على الجدار

هذه النصوص ليست أشعارًا، بل تعليمات عمل: كميات، ومدد نقع، وترتيب إضافة المواد، والوقت الذي تستريح فيه كل مرحلة قبل التالية. بعض التحضيرات يستغرق أسابيع، والوصفات نفسها تظهر في معابد أخرى تبعد مئات الكيلومترات.

> لم تكن هذه تقاليد محلية، بل معيارًا ثابتًا في بلد بأكمله، لمدة أطول مما يفصلنا اليوم عن الإمبراطورية الرومانية.

## مشكلة التعرّف على المواد

قراءة الوصفات هي الجزء السهل؛ أما معرفة ما تعنيه الكلمات فأصعب. كثير من أسماء النباتات لا مقابل مؤكّدًا لها اليوم، وقد تدلّ الكلمة الواحدة على أكثر من راتنج. يستطيع الباحثون التعرّف على معظم مكوّنات الوصفة بثقة، أما الباقي فمواد لو أخطأنا في تخمينها لتغيّر طابع العطر بالكامل.

والإعادة الصادقة للوصفة تعترف بذلك.

## ما كان مقصودًا بوضوح

ما يتّضح بلا شك هو البنية: الراتنجات تُحضَّر وحدها وبصبر، والزيوت تُنقع ولا تُخلط خلطًا سريعًا، وكل مرحلة تأخذ وقتها. ومهما كانت المواد بدقّة، فالطريقة تكشف فهمًا عميقًا لكيفية بناء عطر يدوم.

## العطر الذي لم نُعِد صنعه

لا يأخذ صانع العطور وصفة من هذه الجدران، بل يأخذ نِسَبًا، وفلسفة في البناء، وتذكيرًا بأن من كتبوها توقّعوا أن تُشمّ أعمالهم بعدهم بزمن طويل. وهذا ما تحمله كِيم إلى كل عطر.$k$ where "slug" = $k$hieroglyphs-of-the-nose$k$;

update "Article" set "title_ar" = $k$داخل الأتيليه: كيف وُلد ONYX NIGHT$k$, "category_ar" = $k$الحِرفة$k$, "excerpt" = $k$Perfumer Mohamed Hassaan opens the KHEM atelier to share how our most complex fragrance took three months and more than a hundred trials to perfect.$k$, "excerpt_ar" = $k$يفتح صانع العطور محمد حسّان أبواب أتيليه كِيم ليحكي كيف احتاج أكثر عطورنا تعقيدًا إلى ثلاثة أشهر وأكثر من مئة تجربة حتى اكتمل.$k$, "imageAlt" = $k$The perfumer's workbench of raw materials inside the KHEM atelier$k$, "imageAlt_ar" = $k$طاولة صانع العطور ومواده الخام داخل أتيليه كِيم$k$, "body" = $k$The formula sheet for Onyx Night runs to four pages. The version in the bottle is trial 112. Between the first trial and that one lie three months, hundreds of blotters, and one decision, a few weeks in, to throw out the entire structure and begin again.

## The brief

The brief was a single sentence, written before any material was weighed: *the smell of a temple after the fire has gone out*.

That is not a list of notes. It is a set of conditions. Something has burned and stopped burning. There is resin in the stone, smoke in the air but no flame, and a trace of something sweet that was there before the fire and outlasted it. Every trial was judged against that sentence and nothing else.

## The first weeks, and why they were wasted

The early trials were built the obvious way: incense on top, resins in the heart, woods in the base. They smelled expensive, and several were good. They were also wrong. A room after a fire does not arrive in order — bright, then warm, then deep. The smoke is already old when you walk in, and the sweetness is there from the first second.

> We were composing a fragrance about the fire. The brief was about the silence afterwards.

Trial 38 was the last of that first generation. We cleared the bench and started again from the base.

## Building downward

The second structure was built in reverse: the base first, with nothing added above it until it could stand alone on skin for eight hours and stay interesting. It is built on oud at a low concentration, labdanum, a trace of birch tar for the cold-ash quality, and benzoin for a sweetness present from the start. A fraction of a percent too much birch tar and the whole thing smells like a fireplace.

Only then came the heart — jasmine, saffron and a rose dark enough not to brighten the composition — and a deliberately quiet top of pink pepper and elemi.

## A hundred trials is not a hundred ideas

Most trials differ from the one before by a single material at a single concentration. Eighteen consecutive trials were spent moving the saffron between 0.4% and 1.1%. Most of them smell the same to almost everyone. Two do not, and one of them is in the bottle.

A perfume is not found in a moment of inspiration. It is reached slowly, by someone willing to smell the same thing forty times and be honest about the differences.

## Knowing when to stop

Trial 112 was not obviously the last. What made it the one was a simple test: the fragrance is worn for a full day by someone who was not in the room while it was made, and at the end of the day they are asked what it reminded them of.

The answer we were waiting for was: *somewhere I've been before*.$k$, "body_ar" = $k$تمتدّ ورقة تركيبة ONYX NIGHT على أربع صفحات، والنسخة الموجودة في الزجاجة هي التجربة رقم 112. بين التجربة الأولى وهذه النسخة ثلاثة أشهر، ومئات من أوراق الاختبار، وقرار اتُّخذ بعد أسابيع قليلة بالتخلّي عن البنية كلها والبدء من جديد.

## الفكرة

كانت الفكرة جملة واحدة، كُتبت قبل وزن أي مادة: *رائحة معبد بعد أن تنطفئ النار*.

هذه ليست قائمة نفحات، بل مجموعة شروط: شيء احترق ثم انطفأ، وراتنج في الحجر، ودخان في الهواء بلا لهب، وأثر حلو كان موجودًا قبل النار وبقي بعدها. وقد قيست كل تجربة على هذه الجملة وحدها.

## الأسابيع الأولى، ولماذا ضاعت

بُنيت التجارب الأولى بالطريقة المعتادة: بخور في البداية، وراتنجات في القلب، وأخشاب في القاعدة. كانت رائحتها فاخرة، وبعضها جيد فعلًا، لكنها كانت خاطئة. فالغرفة بعد الحريق لا تصلك رائحتها بالترتيب — مشرق ثم دافئ ثم عميق — بل يكون الدخان قديمًا منذ لحظة دخولك، والحلاوة حاضرة من الثانية الأولى.

> كنا نصنع عطرًا عن النار، بينما كانت الفكرة عن الصمت الذي يليها.

كانت التجربة رقم 38 آخر ذلك الجيل الأول. أفرغنا الطاولة وبدأنا من القاعدة.

## البناء من الأسفل

بُنيت البنية الثانية بالعكس: القاعدة أولًا، دون أن نضيف فوقها شيئًا حتى استطاعت أن تبقى وحدها على البشرة ثماني ساعات وتظلّ جذّابة. قوامها عود بتركيز منخفض، ولادن، ولمسة من قطران البتولا تمنحه طابع الرماد البارد، ولبان جاوي لحلاوة حاضرة منذ البداية. وجزء بسيط من المئة زيادة في قطران البتولا يجعل الرائحة كلها كرائحة مدفأة.

بعد ذلك فقط جاء القلب — ياسمين وزعفران ووردة داكنة بما يكفي كي لا تُضيء التركيبة — ثم بداية هادئة عن قصد من الفلفل الوردي والإيلمي.

## مئة تجربة ليست مئة فكرة

معظم التجارب لا تختلف عن سابقتها إلا بمادة واحدة وتركيز واحد. خُصّصت ثماني عشرة تجربة متتالية لتحريك نسبة الزعفران بين 0.4% و1.1%. أغلبها متشابه عند معظم الناس، اثنتان فقط مختلفتان، وواحدة منهما هي التي في الزجاجة.

العطر لا يولد في لحظة إلهام، بل يُبلغ ببطء، على يد من يقبل أن يشمّ الشيء نفسه أربعين مرة ويكون صادقًا في ملاحظة الفروق.

## متى نتوقّف

لم تكن التجربة 112 هي الأخيرة بوضوح. ما جعلها الاختيار النهائي اختبار بسيط: يرتدي العطر يومًا كاملًا شخص لم يكن حاضرًا أثناء صنعه، وفي نهاية اليوم نسأله: بماذا ذكّرك؟

وكانت الإجابة التي ننتظرها: *بمكان زرته من قبل*.$k$ where "slug" = $k$inside-the-atelier-onyx-night$k$;

update "Article" set "title_ar" = $k$الزعفران: خيط كِيم الذهبي$k$, "category_ar" = $k$المكوّنات$k$, "excerpt" = $k$A gram of saffron requires 150 flowers, each picked by hand at dawn. The story of this extraordinary ingredient, from the Iranian plateau to the bottle.$k$, "excerpt_ar" = $k$يحتاج الجرام الواحد من الزعفران إلى 150 زهرة، تُقطف كلٌّ منها يدويًا عند الفجر. حكاية هذا المكوّن الاستثنائي من الهضبة الإيرانية إلى الزجاجة.$k$, "imageAlt_ar" = $k$خيوط زعفران جُمعت بعد حصاد الفجر$k$, "body" = $k$*Crocus sativus* flowers for two weeks a year. It opens before dawn and must be picked before the sun is high enough to wilt it, so the harvest happens in the dark, by hand, by people who bend to the ground thousands of times before breakfast.

Each flower gives three crimson threads. A single gram of dried saffron needs about a hundred and fifty flowers.

## Khorasan

Most of the world's saffron comes from the Khorasan plateau in north-eastern Iran, and has for as long as the trade has been recorded. The reasons are simple: hot, dry summers, cold winters, and soil that drains fast enough to keep the bulbs from rotting.

The grade that matters is *sargol* — pure red stigma, with the pale style cut away. Cheaper grades leave the style on because it adds weight; it adds nothing else.

> Saffron is among the most faked materials in the world. Safflower, turmeric and dyed corn silk are all sold as the real thing.

That is why good saffron is bought by lab report and by nose, in that order.

## Two different materials

Kitchen saffron and perfumer's saffron behave nothing alike. In food it is honeyed, floral and faintly metallic. In perfume, used at a fraction of a percent, it reads as dry leather, slightly bitter, with a warm hay-like depth.

## Where the line is

Few materials punish an overdose like saffron. Below its threshold it gives a composition a dry, glowing warmth that reads as expensive without being identifiable. Above it, it turns medicinal and harsh. In Onyx Night, eighteen consecutive trials were spent finding the exact point where saffron stopped being a note and became a quality of light.

## An old debt

Saffron is not a modern flourish in Egyptian perfumery. It appears in temple formulas and medical papyri, and it was used then as it is used now: sparingly, low in the structure, to give resin and wood a warmth they cannot create alone. The harvest still happens before dawn, by hand, exactly as it did then.$k$, "body_ar" = $k$تزهر زهرة الزعفران (Crocus sativus) أسبوعين فقط في العام. تتفتّح قبل الفجر ويجب قطفها قبل أن ترتفع الشمس فتذبل، ولهذا يجري الحصاد في الظلام، باليد، على أيدي أناس ينحنون إلى الأرض آلاف المرات قبل الإفطار.

تعطي كل زهرة ثلاثة خيوط حمراء، ويحتاج الجرام الواحد من الزعفران المجفّف إلى نحو مئة وخمسين زهرة.

## خراسان

يأتي معظم زعفران العالم من هضبة خراسان شمال شرق إيران، ومنذ أن عرف التاريخ تجارته. والسبب بسيط: صيف حار وجاف، وشتاء بارد، وتربة تصرف الماء بسرعة فلا تتعفّن الأبصال.

والدرجة الأهم هي «سرجول» — الميسم الأحمر الخالص بعد قصّ الجزء الفاتح منه. أما الدرجات الأرخص فتترك هذا الجزء لأنه يزيد الوزن، ولا يضيف شيئًا غيره.

> الزعفران من أكثر المواد غشًّا في العالم؛ فالعصفر والكركم وشعر الذرة المصبوغ كلها تُباع على أنها زعفران.

ولهذا يُشترى الزعفران الجيد بتقرير المختبر أولًا، ثم بالأنف.

## مادتان مختلفتان

زعفران المطبخ وزعفران العطور لا يتشابهان. في الطعام طعمه عسلي زهري بلمسة معدنية خفيفة، أما في العطر، وبنسبة جزء صغير من المئة، فيبدو كجلد جاف، مرّ قليلًا، بدفء يشبه القشّ.

## أين يقف الحدّ

قليل من المواد لا يحتمل الزيادة كالزعفران. تحت حدّه يمنح التركيبة دفئًا جافًا متوهّجًا يبدو فاخرًا دون أن تميّزه، وفوقه يصبح دوائيًا حادًّا. وفي ONYX NIGHT خُصّصت ثماني عشرة تجربة متتالية للعثور على النقطة التي يتوقّف فيها الزعفران عن كونه نفحة ويصبح ضوءًا.

## دين قديم

ليس الزعفران إضافة حديثة إلى العطور المصرية؛ فهو حاضر في وصفات المعابد والبرديات الطبية، وكان يُستخدم كما يُستخدم اليوم: بقدر قليل، في عمق التركيبة، ليمنح الراتنج والخشب دفئًا لا يصنعانه وحدهما. وما زال الحصاد يجري قبل الفجر، باليد، كما كان تمامًا.$k$ where "slug" = $k$saffron-the-golden-thread$k$;

update "LandingSection" set settings = jsonb_set(settings || jsonb_build_object('description', $k$Each KHEM fragrance goes through more than a hundred formulation trials over three months before it is ready. Our perfumer works quietly — revising, adjusting, layering — searching for the balance that honours both the ancient inspiration and the person who will wear it.$k$), '{copy}', coalesce(settings->'copy', '{}'::jsonb) || $k${"eyebrow_ar": "حِرفتنا", "title_ar": "دار كِيم", "description_ar": "يمرّ كل عطر من كِيم بأكثر من مئة تجربة تركيب على مدى ثلاثة أشهر قبل أن يصبح جاهزًا. يعمل صانع العطور بهدوء — يعدّل ويضبط ويضيف طبقة بعد طبقة — حتى يجد التوازن الذي يكرّم الإلهام القديم ومن سيرتدي العطر اليوم.", "ctaLabel_ar": "الحِرفة"}$k$::jsonb), "updatedAt" = now() where "key" = 'featured';
