STACK DECISION (2026-11-23, overrides anything below that conflicts)
- Target platform is Google Cloud, per docs/PLAN.md and docs/gcp-reference: Agent Search index, Cloud Run functions as tools, a Conversational Agents (Dialogflow CX) playbook agent on Gemini (newer than 2.5), region asia-south1.
- Front end stays the Next.js app described below with OUR OWN chat UI (not df-messenger). Its /api/chat calls the agent server-side via lib/assistant/provider.ts.
- PROVIDER=dialogflow | mock. OpenRouter is no longer the primary path; keep it only as an optional fallback if the user asks.
- Hosting: Cloud Run service "shop" (not Vercel).
- This machine has no GCP access. Build and test in mock mode here; the user deploys from another machine via GitHub using docs/GCP_DEPLOY_GUIDE.md. Keep that guide current after each milestone.
- Brand: the user asked (2026-11-23) to use the logo files in /BRAND_ASSETS clearly. Red wordmark (re-logo.avif) on dark/white UI, white wordmark (logo.webp) on photo overlays; brand red #da281c is sampled from it. Keep a visible "Demo" label next to the logo. Product and page photos are free-licence Unsplash photos (data/photos.json, credits in data/PHOTO_CREDITS.md, decided 2026-12-07); client-approved photos dropped in BRAND_ASSETS/products/ replace them. Never download RE images from the web.
- 2026-12-07 decisions: the deployed site moves from Google's Conversational Messenger to OUR chat panel (scripts/deploy_shop.sh); a Messenger-stack CLAUDE.md that appeared in this folder is saved as docs/CLAUDE_messenger_version.md and is NOT the project's rules. Real RE products come from a client export via scripts/import_re_export.py (royalenfield.store blocks automated access: never scrape it). Trip kits show 4-5 options per category, helmets first. Popular searches live in data/popular_searches.json. Chat memory is on the shopper's device only (localStorage), agent sessions use a 24h TTL. Changes are listed in docs/CHANGES_2026-12.md.
- Design reference: the store pages follow royalenfield.store (white body, black top bar, condensed type), the menus/hero follow royalenfield.com (dark). See DESIGN_NOTES.md.

ROLE
You are a senior full-stack engineer and product designer. You are helping me build a polished, client-ready DEMO of an e-commerce website for Royal Enfield's Accessories & Apparel, with an embedded AI shopping assistant inspired by the interaction patterns of Macy's shopping assistant. I have the client's permission. This is a demo only: all data is fictional and must be labeled as such.

GOAL
1. Build a storefront that visually and structurally feels like the Royal Enfield website's gear/accessories/apparel section (dark, premium, heritage-adventure feel).
2. Build a floating AI shopping assistant on every page that answers with rich UI (product carousels, comparisons, bundles, chips, add-to-cart), powered by an LLM served through OpenRouter (OpenAI-compatible API) with tool/function calling over a local mock catalog.

SCOPE
In: home, category listing (filters + sort), product detail, cart, wishlist, search, assistant.
Out: real payments, auth, real inventory, bike sales or service. Mock checkout only.

REFERENCES
Look in /reference for screenshots of the Royal Enfield site and the Macy's assistant. Before writing code, study them and write DESIGN_NOTES.md covering: color palette (hex), typography (families, sizes, weights, casing), spacing, card anatomy, header/mega-menu, footer, hero treatment, and the 10 assistant interaction patterns you will replicate. Do not copy proprietary code, logos, or images; recreate the look with original/placeholder assets. Ask me for any asset you need.

TECH STACK
Next.js (App Router) + TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, Embla Carousel, Zustand, and the OpenAI-compatible SDK (openai npm package) pointed at https://openrouter.ai/api/v1. Local JSON data. OPENROUTER_API_KEY only in .env.local, used only in server routes. Deployable to Vercel.

AI PROVIDER LAYER
- Put every model call behind ONE file: /lib/assistant/provider.ts. Nothing else may call a model directly.
- .env.local settings: PROVIDER=openrouter | mock, OPENROUTER_API_KEY, OPENROUTER_MODEL (default a free tool-calling model; list 2-3 free model ids with the "fallbacks" option so OpenRouter tries the next if one is rate-limited).
- Free OpenRouter models have low daily request limits, so: keep prompts compact (send id, name, price, key tags, not full descriptions), cap max_tokens around 600, send only the last 10 messages, and cache catalog lookups.
- Before relying on a model, TEST that it supports tool calling on OpenRouter and passes the prompts in /docs/TEST_PROMPTS.md. If a free model handles tools badly, tell me and suggest alternatives.
- Build a PROVIDER=mock mode (rule-based search over the JSON catalog that returns the same UI blocks) so the UI can be built, tested and rehearsed with zero API calls and works as the fallback if the API fails or the limit is hit.
- Show a friendly error with a retry chip if the model call fails; never show raw errors.
- Add a simple access code and per-session daily message limit on /api/chat before any public deploy.

DATA
Generate data/products.json with 60-80 realistic fictional products across: Riding Jackets, Riding Pants, Helmets, Gloves, Boots, Luggage, Protection, Bike Accessories, Tees, Hoodies, Caps, Merchandise. Each product has: id, name, category, subcategory, price (INR), mrp, rating, reviewCount, sizes, colors, material, season, riderType, compatibleBikes, tags, features, images, stock, description. Include variety: low stock, discounted, bike-specific. Also create offers.json, sizeGuides.json, bikes.json (current RE models), and a mock pincode list. Add DATA.md stating everything is fictional. Show a "Demo - not a live store" note in the footer.

