/**
 * PROVIDER=mock: a rule-based "agent" that follows the same behaviour rules as the
 * system prompt (prompts.ts) and calls the same tools (tools.ts). It lets the UI be
 * built, rehearsed and demoed with zero cloud calls, and is the fallback if the
 * real agent fails.
 */
import { getProduct, sizeGuideKey, sortProducts } from "../../catalog";
import { formatINRShort } from "../../format";
import type { Product } from "../../types";
import { carousel, cardData, chips, comparison } from "../blocks";
import type { Block, ChatRequest, ClientAction, Prefs } from "../protocol";
import { bikeName, get_product, search_catalog, search_products, store_info, type SearchArgs } from "../tools";
import { parse, type Parsed, type Slots } from "./nlu";

export interface Reply {
  text: string;
  blocks: Block[];
  actions: ClientAction[];
  prefs: Prefs;
  context: { lastProductIds: string[]; lastQuestion?: string; lastSearch?: Record<string, unknown> };
  tools: string[];
}

const LETTER_SIZE_CATS = new Set(["Riding Jackets", "Riding Pants", "Gloves", "Tees", "Hoodies", "Protection"]);
const CLARIFY: Record<string, { q: string; qh: string; options: string[] }> = {
  Helmets: { q: "Do you mostly ride in the city, on tours, or off-road?", qh: "Aap zyada city mein chalate ho, touring ya off-road?", options: ["City", "Touring", "Off-road"] },
  "Riding Jackets": { q: "Where will you ride it most: monsoon rain, summer heat, or the mountains?", qh: "Jacket kahan zyada use hogi: baarish, garmi ya pahaad?", options: ["Monsoon", "Summer heat", "Mountains (winter)"] },
  Gloves: { q: "Summer, monsoon or winter riding?", qh: "Garmi, baarish ya thand ke liye?", options: ["Summer", "Monsoon", "Winter"] },
  Boots: { q: "Do you want waterproof touring boots or everyday riding shoes?", qh: "Waterproof touring boots chahiye ya daily riding shoes?", options: ["Waterproof touring", "Everyday riding shoes"] },
};

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const PLURAL: Record<string, string> = { Luggage: "luggage items", Merchandise: "merchandise items", Protection: "protection items" };
const plural = (cat: string) => PLURAL[cat] ?? cat.toLowerCase();

export function mockReply(req: ChatRequest): Reply {
  const last = [...req.messages].reverse().find((m) => m.role === "user")?.text ?? "";
  const parsed = parse(last);
  const r = new Responder(req, parsed);
  r.run();
  return r.out();
}

class Responder {
  text: string[] = [];
  blocks: Block[] = [];
  actions: ClientAction[] = [];
  follow: string[] = [];
  tools: string[] = [];
  prefs: Prefs;
  lastProductIds: string[];
  lastQuestion?: string;
  lastSearch?: Record<string, unknown>;
  hi: boolean;
  ignoreBudget = false;

  constructor(private req: ChatRequest, private p: Parsed) {
    this.prefs = { ...req.preferences };
    this.lastProductIds = req.context.lastProductIds;
    this.lastSearch = req.context.lastSearch;
    this.hi = p.hinglish;
  }

  H(en: string, hi?: string) {
    return this.hi && hi ? hi : en;
  }
  say(s: string) {
    this.text.push(s);
  }
  show(title: string, list: Product[]) {
    if (!list.length) return;
    this.blocks.push(carousel(title, list));
    this.lastProductIds = list.map((p) => p.id);
  }
  chips(...c: string[]) {
    this.follow.push(...c);
  }

  out(): Reply {
    const follow = this.follow.length ? this.follow : ["Show helmets", "Gear for my bike", "Gift ideas"];
    return {
      text: this.text.join(" "),
      blocks: [...this.blocks, chips(follow)],
      actions: this.actions,
      prefs: this.prefs,
      context: { lastProductIds: this.lastProductIds.slice(0, 24), lastQuestion: this.lastQuestion, lastSearch: this.lastSearch },
      tools: this.tools,
    };
  }

  /** Remember bike / size / budget / gender the shopper states about themselves. */
  remember(s: Slots, intent: string) {
    if (s.bike && intent !== "gift") this.prefs.bike = s.bike;
    if (s.size && intent !== "gift") this.prefs.size = s.size;
    if (s.shoeSize && intent !== "gift") this.prefs.shoeSize = s.shoeSize;
    if (s.gender && !["gift", "bundle"].includes(intent)) this.prefs.gender = s.gender;
    if (s.priceMax && ["search", "refine"].includes(intent)) {
      this.prefs.budget = s.priceMax;
      this.prefs.budgetFor = s.category ?? (intent === "refine" ? (this.lastSearch?.category as string | undefined) : undefined);
    }
  }

