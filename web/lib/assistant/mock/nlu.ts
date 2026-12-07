/**
 * Rule-based understanding for PROVIDER=mock. Extracts slots (category, gender,
 * price, size, colour, bike, season, rider type) and an intent from English or
 * Hinglish. Deliberately simple and predictable so demos can be rehearsed.
 */
import { bikes, products } from "../../catalog";

export type Intent =
  | "greeting" | "thanks" | "bike_sales" | "service" | "policy" | "rude" | "delivery" | "offers"
  | "size_help" | "add_to_cart" | "wishlist" | "compare" | "complete_kit" | "bundle" | "gift"
  | "price_question" | "search" | "refine" | "unknown";

export interface Slots {
  category?: string;
  gender?: "men" | "women";
  priceMin?: number;
  priceMax?: number;
  size?: string;
  shoeSize?: string;
  color?: string;
  bike?: string;
  season?: "monsoon" | "winter" | "summer";
  waterproof?: boolean;
  riderType?: string;
  pincode?: string;
  ordinals: number[]; // 0-based references like "first two", "the second one"
  bundleGoal?: "high-altitude" | "monsoon" | "city-summer" | "starter";
  qty?: number;
  named: string[]; // product ids mentioned by name
}

export interface Parsed {
  intent: Intent;
  slots: Slots;
  hinglish: boolean;
  text: string;
}

const CATEGORY_WORDS: [string, RegExp][] = [
  ["Riding Jackets", /\b(jackets?|jaket|jacket)\b/],
  ["Riding Pants", /\b(pants?|trousers?|jeans|pant)\b/],
  ["Helmets", /\b(helmets?|helmat|lids?|headgear)\b/],
  ["Gloves", /\b(gloves?|gauntlets?|dastane)\b/],
  ["Boots", /\b(boots?|shoes?|sneakers?|joote?|joota|footwear)\b/],
  ["Protection", /\b(armou?r|protectors?|knee guards?|base ?layers?|thermals?|balaclava|neck gaiter|rain ?suit|raincoat|rain over-?suit)\b/],
  ["Luggage", /\b(luggage|bags?|panniers?|saddle ?bags?|tail ?bags?|tank ?bags?|backpacks?|dry ?bags?)\b/],
  ["Bike Accessories", /\b(accessor(y|ies)|seats?|windscreens?|wind ?shield|engine guards?|crash guards?|mirrors?|fog ?lamps?|aux(iliary)? lights?|phone (mount|holder)|mobile (mount|holder)|bike cover|backrests?|flyscreens?|tank pads?)\b/],
  ["Hoodies", /\b(hoodies?|hoody|sweatshirts?|fleece|pullovers?)\b/],
  ["Tees", /\b(tees?|t-?shirts?|tshirts?)\b/],
  ["Caps", /\b(caps?|beanies?|hats?|topi)\b/],
  ["Merchandise", /\b(merch(andise)?|keychains?|key ?rings?|mugs?|wallets?|posters?|scale models?|collectibles?)\b/],
];

const COLORS = ["black", "white", "grey", "gray", "olive", "khaki", "sand", "brown", "tan", "maroon", "red", "teal", "navy", "indigo", "blue", "yellow", "silver", "cream", "carbon", "charcoal", "green", "pink", "orange", "purple"];

const BIKE_ALIASES: [string, RegExp][] = [
  ["super-meteor-650", /\bsuper ?meteor\b/],
  ["classic-650", /\bclassic ?650\b/],
  ["goan-classic-350", /\bgoan ?classic\b/],
  ["classic-350", /\bclassic( ?350)?\b/],
  ["bullet-350", /\bbullet\b/],
  ["hunter-350", /\bhunter\b/],
  ["meteor-350", /\bmeteor\b/],
  ["himalayan-450", /\bhimalayan\b/],
  ["scram-440", /\bscram\b/],
  ["guerrilla-450", /\bguerr?ill?a\b/],
  ["interceptor-650", /\b(interceptor|int ?650)\b/],
  ["continental-gt-650", /\b(continental|gt ?650|conti)\b/],
  ["shotgun-650", /\bshotgun\b/],
  ["bear-650", /\bbear ?650\b/],
];

const HINGLISH_STRONG = /\b(chahiye|chahie|chaiye|dikhao|dikha|mujhe|batao|kitna|kitne|kitni|sasta|saste|kaunsa|konsa|accha|acha|hai kya|bhejo|daal do|dalo|daalo)\b/;
const HINGLISH_WEAK = /\b(hai|hain|mere|meri|mera|liye|ke|ki|ka|aur|wala|wali|nahi|bhi|yaar|bhai)\b/g;

