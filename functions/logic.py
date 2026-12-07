"""Catalog tool logic for the Cloud Functions.

A line-by-line port of web/lib/catalog.ts, web/lib/recommend.ts and
web/lib/assistant/tools.ts, so the real agent and the mock assistant answer
alike. scripts/check_tool_parity.mjs proves the two stay identical.

Hard rules (gender, price, size, bike fitment, stock) are enforced here,
never left to the model.

Pure Python, no third-party imports: easy to test locally.
"""
from __future__ import annotations

import json
import math
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Optional

CATEGORIES = [
    "Riding Jackets", "Riding Pants", "Helmets", "Gloves", "Boots", "Protection",
    "Luggage", "Bike Accessories", "Tees", "Hoodies", "Caps", "Merchandise",
]
GENDERS = {"men", "women"}
SEASONS = {"all-season", "summer", "monsoon", "winter"}
RIDERS = {"touring", "adventure", "urban", "cruiser", "off-road"}
SORTS = {"bestsellers", "price-asc", "price-desc", "discount", "new", "rating"}
MODES = {"details", "compare", "complete_the_kit", "bundle", "size_guide"}
GOALS = {"high-altitude", "monsoon", "city-summer", "starter"}

STOP = {"for", "the", "a", "an", "and", "with", "my", "me", "i", "need", "want", "some", "show", "please", "to",
        "of", "in", "on", "is", "who", "just", "got", "rides", "ride", "rider"}


# --------------------------------------------------------------------------- data
@dataclass
class Catalog:
    products: list[dict]
    bikes: list[dict]
    offers: list[dict]
    size_guides: dict
    pincodes: list[dict]
    by_id: dict[str, dict] = field(init=False)
    bike_by_id: dict[str, dict] = field(init=False)
    text_index: dict[str, str] = field(init=False)

    def __post_init__(self) -> None:
        self.by_id = {p["id"]: p for p in self.products}
        self.bike_by_id = {b["id"]: b for b in self.bikes}
        self.text_index = {p["id"]: self.search_text(p) for p in self.products}

    @classmethod
    def load(cls, folder: str | Path) -> "Catalog":
        d = Path(folder)
        read = lambda n: json.loads((d / n).read_text(encoding="utf-8"))  # noqa: E731
        return cls(read("products.json"), read("bikes.json"), read("offers.json"), read("sizeGuides.json"), read("pincodes.json"))

    def search_text(self, p: dict) -> str:
        if p["fitment"] == "universal":
            fit = "all models"
        else:
            fit = " ".join(self.bike_by_id.get(b, {}).get("name", b) for b in p["compatibleBikes"])
        parts = [
            p["name"], p["category"], p["subcategory"], p["gender"], p["description"], p["material"],
            " ".join(p["features"]), " ".join(p["tags"]), " ".join(p["season"]), " ".join(p["riderType"]),
            " ".join(p["colors"]), fit, p.get("certification") or "", "waterproof rain" if p["waterproof"] else "",
        ]
        return " ".join(parts).lower()


# --------------------------------------------------------------------------- helpers
def popularity(p: dict) -> float:
    return p["rating"] * math.log10(p["reviewCount"] + 10)


def fits_bike(p: dict, bike: str) -> bool:
    return p["fitment"] == "universal" or bike in p["compatibleBikes"]


def gender_ok(p: dict, g: Optional[str]) -> bool:
    if not g or g == "unisex":
        return True
    return p["gender"] == g or p["gender"] == "unisex"


def sort_products(lst: list[dict], sort: str = "bestsellers") -> list[dict]:
    if sort == "price-asc":
        return sorted(lst, key=lambda p: p["price"])
    if sort == "price-desc":
        return sorted(lst, key=lambda p: -p["price"])
    if sort == "discount":
        return sorted(lst, key=lambda p: (-p["discountPct"], -popularity(p)))
    if sort == "new":
        return sorted(lst, key=lambda p: (-int(p["isNew"]), -popularity(p)))
    if sort == "rating":
        return sorted(lst, key=lambda p: -p["rating"])
    return sorted(lst, key=lambda p: -popularity(p))


