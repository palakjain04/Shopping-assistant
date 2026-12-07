# December 2026 changes (RE version)

Four requests, plus what to do on Google Cloud. All of it was tested locally (results at the end). Nothing in this file has run on Google Cloud yet.

1. **Real Royal Enfield products:** an importer for the client's product export. royalenfield.store blocks automated access, so we don't scrape it.
2. **Keyword suggestions:** popular searches shown as people type.
3. **Trip kits by category:** helmets first, then jackets, pants and so on, with up to 5 options each.
4. **No more "something went wrong" after 30 minutes:** switch to our chat, 24-hour agent sessions, automatic recovery and on-device memory.

---

## 1. Real products from Royal Enfield's export

**What to ask the client for:** a product export from their store (CSV, JSON, or an Excel file saved as CSV) with one row per product, or one row per size/variant as Shopify exports do. These columns are recognised:

| We need | Column names we recognise (any one) |
|---|---|
| Name | name, title, product name |
| Category | category, product type, type, collection |
| Price (INR) | price, selling price, sale price, variant price |
| MRP | mrp, compare at price, list price, original price |
| Sizes | sizes, size, option1 value |
| Stock | stock, inventory, quantity, variant inventory qty, or size_stock as `S:3\|M:0` |
| Colours | colors, colour, option2 value |
| Description | description, body (html), details |
| Images | images, image src, image urls (several separated by `\|`) |
| Optional | gender, material, features, compatible bikes, certification, tags, rating, review count, product url |

The template, with one example row of placeholders: **`docs/RE_EXPORT_TEMPLATE.csv`**.

**How to import it:**
```bash
python3 scripts/import_re_export.py path/to/export.csv            # preview: counts per category + warnings
python3 scripts/import_re_export.py path/to/export.csv --write    # replace data/products.json with the real catalog
python3 scripts/build_jsonl.py && python3 scripts/validate_data.py
```
Add `--keep-demo` to keep the 250 fictional demo products alongside the real ones. I don't recommend this for a client demo, because made-up products would sit next to real ones.

**What the importer does and doesn't do:**
- It maps every product into our 12 categories using its category and name; anything unrecognised is listed in the preview.
- It merges Shopify variant rows into one product with sizes and stock per size, and keeps real prices, MRP and image links.
- It detects certifications (ECE 22.06, ISI, DOT, CE levels), waterproof items, women's items and bike fitment. Fitment matches full model names; "Classic" alone isn't enough, because several models share it.
- **It invents nothing.** Missing ratings stay empty and the store hides the stars ("No reviews yet"). Missing stock is set to 10 per size, and every such product is listed as a warning.
- Image links stay on Royal Enfield's own servers; `web/next.config.ts` allows those hosts automatically.

**After importing**, the automated test prompts mention demo products by name (Sahyadri, Zanskar…). I'll re-point them at real products once the export is in. Run `node scripts/check_popular_searches.mjs` to see that every popular search still finds products.

## 2. Keyword suggestions (popular searches)

- **`data/popular_searches.json`** holds the list, most searched first. It's a **starter list** (helmet, royal enfield helmet, full face helmet, riding jacket…); replace it with the real top searches from the site's analytics.
- **Chat:** when the box is empty, a row of "Popular searches" chips. While typing, a suggestion list: popular searches first, then categories, "&lt;bike&gt; accessories" and product names. Typing "rid jac" offers "riding jacket". Use Up/Down then Enter, or click.
- **Site search** (magnifier in the header): the same suggestions as a dropdown.
- The shopper's words now also rank results: "full face helmet" puts full-face helmets first, "open face helmet" open-face ones.
- `scripts/check_popular_searches.mjs` sends every popular search to the assistant and checks each gets products, or one sensible question for trip kits and gifts.

## 3. Trip kits: 4-5 options per category, helmets first

