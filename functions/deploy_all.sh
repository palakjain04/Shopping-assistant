#!/usr/bin/env bash
# Deploy the four tool functions (private, gen2, Python 3.12) from this folder.
#   source scripts/env.sh && bash functions/deploy_all.sh            (all four)
#   source scripts/env.sh && bash functions/deploy_all.sh get_product (just one)
set -euo pipefail
cd "$(dirname "$0")"

: "${PROJECT_ID:?run 'source scripts/env.sh' first}"
: "${REGION:?run 'source scripts/env.sh' first}"
: "${FUNCTIONS_SERVICE_ACCOUNT:?run 'source scripts/env.sh' first}"
: "${SEARCH_DATASTORE_LOCATION:=global}"
if [[ "$PROJECT_ID" == TODO* ]]; then echo "Fill PROJECT_ID in scripts/env.sh first"; exit 1; fi
if [[ -z "${CATALOG:-}" || "$CATALOG" == TODO* ]]; then
  echo "WARNING: CATALOG (data store id) not set. search_catalog will use local ranking instead of Agent Search."
  CATALOG=""
fi
MIN_INSTANCES="${MIN_INSTANCES:-0}"

# The functions read the catalog from ./data (copied fresh on every deploy)
rm -rf data && mkdir data
cp ../data/products.json ../data/bikes.json ../data/offers.json ../data/sizeGuides.json ../data/pincodes.json data/

FUNCS=("${@:-search_products search_catalog get_product store_info}")
for f in ${FUNCS[@]}; do
  echo "==> deploying $f"
  gcloud functions deploy "$f" \
    --gen2 \
    --region="$REGION" \
    --runtime=python312 \
    --source=. \
    --entry-point="$f" \
    --trigger-http \
    --no-allow-unauthenticated \
    --service-account="$FUNCTIONS_SERVICE_ACCOUNT" \
    --memory=512Mi \
    --timeout=30s \
    --min-instances="$MIN_INSTANCES" \
    --max-instances=3 \
    --set-env-vars="PROJECT_ID=$PROJECT_ID,SEARCH_DATASTORE_LOCATION=$SEARCH_DATASTORE_LOCATION,CATALOG=$CATALOG,SEARCH_ENGINE_ID=${SEARCH_ENGINE_ID:-}" \
    --quiet
done

echo
echo "Function URLs:"
for f in ${FUNCS[@]}; do
  echo "  $f: $(gcloud functions describe "$f" --region="$REGION" --gen2 --format='value(serviceConfig.uri)')"
done
echo
echo "Next: bash functions/smoke_test.sh"
