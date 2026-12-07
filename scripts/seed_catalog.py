"""Generate the FICTIONAL demo catalog and its supporting files in /data.

Source of truth for demo data. Edit the lists below, then run:
    python scripts/seed_catalog.py && python scripts/validate_data.py && python scripts/build_jsonl.py

Nothing here is a real Royal Enfield product, price, offer or policy. Bike model
names are used only as fitment labels.
"""
from __future__ import annotations

import json
import random
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
RNG = random.Random(1901)  # deterministic output

# Product photos, in order of preference:
#  1. client-approved photos dropped into BRAND_ASSETS/products/<product-id>-1.jpg (-2, -3...; jpg/png/webp/avif)
#  2. free-licence Unsplash photos mapped in data/photos.json (no brand logos; show the TYPE of item)
PHOTOS = json.loads((DATA / "photos.json").read_text(encoding="utf-8"))
PHOTO_PARAMS = "?w=900&h=1125&fit=crop&q=75&auto=format"
CLIENT_PHOTOS = ROOT / "BRAND_ASSETS" / "products"
PUBLIC_CATALOG = ROOT / "web" / "public" / "catalog"
PHOTO_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".avif"}
client_photo_count = 0


def photo_url(key: str, params: str = PHOTO_PARAMS) -> str:
    return f"https://images.unsplash.com/{PHOTOS['photos'][key]['id']}{params}"


def client_photos(pid: str) -> list[str]:
    """Copies BRAND_ASSETS/products/<pid>[-N].<ext> into web/public/catalog and returns their URLs."""
    global client_photo_count
    if not CLIENT_PHOTOS.is_dir():
        return []
    files = sorted(f for f in CLIENT_PHOTOS.iterdir()
                   if f.suffix.lower() in PHOTO_EXTS and (f.stem == pid or f.stem.startswith(pid + "-")))
    if not files:
        return []
    PUBLIC_CATALOG.mkdir(parents=True, exist_ok=True)
    out = []
    for f in files:
        shutil.copy2(f, PUBLIC_CATALOG / f.name)
        out.append(f"/catalog/{f.name}")
    client_photo_count += 1
    return out

APPAREL = ["S", "M", "L", "XL", "XXL", "3XL"]
WOMEN = ["XS", "S", "M", "L", "XL"]
HELMET = ["S", "M", "L", "XL"]
GLOVE = ["S", "M", "L", "XL", "XXL"]
BOOT_M = ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"]
BOOT_W = ["UK 3", "UK 4", "UK 5", "UK 6", "UK 7", "UK 8"]
ONE = ["One Size"]

BIKES = [
    ("classic-350", "Classic 350", "Heritage"),
    ("goan-classic-350", "Goan Classic 350", "Heritage"),
    ("bullet-350", "Bullet 350", "Heritage"),
    ("classic-650", "Classic 650", "Heritage"),
    ("hunter-350", "Hunter 350", "Roadster"),
    ("guerrilla-450", "Guerrilla 450", "Roadster"),
    ("interceptor-650", "Interceptor 650", "Roadster"),
    ("continental-gt-650", "Continental GT 650", "Pure Sport"),
    ("meteor-350", "Meteor 350", "Cruiser"),
    ("super-meteor-650", "Super Meteor 650", "Cruiser"),
    ("shotgun-650", "Shotgun 650", "Cruiser"),
    ("himalayan-450", "Himalayan 450", "Adventure"),
    ("scram-440", "Scram 440", "Scrambler"),
    ("bear-650", "Bear 650", "Scrambler"),
]
ALL_BIKES = [b[0] for b in BIKES]
STEEL_TANK = ["classic-350", "goan-classic-350", "bullet-350", "classic-650", "hunter-350",
              "meteor-350", "interceptor-650", "continental-gt-650", "super-meteor-650", "shotgun-650"]

CATEGORY_PREFIX = {
    "Riding Jackets": "JKT", "Riding Pants": "PNT", "Helmets": "HLM", "Gloves": "GLV",
    "Boots": "BOT", "Luggage": "LUG", "Protection": "PRT", "Bike Accessories": "ACC",
    "Tees": "TEE", "Hoodies": "HOD", "Caps": "CAP", "Merchandise": "MER",
}
# Mega-menu department each category lives under (storefront navigation)
DEPARTMENT = {
    "Riding Jackets": "Gear", "Riding Pants": "Gear", "Helmets": "Gear", "Gloves": "Gear",
    "Boots": "Gear", "Protection": "Gear", "Luggage": "Accessories", "Bike Accessories": "Accessories",
    "Tees": "Apparel", "Hoodies": "Apparel", "Caps": "Apparel", "Merchandise": "Merch",
}

_counters: dict[str, int] = {}
PRODUCTS: list[dict] = []


def p(name, category, sub, gender, price, mrp, sizes, colors, material, season, rider,
      tags, features, desc, *, bikes=None, cert=None, waterproof=False, low=None, out=None,
      new=False, pool=None):
    prefix = CATEGORY_PREFIX[category]
    _counters[prefix] = _counters.get(prefix, 0) + 1
    pid = f"RE-{prefix}-{_counters[prefix]:03d}"
    size_stock = {s: RNG.randint(6, 40) for s in sizes}
    for s, q in (low or {}).items():
        size_stock[s] = q
    for s in out or []:
        size_stock[s] = 0
    PRODUCTS.append({
        "id": pid,
        "name": name,
        "department": DEPARTMENT[category],
        "category": category,
        "subcategory": sub,
        "gender": gender,
        "price": price,
        "mrp": mrp,
        "discountPct": round((mrp - price) * 100 / mrp) if mrp > price else 0,
        "rating": round(RNG.uniform(3.8, 4.8), 1),
        "reviewCount": RNG.randint(12, 640),
        "sizes": sizes,
        "sizeStock": size_stock,
        "stock": sum(size_stock.values()),
        "colors": colors,
        "material": material,
        "season": season,
        "riderType": rider,
        "fitment": "specific" if bikes else "universal",
        "compatibleBikes": bikes or [],
        "certification": cert,
        "waterproof": waterproof,
        "isNew": new,
        "tags": tags,
        "features": features,
        # client photos first; then hand-picked photos (original 75); generated items get pool photos (assign_pool_photos)
        "images": client_photos(pid) or ([photo_url(k) for k in PHOTOS["products"][pid]] if pid in PHOTOS["products"] else []),
        "description": desc,
        "_pool": pool,
    })


