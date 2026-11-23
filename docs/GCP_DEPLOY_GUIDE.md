# GCP deploy guide: run the RE Shopping Assistant on your Google Cloud project

Who this is for: you, on the machine that has Google Cloud access, after the code has been pushed to GitHub.
Where to run it: **Google Cloud Shell** in the browser (console.cloud.google.com, then the `>_` icon at the top right). It already has `gcloud`, `git`, Node and Python, so you install nothing on that machine.

> Status: written before the build. The order of steps and the console clicks are final. File and folder names marked *(build)* are produced during the build, and this guide is updated at the end of each milestone so it matches the repo exactly.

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
python3 scripts/validate_data.py          # (build) must print 0 errors
gcloud storage buckets create gs://$BUCKET --location=$REGION
gcloud storage cp data/catalog_jsonlines.json gs://$BUCKET/   # (build) file name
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
4. Copy the **data store ID** (looks like `re-catalog_1234567890`). Put it in `scripts/env.sh` as `CATALOG`, then `source scripts/env.sh` again.
5. Apply the schema (makes fields searchable and retrievable):
```bash
curl -X PATCH \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "Content-Type: application/json" \
  -H "X-Goog-User-Project: $PROJECT_ID" \
  "https://discoveryengine.googleapis.com/v1beta/projects/$PROJECT_ID/locations/global/collections/default_collection/dataStores/$CATALOG/schemas/default_schema" \
  -d @scripts/datastore_schema.json        # (build)
```
6. Wait 10-15 minutes. In the app's **Preview** tab search `helmet`, `monsoon jacket`, `gloves`. Results must show name, price and description.

Exit check: the 10 searches in `docs/SEARCH_TESTS.md` *(build)* return the expected items.

---

## 7. Service account (skip if your admin created it)

```bash
gcloud iam service-accounts create $SERVICE_ACCOUNT_NAME --display-name="RE assistant tools"
for r in roles/discoveryengine.viewer roles/dialogflow.client roles/logging.logWriter; do
  gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:$FUNCTIONS_SERVICE_ACCOUNT" --role="$r"
done
```

---

## 8. Deploy the tool functions

Order matters: deploy, then copy the URL into env.sh, then the next one.

```bash
source scripts/env.sh
bash functions/deploy_all.sh              # (build) deploys search_products, search_catalog, get_product, store_info
```

What the script runs for each function (for reference):
```bash
gcloud functions deploy search_products --gen2 --region=$REGION \
  --runtime=python312 --source=functions/search_products --entry-point=main \
  --trigger-http --service-account=$FUNCTIONS_SERVICE_ACCOUNT \
  --set-env-vars=PROJECT_ID=$PROJECT_ID,SEARCH_DATASTORE_LOCATION=$SEARCH_DATASTORE_LOCATION,CATALOG=$CATALOG \
  --min-instances=0 --max-instances=3 --no-allow-unauthenticated
```

The tools stay **private**: only the agent may call them (step 9.3). Test them with your own identity token:
```bash
URL=$(gcloud functions describe search_products --region=$REGION --gen2 --format="value(serviceConfig.uri)")
curl -s -X POST "$URL" \
  -H "Authorization: Bearer $(gcloud auth print-identity-token)" \
  -H "Content-Type: application/json" \
  -d '{"query":"monsoon jacket","bike_model":"Himalayan","price_max":9000}' | python3 -m json.tool
```

Exit check: each tool returns correct JSON in under ~2 s (warm), and a clear error message for bad input (e.g. `{"price_max":"abc"}`).

---

## 9. Create the agent

### 9.1 Create and restore
1. Console -> **Conversational Agents** (dialogflow.cloud.google.com/cx or the "Agent Builder / Conversational Agents" page).
2. **Create agent** -> **Build your own** -> name `re-gear-agent`, location **asia-south1**, time zone Asia/Kolkata, language English.
3. Agent settings -> **Restore** -> upload `agent/re-gear-agent.zip` *(build)*. This brings the playbook, instructions and the three tools.

### 9.2 Pick the model
Agent settings -> **Generative AI** -> model: choose the newest Gemini listed that is **not 2.5** (2.5 retires 23 Dec 2026). Write the exact model name in `docs/HANDOVER.md`.

### 9.3 Point the tools at your functions
For each tool (Tools tab): open it, replace the server URL in the OpenAPI schema with your function URL, and set **Authentication -> Service agent auth -> ID token**. Then give the Dialogflow service agent permission to call the functions:
```bash
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
DF_AGENT="service-${PROJECT_NUMBER}@gcp-sa-dialogflow.iam.gserviceaccount.com"
for f in search_products search_catalog get_product store_info; do
  gcloud functions add-invoker-policy-binding $f --region=$REGION --member="serviceAccount:$DF_AGENT"
done
```

### 9.4 Test in the simulator
Run the 10 hand-written conversations in `docs/CONVERSATIONS.md` *(build)*. Each must call the right tool and invent nothing (check every price against the tool result).

---

## 10. Deploy the store front + chat (`shop`)

The store front calls the agent from its server side (Dialogflow `detectIntent`), so the browser never sees project credentials and our own chat UI can draw carousels, comparisons and bundles.

1. Put the agent ID into env: Agent settings -> copy the agent ID -> add `export AGENT_ID=...` to `scripts/env.sh`, re-source.
2. Deploy:
```bash
bash web/deploy_shop.sh                   # (build)
```
which runs roughly:
```bash
gcloud run deploy shop --source=web --region=$REGION \
  --service-account=$FUNCTIONS_SERVICE_ACCOUNT \
  --set-env-vars=PROVIDER=dialogflow,PROJECT_ID=$PROJECT_ID,AGENT_LOCATION=$REGION,AGENT_ID=$AGENT_ID,ACCESS_CODE=<pick-one>,DAILY_MSG_LIMIT=60 \
  --min-instances=0 --max-instances=3 --allow-unauthenticated
```
3. Open the printed URL on a laptop and a phone.

If `--allow-unauthenticated` is blocked by org policy: ask the admin for an exception on the `shop` service only, or deploy without it and demo through `gcloud run services proxy shop --region=$REGION` (works only on your machine).
If `gcloud run deploy --source` is denied: you are missing `roles/serviceusage.serviceUsageConsumer` or Cloud Build rights; ask for them (the earlier build had to fall back to a function here).

---

## 11. Before the demo

```bash
gcloud run services update shop --region=$REGION --min-instances=1
for f in search_products search_catalog get_product store_info; do
  gcloud functions deploy $f --gen2 --region=$REGION --min-instances=1 --source=functions/$f --update-env-vars=X=1
done
```
- Run every prompt in `docs/TEST_PROMPTS.md` on the public URL; recheck every price in confirmations.
- Record the backup video.
- After the demo, set min-instances back to 0 (same commands with `0`).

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
