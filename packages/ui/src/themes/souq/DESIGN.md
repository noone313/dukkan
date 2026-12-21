# Souq - design notes

Reference: "E-Commerce Website" by Joshua Okwe (Layers). Seen directly from the full-size JPG.

## What the reference does
- Chrome: two-row header. Row 1 = logo, wide search with an "All" category select, account and cart
  with tiny icon + two-line labels. Row 2 = a solid red "Shop by Category" button plus utility links
  (deals, wishlist, recently viewed, sell, help) with small icons.
- Content: white page on a very light grey band. A left filter rail (categories, deal type, price
  ranges, discount, star rating) and a dense 4-column product grid.
- Card: thin border + soft shadow, square product shot on white, 2-line title, amber stars and review
  count, bold price, struck old price + green "-50%" pill, "only 3 left" orange note, full-width red
  "Add to cart" button.
- Homepage: a lavender promo carousel (centered headline, outline pill CTA, product lineup) beside a
  tall illustration tile and a live-video tile; circular "Top Categories"; a country-tabbed product row.
- Type: one clean sans, 12-13px body, semibold headings, 16-18px bold prices. Tight, utilitarian.
- Colour: white surfaces, #f5f5f5 bands, crimson primary (~#c8102e), near-black text, green savings,
  amber stars, lavender promo. Radii 6-10px, pills for badges, full-width CTAs.

## What Souq borrows (spirit, not pixels)
- Search-first header, red category button, utility row, dense cards with real CTAs.
- Left filter rail on desktop -> bottom-sheet filter on mobile; bottom tab bar as the mobile nav.
- Warm paper surfaces (#fffdfa / #f7f0e9) instead of cold grey, brick red instead of pure crimson.
- Marketplace density, but a kid-friendly, Arabic-first rhythm: 44px touch targets, no horizontal scroll.

## What maps to the platform
- Search, categories, featured/latest products, discounts, stock hints, add-to-cart, variants, listing
  filters (category + sort), pagination, trust strip, footer. No wishlist, reviews, live video or country
  sellers: those have no backend here, so they are not shown.

## Different from the other 8 themes
- A real marketplace rail (not a boutique/editorial grid): utility header + filter sidebar + bottom tab
  bar, warm red commerce accent, price-led cards, and an options card for grid/card density.