# ---------------- Riding Jackets ----------------
p("Sahyadri Monsoon WP Riding Jacket", "Riding Jackets", "Touring Jackets", "men", 8490, 9990, APPAREL,
  ["Black", "Olive"], "600D polyester shell with waterproof breathable membrane", ["monsoon"], ["adventure", "touring"],
  ["waterproof", "monsoon", "armour", "reflective"],
  ["CE Level 1 shoulder and elbow armour", "Back protector pocket", "Fully taped seams", "Reflective panels"],
  "A fully waterproof touring jacket built for long rides through Western Ghats monsoons.", cert="CE Level 1 armour",
  waterproof=True, low={"XL": 3})
p("Zanskar Adventure Touring Jacket", "Riding Jackets", "Adventure Jackets", "men", 14990, 14990, APPAREL,
  ["Khaki", "Black"], "Abrasion-resistant textile with removable waterproof liner", ["all-season"], ["adventure"],
  ["waterproof", "adventure", "armour", "high-altitude", "vented"],
  ["CE Level 2 shoulder, elbow and back armour", "Removable waterproof liner", "Front and back vents", "Eight pockets"],
  "A layered adventure jacket for high passes and dusty trails alike.", cert="CE Level 2 armour", waterproof=True,
  low={"L": 2})
p("Konkan Mesh Summer Jacket", "Riding Jackets", "Mesh Jackets", "men", 6990, 7490, APPAREL,
  ["Black", "Grey"], "Large-panel polyester mesh", ["summer"], ["urban", "touring"],
  ["summer", "mesh", "armour", "breathable"],
  ["CE Level 1 shoulder and elbow armour", "Full mesh chest and back", "Adjustable waist"],
  "Maximum airflow for hot coastal rides without giving up armour.", cert="CE Level 1 armour")
p("Spiti Layered 3-in-1 Jacket", "Riding Jackets", "Adventure Jackets", "men", 11490, 12990, APPAREL,
  ["Black", "Sand"], "Textile shell, waterproof liner and quilted thermal liner", ["winter"], ["adventure", "touring"],
  ["waterproof", "winter", "thermal", "armour", "high-altitude"],
  ["Three layers: shell, rain liner, thermal liner", "CE Level 1 armour", "Storm collar", "Waterproof"],
  "Three jackets in one for cold mornings and warm afternoons on mountain rides.", cert="CE Level 1 armour",
  waterproof=True)
p("Rohtang Women's Touring Jacket", "Riding Jackets", "Touring Jackets", "women", 9490, 10490, WOMEN,
  ["Black", "Maroon"], "Women's-cut textile with waterproof membrane", ["all-season"], ["touring"],
  ["waterproof", "armour", "womens-fit"],
  ["Women's cut with waist adjusters", "CE Level 1 armour", "Waterproof membrane", "Reflective piping"],
  "A touring jacket cut for women riders, waterproof and armoured.", cert="CE Level 1 armour", waterproof=True)
p("Marina Women's Mesh Jacket", "Riding Jackets", "Mesh Jackets", "women", 6490, 6490, WOMEN,
  ["Grey", "Teal"], "Polyester mesh with textile overlays", ["summer"], ["urban"],
  ["summer", "mesh", "armour", "womens-fit"],
  ["CE Level 1 shoulder and elbow armour", "Mesh panels", "Women's cut"],
  "Light and cool for city rides in the heat.", cert="CE Level 1 armour", new=True)
p("Heritage Waxed Cotton Riding Jacket", "Riding Jackets", "Heritage Jackets", "men", 9990, 11490, APPAREL,
  ["Brown", "Olive"], "Waxed cotton canvas, water-resistant", ["winter", "all-season"], ["cruiser", "urban"],
  ["heritage", "water-resistant", "armour"],
  ["Water-resistant waxed cotton", "CE Level 1 armour", "Corduroy collar", "Bellows pockets"],
  "A classic-look waxed jacket with hidden armour. Water-resistant, not waterproof.", cert="CE Level 1 armour")
p("Thar Leather Cafe Jacket", "Riding Jackets", "Leather Jackets", "men", 15990, 17990, APPAREL,
  ["Black", "Brown"], "1.1 mm cowhide leather", ["all-season"], ["urban", "cruiser"],
  ["leather", "armour", "cafe-racer"],
  ["CE Level 2 shoulder and elbow armour", "Full-grain leather", "Quilted shoulders"],
  "A café-racer leather jacket with serious protection.", cert="CE Level 2 armour", low={"XL": 1}, out=["3XL"])

# ---------------- Riding Pants ----------------
p("Sahyadri Monsoon WP Riding Pants", "Riding Pants", "Touring Pants", "men", 5990, 6990, APPAREL,
  ["Black"], "600D polyester with waterproof membrane", ["monsoon"], ["adventure", "touring"],
  ["waterproof", "monsoon", "armour"],
  ["CE Level 1 knee and hip armour", "Taped seams", "Jacket zip connector"],
  "Waterproof pants that pair with the Sahyadri jacket.", cert="CE Level 1 armour", waterproof=True)
p("Zanskar Adventure Pants", "Riding Pants", "Adventure Pants", "men", 8990, 8990, APPAREL,
  ["Khaki", "Black"], "Textile with removable waterproof liner", ["all-season"], ["adventure"],
  ["waterproof", "adventure", "armour", "high-altitude"],
  ["CE Level 2 knee armour", "Removable waterproof liner", "Thigh vents"],
  "Adventure pants built to match the Zanskar jacket.", cert="CE Level 2 armour", waterproof=True)
