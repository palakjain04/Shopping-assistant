# GCP deploy guide: run the RE Shopping Assistant on your Google Cloud project

Who this is for: you, on the machine that has Google Cloud access, after the code has been pushed to GitHub.
Where to run it: **Google Cloud Shell** in the browser (console.cloud.google.com, then the `>_` icon at the top right). It already has `gcloud`, `git`, Node and Python, so you install nothing on that machine.

> Status: steps 1-10 match the repo (M3 and M5 prep done, tested locally). Nothing here has run on Google Cloud yet.
>
> Original note: written before the build. The order of steps and the console clicks are final. File and folder names marked *(build)* are produced during the build, and this guide is updated at the end of each milestone so it matches the repo exactly.

---

## 0. What gets created

| Layer | GCP service | Resource name (default) |
|---|---|---|
| Data | Cloud Storage | bucket `<PROJECT_ID>-re-product-catalog` |
| Search index | Agent Search (Discovery Engine), location `global` | app `re-catalog-search`, data store `re-catalog` |
| Tools | Cloud Run functions (gen2), region `asia-south1` | `search_products`, `search_catalog`, `get_product`, `store_info` |
| Agent | Conversational Agents (Dialogflow CX) with Gemini, region `asia-south1` | `re-gear-agent` |
| Store front + chat | Cloud Run service (or a function, see step 9) | `shop` |
| Identity | Service account | `re-assistant-sa` |

Budget planning figure from the earlier build: about Rs. 500-1,000 per month after credits.

---

## 1. Before you start (one-time, do it on day 1)

### 1.1 Things to have ready
- Project ID, billing enabled on it.
- The GitHub repo URL. If the repo is private, a GitHub personal access token (classic, `repo` scope) or `gh auth login` in Cloud Shell.
- Nothing secret goes into GitHub. `.env.local` is in `.gitignore`; check it again before every push.

### 1.2 Ask your admin for access, in ONE message
Permissions were the slowest part of the last build. Copy, fill in and send:

```
Hi, for the Royal Enfield shopping-assistant demo in project <PROJECT_ID> (region asia-south1) I need:

APIs enabled:
  dialogflow, discoveryengine, aiplatform, cloudfunctions, run, cloudbuild,
  artifactregistry, storage, logging, iam, serviceusage

Roles for my user <your-email>:
  roles/dialogflow.admin
  roles/discoveryengine.admin
  roles/aiplatform.user
  roles/cloudfunctions.developer
  roles/run.admin
  roles/cloudbuild.builds.editor
  roles/artifactregistry.writer
  roles/storage.admin
  roles/logging.viewer
  roles/serviceusage.serviceUsageConsumer
  roles/iam.serviceAccountUser   (on re-assistant-sa only)

Service account (create it for me, or give me roles/iam.serviceAccountAdmin
+ roles/resourcemanager.projectIamAdmin so I can):
  re-assistant-sa@<PROJECT_ID>.iam.gserviceaccount.com with
    roles/discoveryengine.viewer
    roles/dialogflow.client
    roles/logging.logWriter

Policy check: is allUsers / "allow unauthenticated" permitted on Cloud Run
services in this project? (org policy iam.allowedPolicyMemberDomains).
The store front must be reachable by the client via a public link.

Budget: please create a budget alert on the billing account at Rs. 1,000/month.
```

### 1.3 Check what you have
```bash
gcloud projects get-iam-policy <PROJECT_ID> \
  --flatten="bindings[].members" \
  --filter="bindings.members:user:$(gcloud config get-value account)" \
  --format="table(bindings.role)"
```

---

## 2. Get the code into Cloud Shell

```bash
git clone https://github.com/<you>/re-shopping-assistant.git
cd re-shopping-assistant
```

Update later with `git pull`.

---

## 3. Set the variables (EVERY new Cloud Shell session)

Cloud Shell forgets everything when it restarts. A missing variable caused a 500 error last time that looked like a code bug.

1. Open `scripts/env.sh` and replace the `TODO` values (project id now; data store id after step 6).
2. Then:
```bash
source scripts/env.sh
```
3. Check:
```bash
echo $PROJECT_ID $REGION $SEARCH_DATASTORE_LOCATION $BUCKET $FUNCTIONS_SERVICE_ACCOUNT
```
Every value must print. If one is blank, stop and fix it.

---

## 4. Enable APIs (skip if your admin did it)

```bash
gcloud services enable dialogflow.googleapis.com discoveryengine.googleapis.com \
  aiplatform.googleapis.com cloudfunctions.googleapis.com run.googleapis.com \
  cloudbuild.googleapis.com artifactregistry.googleapis.com storage.googleapis.com \
  logging.googleapis.com iam.googleapis.com
```