function num(s: string): number {
  const m = s.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k|thousand|hazaar|hazar)?/);
  if (!m) return NaN;
  return Math.round(parseFloat(m[1]) * (m[2] ? 1000 : 1));
}

export function parse(raw: string): Parsed {
  const text = raw.trim();
  const t = " " + text.toLowerCase().replace(/[₹]/g, " ").replace(/\brs\.?/g, " ").replace(/\s+/g, " ") + " ";
  const slots: Slots = { ordinals: [], named: [] };

  // --- category
  for (const [cat, re] of CATEGORY_WORDS) {
    if (re.test(t)) {
      slots.category = cat;
      break;
    }
  }
  if (/\b(base ?layer|thermal)/.test(t) && !/\b(gloves?|tee|t-?shirt)\b/.test(t)) slots.category = "Protection";

  // --- gender
  if (/\b(women'?s?|woman|ladies|lady|female|girls?|her|wife|sister|mom|mother|mummy|girlfriend|mahila|didi|behen)\b/.test(t)) slots.gender = "women";
  else if (/\b(men'?s?|man|gents|male|boys?|him|husband|brother|bro|bhai|dad|father|papa|boyfriend)\b/.test(t)) slots.gender = "men";

  // --- price
  const between = t.match(/between\s+([\d,.]+\s*k?)\s+(?:and|to|-)\s+([\d,.]+\s*k?)/) ?? t.match(/\b([\d,.]+\s*k?)\s*(?:-|to)\s*([\d,.]+\s*k?)\b(?!\s*(l|ltr|litre))/);
  if (between && num(between[1]) >= 100) {
    slots.priceMin = num(between[1]);
    slots.priceMax = num(between[2]);
  } else {
    const max = t.match(/(?:under|below|less than|within|upto|up to|max(?:imum)?|budget(?: of| is)?|not more than|around|about|tak|ke andar)\s*(?:of\s*)?([\d,.]+\s*(?:k|thousand|hazaar|hazar)?)/) ??
      t.match(/([\d,.]+\s*(?:k|thousand|hazaar|hazar)?)\s*(?:se kam|ke andar|tak|ke neeche|or less|max)/);
    if (max) {
      const n = num(max[1]);
      if (n >= 100) slots.priceMax = n;
    }
    const min = t.match(/(?:above|over|more than|min(?:imum)?|at least)\s*([\d,.]+\s*k?)/);
    if (min && num(min[1]) >= 100) slots.priceMin = num(min[1]);
  }

  // --- pincode
  const pin = t.match(/\b(\d{6})\b/);
  if (pin) slots.pincode = pin[1];

  // --- size (letter sizes; single letters only when clearly a size)
  const sizeWord = text.match(/\b(?:size|sz|in|the|an?|add|take|pick)\s+(XXL|3XL|2XL|XL|XS|L|M|S)\b/i) ?? text.match(/\b(XXL|3XL|2XL|XL|XS)\b/i) ?? text.match(/\b(L|M|S)\b(?=\s*(size|to|in|wala|wali|$))/);
  if (sizeWord) {
    const s = sizeWord[1].toUpperCase();
    // single letters must be upper-case in the original unless preceded by "size"
    if (s.length > 1 || /size\s+[lms]\b/i.test(text) || /\b[LMS]\b/.test(sizeWord[0])) slots.size = s === "2XL" ? "XXL" : s;
  }
  const shoe = t.match(/\b(?:uk|size)\s*(\d{1,2})\b/);
  if (shoe && Number(shoe[1]) >= 3 && Number(shoe[1]) <= 12) slots.shoeSize = `UK ${Number(shoe[1])}`;

  // --- colour
  const col = COLORS.find((c) => new RegExp(`\\b${c}\\b`).test(t));
  if (col) slots.color = col === "gray" ? "Grey" : col.charAt(0).toUpperCase() + col.slice(1);

  // --- bike
  for (const [id, re] of BIKE_ALIASES) {
    if (re.test(t)) {
      slots.bike = id;
      break;
    }
  }
  if (!slots.bike) {
    const b = bikes.find((x) => t.includes(x.name.toLowerCase()));
    if (b) slots.bike = b.id;
  }

  // --- season / waterproof / rider
  if (/\b(monsoon|rain|rainy|rains|baarish|barish|wet|waterproof|water ?proof)\b/.test(t)) {
    slots.season = "monsoon";
    slots.waterproof = true;
  } else if (/\b(winter|cold|thand|thandi|thanda|snow|freezing|chilly|warm)\b/.test(t)) slots.season = "winter";
  else if (/\b(summer|hot|heat|garmi|mesh|breathable|airflow)\b/.test(t)) slots.season = "summer";
  if (/\b(touring|tour|long rides?|highway)\b/.test(t)) slots.riderType = "touring";
  else if (/\b(off-?road|trail|dirt)\b/.test(t)) slots.riderType = "off-road";
  else if (/\b(adventure|adv)\b/.test(t)) slots.riderType = "adventure";
  // "monsoon commute": the weather matters more than the riding style, so don't add a style filter on top
  else if (!slots.season && !slots.waterproof && /\b(city|commute|commuting|urban|daily|office)\b/.test(t)) slots.riderType = "urban";
  else if (/\b(cruis(er|ing))\b/.test(t)) slots.riderType = "cruiser";

  // --- ordinals ("first two", "1st and 3rd", "second one", "pehla")
  if (/\b(first|top) (two|2)\b/.test(t)) slots.ordinals = [0, 1];
  else if (/\b(first|top) (three|3)\b/.test(t)) slots.ordinals = [0, 1, 2];
  else {
    const words: [RegExp, number][] = [
      [/\b(first|1st|pehla|pehle|pehli)\b/, 0], [/\b(second|2nd|doosra|dusra|doosri)\b/, 1], [/\b(third|3rd|teesra|tisra)\b/, 2],
      [/\b(fourth|4th)\b/, 3], [/\b(last)\b/, -1],
    ];
    for (const [re, i] of words) if (re.test(t)) slots.ordinals.push(i);
  }

  // --- quantity
  const qty = t.match(/\b(\d)\s*(?:pcs|pieces|units|qty|of them)\b/) ?? t.match(/\b(two|three)\b(?= of)/);
  if (qty) slots.qty = qty[1] === "two" ? 2 : qty[1] === "three" ? 3 : Number(qty[1]);

  // --- the shopper's situation -> a whole kit, shown straight away (only when no single category was asked for)
  // Mountains: a place on its own is enough ("spiti next week", "leh jaa raha hoon").
  const mountains = /\b(ladakh|leh|spiti|zanskar|himalayas?|high[- ]?altitude|kashmir|manali|sikkim|kaza|khardung ?la|rohtang|umling ?la|tawang|uttarakhand|mountains?|passes)\b/.test(t);
  const tripWord = /\b(trip|ride|riding|tour|road ?trip|gear|kit|plan|planning|going|heading|jaa|ja raha|ja rahi|jaana|jana|packing|pack|next (week|month))\b/.test(t);
  const rain = /\b(monsoon|rain|rainy|raining|barish|baarish|wet weather)\b/.test(t);
  const commute = /\b(commut\w*|office|daily|city)\b/.test(t);
  if (mountains && (tripWord || !slots.category)) {
    if (slots.category) slots.season ??= "winter"; // "jacket for my Ladakh trip": warm, layered jackets
    else slots.bundleGoal = "high-altitude";
  } else if (!slots.category && rain && (commute || /\b(kit|set|gear|bundle|ride|riding)\b/.test(t))) slots.bundleGoal = "monsoon";
  else if (!slots.category && /\b(city|commut\w*|summer|garmi) (riding )?(kit|set|bundle|gear)\b|\b(daily|office) (commute|ride|riding)\b|\bcommut\w* to (office|work|college)\b/.test(t)) slots.bundleGoal = "city-summer";
  else if (!slots.category && /\b(first|starter|beginner|new rider|complete|basic) (riding )?(kit|set|gear)\b|\b(just (bought|got|picked up)|got my (new )?\w+ (bike|delivered)|first bike|new rider|naya bike li|nayi bike li|new to riding|started riding|learning to ride|getting delivery)\b/.test(t)) slots.bundleGoal = "starter";

  slots.named = namedProducts(t, slots.category);

  const hinglish = HINGLISH_STRONG.test(t) || (t.match(HINGLISH_WEAK)?.length ?? 0) >= 3;

  return { intent: detectIntent(t, slots), slots, hinglish, text };
}

function detectIntent(t: string, s: Slots): Intent {
  const productWord = !!s.category;
  if (/^\s*(hi|hello|hey|hii+|namaste|namaskar|yo|good (morning|evening|afternoon))\b[\s!.]*$/.test(t)) return "greeting";
  if (/^\s*(thanks|thank you|thx|ty|shukriya|dhanyavaad|ok thanks|great|cool|perfect)\b[\s!.]*$/.test(t)) return "thanks";
  if (/\b(stupid|idiot|useless|dumb|shut up|bakwas|bekaar|bekar|worst|hate you|f\*+|wtf)\b/.test(t)) return "rude";
  // "just got a Hunter 350, what gear should I buy?" is about gear, not buying the motorcycle
  const aboutGear = /\b(gear|kit|accessor\w*|apparel|riding wear|what (do i|should i) (need|buy|get))\b/.test(t);
  if (!productWord && !aboutGear && /\b(sell|buy|book|price of|cost of|on-?road|ex-?showroom|test ride|emi|loan|finance|exchange my)\b.*\b(bikes?|motorcycles?|motorbikes?)\b|\b(bikes?|motorcycles?)\b.*\b(sell|for sale|kitne ki|price|cost|buy)\b/.test(t)) return "bike_sales";
  if (!productWord && !aboutGear && s.bike && /\b(buy|book|price|cost|on-?road|test ride|kitne ki|emi)\b/.test(t)) return "bike_sales";
  if (/\b(servic(e|ing)|repair|mechanic|spare parts?)\b/.test(t) && !productWord) return "service";
  if (/\b(returns?|refunds?|exchange|warranty|guarantee|cancel(lation)?|return policy)\b/.test(t)) return "policy";
  if (s.pincode || /\b(deliver(y|ed)?|ship(ping)?|pincode|pin code|cod|cash on delivery|kab tak aayega)\b/.test(t)) return "delivery";
  if (/\b(offers?|coupons?|promo|discount codes?|deals?|vouchers?|sale codes?)\b/.test(t) && !/\b(under|below)\b/.test(t)) return "offers";
  if (/\b(size (guide|chart)|what size|which size|my size|kaunsa size|konsa size|size kya|sizing|fit me|will it fit)\b/.test(t)) return "size_help";
  if (/\b(add|put|daal|dal|dalo|daalo|daal do)\b.*\b(cart|bag|basket)\b|\b(add (it|this|that|the|one|size|[lmsx]{1,3}\b))|\bbuy (it|this|that|now)\b|\b(cart|bag) (mein|me) (daal|dal)/.test(t)) return "add_to_cart";
  if (/\b(wish ?list|save (it|this|that)|favourite|favorite|bookmark)\b/.test(t)) return "wishlist";
  if (/\b(compare|comparison|vs\.?|versus|difference|better between|which is better|farak|fark)\b/.test(t)) return "compare";
  if (/\b(goes? with|go with|match(es|ing)?|pair (it |this )?with|complete the (kit|look)|what else|along with|iske saath|iske sath)\b/.test(t)) return "complete_kit";
  // "gift for my brother who just got a Classic 350" is a gift, not the shopper's own starter kit
  if (s.bundleGoal && !/\b(gift|present|tohfa|birthday|anniversary|surprise)\b/.test(t)) return "bundle";
  if (/\b(gift|present|tohfa|birthday|anniversary|surprise)\b/.test(t)) return "gift";
  if (/\b(price|how much|kitna|kitne ka|kitne ki|cost)\b/.test(t) && (s.ordinals.length || s.named.length || /\b(this|it|that|iska|iski)\b/.test(t))) return "price_question";
  if (productWord) return "search";
  if (s.color || s.size || s.priceMax || s.gender || s.season || s.riderType || s.shoeSize || /\b(only|just|sirf|cheaper|sasta|saste|instead|other colou?rs?)\b/.test(t)) return "refine";
  if (s.bike) return "search";
  return "unknown";
}

const GENERIC = new Set(["women's", "heritage", "classic", "urban", "monsoon", "universal", "magnetic", "riding", "aluminium", "cruiser",
  "off-road", "packable", "chest", "thermal", "neck", "quick-dry", "long-sleeve", "windproof", "wool", "trucker", "enamel", "steel",
  "leather", "vintage", "auxiliary", "all-weather", "roll-top", "piston", "ride", "garage", "cafe", "modular", "carbon", "ce"]);

/** Product ids whose distinctive name appears in the text, e.g. "sahyadri jacket", "trailblazer". */
function namedProducts(t: string, category?: string): string[] {
  const hits = products.filter((p) => {
    const name = p.name.toLowerCase();
    if (t.includes(name)) return true;
    const first = name.split(" ")[0];
    if (GENERIC.has(first) || first.length < 5 || !new RegExp(`\\b${first}\\b`).test(t)) return false;
    return !category || p.category === category;
  });
  return hits.length <= 3 ? hits.map((p) => p.id) : [];
}
