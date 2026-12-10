import type { BusinessType, Theme } from "../schema";

export type TemplateProduct = {
  name: string;
  description: string;
  usd: number;
  emoji: string;
  unit?: string;
};

export type TemplateCategory = {
  id: string;
  name: string;
  /** Words in the owner's description that indicate this category is relevant. */
  keywords: string[];
  products: TemplateProduct[];
};

export type BusinessTemplate = {
  type: BusinessType;
  label: string;
  emoji: string;
  /** Words used to classify a free-text description into this business type. */
  keywords: string[];
  /** Name patterns; {city} and {Owner} are substituted. */
  namePatterns: string[];
  taglines: string[];
  description: string;
  themes: Theme[];
  categories: TemplateCategory[];
  hours: { weekday: [string, string] | null; saturday: [string, string] | null; sunday: [string, string] | null };
  delivery: { pickupLabel: string; deliveryLabel: string; feeUsd: number; eta: string; offersDelivery: boolean };
};

export const TEMPLATES: Record<BusinessType, BusinessTemplate> = {
  grocery: {
    type: "grocery",
    label: "Grocery & fresh produce",
    emoji: "🥬",
    keywords: [
      "vegetable", "veg", "veggies", "fruit", "eggs", "grocery", "groceries", "tomato", "produce",
      "farm", "chicken", "maize", "mealie", "fresh", "greens", "covo", "rape", "spinach", "onion", "potato",
      "milk", "bread", "tuck shop", "spaza", "market",
    ],
    namePatterns: ["{city} Fresh Market", "Green Basket {city}", "Farm Gate Fresh", "Mama's Fresh Corner", "Garden Harvest"],
    taglines: [
      "Farm-fresh goodness delivered to your door",
      "Fresh from the soil to your table",
      "Picked this morning, on your plate tonight",
    ],
    description:
      "Locally grown vegetables, free-range eggs and pantry staples. We source from small farms around {city} and pack every order by hand.",
    themes: [
      { name: "Garden Green", primary: "#15803d", accent: "#f59e0b", surface: "#f0fdf4" },
      { name: "Harvest Orange", primary: "#c2410c", accent: "#65a30d", surface: "#fff7ed" },
    ],
    categories: [
      {
        id: "vegetables",
        name: "Fresh Vegetables",
        keywords: ["vegetable", "veg", "veggies", "tomato", "greens", "covo", "rape", "spinach", "onion", "potato", "fresh"],
        products: [
          { name: "Tomatoes", description: "Firm, ripe tomatoes — perfect for relish and stews.", usd: 1.5, emoji: "🍅", unit: "per kg" },
          { name: "Covo / Rape Greens", description: "Freshly cut leafy greens, washed and bundled.", usd: 0.5, emoji: "🥬", unit: "per bundle" },
          { name: "Onions", description: "Red onions, dry-cured for a longer shelf life.", usd: 1.2, emoji: "🧅", unit: "per kg" },
          { name: "Potatoes", description: "All-purpose potatoes for chips, mash and stews.", usd: 4.5, emoji: "🥔", unit: "per 5 kg pocket" },
          { name: "Butternut", description: "Sweet butternut squash, great roasted or in soup.", usd: 1, emoji: "🎃", unit: "each" },
          { name: "Green Pepper", description: "Crunchy green peppers, sold by the pack.", usd: 1, emoji: "🫑", unit: "pack of 3" },
        ],
      },
      {
        id: "eggs-dairy",
        name: "Eggs & Dairy",
        keywords: ["egg", "eggs", "dairy", "milk", "chicken"],
        products: [
          { name: "Free-range Eggs", description: "Large free-range eggs from happy village hens.", usd: 3.5, emoji: "🥚", unit: "tray of 30" },
          { name: "Eggs (half dozen)", description: "Six fresh eggs for smaller households.", usd: 1, emoji: "🥚", unit: "6 eggs" },
          { name: "Fresh Milk", description: "Pasteurised full-cream milk.", usd: 1.2, emoji: "🥛", unit: "per 1 L" },
          { name: "Sour Milk (Lacto)", description: "Thick, tangy cultured milk.", usd: 1.5, emoji: "🥛", unit: "per 500 ml" },
        ],
      },
      {
        id: "fruit",
        name: "Fruit",
        keywords: ["fruit", "banana", "orange", "apple", "mango", "avocado"],
        products: [
          { name: "Bananas", description: "Sweet bananas, ripening nicely.", usd: 1, emoji: "🍌", unit: "per bunch" },
          { name: "Oranges", description: "Juicy oranges, packed with vitamin C.", usd: 2, emoji: "🍊", unit: "per 2 kg bag" },
          { name: "Avocados", description: "Creamy avocados — ready in 2–3 days.", usd: 1.5, emoji: "🥑", unit: "pack of 4" },
        ],
      },
      {
        id: "pantry",
        name: "Pantry Staples",
        keywords: ["maize", "mealie", "rice", "sugar", "oil", "bread", "staples", "tuck shop", "spaza", "grocery", "groceries"],
        products: [
          { name: "Maize Meal", description: "Roller meal for the family's daily sadza / pap.", usd: 6, emoji: "🌽", unit: "10 kg" },
          { name: "Rice", description: "Long-grain white rice.", usd: 2.5, emoji: "🍚", unit: "2 kg" },
          { name: "Cooking Oil", description: "Pure sunflower cooking oil.", usd: 3.5, emoji: "🫙", unit: "2 L" },
          { name: "White Bread", description: "Freshly baked loaf, delivered the same day.", usd: 1, emoji: "🍞", unit: "per loaf" },
        ],
      },
    ],
    hours: { weekday: ["07:00", "18:00"], saturday: ["07:00", "16:00"], sunday: ["08:00", "13:00"] },
    delivery: { pickupLabel: "Collect from our stall", deliveryLabel: "Home delivery", feeUsd: 2, eta: "Same or next day", offersDelivery: true },
  },

  salon: {
    type: "salon",
    label: "Salon & beauty",
    emoji: "💇🏾‍♀️",
    keywords: [
      "salon", "hair", "braids", "braiding", "barber", "nails", "beauty", "makeup", "weave", "wig",
      "dreadlocks", "locs", "cornrows", "manicure", "pedicure", "lashes", "spa",
    ],
    namePatterns: ["Crown & Glory {city}", "Queen's Touch Salon", "{city} Beauty Bar", "Kinks & Coils Studio", "Glow Up Salon"],
    taglines: ["Look good, feel good, every day", "Your crown, our craft", "Beauty booked in a tap"],
    description:
      "A friendly neighbourhood salon in {city} for braids, natural hair care, nails and grooming. Book a slot and pay ahead to skip the queue.",
    themes: [
      { name: "Orchid", primary: "#a21caf", accent: "#f472b6", surface: "#fdf4ff" },
      { name: "Rose Gold", primary: "#be185d", accent: "#d97706", surface: "#fff1f2" },
    ],
    categories: [
      {
        id: "hair",
        name: "Hair & Braids",
        keywords: ["hair", "braids", "braiding", "weave", "wig", "locs", "dreadlocks", "cornrows"],
        products: [
          { name: "Knotless Braids", description: "Medium knotless braids, waist length. Hair included.", usd: 35, emoji: "💇🏾‍♀️", unit: "per session" },
          { name: "Cornrows", description: "Neat straight-back cornrows with your choice of pattern.", usd: 10, emoji: "💆🏾‍♀️", unit: "per session" },
          { name: "Wash & Blow-dry", description: "Deep cleanse, conditioning treatment and blow-out.", usd: 8, emoji: "🚿", unit: "per session" },
          { name: "Wig Install", description: "Lace-front wig install and styling.", usd: 20, emoji: "👑", unit: "per session" },
          { name: "Locs Retwist", description: "Retwist and style for existing locs.", usd: 15, emoji: "🌀", unit: "per session" },
        ],
      },
      {
        id: "nails",
        name: "Nails",
        keywords: ["nails", "manicure", "pedicure", "gel"],
        products: [
          { name: "Gel Manicure", description: "Long-lasting gel polish with cuticle care.", usd: 12, emoji: "💅🏾", unit: "per session" },
          { name: "Pedicure", description: "Soak, scrub, shape and polish.", usd: 10, emoji: "🦶🏾", unit: "per session" },
          { name: "Acrylic Set", description: "Full acrylic set in your choice of shape.", usd: 20, emoji: "💅🏾", unit: "per session" },
        ],
      },
      {
        id: "grooming",
        name: "Barber & Grooming",
        keywords: ["barber", "cut", "shave", "fade", "grooming", "men"],
        products: [
          { name: "Fade Haircut", description: "Clean skin fade with line-up.", usd: 5, emoji: "💈", unit: "per cut" },
          { name: "Beard Trim", description: "Shape, trim and hot-towel finish.", usd: 3, emoji: "🧔🏾", unit: "per session" },
        ],
      },
      {
        id: "products",
        name: "Hair Products",
        keywords: ["products", "oil", "shampoo", "beauty", "lashes", "makeup"],
        products: [
          { name: "Braiding Hair Pack", description: "Pre-stretched braiding hair, assorted colours.", usd: 4, emoji: "🧶", unit: "per pack" },
          { name: "Natural Hair Oil", description: "Nourishing blend for scalp and ends.", usd: 6, emoji: "🫙", unit: "100 ml" },
          { name: "Mink Lashes", description: "Reusable lashes with glue.", usd: 5, emoji: "👁️", unit: "per pair" },
        ],
      },
    ],
    hours: { weekday: ["08:00", "18:00"], saturday: ["08:00", "17:00"], sunday: null },
    delivery: { pickupLabel: "In-salon appointment", deliveryLabel: "Home visit", feeUsd: 5, eta: "Book 1 day ahead", offersDelivery: false },
  },

  hardware: {
    type: "hardware",
    label: "Hardware & building supplies",
    emoji: "🔨",
    keywords: [
      "hardware", "cement", "building", "tools", "paint", "plumbing", "electrical", "nails", "bricks", "timber",
      "roofing", "fittings", "construction", "pipes", "solar",
    ],
    namePatterns: ["{city} Build & Hardware", "Strongbuild Supplies", "Brick & Bolt Hardware", "Fundi's Hardware", "Toolbox {city}"],
    taglines: ["Everything you need to build", "Tools and materials, without the queue", "Building {city}, one order at a time"],
    description:
      "Cement, tools, plumbing and electrical supplies for builders and DIY homeowners in {city}. Bulk orders welcome — we deliver to site.",
    themes: [
      { name: "Safety Orange", primary: "#ea580c", accent: "#1e293b", surface: "#fff7ed" },
      { name: "Steel Blue", primary: "#1d4ed8", accent: "#facc15", surface: "#eff6ff" },
    ],
    categories: [
      {
        id: "building",
        name: "Building Materials",
        keywords: ["cement", "building", "bricks", "sand", "timber", "roofing", "construction"],
        products: [
          { name: "Cement 50 kg", description: "General-purpose Portland cement.", usd: 11, emoji: "🧱", unit: "per bag" },
          { name: "River Sand", description: "Clean sand for plastering and brickwork.", usd: 40, emoji: "⛰️", unit: "per tonne" },
          { name: "Roofing Sheet 3 m", description: "IBR galvanised roofing sheet.", usd: 14, emoji: "🏠", unit: "per sheet" },
          { name: "Timber 38×114", description: "Treated pine for trusses and framing.", usd: 7, emoji: "🪵", unit: "per 3 m length" },
        ],
      },
      {
        id: "tools",
        name: "Tools",
        keywords: ["tools", "hammer", "drill", "spade", "wheelbarrow"],
        products: [
          { name: "Claw Hammer", description: "Steel claw hammer with rubber grip.", usd: 6, emoji: "🔨", unit: "each" },
          { name: "Builder's Wheelbarrow", description: "Heavy-duty 65 L wheelbarrow.", usd: 45, emoji: "🛒", unit: "each" },
          { name: "Spade", description: "Tempered steel spade with wooden handle.", usd: 9, emoji: "🪏", unit: "each" },
          { name: "Tape Measure 5 m", description: "Locking tape measure.", usd: 3, emoji: "📏", unit: "each" },
        ],
      },
      {
        id: "plumbing",
        name: "Plumbing",
        keywords: ["plumbing", "pipes", "tap", "fittings", "water"],
        products: [
          { name: "PVC Pipe 50 mm", description: "Waste pipe, 6 m length.", usd: 8, emoji: "🚰", unit: "per length" },
          { name: "Garden Tap", description: "Brass garden tap, 15 mm.", usd: 4, emoji: "🚿", unit: "each" },
        ],
      },
      {
        id: "electrical",
        name: "Electrical & Solar",
        keywords: ["electrical", "solar", "cable", "bulb", "wiring", "battery"],
        products: [
          { name: "LED Bulb 9 W", description: "Energy-saving bayonet LED bulb.", usd: 1.5, emoji: "💡", unit: "each" },
          { name: "Twin & Earth Cable", description: "2.5 mm² house wiring cable.", usd: 35, emoji: "🔌", unit: "per 100 m roll" },
          { name: "Solar Panel 150 W", description: "Mono panel for home backup systems.", usd: 60, emoji: "☀️", unit: "each" },
        ],
      },
    ],
    hours: { weekday: ["07:30", "17:00"], saturday: ["07:30", "13:00"], sunday: null },
    delivery: { pickupLabel: "Collect at the yard", deliveryLabel: "Site delivery", feeUsd: 10, eta: "Within 48 hours", offersDelivery: true },
  },

  food: {
    type: "food",
    label: "Food vendor & takeaway",
    emoji: "🍲",
    keywords: [
      "food", "takeaway", "takeout", "meals", "sadza", "chips", "pizza", "burger", "kitchen", "cook", "lunch",
      "catering", "bakery", "cakes", "braai", "grill", "kota", "chicken and chips", "restaurant", "snacks", "vendor",
    ],
    namePatterns: ["{city} Kitchen", "Mama's Pot", "Lunch Box {city}", "Flame & Grill", "Taste of Home"],
    taglines: ["Home-cooked meals, ready when you are", "Hot food, fast", "Real food, real flavour"],
    description:
      "Hearty home-style meals cooked fresh every day in {city}. Order ahead and collect, or get it delivered hot to your office.",
    themes: [
      { name: "Chilli Red", primary: "#dc2626", accent: "#facc15", surface: "#fef2f2" },
      { name: "Spice Amber", primary: "#b45309", accent: "#16a34a", surface: "#fffbeb" },
    ],
    categories: [
      {
        id: "meals",
        name: "Meals",
        keywords: ["meals", "sadza", "lunch", "food", "kitchen", "cook", "restaurant"],
        products: [
          { name: "Sadza & Beef Stew", description: "Soft sadza with slow-cooked beef stew and greens.", usd: 4, emoji: "🍲", unit: "per plate" },
          { name: "Rice & Chicken", description: "Quarter chicken, rice and coleslaw.", usd: 4.5, emoji: "🍗", unit: "per plate" },
          { name: "Beans & Rice (veg)", description: "Hearty sugar beans with rice and salad.", usd: 3, emoji: "🥘", unit: "per plate" },
          { name: "Village Chicken Special", description: "Free-range road-runner chicken stew with sadza.", usd: 6, emoji: "🐓", unit: "per plate" },
        ],
      },
      {
        id: "grill",
        name: "Grill & Fast Food",
        keywords: ["chips", "burger", "grill", "braai", "kota", "pizza", "fast", "chicken"],
        products: [
          { name: "Chicken & Chips", description: "Two crispy pieces with a regular chips.", usd: 3.5, emoji: "🍟", unit: "per meal" },
          { name: "Beef Burger", description: "Flame-grilled patty, cheese and relish.", usd: 3, emoji: "🍔", unit: "each" },
          { name: "Braai Pack", description: "Boerewors, steak and pork chop for two.", usd: 9, emoji: "🥩", unit: "per pack" },
        ],
      },
      {
        id: "bakery",
        name: "Bakery & Snacks",
        keywords: ["bakery", "cakes", "snacks", "buns", "scones", "doughnuts", "cake"],
        products: [
          { name: "Fat Cakes (Magwinya)", description: "Golden, fluffy fried dough.", usd: 0.5, emoji: "🍩", unit: "pack of 4" },
          { name: "Celebration Cake", description: "Vanilla or chocolate sponge, serves 12. Order 2 days ahead.", usd: 20, emoji: "🎂", unit: "each" },
          { name: "Meat Pie", description: "Flaky pastry filled with minced beef.", usd: 1, emoji: "🥧", unit: "each" },
        ],
      },
      {
        id: "drinks",
        name: "Drinks",
        keywords: ["drinks", "juice", "maheu", "soda", "tea"],
        products: [
          { name: "Maheu", description: "Traditional fermented maize drink.", usd: 0.75, emoji: "🥤", unit: "500 ml" },
          { name: "Fresh Juice", description: "Freshly squeezed orange or mango.", usd: 1.5, emoji: "🧃", unit: "400 ml" },
          { name: "Soft Drink", description: "Chilled 500 ml soda.", usd: 0.8, emoji: "🥤", unit: "each" },
        ],
      },
    ],
    hours: { weekday: ["10:00", "20:00"], saturday: ["10:00", "21:00"], sunday: ["11:00", "17:00"] },
    delivery: { pickupLabel: "Collect from the kitchen", deliveryLabel: "Hot delivery", feeUsd: 1.5, eta: "30–60 minutes", offersDelivery: true },
  },

  clothing: {
    type: "clothing",
    label: "Clothing & fashion",
    emoji: "👗",
    keywords: [
      "clothes", "clothing", "fashion", "dress", "dresses", "shoes", "sneakers", "ankara", "kitenge", "chitenge",
      "boutique", "t-shirt", "shirts", "jeans", "bags", "tailor", "uniform", "thrift", "bales",
    ],
    namePatterns: ["{city} Style House", "Ankara & Co.", "Thread & Pattern", "Urban Threads {city}", "Kitenge Corner"],
    taglines: ["Wear your story", "African style, made to fit you", "Fresh fits every week"],
    description:
      "Bold African prints, everyday basics and tailored pieces from {city}. New drops every week — order in your size and we'll deliver.",
    themes: [
      { name: "Indigo Print", primary: "#4338ca", accent: "#f97316", surface: "#eef2ff" },
      { name: "Terracotta", primary: "#9a3412", accent: "#0d9488", surface: "#fff7ed" },
    ],
    categories: [
      {
        id: "women",
        name: "Women",
        keywords: ["dress", "dresses", "women", "ladies", "ankara", "kitenge", "chitenge", "skirt"],
        products: [
          { name: "Ankara Wrap Dress", description: "Midi wrap dress in vibrant wax print. Sizes 8–20.", usd: 25, emoji: "👗", unit: "each" },
          { name: "Chitenge Fabric", description: "Genuine wax print, 6 yards.", usd: 12, emoji: "🧵", unit: "per 6 yards" },
          { name: "Print Head Wrap", description: "Matching dhuku / gele head wrap.", usd: 5, emoji: "🧣", unit: "each" },
        ],
      },
      {
        id: "men",
        name: "Men",
        keywords: ["men", "shirts", "shirt", "jeans", "trousers"],
        products: [
          { name: "Print Shirt", description: "Short-sleeve shirt with African print accents.", usd: 18, emoji: "👔", unit: "each" },
          { name: "Slim Chinos", description: "Stretch cotton chinos in khaki or navy.", usd: 15, emoji: "👖", unit: "each" },
          { name: "Plain T-shirt", description: "Heavyweight cotton tee, 6 colours.", usd: 6, emoji: "👕", unit: "each" },
        ],
      },
      {
        id: "shoes-bags",
        name: "Shoes & Bags",
        keywords: ["shoes", "sneakers", "bags", "sandals", "accessories"],
        products: [
          { name: "Canvas Sneakers", description: "Everyday canvas sneakers, sizes 4–11.", usd: 20, emoji: "👟", unit: "per pair" },
          { name: "Leather Sandals", description: "Handmade leather sandals.", usd: 14, emoji: "🩴", unit: "per pair" },
          { name: "Print Tote Bag", description: "Lined tote with inside pocket.", usd: 10, emoji: "👜", unit: "each" },
        ],
      },
      {
        id: "tailoring",
        name: "Tailoring",
        keywords: ["tailor", "tailoring", "alterations", "custom", "uniform"],
        products: [
          { name: "Alterations", description: "Hems, taking in and repairs.", usd: 4, emoji: "🪡", unit: "per item" },
          { name: "Custom Outfit", description: "Made-to-measure outfit — fabric supplied by you.", usd: 30, emoji: "✂️", unit: "per outfit" },
        ],
      },
    ],
    hours: { weekday: ["08:30", "17:30"], saturday: ["08:30", "15:00"], sunday: null },
    delivery: { pickupLabel: "Collect in store", deliveryLabel: "Courier delivery", feeUsd: 3, eta: "1–2 days", offersDelivery: true },
  },

  "phone-repair": {
    type: "phone-repair",
    label: "Phone repair & accessories",
    emoji: "📱",
    keywords: [
      "phone", "phones", "repair", "repairs", "screen", "cellphone", "mobile", "battery", "charger", "accessories",
      "airtime", "laptop", "fix", "fixing", "unlock", "cover", "earphones",
    ],
    namePatterns: ["{city} Phone Clinic", "FixIt Mobile", "Screen Doctor {city}", "Tech Corner Repairs", "Smart Fix"],
    taglines: ["Cracked screen? Fixed while you wait", "Fast, honest phone repairs", "Your phone, back to life"],
    description:
      "Quick and affordable phone repairs in {city} — screens, batteries, charging ports — plus quality accessories. 30-day warranty on all repairs.",
    themes: [
      { name: "Circuit Teal", primary: "#0f766e", accent: "#f59e0b", surface: "#f0fdfa" },
      { name: "Midnight", primary: "#1e293b", accent: "#22c55e", surface: "#f1f5f9" },
    ],
    categories: [
      {
        id: "repairs",
        name: "Repairs",
        keywords: ["repair", "repairs", "screen", "battery", "fix", "fixing", "port", "unlock"],
        products: [
          { name: "Screen Replacement", description: "Quality replacement screen for popular Android models. Price varies by model.", usd: 25, emoji: "📱", unit: "from" },
          { name: "Battery Replacement", description: "New battery fitted in 30 minutes.", usd: 12, emoji: "🔋", unit: "from" },
          { name: "Charging Port Repair", description: "Fix loose or dead charging ports.", usd: 8, emoji: "🔌", unit: "per repair" },
          { name: "Software Reset & Unlock", description: "Factory reset, updates and network unlock.", usd: 5, emoji: "🛠️", unit: "per phone" },
          { name: "Water Damage Clean", description: "Ultrasonic clean and diagnosis.", usd: 10, emoji: "💧", unit: "per phone" },
        ],
      },
      {
        id: "accessories",
        name: "Accessories",
        keywords: ["accessories", "charger", "cover", "case", "earphones", "cable", "protector"],
        products: [
          { name: "Fast Charger", description: "20 W USB-C wall charger.", usd: 6, emoji: "⚡", unit: "each" },
          { name: "Tempered Glass", description: "Screen protector, fitted free.", usd: 2, emoji: "🛡️", unit: "each" },
          { name: "Phone Cover", description: "Shockproof silicone case.", usd: 4, emoji: "📲", unit: "each" },
          { name: "Earphones", description: "Wired earphones with mic.", usd: 3, emoji: "🎧", unit: "each" },
          { name: "Power Bank 10 000 mAh", description: "Keep charged through load-shedding.", usd: 15, emoji: "🔋", unit: "each" },
        ],
      },
      {
        id: "devices",
        name: "Refurbished Phones",
        keywords: ["phones", "refurbished", "second hand", "used", "sell"],
        products: [
          { name: "Refurbished Smartphone", description: "Tested Android phone, 3-month warranty.", usd: 70, emoji: "📱", unit: "from" },
          { name: "Basic Feature Phone", description: "Long battery life, dual SIM.", usd: 15, emoji: "☎️", unit: "each" },
        ],
      },
    ],
    hours: { weekday: ["08:00", "18:00"], saturday: ["08:00", "16:00"], sunday: ["10:00", "14:00"] },
    delivery: { pickupLabel: "Drop off / collect in store", deliveryLabel: "Pickup & return runner", feeUsd: 2, eta: "Same day", offersDelivery: true },
  },
};

export const TEMPLATE_LIST = Object.values(TEMPLATES);
