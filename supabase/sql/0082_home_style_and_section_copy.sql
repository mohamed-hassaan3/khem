-- KHEM — the home page's style switch and its editable section wording
-- (prompts/home-page-style-switch.md).
--
-- 1. `"BoutiqueSetting"."homeStyle"`: which of the two home page designs
--    visitors see. CLASSIC is today's page and the default, so applying this
--    changes nothing on the storefront. The storefront reads the column through
--    its own one-column select (`getHomeStyle()`), and a missing column falls
--    back to CLASSIC.
--
-- 2. `"LandingSection".settings->'copy'`: each section's editable wording
--    (label, heading, intro and so on, with `_ar` twins). It lives inside the
--    existing jsonb, so it needs no column. This only adds a guard that, when
--    present, it is an object.
--
-- The hero's "Text only" choice is `settings->'showMedia'` on the hero's own
-- `"LandingSection"` row, so `"HeroSetting"` is untouched.
--
-- Additive and idempotent. The PostgREST schema cache is reloaded at the end.

alter table public."BoutiqueSetting"
  add column if not exists "homeStyle" text not null default 'CLASSIC';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'boutiquesetting_homestyle_known'
      and conrelid = 'public."BoutiqueSetting"'::regclass
  ) then
    alter table public."BoutiqueSetting"
      add constraint boutiquesetting_homestyle_known
      check ("homeStyle" in ('CLASSIC', 'EDITORIAL'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'landing_section_copy_is_object'
      and conrelid = 'public."LandingSection"'::regclass
  ) then
    alter table public."LandingSection"
      add constraint landing_section_copy_is_object
      check (
        settings->'copy' is null
        or jsonb_typeof(settings->'copy') = 'object'
      );
  end if;
end
$$;

notify pgrst, 'reload schema';
