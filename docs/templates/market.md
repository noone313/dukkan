# Template brief — Market

> Dense, search-first catalogue storefront for electronics, tools, supplies and grocery.
> Template id: `market`. Demo store: `watt` (electronics & tools).

## Target store type
High-SKU retailers whose shoppers know what they want: electronics and audio, tools and
hardware, office supplies, grocery and wholesale. The job is find → compare → add, fast.

## Layout philosophy
Information density is a feature. Every screen is organised in a grid with a persistent
utility sidebar, compact cards that expose price, stock and SKU, and a sort/filter bar
that never scrolls away. Nothing decorative interrupts scanning; colour is used only to
signal state (deal, stock, active filter).

## Navigation pattern
- **Utility top strip**: phone, delivery promise, language switch, account and order
  tracking — one 28 px line.
- **Search-first main bar**: compact logo, a large search input that takes most of the
  width, account and cart with count. Search is the primary navigation gesture.
- Below the bar on desktop: a thin quick-links row (All, Deals, New) plus the categories.
- **Persistent left category sidebar** (tree with counts) on the home and listing pages;
  it collapses to a horizontal chip scroller on mobile.
- Mobile: hamburger drawer from the main bar; no bottom bar.

## Homepage composition
1. Two-column shell: category sidebar beside the main content.
2. **Hero carousel** (3 featured slides, arrows + dots, auto-rotate paused on hover) with a
   compact copy block and a promo tile pair (deals / shipping) underneath.
3. **Deal row**: horizontally scrolling cards of discounted products with struck prices.
4. **Best sellers tabs**: two tabs (Featured / New arrivals) switching the product grid
   client-side.
5. **Brand strip**: category tiles presented as logos/wordmarks in a bordered row.
6. **Recently viewed** rail (local storage) at the bottom of the main column.

Section keys map as: `hero` → 2, `featured` → 3 + 4 (featured tab), `categories` → brand
strip, `newArrivals` → 4 (new tab). Hidden/ordered accordingly.

## Listing layout
- Sticky **left filter panel**: categories with live counts (facets), sort links,
  active-filter reset. On mobile it becomes a slide-up filter sheet.
- Sticky sort bar with result count and a **grid/list toggle**.
- Cards (compact): image, name, SKU/stock line, price + struck original, discount percent,
  quick-add button, quick-view button. List mode shows a wide row with a description stub.
- Pagination: numbered compact buttons.

## Product page layout
- Breadcrumb, then a split top: image gallery (thumbs + main, zoom on hover) and a **sticky
  buy box** (price, stock, variants, quantity, add-to-cart, delivery promise).
- Below: **tabbed panel** — Overview (description), Specifications (SKU / stock / category
  table), Shipping & returns, Reviews (honest empty state: no reviews yet).
- **Comparison strip**: three related products side by side with price, SKU and stock.
- Related grid at the end using the compact card.

## Cart and checkout experience
- Cart: **full-width page with an editable data table** on desktop (product, unit price,
  qty stepper, line total, remove) and stacked cards on mobile; summary card on the side.
- Checkout: **multi-step stepper** — 1 Contact, 2 Shipping, 3 Payment, 4 Review — with a
  progress bar, back/continue controls, and a **sticky order summary** on the side. Final
  review step submits the order.

## Typography pairing
- Latin: **Manrope** everywhere (semibold headings, tabular numerals for prices).
- Arabic: **IBM Plex Sans Arabic**; Tajawal/Alexandria alternates.
- Compact scale: 13–15 px body, 18–24 px headings, 11 px meta labels; tight 4/8 px spacing
  grid; tabular numbers for all money and SKU columns.

## Palette (cool, industrial)
| Token | Value |
| --- | --- |
| bg | `#f3f5f6` cool gray |
| card | `#ffffff` |
| fg | `#1f272b` |
| muted | `#5c6a70` |
| border | `#dbe1e4` |
| primary | `#1f4f4a` deep teal |
| accent | `#8a5d28` muted amber (sparingly) |
| band | `#e9eef0` |
Contrast AA enforced; amber reserved for deals and warnings.

## Radius and imagery
4 px radius, 1 px borders everywhere, flat surfaces (no big shadows). Imagery on plain
neutral backgrounds, consistent 1:1 crops, no overlays except stock/deal chips.

## Motion personality
Crisp and functional: 160–240 ms ease-out slides, tab underline slide, quick-view pop,
number transitions without bounce. No parallax, no zoom loops. Reduced motion removes all
but opacity transitions. Transform/opacity only.
