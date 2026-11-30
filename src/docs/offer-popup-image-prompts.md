# Welcome popup — image prompts

Use these prompts for the photograph at the top of the welcome popup (the
"Enter the World of KHEM" card, `src/components/marketing/OfferPopup.tsx`).
The card appears on both home styles and every editorial page, so this one
image is seen more often than almost any other on the site. It is set in
**Admin → Announcements → Popup → Photograph**.

Mock that set the layout (both styles): https://claude.ai/artifact/WsEdh2SVxV74wwbhSaP7r1

Two card styles use different photos: **style A (photo on top)** wants a
light, landscape photo (§1–4), and **style B (full photo)** wants a dark,
portrait photo (§4B).

This file is permanent reference and stands on its own; it does not depend on
anything in `prompts/`. The house style matches the home page photography in
`src/docs/home-gallery-image-prompts.md`.

---

## 1. What the frame must do

The photo sits **on top of an ivory card**, about 420px wide on a laptop and
the full card width on a phone. Its bottom quarter **fades into the ivory**,
and a round falcon seal sits on that seam, in the centre.

| Rule | Why |
|---|---|
| **Landscape, 16:10** (generate at 2560×1600) | The phone crops it to 16:9 from the centre, so keep the subject in the middle 80% |
| **Bottle centred**, its cap in the upper third, its base above the lower quarter | The seal covers the bottom centre, and the fade eats the lower quarter |
| **Bottom quarter light and calm**: pale stone, silk, mist or a soft reflection | It fades into ivory. A dark or busy bottom turns to grey smoke under the fade |
| **One bottle, one story.** No text, no extra bottles | The card's heading does the talking. The photo should read in one second at 420px |
| Warm, bright, glossy. One jewel-tone accent | Matches the home page photographs |

---

## 2. How to use

1. Copy the **House style** block, then the **Product lock** sentence, then one
   prompt from §4.
2. Attach a clean photo of the real bottle as a reference image. Write its
   name and look where the prompt says **[PRODUCT]**.
3. Generate at **16:10**, then check it against §5.
4. Upload it to Cloudinary, paste the URL into the Photograph field, and write
   the description fields (English and Arabic).

**Tools:**
- GPT Image 2.6 on Higgsfield (Basic plan or higher): attach the bottle as
  `image_references`, quality `high`, resolution `2k`.
- Nano Banana 2.1: also works with a reference.
- Seedream 5.5: works on the free plan, but check the cap and label closely.

---

## 3. Shared blocks

**House style:**

> Luxury fragrance campaign photograph for an Egyptian perfume house. Bright,
> warm, modern and clean: golden-hour sunlight, crisp soft shadows, glossy
> highlights and light refracting through glass. Palette of ivory #F7F5F0, sand
> #E8E1D5, champagne #E6D6A8 and soft gold #D4B77A, with one saturated jewel
> accent. High-end editorial still life, 50mm lens, shallow depth of field,
> ultra-sharp bottle, realistic. Landscape 16:10. The bottle is centred, with
> its base above the lower quarter. The lower quarter of the frame is a calm,
> light, uncluttered surface that can fade to ivory. No text, no extra logos,
> no watermark, no people.

**Product lock:**

> Use the attached product photo as the exact bottle: keep its shape,
> proportions, cap, glass colour, label position and label artwork unchanged.
> Do not redesign, restyle, add or remove anything on the bottle. Only the
> scene, light and reflections around it are new.

**Negative prompt** (where supported):

> text, letters, watermark, logo, extra bottles, distorted label, warped glass,
> dark bottom edge, black background, clutter at the bottom, people, hands,
> neon, purple gradient, cartoon, HDR halo, oversaturated

---

## 4. Prompts

### 4.1 The invitation (default, all year)

> [House style] + [Product lock] — [PRODUCT] standing on a low block of warm
> travertine in a bright sandstone alcove. Late sunlight from the left draws a
> long soft shadow and throws a golden caustic of light through the glass onto
> the stone. A single white Egyptian lotus lies at the base. The background is
> a softly blurred carved sandstone wall. The lower quarter is pale polished
> stone catching a faint reflection of the bottle.

### 4.2 Lotus and water (fresh, spring and summer)

> [House style] + [Product lock] — [PRODUCT] on a pale stone ledge at the edge
> of a still, shallow pool. Blue and white lotus flowers float behind it, out
> of focus, and sunlight dances across the water. Turquoise is the accent. The
> lower quarter is calm, bright water with the bottle's soft reflection.

### 4.3 Silk and gold (gifting, Ramadan, year end)

