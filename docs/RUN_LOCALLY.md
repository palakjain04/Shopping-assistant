# Run it locally (no Google Cloud needed)

The whole store and the **Ask RE** assistant run on your own computer. With no cloud account, the assistant uses its built-in **mock** brain: rule-based answers over the demo catalog in `/data`. It passes the same test set as the deployed version.

Commands below are for **Windows PowerShell**. For macOS, Linux or Google Cloud Shell, see the bash notes under each step.

---

## 1. What you need

| Tool | Version | Needed for |
|---|---|---|
| [Node.js](https://nodejs.org) | 20 or newer (22 recommended) | the store and assistant |
| Git | any | cloning the repo |
| Python | 3.11 or newer | only the optional tool tests (step 5) |

Check what you have:
```powershell
node -v
```
```powershell
python --version
```

---

## 2. Get the code

```powershell
git clone https://github.com/<you>/<repo>.git
```
```powershell
cd <repo>\web
```
```powershell
npm install
```
`npm install` is only needed the first time, and again after pulling changes to `package.json`.

> Tip: avoid keeping the project inside a OneDrive / Dropbox folder. `node_modules` has thousands of files and syncing them slows everything down.

---

## 3. Start the store (mock assistant)

From the `web` folder:
```powershell
npm run dev
```
Open **http://localhost:3000**. Stop it with `Ctrl+C`.

Things to try:
- **Home**: the "Plan a trip kit" button.
- **Mega-menu**: hover Gear, Apparel, Accessories, Merch or Shop by Bike.
- **Listing**: `http://localhost:3000/shop?cat=gloves`, then filter and sort.
- **Product page**: size, pincode `452001` (or `744101` for "not deliverable"), Add to Bag.
- **Chat (Ask RE, bottom right)**:
  - "I ride a Himalayan, need a jacket for monsoon under 9000", then "only black, size L", then "add the L to my cart"
  - "Show me helmets", then "compare the first two"
  - "Plan gear for a Ladakh trip in June", then "Himalayan, L, men's", then **Add all**
  - "Just got a Hunter 350, what gear should I buy?" (a kit straight away, no questions first)
  - "mujhe winter gloves chahiye"
- **Bag**: coupon `KITUP1500`, then the demo checkout.

bash: the same commands (`cd <repo>/web && npm install && npm run dev`).

---

## 4. Settings (optional)

The app reads settings from `web/.env.local`. Without one it runs in mock mode, so you don't need it to start.

To create one:
```powershell
Copy-Item .env.example .env.local
```
Then edit `web\.env.local`:

| Setting | Meaning |
|---|---|
| `PROVIDER` | `mock` (default) or `dialogflow` |
| `DIALOGFLOW_FAKE` | `1` = use a local stand-in for Google's agent (see 6a) |
| `PROJECT_ID`, `AGENT_ID`, `AGENT_LOCATION`, `AGENT_LANGUAGE` | only for the real agent (see 6b) |
| `ACCESS_CODE` | if set, the chat asks for this code before answering |
| `DAILY_MSG_LIMIT` | messages per chat session per day (default 60) |

`.env.local` is git-ignored: never commit it. Restart `npm run dev` after changing it.

---

## 5. Run the tests (optional)

Keep `npm run dev` running in mock mode, open a **second** terminal in the repo root (not `web`), then:

```powershell
node scripts/run_test_prompts.mjs
```
Plays the test prompts from `docs/TEST_PROMPTS.md` through the chat and checks prices, genders, product ids, bundle totals and follow-up chips. Expected: `272/272 checks passed`.

```powershell
node scripts/check_tool_parity.mjs
```
Checks that the Python Cloud Function tools give the same answers as the mock's tools. Expected: `39/39 cases identical`.

```powershell
python functions/tests/test_functions.py
```
Tests the Python tool functions, including error messages for bad input. Expected: `29 passed, 0 failed`.

```powershell
python scripts/validate_data.py
```
Checks the demo catalog. Expected: `0 errors`.

bash: use `python3` instead of `python` if `python` isn't found. On Windows, `py` also works.

---

## 6. Rehearse the cloud-agent path locally

### 6a. With the built-in stand-in (no Google account)
This checks the wiring between the chat and the agent (tool results turned into cards, add-to-cart round trip, price check, fallback) without Google Cloud. The stand-in only gives a few canned replies, so it's for testing, not demos.

```powershell
$env:PROVIDER="dialogflow"; $env:DIALOGFLOW_FAKE="1"; $env:ACCESS_CODE="demo123"; npm run dev
```
In a second terminal, from the repo root:
```powershell
$env:BASE="http://localhost:3000"; $env:ACCESS_CODE="demo123"; $env:SKIP_PROD_ONLY="1"; node scripts/test_dialogflow_path.mjs
```
Expected: `21 passed, 0 failed`. (Against the production build from step 7, leave out `SKIP_PROD_ONLY` and you get 22: the extra check confirms a developer-only test route is hidden.)

In the browser the chat will ask for the access code: type `demo123`.

Close the terminal (or open a fresh one) to go back to mock mode, because `$env:` settings last only for that window.

bash: `PROVIDER=dialogflow DIALOGFLOW_FAKE=1 ACCESS_CODE=demo123 npm run dev`

### 6b. With the real agent (after it is built on Google Cloud)
Once the agent exists (GCP_DEPLOY_GUIDE step 9), you can run the site locally against it, which is a good final check before deploying to Cloud Run. You need the [gcloud CLI](https://cloud.google.com/sdk/docs/install) and a Google account with **Dialogflow API Client** (`roles/dialogflow.client`) on the project.

```powershell
gcloud auth application-default login
```
```powershell
$env:PROVIDER="dialogflow"; $env:PROJECT_ID="your-project-id"; $env:AGENT_ID="your-agent-id"; $env:AGENT_LOCATION="asia-south1"; npm run dev
```
The tool functions still run in the cloud, because the agent calls them there. If the agent can't be reached, the chat quietly falls back to mock answers and the terminal shows `mock-fallback`.

---

## 7. Production build locally (what Cloud Run runs)

From `web`:
```powershell
npm run build
```
```powershell
Copy-Item -Recurse -Force .next\static .next\standalone\web\.next\static; Copy-Item -Recurse -Force public .next\standalone\web\public
```
```powershell
$env:PORT="3001"; node .next\standalone\web\server.js
```
Open **http://localhost:3001**. This matches the folder layout inside the Docker image. Tested: the pages load and the 272 chat checks pass against it (`$env:BASE="http://localhost:3001"; node scripts/run_test_prompts.mjs` from the repo root).

bash:
```bash
npm run build && cp -r .next/static .next/standalone/web/.next/ && cp -r public .next/standalone/web/ && PORT=3001 node .next/standalone/web/server.js
```

---

## 8. Optional: run a Python tool function locally

Not needed for the store; useful if you change `functions/`. The 29 tests above already cover the logic without any installs. This runs a function as a real HTTP server.

From `functions`:
```powershell
pip install -r requirements.txt
```
```powershell
$env:CATALOG_DATA_DIR=(Resolve-Path ..\data); functions-framework --target=search_products --source=main.py --port=8081
```
In another terminal:
```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:8081 -ContentType "application/json" -Body '{"category":"Gloves","gender":"women"}' | ConvertTo-Json -Depth 5
```
Use `--target=search_catalog`, `get_product` or `store_info` for the others. Without Agent Search configured, `search_catalog` uses local ranking (`"source": "local"`).

> This step hasn't been run on the build machine (it needs the pip packages). The same code is covered by `functions/tests/test_functions.py`, and by `functions/smoke_test.sh` once deployed.

---

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| `Port 3000 is in use` | Another dev server is running. Open http://localhost:3000, or stop the other one. Or run `npm run dev -- -p 3002`. |
| `npm` or `node` not found | Install Node.js 22 LTS and open a new terminal. |
| `npm install` is very slow or fails on Windows | Move the project out of OneDrive, delete `web\node_modules`, run `npm install` again. |
| `python` not found | Use `py` (Windows) or `python3` (macOS/Linux). |
| Tests say `fetch failed` | Start `npm run dev` first, in mock mode, in another terminal. |
| Chat asks for an access code | `ACCESS_CODE` is set in `web\.env.local` or in the terminal. Type it in the chat, or clear it and restart. |
| Changed `/data` and nothing updated | Edit `scripts/seed_catalog.py`, not the JSON, then run `python scripts/seed_catalog.py`, `python scripts/make_placeholders.py`, `python scripts/build_jsonl.py` and `python scripts/validate_data.py`, and restart `npm run dev`. See `data/DATA.md`. |
| Cart or chat shows old state | Both are stored in the browser. Clear site data for localhost, or use "Clear chat" and empty the bag. |

---

## Where things are

```
web/         the Next.js store + chat (lib/assistant/provider.ts is the only place that calls an AI)
data/        fictional demo catalog (generated by scripts/seed_catalog.py)
functions/   Python Cloud Functions the real agent calls
agent/       playbook and tool specs for Conversational Agents
scripts/     tests, data tools, deploy scripts
docs/        plan, test prompts, deploy guide (GCP_DEPLOY_GUIDE.md), this file
```

To put it on Google Cloud, see **docs/GCP_DEPLOY_GUIDE.md**.
