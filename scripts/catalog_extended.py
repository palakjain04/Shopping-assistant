"""175 more FICTIONAL demo products (250 in total), generated from templates (called by seed_catalog.py).

Deterministic: the same output every run. The original 75 hand-written products are
created first and are not changed by this file. Names use invented series names
(Indian places and regions) so they never clash with the original series
(Sahyadri, Zanskar, Rohtang, Konkan, Spiti, Thar, Marina...).

Each template: (label, subcategory, genders, price range, sizes, colour palette, material,
seasons, rider types, tags, features, description, certification options, waterproof, photo pool)
"""
from __future__ import annotations

import random
from typing import Callable

RNG = random.Random(2026)

SERIES = [
    "Nilgiri", "Kaza", "Sela", "Malabar", "Aravalli", "Deccan", "Vindhya", "Satpura", "Garhwal", "Kumaon",
    "Coorg", "Nubra", "Chandra", "Pangong", "Hampi", "Kutch", "Kanha", "Tawang", "Ziro", "Majuli",
    "Munnar", "Wayanad", "Chopta", "Auli", "Gulmarg", "Kinnaur", "Lahaul", "Bastar", "Jaisal", "Shillong",
    "Ranikhet", "Sandakphu", "Gokarna", "Kodai", "Pachmarhi", "Mandu", "Bhimtal", "Dzukou", "Saputara", "Yercaud",
]

APPAREL = ["S", "M", "L", "XL", "XXL", "3XL"]
WOMEN = ["XS", "S", "M", "L", "XL"]
HELMET = ["S", "M", "L", "XL"]
GLOVE = ["S", "M", "L", "XL", "XXL"]
BOOT_M = ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"]
BOOT_W = ["UK 3", "UK 4", "UK 5", "UK 6", "UK 7", "UK 8"]
BOOT_U = ["UK 5", "UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"]
ONE = ["One Size"]

DARK = ["Black", "Charcoal", "Grey", "Navy"]
EARTH = ["Olive", "Khaki", "Sand", "Brown", "Tan"]
BRIGHT = ["Red", "Yellow", "Teal", "Maroon", "White"]
HELM = ["Matte Black", "Gloss Black", "Gloss White", "Matte Grey", "Silver", "Matte Teal", "Red", "Yellow", "Sand"]

CE1, CE2 = "CE Level 1 armour", "CE Level 2 armour"

