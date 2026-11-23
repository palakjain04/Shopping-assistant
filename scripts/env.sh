#!/usr/bin/env bash
# Source this before EVERY gcloud command (new shells forget everything):  source scripts/env.sh
# Fill in the TODO values. Never invent them; copy from your console.

export PROJECT_ID=TODO-your-project-id
export REGION=asia-south1
export SEARCH_DATASTORE_LOCATION=global
export BUCKET=${PROJECT_ID}-re-product-catalog
export SERVICE_ACCOUNT_NAME=re-assistant-sa
export FUNCTIONS_SERVICE_ACCOUNT=${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com
# Fill after the data store is created (Phase 2):
export CATALOG=TODO-datastore-id
# Fill after functions are deployed (Phase 3):
# export CATALOG_URL="https://${REGION}-${PROJECT_ID}.cloudfunctions.net/search_products"

gcloud config set project "$PROJECT_ID"
echo "Env set for $PROJECT_ID in $REGION"
