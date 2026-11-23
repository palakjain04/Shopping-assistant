"""Build data/catalog_jsonlines.json for the Agent Search data store (one product per line).

Flat fields only, so the Structured / Tabular import auto-detects the schema.
Lists become " | "-joined strings; `search_text` gives the index one rich text field.

    python scripts/build_jsonl.py
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"


def main() -> None:
    products = json.loads((DATA / "products.json").read_text(encoding="utf-8"))
    bikes = {b["id"]: b["name"] for b in json.loads((DATA / "bikes.json").read_text(encoding="utf-8"))}
    out = DATA / "catalog_jsonlines.json"
    with out.open("w", encoding="utf-8", newline="\n") as f:
        for p in products:
            fit = "All models" if p["fitment"] == "universal" else ", ".join(bikes[b] for b in p["compatibleBikes"])
            row = {
                "id": p["id"],
                "product_id": p["id"],
                "title": p["name"],
                "department": p["department"],
                "category": p["category"],
                "subcategory": p["subcategory"],
                "gender": p["gender"],
                "price": p["price"],
                "mrp": p["mrp"],
                "rating": p["rating"],
                "in_stock": p["stock"] > 0,
                "colors": " | ".join(p["colors"]),
                "sizes": " | ".join(p["sizes"]),
                "season": " | ".join(p["season"]),
                "rider_type": " | ".join(p["riderType"]),
                "fits_bikes": fit,
                "waterproof": p["waterproof"],
                "certification": p["certification"] or "",
                "tags": " | ".join(p["tags"]),
                "image": p["images"][0],
                "description": p["description"],
                "search_text": " ".join([p["name"], p["category"], p["subcategory"], p["gender"],
                                         p["description"], " ".join(p["features"]), " ".join(p["tags"]),
                                         " ".join(p["season"]), " ".join(p["riderType"]), fit,
                                         " ".join(p["colors"]), p["material"]]),
            }
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"Wrote {len(products)} lines to {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