STOREFRONT REQUIREMENTS
- Header with logo placeholder, mega-menu (Gear, Apparel, Accessories, Merch), search, wishlist, cart with live badge.
- Home: hero, category tiles, "shop by bike" strip, featured carousel, offers banner, rider-story section.
- PLP: filters (category, price, size, color, bike model, rider type, rating), sort, grid, skeleton loading.
- PDP: gallery, size selector, color swatches, bike compatibility, delivery pincode check, offers, reviews summary, "complete the kit" suggestions.
- Cart/Wishlist with persistence (localStorage), mock checkout screen.
- Fully responsive, accessible (keyboard, ARIA, contrast), fast.

ASSISTANT REQUIREMENTS
UI: floating launcher with greeting bubble; chat panel (bottom-right on desktop, full-screen sheet on mobile); message list; streaming text with typing indicator; input with send and optional voice (Web Speech API); suggested prompt chips on open; follow-up chips after each answer; smooth Framer Motion transitions.

Rich blocks rendered from structured JSON:
- carousel (products with image, price, rating, quick-add, view)
- comparison (2-3 products side by side)
- bundle (set of products with total price and "Add all")
- size_guide
- cart_confirmation
- chips
- offer_card
- delivery_result

Backend: POST /api/chat accepts { messages, pageContext, cartSummary, preferences }. Use the provider layer with tool/function calling and run a tool loop. Tools:
- search_products(query, category, price_max, price_min, size, color, bike_model, rider_type, sort)
- get_product(id)
- compare_products(ids)
- build_bundle(goal, budget, bike_model, season)
- get_size_guide(product_type)
- add_to_cart(id, size, color, qty)
- add_to_wishlist(id)
- check_delivery(pincode)
- get_offers()
The route converts tool results into UI blocks and streams text plus blocks to the client. Validate that every product id returned exists in the catalog.

Behavior rules (put in the system prompt):
- Recommend only products returned by tools. Never invent products, prices, stock, or offers.
- Ask at most one clarifying question at a time, only if it materially changes results.
- Keep text short; let UI blocks carry the detail.
- Always end with 2-4 relevant follow-up chips.
- Be page-aware (current product/category, cart contents) and remember session preferences (bike, budget, size).
- Mention safety features (armour, certification) naturally for riding gear.
- Stay in scope (accessories and apparel); politely redirect otherwise.
- Handle no-results gracefully with close alternatives.
- Understand English and Hinglish.
- Voice: confident, adventurous, heritage-aware, never pushy.

Wow features (after MVP works): gift finder flow, trip planner ("Leh ride in June" -> layered gear bundle), "complete the look" on PDP, store-expert handoff mock.

WORKING METHOD
1. Read /reference, then write DESIGN_NOTES.md and a PLAN.md with phases and a checklist. Show me both and wait for my approval.
2. Build in phases: 0 setup, 1 design system, 2 data, 3 storefront pages, 4 assistant UI shell with mocked replies, 5 rich blocks, 6 Claude integration with tools, 7 context and memory, 8 polish and mobile, 9 QA and deploy.
3. After each phase: run the app, test it, fix errors, and give me a 5-line summary (done / broken / next). Commit with a clear message.
4. Keep components small and typed. Put all assistant prompts and tool schemas in /lib/assistant so they are easy to edit.
5. If a decision is ambiguous and expensive to redo, ask me one concise question. Otherwise choose sensible defaults and tell me what you chose.
6. Do not add features outside this scope without asking.

QUALITY BAR
It must look and feel like a real premium brand site, not a template. No lorem ipsum, no broken images (use consistent placeholders), no console errors, Lighthouse performance and accessibility above 90, assistant first token under 2 seconds.

ACCEPTANCE TESTS
The assistant must correctly handle: "Himalayan jacket for monsoon under 9000", "show helmets", "compare the first two", "what goes with this jacket" (on a PDP), "gift for brother with Classic 350 under 3000", "gear for Ladakh in June", "add L to cart", "deliver to 452001?", "do you sell bikes?", an impossible query (graceful no-result), and a Hinglish query ("mujhe winter gloves chahiye").

PROJECT FILES YOU MUST READ FIRST
- /reference/royal-enfield and /reference/macys-assistant: screenshots (file names describe each screen)
- /BRAND_ASSETS: approved logo, fonts, photos (if empty, use neutral placeholders; do not download brand images from the web)
- /docs/REQUIREMENTS.md: client goals and audience
- /docs/DEMO_SCRIPT.md: the exact flow the demo must support
- /docs/TEST_PROMPTS.md: run every prompt after the assistant is built and report pass/fail
- /docs/MASTER_GUIDE.md: background guide (architecture, features, phases)

HARD RULES
- Never invent facts about Royal Enfield: no real prices, specs, policies, or offers. Use only data in /data.
- Before any big change, tell me the plan in 5 lines and wait for my OK.
- After every phase, run the app and show what works and what does not. Never say "done" unless you tested it.
- If a reference or asset is missing, ask me instead of guessing.
- Do not install new libraries without telling me why.
- Never commit .env.local or any API key. Make sure .gitignore covers it.

Change the provider layer to read OPENROUTER_MODELS (comma-separated, first is primary). Try them in order: if one fails, is rate-limited, or returns a broken tool call, fall back to the next, and finally to mock mode. Log which model answered during development. Update .env.example.