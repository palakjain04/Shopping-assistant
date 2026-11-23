"""Create consistent placeholder product images (SVG) in web/public/products.

Two per product: -1 light studio card, -2 dark detail card. Original artwork only,
no brand assets. Replaced later if the client supplies approved photos.

    python scripts/make_placeholders.py
"""
from __future__ import annotations

import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "public" / "products"

SWATCH = {
    "black": "#1c1c1c", "white": "#f4f4f2", "olive": "#5b6236", "khaki": "#b49b6b", "sand": "#cbb68e",
    "grey": "#8a8a8a", "maroon": "#6d1f2a", "teal": "#1f6f6d", "brown": "#6b4429", "indigo": "#2f3a63",
    "silver": "#bfc3c7", "red": "#b3261e", "cream": "#ece2cc", "yellow": "#e3b21a", "carbon": "#2b2b2b",
    "tan": "#a8763e", "navy": "#1f2b4a", "charcoal": "#3a3a3a", "clear": "#dfe8ec", "tinted": "#4b5560",
    "brass": "#b08d3c", "multi": "#9c6b3c", "melange": "#a3a3a3",
}

# Simple line-art glyphs per category (original, 200x200 box)
GLYPH = {
    "Riding Jackets": "M60 40 L90 30 L100 45 L110 30 L140 40 L165 80 L150 90 L140 75 L140 170 L60 170 L60 75 L50 90 L35 80 Z M100 45 L100 170",
    "Riding Pants": "M65 30 L135 30 L140 170 L108 170 L100 80 L92 170 L60 170 Z",
    "Helmets": "M40 120 C40 60 80 35 110 35 C150 35 165 70 165 110 L165 140 L60 140 C50 140 40 132 40 120 Z M90 85 L165 85 L165 115 L95 115 Z",
    "Gloves": "M70 170 L70 95 L60 70 L72 66 L82 90 L82 40 L94 40 L96 85 L98 32 L110 32 L110 85 L114 38 L126 40 L124 92 L132 60 L143 64 L132 120 L130 170 Z",
    "Boots": "M70 30 L110 30 L112 120 L160 135 L165 165 L60 165 L60 140 Z M60 150 L165 150",
    "Luggage": "M45 70 L155 70 L155 165 L45 165 Z M80 70 L80 50 L120 50 L120 70 M45 110 L155 110",
    "Protection": "M100 30 C130 30 150 45 150 70 L150 150 C150 165 125 175 100 175 C75 175 50 165 50 150 L50 70 C50 45 70 30 100 30 Z M70 75 L130 75 M70 105 L130 105 M70 135 L130 135",
    "Bike Accessories": "M55 140 A28 28 0 1 0 55.1 140 M145 140 A28 28 0 1 0 145.1 140 M55 140 L90 85 L130 85 L145 140 M90 85 L80 60 L65 60 M130 85 L140 65 L155 65",
    "Tees": "M60 45 L85 35 C90 45 110 45 115 35 L140 45 L165 75 L145 90 L140 80 L140 170 L60 170 L60 80 L55 90 L35 75 Z",
    "Hoodies": "M60 50 L80 40 C85 25 115 25 120 40 L140 50 L165 85 L148 95 L140 85 L140 170 L60 170 L60 85 L52 95 L35 85 Z M80 40 C85 60 115 60 120 40 M75 130 L125 130 L120 150 L80 150 Z",
    "Caps": "M45 120 C45 70 75 50 105 50 C135 50 155 75 155 120 Z M150 120 L190 128 L150 132 M100 50 L100 120",
    "Merchandise": "M100 35 L118 80 L165 82 L128 110 L141 158 L100 130 L59 158 L72 110 L35 82 L82 80 Z",
}


def color_of(name: str) -> str:
    for word in name.lower().replace("/", " ").split():
        if word in SWATCH:
            return SWATCH[word]
    return "#7a7a7a"


def card(p: dict, dark: bool) -> str:
    bg, fg, sub = ("#1c1c1c", "#f2f2f2", "#9a9a9a") if dark else ("#efedea", "#1c1c1c", "#6b6b6b")
    tint = color_of(p["colors"][0])
    name = html.escape(p["name"])
    cat = html.escape(p["category"].upper())
    glyph = GLYPH.get(p["category"], GLYPH["Merchandise"])
    scale = 2.2 if not dark else 1.6
    gx = 400 - 100 * scale
    gy = 150 if not dark else 220
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" role="img" aria-label="{name} (demo image)">
  <rect width="800" height="1000" fill="{bg}"/>
  <circle cx="400" cy="{gy + 100 * scale}" r="{120 * scale}" fill="{tint}" opacity="{0.22 if not dark else 0.35}"/>
  <g transform="translate({gx} {gy}) scale({scale})" fill="none" stroke="{tint if not dark else fg}" stroke-width="{4 / scale * 1.6:.2f}" stroke-linejoin="round" stroke-linecap="round">
    <path d="{glyph}"/>
  </g>
  <text x="400" y="{870 if not dark else 830}" text-anchor="middle" font-family="Arial, sans-serif" font-size="26" letter-spacing="4" fill="{sub}">{cat}</text>
  <text x="400" y="{915 if not dark else 875}" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="600" fill="{fg}">{name}</text>
  <text x="770" y="40" text-anchor="end" font-family="Arial, sans-serif" font-size="20" fill="{sub}">DEMO IMAGE</text>
