"""Import Royal Enfield's product export into data/products.json.

The client sends an export of their store (CSV, JSON or JSONL). This maps it into our
catalog format so the store, the mock assistant, the Cloud Functions and the search index
all use the real products. It understands:
  * a simple sheet: one row per product (see docs/RE_EXPORT_TEMPLATE.csv), and
  * Shopify-style exports: one row per variant (size/colour), grouped by Handle.

    python scripts/import_re_export.py path/to/export.csv            # preview only, writes nothing
    python scripts/import_re_export.py path/to/export.csv --write     # replace data/products.json
    python scripts/import_re_export.py export.csv --write --keep-demo # keep the 75 demo products too
then:
    python scripts/build_jsonl.py && python scripts/validate_data.py

Rules: facts come only from the export. Missing ratings stay 0 (the UI then hides stars),
missing stock is set to 10 per size and reported, nothing else is invented.
Excel files: save as CSV first (File > Save As > CSV UTF-8).
"""
from __future__ import annotations

import argparse
import csv
import html
import json
import re
import sys
from collections import Counter, OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

# --- column names we recognise (lower-case, spaces/underscores ignored) --------------------
ALIASES = {
    "handle": ["handle", "id", "productid", "sku", "parentsku", "code"],
    "name": ["name", "title", "productname"],
    "category": ["category", "producttype", "type", "productcategory", "department", "collection"],
    "subcategory": ["subcategory", "subcategoryname", "style"],
    "gender": ["gender", "for", "fit"],
    "price": ["price", "sellingprice", "saleprice", "variantprice", "offerprice"],
    "mrp": ["mrp", "compareatprice", "variantcompareatprice", "listprice", "originalprice", "maximumretailprice"],
    "sizes": ["sizes", "size", "availablesizes", "option1value", "variantsize"],
    "colors": ["colors", "colours", "color", "colour", "option2value", "variantcolor"],
    "material": ["material", "fabric", "shell"],
    "description": ["description", "body", "bodyhtml", "body(html)", "productdescription", "details"],
    "features": ["features", "highlights", "keyfeatures", "bullets"],
    "images": ["images", "image", "imagesrc", "imageurls", "imageurl", "photos", "variantimage"],
    "stock": ["stock", "inventory", "quantity", "qty", "variantinventoryqty", "inventoryquantity"],
    "size_stock": ["sizestock", "stockbysize"],
    "bikes": ["compatiblebikes", "fitment", "bike", "bikes", "motorcycle", "compatibility"],
    "certification": ["certification", "certifications", "standard", "standards"],
    "tags": ["tags", "keywords"],
    "season": ["season"],
    "rider_type": ["ridertype", "ridingstyle", "usage"],
    "rating": ["rating", "averagerating", "stars"],
    "review_count": ["reviewcount", "reviews", "numberofreviews"],
    "url": ["url", "link", "productlink", "producturl"],
}

CATEGORY_RULES = [  # first match wins; checked against category + subcategory + name
    ("Helmets", r"helmet"),
    ("Gloves", r"glove|gauntlet"),
    ("Boots", r"\bboot|\bshoe|sneaker|footwear"),
    ("Hoodies", r"hoodie|sweatshirt|fleece|pullover"),
    ("Tees", r"t-?shirt|\btee\b|\bshirt|polo|henley"),
    ("Caps", r"\bcap\b|\bcaps\b|beanie|\bhat\b|bandana"),
    ("Riding Pants", r"\bpant|trouser|jeans|riding denim"),
    ("Riding Jackets", r"jacket|riding suit|rain ?coat|\bvest\b"),
    ("Protection", r"armou?r|protector|knee guard|elbow guard|base ?layer|thermal|balaclava|neck ?(gaiter|warmer)|rain ?suit"),
    ("Luggage", r"\bbag\b|bags|pannier|luggage|backpack|saddle|tank ?bag|top ?box|tail ?bag|pouch|tool roll"),
    ("Bike Accessories", r"guard|seat|windscreen|windshield|visor kit|mirror|footpeg|foot ?peg|backrest|rack|handlebar|light|lamp|cover|grip|accessor|slider|sump|indicator|mount|exhaust|silencer"),
    ("Merchandise", r"mug|bottle|keychain|key ?ring|wallet|poster|patch|sticker|model|collectible|merch|gift"),
]
PREFIX = {"Riding Jackets": "JKT", "Riding Pants": "PNT", "Helmets": "HLM", "Gloves": "GLV", "Boots": "BOT", "Luggage": "LUG",
          "Protection": "PRT", "Bike Accessories": "ACC", "Tees": "TEE", "Hoodies": "HOD", "Caps": "CAP", "Merchandise": "MER"}