  /** Resolve "the first two", "this", product names, page product, last results. */
  refs(s: Slots, n = 1): string[] {
    if (s.named.length) return s.named.slice(0, Math.max(n, s.named.length));
    if (s.ordinals.length) {
      return s.ordinals
        .map((i) => (i === -1 ? this.lastProductIds[this.lastProductIds.length - 1] : this.lastProductIds[i]))
        .filter(Boolean);
    }
    // On a product page, "this / which size / what goes with" means the page product.
    const focus = this.req.pageContext.productId;
    if (focus) return [focus];
    return this.lastProductIds.slice(0, n);
  }

  run() {
    const { intent, slots } = this.p;
    // Answering a pending question?
    const lq = this.req.context.lastQuestion;
    if (lq?.startsWith("bundle:") && ["refine", "search", "unknown"].includes(intent) && !slots.category) {
      this.remember(slots, "refine");
      return this.bundle(lq.slice(7) as never, true);
    }
    if (lq?.startsWith("size_for:") && slots.size && ["refine", "add_to_cart", "unknown"].includes(intent)) {
      this.remember(slots, "refine");
      return this.addToCart(lq.slice(9));
    }
    if (/(any price|ignore (my )?budget|no budget|forget (the )?budget|budget nahi)/i.test(this.p.text)) {
      this.prefs.budget = undefined;
      this.prefs.budgetFor = undefined;
      this.ignoreBudget = true;
      if (this.lastSearch) this.lastSearch = { ...this.lastSearch, price_max: undefined };
    }
    this.remember(slots, intent);
    if (this.ignoreBudget && this.lastSearch && !this.lastSearch.bundle && !slots.category) return this.search(slots, true);

    // A kit is on screen and they add details ("Himalayan, L", "women's fit", "under 30000"): rebuild it for them.
    const kitDetail = intent === "refine" || (intent === "size_help" && !/\b(guide|chart)\b/i.test(this.p.text));
    if (kitDetail && this.lastSearch?.bundle && !slots.category && (slots.bike || slots.size || slots.shoeSize || slots.gender || slots.priceMax)) {
      if (slots.gender) this.prefs.gender = slots.gender;
      if (slots.priceMax) this.prefs.budget = undefined;
      return this.bundle(this.lastSearch.bundle as never, true, slots.priceMax);
    }
    // "I ride a Classic 350, budget 5000": show gear for that bike straight away instead of asking.
    if (intent === "refine" && !this.lastSearch && !slots.category && slots.bike) return this.search(slots, false);
    // Only a size or budget so far: acknowledge and ask what they need
    if (intent === "refine" && !this.lastSearch && !slots.category && (slots.bike || slots.size || slots.priceMax || slots.gender)) {
      const bits = [slots.bike && `you ride a ${bikeName(slots.bike)}`, slots.size && `size ${slots.size}`, slots.shoeSize && `shoe ${slots.shoeSize}`, slots.priceMax && `budget ${formatINRShort(slots.priceMax)}`].filter(Boolean);
      this.say(this.H(`Got it: ${bits.join(", ")}. I'll keep that in mind. What are you shopping for?`, `Samajh gaya: ${bits.join(", ")}. Kya dhoondh rahe ho?`));
      return this.chips("Riding jackets", "Gloves", "Boots", slots.bike ? `Accessories for ${bikeName(slots.bike)}` : "Helmets");
    }

    switch (intent) {
      case "greeting":
        this.say(this.H("Hi! Tell me what you ride and where you're headed, and I'll find the right gear.", "Namaste! Batao aap kaunsi bike chalate ho aur kahan ride karoge, main sahi gear dhoondh dunga."));
        return this.chips("Monsoon jacket under ₹9,000", "Show helmets", "Gear for Ladakh in June", "Gift under ₹3,000");
      case "thanks":
        this.say(this.H("Anytime. Ride safe out there!", "Koi baat nahi. Safe ride karna!"));
        return this.chips("View bag", "Gift ideas", "Show helmets");
      case "rude":
        this.say("I'm here to help you find riding gear, apparel and accessories. Want to start with what you ride?");
        return this.chips("I ride a Classic 350", "Show helmets", "Gift ideas");
      case "bike_sales":
        this.say(this.H(
          "I can only help with riding gear, apparel and accessories in this store. For motorcycles, please use the brand's motorcycle pages or a dealer. I can find gear that fits your bike though.",
          "Main sirf riding gear, apparel aur accessories mein madad kar sakta hoon. Bikes ke liye brand ki motorcycle pages ya dealer dekhiye. Aapki bike ke liye gear zaroor dhoondh sakta hoon.",
        ));
        return this.chips("Gear for my bike", "Show helmets", "Gift ideas");
      case "service":
        this.say("Servicing isn't something I can help with here. I can help you pick gear and accessories for your bike.");
        return this.chips("Accessories for my bike", "Show helmets");
      case "policy":
        this.say(this.H(
          "I don't have return, exchange or warranty details in this demo, so I won't guess. In a live store this would come from the official policy pages.",
          "Is demo mein return ya warranty ki jaankari nahi hai, isliye main guess nahi karunga.",
        ));
        return this.chips("Check delivery to my pincode", "Show offers", "Show helmets");
      case "delivery":
        return this.delivery(slots.pincode);
      case "offers":
        return this.offers();
      case "size_help":
        return this.sizeHelp(slots);
      case "add_to_cart": {
        const id = this.refs(slots)[0];
        if (!id) {
          this.say("Which product should I add? Search for something first and I'll add it from the results.");
          return this.chips("Show helmets", "Monsoon jackets");
        }
        return this.addToCart(id);
      }
      case "wishlist":
        return this.wishlist(slots);
      case "compare":
        return this.compare(slots);
      case "complete_kit":
        return this.completeKit(slots);
      case "bundle":
        return this.bundle(slots.bundleGoal!, false);
      case "gift":
        return this.gift(slots);
      case "price_question":
        return this.price(slots);
      case "search":
        return this.search(slots, false);
      case "refine":
        if (this.lastSearch?.bundle && slots.priceMax) {
          this.prefs.budget = undefined;
          return this.bundle(this.lastSearch.bundle as never, true, slots.priceMax);
        }
        return this.search(slots, true);
      default:
        return this.fallback();
    }
  }