def size_guide_key(p: dict) -> Optional[str]:
    c = p.get("category")
    if c in ("Riding Jackets", "Tees", "Hoodies"):
        return "tops"
    if c == "Riding Pants":
        return "bottoms"
    if c == "Helmets":
        return "helmets"
    if c == "Gloves":
        return "gloves"
    if c == "Boots":
        return "boots"
    return "tops" if "M" in p.get("sizes", []) else None


def compact(p: dict) -> dict:
    """What the agent sees: enough to talk about the product, nothing more."""
    in_stock = [s for s in p["sizes"] if p["sizeStock"].get(s, 0) > 0]
    return {
        "id": p["id"], "name": p["name"], "category": p["category"], "gender": p["gender"],
        "price": p["price"], "mrp": p["mrp"], "discountPct": p["discountPct"], "rating": p["rating"],
        "reviewCount": p["reviewCount"], "colors": p["colors"], "sizesInStock": in_stock,
        "certification": p.get("certification"), "waterproof": p["waterproof"], "season": p["season"],
        "riderType": p["riderType"], "fitment": p["fitment"], "compatibleBikes": p["compatibleBikes"],
        "lowStock": any(0 < q <= 3 for q in p["sizeStock"].values()), "image": p["images"][0],
        "features": p["features"][:3],
    }


# --------------------------------------------------------------------------- filtering / ranking
def filter_products(cat: Catalog, a: dict) -> list[dict]:
    out = []
    for p in cat.products:
        if a.get("category") and p["category"] != a["category"]:
            continue
        g = a.get("gender")
        if g and not (p["gender"] == g or p["gender"] == "unisex"):
            continue
        size = a.get("size")
        if size and p["sizeStock"].get(size, 0) <= 0:
            continue
        color = a.get("color")
        if color and not any(color.lower() in c.lower() for c in p["colors"]):
            continue
        if a.get("bike_model") and not fits_bike(p, a["bike_model"]):
            continue
        if a.get("rider_type") and a["rider_type"] not in p["riderType"]:
            continue
        if a.get("season") and a["season"] not in p["season"]:
            continue
        if a.get("price_min") is not None and p["price"] < a["price_min"]:
            continue
        if a.get("price_max") is not None and p["price"] > a["price_max"]:
            continue
        if a.get("waterproof") and not p["waterproof"]:
            continue
        if p["stock"] <= 0:
            continue
        tags = a.get("tags")
        if tags and not all(t in p["tags"] for t in tags):
            continue
        out.append(p)
    return out


def rank_by_text(cat: Catalog, lst: list[dict], query: str) -> list[dict]:
    terms = [t for t in re.split(r"[^a-z0-9]+", query.lower()) if len(t) > 2 and t not in STOP]
    if not terms:
        return sort_products(lst)

    def score(p: dict) -> float:
        text = cat.text_index[p["id"]]
        s = 0.0
        for t in terms:
            if t in text:
                s += 2
            elif re.sub(r"s$", "", t) in text:
                s += 1.5
        return s + popularity(p) * 0.15

    return sorted(lst, key=lambda p: -score(p))


RELAX_ORDER = ["color", "size", "season", "rider_type", "tags", "waterproof", "price_min", "price_max", "query"]


def search_products(cat: Catalog, args: dict) -> dict:
    limit = args.get("limit") or 8

    def run(a: dict) -> list[dict]:
        lst = filter_products(cat, a)
        if a.get("query"):
            lst = rank_by_text(cat, lst, a["query"])
        else:
            lst = sort_products(lst, a.get("sort") or "bestsellers")
        if a.get("sort") and a.get("query"):
            lst = sort_products(lst, a["sort"])
        return lst

    lst = run(args)
    relaxed: list[str] = []
    a = dict(args)
    for k in RELAX_ORDER:
        if lst:
            break
        if a.get(k) is None:
            continue
        a[k] = None
        relaxed.append(k)
        lst = run(a)
    if a.get("gender"):
        lst = sorted(lst, key=lambda p: -int(p["gender"] == a["gender"]))
    return {
        "results": [compact(p) for p in lst[:limit]],
        "total": len(lst),
        "relaxed": relaxed,
        "applied": {k: v for k, v in a.items() if v is not None and k != "limit"},
    }


