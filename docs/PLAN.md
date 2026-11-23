# PLAN: six milestones, three days each

Stack decided 2026-11-23: a GCP agent with our own chat UI (see the top of CLAUDE.md).

## Architecture

```
Browser (Next.js pages + our chat panel)
   │  POST /api/chat  { messages, pageContext, cartSummary, preferences }
   ▼
Cloud Run "shop" (Next.js server)
   lib/assistant/provider.ts ── PROVIDER=mock ──► lib/assistant/mock/* (rule-based, local JSON)
          │
          └─ PROVIDER=dialogflow ──► Conversational Agents  re-gear-agent (Gemini, asia-south1)
                                        playbook "RE Gear Guide"
                                        ├─ OpenAPI tool search_products ─► function (hard filters on catalog JSON)
                                        ├─ OpenAPI tool search_catalog  ─► function ─► Agent Search (global)
                                        ├─ OpenAPI tool get_product     ─► function (details, compare, bundle, size guide)
                                        ├─ OpenAPI tool store_info      ─► function (offers, delivery pincode)
                                        └─ Function tools (run in OUR server/browser): add_to_cart, add_to_wishlist
```

**How rich blocks are made.** The browser never trusts the model's text for facts. The `shop` server reads the tool calls and outputs from the agent response (`generativeInfo.actionTracingInfo`). It checks every product id against `data/products.json` and turns them into UI blocks (carousel, comparison, bundle, size_guide, offer_card, delivery_result, chips). The text the model writes is only the short caption around them. Fallback if the trace is not exposed: the playbook writes `[[id]]` markers that the server converts. This is tested as a spike on day 1 of M4.

**Cart actions are real.** `add_to_cart` and `add_to_wishlist` are Dialogflow *function tools*: the agent asks, our code changes the Zustand cart, then returns the result to the agent. The assistant confirms only after that.

**Hard rules live in code:** the functions enforce the gender, price, size, bike-fitment and in-stock filters. The server keeps the last 10 messages, an access code and a daily per-session message limit.

## Repo layout
```
web/            Next.js app (App Router, TS) – pages, components, lib/assistant/*, Dockerfile
functions/      main.py (4 entry points) + logic.py (port of the TS tools) + deploy_all.sh, smoke_test.sh, tests/
agent/          playbook text, tool OpenAPI specs, exported re-gear-agent.zip
data/           products.json, offers.json, sizeGuides.json, bikes.json, pincodes.json, profiles.json,
                catalog_jsonlines.json (generated), DATA.md
scripts/        env.sh, validate_data.py, build_jsonl.py, datastore_schema.json, cleanup.sh
docs/           PLAN, REQUIREMENTS, DEMO_SCRIPT, TEST_PROMPTS, CONVERSATIONS, SEARCH_TESTS,
                GCP_DEPLOY_GUIDE, HANDOVER
DESIGN_NOTES.md
```

## Libraries (beyond CLAUDE.md's list)
- `@google-cloud/dialogflow-cx`: the official client for calling the agent from the server.
- `zod`: validates tool output and API input.
- Python functions: `functions-framework` and `google-cloud-discoveryengine`.
- The `openai` package is dropped unless the OpenRouter fallback is wanted.

## Milestones

| # | Days | Milestone | Where it runs | Deliverable to show | Exit check |
|---|---|---|---|---|---|
| 1 | 1-3 | Access, brief and data | here + admin | Brief, 10 hand-written conversations, catalog JSON (70 items, gender + bike fitment), 3 personas, access request sent | `validate_data.py` 0 errors; access requested in ONE message |
| 2 | 4-6 | Storefront + mock assistant | here | Home, listing, product, cart, wishlist, search; chat panel with all rich blocks on mock | All 18 TEST_PROMPTS pass on mock; desktop + phone |
| 3 | 7-9 | Search index + tools | GCP machine | Agent Search data store; 4 functions deployed | 10 SEARCH_TESTS pass; each tool answers a curl correctly in < 2 s warm |
| 4 | 10-12 | Agent | GCP machine | re-gear-agent with one playbook and the tools | 10 conversations in the simulator: right tools, no invented facts |
| 5 | 13-15 | Connect + deploy | both | `shop` on Cloud Run calling the agent | A person with no briefing finishes DEMO_SCRIPT on laptop and phone |
| 6 | 16-18 | Test, polish, handover | both | 50-100 question run with scores, Lighthouse ≥ 90, backup video, HANDOVER.md | Zero wrong price / wrong gender / invented product |

