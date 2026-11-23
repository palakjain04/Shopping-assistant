"""Local tests for the tool functions. No cloud, no pip installs needed.

    python functions/tests/test_functions.py

functions_framework is stubbed so main.py can be imported; requests are faked.
"""
from __future__ import annotations

import json
import os
import sys
import types
from pathlib import Path

HERE = Path(__file__).resolve().parent
FUNCS = HERE.parent
ROOT = FUNCS.parent
sys.path.insert(0, str(FUNCS))
os.environ["CATALOG_DATA_DIR"] = str(ROOT / "data")
os.environ.pop("CATALOG", None)  # no Agent Search locally -> local ranking

stub = types.ModuleType("functions_framework")
stub.http = lambda f: f  # type: ignore[attr-defined]
sys.modules["functions_framework"] = stub

import main  # noqa: E402
from logic import BadRequest, Catalog, run_tool  # noqa: E402

CAT = Catalog.load(ROOT / "data")
failures: list[str] = []
passed = 0


class FakeArgs(dict):
    def to_dict(self):
        return dict(self)


class FakeRequest:
    def __init__(self, body=None, method="POST", args=None, raw_invalid=False):
        self.method = method
        self._body = body
        self.args = FakeArgs(args or {})
        self._invalid = raw_invalid

    def get_json(self, silent=False):
        return None if self._invalid else self._body


def check(name: str, cond: bool, detail: str = "") -> None:
    global passed
    if cond:
        passed += 1
    else:
        failures.append(f"{name} {detail}")


def call(fn, body=None, **kw):
    text, status, headers = fn(FakeRequest(body, **kw))
    return status, json.loads(text)


# ---------------------------------------------------------------- happy paths
s, r = call(main.search_products, {"category": "Gloves", "gender": "women"})
check("women's gloves: 200", s == 200)
check("women's gloves: only women/unisex", all(p["gender"] in ("women", "unisex") for p in r["results"]))
check("women's gloves: women first", r["results"][0]["gender"] == "women")

s, r = call(main.search_products, {"category": "Riding Jackets", "waterproof": True, "price_max": 9000, "bike_model": "Himalayan 450"})
check("monsoon jacket <= 9000", s == 200 and r["results"] and all(p["price"] <= 9000 and p["waterproof"] for p in r["results"]), str(r)[:200])
check("bike name accepted and normalised", r["applied"].get("bike_model") == "himalayan-450")

s, r = call(main.search_products, {"category": "Boots", "color": "pink"})
check("pink boots relaxed", r["relaxed"] == ["color"] and all(p["category"] == "Boots" for p in r["results"]))

s, r = call(main.search_products, {"category": "Hoodies", "gender": "men", "size": "l", "color": "Black"})
check("hoodie size normalised + in stock", all("L" in p["sizesInStock"] for p in r["results"]) and r["results"])

s, r = call(main.search_catalog, {"query": "gift for my brother classic 350", "price_max": 3000, "bike_model": "classic-350", "gender": "men", "gift": True})
check("gift: <= 3000", all(p["price"] <= 3000 for p in r["results"]))
check("gift: fits classic 350", all(p["fitment"] == "universal" or "classic-350" in p["compatibleBikes"] for p in r["results"]))
check("gift: local source without Agent Search", r["source"] == "local")

s, r = call(main.get_product, {"ids": ["RE-HLM-001", "RE-HLM-005"], "mode": "compare"})
check("compare 2", s == 200 and [p["id"] for p in r["products"]] == ["RE-HLM-001", "RE-HLM-005"])

s, r = call(main.get_product, {"mode": "bundle", "goal": "high-altitude", "gender": "men", "size": "L", "bike_model": "himalayan-450"})
b = r["bundle"]
check("bundle total = sum", b["total"] == sum(CAT.by_id[i["product"]["id"]]["price"] for i in b["items"]))
check("bundle no women's items", all(i["product"]["gender"] != "women" for i in b["items"]))

s, r = call(main.get_product, {"mode": "bundle", "goal": "high-altitude", "gender": "men", "budget": 30000})
check("bundle under budget", not r["bundle"]["overBudget"] and r["bundle"]["total"] <= 30000, str(r["bundle"]["total"]))

s, r = call(main.get_product, {"ids": ["RE-JKT-002"], "mode": "complete_the_kit"})
check("complete the kit", len(r["products"]) >= 3 and all(p["id"] != "RE-JKT-002" for p in r["products"]))

s, r = call(main.get_product, {"ids": "RE-HLM-002", "mode": "size_guide"})
check("size guide via comma string", r["key"] == "helmets" and r["guide"])

s, r = call(main.get_product, None, method="GET", args={"ids": "RE-JKT-001,RE-NOPE-999"})
check("GET details + unknown id reported", s == 200 and r["unknown"] == ["RE-NOPE-999"] and r["products"][0]["price"] == 8490)

s, r = call(main.store_info, {"type": "delivery", "pincode": "452001"})
check("delivery Indore", r["result"]["city"] == "Indore" and r["result"]["deliverable"])
s, r = call(main.store_info, {"type": "offers"})
check("offers", len(r["offers"]) == 4)

# ---------------------------------------------------------------- bad input -> 400 with a clear message
for name, fn, body, expect in [
    ("price not a number", main.search_products, {"price_max": "abc"}, "price_max"),
    ("unknown category", main.search_products, {"category": "Spaceships"}, "category"),
    ("unknown bike", main.search_products, {"bike_model": "flying car"}, "bike_model"),
    ("min > max", main.search_products, {"price_min": 5000, "price_max": 100}, "price_min"),
    ("catalog without query", main.search_catalog, {"price_max": 100}, "query"),
    ("compare with one id", main.get_product, {"ids": ["RE-HLM-001"], "mode": "compare"}, "compare"),
    ("bad mode", main.get_product, {"ids": ["RE-HLM-001"], "mode": "teleport"}, "mode"),
    ("delivery without pincode", main.store_info, {"type": "delivery"}, "pincode"),
    ("body not an object", main.search_products, ["x"], "JSON object"),
]:
    s, r = call(fn, body)
    check(f"400: {name}", s == 400 and expect in r.get("error", ""), f"got {s} {r}")
s, r = call(main.search_products, raw_invalid=True)
check("400: no JSON body", s == 400 and "JSON" in r["error"])

print(f"{passed} passed, {len(failures)} failed")
for f in failures:
    print("FAIL", f)
sys.exit(1 if failures else 0)