- Every kit (Ladakh/high-altitude, monsoon, city summer, first kit) now **starts with helmets**, then jackets, pants, gloves, boots, base layers, and extras like neck and face or dry bags.
- Each category is its **own row of up to 5 cards**. The first card is marked **"Our pick"**; swipe for the others. **"Add our picks"** puts the first card of each row in the bag, in the shopper's size.
- Rows fill with the best matches first (winter gloves for Ladakh), then the closest items from the same category. Off-season items are skipped: no summer mesh in a Ladakh kit, no winter gear in a city-summer kit. A product never appears in two rows.
- With the 250 demo products most rows fill to 5 options.
- The same logic is in the Python tool (`functions/logic.py`), so the real agent returns identical kits. **Redeploy the functions** (section 5).

## 4. No more "something went wrong" after 30 minutes, and memory

**Why it happened:** Google's agent keeps a conversation (a "session") for **30 minutes after the last message** by default. After that, Google's Conversational Messenger widget fails on the next message instead of quietly starting over.

**Billing isn't time-based.** Conversational Agents charges **per request (per message)**, not per minute, and a session staying open costs nothing extra. So the fix isn't a different plan; it's handling sessions properly:

- **Switch the live site to our chat** (section 5). Our chat:
  - asks Google for **24-hour sessions** (the maximum Google allows; set with `SESSION_TTL_HOURS`, default 24);
  - **retries once** on a failed call, then answers from the built-in assistant rather than showing an error.