p("Urban Armoured Riding Jeans", "Riding Pants", "Riding Jeans", "men", 4490, 4990, APPAREL,
  ["Indigo"], "Stretch denim with aramid lining", ["all-season"], ["urban"],
  ["armour", "denim", "everyday"],
  ["Aramid-lined seat and knees", "CE Level 1 knee armour", "Looks like regular jeans"],
  "Everyday jeans with hidden protection.", cert="CE Level 1 armour")
p("Rohtang Women's Touring Pants", "Riding Pants", "Touring Pants", "women", 7490, 7990, WOMEN,
  ["Black"], "Women's-cut textile with waterproof membrane", ["all-season"], ["touring"],
  ["waterproof", "armour", "womens-fit"],
  ["CE Level 1 knee and hip armour", "Waterproof", "Women's cut"],
  "Matches the Rohtang women's jacket.", cert="CE Level 1 armour", waterproof=True)
p("Women's Armoured Riding Jeans", "Riding Pants", "Riding Jeans", "women", 4290, 4290, WOMEN,
  ["Indigo", "Black"], "Stretch denim with aramid lining", ["all-season"], ["urban"],
  ["armour", "denim", "womens-fit"],
  ["Aramid-lined", "CE Level 1 knee armour", "High-rise women's fit"],
  "Protective riding jeans cut for women.", cert="CE Level 1 armour")

# ---------------- Helmets ----------------
p("Trailblazer Full-Face Helmet", "Helmets", "Full-Face", "unisex", 4990, 5490, HELMET,
  ["Matte Black", "Gloss White"], "Polycarbonate shell, EPS liner", ["all-season"], ["touring", "urban"],
  ["full-face", "certified", "pinlock-ready"],
  ["ISI and DOT certified", "Pinlock-ready visor", "Removable washable lining"],
  "An all-round full-face helmet for daily rides and weekend tours.", cert="ISI, DOT")
p("Ridgeback ADV Helmet", "Helmets", "Adventure", "unisex", 8490, 8990, HELMET,
  ["Matte Black", "Sand"], "Fibreglass composite shell", ["all-season"], ["adventure", "off-road"],
  ["adventure", "certified", "peak", "high-altitude"],
  ["ECE 22.06 and ISI certified", "Removable peak", "Drop-down sun visor", "Goggle-compatible"],
  "A dual-sport helmet with peak and visor for trails and tarmac.", cert="ECE 22.06, ISI")
p("Heritage Open-Face Helmet", "Helmets", "Open-Face", "unisex", 2990, 3290, HELMET,
  ["Gloss Black", "Cream", "Red"], "ABS shell, leather-look trim", ["all-season"], ["urban", "cruiser"],
  ["open-face", "certified", "heritage", "gift"],
  ["ISI certified", "Snap-on peak", "Leather-look trim"],
  "A retro open-face helmet for relaxed city rides.", cert="ISI")
p("Cafe Retro Full-Face Helmet", "Helmets", "Full-Face", "unisex", 5990, 5990, HELMET,
  ["Gloss Black", "Silver"], "Fibreglass shell", ["all-season"], ["urban"],
  ["full-face", "certified", "cafe-racer"],
  ["ISI and DOT certified", "Retro chin bar", "Wide field of view"],
  "Vintage looks with modern certification.", cert="ISI, DOT")
p("Modular Flip-Up Tourer Helmet", "Helmets", "Modular", "unisex", 9990, 10990, HELMET,
  ["Matte Grey"], "Polycarbonate shell, flip-up chin bar", ["all-season"], ["touring"],
  ["modular", "certified", "sun-visor"],
  ["ECE 22.06 and ISI certified", "Flip-up chin bar", "Internal sun visor", "Intercom pockets"],
  "Flip up the chin bar at fuel stops. Built for long tours.", cert="ECE 22.06, ISI", low={"M": 2})
p("Monsoon Anti-Fog Full-Face Helmet", "Helmets", "Full-Face", "unisex", 3990, 4490, HELMET,
  ["Black", "Yellow"], "Polycarbonate shell", ["monsoon"], ["urban", "touring"],
  ["full-face", "certified", "anti-fog", "monsoon"],
  ["ISI certified", "Anti-fog visor coating", "Chin curtain"],
  "Keeps the view clear through rain and humidity.", cert="ISI")
p("Women's Fit Full-Face Helmet", "Helmets", "Full-Face", "women", 4790, 4790, ["XS", "S", "M"],
  ["Matte Teal", "Gloss White"], "Polycarbonate shell, slimmer cheek pads", ["all-season"], ["urban", "touring"],
  ["full-face", "certified", "womens-fit"],
  ["ISI and DOT certified", "Smaller shell sizes", "Ponytail-friendly lining"],
  "A full-face helmet sized for smaller heads.", cert="ISI, DOT")
p("Carbon Lite Touring Helmet", "Helmets", "Full-Face", "unisex", 18990, 21990, HELMET,
  ["Carbon"], "Carbon fibre shell", ["all-season"], ["touring"],
  ["full-face", "certified", "lightweight", "premium"],
  ["ECE 22.06 certified", "Carbon shell around 1.3 kg", "Pinlock included"],
  "Our lightest touring helmet, for long days in the saddle.", cert="ECE 22.06", new=True)

# ---------------- Gloves ----------------
p("Sahyadri Waterproof Gloves", "Gloves", "Touring Gloves", "unisex", 2490, 2790, GLOVE,
  ["Black"], "Textile with waterproof insert", ["monsoon"], ["touring"],
  ["waterproof", "monsoon", "knuckle-protection"],
  ["Waterproof insert", "Knuckle protection", "Visor wiper on thumb"],
  "Dry hands through the monsoon.", waterproof=True)