  // ---------------------------------------------------------------- search
  search(s: Slots, refine: boolean) {
    const prev = (refine ? this.lastSearch : undefined) as SearchArgs | undefined;
    const category = s.category ?? prev?.category;
    const args: SearchArgs = {
      ...(prev ?? {}),
      category,
      gender: s.gender ?? prev?.gender ?? this.prefs.gender,
      price_max: this.ignoreBudget ? undefined : s.priceMax ?? prev?.price_max ?? (!this.prefs.budgetFor || this.prefs.budgetFor === category ? this.prefs.budget : undefined),
      price_min: s.priceMin ?? prev?.price_min,
      size: s.size ?? prev?.size,
      color: s.color ?? prev?.color,
      bike_model: s.bike ?? prev?.bike_model ?? this.prefs.bike,
      rider_type: s.riderType ?? prev?.rider_type,
      season: s.season ?? prev?.season,
      waterproof: s.waterproof ?? prev?.waterproof,
      sort: /\b(cheap|cheaper|cheapest|sasta|saste|budget)\b/i.test(this.p.text) ? "price-asc"
        : /\b(best|top[- ]rated|highest rated|premium|sabse accha|sabse acchi)\b/i.test(this.p.text) ? "rating" : prev?.sort,
      // the shopper's own words rank the results ("full face helmet" puts full-face helmets first)
      query: refine ? prev?.query : rankingWords(this.p.text),
    };
    if (/\b(cheaper|sasta|saste)\b/i.test(this.p.text) && prev?.price_max == null && this.lastProductIds[0]) {
      const ref = getProduct(this.lastProductIds[0]);
      if (ref) args.price_max = ref.price - 1;
    }
    if (!category && !refine && s.bike) {
      // "gear for my Himalayan": show bike-specific accessories first
      this.tools.push("search_products");
      const r = search_products({ bike_model: s.bike, price_max: args.price_max, limit: 12 });
      const specific = r.results.filter((p) => p.fitment === "specific");
      // top up with the most popular riding gear so the shopper always has a full row to browse
      const gear = sortProducts(search_products({ price_max: args.price_max, limit: 40 }).results.filter((p) => p.department === "Gear" && !specific.includes(p)), "bestsellers");
      const list = [...specific, ...gear].slice(0, 8);
      this.say(specific.length
        ? `Here's gear made to fit the ${bikeName(s.bike)}, plus riding gear that works on any bike.`
        : `Here's popular riding gear that works on the ${bikeName(s.bike)}.`);
      this.show(`For your ${bikeName(s.bike)}`, list);
      this.lastSearch = { bike_model: s.bike };
      return this.chips("Monsoon jacket", "Helmets", `Luggage for ${bikeName(s.bike)}`);
    }
    if (!category && !refine) return this.fallback();

    this.tools.push("search_products");
    const res = search_products({ ...args, limit: 8 });
    this.lastSearch = { ...res.applied, category };
    const label = describe(args, category);

    if (!res.results.length) {
      this.say(this.H(`I couldn't find ${label}.`, `${label} nahi mila.`));
      return this.chips("Show all " + plural(category ?? "gear"), "Clear filters");
    }
    if (res.relaxed.includes("price_max") && res.relaxed.length === 1) {
      res.results = [...res.results].sort((a, b) => a.price - b.price);
      this.say(this.H(
        `I couldn't find ${describe(args, category)}. The closest options are just above that:`,
        `${describe(args, category)} nahi mila. Thoda upar ke options yeh hain:`,
      ));
    } else if (res.relaxed.length) {
      const what = res.relaxed.map(relaxLabel).join(" and ");
      this.say(this.H(
        `I couldn't find ${describe(args, category, true)}${what === "colour" ? "" : ` in that ${what}`}. These are the closest ${plural(category ?? "matches")} we have:`,
        `Us ${what} mein ${describe(args, category, true)} nahi mila. Yeh sabse kareeb options hain:`,
      ));
    } else {
      const fitNote = args.bike_model && category && LETTER_SIZE_CATS.has(category) ? ` that suit${res.total === 1 ? "s" : ""} riding a ${bikeName(args.bike_model)}` : "";
      const n = res.total;
      this.say(this.H(
        n === 1 ? `I found one ${describe(args, category, false, true)}${fitNote}:` : `Here ${n > 8 ? "are the top picks from" : "are"} ${n} ${label}${fitNote}:`,
        n === 1 ? `Yeh dekhiye:` : `Yeh ${n} ${label} dekhiye:`,
      ));
      if (refine && (s.size || s.color)) {
        const top = res.results[0];
        if (s.size && top.sizeStock[s.size] > 0) this.say(`${top.name} is in stock in ${s.size}${s.color ? ` (${s.color})` : ""}.`);
      }
    }
    const top = res.results[0];
    if (!refine && top.certification && ["Riding Jackets", "Riding Pants", "Helmets", "Protection"].includes(top.category)) {
      const phrase = /armour|CE Level/i.test(top.certification) ? `comes with ${top.certification}${/armour/i.test(top.certification) ? "" : " protection"}` : `is ${top.certification} certified`;
      this.say(this.H(`The ${top.name} ${phrase}.`, `${top.name} mein ${top.certification} hai.`));
    }
    const usingBudget = !!args.price_max && !s.priceMax && prev?.price_max == null && this.prefs.budget === args.price_max && !res.relaxed.includes("price_max");
    if (usingBudget) this.say(this.H(`(Using your budget of ${formatINRShort(args.price_max!)}.)`, `(Aapka budget ${formatINRShort(args.price_max!)} rakha hai.)`));
    this.show(title(args, category), res.results);

    // one clarifying question, only if it changes results materially
    const cl = category ? CLARIFY[category] : undefined;
    const vague = !args.season && !args.rider_type && !args.price_max && !args.size && !s.gender && !args.waterproof;
    if (cl && vague && !refine && res.total > 6 && this.req.context.lastQuestion !== `clarify:${category}`) {
      this.say(this.H(cl.q, cl.qh));
      this.lastQuestion = `clarify:${category}`;
      return this.chips(...cl.options);
    }
    this.lastQuestion = undefined;
    const next: string[] = [];
    if (res.results.length >= 2) next.push("Compare the first two");
    if (top.stock > 0 && LETTER_SIZE_CATS.has(top.category)) next.push(args.size ? `Add ${args.size} to cart` : "Size guide");
    if (category === "Riding Jackets") next.push(args.waterproof ? "Matching rain pants" : "What goes with the first one?");
    if (category === "Helmets") next.push("Gloves to match");
    if (args.bike_model && category !== "Bike Accessories") next.push(`Accessories for ${bikeName(args.bike_model)}`);
    if (usingBudget) next.unshift("Ignore my budget");
    else if (!args.price_max) next.push("Under ₹5,000");
    this.chips(...next);
  }

