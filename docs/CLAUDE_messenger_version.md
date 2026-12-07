# CLAUDE.md — Royal Enfield Accessories & Apparel Shopping Assistant (Google Cloud build)

## ROLE
You are a senior engineer helping me build a client-ready DEMO of a Royal Enfield accessories and apparel store with an AI shopping assistant. I have the client's permission. This is a demo: all data is sample data and must be labelled as such ("Demo - not a live store").

## THE FLOW TO FOLLOW (mandatory)
Follow the two reference PDFs in /docs/gcp-reference. Do not switch to another stack.
- 01_how_it_was_built.pdf = the previous project (merch marketplace) that we are reusing. Copy its architecture, build order, fixes and lessons.
- 02_repeatable_playbook.pdf = the phases, exit checks, design rules and checklists.
Read both fully before anything else.

## STACK (same as the previous project)
- Google Cloud project with billing and a budget alert; region asia-south1 (Mumbai); Agent Search index uses location "global".
- Agent: Conversational Agents (new name for Dialogflow CX), model = Gemini. IMPORTANT: Gemini 2.5 retires on 23 Dec 2026, so choose a newer Gemini model that is available in the console. Do not use 2.5.
- Retrieval: Agent Search (Discovery Engine), "Custom search (general)" app, data store from Cloud Storage, data type Tabular/E-commerce (NOT plain JSONL; that failed for all items before). Generative features OFF.
- Tools: Cloud Functions (2nd gen, Python, use a supported runtime, not 3.10) running as a dedicated read-only service account.
- Front end: one Cloud Function named `shop` that serves the store page and a JSON API. Chat = Conversational Messenger (Integrations > Conversational Messenger > Unauthenticated API) embedded in the same page. Product photo cards and chips come through custom payloads.
- Do NOT use Next.js, Vercel, OpenRouter or the Anthropic API. Gemini inside Conversational Agents is the model.

## WHAT TO BUILD
1. Royal Enfield-style store front (served by the `shop` function): home, search, department filters (apparel, riding gear, luggage, bike accessories, merch), sort, product page with sizes / colors / bike fitment, cart saved in the browser, mock checkout. Dark, premium, heritage-adventure look matched to /reference screenshots. Never copy Royal Enfield's code, text or images; use placeholders or items from /BRAND_ASSETS only.
2. Chat assistant with three tools (agent "version 4" design from the previous project):
   - search_products: concrete requests with filters (category, gender, price, size, color, bike model, brand).
   - search_catalog: vague, style or gift requests, via Agent Search.
   - get_product: details, comparison, sizes and stock.
   Product ids written by the agent are turned into photo cards by the page, with follow-up chips and Add to cart.
3. Sample customer profiles (name, bike owned, size, past views) so the assistant can personalise. Fictional only.

## CLONE FIDELITY: how closely to copy the Royal Enfield apparel / gear store
Goal: a visitor should feel they are on the Royal Enfield apparel and gear section. Match it as closely as possible in:
- Page types and information architecture: home, department/category listing, product page, cart, search, wishlist, footer pages (as simple stubs).
- Layout: header and mega-menu structure, hero, category tiles, grid density, filter sidebar, product card anatomy, product page (gallery, size selector, fit, delivery check), sticky elements, footer.
- Look and feel: colors, type style and casing, spacing, button and hover behavior, motion, mobile behavior. Measure these from /reference screenshots and write the exact values into DESIGN_NOTES.md.
- Category names and navigation labels, as seen in the screenshots.
Do NOT copy: their source code, their exact text and product copy, their photos, their logo or trademarks, or their fonts unless licensed. Use original copy, placeholder or approved images (BRAND_ASSETS), a "RE-style" wordmark placeholder, and keep the footer note "Demo - not a live store - sample data". If I give you an approved asset pack, use it.
Work from screenshots I provide. If a page or state is missing from /reference, ask me for a screenshot instead of guessing. Build one page type at a time and show me a side-by-side check against the reference before moving on.