def search_catalog(cat: Catalog, args: dict, ranked_ids: Optional[list[str]] = None) -> dict:
    """Vague / gift / style search. ranked_ids = order from Agent Search (None = local ranking)."""
    limit = args.get("limit") or 8
    g = args.get("gender")
    lst = [p for p in cat.products if p["stock"] > 0 and gender_ok(p, g)]
    if args.get("price_max") is not None:
        lst = [p for p in lst if p["price"] <= args["price_max"]]
    if args.get("bike_model"):
        lst = [p for p in lst if fits_bike(p, args["bike_model"])]
    if args.get("gift"):
        cap = args["price_max"] if args.get("price_max") is not None else 3000
        lst = [p for p in lst if "gift" in p["tags"] or (p["fitment"] == "specific" and p["price"] <= cap)]
    source = "local"
    if ranked_ids:
        allowed = {p["id"]: p for p in lst}
        from_index = [allowed[i] for i in ranked_ids if i in allowed]
        if from_index:
            lst, source = from_index, "agent-search"
        else:
            lst = rank_by_text(cat, lst, args.get("query", ""))
            source = "local-fallback"
    else:
        lst = rank_by_text(cat, lst, args.get("query", ""))
    if args.get("bike_model"):
        lst = sorted(lst, key=lambda p: -int(p["fitment"] == "specific"))
    return {
        "results": [compact(p) for p in lst[:limit]],
        "total": len(lst),
        "relaxed": [],
        "source": source,
        "applied": {k: args.get(k) for k in ("query", "price_max", "bike_model", "gender", "gift") if args.get(k) is not None},
    }


# --------------------------------------------------------------------------- recommendations
COMPLEMENTS = {
    "Riding Jackets": ["Riding Pants", "Gloves", "Boots", "Helmets", "Protection"],
    "Riding Pants": ["Riding Jackets", "Boots", "Gloves", "Protection"],
    "Helmets": ["Gloves", "Riding Jackets", "Protection", "Caps"],
    "Gloves": ["Riding Jackets", "Helmets", "Protection"],
    "Boots": ["Riding Pants", "Riding Jackets", "Gloves"],
    "Protection": ["Riding Jackets", "Gloves", "Riding Pants"],
    "Luggage": ["Luggage", "Bike Accessories", "Protection"],
    "Bike Accessories": ["Bike Accessories", "Luggage"],
    "Tees": ["Caps", "Hoodies", "Merchandise"],
    "Hoodies": ["Tees", "Caps", "Merchandise"],
    "Caps": ["Tees", "Hoodies", "Merchandise"],
    "Merchandise": ["Merchandise", "Caps", "Tees"],
}


def _family(p: dict) -> str:
    return p["name"].split(" ")[0].lower()


def complete_the_kit(cat: Catalog, base: dict, n: int = 4) -> list[dict]:
    cats = COMPLEMENTS.get(base["category"], [])
    g = None if base["gender"] == "unisex" else base["gender"]

    def score(p: dict) -> float:
        return ((6 if _family(p) == _family(base) else 0)
                + len([s for s in p["season"] if s in base["season"]]) * 2
                + len([r for r in p["riderType"] if r in base["riderType"]]) * 1.5
                + (2 if p["waterproof"] and base["waterproof"] else 0)
                + popularity(p) * 0.3)

    out: list[dict] = []
    for c in cats:
        cands = [p for p in cat.products
                 if p["id"] != base["id"] and p["category"] == c and p["stock"] > 0 and gender_ok(p, g)
                 and (base["fitment"] == "universal" or p["fitment"] == "universal"
                      or any(b in base["compatibleBikes"] for b in p["compatibleBikes"]))
                 and p not in out]
        if cands:
            out.append(sorted(cands, key=lambda p: -score(p))[0])
        if len(out) >= n:
            break
    return out


