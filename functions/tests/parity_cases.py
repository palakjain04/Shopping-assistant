"""Reads [{tool, args}] JSON on stdin, runs the Python tool logic, prints results as JSON.
Used by scripts/check_tool_parity.mjs (no validation layer: cases are already valid)."""
import json
import sys
from pathlib import Path

FUNCS = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(FUNCS))
import logic as L  # noqa: E402

cat = L.Catalog.load(FUNCS.parent / "data")
cases = json.load(sys.stdin)
out = []
for c in cases:
    fn = {"search_products": L.search_products, "search_catalog": L.search_catalog, "get_product": L.get_product, "store_info": L.store_info}[c["tool"]]
    out.append(fn(cat, dict(c["args"])))
json.dump(out, sys.stdout)
