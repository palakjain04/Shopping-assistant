# DATA: everything here is fictional

All products, prices, MRPs, ratings, reviews, stock levels, offers, coupon codes, delivery times and customer profiles in this folder are **invented for a demo**. They are not Royal Enfield products, prices, policies or offers. Motorcycle model names in `bikes.json` are used only as fitment labels; no specifications or prices are stated for them.

The storefront footer shows "Demo - not a live store".

## Files
| File | What it holds |
|---|---|
| `products.json` | 75 products in 12 categories (the source the app and tools read) |
| `bikes.json` | 14 model names, used for "shop by bike" and fitment |
| `offers.json` | 4 demo coupons |
| `sizeGuides.json` | Size charts: tops, bottoms, helmets, gloves, boots |
| `pincodes.json` | 22 demo pincodes with delivery days and COD flag (Port Blair is not deliverable, to test that path) |
| `profiles.json` | 3 sample customer personas for demo step 7 |
| `catalog_jsonlines.json` | Generated flat copy of products for the Agent Search import |

## Product fields
`id` (RE-XXX-000), `name`, `department` (Gear / Apparel / Accessories / Merch), `category`, `subcategory`, `gender` (men / women / unisex), `price`, `mrp`, `discountPct`, `rating`, `reviewCount`, `sizes`, `sizeStock` (units per size), `stock` (total), `colors`, `material`, `season` (all-season / summer / monsoon / winter), `riderType` (touring / adventure / urban / cruiser / off-road), `fitment` (universal / specific), `compatibleBikes` (bike ids, empty when universal), `certification`, `waterproof`, `isNew`, `tags`, `features`, `images`, `description`.

## How to change the data
Do not hand-edit the JSON. Edit `scripts/seed_catalog.py`, then run:
```
python scripts/seed_catalog.py
python scripts/make_placeholders.py
python scripts/build_jsonl.py
python scripts/validate_data.py
```
The last command must print `0 errors`. It also checks that every prompt in `docs/TEST_PROMPTS.md` has products to answer with, and that there are no pink boots (prompt 12 needs a no-result).

Product images are free-licence Unsplash photos (`data/photos.json`, credits in `data/PHOTO_CREDITS.md`). Client-approved photos in `BRAND_ASSETS/products/` replace them when you run `python scripts/seed_catalog.py`. The old placeholder SVGs in `web/public/products/` are no longer used by the catalog.
