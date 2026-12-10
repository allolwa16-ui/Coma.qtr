/* =====================================================================
   COMA — STORE SETTINGS
   ---------------------------------------------------------------------
   This is the ONLY file you need to edit to update the store:
   business details, WhatsApp number, product names, descriptions,
   tasting notes, prices, images and add-on charges.

   • Prices are in Qatari Riyal (QAR). Use plain numbers: 95, not "95 QAR".
   • A price of null shows "Price coming soon" on the website.
   • Images: put the photo in /images/products/ and write its path,
     e.g. image: "images/products/fruity-coffee.jpg".
     Leave image: "" to show the elegant placeholder.
   ===================================================================== */

window.COMA_CONFIG = {
  business: {
    name: "Coma",
    tagline: "Coffee & Matcha, crafted by the litre",
    welcomeTitle: "Slow-crafted coffee & matcha, made to share.",
    welcomeMessage:
      "Every bottle is prepared fresh to order — one litre, around ten cups, ready for your table, your office or your gathering.",
    brandMessage: "Crafted in Qatar with care, one litre at a time.",
    logo: "images/logo.png", // your logo (transparent PNG)
    heroImage: "", // optional large photo for the homepage, e.g. "images/hero.jpg"

    instagramHandle: "@Coma.qtr",
    instagramUrl: "https://www.instagram.com/Coma.qtr/",

    // WhatsApp number in international format, digits only (no +, no spaces).
    whatsappNumber: "97450173771",

    currency: "QAR",
    currencyArabic: "ر.ق",

    asapNote: "Please allow approximately 30–60 minutes for order preparation.",
    // Delivery areas shown in the checkout dropdown. Add, remove or reorder freely.
    // "Other" is added automatically at the end so customers can type their area.
    deliveryAreas: [
      "Al Dafna / West Bay", "The Pearl", "Lusail", "Al Sadd", "Bin Mahmoud", "Musheireb",
      "Fereej Bin Omran", "Al Nasr", "Al Mansoura", "Najma", "Old Airport", "Al Hilal",
      "Al Markhiya", "Madinat Khalifa", "Duhail", "Onaiza", "Al Kharaitiyat", "Al Gharrafa",
      "Al Luqta", "Education City", "Al Rayyan", "Muaither", "Al Waab", "Aspire Zone",
      "Al Aziziya", "Abu Hamour", "Al Thumama", "Al Maamoura", "Ain Khaled", "Mesaimeer",
      "Al Wukair", "Al Wakra", "Umm Salal", "Al Daayen", "Al Khor", "Industrial Area",
    ],

    // Payment methods at checkout. Empty = no payment section (payment is arranged on WhatsApp).
    // To show a choice again, add lines, e.g.:
    //   { id: "cash", label: "Cash on Delivery", note: "Pay in cash when your order arrives." },
    paymentMethods: [],

    // Scheduled orders must be at least this many minutes in the future.
    minScheduleLeadMinutes: 60,
  },

  /* Shared option groups. Prices are the EXTRA charge in QAR. */
  optionGroups: {
    sweetness: {
      label: "Sweetness Level",
      type: "single", // choose exactly one
      required: true,
      choices: [
        { id: "sweet", label: "Sweet", price: 0 },
        { id: "medium", label: "Medium Sweet", price: 0 },
        { id: "less", label: "Less Sweet", price: 0 },
        { id: "none", label: "Not Sweet", price: 0 },
      ],
    },
    milk: {
      label: "Milk",
      type: "single",
      required: true,
      default: "regular",
      choices: [
        { id: "regular", label: "Regular Milk", price: 0 },
        { id: "lactose-free", label: "Lactose-Free Milk", price: 0 },
        { id: "oat", label: "Oat Milk", price: 5 },
      ],
    },
    foam: {
      label: "Matcha Foam",
      type: "multi", // choose zero up to "max"
      max: 2,
      hint: "Choose up to two",
      choices: [
        { id: "caramel-sauce", label: "Caramel Sauce Foam", price: 25 },
        { id: "vanilla-sauce", label: "Vanilla Sauce Foam", price: 25 },
        { id: "classic-vanilla", label: "Classic Vanilla Foam", price: 25 },
        { id: "caramel", label: "Caramel Foam", price: 25 },
      ],
    },
    iceBox: {
      label: "Ice Box",
      type: "toggle", // optional on/off
      price: 10,
      hint: "Keep it perfectly chilled",
    },
  },

  categories: [
    { id: "coffee", label: "Coffee", subtitle: "Cold coffee, bottled by the litre" },
    { id: "matcha", label: "Matcha", subtitle: "Ceremonial-style matcha, made your way" },
  ],

  products: [
    {
      id: "fruity-coffee",
      category: "coffee",
      name: "Fruity Coffee",
      price: 150, // ← set the base price in QAR, e.g. 120
      image: "images/products/coffee-placeholder.jpg", // ← e.g. "images/products/fruity-coffee.jpg"
      description:
        "A bright, vibrant cold coffee with a lively, fruit-forward character.",
      tastingNotes: [], // ← e.g. ["Berry", "Citrus", "Caramel"] (hidden while empty)
      volume: "1 Liter",
      servings: "Approximately 10 Cups",
      options: ["iceBox"],
    },
    {
      id: "classic-coffee",
      category: "coffee",
      name: "Classic Coffee",
      price: 150,
      image: "images/products/coffee-placeholder.jpg",
      description:
        "A smooth, balanced cold coffee with a rich, comforting finish.",
      tastingNotes: [], // ← e.g. ["Berry", "Citrus", "Caramel"] (hidden while empty)
      volume: "1 Liter",
      servings: "Approximately 10 Cups",
      options: ["iceBox"],
    },
    {
      id: "matcha-latte",
      category: "matcha",
      name: "Matcha Latte",
      price: 170,
      image: "images/products/matcha-placeholder.jpg",
      description:
        "Velvety, earthy matcha whisked with your choice of milk and sweetness.",
      tastingNotes: [],
      volume: "1 Liter",
      servings: "Approximately 10 Cups",
      options: ["sweetness", "milk", "foam", "iceBox"],
    },
  ],
};