</svg>
"""


def landscape(w: int, h: int, sky_top: str, sky_bottom: str, ridge: list[str], label: str = "") -> str:
    """Original layered-mountain artwork used for hero, tiles and stories."""
    layers = []
    for i, col in enumerate(ridge):
        base = h * (0.45 + i * 0.13)
        pts = []
        steps = 9
        for s in range(steps + 1):
            x = w * s / steps
            amp = h * (0.16 - i * 0.03)
            y = base - amp * (0.5 + 0.5 * ((s * (37 + i * 11)) % 7) / 6)
            pts.append(f"{x:.0f},{y:.0f}")
        layers.append(f'<polygon points="0,{h} {" ".join(pts)} {w},{h}" fill="{col}"/>')
    road = (f'<path d="M{w*0.46:.0f} {h} C {w*0.5:.0f} {h*0.85:.0f}, {w*0.52:.0f} {h*0.78:.0f}, {w*0.56:.0f} {h*0.72:.0f}" '
            f'stroke="#d9cdb4" stroke-opacity="0.35" stroke-width="{w*0.012:.0f}" fill="none"/>')
    text = (f'<text x="{w-24}" y="36" text-anchor="end" font-family="Arial, sans-serif" font-size="18" '
            f'fill="#ffffff" fill-opacity="0.55">{html.escape(label)}</text>') if label else ""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustrated mountain road (demo artwork)">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{sky_top}"/><stop offset="1" stop-color="{sky_bottom}"/></linearGradient></defs>
  <rect width="{w}" height="{h}" fill="url(#sky)"/>
  <circle cx="{w*0.72:.0f}" cy="{h*0.28:.0f}" r="{h*0.07:.0f}" fill="#f3d9a4" fill-opacity="0.85"/>
  {''.join(layers)}
  {road}
  {text}
</svg>
"""


def tile(category: str) -> str:
    glyph = GLYPH.get(category, GLYPH["Merchandise"])
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="{html.escape(category)} (demo artwork)">
  <defs><radialGradient id="g" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="#4a4233"/><stop offset="1" stop-color="#151515"/></radialGradient></defs>
  <rect width="600" height="600" fill="url(#g)"/>
  <g transform="translate(130 90) scale(1.7)" fill="none" stroke="#e9e2d3" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" opacity="0.9"><path d="{glyph}"/></g>
  <text x="576" y="34" text-anchor="end" font-family="Arial, sans-serif" font-size="16" fill="#ffffff" fill-opacity="0.45">DEMO ARTWORK</text>
</svg>
"""


BIKE_GLYPH = ("M120 300 A70 70 0 1 0 120.1 300 M480 300 A70 70 0 1 0 480.1 300 M120 300 L210 190 L330 190 L400 230 L480 300 "
              "M210 190 L250 260 L340 260 L400 230 M330 190 L350 150 L420 150 M200 170 L270 170 M400 230 L430 140 L470 130")


def bike(name: str, family: str) -> str:
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" role="img" aria-label="{html.escape(name)} silhouette (demo artwork)">
  <rect width="600" height="420" fill="#111111"/>
  <text x="300" y="250" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="96" font-weight="900" fill="#ffffff" fill-opacity="0.05">{html.escape(family.upper())}</text>
  <g fill="none" stroke="#e9e2d3" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="{BIKE_GLYPH}"/></g>
</svg>
"""


def main() -> None:
    products = json.loads((ROOT / "data" / "products.json").read_text(encoding="utf-8"))
    bikes = json.loads((ROOT / "data" / "bikes.json").read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    for p in products:
        (OUT / f"{p['id']}-1.svg").write_text(card(p, dark=False), encoding="utf-8")
        (OUT / f"{p['id']}-2.svg").write_text(card(p, dark=True), encoding="utf-8")
    print(f"Wrote {len(products) * 2} placeholder images to {OUT.relative_to(ROOT)}")

    art = OUT.parent / "art"
    art.mkdir(exist_ok=True)
    (art / "hero.svg").write_text(landscape(1920, 1080, "#2a2522", "#7b5a3c", ["#4b3a2d", "#33291f", "#1f1914", "#0f0c0a"], "DEMO ARTWORK"), encoding="utf-8")
    (art / "story.svg").write_text(landscape(1200, 900, "#25303a", "#8fa0a8", ["#5d6b70", "#3f4a4f", "#262d31", "#121618"], "DEMO ARTWORK"), encoding="utf-8")
    (art / "monsoon.svg").write_text(landscape(1600, 600, "#1f2a2a", "#4d6461", ["#2f4441", "#22322f", "#172220", "#0c1312"], "DEMO ARTWORK"), encoding="utf-8")
    (art / "assistant.svg").write_text(landscape(1200, 420, "#3b2f25", "#a77a4b", ["#5c4532", "#3f3024", "#2a2019", "#16110d"]), encoding="utf-8")
    tiles = art / "tiles"
    tiles.mkdir(exist_ok=True)
    for cat in sorted({p["category"] for p in products}):
        (tiles / f"{cat.lower().replace(' ', '-')}.svg").write_text(tile(cat), encoding="utf-8")
    bdir = art / "bikes"
    bdir.mkdir(exist_ok=True)
    for b in bikes:
        (bdir / f"{b['id']}.svg").write_text(bike(b["name"], b["family"]), encoding="utf-8")
    print(f"Wrote hero, story, banner, {len(list(tiles.iterdir()))} category tiles and {len(bikes)} bike silhouettes to {art.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