def _has(p: dict, t: str) -> bool:
    return t in p["tags"]


@dataclass
class Slot:
    slot: str
    pick: Callable[[dict], bool]
    optional: bool = False
    apparel: Optional[str] = None  # tops | bottoms | gloves | boots
    fill: Optional[Callable[[dict], bool]] = None  # looser match to fill the row up to KIT_OPTIONS


def _riding_helmet(p: dict) -> bool:
    return p["category"] == "Helmets" and bool(p.get("certification"))


# Kits list categories in this order: helmets first, then outer layers, hands, feet, layers, luggage.
# Fillers that are ONLY for the avoided season are left out (no summer mesh in a Ladakh kit).
AVOID_SEASON = {"high-altitude": "summer", "monsoon": "summer", "city-summer": "winter"}

BUNDLES: dict[str, tuple[str, list[Slot]]] = {
    "high-altitude": ("High-altitude layered kit", [
        Slot("Helmets", lambda p: _riding_helmet(p) and (_has(p, "adventure") or _has(p, "full-face") or _has(p, "modular"))),
        Slot("Jackets", lambda p: p["category"] == "Riding Jackets" and _has(p, "high-altitude"), apparel="tops"),
        Slot("Pants", lambda p: p["category"] == "Riding Pants" and p["waterproof"] and "adventure" in p["riderType"], apparel="bottoms"),
        Slot("Gloves", lambda p: p["category"] == "Gloves" and "winter" in p["season"], apparel="gloves"),
        Slot("Boots", lambda p: p["category"] == "Boots" and p["waterproof"], apparel="boots"),
        Slot("Base layers", lambda p: _has(p, "thermal") and p["category"] in ("Protection", "Tees"), apparel="tops",
             fill=lambda p: p["category"] in ("Protection", "Tees") and (_has(p, "layering") or _has(p, "thermal"))),
        Slot("Neck & face", lambda p: p["category"] == "Protection" and _has(p, "layering") and "winter" in p["season"] and not _has(p, "thermal"), optional=True,
             fill=lambda p: (p["category"] == "Caps" and "winter" in p["season"]) or (p["category"] == "Protection" and _has(p, "layering") and not _has(p, "thermal"))),
        Slot("Dry bags", lambda p: p["category"] == "Luggage" and p["waterproof"] and p["price"] < 5000, optional=True),
    ]),
    "monsoon": ("Monsoon riding kit", [
        Slot("Helmets", lambda p: _riding_helmet(p) and (_has(p, "anti-fog") or _has(p, "full-face"))),
        Slot("Jackets", lambda p: p["category"] == "Riding Jackets" and p["waterproof"], apparel="tops"),
        Slot("Pants", lambda p: p["category"] == "Riding Pants" and p["waterproof"], apparel="bottoms"),
        Slot("Gloves", lambda p: p["category"] == "Gloves" and p["waterproof"] and "winter" not in p["season"], apparel="gloves"),
        Slot("Boots", lambda p: p["category"] == "Boots" and p["waterproof"], apparel="boots"),
        Slot("Luggage", lambda p: p["category"] == "Luggage" and p["waterproof"] and p["price"] < 5000, optional=True),
    ]),
    "city-summer": ("Hot-weather city kit", [
        Slot("Helmets", lambda p: _riding_helmet(p) and "urban" in p["riderType"]),
        Slot("Jackets", lambda p: p["category"] == "Riding Jackets" and _has(p, "mesh"), apparel="tops"),
        Slot("Riding jeans", lambda p: p["category"] == "Riding Pants" and _has(p, "denim"), apparel="bottoms"),
        Slot("Gloves", lambda p: p["category"] == "Gloves" and ("summer" in p["season"] or "all-season" in p["season"]) and "winter" not in p["season"], apparel="gloves"),
        Slot("Shoes", lambda p: p["category"] == "Boots" and "urban" in p["riderType"], apparel="boots"),
    ]),
    "starter": ("First riding kit", [
        Slot("Helmets", _riding_helmet),
        Slot("Jackets", lambda p: p["category"] == "Riding Jackets", apparel="tops"),
        Slot("Gloves", lambda p: p["category"] == "Gloves", apparel="gloves"),
        Slot("Boots", lambda p: p["category"] == "Boots", apparel="boots"),
    ]),
}

