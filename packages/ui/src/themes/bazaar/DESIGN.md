# Bazaar - design notes

Reference: "Marketplace Website - Tokosmile" by Ali Husni (Layers). Seen directly from the full-size JPG.

## What the reference does
- Chrome: a thin navy utility bar (app download, promos, help, language) over a navy header:
  logo, delivery location, category select + wide search with a teal submit, then icons
  (notifications, cart, avatar). A category chip row follows on the home screen.
- Shop: teal breadcrumbs, then a product layout: big image + thumbnail strip on one side and a
  sticky buy card on the other. The card opens with a two-tone teal promo band ("25% OFF"),
  selected size, qty stepper, stock, total, filled teal "Buy Now", outlined "Add to Bag", and two
  small links (chat seller / share).
- Product details: title, amber stars + review and sold counts, square size chips (selected =
  teal fill), About/Reviews tabs, spec grid (brand, colour, category, material, condition, weight),
  bullet description, shipping info, seller card with avatar and an outlined "Visit store" button,
  then a review summary (4.9 + green distribution bars + review photos).
- Home: fashion hero image, floating white panels (bill payment with tabs, product carousels with
  "See more", coloured category tiles in green/blue/purple/teal), and card rows.
- Card: white rounded tile, grey image box, name, bold price, amber stars + count, and a pink
  stock/progress bar. Colour: navy, white, teal-green (#0f9d8a), grey #f4f5f7, amber stars.
  Radii 8-12px, soft shadows, compact sans type.

## What Bazaar borrows (spirit, not pixels)
- Navy chrome with a teal single accent, wide search, breadcrumb-led product page, sticky buy
  card with a promo band, square variant chips (from the shared purchase panel), spec grid,
  store card, coloured category tiles and a low-stock bar on cards.
- No Tokosmile logo/name/photos; the merchant's own brand and products fill it.

## What maps to the platform
- Search, categories, featured/latest, discounts, stock, add-to-cart, variants, listing filters
  (category + sort), pagination, delivery info, footer. Reviews, ratings, seller chat, bill
  payments and the promo countdown have no backend here, so they are not shown.

## Different from the other 10 themes
- Teal marketplace with navy chrome and a sticky deal card - distinct from Souq (red/warm,
  bottom tab bar) and Oasis (green/white, hairline table).
