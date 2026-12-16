-- 0113 — Return window and refund time: fourteen days → seven days
-- (owner, 2026-12-16; prompts/return-window-7-days.md).
--
-- Rewrites only the number in the two policy documents that state it:
--   return-exchange  — the return window, the email-us step, exchanges, refunds
--   terms-conditions — the Returns section
-- in English and Arabic, and dates both documents 2026-12-16. Every other word
-- is left exactly as it was.
--
-- Keep in step with `RETURN_WINDOW_DAYS` (src/lib/merchant/policy.ts), the
-- dictionaries (`product.trust.returns`), the delivered email
-- (src/lib/email/order-copy.ts) and Google Merchant Center.
--
-- Safe to run twice: the second run finds nothing to replace and the checks
-- still pass. If anything is left saying fourteen, the whole file rolls back.

update "LegalDocument"
set
  "sections"    = replace("sections"::text,    'fourteen days',   'seven days')::jsonb,
  "sections_ar" = replace("sections_ar"::text, 'أربعة عشر يومًا', 'سبعة أيام')::jsonb,
  "updatedAt"   = date '2026-12-16'
where "slug" in ('return-exchange', 'terms-conditions');

do $$
declare
  touched int;
  leftover int;
begin
  select count(*) into touched
    from "LegalDocument"
   where "slug" in ('return-exchange', 'terms-conditions')
     and "sections"::text like '%seven days%'
     and "sections_ar"::text like '%سبعة أيام%';
  if touched <> 2 then
    raise exception '0113: expected 2 policy documents to say seven days, found %', touched;
  end if;

  select count(*) into leftover
    from "LegalDocument"
   where "sections"::text ~* 'fourteen'
      or coalesce("sections_ar"::text, '') ~ '(أربعة عشر|أربع عشرة|١٤)';
  if leftover <> 0 then
    raise exception '0113: % policy document(s) still state fourteen days', leftover;
  end if;
end $$;
