-- 0116 — Privacy Policy: the saved shopping bag (owner, 2026-12-17;
-- prompts/payment-and-bag-reminders.md, part 2).
--
-- 0115 keeps a copy of a signed-in customer's bag on our servers, for the one
-- reminder a customer who agreed to news and offers can receive. The policy
-- says so, EN and AR alike, in the two places a reader would look:
--   · "What We Collect"     — one item appended to the list;
--   · "How Long We Keep It" — one row appended to the table;
--   · "updatedAt" → 2026-12-17.
--
-- Additive and guarded, so it never overwrites an editor's work: it appends to
-- the existing list and table rather than replacing the document, only when
-- both sections still have the shape the admin editor writes (a list block and
-- a table block), and only once — a second run finds the text already there and
-- changes nothing. If the shape differs, nothing changes and a NOTICE says to
-- add the two lines in /admin → legal pages instead.
--
-- Data only, no schema change.

do $migration$
declare
  item_en text := 'Your shopping bag — if you are signed in, we keep a copy of what is in it. If you have agreed to news and offers, we use it to remind you once when you leave something behind.';
  item_ar text := 'حقيبة التسوّق — إذا كنت مسجّل الدخول، نحتفظ بنسخة مما فيها. وإن وافقت على تلقّي الأخبار والعروض، نستخدمها لنذكّرك مرة واحدة إن تركت فيها شيئًا.';
  row_en  jsonb := jsonb_build_array('Saved shopping bag', 'Until you empty it or close your account');
  row_ar  jsonb := jsonb_build_array('حقيبة التسوّق المحفوظة', 'حتى تُفرغها أو تُغلق حسابك');
  doc     record;
  shaped  boolean;
begin
  select sections, sections_ar into doc
    from public."LegalDocument" where slug = 'privacy-policy';

  if not found then
    raise notice 'privacy-policy: missing — NOT changed.';
    return;
  end if;

  if doc.sections::text like '%Saved shopping bag%' then
    raise notice 'privacy-policy: already applied — nothing to do.';
    return;
  end if;

  select bool_and(ok) into shaped from (
    select exists (
             select 1 from jsonb_array_elements(doc.sections) s
              where s->>'id' = 'what-we-collect' and s#>>'{blocks,1,kind}' = 'list')
       and exists (
             select 1 from jsonb_array_elements(doc.sections) s
              where s->>'id' = 'how-long-we-keep-it' and s#>>'{blocks,0,kind}' = 'table')
       and exists (
             select 1 from jsonb_array_elements(doc.sections_ar) s
              where s->>'id' = 'what-we-collect' and s#>>'{blocks,1,kind}' = 'list')
       and exists (
             select 1 from jsonb_array_elements(doc.sections_ar) s
              where s->>'id' = 'how-long-we-keep-it' and s#>>'{blocks,0,kind}' = 'table') as ok
  ) t;

  if not shaped then
    raise notice 'privacy-policy: sections edited into a different shape — NOT changed. Add the two lines in /admin → legal pages.';
    return;
  end if;

  update public."LegalDocument"
     set sections = (
           select jsonb_agg(
                    case s->>'id'
                      when 'what-we-collect'
                        then jsonb_set(s, '{blocks,1,items}', (s#>'{blocks,1,items}') || to_jsonb(item_en))
                      when 'how-long-we-keep-it'
                        then jsonb_set(s, '{blocks,0,table,rows}', (s#>'{blocks,0,table,rows}') || jsonb_build_array(row_en))
                      else s
                    end
                    order by ord)
             from jsonb_array_elements(doc.sections) with ordinality as t(s, ord)
         ),
         sections_ar = (
           select jsonb_agg(
                    case s->>'id'
                      when 'what-we-collect'
                        then jsonb_set(s, '{blocks,1,items}', (s#>'{blocks,1,items}') || to_jsonb(item_ar))
                      when 'how-long-we-keep-it'
                        then jsonb_set(s, '{blocks,0,table,rows}', (s#>'{blocks,0,table,rows}') || jsonb_build_array(row_ar))
                      else s
                    end
                    order by ord)
             from jsonb_array_elements(doc.sections_ar) with ordinality as t(s, ord)
         ),
         "updatedAt" = date '2026-12-17'
   where slug = 'privacy-policy';

  raise notice 'privacy-policy: saved shopping bag added (EN + AR).';
end
$migration$;