p("Spiti Winter Gauntlet Gloves", "Gloves", "Winter Gloves", "unisex", 3290, 3490, GLOVE,
  ["Black"], "Textile and leather, thermal insulation", ["winter"], ["adventure", "touring"],
  ["winter", "waterproof", "thermal", "high-altitude"],
  ["Thermal insulation", "Waterproof", "Long gauntlet cuff", "Hard knuckle"],
  "Warm, waterproof gauntlets for cold high-altitude rides.", waterproof=True)
p("Konkan Summer Mesh Gloves", "Gloves", "Summer Gloves", "unisex", 1490, 1690, GLOVE,
  ["Black", "Grey"], "Mesh and leather palm", ["summer"], ["urban"],
  ["summer", "mesh", "touchscreen"],
  ["Ventilated mesh back", "Leather palm", "Touchscreen fingertip"],
  "Cool, light gloves for city riding.")
p("Zanskar Adventure Gloves", "Gloves", "Adventure Gloves", "men", 2790, 2790, GLOVE,
  ["Black/Sand"], "Goatskin and textile", ["all-season"], ["adventure", "off-road"],
  ["adventure", "knuckle-protection"],
  ["Hard knuckle", "Reinforced palm", "Short cuff for trail riding"],
  "Tough gloves for trails and long adventure days.")
p("Women's Touring Gloves", "Gloves", "Touring Gloves", "women", 2190, 2390, ["XS", "S", "M", "L"],
  ["Black", "Maroon"], "Leather and textile", ["all-season"], ["touring", "urban"],
  ["womens-fit", "touchscreen", "knuckle-protection"],
  ["Women's fit", "Touchscreen fingertip", "Soft knuckle protection"],
  "All-season touring gloves sized for women.")
p("Women's Winter Thermal Gloves", "Gloves", "Winter Gloves", "women", 2690, 2690, ["XS", "S", "M", "L"],
  ["Black"], "Textile with thermal and waterproof layers", ["winter"], ["touring"],
  ["winter", "waterproof", "thermal", "womens-fit"],
  ["Thermal lining", "Waterproof", "Women's fit"],
  "Warm winter gloves cut for women.", waterproof=True)
p("Heritage Leather Short Gloves", "Gloves", "Leather Gloves", "men", 1990, 2290, GLOVE,
  ["Brown", "Black"], "Full-grain leather", ["all-season"], ["cruiser", "urban"],
  ["leather", "heritage", "gift"],
  ["Full-grain leather", "Snap cuff", "Padded palm"],
  "Classic short leather gloves.")

# ---------------- Boots ----------------
p("Ridgeline Adventure Boots", "Boots", "Adventure Boots", "men", 11990, 12990, BOOT_M,
  ["Black"], "Leather and synthetic with waterproof membrane", ["all-season"], ["adventure", "off-road"],
  ["waterproof", "adventure", "high-altitude", "armour"],
  ["Ankle and shin protection", "Waterproof membrane", "Oil-resistant sole"],
  "Tall adventure boots for rocky trails and river crossings.", waterproof=True)
p("Monsoon Trail Riding Boots", "Boots", "Touring Boots", "men", 7490, 7990, BOOT_M,
  ["Brown", "Black"], "Leather with waterproof membrane", ["monsoon"], ["touring"],
  ["waterproof", "monsoon"],
  ["Waterproof membrane", "Gear-shift pad", "Ankle protection"],
  "Mid-height boots that stay dry in heavy rain.", waterproof=True)
p("Heritage Lace-Up Riding Boots", "Boots", "Casual Riding Boots", "men", 4790, 5490, BOOT_M,
  ["Tan", "Dark Brown"], "Full-grain leather", ["all-season"], ["urban", "cruiser"],
  ["heritage", "leather"],
  ["Full-grain leather", "Reinforced toe", "Gear-shift pad"],
  "Classic lace-up boots you can ride and walk in.", low={"UK 9": 2})
p("Urban Riding Sneakers", "Boots", "Riding Shoes", "unisex", 3990, 3990, ["UK 5"] + BOOT_M,
  ["Black", "Sand"], "Suede and textile", ["summer"], ["urban"],
  ["summer", "everyday"],
  ["Ankle cups", "Reinforced toe box", "Grippy sole"],
  "Riding shoes that look like everyday sneakers.")
p("Women's Touring Boots", "Boots", "Touring Boots", "women", 6990, 7490, BOOT_W,
  ["Black"], "Leather with waterproof membrane", ["all-season"], ["touring"],
  ["waterproof", "womens-fit"],
  ["Women's last", "Waterproof", "Ankle protection"],
  "Waterproof touring boots built on a women's last.", waterproof=True)

# ---------------- Luggage ----------------
p("Himalayan 450 Aluminium Pannier Set", "Luggage", "Panniers", "unisex", 32990, 34990, ONE,
  ["Silver", "Black"], "Aluminium boxes with mounting rails", ["all-season"], ["adventure"],
  ["panniers", "adventure", "lockable", "high-altitude"],
  ["Two 35 L lockable boxes", "Bike-specific rails included", "Dust and water resistant"],
  "Lockable aluminium panniers made for the Himalayan 450.", bikes=["himalayan-450"])
p("Universal Waterproof Tail Bag 40L", "Luggage", "Tail Bags", "unisex", 4490, 4990, ONE,
  ["Black"], "Welded PVC tarpaulin", ["monsoon", "all-season"], ["touring", "adventure"],
  ["waterproof", "monsoon", "touring"],
  ["40 L capacity", "Fully waterproof roll-top", "Universal straps"],
  "A waterproof tail bag that straps onto almost any bike.", waterproof=True)
p("Magnetic Tank Bag 12L", "Luggage", "Tank Bags", "unisex", 2790, 2990, ONE,
  ["Black"], "Textile with magnetic base", ["all-season"], ["touring"],
  ["tank-bag", "touring"],
  ["Magnetic base", "Phone window", "Rain cover included"],
  "A quick-fit tank bag for steel-tank models.", bikes=STEEL_TANK)
