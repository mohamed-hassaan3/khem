-- 0118 — The photograph at the top of each house letter, editable in the admin
-- (prompts/email-banners-admin.md; Admin → Content → Emails).
--
-- One row per letter that carries a banner. The keys are fixed: the letters
-- that are deliberately quiet (cancelled, refunded, payment not completed,
-- enquiry received, bag reminder) have none and are not offered.
--
-- Seeded with the photographs the redesign shipped with
-- (`src/lib/email/banners.ts`), all switched on. The code keeps those as the
-- fallback: if this table cannot be read, every letter still goes out with its
-- default photograph — a banner can never stop an order email.
--
-- `imageUrl` is the Cloudinary original. The send rewrites it to a 1200×660
-- JPEG; some mail clients cannot show WebP or AVIF.
--
-- RLS on, no grants: read and written only by the server with the secret key.
--
-- Safe to run twice: the seed inserts only missing keys.

create table if not exists public."EmailBanner" (
  key          text primary key check (key in (
                 'order_confirmed', 'order_shipped', 'order_delivered', 'order_feedback',
                 'account_welcome', 'invitation', 'private_code', 'inner_circle_welcome'
               )),
  "imageUrl"   text not null check ("imageUrl" like 'https://res.cloudinary.com/%/image/upload/%'
                                    and char_length("imageUrl") <= 500),
  alt          text not null check (char_length(alt) between 1 and 160),
  alt_ar       text not null check (char_length(alt_ar) between 1 and 160),
  enabled      boolean not null default true,
  "updatedAt"  timestamptz not null default now(),
  "updatedBy"  text check (char_length("updatedBy") <= 200)
);

alter table public."EmailBanner" enable row level security;
revoke all on public."EmailBanner" from public, anon, authenticated;

insert into public."EmailBanner" (key, "imageUrl", alt, alt_ar) values
  ('order_confirmed',      'https://res.cloudinary.com/co1xzkhf/image/upload/hero-onyx_night.webp',
     'A bottle of KHEM Onyx Night', 'زجاجة ONYX NIGHT من كِيم'),
  ('order_shipped',        'https://res.cloudinary.com/co1xzkhf/image/upload/craftsmanship-packaging.jpg',
     'A KHEM box opened, the bottle in tissue with a wax-sealed card', 'علبة كِيم مفتوحة، والزجاجة في ورق رقيق مع بطاقة مختومة بالشمع'),
  ('order_delivered',      'https://res.cloudinary.com/co1xzkhf/image/upload/hero-ivory_temple.webp',
     'A bottle of KHEM Ivory Temple in soft light', 'زجاجة IVORY TEMPLE من كِيم في ضوء ناعم'),
  ('order_feedback',       'https://res.cloudinary.com/co1xzkhf/image/upload/ingredients-card-Frankincense.webp',
     'Frankincense resin', 'راتنج اللبان'),
  ('account_welcome',      'https://res.cloudinary.com/co1xzkhf/image/upload/Inside-the-Atelier.jpg',
     'The KHEM atelier: a perfumer weighing raw materials', 'مشغل كِيم: صانع عطور يزن المواد الخام'),
  ('invitation',           'https://res.cloudinary.com/co1xzkhf/image/upload/HERITAGE-QUOTE-BAND.webp',
     'Carved temple columns in warm light', 'أعمدة معبد منقوشة في ضوء دافئ'),
  ('private_code',         'https://res.cloudinary.com/co1xzkhf/image/upload/hero-crimson_sun.webp',
     'A bottle of KHEM Crimson Sun in warm red light', 'زجاجة CRIMSON SUN من كِيم في ضوء أحمر دافئ'),
  ('inner_circle_welcome', 'https://res.cloudinary.com/co1xzkhf/image/upload/temple-passage-sets-closing.webp',
     'A lit passage between carved temple walls', 'ممر مضاء بين جدران معبد منقوشة')
on conflict (key) do nothing;

notify pgrst, 'reload schema';
