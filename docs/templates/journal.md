# Template brief — Journal

> Story-led brand storefront for beauty, food, handmade goods and gifting.
> Template id: `journal`. Demo store: `aura` (perfume & skincare).

## Target store type
Founder brands with a point of view: independent skincare and fragrance houses, small
food producers, handmade studios, gift shops. Shoppers buy the story as much as the item.

## Layout philosophy
The storefront reads like a print magazine: an oversized typographic cover, long-form
sections between products, asymmetric compositions, pull quotes and whitespace. Products
are curated "picks" rather than an inventory grid; the page is meant to be scrolled and
read, not scanned.

## Navigation pattern
- **Minimal top bar**: centered wordmark, a menu button on the inline start, cart on the
  inline end, language text link. No category row in the bar; the bar is not sticky.
- The menu opens a **full-screen overlay** with very large serif category links, secondary
  pages, account and search in an editorial two-column layout.
- Mobile uses the same overlay; the bar stays a single centered logo row.

## Homepage composition
1. **Typographic hero**: a full-width cover statement in 56–96 px serif with a small
   kicker, one paragraph and a single underlined link. No hero photograph (or a narrow
   inline photograph beside the text at desktop).
2. **Storytelling sections**: "The story" and "How it is made" as alternating image/text
   spreads with numbered chapter labels, long line-height paragraphs and generous margins.
3. **Curated picks**: magazine-style asymmetric grid — first pick as a large feature with
   caption, then a 2-up row, then a wide banner pick; prices set quietly.
4. **Pull-quote testimonial** centered between hairline rules.
5. **Newsletter block** on tinted paper with a working inline form (client confirmation).
6. **Inline footer**: large brand statement, link columns, language, copyright.

Section keys map as: `hero` → 1, `categories` → 2 (story chapters), `featured` → 3,
`newArrivals` → additional picks row. Hidden/ordered accordingly.

## Listing layout
- Category intro block with title, one editorial paragraph and a hairline.
- **Single-column feature card** for the first product (wide 16:9 image, large type),
  then alternating 2-up rows; every second row is offset (staggered) on desktop.
- Large type, quiet prices; no badges. Sort as a text menu, search inside the header
  overlay.
- Pagination as "Earlier / Later" text links.

## Product page layout
- **Long editorial scroll**: breadcrumb, oversized title, tiny meta line, full-bleed
  image, then a story paragraph; purchase panel appears inline after the first image and
  again as a **floating buy bar** pinned to the bottom (all breakpoints on desktop as a
  floating card at the inline end; mobile as a full-width bar).
- Sections below: "The details", "How to use", "Shipping", and an **FAQ accordion**
  (`details` elements) with hairline separators.
- Related picks in the editorial 2-up style.

## Cart and checkout experience
- Cart: **full-height side sheet page** — an anchored sheet with a tinted paper header,
  numbered line items, quantities as text steppers, checkout at the foot.
- Checkout: **accordion single page** — Contact, Delivery, Payment, Review as collapsible
  sections (all open by default on desktop, one at a time on mobile), with a floating
  total bar and a single place-order action.

## Typography pairing
- Latin: **Playfair Display** headings + **Inter** body (humanist sans).
- Arabic: **Readex Pro** headings + **Noto Naskh Arabic** body; Alexandria/Amiri alternates.
- Scale: cover 56–96 px, chapter labels 11 px uppercase with wide tracking (Latin only),
  body 15–16 px with 1.8–1.9 line-height for Arabic.

## Palette (warm paper)
| Token | Value |
| --- | --- |
| bg | `#f6f2e9` warm paper |
| card | `#fbf8f1` |
| fg | `#26251f` deep ink |
| muted | `#6b665a` |
| border | `#e0d9cb` |
| primary | `#343d33` ink-olive |
| accent | `#7c4034` oxblood |
| band | `#efe9dc` |
Contrast AA enforced; oxblood used for links and small accents only.

## Radius and imagery
Soft 10 px on images and cards, but hairline rules for structure. Imagery: warm, natural
light, full-bleed and tall crops; captions in small caps under images.

## Motion personality
Literary and soft: text reveals in staggered lines (translateY 14 px, 0.8 s), scroll
progress line at the top of the page, gentle image fades, accordion 240 ms height/opacity.
A thin reading-progress bar appears under the header on product pages. No parallax.
Reduced motion removes transforms; motion off keeps static. Transform/opacity only.