p("Classic 350 Canvas Saddle Bags", "Luggage", "Saddle Bags", "unisex", 5490, 5990, ONE,
  ["Olive", "Brown"], "Waxed canvas with leather straps", ["all-season"], ["cruiser", "touring"],
  ["heritage", "saddle-bags", "gift"],
  ["Pair of 15 L bags", "Fits the factory frame", "Rain covers included"],
  "Heritage-style saddle bags for the Classic family.",
  bikes=["classic-350", "goan-classic-350", "bullet-350"])
p("Roll-Top Dry Bag 25L", "Luggage", "Dry Bags", "unisex", 1990, 1990, ONE,
  ["Yellow", "Black"], "Welded PVC", ["monsoon"], ["adventure", "touring"],
  ["waterproof", "monsoon", "gift"],
  ["25 L capacity", "Roll-top closure", "Shoulder strap"],
  "A simple waterproof bag for everything that must stay dry.", waterproof=True)
p("Riding Backpack 22L with Rain Cover", "Luggage", "Backpacks", "unisex", 2990, 3290, ONE,
  ["Black", "Grey"], "Polyester", ["all-season"], ["urban", "touring"],
  ["backpack", "gift"],
  ["22 L capacity", "Rain cover", "Chest strap", "Helmet holder"],
  "A daily riding backpack with a built-in rain cover.")

# ---------------- Protection ----------------
p("CE Level 2 Back Protector", "Protection", "Armour", "unisex", 2990, 3290, ["S/M", "L/XL"],
  ["Black"], "Viscoelastic foam", ["all-season"], ["touring", "adventure", "urban"],
  ["armour", "back-protector"],
  ["CE Level 2", "Fits most jacket back pockets", "Perforated for airflow"],
  "Upgrade your jacket's back pad to Level 2.", cert="CE Level 2")
p("Chest Protector Insert", "Protection", "Armour", "unisex", 1490, 1490, ONE,
  ["Black"], "Viscoelastic foam", ["all-season"], ["touring", "adventure"],
  ["armour"],
  ["Two-piece chest insert", "Fits most textile jackets"],
  "Adds chest protection to your riding jacket.", cert="CE Level 1")
p("Off-Road Knee Guard Set", "Protection", "Armour", "unisex", 1790, 1990, ONE,
  ["Black"], "Hard shell over foam", ["all-season"], ["off-road", "adventure"],
  ["armour", "off-road"],
  ["Hard-shell knee cups", "Adjustable straps"],
  "Strap-on knee guards for trail days.")
p("Thermal Base Layer Set", "Protection", "Layering", "unisex", 2490, 2490, GLOVE,
  ["Black"], "Merino-blend knit", ["winter"], ["adventure", "touring"],
  ["thermal", "winter", "high-altitude", "layering"],
  ["Top and bottom", "Merino blend", "Flat seams"],
  "A warm base layer for cold mornings on high passes.")
p("Neck Gaiter and Balaclava Set", "Protection", "Layering", "unisex", 790, 890, ONE,
  ["Black", "Grey"], "Fleece and stretch knit", ["winter"], ["adventure", "touring", "urban"],
  ["winter", "layering", "gift"],
  ["Fleece neck gaiter", "Thin balaclava for under the helmet"],
  "Keeps wind out of your collar and helmet.")
p("Packable Rain Over-Suit", "Protection", "Rainwear", "unisex", 2290, 2490, GLOVE,
  ["Yellow/Black"], "PU-coated nylon", ["monsoon"], ["touring", "urban"],
  ["waterproof", "monsoon", "rainwear"],
  ["Fits over riding gear", "Packs into its own pouch", "Hi-vis panels"],
  "A two-piece rain suit to pull over any jacket.", waterproof=True)

# ---------------- Bike Accessories ----------------
p("Classic 350 Touring Seat", "Bike Accessories", "Seats", "unisex", 4990, 5490, ONE,
  ["Brown", "Black"], "Gel foam with vinyl cover", ["all-season"], ["touring", "cruiser"],
  ["comfort", "touring"],
  ["Gel insert", "Wider rider base", "Bolt-on fit"],
  "A softer, wider seat for long days on the Classic.", bikes=["classic-350", "goan-classic-350"])
p("Himalayan 450 Engine Guard", "Bike Accessories", "Protection", "unisex", 3990, 3990, ONE,
  ["Black"], "Powder-coated steel tube", ["all-season"], ["adventure", "off-road"],
  ["crash-guard", "adventure"],
  ["Steel tube frame", "Bolt-on fit"],
  "Protects the engine when the trail bites back.", bikes=["himalayan-450"])
p("Himalayan 450 Tall Touring Windscreen", "Bike Accessories", "Windscreens", "unisex", 3490, 3790, ONE,
  ["Clear", "Tinted"], "Polycarbonate", ["all-season"], ["adventure", "touring"],
  ["windscreen", "touring", "high-altitude"],
  ["Taller than stock", "Scratch-resistant coating"],
  "Less wind on your chest on long highway stretches.", bikes=["himalayan-450"])
p("Hunter 350 Flyscreen", "Bike Accessories", "Windscreens", "unisex", 1990, 2190, ONE,
  ["Black"], "ABS", ["all-season"], ["urban"],
  ["styling"],
  ["Compact sporty look", "Bolt-on fit"],
  "A small flyscreen for a sharper front end.", bikes=["hunter-350"])
p("Cruiser Backrest with Pad", "Bike Accessories", "Backrests", "unisex", 2490, 2490, ONE,
  ["Black"], "Steel frame, foam pad", ["all-season"], ["cruiser", "touring"],
  ["comfort", "pillion"],
  ["Padded pillion backrest", "Bolt-on fit"],
  "More comfort for your pillion on long rides.", bikes=["meteor-350", "super-meteor-650"])