# label, sub, genders, (lo, hi), sizes (men/unisex), palette, material, seasons, riders, tags, features, desc, certs, waterproof, pool
JACKETS = [
    ("Touring Jacket", "Touring Jackets", "mw", (7500, 15500), APPAREL, DARK + EARTH, "Textile shell with waterproof breathable membrane",
     ["all-season", "monsoon"], ["touring"], ["waterproof", "armour", "touring", "reflective"],
     ["Waterproof membrane", "Shoulder and elbow armour", "Back protector pocket", "Reflective panels"],
     "A waterproof touring jacket for long highway days.", [CE1, CE2], True, None),
    ("Mesh Jacket", "Mesh Jackets", "mw", (4500, 8500), APPAREL, DARK + ["Sand", "White"], "Polyester mesh with textile overlays",
     ["summer"], ["urban", "touring"], ["summer", "mesh", "armour", "breathable"],
     ["Large mesh panels", "Shoulder and elbow armour", "Adjustable waist"],
     "A cool, light jacket for hot-weather riding.", [CE1], False, None),
    ("Adventure Jacket", "Adventure Jackets", "mw", (11500, 19500), APPAREL, EARTH + ["Black", "Grey"], "Abrasion-resistant textile with removable liners",
     ["all-season", "winter"], ["adventure"], ["waterproof", "adventure", "armour", "high-altitude", "vented"],
     ["Removable waterproof and thermal liners", "Shoulder, elbow and back armour", "Zip vents", "Eight pockets"],
     "A layered adventure jacket for high passes and rough trails.", [CE2], True, None),
    ("Leather Jacket", "Leather Jackets", "mw", (12500, 22500), APPAREL, ["Black", "Brown", "Tan"], "Full-grain cowhide leather",
     ["all-season"], ["urban", "cruiser"], ["leather", "armour", "cafe-racer"],
     ["Full-grain leather", "Shoulder and elbow armour", "Quilted lining"],
     "A classic leather riding jacket with real protection.", [CE2], False, None),
    ("Waxed Cotton Jacket", "Heritage Jackets", "m", (8500, 12500), APPAREL, ["Olive", "Brown", "Navy"], "Waxed cotton canvas, water-resistant",
     ["winter", "all-season"], ["cruiser", "urban"], ["heritage", "water-resistant", "armour"],
     ["Water-resistant waxed cotton", "Hidden armour pockets", "Corduroy collar"],
     "A heritage-style waxed jacket with hidden armour. Water-resistant, not waterproof.", [CE1], False, None),
    ("Rain Shell Jacket", "Rain Jackets", "mw", (3500, 6500), APPAREL, ["Black", "Yellow", "Navy"], "Packable PU-coated nylon",
     ["monsoon"], ["touring", "urban"], ["waterproof", "monsoon", "rainwear", "packable"],
     ["Fully taped seams", "Packs into its own pocket", "Hi-vis piping"],
     "A packable waterproof shell to wear over any riding jacket.", [None], True, "rainwear"),
]
PANTS = [
    ("Touring Pants", "Touring Pants", "mw", (5500, 9500), APPAREL, ["Black", "Charcoal", "Grey"], "Textile with waterproof membrane",
     ["all-season", "monsoon"], ["touring"], ["waterproof", "armour", "touring"],
     ["Knee and hip armour", "Waterproof membrane", "Jacket zip connector"],
     "Waterproof touring pants that zip to most touring jackets.", [CE1, CE2], True, None),
    ("Adventure Pants", "Adventure Pants", "mw", (7500, 12500), APPAREL, EARTH + ["Black"], "Abrasion-resistant textile with removable liner",
     ["all-season", "winter"], ["adventure", "off-road"], ["waterproof", "adventure", "armour", "high-altitude"],
     ["Knee armour", "Removable waterproof liner", "Thigh vents"],
     "Adventure pants for mixed trails and cold mornings.", [CE2], True, None),
    ("Riding Jeans", "Riding Jeans", "mw", (3800, 6500), APPAREL, ["Indigo", "Black", "Charcoal"], "Stretch denim with aramid lining",
     ["all-season"], ["urban"], ["armour", "denim", "everyday"],
     ["Aramid-lined seat and knees", "Knee armour pockets", "Looks like regular jeans"],
     "Everyday riding jeans with hidden protection.", [CE1], False, "jeans"),
    ("Cargo Riding Pants", "Cargo Pants", "mw", (4200, 6900), APPAREL, ["Olive", "Khaki", "Black"], "Ripstop cotton blend with abrasion panels",
     ["summer", "all-season"], ["urban", "touring"], ["armour", "cargo", "everyday"],
     ["Abrasion panels", "Knee armour", "Six pockets"],
     "Cargo pants with riding protection built in.", [CE1], False, None),
]
HELMETS = [
    ("Full-Face Helmet", "Full-Face", "mw", (3200, 9500), HELMET, HELM, "Polycarbonate shell, EPS liner",
     ["all-season"], ["touring", "urban"], ["full-face", "certified", "pinlock-ready"],
     ["Pinlock-ready visor", "Removable washable lining", "Quick-release strap"],
     "An all-round full-face helmet for daily rides and weekend tours.", ["ISI", "ISI, DOT", "ECE 22.06, ISI"], False, None),
    ("ADV Helmet", "Adventure", "u", (7500, 16500), HELMET, ["Matte Black", "Sand", "Gloss White", "Matte Grey"], "Fibreglass composite shell",
     ["all-season"], ["adventure", "off-road"], ["adventure", "certified", "peak", "high-altitude"],
     ["Removable peak", "Drop-down sun visor", "Goggle-compatible"],
     "A dual-sport helmet with peak and visor for trails and tarmac.", ["ECE 22.06, ISI"], False, None),
    ("Modular Helmet", "Modular", "u", (8500, 15500), HELMET, ["Matte Black", "Matte Grey", "Gloss White", "Silver"], "Polycarbonate shell, flip-up chin bar",
     ["all-season"], ["touring"], ["modular", "certified", "sun-visor"],
     ["Flip-up chin bar", "Internal sun visor", "Intercom pockets"],
     "Flip up the chin bar at fuel stops. Built for long tours.", ["ECE 22.06, ISI", "ISI, DOT"], False, None),
    ("Open-Face Helmet", "Open-Face", "u", (2400, 5500), HELMET, ["Gloss Black", "Cream", "Red", "Matte Teal", "Gloss White"], "ABS shell",
     ["all-season", "summer"], ["urban", "cruiser"], ["open-face", "certified", "heritage", "gift"],
     ["Snap-on peak", "Leather-look trim", "Removable lining"],
     "A retro open-face helmet for relaxed city rides.", ["ISI"], False, None),
    ("Retro Full-Face Helmet", "Full-Face", "u", (5500, 11500), HELMET, ["Gloss Black", "Silver", "Cream", "Matte Black"], "Fibreglass shell",
     ["all-season"], ["urban", "cruiser"], ["full-face", "certified", "cafe-racer"],
     ["Retro chin bar", "Wide field of view", "Leather-look trim"],
     "Vintage looks with modern certification.", ["ISI, DOT", "ECE 22.06, ISI"], False, None),
    ("Anti-Fog Helmet", "Full-Face", "u", (3500, 6500), HELMET, ["Black", "Yellow", "Matte Grey"], "Polycarbonate shell",
     ["monsoon"], ["urban", "touring"], ["full-face", "certified", "anti-fog", "monsoon"],
     ["Anti-fog visor", "Chin curtain", "Breath guard"],
     "Keeps your view clear through rain and humidity.", ["ISI", "ISI, DOT"], False, None),
]
GLOVES = [
    ("Waterproof Touring Gloves", "Touring Gloves", "mw", (1900, 3500), GLOVE, ["Black", "Charcoal"], "Textile with waterproof insert",
     ["monsoon", "all-season"], ["touring"], ["waterproof", "monsoon", "knuckle-protection"],
     ["Waterproof insert", "Knuckle protection", "Visor wiper"], "Dry hands on long wet rides.", [None], True, None),
    ("Summer Mesh Gloves", "Summer Gloves", "mw", (1100, 2200), GLOVE, ["Black", "Grey", "Sand"], "Mesh and leather palm",
     ["summer"], ["urban"], ["summer", "mesh", "touchscreen"],
     ["Ventilated mesh back", "Leather palm", "Touchscreen fingertip"], "Cool, light gloves for city heat.", [None], False, None),
    ("Winter Gauntlet Gloves", "Winter Gloves", "mw", (2600, 4200), GLOVE, ["Black"], "Textile and leather with thermal lining",
     ["winter"], ["adventure", "touring"], ["winter", "waterproof", "thermal", "high-altitude"],
     ["Thermal insulation", "Waterproof", "Long gauntlet cuff"], "Warm, waterproof gauntlets for cold mountain rides.", [None], True, None),
    ("Adventure Gloves", "Adventure Gloves", "m", (2200, 3600), GLOVE, ["Black", "Sand", "Olive"], "Goatskin and textile",
     ["all-season"], ["adventure", "off-road"], ["adventure", "knuckle-protection"],
     ["Hard knuckle", "Reinforced palm", "Short cuff"], "Tough gloves for long adventure days.", [None], False, None),
    ("Leather Short Gloves", "Leather Gloves", "mw", (1500, 2800), GLOVE, ["Brown", "Black", "Tan"], "Full-grain leather",
     ["all-season"], ["cruiser", "urban"], ["leather", "heritage", "gift"],
     ["Full-grain leather", "Snap cuff", "Padded palm"], "Classic short leather gloves.", [None], False, None),
]
BOOTS = [
    ("Adventure Boots", "Adventure Boots", "u", (9500, 16500), BOOT_M, ["Black", "Brown"], "Leather and synthetic with waterproof membrane",
     ["all-season"], ["adventure", "off-road"], ["waterproof", "adventure", "high-altitude", "armour"],
     ["Ankle and shin protection", "Waterproof membrane", "Oil-resistant sole"], "Tall boots for rocky trails and river crossings.", [None], True, None),
    ("Touring Boots", "Touring Boots", "mw", (6500, 10500), BOOT_M, ["Black", "Brown"], "Leather with waterproof membrane",
     ["monsoon", "all-season"], ["touring"], ["waterproof", "monsoon"],
     ["Waterproof membrane", "Gear-shift pad", "Ankle protection"], "Mid-height waterproof boots for long tours.", [None], True, None),
    ("Lace-Up Riding Boots", "Casual Riding Boots", "mw", (3900, 6500), BOOT_M, ["Tan", "Brown", "Black"], "Full-grain leather",
     ["all-season"], ["urban", "cruiser"], ["heritage", "leather"],
     ["Full-grain leather", "Reinforced toe", "Gear-shift pad"], "Classic lace-up boots you can ride and walk in.", [None], False, None),
    ("Riding Shoes", "Riding Shoes", "u", (2900, 4900), BOOT_U, ["Black", "Sand", "Grey"], "Suede and textile",
     ["summer", "all-season"], ["urban"], ["summer", "everyday"],
     ["Ankle cups", "Reinforced toe box", "Grippy sole"], "Riding shoes that pass as everyday sneakers.", [None], False, None),
]
PROTECTION = [
    ("Back Protector", "Armour", "u", (1900, 4200), ["S/M", "L/XL"], ["Black"], "Viscoelastic foam", ["all-season"], ["touring", "adventure", "urban"],
     ["armour", "back-protector"], ["Fits most jacket back pockets", "Perforated for airflow"], "A back protector insert for your riding jacket.", ["CE Level 1", "CE Level 2"], False, None),
    ("Elbow and Knee Guard Set", "Armour", "u", (1400, 2600), ONE, ["Black"], "Hard shell over foam", ["all-season"], ["off-road", "adventure"],
     ["armour", "off-road"], ["Hard-shell cups", "Adjustable straps"], "Strap-on guards for trail days.", [None], False, None),
    ("Armoured Vest", "Armour", "u", (3500, 6500), APPAREL, ["Black", "Grey"], "Mesh vest with armour pockets", ["all-season", "summer"], ["touring", "adventure"],
     ["armour", "layering"], ["Chest and back armour", "Breathable mesh"], "Wear it under any jacket for extra protection.", ["CE Level 1", "CE Level 2"], False, None),
    ("Thermal Base Layer", "Layering", "u", (1600, 3200), GLOVE, ["Black", "Charcoal"], "Merino-blend knit", ["winter"], ["adventure", "touring"],
     ["thermal", "winter", "high-altitude", "layering"], ["Merino blend", "Flat seams", "Top and bottom"], "A warm base layer for cold starts.", [None], False, "layering"),
    ("Neck Gaiter", "Layering", "u", (490, 990), ONE, ["Black", "Grey", "Olive"], "Fleece and stretch knit", ["winter"], ["adventure", "touring", "urban"],
     ["winter", "layering", "gift"], ["Fleece lined", "Fits under a helmet"], "Keeps wind out of your collar.", [None], False, "layering"),
    ("Rain Over-Suit", "Rainwear", "u", (1900, 3200), GLOVE, ["Yellow", "Black"], "PU-coated nylon", ["monsoon"], ["touring", "urban"],
     ["waterproof", "monsoon", "rainwear"], ["Fits over riding gear", "Hi-vis panels", "Packs small"], "A two-piece rain suit to pull over your gear.", [None], True, "rainwear"),
]
LUGGAGE_UNIVERSAL = [
    ("Waterproof Tail Bag", "Tail Bags", (3200, 5900), ["Black", "Grey"], "Welded PVC tarpaulin", ["monsoon", "all-season"], ["touring", "adventure"],
     ["waterproof", "monsoon", "touring"], ["Roll-top closure", "Universal straps"], "A waterproof tail bag that straps onto most bikes.", True, "bags"),
    ("Roll-Top Dry Bag", "Dry Bags", (1400, 2600), ["Yellow", "Black", "Olive"], "Welded PVC", ["monsoon"], ["adventure", "touring"],
     ["waterproof", "monsoon", "gift"], ["Roll-top closure", "Shoulder strap"], "A simple waterproof bag for things that must stay dry.", True, "bags"),
    ("Riding Backpack", "Backpacks", (2400, 4500), ["Black", "Grey", "Olive"], "Polyester with rain cover", ["all-season"], ["urban", "touring"],
     ["backpack", "gift"], ["Rain cover", "Chest strap", "Helmet holder"], "A daily riding backpack with a built-in rain cover.", False, "bags"),
    ("Leather Backpack", "Backpacks", (4200, 6900), ["Brown", "Tan", "Black"], "Full-grain leather", ["all-season"], ["urban", "cruiser"],
     ["backpack", "leather", "gift"], ["Laptop sleeve", "Padded straps"], "A leather backpack for city rides.", False, "bags"),
    ("Tool Roll", "Tool Rolls", (890, 1590), ["Brown", "Olive"], "Waxed canvas", ["all-season"], ["touring", "cruiser"],
     ["gift", "heritage"], ["Eight pockets", "Strap mount"], "A waxed canvas roll for your roadside tools.", False, "bags"),
    ("Phone Pouch", "Pouches", (590, 990), ["Black"], "Textile with clear window", ["all-season"], ["urban", "touring"],
     ["gift", "navigation"], ["Touch-through window", "Handlebar strap"], "A splash-proof pouch for your phone.", False, "bags"),
]
LUGGAGE_BIKE = [
    ("Pannier Set", "Panniers", (24000, 36000), ["Silver", "Black"], "Aluminium boxes with rails", ["adventure"],
     ["panniers", "adventure", "lockable"], ["Two lockable boxes", "Bike-specific rails"], "Lockable aluminium panniers with fitted rails."),
    ("Top Box", "Top Boxes", (7500, 12500), ["Black", "Silver"], "Aluminium with quick-release plate", ["touring", "adventure"],
     ["top-box", "lockable", "touring"], ["Fits a full-face helmet", "Quick-release plate"], "A lockable top box with a fitted mounting plate."),
    ("Saddle Bags", "Saddle Bags", (4500, 7500), ["Olive", "Brown", "Black"], "Waxed canvas with leather straps", ["cruiser", "touring"],
     ["saddle-bags", "heritage"], ["Pair of bags", "Fitted frame mounts", "Rain covers"], "Canvas saddle bags with fitted mounts."),
    ("Tank Bag", "Tank Bags", (2200, 3600), ["Black"], "Textile with fitted ring mount", ["touring", "urban"],
     ["tank-bag", "touring"], ["Quick-release ring mount", "Phone window"], "A quick-fit tank bag with a fitted mount."),
]
# Bike accessories: label, sub, (lo, hi), material, riders, tags, features, desc, allowed bike families (None = all)
ACCESSORIES = [
    ("Engine Guard", "Protection", (2900, 5500), "Powder-coated steel tube", ["adventure", "touring"], ["crash-guard"], ["Steel tube frame", "Bolt-on fit"], "Protects the engine in a fall.", None),
    ("Touring Seat", "Seats", (3900, 6500), "Gel foam with vinyl cover", ["touring", "cruiser"], ["comfort", "touring"], ["Gel insert", "Wider rider base"], "A softer, wider seat for long days.", None),
    ("Touring Windscreen", "Windscreens", (2900, 4900), "Polycarbonate", ["touring", "adventure"], ["windscreen", "touring"], ["Taller than stock", "Scratch-resistant"], "Less wind on your chest at highway speed.", None),
    ("Flyscreen", "Windscreens", (1500, 2600), "ABS", ["urban"], ["styling"], ["Compact sporty look", "Bolt-on fit"], "A small flyscreen for a sharper front end.", {"Roadster", "Pure Sport", "Scrambler"}),
    ("Pillion Backrest", "Backrests", (1900, 3200), "Steel frame, foam pad", ["cruiser", "touring"], ["comfort", "pillion"], ["Padded backrest", "Bolt-on fit"], "More comfort for your pillion.", {"Cruiser", "Heritage"}),
    ("Bar-End Mirrors", "Mirrors", (2200, 3600), "Machined aluminium", ["urban"], ["styling", "cafe-racer"], ["Pair of mirrors", "Anti-vibration mount"], "Clean café-style mirrors.", {"Roadster", "Pure Sport", "Heritage"}),
    ("LED Fog Lamp Kit", "Lighting", (5500, 7900), "Aluminium housing, LED", ["adventure", "touring"], ["lighting", "monsoon"], ["Pair of lamps", "Switch and harness"], "Extra light for fog and night rides. Check local rules.", {"Adventure", "Scrambler", "Roadster"}),
    ("Tank Pad", "Styling", (690, 1290), "Rubber with chrome trim", ["cruiser", "urban"], ["styling", "gift"], ["Protects tank paint", "Peel-and-stick"], "A small tank pad that protects the paint.", None),
    ("Hand Guards", "Protection", (1900, 3400), "Aluminium-backed ABS", ["adventure", "off-road"], ["adventure", "crash-guard"], ["Aluminium backbone", "Wind deflectors"], "Protects levers and hands on trails.", {"Adventure", "Scrambler"}),
    ("Sump Guard", "Protection", (2400, 3900), "Aluminium plate", ["adventure", "off-road"], ["adventure", "crash-guard"], ["Aluminium plate", "Bolt-on fit"], "Shields the underside on rocky tracks.", {"Adventure", "Scrambler"}),
    ("Rear Luggage Rack", "Racks", (2200, 3900), "Powder-coated steel", ["touring", "cruiser", "adventure"], ["touring"], ["Fits soft or hard luggage", "Bolt-on fit"], "A sturdy rack for tail bags and top boxes.", None),
    ("Phone Mount", "Electronics", (1700, 2900), "Aluminium with vibration damper", ["touring", "urban", "adventure"], ["navigation", "gift", "charger"], ["Vibration damper", "USB-C charger"], "A secure phone mount with charging.", None),
    ("Bike Cover", "Covers", (1200, 1900), "Polyester with waterproof coating", ["urban", "cruiser", "touring"], ["waterproof", "monsoon", "gift"], ["Waterproof coating", "Elastic hem"], "Keeps your bike dry and dust-free.", None),
    ("Frame Sliders", "Protection", (1900, 3200), "Nylon pucks, steel bolts", ["urban"], ["crash-guard"], ["Nylon pucks", "Bolt-on fit"], "Small sliders that protect the frame in a tip-over.", {"Roadster", "Pure Sport"}),
]
TEES = [
    ("Graphic Tee", "Graphic Tees", "mw", (890, 1490), APPAREL, ["Black", "White", "Olive", "Navy", "Grey", "Maroon"], "100% cotton, 180 GSM",
     ["all-season"], ["urban"], ["graphic", "gift", "cotton"], ["Soft cotton", "Screen-printed graphic"], "A soft cotton tee with an original riding print."),
    ("Pocket Tee", "Basic Tees", "mw", (790, 1190), APPAREL, ["Black", "White", "Grey", "Olive"], "100% cotton",
     ["all-season"], ["urban"], ["basic", "gift", "cotton"], ["Chest pocket", "Regular fit"], "An easy everyday pocket tee."),
    ("Henley", "Henleys", "m", (1190, 1690), APPAREL, ["Charcoal", "Olive", "Navy"], "Cotton slub",
     ["all-season"], ["urban", "cruiser"], ["gift", "cotton", "heritage"], ["Three-button placket", "Slub texture"], "A three-button henley with heritage styling."),
    ("Polo", "Polos", "m", (1290, 1890), APPAREL, ["Black", "Navy", "White"], "Cotton piqué",
     ["all-season"], ["urban"], ["gift", "cotton"], ["Piqué knit", "Embroidered mark"], "A smart piqué polo for off-bike days."),
    ("Long-Sleeve Tee", "Long-Sleeve Tees", "mw", (1090, 1590), APPAREL, ["Black", "Grey", "White"], "Cotton jersey",
     ["winter", "all-season"], ["urban", "touring"], ["layering", "cotton"], ["Ribbed cuffs", "Regular fit"], "A long-sleeve tee for cooler evenings."),
    ("Performance Tee", "Performance Tees", "u", (1190, 1790), APPAREL, ["Black", "Grey", "Navy"], "Polyester performance knit",
     ["summer"], ["touring", "adventure"], ["quick-dry", "layering", "summer"], ["Moisture-wicking", "Flat seams"], "A quick-dry tee to wear under your riding jacket."),
]
HOODIES = [
    ("Pullover Hoodie", "Pullover Hoodies", "mw", (1990, 2990), APPAREL, ["Black", "Grey", "Olive", "Navy"], "Cotton fleece",
     ["winter"], ["urban"], ["winter", "gift", "cotton"], ["Heavy cotton fleece", "Kangaroo pocket"], "A heavyweight hoodie for cold evenings."),
    ("Zip Hoodie", "Zip Hoodies", "mw", (2290, 3190), APPAREL, ["Black", "Grey", "Maroon", "Navy"], "Cotton-poly fleece",
     ["winter"], ["urban", "touring"], ["winter", "gift"], ["Full zip", "Brushed inside"], "A full-zip hoodie for layering."),
    ("Riding Hoodie", "Riding Hoodies", "u", (3200, 4500), APPAREL, ["Black", "Charcoal"], "Fleece with windproof membrane",
     ["winter"], ["urban"], ["winter", "windproof", "armour-ready"], ["Windproof membrane", "Armour pockets (inserts sold separately)"], "A windproof hoodie that takes armour inserts. Not a substitute for a riding jacket."),
    ("Crew Sweatshirt", "Sweatshirts", "mw", (1690, 2490), APPAREL, ["Grey", "Navy", "Olive", "White"], "Cotton fleece",
     ["winter", "all-season"], ["urban"], ["gift", "cotton"], ["Ribbed hem", "Brushed inside"], "A crew-neck sweatshirt for off-bike days."),
]
CAPS = [
    ("Logo Cap", "Caps", "u", (590, 890), ["Black", "Khaki", "Olive", "Navy"], "Cotton twill", ["all-season"], ["gift"], ["Adjustable strap", "Embroidered mark"], "An everyday cotton cap.", "Caps"),
    ("Trucker Cap", "Caps", "u", (690, 990), ["Black", "Olive", "Grey"], "Cotton front, mesh back", ["summer"], ["gift", "summer"], ["Snapback", "Mesh back"], "A breezy trucker cap.", "Caps"),
    ("Beanie", "Beanies", "u", (490, 890), ["Black", "Grey", "Yellow", "Olive", "Red"], "Acrylic-wool blend", ["winter"], ["gift", "winter"], ["Ribbed knit", "Folded cuff"], "A warm beanie for cold stops.", "beanies"),
    ("Women's Cap", "Caps", "w", (590, 890), ["Maroon", "White", "Black"], "Cotton twill", ["all-season"], ["gift", "womens-fit"], ["Smaller crown", "Adjustable strap"], "A cap with a smaller fit.", "Caps|women"),
]
MERCH = [
    ("Enamel Keychain", "Keychains", (390, 690), ["Brass", "Silver"], "Brass and enamel", ["gift"], ["Enamel badge", "Split ring"], "A small gift for any rider.", "keys"),
    ("Camping Mug", "Drinkware", (590, 890), ["Cream", "Black", "Olive"], "Enamelled steel", ["gift", "camping"], ["350 ml", "Enamel finish"], "For roadside chai on long rides.", "mugs"),
    ("Insulated Bottle", "Drinkware", (990, 1690), ["Black", "Olive", "Silver"], "Double-wall stainless steel", ["gift", "camping"], ["750 ml", "Keeps drinks hot or cold"], "A steel bottle that rides in any tank bag.", "bottles"),
    ("Card Wallet", "Wallets", (990, 1790), ["Tan", "Black", "Brown"], "Full-grain leather", ["gift", "leather"], ["Card slots", "Embossed mark"], "A slim leather wallet.", "wallets"),
    ("Poster Print", "Posters", (690, 1290), ["Multi"], "Art paper", ["gift", "decor"], ["A3 print", "Original artwork"], "A riding poster for the garage wall.", "prints"),
    ("Patch Set", "Patches", (390, 790), ["Multi"], "Embroidered twill", ["gift"], ["Set of four", "Iron-on backing"], "Embroidered patches for jackets and bags.", "Merchandise"),
    ("Scale Bike Model", "Models", (2490, 4490), ["Black", "Silver"], "Die-cast metal", ["gift", "collectible"], ["Die-cast metal", "Display base"], "A detailed die-cast model for the shelf.", "models"),
]


