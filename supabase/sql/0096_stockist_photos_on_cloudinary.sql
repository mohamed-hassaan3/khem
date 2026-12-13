-- KHEM — the two boutique photographs move from Unsplash to the house's own
-- Cloudinary (2026-12-13, owner's request: every Unsplash image on the site is
-- now a copy the house hosts). Same photographs, same 1200×800 centre crop the
-- Unsplash URLs asked for. The code constants moved in the same commit.
-- Idempotent: each row is touched only while it still points at Unsplash.
update public."Stockist"
   set "imageUrl" = 'https://res.cloudinary.com/co1xzkhf/image/upload/c_fill,g_center,w_1200,h_800/v1797161659/stockist-1.webp'
 where id = 'dubai-boutique'
   and "imageUrl" like 'https://images.unsplash.com/photo-1709666414115-47ecd5143293%';

update public."Stockist"
   set "imageUrl" = 'https://res.cloudinary.com/co1xzkhf/image/upload/c_fill,g_center,w_1200,h_800/v1797161680/stockist-2.webp'
 where id = 'cairo-flagship'
   and "imageUrl" like 'https://images.unsplash.com/photo-1747696766706-5485b39bf358%';