---

## 5. Upload the catalog

```bash
python3 scripts/validate_data.py          # must end with "0 errors"
python3 scripts/build_jsonl.py            # rebuilds data/catalog_jsonlines.json
gcloud storage buckets create gs://$BUCKET --location=$REGION
gcloud storage cp data/catalog_jsonlines.json gs://$BUCKET/
```

---

## 6. Build the search index (console)

Console, **AI Applications** (search "AI Applications" in the top bar):

1. **Create app** -> **Custom search (general)**. Name `re-catalog-search`, company `Royal Enfield Demo`, location **Global**.
2. Leave **Enterprise edition features** and **Generative responses** OFF.
3. **Create data store** -> **Cloud Storage** -> pick `gs://<BUCKET>/catalog_jsonlines.json`.
   - Data type: **Structured** (shown as Tabular / E-commerce in some consoles). NOT "JSONL with document IDs": that failed for every item last time.
   - Import: single file, synchronisation **one time**.
   - Tick **Exclude from generative AI features**.
   - Name: `re-catalog`.
4. Copy the **data store ID** (looks like `re-catalog_1234567890`) into `scripts/env.sh` as `CATALOG`, then `source scripts/env.sh` again.
   Optional: copy the **app ID** into `SEARCH_ENGINE_ID` (the function then searches the app instead of the data store).
5. Apply the schema (makes the fields searchable and retrievable):
```bash
curl -X PATCH   -H "Authorization: Bearer $(gcloud auth print-access-token)"   -H "Content-Type: application/json"   -H "X-Goog-User-Project: $PROJECT_ID"   "https://discoveryengine.googleapis.com/v1beta/projects/$PROJECT_ID/locations/global/collections/default_collection/dataStores/$CATALOG/schemas/default_schema"   -d @scripts/datastore_schema.json
```
   It returns a long-running operation. If it complains about a field, delete that field from `scripts/datastore_schema.json` and run it again.
6. Wait 10-15 minutes. In the app's **Preview** tab search `helmet`, `monsoon jacket`, `gloves`. Results must show the title and description.

Exit check: run the 10 searches in `docs/SEARCH_TESTS.md` in Preview and record pass/fail in that file.

---

## 7. Service account (skip if your admin created it)

```bash
gcloud iam service-accounts create $SERVICE_ACCOUNT_NAME --display-name="RE assistant tools"
for r in roles/discoveryengine.viewer roles/dialogflow.client roles/logging.logWriter; do
  gcloud projects add-iam-policy-binding $PROJECT_ID     --member="serviceAccount:$FUNCTIONS_SERVICE_ACCOUNT" --role="$r"
done
```

---

## 8. Deploy the tool functions

All four functions share one folder (`functions/`): the same code, deployed four times with different entry points. The script copies the catalog JSON in, deploys, then prints the URLs.

```bash
source scripts/env.sh
bash functions/deploy_all.sh                 # all four (about 2-3 min each)
bash functions/deploy_all.sh get_product     # or just one, after a change
```

The tools stay **private** (`--no-allow-unauthenticated`): only you and the agent can call them. Check them with your own identity token:

```bash
bash functions/smoke_test.sh
```

It runs 9 checks: gender filter, budget, pink-boots relax, gift under budget, Agent Search in use, compare, Ladakh bundle, delivery, and a bad-input 400. All must say PASS. The "uses Agent Search" check fails if `CATALOG` was empty at deploy time or indexing hasn't finished; the function then quietly falls back to local ranking, so nothing breaks.

A single manual call, if you want to see the JSON:
```bash
URL=$(gcloud functions describe search_products --region=$REGION --gen2 --format="value(serviceConfig.uri)")
curl -s -X POST "$URL" -H "Authorization: Bearer $(gcloud auth print-identity-token)"   -H "Content-Type: application/json"   -d '{"category":"Riding Jackets","waterproof":true,"price_max":9000,"bike_model":"himalayan-450"}' | python3 -m json.tool
```

Exit check: `smoke_test.sh` prints `9 passed, 0 failed`.

Logs: Console -> Cloud Run -> pick the function -> Logs. Each call logs one line `{"tool": ..., "status": ..., "ms": ...}`.

---

## 9. Create the agent

Follow **`agent/README.md`**. It walks through the console clicks: create the agent, paste the playbook, add the four OpenAPI tools and two function tools, choose the model, test in the simulator, then export the agent zip into the repo.

