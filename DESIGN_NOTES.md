# DESIGN NOTES

Source: the 19 screenshots in /reference (11 Royal Enfield, 5 Macy's) as of 2026-11-23. Hex values are read by eye from screenshots and will be tuned in Phase 1. We recreate the look with original code, placeholder images and the client-approved logo only. No RE prices, offer codes, product names or photos from the screenshots are reused.

Two RE surfaces appear in the screenshots, and the demo uses both:
- **royalenfield.com (brand site):** dark. Used for our home page hero, mega-menu and "shop by bike".
- **royalenfield.store (shop):** white body, black top bar, condensed type. Used for listing, product, cart, wishlist and search pages.

---

## 1. Colour palette

| Token | Hex | Where seen |
|---|---|---|
| `ink` | `#000000` | Shop text, Add to Bag button, selected filters |
| `bar` | `#1C1C1C` | Shop top bar, brand-site header |
| `panel` | `#2B2B2B` | Mega-menu left column |
| `panel-2` | `#3A3A3A` | Mega-menu footer strip (Find a dealer) |
| `panel-active` | `#4A4233` | Selected mega-menu row (olive-brown) |
| `paper` | `#FFFFFF` | Shop page background |
| `mist` | `#F2F2F2` | Pincode input, offer cards |
| `line` | `#E3E3E3` | Nav divider, card and accordion rules |
| `mute` | `#6B6B6B` | Struck-through MRP, filter counts |
| `re-red` | `#DA281C` (sampled from the logo) | Wordmark, KNOW MORE / EXPLORE links, active-nav underline glow |
| `sale-red` | `#E0261C` | "Sale" badge, "Only 3 left!" |
| `gold` | `#E3A21A` | "Book a test ride" text on dark (accent CTA) |
| `ok-green` | `#1E8E3E` | Delivery available (ours, not in screenshots) |

Contrast: red on white and gold on `#3A3A3A` are checked in Phase 1. Gold is used for large text only.

## 1b. Logo
Client-approved files in /BRAND_ASSETS, served from `web/public/brand/`:
- `re-logo.avif`: red wordmark, 1288x182, transparent. Used in the header, footer, mobile menu and chat panel header.
- `re-logo-white.webp`: white wordmark, 238x45. Used on photo overlays (the chat welcome banner).
- A "Gear store / Demo" label always sits beside the logo. Minimum height is 18px; no recolouring, stretching or effects.

## 2. Typography

RE uses its own fonts, which we don't have, so we use free Google Fonts that look similar (loaded through `next/font`, nothing downloaded from RE):

| Role | Font | Notes |
|---|---|---|
| Shop UI (nav, filters, names, prices, buttons) | **Barlow Condensed** 400/500/600 | Matches the store's narrow grotesque |
| Page titles ("Shirts", "All") | Barlow Condensed 700, 48-56px | Tight leading (1.0) |
| Brand-site nav and cards | **Montserrat** 500/600, 16-18px | Letter-spacing 0.02em |
| Editorial heading ("Motorcycle Categories") | **Libre Caslon Text** 400, 32px | Used sparingly |
| Hero display ("HUNT IN NEW COLOURS") | **Bebas Neue**, 64-96px, uppercase | |
| Assistant panel | Montserrat 400/600, 15px body | Readable at small sizes |

Casing: shop navigation is Title Case. CTAs on the brand site are UPPERCASE ("CONFIGURE NOW"). Colour labels are uppercase in places ("BLACK"). Prices use ₹ with 2 decimals (₹3,080.00), and MRP is struck through on the left.

## 3. Spacing and grid
- 8px base. Shop content is 1,760px max with 48-64px side gutters on desktop and 16px on phones.
- Listing page: filter column about 360px plus a 3-column grid with 20px gutters; 4 columns on wide "boots" views; 2 columns on phones.
- Brand mega-menu: left column about 460px, right side a 2-3 tile grid with 24px gaps.

## 4. Product card (shop)
1. Square-ish image (4:5) on a light grey or lifestyle photo, no border.
2. Top left: red "Sale" tag when discounted. Top right: heart (wishlist) outline.
3. Bottom right of image: round "+" quick-add button (white circle, black icon).
4. Swatch row: 10px squares, max 3, then "+N".
5. Name in Barlow Condensed 400, 16px, one line.
6. Price row: struck MRP in `mute`, then price 600, 22px.
- Hover: second image fades in. Card has no shadow.

## 5. Header and mega-menu
- **Shop header:** black bar, 72px, white wordmark at left; at right search, support, cart (with badge), account, a divider, then "Track your order" with a truck icon.
- **Shop sub-nav:** white bar, 80px, items with chevrons: New Arrivals, Men, Women, Helmets, Riding, Apparel, Collectibles, Sale. For the demo we use: Gear, Apparel, Accessories, Merch, Shop by Bike, Sale.
- **Brand-site mega-menu:** full-width dark sheet. Left list of categories with chevrons; the selected row gets the olive-brown background. Right side is image tiles with a dark gradient footer label and a chevron. A red "KNOW MORE >" sits centred under the tiles. The active top-nav item gets a red glow underline.

## 6. Footer
**Not in screenshots** (screenshot requested). Planned default: black, 4 link columns, social icons, a row for the "Demo - not a live store" note and a "fictional data" line.

## 7. Hero
A full-bleed photo or video with a dark overlay, a centred condensed headline, a circular "tick" ring graphic and a small "+" pill at the bottom. Ours: a placeholder photo, an original headline ("Gear for every road"), and an original dashed-ring SVG instead of RE's.

## 8. Product page
- Left: vertical thumbnail strip (80px). Centre: large image with prev/next round buttons.
- Right column, top to bottom:
  1. Name, a one-line claim, feature dots ("Super Fabric • High Abrasion")
  2. Price, then "Inclusive of all taxes"
  3. "Colour - BLACK" with square swatches (selected has a 1px black frame)
  4. Size pills (64x40, rounded-full) with a red "Only N left!" above low-stock sizes, and "Size Chart" at right
  5. "Service availability" pincode field (grey fill, search icon)
  6. "Offers (N)" horizontal scroller of coupon cards
  7. Heart button plus a full black pill "Add to Bag"
- Below: underlined accordion headings ("Product Details", "Product Information") with "+".
- Ours adds: bike compatibility chips, reviews summary, "Complete the kit" carousel.

## 9. Filters (listing page)
Page title plus "Clear Filters" (underlined) and "Hide Filter" at right. Then:
- Sort radios: Bestsellers, Price High-Low, Low-High, Discount, New
- Checkbox groups with counts in `mute`: Category, Gender, Size, Color (swatch plus label), Material, Price (dual slider with "₹1,000 - ₹4,000+" and "N Products found")
- "+3 more" expands a group

Ours adds: Bike model, Rider type, Rating.

---

## 10. Assistant: 10 patterns to replicate (from the Macy's references)

The panel is called **"Ask RE"** with a small "DEMO" tag. Ask me if you want another name.

1. **Header launcher button.** A pill outline "Ask RE ✦" in the header next to search, plus a floating launcher bottom-right with a one-time greeting bubble.
2. **Side panel with dimmed page.** On desktop it slides in from the right (about 720px wide) and the page behind gets a 50% dark overlay. On phones it becomes a full-screen sheet.
3. **Panel header.** Title with a ✦ mark, "Clear chat" (underlined) and minimise. Below it a one-line notice: "Demo assistant. Fictional products. Conversations aren't stored."
4. **Welcome card.** A promo banner (our image) reading "Describe the ride. We'll find the gear.", then a greeting paragraph.
5. **Starter chips.** "You can ask me things like:" followed by outlined pill chips with a "+" icon (e.g. "Gear for Ladakh in June", "Gift under ₹3,000", "Monsoon jacket for my Himalayan").
6. **Message styling.** User messages are right-aligned bubbles in warm cream (`#F5F1E6`). Assistant text has no bubble, is left-aligned, and is kept short.
7. **One clarifying question at a time.** E.g. "Gift" leads to "Who is it for, and what do they ride?", with the likely answers shown as chips.
8. **Titled product carousels.** A bold section title ("Waterproof jackets"), then a horizontal Embla carousel. Each card has image, name (2 lines, ellipsis), red sale price with "(N% off)", struck MRP, stars and count, swatch circles and "+N". Prev/next round buttons sit below. One answer can hold several titled carousels.
9. **Scroll-to-latest button.** A floating round ↓ button above the input when the user has scrolled up.
10. **Input pill plus disclaimer.** A rounded input with a red outline on focus, a "+" at left (opens the starter chips), and a round send arrow that stays grey until text is entered. A mic button is added when the browser supports voice. Under it, small grey text: "AI can make mistakes. Prices and stock come from the demo catalog."

Beyond Macy's, needed by the requirements: comparison table, bundle with total and "Add all", size guide, cart confirmation (shown only after the cart really changed), offer card, delivery result, follow-up chips after every answer, a "View" link from a card into the product page (keeps the panel open), and an error with a "Try again" chip.

---

## 11. Gaps waiting on screenshots
Footer, cart or bag, store home page, open shop dropdown, size-chart popup, lower product page (reviews), search and empty search, wishlist, all phone layouts. Macy's: closed launcher, clarifying chips, follow-up chips, no-results, comparison, card into product page, add-to-bag from chat, phone sheet. Until they arrive I use the defaults above and mark them **[assumed]** in the code comments.
