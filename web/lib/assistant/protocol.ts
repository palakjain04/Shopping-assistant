/**
 * Wire format between the chat panel and POST /api/chat.
 * The server streams NDJSON events; facts in blocks come only from tool results.
 */
import { z } from "zod";
import type { Offer, SizeGuide } from "../types";

export const PrefsSchema = z.object({
  bike: z.string().optional(),
  budget: z.number().optional(),
  budgetFor: z.string().optional(), // category the budget was stated for; empty = any
  size: z.string().optional(),
  shoeSize: z.string().optional(),
  gender: z.enum(["men", "women"]).optional(),
  color: z.string().optional(),
  profileId: z.string().optional(),
});
export type Prefs = z.infer<typeof PrefsSchema>;

export const ChatRequestSchema = z.object({
  sessionId: z.string().min(6).max(64),
  accessCode: z.string().max(64).optional(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) }))
    .min(1)
    .max(40),
  pageContext: z.object({
    path: z.string().max(200),
    productId: z.string().max(20).optional(),
    category: z.string().max(60).optional(),
  }),
  cartSummary: z.object({
    count: z.number(),
    items: z.array(z.object({ id: z.string(), size: z.string(), qty: z.number() })).max(30),
  }),
  preferences: PrefsSchema,
  context: z.object({
    lastProductIds: z.array(z.string()).max(24),
    lastQuestion: z.string().max(60).optional(),
    lastSearch: z.record(z.string(), z.unknown()).optional(),
  }),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export interface ProductCardData {
  id: string;
  name: string;
  category: string;
  gender: string;
  price: number;
  mrp: number;
  discountPct: number;
  rating: number;
  reviewCount: number;
  colors: string[];
  sizesInStock: string[];
  image: string;
  certification: string | null;
  waterproof: boolean;
  lowStock: boolean;
}

export type Block =
  | { type: "carousel"; title: string; products: ProductCardData[] }
  | {
      type: "comparison";
      products: ProductCardData[];
      rows: { label: string; values: string[] }[];
    }
  | {
      type: "bundle";
      title: string;
      items: { slot: string; product: ProductCardData; size?: string }[];
      total: number;
      mrpTotal: number;
    }
  | {
      /** Trip kit: one section per category, up to 5 options each; products[0] is the recommended pick */
      type: "kit";
      title: string;
      sections: { slot: string; products: ProductCardData[]; size?: string }[];
      /** total of the recommended picks */
      total: number;
      mrpTotal: number;
    }
  | { type: "size_guide"; key: string; guide: SizeGuide; productName?: string }
  | { type: "chips"; chips: string[] }
  | { type: "offer_card"; offers: Offer[] }
  | {
      type: "delivery_result";
      pincode: string;
      found: boolean;
      deliverable: boolean;
      city?: string;
      state?: string;
      days?: number | null;
      cod?: boolean;
    }
  | { type: "cart_confirmation"; id: string; name: string; size: string; color: string; qty: number; price: number; image: string }
  | { type: "notice"; tone: "info" | "warn"; text: string }
  | { type: "error"; message: string; retryText?: string };

export type ClientAction =
  | { kind: "add_to_cart"; id: string; size: string; color: string; qty: number }
  | { kind: "add_to_wishlist"; id: string };

export type ChatEvent =
  | { t: "text"; d: string }
  | { t: "block"; block: Block }
  | { t: "action"; action: ClientAction }
  | { t: "prefs"; prefs: Prefs }
  | { t: "context"; lastProductIds: string[]; lastQuestion?: string; lastSearch?: Record<string, unknown> }
  | { t: "done"; source: string; ms: number; tools?: string[] }
  | { t: "error"; message: string; code?: string };
