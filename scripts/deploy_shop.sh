#!/usr/bin/env bash
# Build and deploy the store front + chat API to Cloud Run as "shop".
#   source scripts/env.sh && ACCESS_CODE=pick-a-code bash scripts/deploy_shop.sh
# Options (env vars): PROVIDER=dialogflow|mock (default dialogflow), ACCESS_CODE, DAILY_MSG_LIMIT (60),
#   PUBLIC=1 (default) to allow unauthenticated access, MIN_INSTANCES (0; use 1 on demo day)
set -euo pipefail
cd "$(dirname "$0")/.."

: "${PROJECT_ID:?run 'source scripts/env.sh' first}"
: "${REGION:?run 'source scripts/env.sh' first}"
: "${FUNCTIONS_SERVICE_ACCOUNT:?run 'source scripts/env.sh' first}"
PROVIDER="${PROVIDER:-dialogflow}"
if [[ "$PROVIDER" == "dialogflow" && ( -z "${AGENT_ID:-}" || "$AGENT_ID" == TODO* ) ]]; then
  echo "AGENT_ID is not set in scripts/env.sh (agent/README.md step 9). Or deploy with PROVIDER=mock."; exit 1
fi
if [[ -z "${ACCESS_CODE:-}" ]]; then
  echo "WARNING: no ACCESS_CODE set: anyone with the link can use the chat (still limited per session per day)."
fi

AUTH_FLAG="--allow-unauthenticated"
[[ "${PUBLIC:-1}" == "1" ]] || AUTH_FLAG="--no-allow-unauthenticated"

gcloud run deploy shop \
  --source . \
  --region="$REGION" \
  --service-account="$FUNCTIONS_SERVICE_ACCOUNT" \
  --set-env-vars="PROVIDER=$PROVIDER,PROJECT_ID=$PROJECT_ID,AGENT_LOCATION=$REGION,AGENT_ID=${AGENT_ID:-},ACCESS_CODE=${ACCESS_CODE:-},DAILY_MSG_LIMIT=${DAILY_MSG_LIMIT:-60}" \
  --memory=1Gi \
  --cpu=1 \
  --min-instances="${MIN_INSTANCES:-0}" \
  --max-instances=3 \
  --concurrency=40 \
  --timeout=60 \
  $AUTH_FLAG \
  --quiet

URL=$(gcloud run services describe shop --region="$REGION" --format='value(status.url)')
echo
echo "Shop is live at: $URL"
echo "Test it:  BASE=$URL ACCESS_CODE=${ACCESS_CODE:-} node scripts/run_test_prompts.mjs"
