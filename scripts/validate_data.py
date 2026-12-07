"""Validate the demo data in /data. Exit code 0 = no errors.

Checks (playbook Phase 1): unique ids, required fields, allowed values only, numbers stored
as numbers, consistent stock, valid cross-references, image files that exist, plus
coverage checks so every prompt in docs/TEST_PROMPTS.md has data to answer from.

    python scripts/validate_data.py
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
PUBLIC = ROOT / "web" / "public"

CATEGORIES = {"Riding Jackets", "Riding Pants", "Helmets", "Gloves", "Boots", "Luggage", "Protection",
              "Bike Accessories", "Tees", "Hoodies", "Caps", "Merchandise"}
DEPARTMENTS = {"Gear", "Apparel", "Accessories", "Merch"}
GENDERS = {"men", "women", "unisex"}
SEASONS = {"all-season", "summer", "monsoon", "winter"}
RIDERS = {"touring", "adventure", "urban", "cruiser", "off-road"}
REQUIRED = ["id", "name", "department", "category", "subcategory", "gender", "price", "mrp", "rating",
            "reviewCount", "sizes", "sizeStock", "stock", "colors", "material", "season", "riderType",
            "fitment", "compatibleBikes", "tags", "features", "images", "description"]

errors: list[str] = []
warnings: list[str] = []


def err(msg: str) -> None:
    errors.append(msg)


def load(name: str):
    path = DATA / name
    if not path.exists():
        err(f"missing file data/{name}")
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        err(f"data/{name}: invalid JSON ({e})")
        return None


def is_num(v) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def main() -> int:
    products = load("products.json") or []
    bikes = load("bikes.json") or []
    offers = load("offers.json") or []
    guides = load("sizeGuides.json") or {}
    pins = load("pincodes.json") or []
    profiles = load("profiles.json") or []

    bike_ids = {b["id"] for b in bikes}
    if len(bike_ids) != len(bikes):
        err("bikes.json: duplicate bike ids")

    real = any(p.get("source") == "re-export" for p in products)
    if not 60 <= len(products) <= 2000:
        err(f"products.json: {len(products)} products, expected 60-2000")
    names = [p.get("name") for p in products]
    if len(names) != len(set(names)):
        warnings.append("products.json: some product names repeat (fine for real exports with colour variants)")

    seen: set[str] = set()
    for p in products:
        pid = p.get("id", "<no id>")
        for f in REQUIRED:
            v = p.get(f)
            if v is None or v == "" or (isinstance(v, (list, dict)) and not v and f not in ("compatibleBikes",)):
                err(f"{pid}: missing or empty '{f}'")
        if pid in seen:
            err(f"{pid}: duplicate id")
        seen.add(pid)
        if not re.fullmatch(r"RE-[A-Z]{3}-\d{3}", pid):
            err(f"{pid}: id format should be RE-XXX-000")
        if p.get("category") not in CATEGORIES:
            err(f"{pid}: unknown category {p.get('category')!r}")
        if p.get("department") not in DEPARTMENTS:
            err(f"{pid}: unknown department {p.get('department')!r}")
        if p.get("gender") not in GENDERS:
            err(f"{pid}: gender must be one of {sorted(GENDERS)}")
        for s in p.get("season", []):
            if s not in SEASONS:
                err(f"{pid}: unknown season {s!r}")
        for r in p.get("riderType", []):
            if r not in RIDERS:
                err(f"{pid}: unknown riderType {r!r}")
        for f in ("price", "mrp", "rating", "reviewCount", "stock"):
            if not is_num(p.get(f)):
                err(f"{pid}: '{f}' must be a number")
        if is_num(p.get("price")) and is_num(p.get("mrp")):
            if p["price"] <= 0:
                err(f"{pid}: price must be > 0")
            if p["price"] > p["mrp"]:
                err(f"{pid}: price {p['price']} above mrp {p['mrp']}")
            expected = round((p["mrp"] - p["price"]) * 100 / p["mrp"]) if p["mrp"] > p["price"] else 0
            if p.get("discountPct") != expected:
                err(f"{pid}: discountPct {p.get('discountPct')} should be {expected}")
        if is_num(p.get("rating")) and not 0 <= p["rating"] <= 5:
            err(f"{pid}: rating out of range")
        ss = p.get("sizeStock", {})
        if set(ss) != set(p.get("sizes", [])):
            err(f"{pid}: sizeStock keys do not match sizes")
        if any(not isinstance(q, int) or q < 0 for q in ss.values()):
            err(f"{pid}: sizeStock values must be non-negative integers")
        if is_num(p.get("stock")) and p["stock"] != sum(ss.values()):
            err(f"{pid}: stock {p['stock']} != sum of sizeStock {sum(ss.values())}")
        cb = p.get("compatibleBikes", [])
        if (p.get("fitment") == "specific") != bool(cb):
            err(f"{pid}: fitment '{p.get('fitment')}' inconsistent with compatibleBikes")
        for b in cb:
            if b not in bike_ids:
                err(f"{pid}: unknown bike {b!r}")
        for img in p.get("images", []):
            if img.startswith("https://"):
                continue  # remote photo (real export); next.config.ts allows its host automatically
            if not img.startswith("/"):
                err(f"{pid}: image must be an https:// URL or a path under web/public: {img}")
            elif not (PUBLIC / img.lstrip("/")).exists():
                err(f"{pid}: image file missing web/public{img} (run scripts/make_placeholders.py)")
        if "royal enfield" in p.get("name", "").lower():
            err(f"{pid}: product names must not use the brand name")

    for o in offers:
        for f in ("id", "code", "title", "type", "value", "minOrder", "appliesTo", "validTill"):
            if f not in o:
                err(f"offer {o.get('id')}: missing '{f}'")
        if o.get("type") not in ("flat", "percent"):
            err(f"offer {o.get('id')}: type must be flat or percent")
        if not is_num(o.get("value")) or not is_num(o.get("minOrder")):
            err(f"offer {o.get('id')}: value/minOrder must be numbers")

    for key, g in guides.items():
        if not g.get("rows"):
            err(f"sizeGuides.{key}: no rows")

    codes = [x.get("pincode") for x in pins]
    if len(codes) != len(set(codes)):
        err("pincodes.json: duplicate pincode")
    for x in pins:
        if not re.fullmatch(r"\d{6}", str(x.get("pincode", ""))):
            err(f"pincode {x.get('pincode')!r}: must be 6 digits as a string")
        if x.get("deliverable") and not is_num(x.get("days")):
            err(f"pincode {x.get('pincode')}: deliverable but no 'days'")

    for pr in profiles:
        if pr.get("bike") not in bike_ids:
            err(f"profile {pr.get('id')}: unknown bike {pr.get('bike')!r}")
        for rid in pr.get("recentlyViewed", []):
            if rid not in seen:
                err(f"profile {pr.get('id')}: recentlyViewed id {rid} not in catalog")

    # ---- coverage: every TEST_PROMPTS case must have data to answer from ----
    def any_p(pred) -> bool:
        return any(pred(p) for p in products)

    def fits(p, bike):
        return p["fitment"] == "universal" or bike in p["compatibleBikes"]

    coverage = {
        "#1 waterproof jacket under 9000 (Himalayan rider)": lambda p: p["category"] == "Riding Jackets"
            and p["waterproof"] and p["price"] <= 9000 and p["gender"] in ("men", "unisex"),
        "#1 Himalayan-specific accessory": lambda p: "himalayan-450" in p["compatibleBikes"],
        "#2 helmets (>=5)": None,
        "#5 gift under 3000 that fits a Classic 350": lambda p: "gift" in p["tags"] and p["price"] <= 3000
            and p["category"] == "Bike Accessories" and fits(p, "classic-350"),
        "#6 women's riding gloves (>=2)": None,
        "#7 men's black hoodie in L, in stock": lambda p: p["category"] == "Hoodies"
            and p["gender"] in ("men", "unisex") and "Black" in p["colors"] and p["sizeStock"].get("L", 0) > 0,
        "#8 Ladakh layers: thermal + high-altitude jacket + winter gloves": None,
        "#13 winter gloves": lambda p: p["category"] == "Gloves" and "winter" in p["season"],
        "low-stock item (<=3 in a size)": lambda p: any(0 < q <= 3 for q in p["sizeStock"].values()),
        "discounted item": lambda p: p["price"] < p["mrp"],
    }
    # With a real export the catalog is what the client sells: missing coverage is a warning, not an error.
    cover_fail = (lambda m: warnings.append(m + " (real catalog: check test prompts)")) if real else err
    for name, pred in coverage.items():
        if pred is not None and not any_p(pred):
            cover_fail(f"coverage {name}: no matching product")
    if sum(p["category"] == "Helmets" for p in products) < 5:
        cover_fail("coverage #2: fewer than 5 helmets")
    if sum(p["category"] == "Gloves" and p["gender"] == "women" for p in products) < 2:
        cover_fail("coverage #6: fewer than 2 women's gloves")
    if not (any_p(lambda p: "thermal" in p["tags"] and p["category"] in ("Protection", "Tees"))
            and any_p(lambda p: p["category"] == "Riding Jackets" and "high-altitude" in p["tags"])
            and any_p(lambda p: p["category"] == "Gloves" and "winter" in p["season"])):
        cover_fail("coverage #8: Ladakh layering set incomplete")
    if not any(x["pincode"] == "452001" and x["deliverable"] for x in pins):
        cover_fail("coverage #16: pincode 452001 missing or not deliverable")
    if any_p(lambda p: "pink" in " ".join(p["colors"]).lower() and p["category"] == "Boots"):
        warnings.append("coverage #12 expects NO pink boots (graceful no-result test)")

    cats = {c: sum(p["category"] == c for p in products) for c in sorted(CATEGORIES)}
    print(f"{len(products)} products | " + ", ".join(f"{c}: {n}" for c, n in cats.items()))
    print(f"{len(bikes)} bikes, {len(offers)} offers, {len(guides)} size guides, {len(pins)} pincodes, "
          f"{len(profiles)} profiles")
    for w in warnings:
        print("WARN ", w)
    for e in errors:
        print("ERROR", e)
    print(f"\n{len(errors)} errors, {len(warnings)} warnings")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
