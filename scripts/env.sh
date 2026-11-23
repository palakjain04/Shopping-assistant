#!/usr/bin/env bash
# Source this before EVERY gcloud command (new shells forget everything):  source scripts/env.sh
# Fill in the TODO values. Never invent them; copy from your console.

export PROJECT_ID=TODO-your-project-id
export REGION=asia-south1
export SEARCH_DATASTORE_LOCATION=global
export BUCKET=${PROJECT_ID}-re-product-catalog
export SERVICE_ACCOUNT_NAME=re-assistant-sa
export FUNCTIONS_SERVICE_ACCOUNT=${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com

# Fill after the data store is created (guide step 6): the data store ID, e.g. re-catalog_1234567890
export CATALOG=TODO-datastore-id
# Optional: the search app (engine) ID; if set, search_catalog queries the app instead of the data store
export SEARCH_ENGINE_ID=

# Fill after the agent is created (guide step 9): Agent settings -> copy the agent ID
export AGENT_ID=TODO-agent-id

if [[ "$PROJECT_ID" == TODO* ]]; then
  echo "scripts/env.sh: PROJECT_ID is still TODO. Edit this file first."
  return 1 2>/dev/null || exit 1
fi
gcloud config set project "$PROJECT_ID" >/dev/null
echo "Env set: project=$PROJECT_ID region=$REGION catalog=${CATALOG} agent=${AGENT_ID}"