p("Aluminium Phone Mount with USB Charger", "Bike Accessories", "Electronics", "unisex", 2290, 2590, ONE,
  ["Black"], "Aluminium", ["all-season"], ["touring", "urban", "adventure"],
  ["navigation", "gift", "charger"],
  ["Vibration damper", "USB-C charger", "Handlebar clamp"],
  "A secure phone mount with charging for navigation.", bikes=ALL_BIKES)
p("Classic Tank Pad", "Bike Accessories", "Styling", "unisex", 990, 1190, ONE,
  ["Black/Chrome"], "Rubber with chrome trim", ["all-season"], ["cruiser", "urban"],
  ["styling", "gift"],
  ["Protects tank paint", "Peel-and-stick"],
  "A small tank pad that protects the paint.", bikes=["classic-350", "bullet-350", "goan-classic-350"])
p("650 Twins Bar-End Mirrors", "Bike Accessories", "Mirrors", "unisex", 2790, 2990, ONE,
  ["Black"], "Machined aluminium", ["all-season"], ["urban"],
  ["styling", "cafe-racer"],
  ["Pair of mirrors", "Anti-vibration mount"],
  "Clean café-style mirrors for the 650 twins.", bikes=["interceptor-650", "continental-gt-650"])
p("Auxiliary LED Fog Lamp Kit", "Bike Accessories", "Lighting", "unisex", 6490, 6990, ONE,
  ["Black"], "Aluminium housing, LED", ["all-season", "monsoon"], ["adventure", "touring"],
  ["lighting", "adventure", "monsoon"],
  ["Pair of LED lamps", "Switch and wiring harness", "Mounting brackets"],
  "Extra light for fog and night rides. Check local rules on auxiliary lights.",
  bikes=["himalayan-450", "scram-440", "guerrilla-450", "bear-650"])
p("All-Weather Bike Cover", "Bike Accessories", "Covers", "unisex", 1490, 1690, ONE,
  ["Grey"], "Polyester with waterproof coating", ["monsoon", "all-season"], ["urban", "cruiser", "touring"],
  ["waterproof", "monsoon", "gift"],
  ["Waterproof coating", "Elastic hem", "Lock holes"],
  "Keeps your bike dry and dust-free when parked.", bikes=ALL_BIKES, waterproof=True)

# ---------------- Tees ----------------
p("Heritage Script Tee", "Tees", "Graphic Tees", "men", 1290, 1290, APPAREL,
  ["Black", "White"], "100% cotton, 180 GSM", ["all-season"], ["urban", "cruiser"],
  ["graphic", "gift", "cotton"],
  ["Soft cotton", "Vintage script print"], "A soft cotton tee with a vintage script print.")
p("Ride the Mountains Graphic Tee", "Tees", "Graphic Tees", "men", 1190, 1390, APPAREL,
  ["Olive", "Black"], "100% cotton", ["all-season"], ["adventure"],
  ["graphic", "gift", "cotton"],
  ["Mountain road print", "Regular fit"], "For riders who'd rather be on a mountain road.")
p("Piston Crest Tee", "Tees", "Graphic Tees", "unisex", 990, 1190, APPAREL,
  ["Grey Melange", "Navy"], "Cotton blend", ["all-season"], ["urban"],
  ["graphic", "gift"],
  ["Crest chest print", "Relaxed fit"], "An easy everyday tee with a small crest.")
p("Women's Open Road Tee", "Tees", "Graphic Tees", "women", 1090, 1090, WOMEN,
  ["White", "Maroon"], "100% cotton", ["all-season"], ["urban", "touring"],
  ["graphic", "gift", "womens-fit"],
  ["Women's fit", "Open-road print"], "A soft women's tee with an open-road print.")
p("Quick-Dry Riding Base Tee", "Tees", "Performance Tees", "unisex", 1490, 1490, APPAREL,
  ["Black"], "Polyester performance knit", ["summer"], ["touring", "adventure"],
  ["quick-dry", "layering", "summer"],
  ["Moisture-wicking", "Flat seams under armour"], "Wear it under your jacket to stay dry on hot rides.")
p("Women's Café Racer Crop Tee", "Tees", "Graphic Tees", "women", 990, 1190, ["XS", "S", "M", "L"],
  ["Black"], "Cotton", ["summer"], ["urban"],
  ["graphic", "womens-fit"],
  ["Cropped fit", "Café racer print"], "A cropped tee with a café racer print.", new=True)
p("Long-Sleeve Thermal Riding Tee", "Tees", "Performance Tees", "men", 1690, 1690, APPAREL,
  ["Black", "Charcoal"], "Brushed polyester", ["winter"], ["touring", "adventure"],
  ["thermal", "winter", "layering", "high-altitude"],
  ["Brushed inside for warmth", "Thumb loops"], "A warm long-sleeve layer for winter rides.")

# ---------------- Hoodies ----------------
p("Garage Crew Hoodie", "Hoodies", "Pullover Hoodies", "men", 2490, 2790, APPAREL,
  ["Black", "Olive"], "Cotton fleece, 320 GSM", ["winter"], ["urban"],
  ["winter", "gift", "cotton"],
  ["Heavy cotton fleece", "Kangaroo pocket"], "A heavyweight hoodie for cold garage evenings.")
p("Women's Mountain Zip Hoodie", "Hoodies", "Zip Hoodies", "women", 2690, 2690, WOMEN,
  ["Maroon", "Grey"], "Cotton-poly fleece", ["winter"], ["urban", "touring"],
  ["winter", "gift", "womens-fit"],
  ["Full zip", "Women's fit", "Mountain print"], "A zip hoodie with a mountain print.")
p("Windproof Riding Hoodie", "Hoodies", "Riding Hoodies", "unisex", 3490, 3990, APPAREL,
  ["Black"], "Fleece with windproof membrane", ["winter"], ["urban"],
  ["winter", "windproof", "armour-ready"],
  ["Windproof membrane", "Pockets for CE armour (sold separately)"],
  "A hoodie that blocks wind and takes armour inserts. Not a substitute for a riding jacket.")
