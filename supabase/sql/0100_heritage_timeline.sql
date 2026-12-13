-- KHEM — the heritage timeline, rewritten (owner-approved 2026-12-13,
-- prompts/arabic-content-review.md "Follow-up").
--
-- Three ancient entries, then the house as it really is: founded in 2025,
-- composing since, no product on the market yet, doors opening in Egypt in
-- 2027. Dates corrected: Kyphi c. 2400 BC (Pyramid Texts), Cleopatra's
-- perfumed sails 41 BC (69 BC was her birth). Arabic years in Latin digits,
-- like every other number on the site. Same seven rows (ids unchanged).

update "TimelineEvent" set year = $k$c. 2400 BC$k$, year_ar = $k$نحو 2400 ق.م$k$, "sortOrder" = 0,
  title = $k$The Birth of Kyphi$k$, title_ar = $k$ولادة الكيفي$k$,
  description = $k$Egyptian priests compound Kyphi from sixteen sacred ingredients and burn it in the temples at sunset — one of the first complex perfumes the world ever knew.$k$,
  description_ar = $k$يمزج كهنة مصر الكيفي من ستة عشر مكوّنًا مقدّسًا، ويحرقونه في المعابد عند الغروب. إنه من أوائل العطور المركّبة التي عرفها العالم.$k$
where id = 'birth-of-kyphi';

update "TimelineEvent" set year = $k$1550 BC$k$, year_ar = $k$1550 ق.م$k$, "sortOrder" = 1,
  title = $k$Written in Papyrus$k$, title_ar = $k$وصفات البردية$k$,
  description = $k$The Ebers Papyrus records hundreds of formulas using frankincense, myrrh, cinnamon and rare resins. Perfumery becomes a written science.$k$,
  description_ar = $k$تسجّل بردية إيبرس مئات الوصفات باللبان والمُرّ والقرفة والراتنجات النادرة، فيصبح العطر علمًا مكتوبًا.$k$
where id = 'great-papyrus-formulas';

update "TimelineEvent" set year = $k$41 BC$k$, year_ar = $k$41 ق.م$k$, "sortOrder" = 2,
  title = $k$The Scented Queen$k$, title_ar = $k$الملكة المعطّرة$k$,
  description = $k$Cleopatra sails to meet Mark Antony with her sails soaked in perfume, so the shore smells her arrival before it sees her. Fragrance becomes power.$k$,
  description_ar = $k$تبحر كليوباترا للقاء مارك أنطونيو وأشرعتها مشبعة بالعطر، فيصل عبيرها إلى الشاطئ قبل أن تظهر. يصبح العطر قوة.$k$
where id = 'the-scented-queen';

update "TimelineEvent" set year = $k$2025$k$, year_ar = $k$2025 م$k$, "sortOrder" = 3,
  title = $k$KHEM Is Founded$k$, title_ar = $k$تأسيس كِيم$k$,
  description = $k$Perfumer Mohamed Hassaan founds KHEM in Cairo with one question: what would Egyptian perfume smell like if it had never stopped?$k$,
  description_ar = $k$يؤسّس صانع العطور محمد حسّان دار كِيم في القاهرة بسؤال واحد: كيف كانت ستبدو رائحة العطر المصري لو لم يتوقّف أبدًا؟$k$
where id = 'khem-is-founded';

update "TimelineEvent" set year = $k$2025$k$, year_ar = $k$2025 م$k$, "sortOrder" = 4,
  title = $k$The Atelier Begins$k$, title_ar = $k$الأتيليه يبدأ العمل$k$,
  description = $k$Natural oils arrive from Grasse, and the work begins: three months and more than a hundred trials for every fragrance. Signature, the first collection, takes shape.$k$,
  description_ar = $k$تصل الزيوت الطبيعية من غراس ويبدأ العمل: ثلاثة أشهر وأكثر من مئة تجربة لكل عطر. وتتشكّل سيجنتشر، المجموعة الأولى.$k$
where id = 'the-first-collection';

update "TimelineEvent" set year = $k$2026$k$, year_ar = $k$2026 م$k$, "sortOrder" = 5,
  title = $k$Noir & Gemstone$k$, title_ar = $k$نور والأحجار الكريمة$k$,
  description = $k$The house goes deeper. Noir explores the darker side of Egyptian heritage, and Gemstone turns six ancient stones into fragrance.$k$,
  description_ar = $k$تتعمّق الدار أكثر: مجموعة نور تستكشف الوجه الأعمق للتراث المصري، ومجموعة الأحجار الكريمة تحوّل ستة أحجار قديمة إلى عطور.$k$
where id = 'the-noir-chapter';

update "TimelineEvent" set year = $k$2027$k$, year_ar = $k$2027 م$k$, "sortOrder" = 6,
  title = $k$The Doors Open$k$, title_ar = $k$تُفتح الأبواب$k$,
  description = $k$After five thousand years, Egyptian perfume returns. The house opens its doors in Egypt, beginning with our boutique in New Cairo.$k$,
  description_ar = $k$بعد خمسة آلاف عام، يعود العطر المصري. تفتح الدار أبوابها في مصر، بدءًا من بوتيكنا في القاهرة الجديدة.$k$
where id = 'the-gemstone-chapter';