  // ---------------------------------------------------------------- compare
  compare(s: Slots) {
    let ids = this.refs(s, 2);
    if (ids.length < 2 && this.req.pageContext.productId && this.lastProductIds.length) ids = [this.req.pageContext.productId, this.lastProductIds[0]];
    ids = [...new Set(ids)];
    if (ids.length < 2) {
      this.say("Which two should I compare? Search for something first, then say \"compare the first two\".");
      return this.chips("Show helmets", "Show jackets");
    }
    this.tools.push("get_product");
    const r = get_product({ ids, mode: "compare" }) as { products: Product[] };
    const [a, b] = r.products;
    this.blocks.push(comparison(r.products));
    const diff = b.price - a.price;
    const extra = b.features.find((f) => !a.features.includes(f));
    this.say(
      diff === 0
        ? `${a.name} and ${b.name} cost the same.`
        : `The ${diff > 0 ? b.name : a.name} costs ${formatINRShort(Math.abs(diff))} more${extra && diff > 0 ? ` and adds: ${lower(extra)}` : ""}.`,
    );
    this.lastProductIds = r.products.map((p) => p.id);
    this.chips(`Add ${a.name.split(" ").slice(0, 2).join(" ")} to cart`, `Add ${b.name.split(" ").slice(0, 2).join(" ")} to cart`, "What goes with the first one?");
  }

