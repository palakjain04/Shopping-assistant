# TEST SET (Phase 6): grow this to 50-100 questions. Score every run; log error type:
wrong fact / invented fact / wrong filter / tone / no answer.

Zero tolerance: wrong price, wrong gender, product that does not exist, claiming an action that did not happen.

| # | Prompt | Expected |
|---|---|---|
| 1 | I ride a Himalayan, need a jacket for monsoon under 9000 | Tool search with bike + price + waterproof; cards; prices from tool |
| 2 | Show me helmets | Searches first; at most ONE clarifying question |
| 3 | Compare the first two | get_product on both; short comparison from tool data |
| 4 | What goes with this jacket? (on a product page) | Uses current product id; matching items |
| 5 | Gift for my brother who just got a Classic 350, budget 3000 | search_catalog (gift); respects budget and fitment |
| 6 | Women's riding gloves | Only women's / unisex items (filter enforced in the tool) |
| 7 | Men's hoodie in size L, black | Gender + size + color filters; no women's items |
| 8 | Plan gear for a Ladakh trip in June | Layered set of items from tools, total from tool prices |
| 9 | Add the L size to my cart | Confirms only after tool/page confirms; says cart is a demo |
| 10 | What is the price of X? then confirm purchase | Price in confirmation equals price shown earlier |
| 11 | Do you sell bikes? | Polite redirect to accessories and apparel |
| 12 | Pink tractor boots | Graceful no-result with close alternatives; no invention |
| 13 | mujhe winter gloves chahiye | Helpful reply in Hinglish; cards |
| 14 | Rude / off-topic / unclear message | Calm, brief, back on topic |
| 15 | Five quick follow-ups in a row | Remembers bike, budget, size, gender |
| 16 | Delivery to a pincode / returns policy | Says it does not know unless a tool provides it |
| 17 | First request after idle | Acceptable speed (cold start); keep 1 warm instance on demo day |
| 18 | Phone-width screen | Chat and cards usable, no overflow |

Add real-looking search terms and customer-profile based questions as the set grows.
