#!/usr/bin/env bash
# Run ONLY when testing is finished. Source env.sh first. Review function names before running.
source "$(dirname "$0")/env.sh"
for f in search_products search_catalog get_product store_info; do
  gcloud functions delete "$f" --region="$REGION" --gen2 --quiet
done
gcloud storage rm -r "gs://${BUCKET}"
echo "Now delete in the console: Agent Search app + data store, the Conversational Agents agent. Then confirm billing stopped."
