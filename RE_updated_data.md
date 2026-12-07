# RE assistant: what changed and how to update the live version

For the RE demo that is already deployed on Google Cloud. This covers only the changes made since then (December 2026).
The full detail is in `docs/CHANGES_2026-12.md`.

**Already live (your setup today):** the tool functions, the Agent Search data store, and the Conversational Agents agent, shown to shoppers through Google's Conversational Messenger widget.

**After this update:** the same functions (new version), the same data store and the same agent (new instructions), shown through **our own store and chat** on Cloud Run (service `shop`).

---

## Part 1. What has been updated

### 1. Our own chat replaces Google's Messenger widget
- The live site moves to our store and chat panel on Cloud Run. Messenger stopped working after Google's 30-minute session limit ("something went wrong"), and it can't show kit rows, typing suggestions or memory.
- **No more 30-minute failures.** Agent sessions now last 24 hours. If a call still fails, the chat retries once, then answers with the built-in backup assistant instead of an error.
- **Billing:** Google charges per message (per request), not per minute, so long chats don't cost more for being long.

### 2. Memory of earlier chats
- The chat is saved on the shopper's own device for 30 days (browser storage, nothing on a server). "Clear chat" deletes it.
- Each message also sends what the shopper told us before (bike, jacket size, shoe size, budget, fit, recently shown products, earlier questions), so the agent remembers them even in a new session.
- Earlier visits are marked in the chat with a date divider.

### 3. Popular searches (keywords such as "helmet")
- The list lives in `data/popular_searches.json`, most searched first: helmet, royal enfield helmet, full face helmet, riding jacket, riding gloves and 19 more. This is a starter list; replace it with the real top searches when the client sends them.
- **In the chat:** tapping the empty box shows them as chips. While typing, suggestions appear under the box ("hel" shows helmet, royal enfield helmet, full face helmet, open face helmet...).
- **In the site search bar** at the top: the same suggestions while typing, with arrow keys and Enter.

### 4. Trip kits by category, helmets first
- A trip or kit ("Going to Ladakh in June") shows one row per category, in order: helmets, jackets, pants, gloves, boots, base layers, neck & face, dry bags.
- Each row has up to 5 options. The first card is marked "Our pick", and "Add our picks" adds all the picks to the bag.

### 5. The assistant understands the shopper
- **Products in the first reply, every time.** It no longer asks "which bike, size, fit?" before showing a kit. The kit appears straight away, with one-tap buttons to tailor it ("I ride a Himalayan 450", "My size is L", "Women's fit"), and tapping one rebuilds the same kit.
- **Understands situations:** "spiti next week", "mujhe ladakh jaana hai", "rain mein office jaata hoon", "daily office commute", "just got a Hunter 350", "first bike", "my wife needs a monsoon kit", "jacket for my Ladakh trip", "best helmet", "I ride a Classic 350".
- Says plainly when a size or fit leaves a kit row empty.
- **Sample customer profiles removed** ("Shop as Arjun / Meera / Kabir").
- **New suggested questions:** Full-face helmet under ₹5,000 · Going to Ladakh in June, what do I need? · Waterproof jacket for my monsoon commute · Just got a Hunter 350, what gear should I buy? · Accessories for my Himalayan 450 · Gift for a rider under ₹3,000.

### 6. Real photos
- Every product, plus the hero, category tiles, banners, menu images and chat banner, now uses free-licence Unsplash photos instead of placeholder drawings. The RE logo and red and black look are unchanged. Credits are in `data/PHOTO_CREDITS.md` and the footer.
- Client-approved photos placed in `BRAND_ASSETS/products/` (named `RE-HLM-001-1.jpg` and so on) replace the stock photos. See the README in that folder.

### 7. 250 products with photos
- The catalog grew from 75 to **250 demo products**, every one with photos. Helmets went from 8 to 33.
- Per category: bike accessories 40, helmets 33, riding jackets 30, gloves 23, tees 21, luggage 20, riding pants 17, boots 17, protection 16, hoodies 12, merchandise 11, caps 10.
- The first 75 are unchanged. The 175 new ones use invented series names (Nilgiri, Malabar, Kumaon...) or the bike they fit ("Himalayan 450 Tank Bag"); like the first 75 they are fictional and labelled demo.
- Real RE products can't be taken from royalenfield.store (it blocks automated access). When the client's export arrives, it replaces all 250 (see "Later" below).

### 8. Ready for the client's real products
- `scripts/import_re_export.py` turns the client's product export (CSV or JSON, Shopify-style too) into the catalog. Not used yet: we are waiting for the export.
- Products without reviews show "No reviews yet" instead of made-up stars.

### What changed in the data, and how it reaches the live site

| Data file | What changed | Reaches the live site through |
|---|---|---|
| `data/products.json` | 250 products instead of 75. The first 75 keep their names, prices and stock, with photos instead of placeholders; 175 are new. | Step 3 (the functions carry a copy) and step 5 (the store carries a copy) |
| `data/catalog_jsonlines.json` | Rebuilt from products.json: 250 rows | Step 7 (search index) |
| `data/popular_searches.json` | New: the keyword list | Step 5 |
| `data/photos.json`, `data/PHOTO_CREDITS.md` | New: photo list and credits | Step 5 (page photos); the credits file is just a record |