DEPARTMENT = {"Riding Jackets": "Gear", "Riding Pants": "Gear", "Helmets": "Gear", "Gloves": "Gear", "Boots": "Gear", "Protection": "Gear",
              "Luggage": "Accessories", "Bike Accessories": "Accessories", "Tees": "Apparel", "Hoodies": "Apparel", "Caps": "Apparel",
              "Merchandise": "Merch"}
SIZE_WORDS = {"xs", "s", "m", "l", "xl", "xxl", "2xl", "3xl", "4xl", "free size", "one size", "os", "s/m", "l/xl"}


def key(s: str) -> str:
    return re.sub(r"[\s_\-]+", "", s.strip().lower())


def split_list(v: str) -> list[str]:
    return [x.strip() for x in re.split(r"[|;\n]|,(?=\s*\S)", v or "") if x.strip()]


def clean_html(s: str) -> str:
    s = re.sub(r"<\s*(br|/p|/li)\s*/?>", "\n", s or "", flags=re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"[ \t]+", " ", html.unescape(s)).strip()


def num(v) -> float | None:
    if v is None:
        return None
    m = re.search(r"-?\d[\d,]*(\.\d+)?", str(v))
    return float(m.group(0).replace(",", "")) if m else None


def norm_size(s: str) -> str:
    t = s.strip()
    low = t.lower()
    if low in ("free size", "one size", "os", "freesize", "default title"):
        return "One Size"
    if low == "2xl":
        return "XXL"
    if re.fullmatch(r"(uk\s*)?\d{1,2}", low):
        return f"UK {int(re.sub(r'[^0-9]', '', low))}"
    return t.upper() if low in SIZE_WORDS else t


def read_rows(path: Path) -> list[dict]:
    text = path.read_text(encoding="utf-8-sig")
    if path.suffix.lower() in (".json",):
        data = json.loads(text)
        return data if isinstance(data, list) else data.get("products", [])
    if path.suffix.lower() in (".jsonl", ".ndjson"):
        return [json.loads(l) for l in text.splitlines() if l.strip()]
    return list(csv.DictReader(text.splitlines()))


