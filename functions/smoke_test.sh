#!/usr/bin/env bash
# Calls each deployed function with your identity token and checks the answers.
#   source scripts/env.sh && bash functions/smoke_test.sh
set -uo pipefail
: "${REGION:?run 'source scripts/env.sh' first}"
TOKEN=$(gcloud auth print-identity-token)
pass=0; fail=0

url() { gcloud functions describe "$1" --region="$REGION" --gen2 --format='value(serviceConfig.uri)'; }

check() { # name, function, json body, python expression over `r` (parsed JSON) and `s` (status)
  local name=$1 fn=$2 body=$3 expr=$4
  local start=$(date +%s%N)
  local out status
  out=$(curl -s -w '\n%{http_code}' -X POST "$(url "$fn")" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "$body")
  status=$(echo "$out" | tail -n1); out=$(echo "$out" | sed '$d')
  local ms=$(( ($(date +%s%N) - start) / 1000000 ))
  if python3 -c "import json,sys; s=$status; r=json.loads(sys.argv[1]); sys.exit(0 if ($expr) else 1)" "$out" 2>/dev/null; then
    echo "PASS ($ms ms) $name"; pass=$((pass+1))
  else
    echo "FAIL ($ms ms) $name  -> HTTP $status ${out:0:300}"; fail=$((fail+1))
  fi
}

check "women's gloves only women/unisex" search_products '{"category":"Gloves","gender":"women"}' \
  's==200 and r["results"] and all(p["gender"] in ("women","unisex") for p in r["results"])'
check "monsoon jacket under 9000 for Himalayan" search_products '{"category":"Riding Jackets","waterproof":true,"price_max":9000,"bike_model":"himalayan-450"}' \
  's==200 and r["results"] and all(p["price"]<=9000 for p in r["results"])'
check "pink boots -> graceful relax" search_products '{"category":"Boots","color":"pink"}' \
  's==200 and r["relaxed"]==["color"]'
check "gift under 3000 for Classic 350" search_catalog '{"query":"gift for a classic 350 rider","price_max":3000,"bike_model":"classic-350","gift":true}' \
  's==200 and r["results"] and all(p["price"]<=3000 for p in r["results"])'
check "search_catalog uses Agent Search" search_catalog '{"query":"waterproof monsoon jacket"}' \
  's==200 and r["source"]=="agent-search"'
check "compare two helmets" get_product '{"ids":["RE-HLM-001","RE-HLM-005"],"mode":"compare"}' \
  's==200 and len(r["products"])==2'
check "Ladakh bundle" get_product '{"mode":"bundle","goal":"high-altitude","gender":"men","size":"L","bike_model":"himalayan-450"}' \
  's==200 and len(r["bundle"]["items"])>=5'
check "delivery 452001" store_info '{"type":"delivery","pincode":"452001"}' \
  's==200 and r["result"]["city"]=="Indore"'
check "bad input -> 400 with message" search_products '{"price_max":"abc"}' \
  's==400 and "price_max" in r["error"]'

echo; echo "$pass passed, $fail failed"
echo "(search_catalog 'Agent Search' fails until CATALOG is set and indexing has finished; it then falls back to local ranking.)"
[ "$fail" -eq 0 ]
