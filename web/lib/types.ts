export type Gender = "men" | "women" | "unisex";
export type Season = "all-season" | "summer" | "monsoon" | "winter";
export type RiderType = "touring" | "adventure" | "urban" | "cruiser" | "off-road";
export type Department = "Gear" | "Apparel" | "Accessories" | "Merch";

export interface Product {
  id: string;
  name: string;
  department: Department;
  category: string;
  subcategory: string;
  gender: Gender;
  price: number;
  mrp: number;
  discountPct: number;
  rating: number;
  reviewCount: number;
  sizes: string[];
  sizeStock: Record<string, number>;
  stock: number;
  colors: string[];
  material: string;
  season: Season[];
  riderType: RiderType[];
  fitment: "universal" | "specific";
  compatibleBikes: string[];
  certification: string | null;
  waterproof: boolean;
  isNew: boolean;
  tags: string[];
  features: string[];
  images: string[];
  description: string;
}

export interface Bike {
  id: string;
  name: string;
  family: string;
}

export interface Offer {
  id: string;
  code: string;
  title: string;
  type: "flat" | "percent";
  value: number;
  minOrder: number;
  appliesTo: string;
  validTill: string;
}

export interface SizeGuide {
  label: string;
  unit: string;
  measure: string;
  rows: [string, string][];
  tip: string;
}

export interface Pincode {
  pincode: string;
  city: string;
  state: string;
  deliverable: boolean;
  days: number | null;
  cod: boolean;
}

export interface Profile {
  id: string;
  name: string;
  bike: string;
  riderType: RiderType;
  gender: Gender;
  sizes: Record<string, string>;
  budget: number;
  notes: string;
  recentlyViewed: string[];
}

export type SortKey = "bestsellers" | "price-desc" | "price-asc" | "discount" | "new" | "rating";

export interface ProductFilter {
  q?: string;
  department?: string;
  category?: string[];
  gender?: Gender[];
  size?: string[];
  color?: string[];
  bike?: string;
  riderType?: string[];
  season?: string[];
  priceMin?: number;
  priceMax?: number;
  ratingMin?: number;
  waterproof?: boolean;
  inStockOnly?: boolean;
  onSale?: boolean;
  tags?: string[];
  ids?: string[];
}