p("Heritage Fleece Pullover", "Hoodies", "Pullover Hoodies", "men", 2290, 2290, APPAREL,
  ["Navy", "Grey"], "Polar fleece", ["winter"], ["urban", "cruiser"],
  ["winter", "gift", "heritage"],
  ["Half zip", "Polar fleece"], "A warm half-zip fleece with heritage styling.")

# ---------------- Caps ----------------
p("Classic Logo Cap", "Caps", "Caps", "unisex", 690, 790, ONE, ["Black", "Khaki"], "Cotton twill",
  ["all-season"], ["urban"], ["gift"], ["Adjustable strap", "Embroidered logo"], "An everyday cotton cap.")
p("Trucker Mesh Cap", "Caps", "Caps", "unisex", 790, 790, ONE, ["Olive"], "Cotton front, mesh back",
  ["summer"], ["urban"], ["gift", "summer"], ["Snapback", "Mesh back"], "A breezy trucker cap.")
p("Wool Beanie", "Caps", "Beanies", "unisex", 590, 690, ONE, ["Black", "Grey"], "Acrylic-wool blend",
  ["winter"], ["urban", "adventure"], ["gift", "winter"], ["Ribbed knit", "Folded cuff"],
  "A warm beanie for cold stops.")
p("Women's Twill Cap", "Caps", "Caps", "women", 690, 690, ONE, ["Maroon"], "Cotton twill",
  ["all-season"], ["urban"], ["gift", "womens-fit"], ["Smaller crown", "Adjustable strap"],
  "A cap with a smaller fit.")

# ---------------- Merchandise ----------------
p("Enamel Badge Keychain", "Merchandise", "Keychains", "unisex", 490, 490, ONE, ["Brass"], "Brass and enamel",
  ["all-season"], ["urban"], ["gift"], ["Enamel badge", "Split ring"], "A small gift for any rider.")
p("Steel Camping Mug", "Merchandise", "Drinkware", "unisex", 690, 790, ONE, ["Cream"], "Enamelled steel",
  ["all-season"], ["adventure", "touring"], ["gift", "camping"], ["350 ml", "Enamel finish"],
  "For roadside chai on long rides.")
p("Leather Card Wallet", "Merchandise", "Wallets", "unisex", 1490, 1690, ONE, ["Tan", "Black"],
  "Full-grain leather", ["all-season"], ["urban"], ["gift", "leather"], ["Four card slots", "Embossed crest"],
  "A slim leather wallet.")
p("Vintage Poster Print Set", "Merchandise", "Posters", "unisex", 1290, 1290, ONE, ["Multi"], "Art paper",
  ["all-season"], ["urban"], ["gift", "decor"], ["Set of three A3 prints"],
  "Three vintage-style riding posters for the garage wall.")
p("1:12 Scale Heritage Bike Model", "Merchandise", "Models", "unisex", 3490, 3490, ONE, ["Black"],
  "Die-cast metal", ["all-season"], ["cruiser"], ["gift", "collectible"], ["Die-cast metal", "Display base"],
  "A detailed die-cast model for the shelf.", low={"One Size": 2})


# ---------------- 175 generated demo products (scripts/catalog_extended.py): 250 in total ----------------
from catalog_extended import generate as generate_extended  # noqa: E402

generate_extended(p, BIKES, {x["name"] for x in PRODUCTS})


