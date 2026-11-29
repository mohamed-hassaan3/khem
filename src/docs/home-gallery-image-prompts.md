# Gallery home — image prompts

Use these prompts to generate full-screen backdrops for the Gallery home style
(see `src/docs/home-page-styles.md`) so every section looks like it belongs to
the same campaign, with **your real bottle** in the picture. This file is
permanent reference and stands on its own; it does not depend on anything in
`prompts/`.

Mock that set the look: https://claude.ai/artifact/NhcxKAFYj5iMFM3Mtx1Srj

---

## 1. How to use

1. Pick the section below. Copy the **House style** block, then the section
   prompt.
2. Where a prompt says **[PRODUCT]**, attach a clean photo of the real bottle
   as a reference image and put in its name and look (e.g. *"Onyx Night: a
   black faceted flacon with a gold cap"*).
3. Generate at **16:9** (desktop) and again at **9:16** (phone) using the same
   prompt. The phone version needs the bottle in the **upper half**, because
   the copy sits at the bottom on phones.
4. Check the result against the list in §5, then upload it to Cloudinary under
   `khem/home/gallery/` and paste the URL into **Content → Home page → section
   → Backdrop photo**.

**Tools that accept a product reference:**
- **GPT Image 2.6** (Higgsfield, Basic plan or higher): attach the bottle as
  `image_references`. Use quality `high` and resolution `2k`. This is the best
  option for keeping the label and cap exact.
- **Nano Banana 2.1**: attach the bottle as `image_references`. Good at
  keeping glass and reflections accurate.
- **Seedream 5.5**: what the mock drafts were made with. It accepts references
  but changes small details more, so check the cap and label closely.
- In other tools, attach the bottle as a "product/object reference", not a
  "style reference".

**Product lock sentence.** Paste this into every prompt that uses a
reference:

> Use the attached product photo as the exact bottle: keep its shape,
> proportions, cap, glass colour, label position and label artwork unchanged.
> Do not redesign, restyle, add or remove anything on the bottle. Only the
> scene, light and reflections around it are new.

---

## 2. House style (paste first, every time)

> Luxury fragrance campaign photograph for an Egyptian perfume house. Bright,
> sunlit, modern and clean: warm golden-hour sunlight, crisp shadows, glossy
> highlights and light refractions through glass. Materials: warm sandstone,
> travertine, polished marble, brushed gold, clear water, silk. Palette: ivory
> #F7F5F0, sand #E8E1D5, champagne #E6D6A8, soft gold #D4B77A, with one
> saturated jewel accent per image (turquoise, emerald, sapphire, ruby or
> amber). High-end editorial, 35mm lens, shallow depth of field, ultra sharp
> product, realistic. No text, no extra logos, no watermarks, no people's
> faces. Wide frame with clear empty space reserved for headline text.

**What makes the house look:**
- **Light:** always warm daylight, from the side or behind. Never studio-flat,
  never neon, never moody night.
- **Colour:** mostly ivory, sand and gold, plus **one** jewel accent. Choose
  the accent from the bottle's own glass colour.
- **Egypt:** shown through sandstone, columns, courtyards, lotus and
  carvings. Keep it architectural and modern, never costume or cartoon.
- **Space:** about a third of the frame stays quiet (soft wall, floor, sky or
  water), so the headline can sit there.

**Negative prompt** (for tools that support one):
> text, letters, typography, watermark, logo, extra bottles, distorted label,
> warped glass, plastic look, people, faces, hands (unless the Craft section),
> clutter, dark moody night, neon, purple gradient, cartoon, illustration,
> oversaturated, HDR halo

---

## 3. Text space and crop

The copy sits on top of the photo, so where the product goes depends on where
the text goes.

| Section | Text on desktop | Put the product | Phone (9:16) |
|---|---|---|---|
| Hero | left third | right of centre | product in the upper half |
| Collections | bottom | middle band, upper 60% | bottles in the upper half |
| Best Sellers | right | left half | upper half |
| New Arrival | left | right of centre | upper half |
| Heritage | bottom | centre, upper 60% | upper half |
| Craft | left | right half | upper half |
| Ingredients | centre (dark text) | around the edges, centre left bright and empty | edges, centre empty |
| Journal | right | left half | upper half |

---

## 4. Section prompts

### 4.1 Hero · first screen → `/collections`
*Uses your product. One bottle, the house's signature.*

> [House style] + [Product lock] — A single [PRODUCT] standing on a block of
> warm travertine inside a bright modern Egyptian-inspired atrium with tall
> sandstone columns and gold-leaf wall panels. Golden-hour sunlight streams
> through the columns and throws shimmering caustics from the glass onto the
> stone floor. A hint of turquoise water in the far background. Bottle placed
> right of centre at eye level, with the left third of the frame open and
> softly lit for headline text.

### 4.2 Collections → `/collections`
*Uses your products. One bottle per collection (Signature, Noir, Gemstone,
Discovery), each in its own colour.*

> [House style] + [Product lock, one reference per bottle] — [PRODUCT 1],
> [PRODUCT 2], [PRODUCT 3] and [PRODUCT 4] arranged on stepped polished white
> marble plinths of different heights in a bright modern gallery with white
> walls and tall arched niches. Crisp sunlight, mirror-like reflections on the
> marble floor, each bottle's glass colour vivid and glossy. Calm symmetrical
> composition in the middle band, with the lower third of the frame quiet
> floor for text.

If the tool won't take four references, generate one bottle per plinth and
composite them, or use the best-selling three.

### 4.3 Best Sellers → `/collections`
*Uses your products. The three current best sellers.*

> [House style] + [Product lock, three references] — [PRODUCT 1], [PRODUCT 2]
> and [PRODUCT 3] standing together on rippled champagne silk, scattered with
> blush rose petals and small amber resin tears. Bright warm sunlight from the
> left, sparkling highlights on the glass and gold caps. Bottles grouped in the
> left half; the right half is soft out-of-focus silk for text.

Today's best sellers are Onyx Night, Ivory Temple and Amber. Because Onyx
Night is black glass, raise the light so it still reads against the silk.

### 4.4 New Arrival → `/new-arrival`
*Uses your product. The launch bottle; make it the freshest image on the page.*

> [House style] + [Product lock] — [PRODUCT] hovering just above a mirror-still
> pool of water in a bright modern sandstone courtyard with steps and an arched
> doorway. A few water droplets frozen mid-air around the bottle, its
> reflection in the water below, gentle sun flare from the top left. Accent
> colour taken from the bottle's glass. Bottle right of centre; the left third
> is calm water and stone for text.

Match the water and sky to the bottle. For example, Sunlit Citrine pairs
with warm amber water, and a blue or green bottle pairs with turquoise.

### 4.5 Heritage → `/heritage`
*No product needed (a gold vessel stands in). Optional: put your bottle on
the plinth.*

> [House style] — An ancient Egyptian temple hall reimagined as a bright modern
> museum: carved sandstone walls with relief carvings, massive columns, sunbeams
> from a high skylight with floating dust. In the centre, a polished gold
> perfume vessel [or: [PRODUCT] + product lock] on a slim glass plinth. Golden
> ochre, ivory and a touch of lapis blue. Subject in the upper middle; the
> lower third is lit stone floor for text.

### 4.6 Craft → `/craftsmanship`
*No product needed. Optional: the hand-blown flacon can be your bottle shape.*

> [House style] — Close-up of an artisan's hands laying thin gold leaf onto a
> hand-blown glass perfume flacon on a bright atelier workbench. A glass furnace
> glows orange, softly out of focus, in the background. Gold flakes catch the
> sunlight. Warm amber, copper and gold. Hands and flacon in the right half; the
> left half is soft workshop background for text. Hands only, no face.

### 4.7 Ingredients → `/ingredients`
*No product. Use only the real ingredients from the catalogue.*

> [House style] — Flat-lay on polished ivory stone, bright natural sunlight with
> soft shadows: Egyptian blue lotus flowers, jasmine and orange blossom, rose
> petals, frankincense and amber resin tears, oud wood chips in a stone bowl,
> saffron threads in a travertine dish. Ingredients arranged around the edges
> of the frame; the centre is clean bright stone for dark headline text. Rich
> saturated jewel colours, glossy highlights.

Keep the centre **light**. This section uses dark text, not a dark overlay.

### 4.8 Journal → `/journal`
*Optional product: a small bottle on the table, which can be yours.*

> [House style] — A calm modern boutique reading corner: an open linen-bound
> journal and a gold fountain pen on a travertine table, beside a small
> gold-capped perfume bottle [or: [PRODUCT] + product lock], white lilies in a
> stone vase, a tall window with sheer curtains and warm afternoon light.
> Ivory, sand, soft gold and a little sage green. Objects in the left half; the
> right half is soft bright room for text.

### 4.9 Quote and Newsletter
No new images. Quote reuses the Hero image and Newsletter reuses Ingredients,
both under a dark overlay. To give either its own image, use:

> [House style] — Abstract close-up of sunlight passing through amber and gold
> perfume glass, soft caustic patterns on sandstone, very shallow depth of
> field, no recognisable object, calm and even, suitable for text across the
> whole frame.

---

## 5. Checklist before uploading

- [ ] The bottle matches the real product: cap, shape, glass colour, and the
      label is not warped or rewritten.
- [ ] No stray text, fake logos or extra bottles.
- [ ] The text area is quiet (no bright highlights or busy detail behind the
      headline).
- [ ] Warm daylight with one jewel accent, consistent with the other sections.
- [ ] Desktop 16:9 at least **2560×1440**. Phone 9:16 at least **1440×2560**.
- [ ] Under ~600 KB after Cloudinary's automatic format conversion (it serves
      AVIF/WebP itself).
- [ ] Alt text written in the section's `imageAlt` field, describing the scene
      in one line.