KIT_OPTIONS = 5  # options shown per kit category (recommended pick first)


def build_bundle(cat: Catalog, goal: str, gender: Optional[str] = None, size: Optional[str] = None,
                 shoe_size: Optional[str] = None, bike: Optional[str] = None, budget: Optional[float] = None) -> dict:
    title, slots = BUNDLES[goal]

    def size_for(s: Slot) -> Optional[str]:
        if s.apparel == "boots":
            return shoe_size
        if s.apparel in ("gloves", "tops", "bottoms"):
            return size
        return None

    cands = []
    for s in slots:
        sz = size_for(s)
        lst = [p for p in cat.products if s.pick(p) and p["stock"] > 0 and gender_ok(p, gender)]
        if bike:
            lst = [p for p in lst if fits_bike(p, bike)]
        lst = [p for p in lst if not sz or sz not in p["sizes"] or p["sizeStock"].get(sz, 0) > 0]
        lst = sorted(lst, key=lambda p: -popularity(p))
        cands.append({"s": s, "list": lst, "idx": 0})

    chosen = [c for c in cands if c["list"]]
    total = lambda: sum(c["list"][c["idx"]]["price"] for c in chosen)  # noqa: E731
    dropped: list[str] = []

    if budget:
        guard = 50
        while total() > budget and guard > 0:
            guard -= 1
            swappable = []
            for c in chosen:
                cur = c["list"][c["idx"]]["price"]
                if any(i != c["idx"] and p["price"] < cur for i, p in enumerate(c["list"])):
                    swappable.append(c)
            if not swappable:
                break
            swappable.sort(key=lambda c: -c["list"][c["idx"]]["price"])
            c = swappable[0]
            cur = c["list"][c["idx"]]["price"]
            cheaper = [(p, i) for i, p in enumerate(c["list"]) if p["price"] < cur]
            c["idx"] = sorted(cheaper, key=lambda x: -popularity(x[0]))[0][1]
        for c in list(reversed(chosen)):
            if total() <= budget:
                break
            if c["s"].optional:
                dropped.append(c["s"].slot)
                chosen = [x for x in chosen if x is not c]

    items = []
    shown: set[str] = set()  # fillers never repeat a product shown in an earlier row
    for c in chosen:
        p = c["list"][c["idx"]]
        sz = size_for(c["s"])
        strict = [p] + [x for x in c["list"] if x["id"] != p["id"]]
        strict_ids = {x["id"] for x in strict}
        fill_rule = c["s"].fill or (lambda x, cat=c["list"][0]["category"]: x["category"] == cat)
        fill = [x for x in cat.products
                if x["id"] not in strict_ids and x["id"] not in shown and fill_rule(x) and x["stock"] > 0 and gender_ok(x, gender)
                and (not bike or fits_bike(x, bike))
                and (not sz or sz not in x["sizes"] or x["sizeStock"].get(sz, 0) > 0)
                and not (AVOID_SEASON.get(goal) and x["season"] == [AVOID_SEASON[goal]])]
        fill = sorted(fill, key=lambda x: -popularity(x))
        options = (strict + fill)[:KIT_OPTIONS]
        shown.update(x["id"] for x in options)
        items.append({"slot": c["s"].slot, "product": compact(p), "size": sz if sz and sz in p["sizes"] else None,
                      "options": [compact(x) for x in options]})
    t = sum(i["product"]["price"] for i in items)
    return {
        "goal": goal, "title": title, "items": items, "total": t,
        "mrpTotal": sum(i["product"]["mrp"] for i in items),
        "overBudget": bool(budget) and t > budget, "droppedSlots": dropped,
    }