The storefront comes before the GCP layers (unlike the earlier build) because this machine has no GCP access. M2 is built and fully tested here in mock mode while your access requests are pending.

## Checklist (CLAUDE.md phases 0-9)

**M1: Access, brief and data**
- [x] Phase 0: scaffold `web/` (Next.js, Tailwind, shadcn, Framer Motion, Embla, Zustand), `.env.example`, git init, .gitignore checked
- [ ] Send the admin access request (GCP_DEPLOY_GUIDE §1.2)
- [ ] Fill REQUIREMENTS.md (you)
- [x] Phase 2 data: products (60-80), offers, size guides, bikes, pincodes, profiles, DATA.md
- [x] `validate_data.py` + `build_jsonl.py` (+ `make_placeholders.py`)
- [x] docs/CONVERSATIONS.md (10) and docs/SEARCH_TESTS.md (10)

**M2: Storefront + mock assistant** (test runner: `node scripts/run_test_prompts.mjs`, transcripts in docs/test-runs/)
- [x] Phase 1 design system: tokens, fonts, buttons, pills, swatches, card
- [x] Phase 3 pages: header + mega-menu, home, listing (filters, sort, skeletons), product page, cart, wishlist, search, mock checkout, footer with demo note
- [x] Phase 4 assistant shell: launcher, panel, messages, input, voice, starter chips, mock replies
- [x] Phase 5 rich blocks: carousel, comparison, bundle, size_guide, cart_confirmation, chips, offer_card, delivery_result, error + retry
- [x] Phase 7 context: page awareness, remembered bike/budget/size/gender, cart summary
- [x] Phase 8 polish + phone layout
- [x] Mock passes the 18 TEST_PROMPTS

**M3: Index + tools** (GCP machine, guide §5-8)
- [x] Prep (here): functions/ (4 tools, one codebase), 29 local tests, 39/39 parity with the mock tools, deploy_all.sh, smoke_test.sh, datastore_schema.json
- [ ] Bucket + upload; data store + schema; preview searches (you)
- [ ] Deploy 4 functions privately; smoke_test.sh 9/9 (you)

**M4: Agent** (guide §9)
- [x] Prep (here): agent/playbook.md, OpenAPI specs, function-tool schemas, agent/README.md console steps
- [ ] Spike: confirm the tool trace in `detectIntent` (else use `[[id]]` markers)
- [ ] Playbook + tools + function tools; model newer than 2.5 (you, following agent/README.md)
- [ ] 10 conversations pass in the simulator; export zip into `agent/`

**M5: Connect + deploy** (guide §10)
- [x] Phase 6: `provider.ts` dialogflow mode (v3beta1 detectIntent, tool trace -> blocks, catalog id/price validation, add_to_cart function-tool round trip, price guard, CHIPS line, page context, fallback to mock)
- [x] Access code + daily limit
- [x] Dockerfile + scripts/deploy_shop.sh; production build tested locally (272/272 mock, 22/22 dialogflow path with DIALOGFLOW_FAKE)
- [ ] Deploy `shop` to Cloud Run; run DEMO_SCRIPT on the public URL (you)

**M6: Test + handover** (Phase 9)
- [ ] Grow TEST_PROMPTS to 50-100; score; fix
- [ ] Lighthouse ≥ 90; first reply time measured
- [ ] Backup video, HANDOVER.md, cleanup.sh reviewed, model and runtime retirement dates noted

## Risks
- **First token under 2 s:** the agent and tools together may take 2-4 s. Mitigations: show a typing state at once, keep 1 warm instance, and stream text when the server-streaming API supports playbooks.
- **Tool trace not exposed:** fall back to the `[[id]]` markers described above.
- **Public URL blocked by org policy:** ask for an exception for `shop` only; tools stay private regardless.
- **Two catalogs of logic:** the mock is written in TypeScript and the real tools in Python. Both are checked by the same test prompts.

## Budget
Plan for about Rs. 500 to 1,000 per month (5 to 10 USD) once credits end. Set a budget alert on day 1.

## Tracker
| Task | Owner | Deliverable | Status | % |
|---|---|---|---|---|
| M1 Access, brief and data | Claude + you | data + brief | built; waiting on access request + REQUIREMENTS | 70 |
| M2 Storefront + mock assistant | Claude | all pages + chat on mock | done; 17/17 automated prompts pass (#18 phone check done by script, needs your visual review) | 95 |
