/* =====================================================================
   COMA — ORDERING APP
   Product data and prices live in js/config.js. You should not need to
   edit this file to update products, prices, images or contact details.
   ===================================================================== */
(function () {
  "use strict";

  const CFG = window.COMA_CONFIG;
  const B = CFG.business;
  const GROUPS = CFG.optionGroups;
  const STORAGE = { cart: "coma.cart.v1", checkout: "coma.checkout.v1" };

  /* ---------------- Helpers ---------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const round2 = (n) => Math.round(n * 100) / 100;
  const money = (n) => {
    const v = round2(n);
    return `${Number.isInteger(v) ? v : v.toFixed(2)} ${B.currency}`;
  };
  const plusMoney = (n) => `+${money(n)}`;
  const productById = (id) => CFG.products.find((p) => p.id === id);
  const hasPrice = (p) => typeof p.price === "number" && isFinite(p.price);
  const load = (k, fallback) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; }
  };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full / private mode */ } };
  const pad = (n) => String(n).padStart(2, "0");
  const localDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  const ICONS = {
    cup: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h12v5a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6V8Z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M9 3c0 1.5 1 1.5 1 3M13 3c0 1.5 1 1.5 1 3"/></svg>',
    bottle: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3V2Z"/><path d="M8 12h8"/></svg>',
    leaf: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19 13 11"/></svg>',
  };

  function mediaHTML(p, cls = "") {
    if (p.image) {
      return `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" class="${cls}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'img-placeholder${p.category === "matcha" ? " matcha" : ""}',innerHTML:'<span>Photo coming soon</span>'}))" />`;
    }
    return `<div class="img-placeholder ${p.category === "matcha" ? "matcha" : ""}">${p.category === "matcha" ? ICONS.leaf : ICONS.bottle}<span>Photo coming soon</span></div>`;
  }

  /* ---------------- Pricing ---------------- */
  // Normalise an option selection so identical customisations compare equal.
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

  // Returns [{group, label, value, price}] describing each selection, in display order.
  function describeOptions(product, opts) {
    const rows = [];
    product.options.forEach((gid) => {
      const g = GROUPS[gid];
      if (!g) return;
      if (g.type === "single") {
        const c = g.choices.find((x) => x.id === opts[gid]);
        rows.push({ group: gid, label: g.label, value: c ? c.label : "—", price: c ? c.price : 0 });
      } else if (g.type === "multi") {
        const chosen = (opts[gid] || []).map((id) => g.choices.find((x) => x.id === id)).filter(Boolean);
        rows.push({ group: gid, label: g.label, value: chosen.length ? chosen.map((c) => c.label).join(", ") : "None", price: chosen.reduce((s, c) => s + c.price, 0), items: chosen });
      } else if (g.type === "toggle") {
        rows.push({ group: gid, label: g.label, value: opts[gid] ? "Yes" : "No", price: opts[gid] ? g.price : 0 });
      }
    });
    return rows;
  }
  // Each individual extra charge, e.g. [{label:"Oat Milk", amount:5}, {label:"Caramel Foam", amount:25}]
  function extraCharges(product, opts) {
    const out = [];
    product.options.forEach((gid) => {
      const g = GROUPS[gid];
      if (!g) return;
      if (g.type === "single") {
        const c = g.choices.find((x) => x.id === opts[gid]);
        if (c && c.price) out.push({ label: c.label, amount: c.price });
      } else if (g.type === "multi") {
        (opts[gid] || []).forEach((id) => { const c = g.choices.find((x) => x.id === id); if (c && c.price) out.push({ label: c.label, amount: c.price }); });
      } else if (g.type === "toggle" && opts[gid] && g.price) out.push({ label: g.label, amount: g.price });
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
    checkout: load(STORAGE.checkout, { fullName: "", phone: "", area: "", areaOther: "", payment: "", timing: "", scheduleDate: "", scheduleTime: "", notes: "" }),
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
    if (existing) existing.qty += qty; // same product + same customisation → merge
    else state.cart.splice(insertAt, 0, { key, productId, options: norm, qty });
    persistCart();
    updateCartBadges(true);
  }
  function setQty(key, qty) {
    const it = state.cart.find((i) => i.key === key);
    if (!it) return;
    if (qty < 1) state.cart = state.cart.filter((i) => i.key !== key);
    else it.qty = Math.min(qty, 99);
    persistCart();
    updateCartBadges();
  }
  function removeItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    persistCart();
    updateCartBadges();
  }

  /* ---------------- Static branding ---------------- */
  function applyBranding() {
    $$("[data-logo]").forEach((img) => {
      img.src = B.logo;
      img.addEventListener("error", () => { img.style.display = "none"; img.closest(".brand")?.classList.add("logo-missing"); }, { once: true });
    });
    $$("[data-business-name]").forEach((el) => (el.textContent = B.name));
    $$("[data-tagline]").forEach((el) => (el.textContent = B.tagline));
    $$("[data-welcome-title]").forEach((el) => (el.textContent = B.welcomeTitle));
    $$("[data-welcome-message]").forEach((el) => (el.textContent = B.welcomeMessage));
    $$("[data-brand-message]").forEach((el) => (el.textContent = B.brandMessage));
    $$("[data-instagram]").forEach((a) => { a.href = B.instagramUrl; a.setAttribute("aria-label", `Instagram ${B.instagramHandle}`); });
    $$("[data-instagram-handle]").forEach((el) => (el.textContent = B.instagramHandle));
    $$("[data-whatsapp]").forEach((a) => { a.href = `https://wa.me/${B.whatsappNumber}`; if (IS_MOBILE) a.removeAttribute("target"); });
    $$("[data-currency]").forEach((el) => (el.textContent = `${B.currency} / ${B.currencyArabic}`));
    $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
    $("[data-asap-note]").textContent = B.asapNote;
    if (B.heroImage) {
      const m = $("[data-hero-media]");
      m.style.backgroundImage = `url("${B.heroImage}")`;
      m.classList.add("has-image");
    }
  }

  /* ---------------- Menu ---------------- */
  function renderMenu() {
    $("[data-cat-tabs]").innerHTML = CFG.categories
      .map((c, i) => `<button class="cat-tab ${i === 0 ? "active" : ""}" role="tab" data-cat="${esc(c.id)}">${esc(c.label)}</button>`)
      .join("");
    $("[data-menu]").innerHTML = CFG.categories
      .map((c) => {
        const products = CFG.products.filter((p) => p.category === c.id);
        return `
        <section class="menu-cat" id="cat-${esc(c.id)}" data-cat-section="${esc(c.id)}">
          <div class="menu-cat-head"><h2>${esc(c.label)}</h2><p>${esc(c.subtitle || "")}</p></div>
          <div class="product-grid">${products.map(productCardHTML).join("")}</div>
        </section>`;
      })
      .join("");
  }
  function productCardHTML(p) {
    const notes = (p.tastingNotes || []).filter(Boolean);
    return `
      <article class="product-card">
        <div class="product-media">
          ${mediaHTML(p)}
          <div class="size-badges">
            <span class="badge">${ICONS.bottle}Volume: ${esc(p.volume)}</span>
            <span class="badge">${ICONS.cup}${esc(p.servings)}</span>
          </div>
        </div>
        <div class="product-body">
          <div class="product-top">
            <h3 class="product-name">${esc(p.name)}</h3>
            ${hasPrice(p) ? `<span class="price">${money(p.price)}</span>` : `<span class="price-tba">Price coming soon</span>`}
          </div>
          <p class="product-desc">${esc(p.description)}</p>
          ${notes.length ? `<p class="notes-label">Tasting Notes</p><div class="notes">${notes.map((n) => `<span class="note-chip">${esc(n)}</span>`).join("")}</div>` : ""}
          <button class="btn btn-primary btn-block" data-customise="${esc(p.id)}">${p.options.length > 1 ? "Customise & Add" : "Add to Cart"}</button>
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
            <span class="opt-label"><span><span class="opt-title">${esc(g.label)}</span><br><span class="opt-meta">${esc(g.hint || "Optional")}</span></span></span>
            <span class="opt-price extra">${plusMoney(g.price)}</span>
            <span class="switch" aria-hidden="true"></span>
          </label>
        </div>`;
    }
    const isMulti = g.type === "multi";
    const selected = isMulti ? opts[gid] || [] : [];
    const atMax = isMulti && selected.length >= g.max;
    const meta = isMulti
      ? `${selected.length} of ${g.max} selected · ${esc(g.hint || "")}`
      : g.required ? "Required · choose one" : "Optional";
    return `
      <div class="opt-group ${showErrors && missing ? "has-error" : ""}" data-group-wrap="${gid}">
        <div class="opt-head"><span class="opt-title">${esc(g.label)}</span><span class="opt-meta ${g.required ? "req-tag" : ""}" ${isMulti ? 'aria-live="polite"' : ""}>${meta}</span></div>
        <div class="opt-list ${g.choices.length >= 4 && !isMulti ? "two-col" : ""}" role="${isMulti ? "group" : "radiogroup"}" aria-label="${esc(g.label)}">
          ${g.choices
            .map((c) => {
              const checked = isMulti ? selected.includes(c.id) : opts[gid] === c.id;
              const disabled = isMulti && atMax && !checked;
              return `
              <label class="opt ${disabled ? "disabled" : ""}">
                <input type="${isMulti ? "checkbox" : "radio"}" name="opt-${gid}" value="${esc(c.id)}" data-group="${gid}" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""} />
                <span class="opt-label"><span class="opt-mark ${isMulti ? "square" : ""}"></span>${esc(c.label)}</span>
                <span class="opt-price ${c.price ? "extra" : ""}">${c.price ? plusMoney(c.price) : isMulti ? "" : "No extra charge"}</span>
              </label>`;
            })
            .join("")}
        </div>
        ${isMulti && atMax ? `<p class="opt-meta" style="margin:8px 0 0">Maximum of ${g.max} reached — untick one to change.</p>` : ""}
        ${showErrors && missing ? `<p class="opt-error">Please choose a ${esc(g.label.toLowerCase())}.</p>` : ""}
      </div>`;
  }

  function renderSheet() {
    const { product: p, qty, editKey } = sheet;
    const scrollEl = $(".sheet-scroll");
    const scrollTop = scrollEl ? scrollEl.scrollTop : 0;
    const lp = linePricing({ productId: p.id, options: sheet.opts, qty });
    $("[data-sheet-content]").innerHTML = `
      <div class="sheet-head">
        <div class="sheet-thumb">${mediaHTML(p)}</div>
        <div>
          <h2 id="sheetTitle">${esc(p.name)}</h2>
          <p>${esc(p.volume)} · ${esc(p.servings)}</p>
          <p>${hasPrice(p) ? `Base price ${money(p.price)}` : "Base price coming soon"}</p>
        </div>
        <button class="sheet-close" type="button" aria-label="Close" data-close-sheet>×</button>
      </div>
      <div class="sheet-scroll">
        ${p.options.map(groupHTML).join("")}
        <div class="qty-row">
          <span class="opt-title">Quantity</span>
          <div class="qty">
            <button type="button" data-sheet-qty="-1" aria-label="Decrease quantity" ${qty <= 1 ? "disabled" : ""}>−</button>
            <span aria-live="polite">${qty}</span>
            <button type="button" data-sheet-qty="1" aria-label="Increase quantity" ${qty >= 99 ? "disabled" : ""}>+</button>
          </div>
        </div>
      </div>
      <div class="sheet-foot">
        <div class="sheet-breakdown">
          <div><span>Base price</span><span>${lp.basePending ? "Coming soon" : money(lp.base)}</span></div>
          ${lp.extras.map((e) => `<div><span>${esc(e.label)}</span><span>${plusMoney(e.amount)}</span></div>`).join("")}
          ${qty > 1 ? `<div><span>Per bottle</span><span>${money(lp.unit)}${lp.basePending ? " + base" : ""}</span></div>` : ""}
        </div>
        <button class="btn btn-primary btn-block btn-lg" type="button" data-sheet-submit>
          ${editKey ? "Update Item" : "Add to Cart"} · ${money(lp.total)}${lp.basePending ? " + base" : ""}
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
        if (set.size >= g.max) { input.checked = false; toast(`You can choose up to ${g.max} ${g.label.toLowerCase()} options.`); return; }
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
    if (editKey) { toast("Item updated"); renderCart(); }
    else toast(`${p.name} added to your cart`);
  }

  /* ---------------- Cart ---------------- */
  function optionSummaryHTML(item) {
    const p = productById(item.productId);
    const rows = [{ label: "Size", value: `${p.volume} · ${p.servings}`, price: 0 }, ...describeOptions(p, item.options)];
    return `<ul class="opt-summary">${rows
      .map((r) => `<li><span class="k">${esc(r.label)}</span><span>${esc(r.value)}</span></li>`)
      .join("")}</ul>`;
  }
  function priceLinesHTML(lp, qty) {
    return `<div class="price-lines">
      <div><span>Base price</span><span>${lp.basePending ? "Coming soon" : money(lp.base)}</span></div>
      ${lp.extras.map((e) => `<div><span>${esc(e.label)}</span><span>${plusMoney(e.amount)}</span></div>`).join("")}
      <div><span>Price per bottle × ${qty}</span><span>${money(lp.unit)}${lp.basePending ? " + base" : ""}</span></div>
    </div>`;
  }
  function totalsHTML(t) {
    return `
      <div class="summary-row"><span>Products (base prices)</span><span>${t.pending ? (t.base ? money(t.base) + " + pending" : "Coming soon") : money(t.base)}</span></div>
      <div class="summary-row"><span>Additional charges</span><span>${money(t.extras)}</span></div>
      <div class="summary-row total"><span>Total</span><span>${money(t.total)}</span></div>
      ${t.pending ? `<p class="pending-note">Some base prices have not been set yet, so the total shows add-ons only.</p>` : ""}`;
  }
  function renderCart() {
    const root = $("[data-cart]");
    if (!state.cart.length) {
      root.innerHTML = `
        <div class="card empty">
          <h2>Your cart is empty</h2>
          <p>Explore our coffee and matcha, crafted by the litre.</p>
          <a href="#menu" class="btn btn-primary">Browse the Menu</a>
        </div>`;
      return;
    }
    const t = cartTotals();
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
                  <h3 class="cart-item-name">${esc(lp.product.name)}</h3>
                  <span class="cart-line-total">${money(lp.total)}${lp.basePending ? "<br><small class='price-tba'>+ base price</small>" : ""}</span>
                </div>
                ${optionSummaryHTML(it)}
                ${priceLinesHTML(lp, it.qty)}
                <div class="cart-actions">
                  <div class="qty">
                    <button type="button" data-qty="-1" aria-label="Decrease quantity">−</button>
                    <span>${it.qty}</span>
                    <button type="button" data-qty="1" aria-label="Increase quantity" ${it.qty >= 99 ? "disabled" : ""}>+</button>
                  </div>
                  <div class="links">
                    ${lp.product.options.length ? `<button type="button" class="link-btn" data-edit>Edit</button>` : ""}
                    <button type="button" class="link-btn" data-remove>Remove</button>
                  </div>
                </div>
              </div>
            </article>`;
          })
          .join("")}
      </div>
      <div class="card summary-card">
        ${totalsHTML(t)}
        <div class="stack-actions">
          <a href="#checkout" class="btn btn-primary btn-lg btn-block">Continue to Checkout</a>
          <a href="#menu" class="btn btn-ghost btn-block">+ Add More Products</a>
        </div>
      </div>`;
  }

  function updateCartBadges(bump) {
    const t = cartTotals();
    $$("[data-cart-count]").forEach((el) => {
      el.textContent = t.count;
      el.hidden = t.count === 0;
      if (bump) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
    });
    $("[data-cart-bar-count]").textContent = t.count;
    $("[data-cart-bar-total]").textContent = money(t.total) + (t.pending ? " + base" : "");
    updateCartBar();
  }
  function updateCartBar() {
    const show = state.cart.length > 0 && ["home", "menu"].includes(currentView);
    $("[data-cart-bar]").hidden = !show;
    document.body.classList.toggle("has-cart-bar", show);
  }

  /* ---------------- Checkout ---------------- */
  const form = $("#checkoutForm");

  function fillForm() {
    const c = state.checkout;
    ["fullName", "phone", "area", "areaOther", "notes", "scheduleDate", "scheduleTime"].forEach((n) => (form.elements[n].value = c[n] || ""));
    if (form.elements.area.value !== (c.area || "")) form.elements.area.value = "";
    syncAreaUI();
    $$('input[name="timing"]', form).forEach((r) => (r.checked = r.value === c.timing));
    const pm = PAYMENTS.length === 1 ? PAYMENTS[0].id : c.payment;
    $$('input[name="payment"]', form).forEach((r) => (r.checked = r.value === pm));
    c.payment = PAYMENTS.some((p) => p.id === pm) ? pm : "";
    form.elements.scheduleDate.min = localDateStr(new Date());
    syncTimingUI();
  }
  function readForm() {
    const c = state.checkout;
    ["fullName", "phone", "area", "areaOther", "notes", "scheduleDate", "scheduleTime"].forEach((n) => (c[n] = form.elements[n].value));
    c.timing = ($('input[name="timing"]:checked', form) || {}).value || "";
    c.payment = ($('input[name="payment"]:checked', form) || {}).value || "";
    persistCheckout();
  }
  const PAYMENTS = (B.paymentMethods || []).filter((p) => p && p.id);
  const paymentLabel = (c) => (PAYMENTS.find((p) => p.id === c.payment) || {}).label || "—";
  function buildPaymentOptions() {
    $("[data-payment-options]").closest("fieldset").hidden = !PAYMENTS.length;
    $("[data-payment-options]").innerHTML = PAYMENTS.map((p) => `
      <label class="choice-card">
        <input type="radio" name="payment" value="${esc(p.id)}" />
        <span class="choice-card-body">
          <span class="choice-title">${esc(p.label)}</span>
          ${p.note ? `<span class="choice-note">${esc(p.note)}</span>` : ""}
        </span>
      </label>`).join("");
  }
  const OTHER_AREA = "__other";
  const areaText = (c) => (c.area === OTHER_AREA ? (c.areaOther || "").trim() : c.area || "");
  function buildAreaOptions() {
    const sel = form.elements.area;
    sel.insertAdjacentHTML("beforeend", (B.deliveryAreas || []).map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join("") + `<option value="${OTHER_AREA}">Other (type your area)</option>`);
  }
  function syncAreaUI() {
    const other = form.elements.area.value === OTHER_AREA;
    $("[data-area-other]").hidden = !other;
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
    if (c.fullName.trim().length < 2) errors.fullName = "Please enter your full name.";
    const digits = c.phone.replace(/\D/g, "");
    if (!c.phone.trim()) errors.phone = "Please enter your phone number.";
    else if (!/^[+\d\s()-]+$/.test(c.phone.trim()) || digits.length < 8 || digits.length > 15)
      errors.phone = "Please enter a valid phone number, e.g. 5555 5555.";
    if (!c.area) errors.area = "Please choose your delivery area.";
    else if (c.area === OTHER_AREA && (c.areaOther || "").trim().length < 2) errors.area = "Please type your area.";
    if (PAYMENTS.length && !PAYMENTS.some((p) => p.id === c.payment)) errors.payment = "Please choose a payment method.";
    if (!c.timing) errors.timing = "Please choose when you would like your order.";
    else if (c.timing === "schedule") {
      const dt = scheduledDate(c);
      const minTime = new Date(Date.now() + (B.minScheduleLeadMinutes || 0) * 60000);
      if (!c.scheduleDate || !c.scheduleTime) errors.timing = "Please choose both a date and a time for your scheduled order.";
      else if (!dt) errors.timing = "Please choose a valid date and time.";
      else if (dt < new Date()) errors.timing = "That date and time has already passed. Please choose a future time.";
      else if (dt < minTime) errors.timing = `Please choose a time at least ${B.minScheduleLeadMinutes} minutes from now so we can prepare your order.`;
    }
    return errors;
  }
  function showErrors(errors) {
    $$("[data-error-for]", form).forEach((el) => {
      const k = el.dataset.errorFor;
      el.textContent = errors[k] || "";
      el.closest(".field")?.classList.toggle("invalid", !!errors[k]);
    });
    const first = Object.keys(errors)[0];
    if (first) {
      const el = first === "timing" || first === "payment" ? $(`[data-error-for="${first}"]`, form).closest("fieldset") : form.elements[first];
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      if (first !== "timing" && first !== "payment") setTimeout(() => el.focus({ preventScroll: true }), 300);
    }
  }
  function timingText(c, long) {
    if (c.timing === "asap") return long ? `As Soon As Possible\n(${B.asapNote})` : "As Soon As Possible";
    const dt = scheduledDate(c);
    if (!dt) return "—";
    const date = dt.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const time = dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    return `Scheduled: ${date} at ${time}`;
  }

  /* ---------------- Review & WhatsApp ---------------- */
  function buildWhatsAppMessage() {
    const c = state.checkout;
    const t = cartTotals();
    const L = [];
    const line = "━━━━━━━━━━━━━━━";
    L.push(`*NEW ORDER — ${B.name.toUpperCase()}*`);
    L.push(line, "");
    L.push("*CUSTOMER DETAILS*");
    L.push(`Name: ${c.fullName.trim()}`);
    L.push(`Phone: ${c.phone.trim()}`);
    L.push(`Area: ${areaText(c)}`);
    L.push(`Timing: ${timingText(c, false)}`);
    if (c.timing === "asap") L.push(`_(${B.asapNote})_`);
    L.push("", line, "");
    L.push("*ORDER ITEMS*");
    state.cart.forEach((it, i) => {
      const lp = linePricing(it);
      const p = lp.product;
      const cat = CFG.categories.find((x) => x.id === p.category);
      L.push("");
      L.push(`*${i + 1}. ${p.name}* × ${it.qty}`);
      L.push(`   • Category: ${cat ? cat.label : p.category}`);
      L.push(`   • Size: ${p.volume} (${p.servings})`);
      describeOptions(p, it.options).forEach((r) => {
        let v = r.value;
        if (r.items) v = r.items.length ? r.items.map((x) => `${x.label} (+${money(x.price)})`).join(", ") : "None";
        else if (r.price) v += ` (+${money(r.price)})`;
        L.push(`   • ${r.label}: ${v}`);
      });
      L.push(`   • Base price: ${lp.basePending ? "To be confirmed" : money(lp.base)}`);
      L.push(`   • Additional charges (per bottle): +${money(lp.extrasTotal)}`);
      L.push(`   • Price per bottle: ${money(lp.unit)}${lp.basePending ? " + base price" : ""}`);
      L.push(`   • Item total: ${money(lp.total)}${lp.basePending ? " + base price" : ""}`);
    });
    L.push("", line, "");
    L.push("*ADDITIONAL NOTES / SPECIAL REQUESTS*");
    L.push(c.notes.trim() ? c.notes.trim() : "None");
    L.push("", line, "");
    L.push("*PRICE SUMMARY*");
    L.push(`Products (base): ${t.pending ? "Some prices to be confirmed" + (t.base ? ` (${money(t.base)} known)` : "") : money(t.base)}`);
    L.push(`Additional charges: ${money(t.extras)}`);
    L.push(`*TOTAL: ${money(t.total)}${t.pending ? " + pending base prices" : ""}*`);
    if (PAYMENTS.length) L.push(`Payment: ${paymentLabel(c)}`);
    L.push("", "Thank you! Please confirm my order.");
    return L.join("\n");
  }
  // On phones, open WhatsApp in the same tab so the app launches straight away
  // (a new tab triggers an extra "Open link?" prompt in some in-app browsers).
  const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const waTargetAttr = () => (IS_MOBILE ? "" : 'target="_blank" rel="noopener"');
  const whatsappUrl = () => `https://wa.me/${B.whatsappNumber}?text=${encodeURIComponent(buildWhatsAppMessage())}`;

  function renderReview() {
    const c = state.checkout;
    const t = cartTotals();
    const root = $("[data-review]");
    if (state.sentAwaiting) {
      root.innerHTML = `
        <div class="card sent-panel">
          <h2>WhatsApp should now be open</h2>
          <p>Your order message is ready in WhatsApp. <strong>Your order is only placed once you press Send in WhatsApp.</strong></p>
          <div class="stack-actions">
            <a class="btn btn-whatsapp btn-lg btn-block" href="${esc(whatsappUrl())}" ${waTargetAttr()} data-wa-confirm>Open WhatsApp Again</a>
            <button class="btn btn-primary btn-block" type="button" data-start-new>I've Sent My Order — Start a New One</button>
            <button class="btn btn-ghost btn-block" type="button" data-back-edit>← Go Back and Edit My Order</button>
          </div>
        </div>`;
      return;
    }
    root.innerHTML = `
      <div class="card review-section">
        <div class="review-section-head"><h2>Customer Information</h2><a href="#checkout" class="link-btn">Edit</a></div>
        <dl class="kv">
          <dt>Full Name</dt><dd>${esc(c.fullName)}</dd>
          <dt>Phone Number</dt><dd>${esc(c.phone)}</dd>
          <dt>Delivery Area</dt><dd>${esc(areaText(c))}</dd>
          <dt>Order Timing</dt><dd>${esc(timingText(c, true))}</dd>
          ${PAYMENTS.length ? `<dt>Payment</dt><dd>${esc(paymentLabel(c))}</dd>` : ""}
        </dl>
      </div>

      <div class="card review-section">
        <div class="review-section-head"><h2>Order Details</h2><a href="#cart" class="link-btn">Edit</a></div>
        ${state.cart
          .map((it) => {
            const lp = linePricing(it);
            return `
            <div class="review-item">
              <div class="cart-item-head">
                <h3 class="cart-item-name">${esc(lp.product.name)} <span class="opt-meta">× ${it.qty}</span></h3>
                <span class="cart-line-total">${money(lp.total)}${lp.basePending ? " + base" : ""}</span>
              </div>
              ${optionSummaryHTML(it)}
              ${priceLinesHTML(lp, it.qty)}
            </div>`;
          })
          .join("")}
      </div>

      <div class="card review-section">
        <div class="review-section-head"><h2>Additional Notes</h2><a href="#checkout" class="link-btn">Edit</a></div>
        <p class="notes-box">${c.notes.trim() ? esc(c.notes.trim()) : "<em>No additional notes.</em>"}</p>
      </div>

      <div class="card review-section summary-card">
        <div class="review-section-head"><h2>Price Breakdown</h2></div>
        ${totalsHTML(t)}
        <div class="stack-actions">
          <a class="btn btn-whatsapp btn-lg btn-block" href="${esc(whatsappUrl())}" ${waTargetAttr()} data-wa-confirm>
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19l-4 1Z"/></svg>
            Confirm Order via WhatsApp
          </a>
          <a href="#cart" class="btn btn-ghost btn-block">← Back to Edit Order</a>
        </div>
        <p class="disclaimer">This opens WhatsApp with your order filled in. Your order is placed only after you press <strong>Send</strong> in WhatsApp.</p>
      </div>`;
  }

  /* ---------------- Router ---------------- */
  let currentView = "home";
  function route() {
    const [view, sub] = (location.hash.replace(/^#/, "") || "home").split("/");
    let target = ["home", "menu", "cart", "checkout", "review"].includes(view) ? view : "home";

    if ((target === "checkout" || target === "review") && !state.cart.length) {
      if (location.hash !== "#cart") { location.replace("#cart"); return; }
    }
    if (target === "review" && Object.keys(validateCheckout(state.checkout)).length) {
      location.replace("#checkout");
      return;
    }
    if (target !== "review") state.sentAwaiting = false;

    if (target !== currentView) {
      $$("[data-view]").forEach((v) => (v.hidden = v.dataset.view !== target));
      window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    }
    currentView = target;
    $$("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === target));

    if (target === "cart") renderCart();
    if (target === "checkout") { fillForm(); showErrors({}); }
    if (target === "review") renderReview();
    if (target === "menu" && sub) {
      requestAnimationFrame(() => $(`#cat-${CSS.escape(sub)}`)?.scrollIntoView({ behavior: "smooth" }));
    }
    updateCartBar();
    observeReveals();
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
  function watchCategoryTabs() {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) $$(".cat-tab").forEach((t) => t.classList.toggle("active", t.dataset.cat === en.target.dataset.catSection));
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    $$("[data-cat-section]").forEach((s) => io.observe(s));
  }

  /* ---------------- Events ---------------- */
  function bindEvents() {
    window.addEventListener("hashchange", route);
    window.addEventListener("scroll", () => $("#siteHeader").classList.toggle("scrolled", window.scrollY > 8), { passive: true });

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
        if (next < 1) { removeItem(key); toast("Item removed"); }
        else setQty(key, next);
        renderCart();
      }
      if (e.target.closest("[data-remove]")) { removeItem(key); toast("Item removed"); renderCart(); }
      if (e.target.closest("[data-edit]")) openSheet(it.productId, key);
    });

    // Checkout form
    form.addEventListener("input", () => readForm());
    form.addEventListener("change", (e) => {
      readForm();
      if (e.target.name === "timing") { syncTimingUI(); }
      if (e.target.name === "area") { syncAreaUI(); if (e.target.value === OTHER_AREA) form.elements.areaOther.focus(); }
      const f = e.target.closest(".field");
      if (f?.classList.contains("invalid") || e.target.name === "timing" || e.target.name?.startsWith("schedule")) {
        const errs = validateCheckout(state.checkout);
        const key = e.target.name === "timing" || e.target.name?.startsWith("schedule") ? "timing" : e.target.name;
        const el = $(`[data-error-for="${key}"]`, form);
        if (el && el.textContent) { el.textContent = errs[key] || ""; el.closest(".field")?.classList.toggle("invalid", !!errs[key]); }
      }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      readForm();
      const errors = validateCheckout(state.checkout);
      showErrors(errors);
      if (Object.keys(errors).length) { toast("Please complete the highlighted fields."); return; }
      location.hash = "#review";
    });

    // Review / WhatsApp
    $("[data-review]").addEventListener("click", (e) => {
      const wa = e.target.closest("[data-wa-confirm]");
      if (wa) {
        // Re-check details (e.g. scheduled time may have passed while the page was open).
        const errors = validateCheckout(state.checkout);
        if (!state.cart.length || Object.keys(errors).length) {
          e.preventDefault();
          toast("Please review your details before confirming.");
          location.hash = "#checkout";
          setTimeout(() => showErrors(errors), 50);
          return;
        }
        wa.href = whatsappUrl(); // always freshest
        state.sentAwaiting = true; // shown when the customer comes back from WhatsApp
        setTimeout(() => { renderReview(); window.scrollTo({ top: 0 }); }, 400);
      }
      if (e.target.closest("[data-start-new]")) {
        state.cart = []; persistCart();
        state.checkout.notes = ""; state.checkout.timing = ""; state.checkout.scheduleDate = ""; state.checkout.scheduleTime = "";
        persistCheckout();
        state.sentAwaiting = false;
        updateCartBadges();
        toast("Thank you! Ready for your next order.");
        location.hash = "#home";
      }
      if (e.target.closest("[data-back-edit]")) { state.sentAwaiting = false; location.hash = "#cart"; }
    });

    // Keep tabs in sync if the cart changes in another tab.
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE.cart) { state.cart = load(STORAGE.cart, []); updateCartBadges(); if (currentView === "cart") renderCart(); }
    });
  }

  /* ---------------- Init ---------------- */
  applyBranding();
  buildAreaOptions();
  buildPaymentOptions();
  renderMenu();
  bindEvents();
  updateCartBadges();
  route();
  watchCategoryTabs();
  // Expose a tiny API for testing / debugging in the console.
  window.COMA = { state, cartTotals, buildWhatsAppMessage, whatsappUrl };
})();