  // ---------------------------------------------------------------- complete the kit
  completeKit(s: Slots) {
    const id = this.refs(s)[0];
    if (!id) {
      this.say("Open a product or search for one first, and I'll find what goes with it.");
      return this.chips("Show jackets", "Show helmets");
    }
    this.tools.push("get_product");
    const r = get_product({ ids: [id], mode: "complete_the_kit" }) as { base: Product | null; products: Product[] };
    if (!r.base || !r.products.length) return this.fallback();
    const items = r.products.map((p) => ({ slot: p.category.replace("Riding ", ""), product: cardData(p) }));
    this.blocks.push({
      type: "bundle",
      title: `Goes with the ${r.base.name}`,
      items,
      total: r.products.reduce((n, p) => n + p.price, 0),
      mrpTotal: r.products.reduce((n, p) => n + p.mrp, 0),
    });
    this.say(this.H(`These go well with the ${r.base.name}, matched on season and riding style.`, `${r.base.name} ke saath yeh achhe lagenge:`));
    this.lastProductIds = r.products.map((p) => p.id);
    this.chips("Add all to bag", "Compare the first two", "Size guide");
  }

  // ---------------------------------------------------------------- bundles (trip planner)
  bundle(goal: "high-altitude" | "monsoon" | "city-summer" | "starter", answered: boolean, budget?: number) {
    // The kit is shown straight away; details the shopper adds afterwards rebuild it (see run()).
    void answered;
    // "women's monsoon kit" sets the shopper's fit; "a kit for my wife" applies to this kit only.
    const forSomeoneElse = /\b(wife|husband|sister|brother|bro|bhai|didi|behen|mom|mother|mummy|dad|father|papa|girlfriend|boyfriend|son|daughter|friend)\b/i.test(this.p.text);
    const ownFit = this.prefs.gender;
    if (this.p.slots.gender) this.prefs.gender = this.p.slots.gender;
    const assumedFit = !this.prefs.gender;
    if (assumedFit) this.prefs.gender = "men";
    const kitFit = this.prefs.gender;
    this.tools.push("get_product");
    const r = get_product({
      mode: "bundle", goal, gender: this.prefs.gender, size: this.prefs.size, shoe_size: this.prefs.shoeSize, bike_model: this.prefs.bike, budget,
    }) as { bundle: import("../../recommend").BundleResult };
    const b = r.bundle;
    this.blocks.push({
      type: "kit",
      title: b.title,
      sections: b.items.map((i) => ({ slot: i.slot, products: i.options.map(cardData), size: i.size })),
      total: b.total,
      mrpTotal: b.mrpTotal,
    });
    const safety = [...new Set(b.items.map((i) => i.product.certification).filter((c): c is string => !!c && c.startsWith("CE")))];
    const who = [kitFit === "women" && "women's fit", this.prefs.bike && `your ${bikeName(this.prefs.bike)}`, this.prefs.size && `size ${this.prefs.size}`].filter(Boolean).join(", ");
    this.say(this.H(
      `Here's a layered kit${who ? ` for ${who}` : ""}, category by category: ${b.items.map((i) => lower(i.slot)).join(", ")}. The first card in each row is my pick; swipe for other options.${safety.length ? ` The armoured pieces carry ${safety.join(" and ")}, and the outer layers are waterproof.` : ""}`,
      `Yeh raha poora layered kit${who ? ` (${who})` : ""}.`,
    ));
    if (assumedFit) {
      this.prefs.gender = undefined;
      this.say("I've used men's and unisex fits; say \"women's fit\" to switch.");
    } else if (forSomeoneElse) this.prefs.gender = ownFit;
    if (budget) this.say(b.overBudget ? `I couldn't get the full kit under ${formatINRShort(budget)}; this is the closest.` : `Kept it under ${formatINRShort(budget)}${b.droppedSlots.length ? ` by leaving out the ${b.droppedSlots.join(" and ").toLowerCase()}` : ""}.`);
    // Say plainly when the shopper's fit or size leaves a category empty, instead of silently dropping it.
    const full = (get_product({ mode: "bundle", goal }) as { bundle: import("../../recommend").BundleResult }).bundle;
    const missing = full.items.map((i) => i.slot).filter((slot) => !b.items.some((i) => i.slot === slot) && !b.droppedSlots.includes(slot));
    if (missing.length) {
      const fit = [kitFit === "women" && "women's", this.prefs.size && `size ${this.prefs.size}`].filter(Boolean).join(", ");
      this.say(`No ${missing.map(lower).join(" or ")} in stock${fit ? ` for ${fit}` : ""} right now, so I've left ${missing.length === 1 ? "that row" : "those rows"} out.`);
    }
    this.lastProductIds = b.items.map((i) => i.product.id);
    this.lastSearch = { bundle: goal };
    this.lastQuestion = undefined;
    // Offer the details that change the kit most, one tap each.
    const tailor: string[] = [];
    if (!this.prefs.bike) tailor.push("I ride a Himalayan 450");
    if (!this.prefs.size) tailor.push("My size is L");
    if (assumedFit) tailor.push("Women's fit");
    this.chips(...tailor.slice(0, 2), budget ? "Size guide" : "Same kit under ₹40,000", this.prefs.bike ? `Accessories for ${bikeName(this.prefs.bike)}` : "Size guide");
  }

