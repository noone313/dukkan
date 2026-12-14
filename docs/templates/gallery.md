# Template brief — Gallery

> Visual-first editorial storefront for fashion, furniture, decor and jewelry brands.
> Template id: `gallery`. Demo store: `sahara` (handmade homeware).

## Target store type
Design-led brands where photography carries the sale: furniture studios, fashion labels,
homeware ateliers, jewelry houses. Small catalogues, high image quality, browse-first
shoppers who buy on aesthetic conviction.

## Layout philosophy
The page is a gallery wall, not a catalogue. The product image is the primary interface:
large, edge-to-edge, unhurried. Chrome recedes to a thin rail so the photography owns the
viewport. Vertical rhythm is generous (96–140 px section spacing), type is quiet and
widely tracked, nothing competes with the image.

## Navigation pattern
- Desktop: slim **fixed left vertical rail** (in RTL it becomes the right rail): monogram,
  menu, search, account, cart counter, language switch stacked vertically. No top header.
- The menu opens a full-height overlay with large-serif category links and secondary links.
- Search opens a calm centered overlay with the predictive search box.
- Mobile: **bottom tab bar** (Home, Shop, Search, Cart, Account). No sticky top bar.

## Homepage composition
1. Full-viewport image hero (`~88vh`) with the brand statement set in large serif at the
   inline-start bottom, a single text link CTA, slow cinematic zoom on the image.
2. **Horizontal showcase**: scroll-snap rail of featured products, wide 4:5 cards, arrow
   controls, drag on touch, no visible scrollbar.
3. **Collection split**: alternating image / text blocks (collection name, one paragraph,
   link) built from the first two categories.
4. **Lookbook mosaic**: latest products in an asymmetric grid (one tall tile, two square
   tiles per row) with minimal overlaid labels.
5. Minimal one-row footer with the monogram, category links, language and copyright.

Section keys from the Appearance studio map as: `hero` → 1, `featured` → 2, `categories` →
3, `newArrivals` → 4. Hidden sections are skipped; order is respected.

## Listing layout
- 2 columns on tablet, 3 on desktop; extremely large images (4:5), hover swaps to the
  second product image.
- Card anatomy: image, name (small caps), price only. No badges, no add button on the
  card; the product page sells.
- Filters live in a **slide-out panel** (inline-end side) triggered by a "Filter" chip:
  categories with counts, sort links. Results count and active category shown as chips.
- Pagination: minimal text links (Previous / Page n of m / Next).

## Product page layout
- Two columns: the **left column is a vertical stack of every product image at full column
  width** (natural editorial scroll); the right column is a **sticky details panel**
  (name, price, purchase panel, delivery note, description, accordion for details).
- Clicking any image opens a full-screen **zoom lightbox** with close control and
  keyboard escape.
- Related products appear as a sparse 3-up row below, no card borders.

## Cart and checkout experience
- Cart: an editorial **slide-over-style page** — a wide panel anchored to the inline end,
  large thumbnails, quantity as text controls, sticky checkout footer inside the panel.
- The shared cart drawer still opens from the rail for quick peeks.
- Checkout: **single calm page**: three numbered sections (Contact, Delivery, Payment)
  stacked on paper, summary in a quiet card; one submit. No stepper chrome.

## Typography pairing
- Latin: **Cormorant Garamond** display (light weights, large sizes) + **Inter** body.
- Arabic: **Noto Naskh Arabic** display and body; Amiri/Readex allowed as alternates.
- Scale: display 44–72 px, section titles 22–28 px, body 14–15 px, tracking 0.14–0.3 em
  on Latin labels only (never on Arabic).

## Palette (muted, formal)
| Token | Value |
| --- | --- |
| bg | `#f4f1ec` warm stone |
| card | `#faf8f4` |
| fg | `#2b2a27` charcoal ink |
| muted | `#6f6a62` greige |
| border | `#ddd6cc` |
| primary | `#3a3936` deep charcoal |
| accent | `#96593f` muted clay |
| band | `#ece7df` |
Contrast: body and small text pass WCAG AA on bg/card; buttons compute their foreground.

## Radius and imagery
Near-square corners (2 px). Imagery: full-bleed, warm-neutral grading, no rounded pills,
no badges except a tiny "Sale" word.

## Motion personality
Slow and cinematic: 0.9–1.2 s fades with 16–24 px rise, hero scale 1.0 → 1.06 over 30 s,
parallax-free but image scale on reveal, lightbox 240 ms fade. Reduced motion collapses to
simple fades; motion off disables zoom and reveal transforms. Transform/opacity only.