# --------------------------------------------------------------------------- tools
def get_product(cat: Catalog, args: dict) -> dict:
    mode = args.get("mode") or "details"
    ids = args.get("ids") or []
    found = [cat.by_id[i] for i in ids if i in cat.by_id]
    unknown = [i for i in ids if i not in cat.by_id]
    if mode == "compare":
        return {"mode": mode, "products": [compact(p) for p in found[:3]], "unknown": unknown}
    if mode == "complete_the_kit":
        base = found[0] if found else None
        return {"mode": mode, "base": compact(base) if base else None,
                "products": [compact(p) for p in complete_the_kit(cat, base, 4)] if base else [], "unknown": unknown}
    if mode == "bundle":
        return {"mode": mode, "bundle": build_bundle(cat, args.get("goal") or "starter", args.get("gender"), args.get("size"),
                                                     args.get("shoe_size"), args.get("bike_model"), args.get("budget"))}
    if mode == "size_guide":
        key = size_guide_key(found[0]) if found else args.get("product_type")
        return {"mode": mode, "key": key, "guide": cat.size_guides.get(key) if key else None,
                "product": compact(found[0]) if found else None}
    return {"mode": mode, "products": [compact(p) | {"description": p["description"], "material": p["material"],
                                                     "allFeatures": p["features"], "sizeStock": p["sizeStock"]} for p in found],
            "unknown": unknown}


def store_info(cat: Catalog, args: dict) -> dict:
    if args.get("type") == "offers":
        return {"type": "offers", "offers": cat.offers, "note": "Demo offers. Codes apply in the bag."}
    code = str(args.get("pincode") or "").strip()
    if not re.fullmatch(r"\d{6}", code):
        return {"type": "delivery", "pincode": code, "valid": False, "result": None}
    hit = next((p for p in cat.pincodes if p["pincode"] == code), None)
    return {"type": "delivery", "pincode": code, "valid": True, "result": hit,
            "note": "Demo data, not a delivery promise." if hit else "No delivery data for this pincode in the demo."}


# --------------------------------------------------------------------------- input validation
class BadRequest(ValueError):
    pass


def _num(d: dict, k: str) -> Optional[float]:
    v = d.get(k)
    if v is None or v == "":
        return None
    if isinstance(v, bool):
        raise BadRequest(f"'{k}' must be a number")
    try:
        n = float(str(v).replace(",", ""))
    except ValueError as e:
        raise BadRequest(f"'{k}' must be a number, got {v!r}") from e
    if n < 0:
        raise BadRequest(f"'{k}' must not be negative")
    return int(n) if n.is_integer() else n


def _enum(d: dict, k: str, allowed: set, cat: Optional[Catalog] = None) -> Optional[str]:
    v = d.get(k)
    if v in (None, ""):
        return None
    if not isinstance(v, str) or v not in allowed:
        raise BadRequest(f"'{k}' must be one of {sorted(allowed)}, got {v!r}")
    return v


def _str(d: dict, k: str, max_len: int = 200) -> Optional[str]:
    v = d.get(k)
    if v in (None, ""):
        return None
    if not isinstance(v, str):
        raise BadRequest(f"'{k}' must be a string")
    return v.strip()[:max_len]


def _bool(d: dict, k: str) -> Optional[bool]:
    v = d.get(k)
    if v in (None, ""):
        return None
    if isinstance(v, bool):
        return v
    if str(v).lower() in ("true", "1", "yes"):
        return True
    if str(v).lower() in ("false", "0", "no"):
        return False
    raise BadRequest(f"'{k}' must be true or false")


def _bike(cat: Catalog, d: dict, k: str = "bike_model") -> Optional[str]:
    v = _str(d, k, 40)
    if not v:
        return None
    v2 = v.lower().replace(" ", "-")
    if v2 in cat.bike_by_id:
        return v2
    by_name = next((b["id"] for b in cat.bikes if b["name"].lower() == v.lower()), None)
    if by_name:
        return by_name
    raise BadRequest(f"unknown bike_model {v!r}; use one of {sorted(cat.bike_by_id)}")