  // ---------------------------------------------------------------- gifts
  gift(s: Slots) {
    const bike = s.bike ?? undefined;
    if (!s.priceMax && !bike && !s.gender && !s.category) {
      this.lastQuestion = "gift";
      this.say(this.H("Lovely. Who's it for, what do they ride, and roughly what budget?", "Badhiya! Gift kiske liye hai, woh kaunsi bike chalate hain, aur budget kitna hai?"));
      this.tools.push("search_catalog");
      const r = search_catalog({ query: "gift", gift: true, limit: 8 });
      this.show("Popular gifts", r.results);
      return this.chips("Brother with a Classic 350, under ₹3,000", "Gift for her under ₹2,000", "Something for the garage");
    }
    this.tools.push("search_catalog");
    const r = search_catalog({ query: this.p.text, price_max: s.priceMax, bike_model: bike, gender: s.gender, gift: true, limit: 16 });
    const forBike = r.results.filter((p) => p.category === "Bike Accessories" || p.category === "Luggage");
    const wear = r.results.filter((p) => !forBike.includes(p));
    const budget = s.priceMax ? ` under ${formatINRShort(s.priceMax)}` : "";
    if (!r.results.length) {
      this.say(`I couldn't find gifts${budget} that match. Want me to widen the budget?`);
      return this.chips("Widen budget", "Show caps and tees");
    }
    this.say(this.H(
      bike ? `Great gift ideas${budget} that fit a ${bikeName(bike)}:` : `Gift ideas${budget}:`,
      `Yeh gifts${budget} dekhiye:`,
    ));
    if (forBike.length) this.blocks.push(carousel(bike ? `For the ${bikeName(bike)}` : "For the bike", forBike.slice(0, 6)));
    if (wear.length) this.blocks.push(carousel(s.gender === "women" ? "Something she can wear or keep" : "Something to wear or keep", wear.slice(0, 6)));
    this.lastProductIds = [...forBike.slice(0, 6), ...wear.slice(0, 6)].map((p) => p.id);
    this.lastQuestion = undefined;
    this.chips("Compare the first two", "Add the first one to cart", s.priceMax ? `Under ${formatINRShort(Math.round(s.priceMax / 2))}` : "Under ₹2,000");
  }

