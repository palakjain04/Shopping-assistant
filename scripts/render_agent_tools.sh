#!/usr/bin/env bash
# Fills your project id and region into the OpenAPI tool specs -> agent/build/*.yaml
#   source scripts/env.sh && bash scripts/render_agent_tools.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${PROJECT_ID:?run 'source scripts/env.sh' first}"
: "${REGION:?run 'source scripts/env.sh' first}"
mkdir -p agent/build
for f in agent/tools/*.yaml; do
  sed -e "s/__PROJECT_ID__/$PROJECT_ID/g" -e "s/__REGION__/$REGION/g" "$f" > "agent/build/$(basename "$f")"
  echo "agent/build/$(basename "$f")"
done
echo "Paste each file into Conversational Agents -> Tools -> Create (type OpenAPI). See agent/README.md step 4."