def _price(lo: int, hi: int) -> int:
    return RNG.randrange(lo // 100, hi // 100 + 1) * 100 - 10


def _mrp(price: int) -> int:
    if RNG.random() < 0.55:
        return price
    up = price * (1 + RNG.choice([0.08, 0.1, 0.12, 0.15, 0.2, 0.25]))
    return int(round(up / 100.0)) * 100 - 10 if up - price > 100 else price + 100


def _colors(palette: list[str], k_max: int = 3) -> list[str]:
    k = RNG.randint(1, min(k_max, len(palette)))
    return RNG.sample(palette, k)


def _stock_tweaks(sizes: list[str]) -> tuple[dict, list]:
    low, out = {}, []
    if len(sizes) > 1 and RNG.random() < 0.12:
        low[RNG.choice(sizes)] = RNG.randint(1, 3)
    if len(sizes) > 2 and RNG.random() < 0.05:
        s = RNG.choice(sizes)
        if s not in low:
            out.append(s)
    return low, out


def _series(series: list[str], i: int, n_templates: int, offset: int) -> str:
    # each template walks through every series name (step 7 is coprime with 40), so names never run out
    return series[((i // n_templates) * 7 + (i % n_templates) * 3 + offset) % len(series)]


# How many products each family gets: 175 in all, helmets first (the most searched item).
COUNTS = {
    "Helmets": 25, "Riding Jackets": 22, "Riding Pants": 12, "Gloves": 16, "Boots": 12, "Protection": 10,
    "Tees": 14, "Hoodies": 8, "Caps": 6, "Merchandise": 6, "Luggage": 8, "Bike luggage": 6, "Bike Accessories": 30,
}


def generate(p: Callable, bikes: list[tuple[str, str, str]], existing_names: set[str], counts: dict | None = None) -> int:
    """Create products with p(). Returns how many were created."""
    n = {**COUNTS, **(counts or {})}
    names = set(existing_names)
    made = 0
    series = SERIES[:]

    def add(name, *args, **kw):
        nonlocal made
        if name in names:
            return False
        names.add(name)
        p(name, *args, **kw)
        made += 1
        return True

    def apparel_family(category: str, templates: list, count: int):
        i = 0
        while count > 0:
            t = templates[i % len(templates)]
            label, sub, genders, (lo, hi), sizes, palette, material, seasons, riders, tags, features, desc = t[:12]
            certs = t[12] if len(t) > 12 else [None]
            waterproof = t[13] if len(t) > 13 else False
            pool = t[14] if len(t) > 14 else None
            s = _series(series, i, len(templates), 0)
            gender = "unisex" if genders == "u" else "men" if genders == "m" else ("women" if (i // len(templates)) % 3 == 1 else "men")
            name = f"{s} {'Women' + chr(39) + 's ' if gender == 'women' else ''}{label}"
            i += 1
            sz = (WOMEN if gender == "women" else sizes) if sizes not in (ONE, BOOT_U, HELMET) else sizes
            if category == "Boots" and gender == "women":
                sz = BOOT_W
            if category == "Helmets" and gender == "women":
                sz = ["XS", "S", "M"]
            price = _price(lo, hi)
            low, out = _stock_tweaks(sz)
            cert = RNG.choice(certs)
            ftags = list(tags) + (["womens-fit"] if gender == "women" else [])
            gpool = pool
            if gpool is None:
                gpool = f"{category}|women" if gender == "women" else category
            if add(name, category, sub, gender, price, _mrp(price), sz, _colors(palette), material, list(seasons), list(riders),
                   ftags, list(features) + (["Women's cut"] if gender == "women" else []),
                   desc if gender != "women" else desc.replace("A ", "A women's-cut ", 1),
                   cert=cert, waterproof=waterproof, low=low, out=out, new=RNG.random() < 0.1, pool=gpool):
                count -= 1

    apparel_family("Riding Jackets", JACKETS, n["Riding Jackets"])
    apparel_family("Riding Pants", PANTS, n["Riding Pants"])
    apparel_family("Helmets", HELMETS, n["Helmets"])
    apparel_family("Gloves", GLOVES, n["Gloves"])
    apparel_family("Boots", BOOTS, n["Boots"])
    apparel_family("Protection", PROTECTION, n["Protection"])
    apparel_family("Tees", [t + ([None], False, None) for t in TEES], n["Tees"])
    apparel_family("Hoodies", [t + ([None], False, None) for t in HOODIES], n["Hoodies"])

    # Caps and merch (one size)
    i = 0
    left = n["Caps"]
    while left:
        label, sub, g, (lo, hi), palette, material, seasons, tags, features, desc, pool = CAPS[i % len(CAPS)]
        s = _series(series, i, len(CAPS), 3)
        gender = "women" if g == "w" else "unisex"
        price = _price(lo, hi)
        if add(f"{s} {label}", "Caps", sub, gender, price, _mrp(price), ONE, _colors(palette, 2), material, seasons, ["urban"], tags, features, desc,
               new=RNG.random() < 0.1, pool=pool):
            left -= 1
        i += 1
    i = 0
    left = n["Merchandise"]
    while left:
        label, sub, (lo, hi), palette, material, tags, features, desc, pool = MERCH[i % len(MERCH)]
        s = _series(series, i, len(MERCH), 5)
        price = _price(lo, hi)
        low, out = _stock_tweaks(ONE)
        if add(f"{s} {label}", "Merchandise", sub, "unisex", price, _mrp(price), ONE, _colors(palette, 2), material, ["all-season"],
               ["touring", "urban"], tags, features, desc, low=({"One Size": RNG.randint(1, 3)} if RNG.random() < 0.1 else None), pool=pool):
            left -= 1
        i += 1

    # Luggage: universal (series names) + bike-specific (bike names)
    i = 0
    left = n["Luggage"]
    while left:
        label, sub, (lo, hi), palette, material, seasons, riders, tags, features, desc, wp, pool = LUGGAGE_UNIVERSAL[i % len(LUGGAGE_UNIVERSAL)]
        s = _series(series, i, len(LUGGAGE_UNIVERSAL), 1)
        price = _price(lo, hi)
        if add(f"{s} {label}", "Luggage", sub, "unisex", price, _mrp(price), ONE, _colors(palette, 2), material, seasons, riders, tags, features, desc,
               waterproof=wp, low=({"One Size": RNG.randint(1, 3)} if RNG.random() < 0.1 else None), pool=pool):
            left -= 1
        i += 1
    left = n["Bike luggage"]
    i = 0
    adv = [b for b in bikes if b[2] in ("Adventure", "Scrambler")]
    for bike_id, bike_name, family in bikes:
        if not left:
            break
        options = [LUGGAGE_BIKE[0], LUGGAGE_BIKE[1]] if family in ("Adventure", "Scrambler") else [LUGGAGE_BIKE[2], LUGGAGE_BIKE[3], LUGGAGE_BIKE[1]]
        t = options[i % len(options)]
        label, sub, (lo, hi), palette, material, riders, tags, features, desc = t
        price = _price(lo, hi)
        if add(f"{bike_name} {label}", "Luggage", sub, "unisex", price, _mrp(price), ONE, _colors(palette, 2), material, ["all-season"], riders,
               tags, features, desc, bikes=[bike_id], pool="bike-luggage"):
            left -= 1
        i += 1
    # top up with a second item for adventure bikes if needed
    for bike_id, bike_name, family in adv:
        if not left:
            break
        label, sub, (lo, hi), palette, material, riders, tags, features, desc = LUGGAGE_BIKE[3]
        price = _price(lo, hi)
        if add(f"{bike_name} {label}", "Luggage", sub, "unisex", price, _mrp(price), ONE, _colors(palette, 2), material, ["all-season"], riders,
               tags, features, desc, bikes=[bike_id], pool="bike-luggage"):
            left -= 1

    # Bike accessories: 5 per bike, chosen from the types that suit its family
    left = n["Bike Accessories"]
    per_bike = -(-left // len(bikes))  # spread over every bike
    for n, (bike_id, bike_name, family) in enumerate(bikes):
        allowed = [a for a in ACCESSORIES if a[8] is None or family in a[8]]
        start = (n * 3) % len(allowed)
        picks = allowed[start:] + allowed[:start]  # rotate so bikes get different mixes
        done = 0
        for a in picks:
            if done == per_bike or not left:
                break
            label, sub, (lo, hi), material, riders, tags, features, desc, _ = a
            price = _price(lo, hi)
            pool = "seats" if sub in ("Seats", "Backrests") else "lights" if sub == "Lighting" else "Bike Accessories"
            if add(f"{bike_name} {label}", "Bike Accessories", sub, "unisex", price, _mrp(price), ONE, _colors(["Black", "Silver", "Brown"] if sub == "Seats" else ["Black", "Silver"], 1),
                   material, ["monsoon", "all-season"] if "monsoon" in tags else ["all-season"], riders, tags, features, desc,
                   bikes=[bike_id], low=({"One Size": RNG.randint(1, 3)} if RNG.random() < 0.08 else None), pool=pool):
                done += 1
                left -= 1
    return made