Before you start, render the tool specs with your project id and region:
```bash
bash scripts/render_agent_tools.sh           # writes agent/build/*.yaml
```
and let the agent call the private functions:
```bash
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
DF_AGENT="service-${PROJECT_NUMBER}@gcp-sa-dialogflow.iam.gserviceaccount.com"
for f in search_products search_catalog get_product store_info; do
  gcloud functions add-invoker-policy-binding $f --region=$REGION --member="serviceAccount:$DF_AGENT"
done
```
(If this says the service agent doesn't exist, create the agent first (agent/README.md step 1), then run it again.)

Exit check: the 10 conversations in `docs/CONVERSATIONS.md` work in the simulator, with the right tool calls and no invented facts.

---

## 10. Deploy the store front + chat (`shop`)

The store runs on Cloud Run as one container (the repo-root `Dockerfile`). Its server calls the agent with `detectIntent`, so the browser never sees project credentials, and our own chat UI draws the carousels, comparisons and bundles from the agent's tool results.

1. Put the agent ID in `scripts/env.sh` (`AGENT_ID`, agent/README.md step 9) and run `source scripts/env.sh`.
2. Deploy (Cloud Build builds the container; the first build takes about 5-8 minutes):
```bash
ACCESS_CODE=pick-a-code bash scripts/deploy_shop.sh
```
   It prints the public URL. The shop runs as `re-assistant-sa`, which already has `roles/dialogflow.client`.
3. Open the URL on a laptop and a phone. The chat asks for the access code once per browser session.
4. Run the full test set against the live site:
```bash
BASE=<the URL> ACCESS_CODE=pick-a-code node scripts/run_test_prompts.mjs
```
   Some checks are worded for the mock (for example the exact clarifying question), so a few may differ with the real agent. Send me the output and I'll sort real problems from wording differences.

Useful variations:
- `PROVIDER=mock bash scripts/deploy_shop.sh`: deploy the store with the rule-based assistant (no agent needed), e.g. to show the UI before the agent is ready.
- `PUBLIC=0 bash scripts/deploy_shop.sh`: private service. View it with `gcloud run services proxy shop --region=$REGION` (works only on your machine).
- Logs: Console -> Cloud Run -> shop -> Logs. Each chat turn logs `[assistant] dialogflow answered in N ms tools=...`. If the agent fails, it logs the error and the shopper gets a mock answer instead (`mock-fallback`).

If `--allow-unauthenticated` is blocked by org policy: ask the admin for an exception on the `shop` service only, or use `PUBLIC=0` as above.
If `gcloud run deploy --source` is denied: you are missing `roles/serviceusage.serviceUsageConsumer`, `roles/cloudbuild.builds.editor` or `roles/artifactregistry.writer` (the earlier build had to fall back to a function here).

---

### Switching from Google's Conversational Messenger
If you first put the agent on a page with the `<df-messenger>` widget, replace it with this store and chat. Messenger fails after Google's 30-minute session timeout, and it can't show kit rows, typing suggestions or memory. Steps: **docs/CHANGES_2026-12.md section 5**.

---

## 11. Before the demo

```bash
gcloud run services update shop --region=$REGION --min-instances=1
MIN_INSTANCES=1 bash functions/deploy_all.sh
```
- Run every prompt in `docs/TEST_PROMPTS.md` on the public URL; recheck every price in confirmations.
- Record the backup video.
- After the demo, set min-instances back to 0: `gcloud run services update shop --region=$REGION --min-instances=0` and `bash functions/deploy_all.sh`.

---

## 12. Clean up when finished

```bash
source scripts/env.sh
bash scripts/cleanup.sh
gcloud run services delete shop --region=$REGION --quiet
```
Then in the console: delete the Agent Search app and data store, delete the agent, remove any public access, and check Billing shows costs stopping.

---

## 13. Troubleshooting (from the earlier build)

| Symptom | Cause | Fix |
|---|---|---|
| `PERMISSION_DENIED` enabling an API | No Service Usage Admin | Admin enables APIs (step 4) |
| Function deploy: "cannot act as service account" | Missing Service Account User on `re-assistant-sa` | Ask for `roles/iam.serviceAccountUser` |
| Function deploy fails in Cloud Build | Default compute SA lacks build rights (newer projects) | Admin grants `roles/cloudbuild.builds.builder` to `<PROJECT_NUMBER>-compute@developer.gserviceaccount.com` |
| Search import fails for every row | Wrong data type | Re-import as Structured (Tabular) |
| Tool returns 500 after a new session | Variable empty | `source scripts/env.sh`, check echo, redeploy |
| Agent shows `$session.params...` | Value never passed | Use tools, not flows (already the design) |
| Agent tool call gets 403 | Dialogflow service agent cannot invoke function | Step 9.3 invoker binding |
| Price in reply differs from card | Model wrote a number itself | Add case to test set; tighten playbook rule |
| First reply slow | Cold start | min-instances=1 on demo day |
