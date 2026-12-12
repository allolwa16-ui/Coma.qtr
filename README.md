# Coma — Coffee & Matcha Ordering Website

A complete, static ordering website. No server, database or build step is needed:
upload the folder to any web host (Netlify, Vercel, GitHub Pages, Hostinger, etc.)
or open `index.html` in a browser.

## Folder layout

```
index.html          Page structure (home, menu, cart, checkout, review)
css/styles.css      All styling. Brand colours are at the top in :root
js/config.js        ← EDIT THIS: business info, products, prices, images, add-ons
js/i18n.js          Website wording in Arabic and English
js/app.js           Ordering logic (cart, pricing, validation, WhatsApp)
images/logo.png     Your logo (transparent PNG)
images/products/    Put product photos here
```

## How to update things

All everyday changes are made in **`js/config.js`**. Open it in any text editor.
Text shown in both languages is written as `{ ar: "…", en: "…" }`. The site opens in Arabic
(`defaultLanguage`); visitors switch with the English / عربي button, and their choice is remembered.

| What | Where in `js/config.js` |
|---|---|
| Base price | `price: null` → `price: 120` (QAR, number only) |
| Product photo | Save the photo in `images/products/`, then `image: "images/products/fruity-coffee.jpg"` |
| Name / description | `name:` and `description:` |
| Coffee tasting notes | `tastingNotes: ["Berry", "Citrus", "Caramel"]` |
| Logo | Replace `images/logo.png` (keep a transparent background) |
| Homepage photo (optional) | `heroImage: "images/hero.jpg"` |
| WhatsApp number | `whatsappNumber: "974XXXXXXXX"`: 974 followed by your 8-digit number, digits only |
| Instagram | `instagramHandle` and `instagramUrl` |
| Add-on charges | `optionGroups` → oat milk 5, each foam 25, ice box 10 |
| Welcome text, brand message | `welcomeTitle`, `welcomeMessage`, `brandMessage` |
| Payment methods | `paymentMethods` (empty = hidden; payment is arranged on WhatsApp) |
| Minimum notice for scheduled orders | `minScheduleLeadMinutes` (default 60) |

While a price is `null`, the site shows "Price coming soon" and totals include
only the add-ons, with a clear note.

**Brand colours:** taken from the logo (brown #3A2721, olive #7F7C61, cream #ECEADD). Open `css/styles.css` and change the variables at the top
(`--brand-primary`, `--brand-accent`, `--bg`, …). Every page uses them.

## How ordering works

1. Customer taps **Start Your Order** and lands on the menu.
2. Coffee: optional Ice Box (+10 QAR). Matcha: one sweetness level (required),
   one milk (oat +5 QAR), up to two foams (+25 QAR each, a third is blocked),
   optional Ice Box (+10 QAR).
3. The cart merges identical customisations and keeps different ones as separate lines.
   Quantities, edit and remove all recalculate instantly.
4. Checkout asks for name, phone, address and timing (ASAP with the 30–60 min note,
   or a scheduled date and time; past times are rejected), plus optional notes.
5. The review page shows everything, then **Confirm Order via WhatsApp** opens
   `https://wa.me/<number>?text=<order>` with the full, URL-encoded order message.
   The site never says the order is placed; it reminds the customer to press Send.

The cart and form details are saved in the browser (localStorage), so nothing is lost
when moving between pages or refreshing.

## Hosting (so the link opens the site directly)

The Claude preview link first shows a Claude page and asks "Open link?" before WhatsApp.
On your own hosting none of that happens. Quickest free option: Netlify Drop
(https://app.netlify.com/drop): unzip this folder and drag the `coma-website` folder
onto the page. Create a free account to keep the link permanently and rename it
(e.g. coma-qtr.netlify.app). You can connect your own domain later.