## DATA (Phase 1, do this first and validate it)
Create in /data, as JSON Lines, all fictional:
- catalog_jsonlines.json (one product per line): id, product_id, title, category, link (image address), description, color, gender, brand, plus price, mrp, sizes, bike_fitment[], tags[], season, stock.
- Gender-tagged apparel so the assistant never mixes men's and women's (enforce this in the tool filter, not only in the prompt).
- bike_fitment.json (bike model -> compatible product ids), customer_profiles.json, offers.json, size_guides.json.
- 150 to 300 products is enough. Include low-stock, discounted and bike-specific items.
- Write scripts/validate_data.py: unique ids, no empty required fields, allowed values only, numbers stored as numbers, image links open. Zero errors before moving on.
- Image link rule: the `shop` image route tries the original link, then falls back to a generated illustration (like the previous project).

## PHASES (from the playbook; do not move on until the exit check passes)
0 Discovery and design (use /docs/REQUIREMENTS.md, write 10 example conversations) → 1 Data foundation → 2 Retrieval layer (Agent Search; write 10 test searches with expected results) → 3 Tools (Cloud Functions; test each with a direct web request first) → 4 Agent design (playbook text, three tools, guardrails) → 5 Front end (`shop` + messenger + cards) → 6 Testing (50 to 100 questions, see /docs/TEST_PROMPTS.md) → 7 Pilot/monitoring (optional for demo) → 8 Handover and clean-up.
Schedule: six milestones of three days each, one named deliverable per milestone (see /docs/PLAN.md).

## DESIGN RULES (from the playbook)
- Hard rules live in code and data, not only in the prompt (gender, category, price limits, stock).
- Facts come from tools only. Never invent products, prices, stock, offers or policies. Every price in a reply or confirmation must come from a tool result.
- Prefer direct tools over flows for passing values.
- Ask at most one clarifying question; search first. Remember budget, size, bike, gender for the whole conversation.
- Show, do not only tell: photo cards, short comparisons.
- Never claim an action happened unless a tool confirmed it (cart and checkout are demo only; say so).
- Build and test one layer at a time: data, index, tools, agent, page.
- Keep cost visible: budget alert, max instances, clean-up script.
- Stay in scope (accessories and apparel); politely redirect bike sales, service or off-topic questions. Understand English and Hinglish.

## KNOWN PITFALLS (already hit in the previous project)
- Every new Cloud Shell session forgets variables. Keep ALL names in scripts/env.sh and `source` it before every command.
- Permission errors: enabling APIs, creating service accounts, Service Account User on the function's account, Service Usage Consumer for Cloud Run source deploys. Tell me exactly which role is missing and who to ask.
- Search import fails for every item = wrong data type; use Tabular/E-commerce.
- Schema update (PATCH to Discovery Engine v1beta data store schema) needed so fields are retrievable/searchable; indexing takes 10 to 15 minutes.
- Product search crashed when a flow got no parameter; use tools, not flows.
- Cold start makes the first call slow; keep min instance 1 for demo day only.
- Re-test prices in confirmations before every demo.

## WORKING METHOD
1. Read the PDFs, /docs, /reference, /BRAND_ASSETS. Then write DESIGN_NOTES.md (palette, type, layout, assistant patterns) and PLAN.md update; show me and wait for approval.
2. Prepare everything as files and scripts in this folder (data, validators, deploy_*.sh, env.sh, agent instructions, web page). If I have gcloud authenticated here, run them; otherwise give me the exact commands to paste in Cloud Shell, one step at a time, and wait for the output.
3. After each phase: show what works, what is broken, what is next (5 lines), and check the exit check from the playbook.
4. Before any big change, give me the plan in 5 lines and wait for OK.
5. Ask me if any reference, asset, permission or console setting is missing. Never guess a model name, id, or role.
6. Do not add libraries or services outside this stack without telling me why.
7. Never put secrets in files that get committed; none are needed for this stack (service account identity is used).
8. Finish with scripts/cleanup.sh and a short handover doc (resource names appendix, like the previous project).

START by confirming you understand, then list up to 5 questions (project id, region confirmation, which roles I have, which Gemini models appear in my console, whether public function URLs are allowed in my organisation), then begin Phase 0.