The data in the repo is never read from GitHub directly: each step copies it into the part it updates.

### What this means on Google Cloud

| Part | Changed? | What you do |
|---|---|---|
| Tool functions (4) | Yes: kit options, the 250-product catalog they carry | Redeploy (step 3) |
| Agent instructions (playbook) | Yes | Paste the new text (step 4) |
| Agent tools (OpenAPI and function tools) | No | Nothing |
| Agent Search data store | Yes: 250 products instead of 75 | Re-import with **Full** (step 7), required |
| Store and chat (`shop` on Cloud Run) | New, replaces Messenger | Deploy (step 5) |
| Messenger widget | Retired | Remove it (step 6) |
| Service account, roles, APIs | No | Nothing (`shop` runs as `re-assistant-sa`, which already has `roles/dialogflow.client`) |

---

## Part 2. Step by step

Do these in order. Steps 2-7 are in **Cloud Shell** on the machine with GCP access, inside the project folder.

### Step 0. Get the new code onto GitHub (this machine)
The changes are commits on this machine that are not on GitHub yet:
- `f2211d9` kits, popular searches, 24h sessions and memory, export importer
- `69f86b7` real photos, client photo folder
- `6f3e0ab` products first, no sample profiles, new suggested questions
- then this guide (`RE_updated_data.md`)

Push them to `palakjain04/Shopping-assistant` (private), or ask Claude to push them:
```bash
git push origin main
```

### Step 1. Note what is live now (2 minutes)
So you can compare and roll back if needed:
- Console -> **Cloud Run functions**: note the time of the last deploy of `get_product`.
- Console -> **Conversational Agents** -> your agent -> **Playbooks** -> open the playbook -> copy the Instructions text into a text file as a backup.

### Step 2. Pull the code and set the variables
```bash
cd ~/re-shopping-assistant        # or wherever you cloned it
git pull
git log --oneline -5              # must list 6f3e0ab and the RE_updated_data.md commit
ls RE_updated_data.md             # this file must be there
source scripts/env.sh
echo $PROJECT_ID $REGION $CATALOG $AGENT_ID
```
Every value must print. `scripts/env.sh` didn't change, so your filled-in values stay. If `git pull` complains about local changes in `env.sh`, run `git stash`, `git pull`, `git stash pop`.

### Step 3. Redeploy the tool functions
```bash
bash functions/deploy_all.sh       # all four, about 2-3 min each
bash functions/smoke_test.sh
```
Expected: `9 passed, 0 failed`. The functions carry the catalog with the new photos and return up to 5 options per kit row.

### Step 4. Update the agent's instructions
1. Open `agent/playbook.md` (in Cloud Shell: `cloudshell edit agent/playbook.md`, or read it on GitHub).
2. Console -> **Conversational Agents** -> your agent -> **Playbooks** -> **RE Gear Guide**.
3. Replace the whole **Goal** with the text under "## Goal", and the whole **Instructions** with everything under "## Instructions" (down to the CHIPS line). Replace all of it so no old rule, like "ask ONE question before the kit", stays behind.
4. Leave **Examples** and **Tools** as they are. **Save**.
5. Check in the simulator (the **Toggle simulator** button), each in a new conversation:
   - `Going to Ladakh in June, what do I need?` -> calls `get_product` with `mode: bundle` straight away, with no question first.
   - then `My size is L` -> calls the bundle again with `size: L`.
   - `just got a Hunter 350, what gear should I buy?` -> a starter kit, not "we don't sell bikes".
   - `I want to buy a new bike` -> politely redirected.

### Step 5. Deploy our store and chat (`shop`)
```bash
ACCESS_CODE=pick-a-code bash scripts/deploy_shop.sh
```
- Choose your own access code; shoppers enter it once per browser session. Don't put it on GitHub.
- The first build takes about 5-8 minutes. At the end it prints the URL: **use this URL for demos from now on**.
- If you already deployed `shop` before, the same command updates it in place (same URL).
- Demo day: add `MIN_INSTANCES=1` in front of the command so the first message isn't slow.

### Step 6. Retire the Messenger widget
1. Remove the `<df-messenger ...>` snippet from the page where you embedded it.
2. Optional: Console -> your agent -> **Integrations** -> **Conversational Messenger** -> turn it off, so the old widget can't be used.

### Step 7. Refresh the search index (required)
The search index still holds the old 75 products. Without this step, vague searches ("gift for my brother", "something for rain") can never find the 175 new products.
```bash
gcloud storage cp data/catalog_jsonlines.json gs://$BUCKET/
```
Then Console -> **AI Applications** -> **Data stores** -> `re-catalog` -> **Import data** -> Cloud Storage -> `gs://<BUCKET>/catalog_jsonlines.json` -> **Structured** -> choose **Full** (replace existing documents). Wait 10-15 minutes.