> [House style] + [Product lock] — [PRODUCT] on folds of champagne silk, with a
> few gold-leaf flakes and two small amber resin tears beside it. Warm light
> from behind makes the glass glow, with a gentle bokeh of gold lights in the
> blurred background. The lower quarter is smooth, light silk.

### 4.4 Ingredients halo (a story about materials)

> [House style] + [Product lock] — [PRODUCT] centred on ivory stone, framed in a
> loose arc by its own ingredients: saffron threads, frankincense tears, oud
> chips and orange blossom. The arc sits behind and to the sides, never in front
> of the bottle. Bright natural light from above. The lower quarter is clean
> ivory stone.

### 4.5 A dark bottle on a light set (Noir, Onyx Night, Mendesian)

Black glass disappears into dark scenes and goes grey under the fade. Light
the set instead:

> [House style] + [Product lock] — [PRODUCT], a black glass flacon with a gold
> cap, on a pale travertine plinth against a warm sand-coloured wall. Strong
> side light from the right draws a crisp gold rim along the black glass and the
> cap. Deep blue lotus petals rest at the base. The lower quarter is light
> stone. High contrast between the black bottle and the light set.

---

## 4B. Style B · Full photo (the photograph is the card)

In style B the photo fills the whole card (about 400×660 on a laptop and the
full height of a phone card), and the copy sits **on top of it**: the heading
in the upper part, the offer and the email form in the lower part. The photo's
top and bottom edges fade into the card's near-black.

| Rule | Why |
|---|---|
| **Portrait, 2:3** (generate at 1600×2400) | Matches the card. The phone keeps the centre |
| **The bottle in the middle third only**, about a third of the frame's height | The heading covers the top third and the form covers the bottom third |
| **Top third: dark, quiet and empty**, such as smoke, a shadowed wall or a night sky | Ivory heading text must read on it with no box behind it |
| **Bottom third: dark and calm**, such as a reflective black surface, water or shadow | The email field and button sit there |
| **Rich, glowing, low-key light**: the bottle lit by a warm rim light, one jewel accent | Ivory and gold type on dark, like the live Mendesian photo, which already works |

**Style B block** (use it in place of the House style block in §3; keep the
Product lock):

> Luxury fragrance campaign photograph for an Egyptian perfume house, low-key
> and glowing. Portrait 2:3. One bottle, about a third of the frame tall,
> exactly in the middle third of the frame. The top third is dark, quiet, empty
> space: soft smoke or a shadowed stone wall in deep charcoal and warm brown, no
> objects. The bottom third is a dark reflective surface with a soft reflection
> of the bottle, calm and uncluttered. A warm golden rim light outlines the
> bottle and cap. One saturated jewel accent near the bottle. Ultra-sharp,
> realistic, 85mm lens. No text, no extra logos, no watermark, no people.

### B1 · Lotus at night (the live photo's world, re-framed)

> [Style B block] + [Product lock] — [PRODUCT] on a piece of pale driftwood,
> framed low by deep blue and white Egyptian lotus flowers and two amber resin
> tears. Above it, soft charcoal smoke rises into darkness. Below, a black
> mirror surface carries its reflection.

### B2 · Temple shadow

> [Style B block] + [Product lock] — [PRODUCT] on a dark basalt block in a
> shadowed temple hall. A single shaft of golden light falls across the bottle
> from the upper left. Carved sandstone is barely visible in the darkness above.
> Below is a polished dark stone floor.

### B3 · Gold leaf and ember (gifting)

> [Style B block] + [Product lock] — [PRODUCT] on black lacquer with flakes of
> gold leaf drifting around it and a soft amber glow behind it, like embers out
> of focus. Darkness above, a glossy black reflection below. Accent: amber.

### B4 · Moonlit Nile (fresh)

> [Style B block] + [Product lock] — [PRODUCT] on a dark stone step at the edge
> of the Nile at night. Moonlight silvers the cap and turquoise light glows
> through the glass. Above is a deep blue night sky with no stars near the top
> edge. Below is still, dark water with a long reflection. Accent: turquoise.

**Style B checklist:** the bottle sits wholly in the middle third. The top and
bottom thirds are dark and empty enough for ivory text. The edges fade without
a hard line.

---

## 5. Checklist before uploading

- [ ] The bottle matches the real product: cap, shape, glass colour, and the
      label is not warped or rewritten.
- [ ] The bottle is centred, and its base sits above the lower quarter.
- [ ] The lower quarter is light and calm, so it fades cleanly into the card.
- [ ] It still reads when cropped to 16:9 from the centre (the phone crop).
- [ ] No text, no fake logos, no extra bottles.
- [ ] At least **2560×1600**. Cloudinary serves the right size and format.
- [ ] Description written in English and Arabic.
