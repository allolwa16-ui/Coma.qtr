/* =====================================================================
   COMA — ORDERING APP
   Products and prices: js/config.js · Website wording: js/i18n.js
   You should not need to edit this file for everyday updates.
   ===================================================================== */
(function () {
  "use strict";

  const CFG = window.COMA_CONFIG;
  const TEXT = window.COMA_TEXT;
  const B = CFG.business;
  const GROUPS = CFG.optionGroups;
  const STORAGE = { cart: "coma.cart.v1", checkout: "coma.checkout.v1", lang: "coma.lang", last: "coma.lastOrder.v1", loyalty: "coma.loyalty.v1" };

  /* ---------------- Helpers ---------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const load = (k, fallback) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; }
  };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
  const pad = (n) => String(n).padStart(2, "0");
  const localDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const round2 = (n) => Math.round(n * 100) / 100;

  /* ---------------- Language ---------------- */
  let lang = load(STORAGE.lang, null);
  if (!TEXT[lang]) lang = TEXT[B.defaultLanguage] ? B.defaultLanguage : "ar";

  // Translate a fixed string: t("cart.title"), t("step", { n: 2 })
  function t(key, vars) {
    let s = (TEXT[lang] && TEXT[lang][key]) ?? (TEXT.en && TEXT.en[key]) ?? key;
    if (vars) Object.keys(vars).forEach((k) => (s = s.split(`{${k}}`).join(vars[k])));
    return s;
  }
  // Pick the right language from a config value ({ar, en} or plain text)
  const L = (v) => (v && typeof v === "object" ? v[lang] ?? v.en ?? v.ar ?? "" : v ?? "");

  const money = (n) => {
    const v = round2(n);
    return `${Number.isInteger(v) ? v : v.toFixed(2)} ${L(B.currency)}`;
  };
  const plusMoney = (n) => `+${money(n)}`;
  const productById = (id) => CFG.products.find((p) => p.id === id);
  const hasPrice = (p) => typeof p.price === "number" && isFinite(p.price);

  const ICONS = {
    cup: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h12v5a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6V8Z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M9 3c0 1.5 1 1.5 1 3M13 3c0 1.5 1 1.5 1 3"/></svg>',
    bottle: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3V2Z"/><path d="M8 12h8"/></svg>',
    leaf: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19 13 11"/></svg>',
  };

  function placeholderHTML(p) {
    return `<div class="img-placeholder ${p.category === "matcha" ? "matcha" : ""}">${p.category === "matcha" ? ICONS.leaf : ICONS.bottle}<span>${esc(t("product.photoSoon"))}</span></div>`;
  }
  function mediaHTML(p) {
    if (p.image) return `<img src="${esc(p.image)}" alt="${esc(L(p.name))}" loading="lazy" data-fallback="${esc(p.id)}" />`;
    return placeholderHTML(p);
  }
  // Swap any broken product image for the placeholder.
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (img.tagName === "IMG" && img.dataset.fallback) {
      const p = productById(img.dataset.fallback);
      if (p) img.outerHTML = placeholderHTML(p);
    }
  }, true);

  /* ---------------- Pricing ---------------- */
  function normaliseOptions(product, opts) {
    const out = {};
    product.options.forEach((gid) => {
      const g = GROUPS[gid];
      if (!g) return;
      if (g.type === "single") out[gid] = opts[gid] || null;
      else if (g.type === "multi") {
        const order = g.choices.map((c) => c.id);
        out[gid] = (opts[gid] || []).filter((id) => order.includes(id)).sort((a, b) => order.indexOf(a) - order.indexOf(b)).slice(0, g.max);
      } else if (g.type === "toggle") out[gid] = !!opts[gid];
    });
    return out;
  }
  const itemKey = (productId, opts) => `${productId}|${JSON.stringify(opts)}`;

  // Price of each chosen option in a multi-choice group (the first `freeCount` are included).
  const multiPrices = (g, chosen) => chosen.map((c, i) => (i < (g.freeCount || 0) ? 0 : c.price));

  // [{label, value, price, items?}] for each option group of a cart line
  function describeOptions(product, opts) {
    const rows = [];
    product.options.forEach((gid) => {
      const g = GROUPS[gid];
      if (!g) return;
      if (g.type === "single") {
        const c = g.choices.find((x) => x.id === opts[gid]);
        rows.push({ label: L(g.label), value: c ? L(c.label) : "—", price: c ? c.price : 0 });
      } else if (g.type === "multi") {
        const chosen = (opts[gid] || []).map((id) => g.choices.find((x) => x.id === id)).filter(Boolean);
        const prices = multiPrices(g, chosen);
        rows.push({ label: L(g.label), value: chosen.length ? chosen.map((c) => L(c.label)).join(lang === "ar" ? "، " : ", ") : t("none"), price: prices.reduce((a, b) => a + b, 0), items: chosen.map((c, i) => ({ label: c.label, price: prices[i] })) });
      } else if (g.type === "toggle") {
        rows.push({ label: L(g.label), value: opts[gid] ? t("yes") : t("no"), price: opts[gid] ? g.price : 0 });
      }
    });
    return rows;
  }
  function extraCharges(product, opts) {
    const out = [];
    product.options.forEach((gid) => {
      const g = GROUPS[gid];
      if (!g) return;
      if (g.type === "single") {
        const c = g.choices.find((x) => x.id === opts[gid]);
        if (c && c.price) out.push({ label: L(c.label), amount: c.price });
      } else if (g.type === "multi") {
        const chosen = (opts[gid] || []).map((id) => g.choices.find((x) => x.id === id)).filter(Boolean);
        const prices = multiPrices(g, chosen);
        chosen.forEach((c, i) => { if (prices[i]) out.push({ label: L(c.label), amount: prices[i] }); });
      } else if (g.type === "toggle" && opts[gid] && g.price) out.push({ label: L(g.label), amount: g.price });
    });
    return out;
  }
  function linePricing(item) {
    const p = productById(item.productId);
    const base = hasPrice(p) ? p.price : 0;
    const extras = extraCharges(p, item.options);
    const extrasTotal = extras.reduce((s, e) => s + e.amount, 0);
    const unit = round2(base + extrasTotal);
    return { product: p, base, basePending: !hasPrice(p), extras, extrasTotal, unit, total: round2(unit * item.qty) };
  }
  function cartTotals() {
    let base = 0, extras = 0, pending = false, count = 0;
    state.cart.forEach((it) => {
      const lp = linePricing(it);
      base += lp.base * it.qty; extras += lp.extrasTotal * it.qty; count += it.qty;
      if (lp.basePending) pending = true;
    });
    return { base: round2(base), extras: round2(extras), total: round2(base + extras), pending, count };
  }

  /* ---------------- State ---------------- */
  const state = {
    cart: load(STORAGE.cart, []).filter((it) => productById(it.productId) && it.qty > 0),
    checkout: Object.assign(
      { fullName: "", phone: "", area: "", areaOther: "", payment: "", timing: "", scheduleDate: "", scheduleTime: "", notes: "", gift: false, giftName: "", giftPhone: "", giftReveal: "show", giftMessage: "" },
      load(STORAGE.checkout, {})
    ),
    sentAwaiting: false,
  };
  const persistCart = () => save(STORAGE.cart, state.cart);
  const persistCheckout = () => save(STORAGE.checkout, state.checkout);

  function addToCart(productId, opts, qty, replaceKey) {
    const product = productById(productId);
    const norm = normaliseOptions(product, opts);
    const key = itemKey(productId, norm);
    let insertAt = state.cart.length;
    if (replaceKey) {
      const idx = state.cart.findIndex((i) => i.key === replaceKey);
      if (idx > -1) { state.cart.splice(idx, 1); insertAt = idx; }
    }
    const existing = state.cart.find((i) => i.key === key);
    if (existing) existing.qty = Math.min(99, existing.qty + qty); // same product + same choices → one line
    else state.cart.splice(insertAt, 0, { key, productId, options: norm, qty });
    persistCart();
    updateCartBadge(true);
  }
  function setQty(key, qty) {
    const it = state.cart.find((i) => i.key === key);
    if (!it) return;
    if (qty < 1) state.cart = state.cart.filter((i) => i.key !== key);
    else it.qty = Math.min(qty, 99);
    persistCart();
    updateCartBadge();
  }
  function removeItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    persistCart();
    updateCartBadge();
  }

  /* ---------------- Mobile WhatsApp handling ---------------- */
  // On phones, open WhatsApp in the same tab so the app launches straight away.
  const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const waTargetAttr = () => (IS_MOBILE ? "" : 'target="_blank" rel="noopener"');

  /* ---------------- Rotating home phrase ---------------- */
  // Pick a random phrase on every visit, never the same one twice in a row.
  const PHRASES = (B.homePhrases || []).filter(Boolean);
  const phraseIndex = (() => {
    if (PHRASES.length < 2) return 0;
    const last = load("coma.phrase", -1);
    let i = Math.floor(Math.random() * (PHRASES.length - 1));
    if (i >= last && last >= 0) i += 1;
    save("coma.phrase", i);
    return i;
  })();

  /* ---------------- Static text & branding ---------------- */
  function applyStaticText() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    $$("[data-t]").forEach((el) => {
      const vars = el.dataset.n ? { n: el.dataset.n } : undefined;
      el.innerHTML = t(el.dataset.t, vars);
    });
    $$("[data-t-ph]").forEach((el) => (el.placeholder = t(el.dataset.tPh)));
    $("[data-asap-note]").textContent = L(B.asapNote);
    $$("[data-phrase]").forEach((el) => { el.textContent = PHRASES.length ? L(PHRASES[phraseIndex]) : ""; el.hidden = !PHRASES.length; });
    $("[data-cart-fab]").setAttribute("aria-label", t("nav.cart"));
    $("[data-lang-toggle]").lang = lang === "ar" ? "en" : "ar";
  }
  function applyBranding() {
    $$("[data-logo]").forEach((img) => {
      img.src = B.logo;
      img.addEventListener("error", () => { img.style.display = "none"; img.closest(".brand")?.classList.add("logo-missing"); }, { once: true });
    });
    $$("[data-instagram]").forEach((a) => { a.href = B.instagramUrl; a.setAttribute("aria-label", `Instagram ${B.instagramHandle}`); });
    $$("[data-instagram-handle]").forEach((el) => (el.textContent = B.instagramHandle));
    $$("[data-whatsapp]").forEach((a) => { a.href = `https://wa.me/${B.whatsappNumber}`; if (IS_MOBILE) a.removeAttribute("target"); });
  }

  /* ---------------- Menu ---------------- */
  /* Loyalty card: counted on the customer's device, per phone number (no server). */
  const LOYALTY_EVERY = 5;
  const phoneKey = (p) => String(p || "").replace(/\D/g, "").slice(-8);
  const loyaltyCount = (p) => (load(STORAGE.loyalty, {})[phoneKey(p)] || 0);
  function bumpLoyalty(p) {
    const all = load(STORAGE.loyalty, {});
    const k = phoneKey(p);
    if (!k) return;
    all[k] = (all[k] || 0) + 1;
    save(STORAGE.loyalty, all);
  }
  // The number of the order being reviewed (or just sent).
  const orderNo = () => loyaltyCount(state.checkout.phone) + (state.sentAwaiting ? 0 : 1);
  const isReward = (n) => n > 0 && n % LOYALTY_EVERY === 0;
  function loyaltyHTML() {
    const n = orderNo();
    const filled = ((n - 1) % LOYALTY_EVERY) + 1;
    const dots = Array.from({ length: LOYALTY_EVERY }, (_, i) => `<span class="stamp ${i < filled ? "on" : ""}">${i === LOYALTY_EVERY - 1 ? "🎁" : ""}</span>`).join("");
    return `
      <div class="card review-section loyalty-card">
        <div class="loyalty-head"><h2>${esc(t("lo.title"))}</h2><div class="stamps">${dots}</div></div>
        <p class="loyalty-note">${esc(isReward(n) ? t("lo.reward") : t("lo.progress"))}</p>
      </div>`;
  }

  function lastOrder() {
    return load(STORAGE.last, []).filter((it) => productById(it.productId) && it.qty > 0);
  }
  function renderReorder() {
    const box = $("[data-reorder]");
    const items = lastOrder();
    box.hidden = !items.length;
    if (!items.length) { box.innerHTML = ""; return; }
    const sep = lang === "ar" ? "، " : ", ";
    box.innerHTML = `
      <div class="reorder-text">
        <span class="reorder-title">${esc(t("re.title"))}</span>
        <span class="reorder-items">${esc(items.map((it) => `${it.qty} × ${L(productById(it.productId).name)}`).join(sep))}</span>
      </div>
      <button type="button" class="btn btn-primary reorder-btn" data-reorder-add>${esc(t("re.btn"))}</button>`;
  }
  function renderMenu() {
    $("[data-cat-tabs]").innerHTML = CFG.categories
      .map((c, i) => `<button class="cat-tab ${i === 0 ? "active" : ""}" role="tab" data-cat="${esc(c.id)}">${esc(L(c.label))}</button>`)
      .join("");
    $("[data-menu]").innerHTML = CFG.categories
      .map((c) => {
        const products = CFG.products.filter((p) => p.category === c.id);
        return `
        <section class="menu-cat" id="cat-${esc(c.id)}" data-cat-section="${esc(c.id)}">
          <h2 class="menu-cat-title">${esc(L(c.label))}</h2>
          <div class="product-grid">${products.map(productCardHTML).join("")}</div>
        </section>`;
      })
      .join("");
    watchCategoryTabs();
  }
  function productCardHTML(p) {
    const notes = (p.tastingNotes || []).map(L).filter(Boolean);
    return `
      <article class="product-card">
        <div class="product-media">
          ${mediaHTML(p)}
          <div class="size-badges">
            <span class="badge">${ICONS.bottle}${esc(L(p.volume))}</span>
            <span class="badge">${ICONS.cup}${esc(L(p.servings))}</span>
          </div>
        </div>
        <div class="product-body">
          <div class="product-top">
            <h3 class="product-name">${esc(L(p.name))}</h3>
            ${hasPrice(p) ? `<span class="price">${money(p.price)}</span>` : `<span class="price-tba">${esc(t("product.priceSoon"))}</span>`}
          </div>
          <p class="product-desc">${esc(L(p.description))}</p>
          ${notes.length ? `<p class="notes-label">${esc(t("product.tasting"))}</p><div class="notes">${notes.map((n) => `<span class="note-chip">${esc(n)}</span>`).join("")}</div>` : ""}
          <button class="btn btn-primary btn-block" data-customise="${esc(p.id)}">${esc(p.options.length > 1 ? t("product.customise") : t("product.add"))}</button>
        </div>
      </article>`;
  }

  /* ---------------- Customisation sheet ---------------- */
  let sheet = null; // {product, opts, qty, editKey, showErrors}

  function openSheet(productId, editKey) {
    const product = productById(productId);
    let opts = {}, qty = 1;
    if (editKey) {
      const it = state.cart.find((i) => i.key === editKey);
      if (!it) return;
      opts = JSON.parse(JSON.stringify(it.options));
      qty = it.qty;
    } else {
      product.options.forEach((gid) => {
        const g = GROUPS[gid];
        if (g.type === "single") opts[gid] = g.default || null;
        if (g.type === "multi") opts[gid] = [];
        if (g.type === "toggle") opts[gid] = false;
      });
    }
    sheet = { product, opts, qty, editKey, showErrors: false };
    renderSheet();
    $("[data-sheet]").hidden = false;
    $("[data-sheet-backdrop]").hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => $(".sheet-close")?.focus(), 50);
  }
  function closeSheet() {
    sheet = null;
    $("[data-sheet]").hidden = true;
    $("[data-sheet-backdrop]").hidden = true;
    document.body.style.overflow = "";
  }

  function groupHTML(gid) {
    const g = GROUPS[gid];
    const { opts, showErrors } = sheet;
    const missing = g.type === "single" && g.required && !opts[gid];
    if (g.type === "toggle") {
      return `
        <div class="opt-group">
          <label class="opt toggle-opt">
            <input type="checkbox" data-group="${gid}" ${opts[gid] ? "checked" : ""} />
            <span class="opt-label"><span><span class="opt-title">${esc(L(g.label))}</span><br><span class="opt-meta">${esc(L(g.hint) || t("opt.optional"))}</span></span></span>
            <span class="opt-price extra">${plusMoney(g.price)}</span>
            <span class="switch" aria-hidden="true"></span>
          </label>
        </div>`;
    }
    const isMulti = g.type === "multi";
    const selected = isMulti ? opts[gid] || [] : [];
    const atMax = isMulti && selected.length >= g.max;
    const free = g.freeCount || 0;
    const meta = isMulti
      ? `${t("opt.multiMeta", { n: selected.length, max: g.max })} · ${free ? t("opt.freeHint", { max: g.max }) : t("opt.multiHint", { max: g.max })}`
      : g.required ? t("opt.required") : t("opt.optional");
    return `
      <div class="opt-group ${showErrors && missing ? "has-error" : ""}" data-group-wrap="${gid}">
        <div class="opt-head"><span class="opt-title">${esc(L(g.label))}</span><span class="opt-meta ${g.required ? "req-tag" : ""}" ${isMulti ? 'aria-live="polite"' : ""}>${esc(meta)}</span></div>
        <div class="opt-list ${g.choices.length >= 4 && !isMulti ? "two-col" : ""}" role="${isMulti ? "group" : "radiogroup"}" aria-label="${esc(L(g.label))}">
          ${g.choices
            .map((c) => {
              const checked = isMulti ? selected.includes(c.id) : opts[gid] === c.id;
              const disabled = isMulti && atMax && !checked;
              // Included (free) while the customer is still within the free allowance.
              const sel = isMulti ? g.choices.filter((x) => selected.includes(x.id)) : [];
              const isFree = isMulti && free && (checked ? sel.findIndex((x) => x.id === c.id) < free : selected.length < free);
              return `
              <label class="opt ${disabled ? "disabled" : ""}">
                <input type="${isMulti ? "checkbox" : "radio"}" name="opt-${gid}" value="${esc(c.id)}" data-group="${gid}" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""} />
                <span class="opt-label"><span class="opt-mark ${isMulti ? "square" : ""}"></span>${esc(L(c.label))}</span>
                <span class="opt-price ${c.price && !isFree ? "extra" : ""}">${isFree ? esc(t("opt.included")) : c.price ? plusMoney(c.price) : isMulti ? "" : esc(t("opt.noExtra"))}</span>
              </label>`;
            })
            .join("")}
        </div>
        ${isMulti && atMax ? `<p class="opt-meta" style="margin:8px 0 0">${esc(t("opt.maxReached", { max: g.max }))}</p>` : ""}
        ${showErrors && missing ? `<p class="opt-error">${esc(t("opt.missing", { label: L(g.label) }))}</p>` : ""}
      </div>`;
  }

  function renderSheet() {
    const { product: p, qty, editKey } = sheet;
    const scrollEl = $(".sheet-scroll");
    const scrollTop = scrollEl ? scrollEl.scrollTop : 0;
    const lp = linePricing({ productId: p.id, options: sheet.opts, qty });
    const plusBase = lp.basePending ? ` ${t("cart.plusBase")}` : "";
    $("[data-sheet-content]").innerHTML = `
      <div class="sheet-head">
        <div class="sheet-thumb">${mediaHTML(p)}</div>
        <div>
          <h2 id="sheetTitle">${esc(L(p.name))}</h2>
          <p>${esc(L(p.volume))} · ${esc(L(p.servings))}</p>
          <p>${hasPrice(p) ? `${esc(t("sheet.basePrice"))} ${money(p.price)}` : esc(t("sheet.basePriceSoon"))}</p>
        </div>
        <button class="sheet-close" type="button" aria-label="${esc(t("sheet.close"))}" data-close-sheet>×</button>
      </div>
      <div class="sheet-scroll">
        ${p.options.map(groupHTML).join("")}
        <div class="qty-row">
          <span class="opt-title">${esc(t("sheet.quantity"))}</span>
          <div class="qty">
            <button type="button" data-sheet-qty="-1" aria-label="${esc(t("cart.dec"))}" ${qty <= 1 ? "disabled" : ""}>−</button>
            <span aria-live="polite">${qty}</span>
            <button type="button" data-sheet-qty="1" aria-label="${esc(t("cart.inc"))}" ${qty >= 99 ? "disabled" : ""}>+</button>
          </div>
        </div>
      </div>
      <div class="sheet-foot">
        <div class="sheet-breakdown">
          <div><span>${esc(t("sheet.basePrice"))}</span><span>${lp.basePending ? esc(t("product.priceSoon")) : money(lp.base)}</span></div>
          ${lp.extras.map((e) => `<div><span>${esc(e.label)}</span><span>${plusMoney(e.amount)}</span></div>`).join("")}
          ${qty > 1 ? `<div><span>${esc(t("sheet.perBottle"))}</span><span>${money(lp.unit)}${esc(plusBase)}</span></div>` : ""}
        </div>
        <button class="btn btn-primary btn-block btn-lg" type="button" data-sheet-submit>
          ${esc(editKey ? t("sheet.update") : t("sheet.add"))} · ${money(lp.total)}${esc(plusBase)}
        </button>
      </div>`;
    const s = $(".sheet-scroll");
    if (s) s.scrollTop = scrollTop;
  }

  function onSheetChange(e) {
    const input = e.target.closest("[data-group]");
    if (!input || !sheet) return;
    const gid = input.dataset.group;
    const g = GROUPS[gid];
    if (g.type === "single") sheet.opts[gid] = input.value;
    else if (g.type === "toggle") sheet.opts[gid] = input.checked;
    else if (g.type === "multi") {
      const set = new Set(sheet.opts[gid] || []);
      if (input.checked) {
        if (set.size >= g.max) { input.checked = false; toast(t("opt.maxToast", { max: g.max })); return; }
        set.add(input.value);
      } else set.delete(input.value);
      sheet.opts[gid] = Array.from(set);
    }
    renderSheet();
    $(`[data-group="${gid}"][value="${CSS.escape(input.value)}"]`)?.focus({ preventScroll: true });
  }

  function submitSheet() {
    const { product: p, opts, qty, editKey } = sheet;
    const missing = p.options.filter((gid) => GROUPS[gid].type === "single" && GROUPS[gid].required && !opts[gid]);
    if (missing.length) {
      sheet.showErrors = true;
      renderSheet();
      $(`[data-group-wrap="${missing[0]}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    addToCart(p.id, opts, qty, editKey);
    closeSheet();
    if (editKey) { toast(t("toast.updated")); renderCart(); }
    else toast(t("toast.added", { name: L(p.name) }));
  }

  /* ---------------- Cart ---------------- */
  function optionSummaryHTML(item) {
    const p = productById(item.productId);
    const rows = [{ label: t("cart.size"), value: `${L(p.volume)} · ${L(p.servings)}` }, ...describeOptions(p, item.options)];
    return `<ul class="opt-summary">${rows
      .map((r) => `<li><span class="k">${esc(r.label)}</span><span>${esc(r.value)}</span></li>`)
      .join("")}</ul>`;
  }
  function priceLinesHTML(lp, qty) {
    return `<div class="price-lines">
      <div><span>${esc(t("sheet.basePrice"))}</span><span>${lp.basePending ? esc(t("product.priceSoon")) : money(lp.base)}</span></div>
      ${lp.extras.map((e) => `<div><span>${esc(e.label)}</span><span>${plusMoney(e.amount)}</span></div>`).join("")}
      <div><span>${esc(t("cart.perBottleX", { n: qty }))}</span><span>${money(lp.unit)}${lp.basePending ? " " + esc(t("cart.plusBase")) : ""}</span></div>
    </div>`;
  }
  function totalsHTML(tt) {
    return `
      <div class="summary-row"><span>${esc(t("cart.baseTotal"))}</span><span>${tt.pending ? (tt.base ? money(tt.base) + " +" : esc(t("product.priceSoon"))) : money(tt.base)}</span></div>
      <div class="summary-row"><span>${esc(t("cart.extras"))}</span><span>${money(tt.extras)}</span></div>
      <div class="summary-row total"><span>${esc(t("cart.total"))}</span><span>${money(tt.total)}</span></div>
      ${tt.pending ? `<p class="pending-note">${esc(t("cart.pending"))}</p>` : ""}`;
  }
  function renderCart() {
    const root = $("[data-cart]");
    if (!state.cart.length) {
      root.innerHTML = `
        <div class="card empty">
          <h2>${esc(t("cart.emptyTitle"))}</h2>
          <p>${esc(t("cart.emptyText"))}</p>
          <a href="#menu" class="btn btn-primary">${esc(t("cart.browse"))}</a>
        </div>`;
      return;
    }
    root.innerHTML = `
      <div class="cart-list">
        ${state.cart
          .map((it) => {
            const lp = linePricing(it);
            return `
            <article class="card cart-item" data-key="${esc(it.key)}">
              <div class="cart-thumb">${mediaHTML(lp.product)}</div>
              <div>
                <div class="cart-item-head">
                  <h3 class="cart-item-name">${esc(L(lp.product.name))}</h3>
                  <span class="cart-line-total">${money(lp.total)}${lp.basePending ? `<br><small class='price-tba'>${esc(t("cart.plusBase"))}</small>` : ""}</span>
                </div>
                ${optionSummaryHTML(it)}
                ${priceLinesHTML(lp, it.qty)}
                <div class="cart-actions">
                  <div class="qty">
                    <button type="button" data-qty="-1" aria-label="${esc(t("cart.dec"))}">−</button>
                    <span>${it.qty}</span>
                    <button type="button" data-qty="1" aria-label="${esc(t("cart.inc"))}" ${it.qty >= 99 ? "disabled" : ""}>+</button>
                  </div>
                  <div class="links">
                    ${lp.product.options.length ? `<button type="button" class="link-btn" data-edit>${esc(t("cart.edit"))}</button>` : ""}
                    <button type="button" class="link-btn" data-remove>${esc(t("cart.remove"))}</button>
                  </div>
                </div>
              </div>
            </article>`;
          })
          .join("")}
      </div>
      <div class="card summary-card">
        ${totalsHTML(cartTotals())}
        <div class="stack-actions">
          <a href="#checkout" class="btn btn-primary btn-lg btn-block">${esc(t("cart.checkout"))}</a>
          <a href="#menu" class="btn btn-ghost btn-block">${esc(t("cart.addMore"))}</a>
        </div>
      </div>`;
  }

  function updateCartBadge(bump) {
    const tt = cartTotals();
    const el = $("[data-cart-count]");
    el.textContent = tt.count;
    el.hidden = tt.count === 0;
    if (bump) {
      const fab = $("[data-cart-fab]");
      fab.classList.remove("bump"); void fab.offsetWidth; fab.classList.add("bump");
    }
    updateCartFab();
  }
  function updateCartFab() {
    $("[data-cart-fab]").hidden = !["home", "menu"].includes(currentView);
  }

  /* ---------------- Checkout ---------------- */
  const form = $("#checkoutForm");
  const OTHER_AREA = "__other";
  const PAYMENTS = (B.paymentMethods || []).filter((p) => p && p.id);
  const areaValue = (a) => (typeof a === "object" ? a.en : a); // stored value stays the same in both languages
  const areaText = (c) => {
    if (c.area === OTHER_AREA) return (c.areaOther || "").trim();
    const a = (B.deliveryAreas || []).find((x) => areaValue(x) === c.area);
    return a ? L(a) : c.area || "";
  };
  const paymentLabel = (c) => L((PAYMENTS.find((p) => p.id === c.payment) || {}).label) || "—";

  function buildFormOptions() {
    const sel = form.elements.area;
    sel.innerHTML =
      `<option value="">${esc(t("co.areaChoose"))}</option>` +
      (B.deliveryAreas || []).map((a) => `<option value="${esc(areaValue(a))}">${esc(L(a))}</option>`).join("") +
      `<option value="${OTHER_AREA}">${esc(t("co.areaOther"))}</option>`;
    $("[data-payment-options]").closest("fieldset").hidden = !PAYMENTS.length;
    $("[data-payment-options]").innerHTML = PAYMENTS.map((p) => `
      <label class="choice-card">
        <input type="radio" name="payment" value="${esc(p.id)}" />
        <span class="choice-card-body"><span class="choice-title">${esc(L(p.label))}</span></span>
      </label>`).join("");
  }
  function fillForm() {
    const c = state.checkout;
    ["fullName", "phone", "area", "areaOther", "notes", "scheduleDate", "scheduleTime"].forEach((n) => (form.elements[n].value = c[n] || ""));
    if (form.elements.area.value !== (c.area || "")) form.elements.area.value = "";
    $$('input[name="timing"]', form).forEach((r) => (r.checked = r.value === c.timing));
    form.elements.gift.checked = !!c.gift;
    form.elements.giftMessage.value = c.giftMessage || "";
    form.elements.giftName.value = c.giftName || "";
    form.elements.giftPhone.value = c.giftPhone || "";
    $$('input[name="giftReveal"]', form).forEach((r) => (r.checked = r.value === (c.giftReveal || "show")));
    syncGiftUI();
    const pm = PAYMENTS.length === 1 ? PAYMENTS[0].id : c.payment;
    $$('input[name="payment"]', form).forEach((r) => (r.checked = r.value === pm));
    c.payment = PAYMENTS.some((p) => p.id === pm) ? pm : "";
    syncAreaUI();
    syncTimingUI();
  }
  function readForm() {
    const c = state.checkout;
    ["fullName", "phone", "area", "areaOther", "notes", "scheduleDate", "scheduleTime"].forEach((n) => (c[n] = form.elements[n].value));
    c.timing = ($('input[name="timing"]:checked', form) || {}).value || "";
    c.gift = form.elements.gift.checked;
    c.giftMessage = c.gift ? form.elements.giftMessage.value : "";
    c.giftName = c.gift ? form.elements.giftName.value : "";
    c.giftPhone = c.gift ? form.elements.giftPhone.value : "";
    c.giftReveal = ($('input[name="giftReveal"]:checked', form) || {}).value || "show";
    c.payment = ($('input[name="payment"]:checked', form) || {}).value || "";
    persistCheckout();
  }
  function syncGiftUI() {
    $("[data-gift-fields]").hidden = !form.elements.gift.checked;
  }
  function syncAreaUI() {
    $("[data-area-other]").hidden = form.elements.area.value !== OTHER_AREA;
  }
  function syncTimingUI() {
    const timing = ($('input[name="timing"]:checked', form) || {}).value;
    $("[data-asap-note]").hidden = timing !== "asap";
    $("[data-schedule-fields]").hidden = timing !== "schedule";
    form.elements.scheduleDate.min = localDateStr(new Date());
  }
  function scheduledDate(c) {
    if (!c.scheduleDate || !c.scheduleTime) return null;
    const [y, m, d] = c.scheduleDate.split("-").map(Number);
    const [hh, mm] = c.scheduleTime.split(":").map(Number);
    const dt = new Date(y, m - 1, d, hh, mm);
    return isNaN(dt) ? null : dt;
  }
  function validateCheckout(c) {
    const errors = {};
    if (c.fullName.trim().length < 2) errors.fullName = t("err.name");
    const digits = c.phone.replace(/\D/g, "");
    if (!c.phone.trim()) errors.phone = t("err.phone");
    else if (!/^[+\d\s()-]+$/.test(c.phone.trim()) || digits.length < 8 || digits.length > 15) errors.phone = t("err.phoneBad");
    if (!c.area) errors.area = t("err.area");
    else if (c.area === OTHER_AREA && (c.areaOther || "").trim().length < 2) errors.area = t("err.areaOther");
    if (!c.timing) errors.timing = t("err.timing");
    else if (c.timing === "schedule") {
      const dt = scheduledDate(c);
      const minTime = new Date(Date.now() + (B.minScheduleLeadMinutes || 0) * 60000);
      if (!c.scheduleDate || !c.scheduleTime) errors.timing = t("err.scheduleBoth");
      else if (!dt) errors.timing = t("err.scheduleBad");
      else if (dt < new Date()) errors.timing = t("err.past");
      else if (dt < minTime) errors.timing = t("err.lead", { n: B.minScheduleLeadMinutes });
    }
    if (PAYMENTS.length && !PAYMENTS.some((p) => p.id === c.payment)) errors.payment = t("err.payment");
    if (c.gift) {
      if ((c.giftName || "").trim().length < 2) errors.giftName = t("err.giftName");
      const gd = (c.giftPhone || "").replace(/\D/g, "");
      if (!/^[+\d\s()-]+$/.test((c.giftPhone || "").trim()) || gd.length < 8 || gd.length > 15) errors.giftPhone = t("err.giftPhone");
    }
    return errors;
  }
  function showErrors(errors, scroll = true) {
    $$("[data-error-for]", form).forEach((el) => {
      const k = el.dataset.errorFor;
      el.textContent = errors[k] || "";
      el.closest(".field")?.classList.toggle("invalid", !!errors[k]);
    });
    const first = Object.keys(errors)[0];
    if (first && scroll) {
      const el = first === "timing" || first === "payment" ? $(`[data-error-for="${first}"]`, form).closest("fieldset") : form.elements[first];
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      if (first !== "timing" && first !== "payment") setTimeout(() => el.focus({ preventScroll: true }), 300);
    }
  }
  function timingText(c, withNote) {
    if (c.timing === "asap") return withNote ? `${t("timing.asap")}\n(${L(B.asapNote)})` : t("timing.asap");
    const dt = scheduledDate(c);
    if (!dt) return "—";
    const locale = lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB";
    const date = dt.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const time = dt.toLocaleTimeString(lang === "ar" ? "ar-QA-u-nu-latn" : "en-US", { hour: "numeric", minute: "2-digit" });
    return t("timing.scheduled", { date, time });
  }

  /* ---------------- Review & WhatsApp ---------------- */
  function buildWhatsAppMessage() {
    // Short on purpose: only what the business needs to prepare and deliver.
    const c = state.checkout;
    const tt = cartTotals();
    const sep = lang === "ar" ? "، " : ", ";
    const out = [`*${t("wa.title")}*`, ""];
    out.push(`${t("wa.name")}: ${c.fullName.trim()}`);
    out.push(`${t("wa.phone")}: ${c.phone.trim()}`);
    out.push(`${t("wa.area")}: ${areaText(c)}`);
    out.push(`${t("wa.timing")}: ${timingText(c, false)}`);
    out.push("", `*${t("wa.items")}*`);
    state.cart.forEach((it) => {
      const lp = linePricing(it);
      out.push(`${it.qty} × ${L(lp.product.name)} – ${money(lp.total)}${lp.basePending ? " +" : ""}`);
      const bits = [];
      describeOptions(lp.product, it.options).forEach((r) => {
        if (r.items) { if (r.items.length) bits.push(r.items.map((x) => L(x.label)).join(sep)); }
        else if (r.value === t("yes")) bits.push(r.label);
        else if (r.value !== t("no")) bits.push(r.value);
      });
      if (bits.length) out.push(`   ${bits.join(" · ")}`);
    });
    out.push("", `*${t("wa.total")}: ${money(tt.total)}${tt.pending ? t("wa.pendingBase") : ""}*`);
    if (c.gift) {
      out.push("", `*${t("wa.gift")}*`);
      out.push(`${t("wa.giftTo")}: ${c.giftName.trim()} – ${c.giftPhone.trim()}`);
      out.push(`${t("wa.giftFrom")}: ${c.giftReveal === "hide" ? t("wa.giftHidden") : t("wa.giftShown")}`);
      if ((c.giftMessage || "").trim()) out.push(`${t("wa.giftMsg")}: ${c.giftMessage.trim()}`);
    }
    if (c.notes.trim()) out.push("", `${t("wa.notes")}: ${c.notes.trim()}`);
    const no = orderNo();
    if (isReward(no)) out.push("", `*${t("wa.reward")}*`);
    if (PAYMENTS.length) out.push(`${t("wa.payment")}: ${paymentLabel(c)}`);
    return out.join("\n");
  }
  // Copy each order to the Google Sheet log (fire-and-forget; WhatsApp never waits on it).
  function logOrder() {
    if (!B.orderLogUrl) return;
    const c = state.checkout;
    const tt = cartTotals();
    const items = state.cart.map((it) => {
      const lp = linePricing(it);
      const opts = describeOptions(lp.product, it.options)
        .map((r) => (r.items ? r.items.map((x) => L(x.label)).join("، ") : r.value === t("no") ? "" : r.value === t("yes") ? r.label : r.value))
        .filter(Boolean).join(" · ");
      return `${it.qty} × ${L(lp.product.name)}${opts ? ` (${opts})` : ""}`;
    }).join("\n");
    const body = JSON.stringify({
      name: c.fullName.trim(), phone: c.phone.trim(), area: areaText(c), timing: timingText(c, false),
      items, total: tt.total, gift: c.gift ? `${c.giftName.trim()} – ${c.giftPhone.trim()}${(c.giftMessage || "").trim() ? ` – ${c.giftMessage.trim()}` : ""}` : "",
      notes: c.notes.trim(), lang,
    });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(B.orderLogUrl, new Blob([body], { type: "text/plain" }))) return;
      fetch(B.orderLogUrl, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain" }, body }).catch(() => {});
    } catch { /* never block the order */ }
  }
  const whatsappUrl = () => `https://wa.me/${B.whatsappNumber}?text=${encodeURIComponent(buildWhatsAppMessage())}`;

  function renderReview() {
    const c = state.checkout;
    const root = $("[data-review]");
    if (state.sentAwaiting) {
      root.innerHTML = `
        <div class="card sent-panel">
          <h2>${esc(t("sent.title"))}</h2>
          <p>${t("sent.text")}</p>
          <div class="stack-actions">
            <a class="btn btn-whatsapp btn-lg btn-block" href="${esc(whatsappUrl())}" ${waTargetAttr()} data-wa-confirm>${esc(t("sent.again"))}</a>
            <button class="btn btn-primary btn-block" type="button" data-start-new>${esc(t("sent.new"))}</button>
            <button class="btn btn-ghost btn-block" type="button" data-back-edit>${esc(t("sent.back"))}</button>
          </div>
        </div>`;
      return;
    }
    root.innerHTML = `
      <div class="card review-section">
        <div class="review-section-head"><h2>${esc(t("rv.customer"))}</h2><a href="#checkout" class="link-btn">${esc(t("rv.edit"))}</a></div>
        <dl class="kv">
          <dt>${esc(t("rv.name"))}</dt><dd>${esc(c.fullName)}</dd>
          <dt>${esc(t("rv.phone"))}</dt><dd dir="ltr" class="ltr-val">${esc(c.phone)}</dd>
          <dt>${esc(t("rv.area"))}</dt><dd>${esc(areaText(c))}</dd>
          <dt>${esc(t("rv.timing"))}</dt><dd>${esc(timingText(c, true))}</dd>
          ${PAYMENTS.length ? `<dt>${esc(t("rv.payment"))}</dt><dd>${esc(paymentLabel(c))}</dd>` : ""}
        </dl>
      </div>

      <div class="card review-section">
        <div class="review-section-head"><h2>${esc(t("rv.order"))}</h2><a href="#cart" class="link-btn">${esc(t("rv.edit"))}</a></div>
        ${state.cart
          .map((it) => {
            const lp = linePricing(it);
            return `
            <div class="review-item">
              <div class="cart-item-head">
                <h3 class="cart-item-name">${esc(L(lp.product.name))} <span class="opt-meta">× ${it.qty}</span></h3>
                <span class="cart-line-total">${money(lp.total)}${lp.basePending ? " +" : ""}</span>
              </div>
              ${optionSummaryHTML(it)}
              ${priceLinesHTML(lp, it.qty)}
            </div>`;
          })
          .join("")}
      </div>

      <div class="card review-section">
        <div class="review-section-head"><h2>${esc(t("rv.notes"))}</h2><a href="#checkout" class="link-btn">${esc(t("rv.edit"))}</a></div>
        ${c.gift ? `<p class="notes-box"><strong>${esc(t("rv.gift"))}</strong><br>${esc(t("wa.giftTo"))}: ${esc(c.giftName.trim())} – <span dir="ltr">${esc(c.giftPhone.trim())}</span><br>${esc(t("wa.giftFrom"))}: ${esc(c.giftReveal === "hide" ? t("wa.giftHidden") : t("wa.giftShown"))}${(c.giftMessage || "").trim() ? `<br>${esc(c.giftMessage.trim())}` : ""}</p>` : ""}
        <p class="notes-box">${c.notes.trim() ? esc(c.notes.trim()) : `<em>${esc(t("rv.noNotes"))}</em>`}</p>
      </div>

      ${loyaltyHTML()}

      <div class="card review-section summary-card">
        <div class="review-section-head"><h2>${esc(t("rv.prices"))}</h2></div>
        ${totalsHTML(cartTotals())}
        <div class="stack-actions">
          <a class="btn btn-whatsapp btn-lg btn-block" href="${esc(whatsappUrl())}" ${waTargetAttr()} data-wa-confirm>
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19l-4 1Z"/></svg>
            ${esc(t("rv.confirm"))}
          </a>
          <a href="#cart" class="btn btn-ghost btn-block">${esc(t("rv.backEdit"))}</a>
        </div>
        <p class="disclaimer">${t("rv.disclaimer")}</p>
      </div>`;
  }

  /* ---------------- Router ---------------- */
  let currentView = "home";
  function route() {
    const view = (location.hash.replace(/^#/, "") || "home").split("/")[0];
    let target = ["home", "menu", "cart", "checkout", "review"].includes(view) ? view : "home";

    if ((target === "checkout" || target === "review") && !state.cart.length) { location.replace("#cart"); return; }
    if (target === "review" && Object.keys(validateCheckout(state.checkout)).length) { location.replace("#checkout"); return; }
    if (target !== "review") state.sentAwaiting = false;

    if (target !== currentView) {
      $$("[data-view]").forEach((v) => (v.hidden = v.dataset.view !== target));
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    currentView = target;
    document.body.dataset.page = target;
    document.documentElement.dataset.page = target;

    if (target === "menu") renderReorder();
    if (target === "cart") renderCart();
    if (target === "checkout") { fillForm(); showErrors({}, false); }
    if (target === "review") renderReview();
    updateCartFab();
    observeReveals();
  }

  // Re-render everything after a language switch (keeps cart, form and scroll position).
  function setLanguage(next) {
    if (!TEXT[next] || next === lang) return;
    const y = window.scrollY;
    if (currentView === "checkout") readForm();
    lang = next;
    save(STORAGE.lang, lang);
    applyStaticText();
    buildFormOptions();
    renderMenu(); renderReorder();
    if (sheet) renderSheet();
    if (currentView === "cart") renderCart();
    if (currentView === "checkout") { fillForm(); showErrors({}, false); }
    if (currentView === "review") renderReview();
    window.scrollTo({ top: y, behavior: "auto" });
  }

  /* ---------------- UI niceties ---------------- */
  let toastTimer;
  function toast(msg) {
    const el = $("[data-toast]");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }
  let revealObserver;
  function observeReveals() {
    const els = $$(".reveal:not(.in)");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    revealObserver = revealObserver || new IntersectionObserver((entries) => {
      entries.forEach((en, i) => {
        if (en.isIntersecting) { setTimeout(() => en.target.classList.add("in"), i * 90); revealObserver.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    els.forEach((e) => revealObserver.observe(e));
  }
  let tabObserver;
  function watchCategoryTabs() {
    if (!("IntersectionObserver" in window)) return;
    if (tabObserver) tabObserver.disconnect();
    tabObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) $$(".cat-tab").forEach((b) => b.classList.toggle("active", b.dataset.cat === en.target.dataset.catSection));
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    $$("[data-cat-section]").forEach((s) => tabObserver.observe(s));
  }

  // Clear a field's error as soon as the customer fixes it.
  function clearFixedError(e) {
    const name = e.target.name || "";
    const key = name === "timing" || name.startsWith("schedule") ? "timing" : name === "areaOther" ? "area" : name;
    const el = $(`[data-error-for="${key}"]`, form);
    if (el && el.textContent) {
      const errs = validateCheckout(state.checkout);
      el.textContent = errs[key] || "";
      el.closest(".field")?.classList.toggle("invalid", !!errs[key]);
    }
  }

  /* ---------------- Events ---------------- */
  function bindEvents() {
    window.addEventListener("hashchange", route);
    window.addEventListener("scroll", () => $("#siteHeader").classList.toggle("scrolled", window.scrollY > 8), { passive: true });
    $("[data-lang-toggle]").addEventListener("click", () => setLanguage(lang === "ar" ? "en" : "ar"));

    // Menu
    $("[data-menu]").addEventListener("click", (e) => {
      const b = e.target.closest("[data-customise]");
      if (b) openSheet(b.dataset.customise);
    });
    $("[data-cat-tabs]").addEventListener("click", (e) => {
      const b = e.target.closest("[data-cat]");
      if (b) $(`#cat-${CSS.escape(b.dataset.cat)}`).scrollIntoView({ behavior: "smooth" });
    });

    // Sheet
    const sheetEl = $("[data-sheet]");
    sheetEl.addEventListener("change", onSheetChange);
    sheetEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-close-sheet]")) closeSheet();
      const q = e.target.closest("[data-sheet-qty]");
      if (q && sheet) { sheet.qty = Math.max(1, Math.min(99, sheet.qty + Number(q.dataset.sheetQty))); renderSheet(); }
      if (e.target.closest("[data-sheet-submit]")) submitSheet();
    });
    $("[data-sheet-backdrop]").addEventListener("click", closeSheet);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && sheet) closeSheet(); });

    // Cart
    $("[data-cart]").addEventListener("click", (e) => {
      const row = e.target.closest("[data-key]");
      if (!row) return;
      const key = row.dataset.key;
      const it = state.cart.find((i) => i.key === key);
      if (!it) return;
      const q = e.target.closest("[data-qty]");
      if (q) {
        const next = it.qty + Number(q.dataset.qty);
        if (next < 1) { removeItem(key); toast(t("toast.removed")); }
        else setQty(key, next);
        renderCart();
      }
      if (e.target.closest("[data-remove]")) { removeItem(key); toast(t("toast.removed")); renderCart(); }
      if (e.target.closest("[data-edit]")) openSheet(it.productId, key);
    });

    // Checkout form
    form.addEventListener("input", (e) => { readForm(); clearFixedError(e); });
    form.addEventListener("change", (e) => {
      readForm();
      clearFixedError(e);
      if (e.target.name === "timing") syncTimingUI();
      if (e.target.name === "gift") { syncGiftUI(); if (e.target.checked) form.elements.giftName.focus(); }
      if (e.target.name === "area") { syncAreaUI(); if (e.target.value === OTHER_AREA) form.elements.areaOther.focus(); }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      readForm();
      const errors = validateCheckout(state.checkout);
      showErrors(errors);
      if (Object.keys(errors).length) { toast(t("toast.fix")); return; }
      location.hash = "#review";
    });

    // Order again
    $("[data-reorder]").addEventListener("click", (e) => {
      if (!e.target.closest("[data-reorder-add]")) return;
      lastOrder().forEach((it) => addToCart(it.productId, it.options, it.qty));
      updateCartBadge();
      toast(t("toast.reordered"));
    });

    // Review / WhatsApp
    $("[data-review]").addEventListener("click", (e) => {
      const wa = e.target.closest("[data-wa-confirm]");
      if (wa) {
        // Re-check details (e.g. a scheduled time may have passed while the page was open).
        const errors = validateCheckout(state.checkout);
        if (!state.cart.length || Object.keys(errors).length) {
          e.preventDefault();
          toast(t("toast.review"));
          location.hash = "#checkout";
          setTimeout(() => showErrors(errors), 50);
          return;
        }
        wa.href = whatsappUrl();
        if (!state.sentAwaiting) { logOrder(); bumpLoyalty(state.checkout.phone); }
        save(STORAGE.last, state.cart.map((it) => ({ productId: it.productId, options: it.options, qty: it.qty })));
        state.sentAwaiting = true; // shown when the customer comes back from WhatsApp
        setTimeout(() => { renderReview(); window.scrollTo({ top: 0 }); }, 400);
      }
      if (e.target.closest("[data-start-new]")) {
        state.cart = []; persistCart();
        Object.assign(state.checkout, { notes: "", timing: "", scheduleDate: "", scheduleTime: "", gift: false, giftName: "", giftPhone: "", giftReveal: "show", giftMessage: "" });
        persistCheckout();
        state.sentAwaiting = false;
        updateCartBadge();
        toast(t("toast.thanks"));
        location.hash = "#home";
      }
      if (e.target.closest("[data-back-edit]")) { state.sentAwaiting = false; location.hash = "#cart"; }
    });

    // Keep tabs in sync if the cart changes in another tab.
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE.cart) { state.cart = load(STORAGE.cart, []); updateCartBadge(); if (currentView === "cart") renderCart(); }
    });
  }

  /* ---------------- Init ---------------- */
  applyStaticText();
  applyBranding();
  buildFormOptions();
  renderMenu();
  bindEvents();
  updateCartBadge();
  route();
  window.COMA = { state, cartTotals, buildWhatsAppMessage, whatsappUrl, setLanguage };
})();