def pick(row: dict, field: str):
    wanted = set(ALIASES[field])
    for k, v in row.items():
        if k and key(k) in wanted and v not in (None, ""):
            return v
    return None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("export", type=Path)
    ap.add_argument("--write", action="store_true", help="write data/products.json (otherwise preview only)")
    ap.add_argument("--keep-demo", action="store_true", help="keep the 75 fictional demo products alongside the real ones")
    ap.add_argument("--out", type=Path, default=DATA / "products.json")
    args = ap.parse_args()

    rows = read_rows(args.export)
    bikes = json.loads((DATA / "bikes.json").read_text(encoding="utf-8"))
    warnings: list[str] = []

    # ---- group variant rows into products (Shopify: same Handle; simple sheets: one row each)
    groups: "OrderedDict[str, list[dict]]" = OrderedDict()
    last_handle = None
    for i, r in enumerate(rows):
        h = pick(r, "handle") or pick(r, "name") or last_handle or f"row{i}"
        if not pick(r, "name") and last_handle:  # Shopify continuation rows have only variant/image columns
            h = last_handle
        groups.setdefault(str(h), []).append(r)
        last_handle = str(h)

    products = []
    unknown_cat = Counter()
    for handle, rs in groups.items():
        first = next((r for r in rs if pick(r, "name")), rs[0])
        name = (pick(first, "name") or "").strip()
        if not name:
            warnings.append(f"{handle}: no product name, skipped")
            continue
        cat_text = " ".join(str(pick(first, f) or "") for f in ("category", "subcategory")) + " " + name
        category = next((c for c, rx in CATEGORY_RULES if re.search(rx, cat_text, re.I)), None)
        if not category:
            unknown_cat[pick(first, "category") or "(none)"] += 1
            category = "Merchandise"
        # sizes and stock: from a sizes column, or one row per size (variants)
        sizes: list[str] = []
        size_stock: dict[str, int] = {}
        stock_known = False
        for r in rs:
            for s in split_list(str(pick(r, "sizes") or "")):
                s = norm_size(s)
                if s not in sizes:
                    sizes.append(s)
                q = num(pick(r, "stock"))
                if q is not None and len(split_list(str(pick(r, "sizes") or ""))) == 1:
                    size_stock[s] = size_stock.get(s, 0) + max(0, int(q))
                    stock_known = True
            ss = pick(r, "size_stock")
            if ss:
                for part in split_list(str(ss)):
                    if ":" in part:
                        s, q = part.split(":", 1)
                        s = norm_size(s)
                        size_stock[s] = int(num(q) or 0)
                        stock_known = True
                        if s not in sizes:
                            sizes.append(s)
        if not sizes:
            sizes = ["One Size"]
        if not stock_known:
            total = num(pick(first, "stock"))
            if total is not None:
                per = int(total) // len(sizes)
                size_stock = {s: per for s in sizes}
            else:
                size_stock = {s: 10 for s in sizes}
                warnings.append(f"{name}: no stock in export, set to 10 per size")
        size_stock = {s: size_stock.get(s, 0) for s in sizes}

        colors = []
        for r in rs:
            for c in split_list(str(pick(r, "colors") or "")):
                c = c.strip().title()
                if c and c not in colors:
                    colors.append(c)
        colors = colors or ["As shown"]

        images = []
        for r in rs:
            for u in split_list(str(pick(r, "images") or "")):
                u = u.strip()
                if u.startswith("//"):
                    u = "https:" + u
                if (u.startswith("https://") or u.startswith("/")) and u not in images:
                    images.append(u)
        if not images:
            warnings.append(f"{name}: no image in export")

        prices = [num(pick(r, "price")) for r in rs]
        prices = [p for p in prices if p]
        if not prices:
            warnings.append(f"{name}: no price, skipped")
            continue
        price = int(round(min(prices)))
        mrp = num(pick(first, "mrp"))
        mrp = int(round(mrp)) if mrp and mrp >= price else price

        desc_full = clean_html(str(pick(first, "description") or ""))
        feats = split_list(str(pick(first, "features") or "")) or [l.strip(" -•*") for l in desc_full.split("\n") if 8 < len(l.strip()) < 90][:5]
        desc = re.split(r"(?<=[.!?])\s", desc_full.replace("\n", " "), maxsplit=2)
        desc = " ".join(desc[:2]).strip()[:300] or name

        text = " ".join([name, cat_text, desc_full, " ".join(feats), str(pick(first, "tags") or "")]).lower()
        g = str(pick(first, "gender") or "").lower()
        gender = "women" if re.search(r"women|ladies|female", g + " " + name.lower()) else "men" if re.search(r"\bmen|\bmale|gents", g + " " + name.lower()) else "unisex"
        season = [s for s, rx in (("monsoon", r"waterproof|rain|monsoon"), ("winter", r"winter|thermal|insulat"), ("summer", r"mesh|summer|ventilat|breathable")) if re.search(rx, text)] or ["all-season"]
        riders = [r for r, rx in (("adventure", r"adventure|\badv\b|himalayan|trail|off-?road"), ("touring", r"touring|tour\b|long ride"),
                                  ("cruiser", r"cruis|classic|heritage|meteor|bullet"), ("off-road", r"off-?road|motocross|enduro")) if re.search(rx, text)] or ["urban"]
        bike_col = str(pick(first, "bikes") or "").lower()
        first_words = Counter(b["name"].lower().split(" ")[0] for b in bikes)
        bike_ids = [b["id"] for b in bikes
                    if b["name"].lower() in text or b["name"].lower() in bike_col
                    # a first word alone ("himalayan") counts only if no other model shares it ("classic" doesn't)
                    or (first_words[b["name"].lower().split(" ")[0]] == 1 and re.search(rf"{b['name'].lower().split(' ')[0]}", bike_col))]
        cert = pick(first, "certification")
        if not cert:
            found = [c for c, rx in (("ECE 22.06", r"ece\s*22\.?06"), ("ISI", r"\bisi\b"), ("DOT", r"\bdot\b"), ("CE Level 2 armour", r"ce\s*level\s*2|level 2"),
                                     ("CE Level 1 armour", r"ce\s*level\s*1|level 1")) if re.search(rx, text, re.I)]
            cert = ", ".join(found) or None
        tags = [t.strip().lower() for t in split_list(str(pick(first, "tags") or ""))][:8]
        for t, rx in (("waterproof", r"waterproof"), ("armour", r"armou?r"), ("leather", r"leather"), ("mesh", r"mesh"), ("thermal", r"thermal"),
                      ("full-face", r"full[- ]face"), ("open-face", r"open[- ]face"), ("modular", r"modular|flip"), ("high-altitude", r"himalaya|ladakh|altitude|winter")):
            if re.search(rx, text) and t not in tags:
                tags.append(t)
        if category in ("Tees", "Caps", "Merchandise") and price <= 2000 and "gift" not in tags:
            tags.append("gift")

        products.append({
            "_category": category, "name": name, "department": DEPARTMENT[category], "category": category,
            "subcategory": (pick(first, "subcategory") or pick(first, "category") or category).strip(),
            "gender": gender, "price": price, "mrp": mrp, "discountPct": round((mrp - price) * 100 / mrp) if mrp > price else 0,
            "rating": round(num(pick(first, "rating")) or 0, 1), "reviewCount": int(num(pick(first, "review_count")) or 0),
            "sizes": sizes, "sizeStock": size_stock, "stock": sum(size_stock.values()), "colors": colors,
            "material": (pick(first, "material") or "See product details").strip(), "season": season, "riderType": riders,
            "fitment": "specific" if bike_ids and category in ("Bike Accessories", "Luggage") else "universal",
            "compatibleBikes": bike_ids if category in ("Bike Accessories", "Luggage") else [],
            "certification": cert, "waterproof": "waterproof" in text, "isNew": bool(re.search(r"\bnew\b", str(pick(first, "tags") or ""), re.I)),
            "tags": tags, "features": feats or [desc], "images": images[:4] or ["/products/RE-MER-001-1.svg"],
            "description": desc, **({"sourceUrl": pick(first, "url")} if pick(first, "url") else {}),
        })

    # ---- ids: RE-XXX-000 per category, in export order
    counters: Counter = Counter()
    out = []
    if args.keep_demo:
        demo = json.loads((DATA / "products.json").read_text(encoding="utf-8"))
        demo = [p for p in demo if p.get("source") != "re-export"]
        for p in demo:
            counters[p["category"]] = max(counters[p["category"]], int(p["id"].split("-")[-1]))
        out.extend(demo)
    for p in products:
        cat = p.pop("_category")
        counters[cat] += 1
        out.append({"id": f"RE-{PREFIX[cat]}-{counters[cat]:03d}", **p, "source": "re-export"})

    by_cat = Counter(p["category"] for p in out if p.get("source") == "re-export")
    print(f"Read {len(rows)} rows -> {len(products)} products")
    print("By category: " + ", ".join(f"{c}: {n}" for c, n in sorted(by_cat.items())))
    if unknown_cat:
        print("Categories not recognised (put in Merchandise; add a rule in CATEGORY_RULES):", dict(unknown_cat))
    for w in warnings[:40]:
        print("WARN", w)
    if len(warnings) > 40:
        print(f"... and {len(warnings) - 40} more warnings")
    if not args.write:
        print("\nPreview only. Run again with --write to replace data/products.json.")
        return 0
    args.out.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"\nWrote {len(out)} products to {args.out}. Next: python scripts/build_jsonl.py && python scripts/validate_data.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