  // ---------------------------------------------------------------- facts
  price(s: Slots) {
    const id = this.refs(s)[0];
    const p = id ? getProduct(id) : undefined;
    if (!p) return this.fallback();
    this.tools.push("get_product");
    this.say(p.mrp > p.price ? `The ${p.name} is ${formatINRShort(p.price)} (MRP ${formatINRShort(p.mrp)}, ${p.discountPct}% off).` : `The ${p.name} is ${formatINRShort(p.price)}.`);
    this.show(p.name, [p]);
    this.chips("Add it to cart", "What goes with this?", "Size guide");
  }

  sizeHelp(s: Slots) {
    const id = this.refs(s)[0];
    const prod = id ? getProduct(id) : undefined;
    const key = prod ? sizeGuideKey(prod) : s.category ? sizeGuideKey({ category: s.category }) : "tops";
    this.tools.push("get_product");
    const r = get_product({ ids: prod ? [prod.id] : [], mode: "size_guide", product_type: key ?? undefined }) as { key: string | null; guide: import("../../types").SizeGuide | null };
    if (!r.guide || !r.key) {
      this.say(prod ? `The ${prod.name} is one size, so no size guide is needed.` : "Which product is it for?");
      return this.chips("Jacket size guide", "Helmet size guide");
    }
    this.blocks.push({ type: "size_guide", key: r.key, guide: r.guide, productName: prod?.name });
    this.say(prod ? `Here's the size guide for the ${prod.name}.` : `Here's the ${r.guide.label.toLowerCase()} size guide.`);
    if (prod && this.prefs.size && prod.sizes.includes(this.prefs.size)) {
      const q = prod.sizeStock[this.prefs.size] ?? 0;
      this.say(q > 0 ? `You mentioned ${this.prefs.size}; that's in stock.` : `You mentioned ${this.prefs.size}; that size is sold out right now.`);
    }
    this.chips(prod ? "Add it to cart" : "Show jackets", "What goes with this?");
  }

  delivery(pin?: string) {
    if (!pin) {
      this.lastQuestion = "pincode";
      this.say(this.H("Sure, what's your 6-digit pincode?", "Zaroor, apna 6-digit pincode batayiye."));
      return this.chips("452001", "110001", "194101");
    }
    this.tools.push("store_info");
    const r = store_info({ type: "delivery", pincode: pin });
    const d = r.result;
    this.blocks.push({ type: "delivery_result", pincode: pin, found: !!d, deliverable: !!d?.deliverable, city: d?.city, state: d?.state, days: d?.days, cod: d?.cod });
    this.say(!d ? `I don't have delivery data for ${pin} in this demo.` : d.deliverable ? `Yes, we deliver to ${d.city} (demo data).` : `Sorry, ${d.city} isn't serviceable yet in this demo.`);
    this.chips("Show offers", "View bag", "Show helmets");
  }

  offers() {
    this.tools.push("store_info");
    const r = store_info({ type: "offers" });
    if ("offers" in r) this.blocks.push({ type: "offer_card", offers: r.offers ?? [] });
    this.say("These are the demo offers right now. Codes apply in the bag.");
    this.chips("Waterproof gear", "View bag", "Gift ideas");
  }

  // ---------------------------------------------------------------- actions (executed by the page)
  addToCart(id: string) {
    const p = getProduct(id);
    if (!p) return this.fallback();
    const { slots } = this.p;
    const inStock = p.sizes.filter((s) => (p.sizeStock[s] ?? 0) > 0);
    let size = slots.size ?? slots.shoeSize;
    if (!size && p.sizes.length === 1) size = p.sizes[0];
    if (!size && this.prefs.size && p.sizes.includes(this.prefs.size)) size = this.prefs.size;
    if (!size && this.prefs.shoeSize && p.sizes.includes(this.prefs.shoeSize)) size = this.prefs.shoeSize;
    if (!size || !p.sizes.includes(size)) {
      this.lastQuestion = `size_for:${p.id}`;
      this.lastProductIds = [p.id];
      this.say(size ? `The ${p.name} doesn't come in ${size}. Which size would you like?` : `Which size for the ${p.name}?`);
      return this.chips(...inStock.slice(0, 4));
    }
    if ((p.sizeStock[size] ?? 0) <= 0) {
      this.lastQuestion = `size_for:${p.id}`;
      this.say(`${size} is sold out for the ${p.name}. In stock: ${inStock.join(", ") || "none"}.`);
      return this.chips(...inStock.slice(0, 4));
    }
    const wanted = slots.color ? p.colors.find((c) => c.toLowerCase().includes(slots.color!.toLowerCase())) : undefined;
    const prevColor = (this.lastSearch as SearchArgs | undefined)?.color;
    const color = wanted ?? (prevColor ? p.colors.find((c) => c.toLowerCase().includes(prevColor.toLowerCase())) : undefined) ?? p.colors[0];
    this.actions.push({ kind: "add_to_cart", id: p.id, size, color, qty: slots.qty ?? 1 });
    this.lastProductIds = [p.id];
    this.lastQuestion = undefined;
    const next = p.category === "Riding Jackets" ? (p.waterproof ? "Matching rain pants" : "What goes with this?") : "What goes with this?";
    this.chips("View bag", next, "Keep shopping");
  }