- **Memory layer, on the shopper's device:**
  - The conversation, remembered details (bike, size, shoe size, budget, fit) and recently shown products are saved in the shopper's browser for **30 days**.
  - When they come back, earlier messages appear under an "Earlier conversation · date" divider.
  - Every message also sends those remembered details to the agent (Google's `endUserMetadata` field), so it remembers even after a Google session has ended.
  - The chat notice says "Your chat is saved on this device only (30 days); Clear chat deletes it."
  - Nothing is stored on a server, so no new cloud service or cost.

## 4b. Product and page photos

royalenfield.store blocks automated access, and the project rules forbid downloading RE images or making fake RE product photos. So:

- Every product now has real photos: free-licence Unsplash photos (the same vetted set as the Northline version), chosen to match the category. They are listed in `data/photos.json`; credits are in `data/PHOTO_CREDITS.md` and the footer.
- The hero, category tiles, offer banner, rider story, menu images and chat banner use photos too (`web/lib/art.ts`). The RE logo, red and black theme are unchanged. Bike silhouettes stay as artwork.
- **Client photos win:** put approved photos in `BRAND_ASSETS/products/` named `<product-id>-1.jpg`, `-2.jpg` (see the README there) and run `python scripts/seed_catalog.py`. They are copied to `web/public/catalog/` and replace the stock photo for that product.
- A real RE export (section 1) brings its own image URLs; those are used as-is.
- Chats saved on a shopper's device show the catalog's current photo, not the one saved with the message.
- Some stock photos show a helmet or bag of another make. Swap the key in `data/photos.json` if the client minds.

## 4c. The assistant understands the shopper (no sample profiles)

- **Sample customer profiles removed** from the chat ("Shop as Arjun / Meera / Kabir"). `data/profiles.json` stays only as test data.
- **Products in the first reply, every time.** Trip and kit requests no longer ask "which bike, size, fit?" first. The kit appears straight away (men's and unisex fit, all sizes), with one-tap chips to tailor it: "I ride a Himalayan 450", "My size is L", "Women's fit". Tapping one rebuilds the same kit.
- **Understands situations, not just keywords:** "spiti next week", "mujhe ladakh jaana hai", "rain mein office jaata hoon", "daily office commute", "just got a Hunter 350", "first bike", "my wife needs a monsoon kit" (women's fit for that kit only), "jacket for my Ladakh trip" (warm jackets, not a whole kit), "best helmet" (top-rated first), "I ride a Classic 350" (gear for that bike, a full row).
- Says plainly when a fit or size leaves a kit row empty, instead of silently dropping it.
- **Suggested questions rewritten** around what riders search and ask most: "Full-face helmet under ₹5,000", "Going to Ladakh in June, what do I need?", "Waterproof jacket for my monsoon commute", "Just got a Hunter 350, what gear should I buy?", "Accessories for my Himalayan 450", "Gift for a rider under ₹3,000". The welcome text says the same thing: describe it in your own words, see gear straight away.
- The agent's playbook (`agent/playbook.md`) has the same rules for the live Google agent: show products first, the situation-to-kit mapping, women's fit for relatives, price and "best" words, follow-ups keep earlier filters.
- Tests: every suggested question and 9 everyday phrasings must return products in the first reply with no question before them (`scripts/run_test_prompts.mjs`, #19).

## 4d. 250 products with photos

- The catalog grew from 75 to **250 demo products**, all with photos. The original 75 are unchanged; 175 were added by `scripts/catalog_extended.py` (the same generator as the Northline version), helmets first because they are the most searched.
- Per category: bike accessories 40, helmets 33, riding jackets 30, gloves 23, tees 21, luggage 20, riding pants 17, boots 17, protection 16, hoodies 12, merchandise 11, caps 10.
- New products use invented series names (Nilgiri, Malabar, Kumaon...) or the bike they fit ("Himalayan 450 Tank Bag"). They are fictional and labelled demo, like the first 75. Each gets two free-licence photos of its type of item (144 different photos across the catalog).
- Real RE products can't be taken from royalenfield.store (it blocks automated access). When the client's export arrives, `scripts/import_re_export.py --write` replaces all 250.

## 5. What to do on Google Cloud (in this order)

1. **Pull the latest code** in Cloud Shell: `git pull`, then `source scripts/env.sh`.
2. **Redeploy the tool functions** (kits changed): `bash functions/deploy_all.sh`, then `bash functions/smoke_test.sh` (expect 9 passed).
3. **Update the agent's playbook:** paste the new instructions from `agent/playbook.md`. Changed: trip kits (no question first; details rebuild the kit), "show products first", "understand the situation", and remembered details. Replace the whole Instructions text so nothing old stays.
4. **Deploy our chat and store:**
   ```bash
   ACCESS_CODE=pick-a-code bash scripts/deploy_shop.sh
   ```
   This prints the public URL. Use that URL for demos from now on.
5. **Retire the Messenger page:** remove the `<df-messenger>` snippet from wherever you embedded it. Optionally switch off **Agent > Integrations > Conversational Messenger** so the old widget can't be used.
5b. **Data (250 products and photos):** upload `data/catalog_jsonlines.json` to the bucket and re-import it into the data store with **Full**, then redeploy the functions (step 2) and the shop (step 4). For the live version, follow `RE_updated_data.md` (the data store update is its step 3).
6. **Test** on the live URL: `BASE=<url> ACCESS_CODE=pick-a-code node scripts/run_test_prompts.mjs`. Also leave the chat open for more than 30 minutes, send another message, and check it still answers and remembers your bike.
7. **When the RE export arrives:** import it (section 1), then upload `data/catalog_jsonlines.json` to the bucket and **re-import it into the data store** (Import, then **Full** so old items are replaced). Then redeploy the functions (step 2) and the shop (step 4).

## Files changed

| File | Change |
|---|---|
| `CLAUDE.md` | Committed rules restored, plus a note with today's decisions. The Messenger-stack version that appeared in this folder is kept as `docs/CLAUDE_messenger_version.md`. |
| `web/lib/recommend.ts`, `functions/logic.py` | Kits: helmets first, up to 5 options per category, fill rules, off-season filter, no repeats. |
| `web/lib/assistant/protocol.ts` | New `kit` block. |
| `web/components/assistant/blocks.tsx` | Kit block UI (numbered category rows, "Our pick", "Add our picks"). |
| `web/lib/assistant/mock/respond.ts`, `web/lib/assistant/mock/nlu.ts` | Kits in the mock; ranking by the shopper's words; "monsoon riding gear" starts the monsoon kit; "luggage items" wording; ₹40,000 kit chip. |
| `web/lib/assistant/dialogflow/translate.ts` | Builds the kit block from the agent's tool results (ids and prices checked against the catalog). |
| `web/lib/assistant/dialogflow/client.ts` | 24-hour sessions, one retry, remembered details sent as end-user metadata. |
| `web/lib/assistant/dialogflow/fake.ts` | Local stand-in agent reports session length and memory (for tests). |
| `data/popular_searches.json` (new), `web/lib/suggest.ts` (new), `web/components/SuggestList.tsx` (new) | Popular searches and suggestions. |
| `web/components/assistant/Assistant.tsx` | Suggestions in the chat box; "Earlier conversation" dividers. |
| `web/components/layout/Header.tsx` | Suggestions in site search. |
| `web/stores/assistant.ts` | Memory saved on the device (localStorage, 30 days, last 60 messages). |
| `web/lib/assistant/prompts.ts` | New chat notice about memory. |
| `web/components/shop/bits.tsx`, `web/lib/assistant/blocks.ts`, `web/app/product/[id]/page.tsx` | Ratings hidden when a product has no reviews. |
| `web/next.config.ts` | Allows image hosts found in the catalog. |
| `scripts/import_re_export.py` (new), `docs/RE_EXPORT_TEMPLATE.csv` (new), `scripts/samples/*` (new) | Importer, template and two sample exports used to test it. |
| `scripts/validate_data.py` | Accepts real catalogs (60-2000 products, https image links); for a real export, missing test coverage is a warning, not an error. |
| `scripts/run_test_prompts.mjs`, `scripts/test_dialogflow_path.mjs`, `scripts/check_tool_parity.mjs`, `functions/tests/test_functions.py` | Tests for kits, memory and 24h sessions; kit budget test moved to ₹40,000. |
| `scripts/check_popular_searches.mjs` (new) | Checks every popular search gets an answer. |
| `agent/playbook.md` | Kit and memory instructions. |
| `data/photos.json`, `data/PHOTO_CREDITS.md` (new) | free-licence photo list, product-to-photo mapping, credits |
| `scripts/seed_catalog.py` | uses the photos; client photos from `BRAND_ASSETS/products/` win |
| `data/products.json`, `data/catalog_jsonlines.json` | regenerated: only `images` changed |
| `web/lib/art.ts` (new) | page photos and footer credit |
| `web/app/page.tsx`, `web/components/layout/Header.tsx`, `web/components/layout/Footer.tsx`, `web/components/assistant/Assistant.tsx` | photos instead of placeholder art; footer credit |
| `web/components/assistant/blocks.tsx` | chat cards use the catalog's current photo |
| `BRAND_ASSETS/products/README.md` (new) | how to add client photos |
| `scripts/catalog_extended.py` (new), `scripts/seed_catalog.py` | 175 more demo products with photos (250 in total) |
| `web/lib/assistant/prompts.ts` | new suggested questions, welcome text, "show products first" and "understand the shopper" rules |
| `web/lib/assistant/mock/nlu.ts`, `web/lib/assistant/mock/respond.ts` | situation understanding, kit shown straight away and rebuilt from details, profiles removed |
| `web/components/assistant/Assistant.tsx` | sample profile chips removed |
| `agent/playbook.md` | same rules for the live agent |
| `scripts/run_test_prompts.mjs` | #8 updated, #19 added |
| `docs/DEMO_SCRIPT.md`, `docs/RUN_LOCALLY.md` | profile step replaced |

## Tested (locally, mock mode unless stated)

| Check | Result |
|---|---|
| Chat test prompts | 320/320 checks passed (`docs/test-runs/2026-12-07-mock.txt`) |
| Popular searches | 24/24 answered |
| Python vs TypeScript tools | 39/39 identical |
| Python functions | 29/29 |
| Agent path with the local stand-in agent (24h session, memory, kit from tool results, fallback) | 23/23 |
| Importer on a Shopify-style and a simple sample export; full import into `data/` and back | correct; 0 errors |
| Data checks, lint, type check, production build | pass (250 products: 1,264/1,264 chat checks) |
| Browser | kit rows, "Our pick", popular chips, typed suggestions in chat and site search (keyboard too), memory surviving a page reload |
