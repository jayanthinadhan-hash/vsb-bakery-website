/* Vijaya Sweets & Bakery: storefront interactions */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const body = document.body;
  const WA = body.dataset.wa || '';
  const BUSINESS = body.dataset.business || 'Vijaya Sweets & Bakery';
  const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const waLink = text => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
  const ICONS = {
    check: '<path d="m5 12 5 5L20 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8S10.5 3 8 3.5 7 8 12 8zm0 0s1.5-5 4-4.5S17 8 12 8z"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
    cap: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>', download: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>'
  };
  const icon = n => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const WA_SVG = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z"/></svg>';

  async function api(url, opts = {}) {
    const init = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
    if (opts.form) init.body = opts.form;
    else if (opts.body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    const res = await fetch(url, init);
    let data = {};
    try { data = await res.json(); } catch { /* empty */ }
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    return data;
  }

  function toast(msg, { error = false, link } = {}) {
    const wrap = $('[data-toasts]');
    if (!wrap) return;
    const t = document.createElement('div');
    t.className = 'toast' + (error ? ' err' : '');
    t.innerHTML = `${icon(error ? 'alert' : 'check')}<span>${esc(msg)}</span>${link ? `<a href="${link[0]}">${esc(link[1])}</a>` : ''}`;
    wrap.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
  }

  function formData(form) { return Object.fromEntries(new FormData(form).entries()); }
  function showError(form, msg) { const e = $('[data-form-error]', form); if (e) { e.textContent = msg; e.hidden = !msg; } }
  async function withBusy(btn, fn) {
    if (!btn) return fn();
    const html = btn.innerHTML; btn.disabled = true; btn.innerHTML = 'Please wait…';
    try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = html; }
  }

  // ======================= Header / nav =======================
  const header = $('.site-header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const mobileNav = $('[data-mobile-nav]');
  $$('[data-nav-toggle]').forEach(b => b.addEventListener('click', () => {
    const open = mobileNav.hidden;
    mobileNav.hidden = !open;
    document.documentElement.style.overflow = open ? 'hidden' : '';
    $$('[data-nav-toggle]').forEach(x => x.setAttribute('aria-expanded', String(open)));
  }));
  mobileNav && mobileNav.addEventListener('click', e => { if (e.target === mobileNav) $('[data-nav-toggle]').click(); });

  // ======================= Reveal animations =======================
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: .06 });
    const observe = () => $$('.reveal:not(.is-in)').forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(el); });
    observe();
    window.__observeReveal = observe;
  } else $$('.reveal').forEach(el => el.classList.add('is-in'));

  // ======================= Cart store =======================
  const CART_KEY = 'vsb_cart_v1';
  const Cart = {
    items: (() => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } })(),
    save() { localStorage.setItem(CART_KEY, JSON.stringify(this.items)); renderCart(); },
    key: (id, v) => `${id}::${v}`,
    add(item) {
      const k = this.key(item.productId, item.variant);
      const ex = this.items.find(i => this.key(i.productId, i.variant) === k);
      if (ex) ex.qty = Math.min(50, ex.qty + (item.qty || 1)); else this.items.push({ ...item, qty: item.qty || 1 });
      this.save();
    },
    setQty(k, q) {
      const it = this.items.find(i => this.key(i.productId, i.variant) === k);
      if (!it) return;
      if (q <= 0) this.items = this.items.filter(i => i !== it); else it.qty = Math.min(50, q);
      this.save();
    },
    remove(k) { this.items = this.items.filter(i => this.key(i.productId, i.variant) !== k); this.save(); },
    clear() { this.items = []; this.save(); },
    count() { return this.items.reduce((a, i) => a + i.qty, 0); },
    subtotal() { return this.items.reduce((a, i) => a + i.qty * i.price, 0); }
  };
  window.addEventListener('storage', e => { if (e.key === CART_KEY) { try { Cart.items = JSON.parse(e.newValue) || []; } catch { Cart.items = []; } renderCart(); } });

  const drawer = $('[data-cart-drawer]');
  const backdrop = $('[data-cart-backdrop]');
  function openCart() { if (!drawer) return; drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false'); backdrop.hidden = false; document.documentElement.style.overflow = 'hidden'; }
  function closeCart() { if (!drawer) return; drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true'); backdrop.hidden = true; document.documentElement.style.overflow = ''; }
  $$('[data-open-cart]').forEach(b => b.addEventListener('click', openCart));
  $$('[data-close-cart]').forEach(b => b.addEventListener('click', closeCart));
  backdrop && backdrop.addEventListener('click', closeCart);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });

  function lineItemHTML(i) {
    const k = Cart.key(i.productId, i.variant);
    return `<div class="line-item" data-key="${esc(k)}">
      <img src="${esc(i.image)}" alt="" width="64" height="64">
      <div><h4>${esc(i.name)}</h4><div class="meta">${esc(i.variant)} · ${inr(i.price)}</div>
        <button class="remove-btn" data-remove>${icon('trash')} Remove</button></div>
      <div class="line-right"><strong>${inr(i.price * i.qty)}</strong>
        <div class="qty"><button data-dec aria-label="Decrease quantity">${icon('minus')}</button><span>${i.qty}</span><button data-inc aria-label="Increase quantity">${icon('plus')}</button></div></div>
    </div>`;
  }

  function bindLineItems(container) {
    container.onclick = e => {
      const row = e.target.closest('[data-key]');
      if (!row) return;
      const k = row.dataset.key;
      const it = Cart.items.find(i => Cart.key(i.productId, i.variant) === k);
      if (!it) return;
      if (e.target.closest('[data-inc]')) Cart.setQty(k, it.qty + 1);
      else if (e.target.closest('[data-dec]')) Cart.setQty(k, it.qty - 1);
      else if (e.target.closest('[data-remove]')) Cart.remove(k);
    };
  }

  function renderCart() {
    const n = Cart.count();
    $$('[data-cart-count]').forEach(el => { el.textContent = n; el.hidden = !n; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
    const list = $('[data-cart-items]');
    if (list) {
      list.innerHTML = Cart.items.length ? Cart.items.map(lineItemHTML).join('')
        : `<div class="cart-empty">${icon('cart')}<p>Your cart is empty.</p><a href="/products" class="btn btn-outline btn-sm">Browse products</a></div>`;
      bindLineItems(list);
    }
    const sub = $('[data-cart-subtotal]'); if (sub) sub.textContent = inr(Cart.subtotal());
    const link = $('[data-checkout-link]'); if (link) link.classList.toggle('is-disabled', !Cart.items.length);
    if (Checkout.active) Checkout.render();
  }

  // ======================= Product cards =======================
  function cardState(card) {
    const active = $('.variant.is-active', card);
    const single = $('.variant-label', card);
    return {
      productId: Number(card.dataset.id), name: card.dataset.name, image: card.dataset.image,
      variant: active ? active.dataset.variant : (single ? single.textContent.trim() : ''),
      price: active ? Number(active.dataset.price) : Number(($('[data-price-display]', card).textContent || '').replace(/[^\d]/g, ''))
    };
  }
  document.addEventListener('click', e => {
    const v = e.target.closest('.variant');
    if (v) {
      const card = v.closest('[data-product]');
      $$('.variant', card).forEach(x => { x.classList.toggle('is-active', x === v); x.setAttribute('aria-checked', String(x === v)); });
      $('[data-price-display]', card).textContent = inr(v.dataset.price);
      return;
    }
    const add = e.target.closest('[data-add-to-cart]');
    if (add) {
      const st = cardState(add.closest('[data-product]'));
      Cart.add(st);
      toast(`${st.name} (${st.variant}) added to cart`, { link: ['/checkout', 'Checkout'] });
      return;
    }
    const wa = e.target.closest('[data-wa-order]');
    if (wa) {
      e.preventDefault();
      const card = wa.closest('[data-product]');
      const st = cardState(card);
      window.open(waLink($('[data-price-ask]', card) ? `Hello ${BUSINESS}! I'd like to order ${st.name}. Please tell me the price and availability.` : `Hello ${BUSINESS}! I'd like to order:\n\n• ${st.name} (${st.variant}) – ${inr(st.price)}\n\nPlease let me know availability.`), '_blank', 'noopener');
      return;
    }
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      navigator.clipboard && navigator.clipboard.writeText(copy.dataset.copy).then(() => toast(`Copied ${copy.dataset.copy}`));
    }
  });

  // ======================= Catalogue filter =======================
  const catNav = $('[data-cat-nav]');
  if (catNav) {
    const search = $('input[data-search]');
    const eggless = $('[data-eggless-only]');
    let filter = location.hash.slice(1);
    const apply = () => {
      const q = (search && search.value.trim().toLowerCase()) || '';
      const eg = eggless && eggless.checked;
      let shown = 0;
      $$('[data-cat-block]').forEach(block => {
        const inCat = !filter || block.dataset.catBlock === filter;
        let any = 0;
        $$('[data-product]', block).forEach(card => {
          const ok = inCat && (!q || card.dataset.search.includes(q)) && (!eg || card.querySelector('.tag-green'));
          card.hidden = !ok; if (ok) any++;
        });
        block.hidden = !any; shown += any;
      });
      const none = $('[data-no-results]'); if (none) none.hidden = shown > 0;
      $$('.chip', catNav).forEach(c => c.classList.toggle('is-active', c.dataset.filter === filter));
    };
    catNav.addEventListener('click', e => {
      const c = e.target.closest('.chip'); if (!c) return;
      filter = c.dataset.filter;
      history.replaceState(null, '', filter ? '#' + filter : location.pathname);
      apply();
      const anchor = $('.catalogue');
      if (anchor && window.scrollY > anchor.offsetTop) window.scrollTo({ top: anchor.offsetTop - 120, behavior: 'smooth' });
    });
    search && search.addEventListener('input', apply);
    eggless && eggless.addEventListener('change', apply);
    if (filter && !$(`[data-cat-block="${CSS.escape(filter)}"]`)) filter = '';
    apply();
  }

  // ======================= Enquiry forms =======================
  $$('[data-enquiry-form]').forEach(form => {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      showError(form, '');
      const btn = $('button[type=submit]', form);
      try {
        await withBusy(btn, () => api('/api/enquiries', { method: 'POST', body: formData(form) }));
        form.innerHTML = `<div class="form-success">${icon('check')}<h3>Thank you!</h3><p class="muted">We've received your message and will get back to you soon.</p>
          <a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${waLink(`Hello ${BUSINESS}! I just sent an enquiry on your website.`)}">${WA_SVG} Follow up on WhatsApp</a></div>`;
      } catch (err) { showError(form, err.message); }
    });
    const waCustom = $('[data-wa-custom]', form);
    waCustom && waCustom.addEventListener('click', e => {
      e.preventDefault();
      const d = formData(form);
      window.open(waLink(`Hello ${BUSINESS}! I'd like a custom cake.\n\nOccasion: ${d.occasion || ''}\nDate: ${d.date || ''}\nFlavour: ${d.flavour || ''}\nWeight: ${d.weight || ''}\nMessage on cake: ${d.message_on_cake || ''}\nEggless: ${d.eggless || ''}\nDesign: ${d.design || ''}`), '_blank', 'noopener');
    });
  });

  // ======================= Auth panels =======================
  $$('[data-auth-panel]').forEach(panel => {
    $$('[data-auth-tab]', panel).forEach(tab => tab.addEventListener('click', () => {
      $$('[data-auth-tab]', panel).forEach(t => t.classList.toggle('is-active', t === tab));
      $$('[data-auth-form]', panel).forEach(f => { f.hidden = f.dataset.authForm !== tab.dataset.authTab; });
    }));
    $$('[data-auth-form]', panel).forEach(form => form.addEventListener('submit', async e => {
      e.preventDefault();
      showError(form, '');
      const kind = form.dataset.authForm;
      try {
        const r = await withBusy($('button[type=submit]', form), () => api(`/api/auth/${kind}`, { method: 'POST', body: formData(form) }));
        if (r.role === 'admin' && !form.dataset.next.includes('admin')) { location.href = '/admin'; return; }
        if (r.invalidReferral) sessionStorage.setItem('vsb_flash', 'Account created. That referral code wasn\'t found, but your welcome points are added!');
        else sessionStorage.setItem('vsb_flash', kind === 'register' ? 'Welcome to VSB! Your welcome points have been added.' : 'Welcome back!');
        location.href = form.dataset.next || '/account';
        if (form.dataset.next && form.dataset.next.includes('#')) location.reload();
      } catch (err) { showError(form, err.message); }
    }));
  });
  const flash = sessionStorage.getItem('vsb_flash');
  if (flash) { sessionStorage.removeItem('vsb_flash'); setTimeout(() => toast(flash), 300); }

  async function logout() { await api('/api/auth/logout', { method: 'POST' }); location.href = '/'; }

  // ======================= Checkout =======================
  const Checkout = {
    active: !!$('[data-checkout]'),
    coupon: '', redeem: false, quote: null, timer: null,
    init() {
      if (!this.active) return;
      this.form = $('[data-checkout-form]');
      this.form.addEventListener('change', e => {
        if (e.target.name === 'fulfilment') {
          $('[data-address-field]').hidden = e.target.value !== 'delivery';
          const pay = $('[data-payment]');
          pay.value = e.target.value === 'delivery' ? 'cod' : 'pay_at_store';
          this.refresh();
        }
      });
      $('[data-apply-coupon]').addEventListener('click', () => { this.coupon = $('[data-coupon]').value.trim(); this.refresh(true); });
      $('[data-coupon]').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('[data-apply-coupon]').click(); } });
      $('[data-place-order]').addEventListener('click', () => this.place());
      this.render();
    },
    render() {
      const list = $('[data-checkout-items]');
      list.innerHTML = Cart.items.length ? Cart.items.map(lineItemHTML).join('')
        : `<div class="cart-empty">${icon('cart')}<p>Your cart is empty.</p><a href="/products" class="btn btn-primary btn-sm">Browse products</a></div>`;
      bindLineItems(list);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.refresh(), 150);
    },
    payload() {
      return {
        items: Cart.items.map(i => ({ productId: i.productId, variant: i.variant, qty: i.qty })),
        couponCode: this.coupon, redeemPoints: this.redeem ? 1e9 : 0,
        fulfilment: (this.form.querySelector('[name=fulfilment]:checked') || {}).value || 'pickup'
      };
    },
    async refresh(fromCoupon) {
      const btn = $('[data-place-order]');
      if (!Cart.items.length) { $('[data-summary]').innerHTML = ''; $('[data-summary-notes]').innerHTML = ''; btn.disabled = true; $('[data-points-box]').hidden = true; return; }
      const q = await api('/api/quote', { method: 'POST', body: this.payload() }).catch(err => ({ errors: [err.message], lines: [] }));
      this.quote = q;
      // Sync cart prices/names with server truth and drop removed items.
      if (q.lines) {
        let changed = false;
        Cart.items.forEach(i => { const l = q.lines.find(x => x.productId === i.productId && x.variant === i.variant); if (l && (l.price !== i.price)) { i.price = l.price; changed = true; } });
        if (changed) { localStorage.setItem(CART_KEY, JSON.stringify(Cart.items)); }
      }
      const row = (dt, dd, cls = '') => `<dt class="${cls}">${dt}</dt><dd class="${cls}">${dd}</dd>`;
      $('[data-summary]').innerHTML = [
        row('Subtotal', inr(q.subtotal)),
        q.studentDiscount ? row('Student Pass discount', '−' + inr(q.studentDiscount), 'disc') : '',
        q.couponDiscount ? row(`Coupon ${esc(q.coupon)}`, '−' + inr(q.couponDiscount), 'disc') : '',
        q.pointsDiscount ? row(`Reward points (${q.pointsRedeemed})`, '−' + inr(q.pointsDiscount), 'disc') : '',
        this.payload().fulfilment === 'delivery' ? row('Delivery', q.deliveryFee ? inr(q.deliveryFee) : 'Free') : '',
        row('Total', inr(q.total), 'total')
      ].join('');
      const notes = (q.notes || []).map(n => `<li>${esc(n)}</li>`).concat((q.errors || []).map(n => `<li class="err">${esc(n)}</li>`));
      if (q.pointsToEarn) notes.push(`<li>You'll earn ${q.pointsToEarn} reward points on this order.</li>`);
      $('[data-summary-notes]').innerHTML = notes.join('');
      const couponErr = (q.errors || []).some(e => /coupon/i.test(e));
      if (fromCoupon && this.coupon && !couponErr) toast('Coupon applied');
      if (couponErr && fromCoupon) { /* keep code shown so user can fix it */ }
      btn.disabled = !!(q.errors && q.errors.filter(e => !/coupon/i.test(e)).length) || couponErr;
      this.renderPoints();
    },
    async renderPoints() {
      const box = $('[data-points-box]');
      if (!body.dataset.loggedIn) { box.hidden = true; return; }
      if (!this.me) this.me = await api('/api/me').catch(() => null);
      const me = this.me;
      if (!me || !me.user) { box.hidden = true; return; }
      box.hidden = false;
      const can = me.user.points >= me.rules.minRedeem;
      box.innerHTML = can
        ? `<label><input type="checkbox" data-redeem ${this.redeem ? 'checked' : ''}> Use my reward points (${me.user.points} available)</label>`
        : `${icon('gift')} You have <strong>${me.user.points}</strong> points. Redeem from ${me.rules.minRedeem} points.`;
      const cb = $('[data-redeem]', box);
      cb && cb.addEventListener('change', () => { this.redeem = cb.checked; this.refresh(); });
    },
    async place() {
      const f = this.form;
      showError(f, '');
      const d = formData(f);
      if (!d.name || d.name.trim().length < 2) return showError(f, 'Please enter your name.'), f.name.focus();
      if (!/^[6-9]\d{9}$/.test(String(d.mobile).replace(/\D/g, '').slice(-10))) return showError(f, 'Please enter a valid 10-digit mobile number.'), f.mobile.focus();
      if (d.fulfilment === 'delivery' && (d.address || '').trim().length < 10) return showError(f, 'Please enter your full delivery address.'), f.address.focus();
      const btn = $('[data-place-order]');
      try {
        const r = await withBusy(btn, () => api('/api/orders', { method: 'POST', body: { ...d, ...this.payload() } }));
        Cart.clear();
        $('[data-checkout]').hidden = true;
        $('.checkout-section .section-head').hidden = true;
        const done = $('[data-order-success]');
        done.hidden = false;
        done.innerHTML = `<div class="order-done card">
          <div class="big-check">${icon('check')}</div>
          <span class="eyebrow">Order placed</span>
          <h2>Thank you, ${esc(d.name.split(' ')[0])}!</h2>
          <p class="muted">Your order has been received. Your order number is</p>
          <div class="order-code">${esc(r.code)}</div>
          <p>Tap below to send your order to us on WhatsApp for instant confirmation.</p>
          <div class="done-actions">
            <a class="btn btn-whatsapp btn-lg" href="${esc(r.whatsappUrl)}" target="_blank" rel="noopener">${WA_SVG} Confirm on WhatsApp</a>
            <a class="btn btn-outline btn-lg" href="/track?code=${encodeURIComponent(r.code)}">Track Order</a>
          </div>
          <p class="tiny">Total payable: <strong>${inr(r.total)}</strong></p>
        </div>`;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) { showError(f, err.message); toast(err.message, { error: true }); }
    }
  };

  // ======================= Order tracking =======================
  const STEPS = ['placed', 'confirmed', 'baking', 'ready', 'completed'];
  const STEP_LABELS = { placed: 'Placed', confirmed: 'Confirmed', baking: 'Preparing', ready: 'Ready', out_for_delivery: 'On the way', completed: 'Completed' };
  function renderOrder(o) {
    const steps = o.fulfilment === 'delivery' ? ['placed', 'confirmed', 'baking', 'out_for_delivery', 'completed'] : STEPS;
    const idx = steps.indexOf(o.status);
    return `<div class="card mt">
      <div class="dash-head"><div><span class="eyebrow">Order ${esc(o.code)}</span><h3 style="margin:0">${esc(o.statusLabel)}</h3></div><span class="status-pill s-${esc(o.status)}">${esc(o.statusLabel)}</span></div>
      ${o.status === 'cancelled' ? '<p class="form-error mt">This order has been cancelled. Please contact us if you have questions.</p>'
        : `<div class="progress-steps">${steps.map((s, i) => `<div class="${i <= idx ? 'done' : ''}">${STEP_LABELS[s]}</div>`).join('')}</div>`}
      <table class="list-table"><tbody>${o.items.map(l => `<tr><td>${esc(l.name)} <span class="muted">(${esc(l.variant)})</span> × ${l.qty}</td><td style="text-align:right">${inr(l.lineTotal)}</td></tr>`).join('')}
        <tr><td><strong>Total</strong> <span class="muted">· ${o.fulfilment === 'delivery' ? 'Delivery' : 'Store pickup'}</span></td><td style="text-align:right"><strong>${inr(o.total)}</strong></td></tr></tbody></table>
      <ul class="timeline">${o.events.map((ev, i) => `<li class="${i === o.events.length - 1 ? 'current' : 'done'}"><strong>${esc(ev.label)}</strong><span>${new Date(ev.created_at.replace(' ', 'T') + 'Z').toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}${ev.note ? ' · ' + esc(ev.note) : ''}</span></li>`).join('')}</ul>
    </div>`;
  }
  const track = $('[data-track-form]');
  if (track) {
    track.addEventListener('submit', async e => {
      e.preventDefault(); showError(track, '');
      const d = formData(track);
      try {
        const o = await withBusy($('button', track), () => api(`/api/orders/${encodeURIComponent(d.code.trim())}?mobile=${encodeURIComponent(d.mobile)}`));
        $('[data-track-result]').innerHTML = renderOrder(o);
      } catch (err) { showError(track, err.message); }
    });
    // Logged-in owners can open tracking without the mobile number.
    if (track.code.value && body.dataset.loggedIn) {
      api(`/api/orders/${encodeURIComponent(track.code.value)}`).then(o => { $('[data-track-result]').innerHTML = renderOrder(o); }).catch(() => {});
    }
  }

  // ======================= Rewards / account dashboard =======================
  const rewardsRoot = $('[data-rewards-root]');
  if (rewardsRoot && body.dataset.loggedIn) loadAccount();
  async function loadAccount() {
    const full = rewardsRoot.hasAttribute('data-full-account');
    let me;
    try { me = await api('/api/me'); } catch (err) { rewardsRoot.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
    if (!me.user) { location.reload(); return; }
    const u = me.user;
    const share = `Join me at ${BUSINESS}! Use my referral code ${u.referralCode} when you sign up at ${location.origin}/account and we both earn reward points.`;
    const sp = me.studentPass;
    rewardsRoot.innerHTML = `<div class="dash">
      <div class="dash-head"><div><span class="eyebrow">My VSB</span><h2>Hello, <em>${esc(u.name.split(' ')[0])}</em></h2></div>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap">${u.role === 'admin' ? '<a href="/admin" class="btn btn-gold btn-sm">Admin Dashboard</a>' : ''}<button class="btn btn-outline btn-sm" data-logout>${icon('logout')} Log out</button></div></div>
      <div class="dash-grid">
        <div class="points-card"><span class="label">Reward points</span><div class="big">${u.points.toLocaleString('en-IN')}</div>
          <p>Worth ${inr(Math.floor(u.points * me.rules.pointValue))} · Earn 1 point per ${inr(me.rules.earnRupeesPerPoint)} spent.</p>
          <p style="margin-top:.6rem">${u.points >= me.rules.minRedeem ? 'Ready to redeem at checkout!' : `${me.rules.minRedeem - u.points} more points to start redeeming.`}</p></div>
        <div class="card"><h3>${icon('share')} Refer &amp; earn</h3><p class="muted">Share your code. When a friend completes their first order, you both get ${me.rules.referralBonus} points.</p>
          <div class="ref-code"><span>${esc(u.referralCode)}</span><button class="icon-btn" data-copy="${esc(u.referralCode)}" aria-label="Copy code">${icon('copy')}</button></div>
          <a class="btn btn-whatsapp btn-sm btn-block" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(share)}">${WA_SVG} Share on WhatsApp</a>
          <p class="tiny">${me.referrals.total} friends joined · ${me.referrals.rewarded} rewarded</p></div>
        <div class="card"><h3>${icon('gift')} Birthday reward</h3>
          ${!u.dob ? `<p class="muted">Add your birthday to receive ${me.birthday.points} bonus points every year.</p>
            <form data-dob-form class="form"><label class="field"><span>Your birthday</span><input type="date" name="dob" required></label><button class="btn btn-primary btn-sm">Save birthday</button><p class="tiny">Birthday can only be set once.</p></form>`
            : me.birthday.eligible ? `<p>Happy birthday month! 🎂 Claim your <strong>${me.birthday.points} bonus points</strong>.</p><button class="btn btn-gold btn-block" data-claim-birthday>Claim birthday reward</button>`
            : me.birthday.claimed ? `<p class="muted">You've claimed this year's birthday reward. See you next year!</p>`
            : `<p class="muted">Your birthday reward of ${me.birthday.points} points unlocks in your birthday month (${new Date(u.dob + 'T00:00:00').toLocaleDateString('en-IN', { month: 'long' })}).</p>`}
          <hr style="border:0;border-top:1px solid var(--line);margin:1.2rem 0">
          <h3 style="font-size:1.2rem">${icon('cap')} Student Pass</h3>
          <p class="muted" style="margin:0">${sp ? (sp.status === 'approved' ? `Active · ${esc(sp.member_no)} · valid till ${esc(sp.valid_until)}` : `Application ${esc(sp.status)}`) : 'Are you a student? Save on every order.'}</p>
          <a href="/student-pass#apply" class="link-arrow mt">${sp ? 'View Student Pass' : 'Apply now'}</a></div>
      </div>
      <div class="dash-grid" style="grid-template-columns:1.3fr 1fr">
        <div class="card"><h3>Purchase history</h3>${me.orders.length ? `<div class="scroll-x"><table class="list-table"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>
          ${me.orders.map(o => `<tr><td><a href="/track?code=${encodeURIComponent(o.code)}" class="link-arrow">${esc(o.code)}</a></td><td>${new Date(o.created_at.replace(' ', 'T') + 'Z').toLocaleDateString('en-IN')}</td><td>${o.items.reduce((a, l) => a + l.qty, 0)}</td><td>${inr(o.total)}</td><td><span class="status-pill s-${esc(o.status)}">${esc(o.statusLabel)}</span></td></tr>`).join('')}
          </tbody></table></div>` : '<p class="muted">No orders yet. <a href="/products" class="link-arrow">Start shopping</a></p>'}</div>
        <div class="card"><h3>Points activity</h3>${me.ledger.length ? `<table class="list-table"><tbody>${me.ledger.map(l => `<tr><td>${esc(l.reason)}<br><span class="tiny">${new Date(l.created_at.replace(' ', 'T') + 'Z').toLocaleDateString('en-IN')}</span></td><td style="text-align:right" class="${l.delta > 0 ? 'plus' : 'minus'}">${l.delta > 0 ? '+' : ''}${l.delta}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No activity yet.</p>'}</div>
      </div>
      ${full ? `<div class="card"><h3>Profile</h3><form class="form" data-profile-form>
          <div class="field-row"><label class="field"><span>Name</span><input name="name" value="${esc(u.name)}" required></label><label class="field"><span>Email</span><input name="email" type="email" value="${esc(u.email || '')}"></label></div>
          <div class="field-row"><label class="field"><span>Mobile</span><input value="${esc(u.mobile)}" disabled></label><label class="field"><span>Birthday</span><input value="${esc(u.dob || 'Not set')}" disabled></label></div>
          <button class="btn btn-primary" style="justify-self:start">Save profile</button></form>
        <details class="mt"><summary style="cursor:pointer;font-weight:600">Change password</summary><form class="form mt" data-password-form>
          <div class="field-row"><label class="field"><span>Current password</span><input name="current" type="password" autocomplete="current-password" required></label><label class="field"><span>New password</span><input name="next" type="password" minlength="8" autocomplete="new-password" required></label></div>
          <p class="form-error" data-form-error hidden></p><button class="btn btn-outline" style="justify-self:start">Update password</button></form></details></div>` : ''}
    </div>`;
    $$('[data-logout]', rewardsRoot).forEach(b => b.addEventListener('click', logout));
    const claim = $('[data-claim-birthday]', rewardsRoot);
    claim && claim.addEventListener('click', async () => {
      try { const r = await api('/api/me/birthday-claim', { method: 'POST' }); toast(`🎉 ${r.points} birthday points added!`); loadAccount(); } catch (err) { toast(err.message, { error: true }); }
    });
    const dobForm = $('[data-dob-form]', rewardsRoot);
    dobForm && dobForm.addEventListener('submit', async e => { e.preventDefault(); await api('/api/me', { method: 'PATCH', body: { name: u.name, email: u.email, dob: dobForm.dob.value } }); toast('Birthday saved'); loadAccount(); });
    const prof = $('[data-profile-form]', rewardsRoot);
    prof && prof.addEventListener('submit', async e => { e.preventDefault(); try { await api('/api/me', { method: 'PATCH', body: formData(prof) }); toast('Profile updated'); } catch (err) { toast(err.message, { error: true }); } });
    const pw = $('[data-password-form]', rewardsRoot);
    pw && pw.addEventListener('submit', async e => { e.preventDefault(); showError(pw, ''); try { await api('/api/auth/password', { method: 'POST', body: formData(pw) }); pw.reset(); toast('Password updated'); } catch (err) { showError(pw, err.message); } });
    window.__observeReveal && window.__observeReveal();
  }

  // ======================= Student Pass portal =======================
  const studentRoot = $('[data-student-root]');
  if (studentRoot && body.dataset.loggedIn) loadStudent();
  async function loadStudent() {
    let data;
    try { data = await api('/api/student-pass'); } catch (err) { studentRoot.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
    const p = data.pass;
    if (!p || p.status === 'rejected') return renderStudentForm(p);
    if (p.status === 'pending') {
      studentRoot.innerHTML = `<div class="card student-status"><div class="status-icon">${icon('clock')}</div><h3>Application under review</h3>
        <p class="muted">Thanks, ${esc(p.studentName.split(' ')[0])}! Our team is verifying your student ID. Your digital card will appear here once approved.</p>
        <dl class="kv"><dt>Institution</dt><dd>${esc(p.institution)}</dd><dt>Submitted</dt><dd>${new Date(p.createdAt.replace(' ', 'T') + 'Z').toLocaleDateString('en-IN')}</dd></dl>
        <a class="btn btn-whatsapp mt" target="_blank" rel="noopener" href="${waLink(`Hello ${BUSINESS}! I've applied for the VSB Student Pass (${p.studentName}, ${p.institution}).`)}">${WA_SVG} Message us on WhatsApp</a></div>`;
      return;
    }
    if (p.status === 'revoked') {
      studentRoot.innerHTML = `<div class="card student-status"><div class="status-icon">${icon('close')}</div><h3>Pass inactive</h3><p class="muted">Your Student Pass is no longer active. Please contact us for help.</p></div>`;
      return;
    }
    const share = `Get the VSB Student Pass and save on every order! Use my referral code ${p.referralCode} when you apply: ${location.origin}/student-pass`;
    studentRoot.innerHTML = `<div class="pass-wrap">
      <div>
        <div class="member-card is-live ${p.expired ? 'is-expired' : ''}" id="member-card">
          <div class="mc-top"><img class="logo-mark mc-logo" src="/img/brand/vsb-logo-128.webp" srcset="/img/brand/vsb-logo-256.webp 2x" width="128" height="128" alt="">
            <div><span class="mc-title">Student Pass</span><span class="mc-sub">${esc(BUSINESS)}</span></div></div>
          <div class="mc-mid"><div><span class="mc-label">Member</span><span class="mc-name">${esc(p.studentName)}</span><span class="mc-inst">${esc(p.institution)}${p.course ? ' · ' + esc(p.course) : ''}</span></div>
            <div class="mc-qr"><img src="${p.qr}" alt="QR code to verify membership ${esc(p.memberNo)}"></div></div>
          <div class="mc-bot"><div><span class="mc-label">Member No.</span><span class="mc-no">${esc(p.memberNo)}</span></div><div style="text-align:right"><span class="mc-label">Valid till</span><span>${new Date(p.validUntil + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span></div></div>
        </div>
        <div class="pass-actions" style="justify-content:center">
          <a class="btn btn-outline btn-sm" href="${p.qr}" download="${esc(p.memberNo)}-qr.png">${icon('download')} Download QR</a>
          <a class="btn btn-outline btn-sm" href="${esc(p.verifyUrl)}" target="_blank" rel="noopener">Verify link</a>
        </div>
      </div>
      <div>
        <span class="eyebrow">${icon('cap')} ${p.expired ? 'Pass expired' : 'Active member'}</span>
        <h2>${p.expired ? 'Time to <em>renew</em>' : `Welcome to the <em>club</em>`}</h2>
        ${p.expired ? '<p class="muted">Your pass has expired. Message us with your current student ID to renew.</p>'
          : `<p class="muted">Your <strong>${p.discountPercent}% student discount</strong> is applied automatically when you order online while logged in. In store, show this card or its QR code at the counter.</p>`}
        <div class="card mt"><h3 style="font-size:1.25rem">${icon('share')} Refer a friend</h3><p class="muted">Friends who apply with your code earn you bonus points when they're approved.</p>
          <div class="ref-code"><span>${esc(p.referralCode)}</span><button class="icon-btn" data-copy="${esc(p.referralCode)}" aria-label="Copy code">${icon('copy')}</button></div>
          <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(share)}">${WA_SVG} Share with friends</a>
          <p class="tiny">${p.referrals || 0} friends joined with your code.</p></div>
        <div class="pass-actions"><a href="/products" class="btn btn-primary">Start ordering</a><a href="/account" class="btn btn-outline">My account</a></div>
      </div>
    </div>`;
  }
  function renderStudentForm(prev) {
    studentRoot.innerHTML = `<form class="form card" data-student-form novalidate enctype="multipart/form-data">
      <h3>Apply for your Student Pass</h3>
      ${prev && prev.status === 'rejected' ? `<p class="form-error">Your previous application wasn't approved${prev.adminNote ? ': ' + esc(prev.adminNote) : ''}. Please re-apply below.</p>` : '<p class="muted">Fill in your details exactly as they appear on your student ID.</p>'}
      <div class="field-row"><label class="field"><span>Student name</span><input name="studentName" required autocomplete="name"></label>
        <label class="field"><span>Mobile number</span><input name="mobile" type="tel" inputmode="numeric" required autocomplete="tel"></label></div>
      <div class="field-row"><label class="field"><span>College / school name</span><input name="institution" required></label>
        <label class="field"><span>Course / class <em>(optional)</em></span><input name="course" placeholder="e.g. B.Com 2nd year"></label></div>
      <div class="field-row"><label class="field"><span>Student ID number</span><input name="studentIdNumber" required></label>
        <label class="field"><span>Date of birth <em>(for birthday benefits)</em></span><input name="dob" type="date"></label></div>
      <label class="field"><span>Photo of student ID card <em>(JPG, PNG or WebP, max 5 MB)</em></span><input name="idImage" type="file" accept="image/jpeg,image/png,image/webp" required></label>
      <label class="field"><span>Referral code from a friend <em>(optional)</em></span><input name="referralCode" placeholder="STU…"></label>
      <label class="toggle" style="font-weight:500;font-size:.85rem"><input type="checkbox" required name="consent"> <span>I confirm I'm a current student and the details above are accurate. My ID is used only to verify my membership.</span></label>
      <p class="form-error" data-form-error hidden></p>
      <button class="btn btn-primary btn-block btn-lg" type="submit">Submit Application</button>
    </form>`;
    const form = $('[data-student-form]', studentRoot);
    form.addEventListener('submit', async e => {
      e.preventDefault(); showError(form, '');
      if (!form.consent.checked) return showError(form, 'Please confirm the declaration to continue.');
      if (!form.idImage.files.length) return showError(form, 'Please upload a photo of your student ID card.');
      if (form.idImage.files[0].size > 5 * 1024 * 1024) return showError(form, 'The ID photo must be under 5 MB.');
      try {
        await withBusy($('button[type=submit]', form), () => api('/api/student-pass', { method: 'POST', form: new FormData(form) }));
        toast('Application submitted!');
        loadStudent();
      } catch (err) { showError(form, err.message); }
    });
  }

  $$('[data-logout]').forEach(b => b.addEventListener('click', logout));
  renderCart();
  Checkout.init();
})();
