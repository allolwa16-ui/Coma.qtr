/* =====================================================================
   COMA — STORE SETTINGS
   ---------------------------------------------------------------------
   This is the ONLY file you need to edit to update the store:
   business details, WhatsApp number, product names, descriptions,
   tasting notes, prices, images and add-on charges.

   • Text that appears in both languages is written as { ar: "…", en: "…" }.
   • Prices are in Qatari Riyal (QAR). Use plain numbers: 95, not "95 QAR".
   • A price of null shows "Price coming soon" on the website.
   • Images: put the photo in /images/products/ and write its path,
     e.g. image: "images/products/fruity-coffee.jpg".
   ===================================================================== */

window.COMA_CONFIG = {
  business: {
    name: "Coma",
    defaultLanguage: "ar", // "ar" or "en" — the language a new visitor sees first
    logo: "images/logo.png",

    // Short phrases under the logo on the home page. A different one shows on each visit.
    // Add, remove or edit freely.
    homePhrases: [
      { ar: "مزاجك علينا", en: "Your mood is on us." },
      { ar: "رشفة تعدّل يومك", en: "One sip to make your day." },
      { ar: "يومك يبيله كوما", en: "Your day needs a Coma." },
      { ar: "كل رشفة حكاية", en: "Every sip tells a story." },
      { ar: "طاقتك علينا", en: "Your energy is on us." },
      { ar: "كوبك ينتظرك", en: "Your cup is waiting." },
      { ar: "رشفة وترتاح", en: "One sip, all calm." },
      { ar: "خلّك رايق", en: "Stay chill." },
      { ar: "الحياة أحلى مع كوما", en: "Life's sweeter with Coma." },
    ],

    instagramHandle: "@Coma.qtr",
    instagramUrl: "https://www.instagram.com/Coma.qtr/",

    // WhatsApp number in international format, digits only (974 + 8 digits).
    whatsappNumber: "97450173771",
    // Google Sheet order log (Apps Script web app URL). Empty = off.
    orderLogUrl: "",

    currency: { ar: "ر.ق", en: "QAR" },

    asapNote: {
      ar: "يرجى السماح بحوالي 30–60 دقيقة لتحضير الطلب.",
      en: "Please allow approximately 30–60 minutes for order preparation.",
    },
    // Scheduled orders must be at least this many minutes in the future.
    minScheduleLeadMinutes: 60,

    // Delivery areas shown in the checkout dropdown. "Other" is added automatically.
    deliveryAreas: [
      { ar: "الدفنة / الخليج الغربي", en: "Al Dafna / West Bay" },
      { ar: "اللؤلؤة", en: "The Pearl" },
      { ar: "لوسيل", en: "Lusail" },
      { ar: "السد", en: "Al Sadd" },
      { ar: "بن محمود", en: "Bin Mahmoud" },
      { ar: "مشيرب", en: "Musheireb" },
      { ar: "فريج بن عمران", en: "Fereej Bin Omran" },
      { ar: "النصر", en: "Al Nasr" },
      { ar: "المنصورة", en: "Al Mansoura" },
      { ar: "نجمة", en: "Najma" },
      { ar: "المطار القديم", en: "Old Airport" },
      { ar: "الهلال", en: "Al Hilal" },
      { ar: "المرخية", en: "Al Markhiya" },
      { ar: "مدينة خليفة", en: "Madinat Khalifa" },
      { ar: "الدحيل", en: "Duhail" },
      { ar: "عنيزة", en: "Onaiza" },
      { ar: "الخريطيات", en: "Al Kharaitiyat" },
      { ar: "الغرافة", en: "Al Gharrafa" },
      { ar: "اللقطة", en: "Al Luqta" },
      { ar: "المدينة التعليمية", en: "Education City" },
      { ar: "الريان", en: "Al Rayyan" },
      { ar: "معيذر", en: "Muaither" },
      { ar: "الوعب", en: "Al Waab" },
      { ar: "أسباير", en: "Aspire Zone" },
      { ar: "العزيزية", en: "Al Aziziya" },
      { ar: "أبو هامور", en: "Abu Hamour" },
      { ar: "الثمامة", en: "Al Thumama" },
      { ar: "المعمورة", en: "Al Maamoura" },
      { ar: "عين خالد", en: "Ain Khaled" },
      { ar: "مسيمير", en: "Mesaimeer" },
      { ar: "الوكير", en: "Al Wukair" },
      { ar: "الوكرة", en: "Al Wakra" },
      { ar: "أم صلال", en: "Umm Salal" },
      { ar: "الضعاين", en: "Al Daayen" },
      { ar: "الخور", en: "Al Khor" },
      { ar: "المنطقة الصناعية", en: "Industrial Area" },
    ],

    // Payment methods at checkout. Empty = no payment section (payment is arranged on WhatsApp).
    // Example: { id: "cash", label: { ar: "الدفع عند الاستلام", en: "Cash on Delivery" } },
    paymentMethods: [],
  },

  /* Shared option groups. Prices are the EXTRA charge in QAR. */
  optionGroups: {
    sweetness: {
      label: { ar: "درجة الحلاوة", en: "Sweetness Level" },
      type: "single", // choose exactly one
      required: true,
      choices: [
        { id: "sweet", label: { ar: "حلو", en: "Sweet" }, price: 0 },
        { id: "medium", label: { ar: "وسط", en: "Medium Sweet" }, price: 0 },
        { id: "less", label: { ar: "خفيف حلا", en: "Less Sweet" }, price: 0 },
        { id: "none", label: { ar: "بدون سكر", en: "Not Sweet" }, price: 0 },
      ],
    },
    milk: {
      label: { ar: "نوع الحليب", en: "Milk" },
      type: "single",
      required: true,
      default: "regular",
      choices: [
        { id: "regular", label: { ar: "حليب عادي", en: "Regular Milk" }, price: 0 },
        { id: "lactose-free", label: { ar: "حليب خالي من اللاكتوز", en: "Lactose-Free Milk" }, price: 0 },
        { id: "oat", label: { ar: "حليب الشوفان", en: "Oat Milk" }, price: 5 },
      ],
    },
    foam: {
      label: { ar: "فوم الماتشا", en: "Matcha Foam" },
      type: "multi", // choose zero up to "max"
      max: 2,
      freeCount: 1, // the first foam is included in the price; each extra one costs its price
      choices: [
        { id: "caramel-sauce", label: { ar: "فوم صوص الكراميل", en: "Caramel Sauce Foam" }, price: 25 },
        { id: "vanilla-sauce", label: { ar: "فوم صوص الفانيلا", en: "Vanilla Sauce Foam" }, price: 25 },
        { id: "classic-vanilla", label: { ar: "فوم الفانيلا الكلاسيك", en: "Classic Vanilla Foam" }, price: 25 },
        { id: "caramel", label: { ar: "فوم الكراميل", en: "Caramel Foam" }, price: 25 },
      ],
    },
    iceBox: {
      label: { ar: "آيس بوكس", en: "Ice Box" },
      type: "toggle", // optional on/off
      price: 10,
      hint: { ar: "يخلّيها باردة لين توصل", en: "Keeps it perfectly chilled" },
    },
  },

  categories: [
    { id: "coffee", label: { ar: "القهوة", en: "Coffee" } },
    { id: "matcha", label: { ar: "الماتشا", en: "Matcha" } },
  ],

  products: [
    {
      id: "fruity-coffee",
      category: "coffee",
      name: { ar: "قهوة فروتي", en: "Fruity Coffee" },
      price: 150, // temporary price — QAR
      image: "images/products/coffee-placeholder.jpg", // ← e.g. "images/products/fruity-coffee.jpg"
      description: {
        ar: "قهوة باردة منعشة بطابع فواكهي حيوي.",
        en: "A bright, vibrant cold coffee with a lively, fruit-forward character.",
      },
      tastingNotes: [], // e.g. [{ ar: "توت", en: "Berry" }, { ar: "حمضيات", en: "Citrus" }]
      volume: { ar: "1 لتر", en: "1 Liter" },
      servings: { ar: "تقريباً 10 أكواب", en: "Approximately 10 Cups" },
      options: ["iceBox"],
    },
    {
      id: "classic-coffee",
      category: "coffee",
      name: { ar: "قهوة كلاسيك", en: "Classic Coffee" },
      price: 150,
      image: "images/products/coffee-placeholder.jpg",
      description: {
        ar: "قهوة باردة ناعمة ومتوازنة بنهاية غنية.",
        en: "A smooth, balanced cold coffee with a rich, comforting finish.",
      },
      tastingNotes: [],
      volume: { ar: "1 لتر", en: "1 Liter" },
      servings: { ar: "تقريباً 10 أكواب", en: "Approximately 10 Cups" },
      options: ["iceBox"],
    },
    {
      id: "matcha-latte",
      category: "matcha",
      name: { ar: "ماتشا لاتيه", en: "Matcha Latte" },
      price: 170,
      image: "images/products/matcha-placeholder.jpg",
      description: {
        ar: "ماتشا ناعمة مع الحليب اللي تحبه وبالحلا اللي يناسبك.",
        en: "Velvety, earthy matcha with your choice of milk and sweetness.",
      },
      tastingNotes: [],
      volume: { ar: "1 لتر", en: "1 Liter" },
      servings: { ar: "تقريباً 10 أكواب", en: "Approximately 10 Cups" },
      options: ["sweetness", "milk", "foam", "iceBox"],
    },
  ],
};