def assign_pool_photos() -> None:
    """Generated products get two different photos from their category pool (rotating, so photos spread evenly)."""
    counters: dict[str, int] = {}
    for prod in PRODUCTS:
        pool = prod.pop("_pool", None)
        if prod["images"]:
            continue
        key = pool if pool in PHOTOS["pools"] else prod["category"]
        keys = PHOTOS["pools"][key]
        c = counters.get(key, 0)
        counters[key] = c + 1
        a = keys[c % len(keys)]
        b = keys[(c + 1 + len(keys) // 2) % len(keys)]
        if b == a:
            b = keys[(c + 1) % len(keys)]
        prod["images"] = [photo_url(a), photo_url(b)]


OFFERS = [
    {"id": "OFF-01", "code": "RIDEON300", "title": "₹300 off orders above ₹3,000",
     "type": "flat", "value": 300, "minOrder": 3000, "appliesTo": "all", "validTill": "2026-12-31"},
    {"id": "OFF-02", "code": "MONSOON10", "title": "10% off waterproof gear above ₹5,000",
     "type": "percent", "value": 10, "minOrder": 5000, "appliesTo": "tag:waterproof", "validTill": "2026-12-31"},
    {"id": "OFF-03", "code": "KITUP1500", "title": "₹1,500 off when your order is above ₹15,000",
     "type": "flat", "value": 1500, "minOrder": 15000, "appliesTo": "all", "validTill": "2026-12-31"},
    {"id": "OFF-04", "code": "FIRSTGEAR", "title": "₹250 off your first order above ₹2,000",
     "type": "flat", "value": 250, "minOrder": 2000, "appliesTo": "first-order", "validTill": "2026-12-31"},
]

SIZE_GUIDES = {
    "tops": {"label": "Jackets, tees and hoodies", "unit": "cm", "measure": "Chest",
             "rows": [["XS", "84-88"], ["S", "88-94"], ["M", "94-100"], ["L", "100-106"], ["XL", "106-112"],
                      ["XXL", "112-118"], ["3XL", "118-124"]],
             "tip": "Measure around the fullest part of your chest. Between sizes on riding jackets? Size up for layers."},
    "bottoms": {"label": "Riding pants and jeans", "unit": "cm", "measure": "Waist",
                "rows": [["XS", "68-72"], ["S", "72-78"], ["M", "78-84"], ["L", "84-90"], ["XL", "90-96"],
                         ["XXL", "96-102"], ["3XL", "102-108"]],
                "tip": "Measure at your natural waist. Knee armour sits best when the inseam is right."},
    "helmets": {"label": "Helmets", "unit": "cm", "measure": "Head circumference",
                "rows": [["XS", "53-54"], ["S", "55-56"], ["M", "57-58"], ["L", "59-60"], ["XL", "61-62"]],
                "tip": "Measure just above the eyebrows. A new helmet should feel snug, it beds in with use."},
    "gloves": {"label": "Gloves", "unit": "cm", "measure": "Palm circumference",
               "rows": [["XS", "16-17"], ["S", "17-19"], ["M", "19-21"], ["L", "21-23"], ["XL", "23-25"],
                        ["XXL", "25-27"]],
               "tip": "Measure around the palm below the knuckles, excluding the thumb."},
    "boots": {"label": "Boots", "unit": "UK / EU / foot length cm",
              "measure": "Foot length",
              "rows": [["UK 3", "EU 36 / 22.5"], ["UK 4", "EU 37 / 23.5"], ["UK 5", "EU 38 / 24"],
                       ["UK 6", "EU 39 / 25"], ["UK 7", "EU 41 / 25.5"], ["UK 8", "EU 42 / 26.5"],
                       ["UK 9", "EU 43 / 27.5"], ["UK 10", "EU 44 / 28"], ["UK 11", "EU 45 / 29"]],
              "tip": "Measure heel to longest toe in the evening. Riding socks add a little thickness."},
}

PINCODES = [
    ("110001", "New Delhi", "Delhi", True, 2, True), ("400001", "Mumbai", "Maharashtra", True, 2, True),
    ("411001", "Pune", "Maharashtra", True, 3, True), ("560001", "Bengaluru", "Karnataka", True, 2, True),
    ("600001", "Chennai", "Tamil Nadu", True, 2, True), ("700001", "Kolkata", "West Bengal", True, 3, True),
    ("500001", "Hyderabad", "Telangana", True, 3, True), ("380001", "Ahmedabad", "Gujarat", True, 3, True),
    ("452001", "Indore", "Madhya Pradesh", True, 3, True), ("462001", "Bhopal", "Madhya Pradesh", True, 4, True),
    ("302001", "Jaipur", "Rajasthan", True, 3, True), ("226001", "Lucknow", "Uttar Pradesh", True, 4, True),
    ("160017", "Chandigarh", "Chandigarh", True, 3, True), ("682001", "Kochi", "Kerala", True, 4, True),
    ("403001", "Panaji", "Goa", True, 3, True), ("248001", "Dehradun", "Uttarakhand", True, 4, True),
    ("175131", "Manali", "Himachal Pradesh", True, 6, False), ("194101", "Leh", "Ladakh", True, 7, False),
    ("737101", "Gangtok", "Sikkim", True, 7, False), ("781001", "Guwahati", "Assam", True, 5, True),
    ("190001", "Srinagar", "Jammu and Kashmir", True, 6, False), ("744101", "Port Blair", "Andaman and Nicobar", False, None, False),
]

PROFILES = [
    {"id": "P1", "name": "Arjun (sample)", "bike": "himalayan-450", "riderType": "adventure", "gender": "men",
     "sizes": {"tops": "L", "bottoms": "L", "helmets": "L", "gloves": "L", "boots": "UK 9"},
     "budget": 15000, "notes": "Plans a Ladakh trip; owns a helmet already; prefers black and khaki.",
     "recentlyViewed": ["RE-JKT-002", "RE-BOT-001", "RE-LUG-001"]},
    {"id": "P2", "name": "Meera (sample)", "bike": "hunter-350", "riderType": "urban", "gender": "women",
     "sizes": {"tops": "M", "bottoms": "S", "helmets": "S", "gloves": "S", "boots": "UK 5"},
     "budget": 8000, "notes": "City commuter in Bengaluru; wants lighter summer gear and a women's-fit helmet.",
     "recentlyViewed": ["RE-JKT-006", "RE-HLM-007"]},
    {"id": "P3", "name": "Kabir (sample)", "bike": "classic-350", "riderType": "cruiser", "gender": "men",
     "sizes": {"tops": "XL", "bottoms": "XL", "helmets": "XL", "gloves": "XL", "boots": "UK 10"},
     "budget": 6000, "notes": "Weekend rider; likes heritage styling; often buys gifts for his riding group.",
     "recentlyViewed": ["RE-JKT-007", "RE-LUG-004", "RE-ACC-001"]},
]


def main() -> None:
    DATA.mkdir(exist_ok=True)
    assign_pool_photos()

    def dump(name, obj):
        (DATA / name).write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    dump("products.json", PRODUCTS)
    dump("bikes.json", [{"id": i, "name": n, "family": f} for i, n, f in BIKES])
    dump("offers.json", OFFERS)
    dump("sizeGuides.json", SIZE_GUIDES)
    dump("pincodes.json", [{"pincode": c, "city": city, "state": st, "deliverable": d, "days": days, "cod": cod}
                           for c, city, st, d, days, cod in PINCODES])
    dump("profiles.json", PROFILES)
    credits = ["# Photo credits", "", "Product and page photos are from [Unsplash](https://unsplash.com) under the",
               "[Unsplash License](https://unsplash.com/license) (free to use, including commercially; credit is",
               "appreciated, not required). They show the type of item, not the exact product, and carry no brand logos.",
               "Client-approved photos placed in BRAND_ASSETS/products/ replace them automatically.", "",
               "| Photo | Photographer |", "|---|---|"]
    for key, ph in sorted(PHOTOS["photos"].items()):
        credits.append(f"| [{key}](https://images.unsplash.com/{ph['id']}?w=600) | [{ph['by']}]({ph['page']}) |")
    (DATA / "PHOTO_CREDITS.md").write_text("\n".join(credits) + "\n", encoding="utf-8")
    print(f"Client photos used for {client_photo_count} products (BRAND_ASSETS/products/); the rest use free-licence photos.")
    print(f"Wrote {len(PRODUCTS)} products and supporting files to {DATA}")


if __name__ == "__main__":
    main()
