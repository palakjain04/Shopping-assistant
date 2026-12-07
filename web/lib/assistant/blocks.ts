/** Turns tool results into UI blocks. Every product id is re-checked against the catalog. */
import { getProduct } from "../catalog";
import { formatINRShort } from "../format";
import type { Product } from "../types";
import type { Block, ProductCardData } from "./protocol";

export function cardData(p: Product): ProductCardData {
  const real = getProduct(p.id);
  if (!real) throw new Error(`Unknown product id ${p.id}`);
  return {
    id: real.id,
    name: real.name,
    category: real.category,
    gender: real.gender,
    price: real.price,
    mrp: real.mrp,
    discountPct: real.discountPct,
    rating: real.rating,
    reviewCount: real.reviewCount,
    colors: real.colors,
    sizesInStock: real.sizes.filter((s) => (real.sizeStock[s] ?? 0) > 0),
    image: real.images[0],
    certification: real.certification,
    waterproof: real.waterproof,
    lowStock: Object.values(real.sizeStock).some((q) => q > 0 && q <= 3),
  };
}

const valid = (list: Product[]) => list.filter((p) => !!getProduct(p.id));

export function carousel(title: string, list: Product[]): Block {
  return { type: "carousel", title, products: valid(list).map(cardData) };
}

export function comparison(list: Product[]): Block {
  const ps = valid(list).slice(0, 3);
  const row = (label: string, f: (p: Product) => string) => ({ label, values: ps.map(f) });
  return {
    type: "comparison",
    products: ps.map(cardData),
    rows: [
      row("Price", (p) => formatINRShort(p.price)),
      row("Category", (p) => p.subcategory),
      row("Protection / certification", (p) => p.certification ?? "None stated"),
      row("Waterproof", (p) => (p.waterproof ? "Yes" : "No")),
      row("Material", (p) => p.material),
      row("Season", (p) => p.season.join(", ")),
      row("Best for", (p) => p.riderType.join(", ")),
      row("Sizes in stock", (p) => p.sizes.filter((s) => (p.sizeStock[s] ?? 0) > 0).join(", ") || "Sold out"),
      row("Rating", (p) => (p.reviewCount ? `${p.rating} (${p.reviewCount})` : "No reviews yet")),
    ],
  };
}

export function chips(list: string[]): Block {
  return { type: "chips", chips: [...new Set(list)].slice(0, 4) };
}
