# 10 hand-written conversations (playbook Phase 0 exit check)

These are the target behaviour for the mock provider (M2) and the agent (M4). Product ids and prices are from `data/products.json` (fictional). **Bold** = the tool call expected. A conversation passes when the right tools are called, every price shown equals the tool result, and nothing is invented.

Tool names: `search_products` (filters), `search_catalog` (vague / gift / style, Agent Search), `get_product` (details, compare, bundle, size guide), `store_info` (offers, delivery), plus app-side `add_to_cart` and `add_to_wishlist`.

---

### C1. Monsoon jacket for a Himalayan (demo step 2-3)
- **User:** I ride a Himalayan, need a jacket for monsoon under 9000
- **Assistant:** → **search_products**(category="Riding Jackets", waterproof=true, season="monsoon", price_max=9000, bike_model="himalayan-450")
  - "Here's a waterproof pick under ₹9,000 that suits adventure touring." Carousel: RE-JKT-001 Sahyadri Monsoon WP Riding Jacket ₹8,490 (MRP ₹9,990), CE Level 1 armour.
  - Chips: Matching rain pants · Waterproof gloves · Gear for my Himalayan
- **User:** only black, size L
- **Assistant:** → **search_products**(…same…, color="Black", size="L") and keeps bike=Himalayan, budget=9000, size=L
  - RE-JKT-001 in Black, L in stock. Chips: Add L to cart · Compare with Zanskar · Size guide

### C2. Helmets, one clarifying question
- **User:** show me helmets
- **Assistant:** → **search_products**(category="Helmets", sort="rating")
  - Carousel of 6-8 helmets, then ONE question: "Do you mostly ride in the city, on tours, or off-road?" Chips: City · Touring · Off-road
- **User:** touring
- **Assistant:** → **search_products**(category="Helmets", rider_type="touring")
  - RE-HLM-001 Trailblazer ₹4,990, RE-HLM-005 Modular Flip-Up ₹9,990, RE-HLM-008 Carbon Lite ₹18,990. Mentions certifications from the data (ISI, DOT, ECE 22.06).

### C3. Compare (demo step 4)
- (continues C2) **User:** compare the first two
- **Assistant:** → **get_product**(ids=["RE-HLM-001","RE-HLM-005"])
  - Comparison block: price, certification, shell, visor, sizes in stock. One-line summary: "The Modular costs ₹5,000 more and adds a flip-up chin bar and sun visor."

### C4. Page-aware "what goes with this"
- On the product page for RE-JKT-002 Zanskar Adventure Touring Jacket. **User:** what goes with this jacket?
- **Assistant:** → **get_product**(ids=["RE-JKT-002"], mode="complete_the_kit")
  - Bundle: RE-PNT-002 Zanskar Adventure Pants ₹8,990, RE-GLV-004 Zanskar Adventure Gloves ₹2,790, RE-BOT-001 Ridgeline Adventure Boots ₹11,990. The total comes from the tool. "Add all" button.

### C5. Gift for a Classic 350 rider (demo step 5)
- **User:** gift for my brother who just got a Classic 350, budget 3000
- **Assistant:** → **search_catalog**(query="gift for Classic 350 rider", price_max=3000, bike_model="classic-350")
  - Carousel: RE-ACC-007 Classic Tank Pad ₹990, RE-ACC-010 All-Weather Bike Cover ₹1,490, RE-ACC-006 Phone Mount with USB Charger ₹2,290, RE-LUG-003 Magnetic Tank Bag ₹2,790. Second titled carousel "Apparel he can wear": RE-TEE-001 ₹1,290, RE-CAP-001 ₹690.
  - Nothing over ₹3,000 and nothing that doesn't fit a Classic 350.

### C6. Ladakh trip (wow feature)
- **User:** plan gear for a Ladakh trip in June
- **Assistant:** asks ONE question only if bike/size is unknown: "Which bike, and your usual jacket size?" **User:** Himalayan, L
- → **get_product**(mode="bundle", goal="ladakh", season="summer-high-altitude", bike_model="himalayan-450", size="L")
  - Layered bundle: base RE-PRT-004 Thermal Base Layer ₹2,490 · jacket RE-JKT-002 ₹14,990 · pants RE-PNT-002 ₹8,990 · gloves RE-GLV-002 Spiti Winter Gauntlets ₹3,290 · boots RE-BOT-001 ₹11,990 · RE-PRT-005 Neck Gaiter ₹790 · luggage RE-LUG-005 Dry Bag ₹1,990. The total comes from the tool. Notes the safety items (CE Level 2 armour, waterproof). Chips: Add all · Swap jacket for cheaper · Himalayan accessories

### C7. Add to cart (demo step 6)
- (continues C1) **User:** add the L to my cart
- **Assistant:** → **add_to_cart**(id="RE-JKT-001", size="L", color="Black", qty=1). The app changes the cart and returns ok.
  - Only after ok: cart_confirmation block "Added: Sahyadri Monsoon WP Riding Jacket, Black, L, ₹8,490. This is a demo cart." The cart badge updates. Chips: View cart · Matching pants · Keep shopping
  - If the app returns out-of-stock, it says so and offers the sizes that are in stock.

### C8. Women's gloves (gender filter enforced in the tool)
- **User:** women's riding gloves
- **Assistant:** → **search_products**(category="Gloves", gender="women")
  - RE-GLV-005 Women's Touring Gloves ₹2,190, RE-GLV-006 Women's Winter Thermal Gloves ₹2,690, plus unisex RE-GLV-001 ₹2,490 and RE-GLV-003 ₹1,490 labelled "Unisex". Never a men's item.

### C9. Delivery + out of scope
- **User:** deliver to 452001?
- **Assistant:** → **store_info**(type="delivery", pincode="452001")
  - delivery_result block: Indore, Madhya Pradesh, about 3 days, COD available (demo data).
- **User:** do you sell bikes?
- **Assistant:** no tool. "I can help with riding gear, apparel and accessories here. For motorcycles, the brand's own showroom pages are the place to look." Chips: Gear for my bike · Helmets · Gift ideas

### C10. No result + Hinglish
- **User:** pink tractor boots
- **Assistant:** → **search_products**(category="Boots", color="Pink") returns 0 results, then → **search_products**(category="Boots")
  - "I couldn't find pink boots. These are the closest riding boots we have." Carousel of boots. No invented product.
- **User:** mujhe winter gloves chahiye
- **Assistant:** → **search_products**(category="Gloves", season="winter")
  - Replies in Hinglish: "Yeh winter gloves dekhiye, dono waterproof hain:" RE-GLV-002 Spiti Winter Gauntlet ₹3,290, RE-GLV-006 Women's Winter Thermal ₹2,690. Chips: Size guide · Under ₹3,000 · Thermal base layer