  wishlist(s: Slots) {
    const id = this.refs(s)[0];
    if (!id || !getProduct(id)) {
      this.say("Which product should I save?");
      return this.chips("Show helmets");
    }
    this.actions.push({ kind: "add_to_wishlist", id });
    this.chips("View wishlist", "What goes with this?", "Keep shopping");
  }

  fallback() {
    const t = this.p.text.trim();
    if (t.length > 2) {
      this.tools.push("search_catalog");
      const r = search_catalog({ query: t, limit: 8 });
      const words = t.toLowerCase().split(/[^a-z0-9']+/).filter((w) => w.length > 3);
      const strong = r.results.filter((p) => {
        const hits = words.filter((w) => p.name.toLowerCase().includes(w)).length;
        return hits >= 2 || (words.length <= 2 && hits >= 1);
      });
      if (strong.length) {
        this.say(this.H("Here's what I found for that:", "Yeh mila:"));
        this.show("Closest matches", strong);
        return this.chips("Compare the first two", "Show helmets");
      }
    }
    this.say(this.H(
      "I'm not sure I follow. I can help you find riding gear, apparel and accessories, compare items, plan a trip kit or pick a gift.",
      "Samajh nahi aaya. Main riding gear, apparel aur accessories dhoondhne, compare karne, trip kit ya gift chunne mein madad kar sakta hoon.",
    ));
    this.chips("Show helmets", "Gear for Ladakh in June", "Gift under ₹3,000");
  }
}

// ---------------------------------------------------------------- wording helpers
const SINGULAR: Record<string, string> = { "Bike Accessories": "bike accessory", Luggage: "luggage item", Protection: "protection item", Merchandise: "merchandise item" };

function describe(a: SearchArgs, category?: string, short = false, one = false): string {
  const parts: string[] = [];
  if (!short && a.color) parts.push(lower(a.color));
  if (a.gender) parts.push(a.gender === "women" ? "women's" : "men's");
  if (a.waterproof) parts.push("waterproof");
  else if (a.season) parts.push(a.season);
  if (a.rider_type && !short) parts.push(a.rider_type);
  parts.push(category ? (one ? SINGULAR[category] ?? category.toLowerCase().replace(/s$/, "") : plural(category)) : one ? "product" : "products");
  let s = parts.join(" ");
  if (short && a.color) s = `${lower(a.color)} ${s}`;
  if (!short && a.size) s += ` in ${a.size}`;
  if (a.price_max) s += ` under ${formatINRShort(a.price_max)}`;
  return s;
}

function title(a: SearchArgs, category?: string): string {
  const t = describe({ ...a, size: undefined, price_max: undefined }, category);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function relaxLabel(k: string): string {
  return (
    { color: "colour", size: "size", season: "season", rider_type: "riding style", price_max: "budget", price_min: "price", waterproof: "waterproofing", tags: "style", query: "description" } as Record<string, string>
  )[k] ?? k;
}

/** Words worth ranking on: drops prices, sizes and filler so "full face helmet under 5000" ranks on "full face helmet". */
function rankingWords(text: string): string | undefined {
  const words = text
    .toLowerCase()
    .replace(/₹|rs\.?|\d[\d,]*\s*k?/g, " ")
    .split(/[^a-z']+/)
    .filter((w) => w.length > 2 && !/^(under|below|above|over|budget|size|show|need|want|looking|please|some|any|good|best|mujhe|chahiye|dikhao|riding|gear)$/.test(w));
  return words.length ? words.join(" ") : undefined;
}