def _limit(d: dict) -> int:
    n = _num(d, "limit")
    return max(1, min(int(n), 20)) if n else 8


def validate_search_products(cat: Catalog, d: dict) -> dict:
    a = {
        "query": _str(d, "query"),
        "category": _enum(d, "category", set(CATEGORIES)),
        "gender": _enum(d, "gender", GENDERS),
        "price_min": _num(d, "price_min"),
        "price_max": _num(d, "price_max"),
        "size": _str(d, "size", 10),
        "color": _str(d, "color", 30),
        "bike_model": _bike(cat, d),
        "rider_type": _enum(d, "rider_type", RIDERS),
        "season": _enum(d, "season", SEASONS),
        "waterproof": _bool(d, "waterproof"),
        "sort": _enum(d, "sort", SORTS),
        "limit": _limit(d),
    }
    if a["size"]:
        a["size"] = a["size"].upper() if not a["size"].lower().startswith("uk") else "UK " + a["size"][2:].strip()
    if a["price_min"] is not None and a["price_max"] is not None and a["price_min"] > a["price_max"]:
        raise BadRequest("price_min is greater than price_max")
    tags = d.get("tags")
    if tags is not None:
        if not isinstance(tags, list) or not all(isinstance(t, str) for t in tags):
            raise BadRequest("'tags' must be a list of strings")
        a["tags"] = tags[:5]
    return a


def validate_search_catalog(cat: Catalog, d: dict) -> dict:
    q = _str(d, "query", 300)
    if not q:
        raise BadRequest("'query' is required")
    return {"query": q, "price_max": _num(d, "price_max"), "bike_model": _bike(cat, d), "gender": _enum(d, "gender", GENDERS),
            "gift": _bool(d, "gift"), "limit": _limit(d)}


def validate_get_product(cat: Catalog, d: dict) -> dict:
    ids = d.get("ids")
    if isinstance(ids, str):
        ids = [x.strip() for x in ids.split(",") if x.strip()]
    if ids is not None and (not isinstance(ids, list) or not all(isinstance(i, str) for i in ids)):
        raise BadRequest("'ids' must be a list of product ids")
    mode = _enum(d, "mode", MODES) or "details"
    if mode in ("details", "compare", "complete_the_kit") and not ids:
        raise BadRequest(f"mode '{mode}' needs 'ids'")
    if mode == "compare" and len(ids) < 2:
        raise BadRequest("mode 'compare' needs at least 2 ids")
    return {"ids": (ids or [])[:5], "mode": mode, "goal": _enum(d, "goal", GOALS), "gender": _enum(d, "gender", GENDERS),
            "size": _str(d, "size", 10), "shoe_size": _str(d, "shoe_size", 10), "bike_model": _bike(cat, d),
            "budget": _num(d, "budget"), "product_type": _enum(d, "product_type", {"tops", "bottoms", "helmets", "gloves", "boots"})}


def validate_store_info(d: dict) -> dict:
    t = _enum(d, "type", {"offers", "delivery"})
    if not t:
        raise BadRequest("'type' is required: offers or delivery")
    pin = _str(d, "pincode", 10)
    if t == "delivery" and not pin:
        raise BadRequest("'pincode' is required for type 'delivery'")
    return {"type": t, "pincode": pin}


def run_tool(cat: Catalog, name: str, payload: Any) -> dict:
    """Validates and runs a tool. Raises BadRequest on bad input."""
    if not isinstance(payload, dict):
        raise BadRequest("request body must be a JSON object")
    if name == "search_products":
        return search_products(cat, validate_search_products(cat, payload))
    if name == "search_catalog":
        return search_catalog(cat, validate_search_catalog(cat, payload))
    if name == "get_product":
        return get_product(cat, validate_get_product(cat, payload))
    if name == "store_info":
        return store_info(cat, validate_store_info(payload))
    raise BadRequest(f"unknown tool {name!r}")