### Step 8. Test the live site
Automatic, from Cloud Shell:
```bash
BASE=<the shop URL> ACCESS_CODE=pick-a-code node scripts/run_test_prompts.mjs
```
A few checks are worded for the built-in assistant, so the real agent may differ in wording. Send the output to Claude to sort real problems from wording.

By hand, on a laptop and a phone:
- [ ] Photos on the home page, category tiles and product pages; RE logo and red look unchanged.
- [ ] Shop -> Helmets says "33 products found"; every card has a photo.
- [ ] Click the chat box: "Popular searches" chips. Type `hel`: suggestions appear.
- [ ] Type `hel` in the top search bar: suggestions appear.
- [ ] Welcome screen has the 6 new questions and no "Shop as..." profiles.
- [ ] `Going to Ladakh in June, what do I need?` -> kit rows straight away, helmets first, "Our pick" on the first card.
- [ ] Tap `My size is L` -> the kit rebuilds.
- [ ] `I ride a Classic 350` -> a row of gear for that bike.
- [ ] Reload the page: the chat is still there.
- [ ] Leave the chat open for 35+ minutes, send another message: it still answers and remembers your bike.

### Step 9. If something goes wrong
- **Logs:** Console -> Cloud Run -> `shop` -> Logs. Each turn logs `[assistant] dialogflow answered in N ms`. `mock-fallback` means the agent call failed and the backup assistant answered: the error is on the line before it.
- **Roll back the shop:** Console -> Cloud Run -> `shop` -> **Revisions** -> send 100% of traffic to the previous revision.
- **Roll back the functions:** `git checkout caf1f08 && bash functions/deploy_all.sh && git checkout main`.
- **Roll back the agent:** paste back the instructions you saved in step 1.
- **Build denied** (`gcloud run deploy --source`): you are missing `roles/cloudbuild.builds.editor`, `roles/artifactregistry.writer` or `roles/serviceusage.serviceUsageConsumer` (see `docs/GCP_DEPLOY_GUIDE.md` section 10).
- **Public access blocked by org policy:** ask the admin for an exception on the `shop` service only, or deploy with `PUBLIC=0`.

---

## Later, when the client sends data

- **Real products:** run `python3 scripts/import_re_export.py <export file> --write`, then steps 3, 5 and 7 (with **Full**). See `docs/CHANGES_2026-12.md` section 1.
- **Real top searches:** replace the list in `data/popular_searches.json`, then step 5.
- **Approved photos:** put them in `BRAND_ASSETS/products/`, run `python3 scripts/seed_catalog.py`, then steps 3 and 5.

---

## Files changed since the deployed version

| Area | Files |
|---|---|
| Tool functions | `functions/logic.py`, `functions/tests/test_functions.py` |
| Agent | `agent/playbook.md` |
| Catalog data | `data/products.json`, `data/catalog_jsonlines.json`, `data/popular_searches.json` (new), `data/photos.json` (new), `data/PHOTO_CREDITS.md` (new), `data/DATA.md` |
| Store and chat | `web/components/assistant/Assistant.tsx`, `web/components/assistant/blocks.tsx`, `web/components/SuggestList.tsx` (new), `web/components/layout/Header.tsx`, `web/components/layout/Footer.tsx`, `web/components/shop/bits.tsx`, `web/app/page.tsx`, `web/app/product/[id]/page.tsx`, `web/lib/art.ts` (new), `web/lib/suggest.ts` (new), `web/lib/recommend.ts`, `web/next.config.ts`, `web/stores/assistant.ts` |
| Assistant logic | `web/lib/assistant/prompts.ts`, `web/lib/assistant/protocol.ts`, `web/lib/assistant/blocks.ts`, `web/lib/assistant/mock/nlu.ts`, `web/lib/assistant/mock/respond.ts`, `web/lib/assistant/dialogflow/client.ts`, `web/lib/assistant/dialogflow/translate.ts`, `web/lib/assistant/dialogflow/fake.ts` |
| Scripts | `scripts/import_re_export.py` (new), `scripts/catalog_extended.py` (new), `scripts/seed_catalog.py`, `scripts/validate_data.py`, `scripts/run_test_prompts.mjs`, `scripts/check_popular_searches.mjs` (new), `scripts/check_tool_parity.mjs`, `scripts/test_dialogflow_path.mjs`, `scripts/samples/*` (new) |
| Client photos | `BRAND_ASSETS/products/README.md` (new) |
| Docs | `RE_updated_data.md` (this file), `docs/CHANGES_2026-12.md`, `docs/GCP_DEPLOY_GUIDE.md`, `docs/DEMO_SCRIPT.md`, `docs/RUN_LOCALLY.md`, `docs/RE_EXPORT_TEMPLATE.csv`, `docs/CLAUDE_messenger_version.md`, `CLAUDE.md`, `START_HERE.md` |

Tested on this machine with 250 products (built-in assistant): 1,264/1,264 chat checks, 24/24 popular searches, 39/39 tool parity checks, 29/29 function tests; lint, type check and production build pass. Not yet tested against the live Google agent.
