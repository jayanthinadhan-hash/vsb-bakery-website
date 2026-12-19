/* Vijaya Sweets & Bakery: single-page app.
   Storefront, cart and checkout, Student Pass, rewards, and an admin dashboard.
   Data lives in the artifact database (claude.use('db')). The owner and Editors are admins. */
{
'use strict';

// ---------------------------------------------------------------- helpers
const ICONS = window.VSB_ICONS || {};
const WA = window.VSB_WA || '';
const icon = (n, c = '') => `<svg class="ico ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const pad = (n, w = 2) => String(n).padStart(w, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = s => new Date(String(s).slice(0, 10) + 'T00:00:00');
const fmtDate = s => s ? parseDay(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const fmtDT = iso => iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const rid = (n = 8) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 32]).join(''); };
const digits = s => String(s || '').replace(/\D/g, '');
const normMobile = s => { let d = digits(s); if (d.length === 12 && d.startsWith('91')) d = d.slice(2); if (d.length === 11 && d.startsWith('0')) d = d.slice(1); return d; };
const validMobile = s => /^[6-9]\d{9}$/.test(normMobile(s));
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '';
const slugify = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'item';
const clone = o => JSON.parse(JSON.stringify(o ?? null));
const fd = form => Object.fromEntries(new FormData(form).entries());
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

const DEFAULTS = {
  business_name: 'Vijaya Sweets & Bakery', phone: '', whatsapp: '', email: '', address: '', hours: '',
  instagram: '', facebook: '', map_link: '', address_2: '', map_link_2: '', sample_notice: true,
  earn_rupees_per_point: 20, point_value_rupees: 1, min_redeem_points: 50, max_redeem_percent: 50,
  signup_bonus_points: 25, referral_bonus_points: 50, birthday_bonus_points: 100,
  student_discount_percent: 10, student_validity_months: 12, student_referral_points: 50,
  delivery_enabled: false, delivery_fee: 0, free_delivery_above: 0, testimonials: [],
  // counter billing
  branch_1_name: 'Rangapuram branch', branch_2_name: 'Saraswathi Cafe branch', bill_prefix: 'VSB', gst_enabled: true, gstin: '', fssai: '',
  prices_include_gst: true, default_gst_rate: 5, receipt_footer: 'Thank you! Visit again.', billing_points: true
};
const STATUS = { placed: 'Order placed', confirmed: 'Confirmed', preparing: 'Being prepared', ready: 'Ready for pickup', out_for_delivery: 'Out for delivery', completed: 'Completed', cancelled: 'Cancelled' };
const FLOW = mode => ['placed', 'confirmed', 'preparing', mode === 'delivery' ? 'out_for_delivery' : 'ready', 'completed'];
const PAYMENT = { pay_at_store: 'Pay at store', cod: 'Cash on delivery', upi_on_delivery: 'UPI on delivery / pickup' };
const SECTIONS = { sweets: 'Sweets', cakes: 'Cakes', bread: 'Bread & Bakery', pastries: 'Pastries & Desserts', other: 'Other' };
const OFFER_META = { festival: ['Festival Offer', 'sparkle'], birthday: ['Birthday', 'cake'], student: ['Student Exclusive', 'cap'], combo: ['Combo Deal', 'gift'], weekly: ['Weekly Special', 'star'], limited: ['Limited Time', 'clock'], referral: ['Referral', 'share'] };
const BUILTIN_IMAGES = ['bakery-dilpasand', 'bakery-donut', 'bread-garlic', 'bread-milk', 'bread-multigrain', 'bread-wheat', 'bun-coconut', 'bun-cream', 'bun-masala', 'cake-blackforest', 'cake-butterscotch', 'cake-chocolate', 'cake-fruit', 'cake-fudge', 'cake-hazelnut', 'cake-milk', 'cake-pista', 'cake-rainbow', 'cake-rasmalai', 'cake-redvelvet', 'cake-strawberry', 'cake-vanilla', 'cookie-butter', 'cookie-chocolate', 'cookie-oat', 'cupcake-chocolate', 'cupcake-strawberry', 'cupcake-vanilla', 'drink-badam-milk', 'drink-chocolate', 'drink-coffee', 'drink-fruit-mix', 'drink-lime', 'drink-sarbath', 'macaron-assorted', 'macaron-chocolate', 'macaron-pistachio', 'pastry-blackforest', 'pastry-chocolate', 'pastry-pineapple', 'pastry-redvelvet', 'puff-egg', 'puff-paneer', 'puff-veg', 'savoury-chekelu', 'savoury-chekelu-ragi', 'savoury-chips', 'savoury-chips-banana', 'savoury-chips-finger', 'savoury-chips-masala', 'savoury-chokodi-red', 'savoury-chokodi-white', 'savoury-gavalu', 'savoury-groundnut', 'savoury-kaju-fry', 'savoury-karasa', 'savoury-mixture', 'savoury-mixture-special', 'savoury-murukku', 'savoury-omapodi', 'savoury-pakoda', 'snack-breadsticks', 'snack-khari', 'snack-sandwich', 'sweet-arasalu', 'sweet-badhusa', 'sweet-barfi-apple', 'sweet-barfi-badam', 'sweet-barfi-boost', 'sweet-barfi-dryfruit', 'sweet-barfi-horlicks', 'sweet-barfi-mango', 'sweet-barfi-pineapple', 'sweet-barfi-strawberry', 'sweet-bengali-sandwich', 'sweet-box', 'sweet-chandrakala', 'sweet-doodh-peda', 'sweet-jamun', 'sweet-jamun-dry', 'sweet-jangeri', 'sweet-jangeri-kova', 'sweet-jangeri-kova-mini', 'sweet-jangeri-mini', 'sweet-kaju-katli', 'sweet-kova-cake', 'sweet-kova-green', 'sweet-kova-orange', 'sweet-kova-white', 'sweet-laddu', 'sweet-laddu-dryfruit', 'sweet-laddu-malai', 'sweet-laddu-motichoor', 'sweet-laddu-special', 'sweet-malai-kaja', 'sweet-malai-kova', 'sweet-mysorepak', 'sweet-mysorepak-ghee', 'sweet-mysorepak-milk', 'sweet-putharekulu', 'sweet-rasagulla', 'sweet-rasamalai', 'sweet-sompapdi', 'placeholder'];

// ---------------------------------------------------------------- state
const st = {
  db: null, user: null, assets: null, uid: null, admin: false, owner: false,
  dbState: 'loading', // loading | ready | absent | timeout
  site: {}, cats: [], products: [], offers: [], coupons: [], loaded: {},
  me: null, meLoaded: false, orders: [], enqs: [], account: null,
  A: { customers: {}, accounts: {}, orders: {}, enqs: {}, ordersLoaded: {}, subs: {}, counter: null, custLoaded: false, accLoaded: false },
  cart: loadCart(), route: 'home', tab: 'overview', coupon: '', usePoints: false, lastOrder: null,
  adminOrders: 'active', reportRange: 'daily', busy: false, cartOpen: false
};
const S = () => ({ ...DEFAULTS, ...st.site });
const num = k => Number(S()[k]) || 0;
const BIZ = () => S().business_name || DEFAULTS.business_name;

function loadCart() { try { const c = JSON.parse(localStorage.getItem('vsb_cart_v1') || '[]'); return Array.isArray(c) ? c.filter(i => i && i.id && i.variant && i.qty > 0) : []; } catch { return []; } }
function saveCart() { try { localStorage.setItem('vsb_cart_v1', JSON.stringify(st.cart)); } catch { /* storage unavailable */ } }

// ---------------------------------------------------------------- small UI
function toast(msg, err = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.innerHTML = icon(err ? 'close' : 'check') + '<span></span>';
  t.querySelector('span').textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
}
function modal(html) { $('#modal-body').innerHTML = html; $('#modal').hidden = false; document.documentElement.style.overflow = 'hidden'; const f = $('#modal-body input, #modal-body select, #modal-body textarea'); f && f.focus({ preventScroll: true }); }
function closeModal() { $('#modal').hidden = true; $('#modal-body').innerHTML = ''; document.documentElement.style.overflow = st.cartOpen ? 'hidden' : ''; }
function confirmBox(title, text, okLabel, onOk) {
  modal(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="pass-actions"><button class="btn btn-primary" id="cb-ok">${esc(okLabel)}</button><button class="btn btn-outline" data-modal-close>Cancel</button></div>`);
  $('#cb-ok').onclick = async () => { $('#cb-ok').disabled = true; try { await onOk(); closeModal(); } catch (e) { toast(errMsg(e), true); $('#cb-ok').disabled = false; } };
}
const errMsg = e => (e && (e.message || e.code)) ? String(e.message || e.code).slice(0, 160) : 'Something went wrong. Please try again.';
function showErr(form, msg) { const p = $('[data-form-error]', form); if (p) { p.textContent = msg; p.hidden = !msg; } if (msg) toast(msg, true); }
async function busy(btn, fn) { if (btn) btn.disabled = true; try { return await fn(); } finally { if (btn) btn.disabled = false; } }
function copyText(text) { navigator.clipboard.writeText(text).then(() => toast('Copied')).catch(() => toast('Copy not allowed here. Select and copy the text instead.', true)); }
const waNumber = () => { const d = digits(S().whatsapp); return d.length === 10 ? '91' + d : d; };
const waLink = text => `https://wa.me/${waNumber()}?text=${encodeURIComponent(text)}`;
const imgSrc = p => p && p.imageAsset && /^[\w-]+$/.test(p.imageAsset) ? '/_blob/' + p.imageAsset : `img/products/${BUILTIN_IMAGES.includes(p && p.image) ? p.image : 'placeholder'}.svg`;
const canSave = () => !!(st.db && st.uid);

// ---------------------------------------------------------------- data access
const doc = p => st.db.doc(p);
const rows = snap => (snap.docs || []).map(d => ({ id: d.id, ...d.data() }));
const bySort = (a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0) || String(a.name || a.title || '').localeCompare(String(b.name || b.title || ''));
function watch(ref, onData, label) {
  try { return ref.onSnapshot(onData, err => { console.warn(label, err); if (label === 'products') { st.loaded.products = true; scheduleRender(); } }); }
  catch (e) { console.warn(label, e); return () => {}; }
}

function startPublic() {
  const db = st.db;
  watch(doc('site/settings'), s => { st.site = s.exists ? s.data() : {}; st.loaded.site = true; chrome(); scheduleRender(); }, 'site');
  watch(db.collection('categories'), s => { st.cats = rows(s).sort(bySort); st.loaded.cats = true; scheduleRender(); }, 'cats');
  watch(db.collection('products'), s => {
    st.products = rows(s).filter(p => Array.isArray(p.variants)).sort(bySort);
    if (!s.metadata || !s.metadata.fromCache || st.products.length) { st.loaded.products = true; }
    st.dbState = 'ready'; renderCart(); scheduleRender();
  }, 'products');
  watch(db.collection('offers'), s => { st.offers = rows(s).sort(bySort); st.loaded.offers = true; scheduleRender(); }, 'offers');
  watch(db.collection('coupons'), s => { st.coupons = rows(s); scheduleRender(); }, 'coupons');
}

function startCustomer() {
  const u = st.uid;
  watch(doc('customers/' + u), s => { st.me = s.exists ? s.data() : null; st.meLoaded = true; chrome(); scheduleRender(); }, 'me');
  watch(st.db.collection(`customers/${u}/orders`), s => { st.orders = rows(s).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))); scheduleRender(); }, 'orders');
  watch(st.db.collection(`customers/${u}/enquiries`), s => { st.enqs = rows(s); }, 'enqs');
  watch(doc('accounts/' + u), s => { st.account = s.exists ? s.data() : null; scheduleRender(); }, 'account');
}

function startAdmin() {
  const A = st.A;
  watch(st.db.collection('customers'), s => {
    A.customers = Object.fromEntries(rows(s).map(r => [r.id, r]));
    A.custLoaded = true;
    for (const uid of Object.keys(A.customers)) {
      if (A.subs[uid]) continue;
      A.subs[uid] = [
        watch(st.db.collection(`customers/${uid}/orders`), os => { A.orders[uid] = Object.fromEntries(rows(os).map(o => [o.id, o])); A.ordersLoaded[uid] = true; adminChanged(); }, 'a-orders'),
        watch(st.db.collection(`customers/${uid}/enquiries`), es => { A.enqs[uid] = rows(es); adminChanged(); }, 'a-enqs')
      ];
    }
    adminChanged();
  }, 'a-customers');
  watch(st.db.collection('accounts'), s => { A.accounts = Object.fromEntries(rows(s).map(r => [r.id, r])); A.accLoaded = true; adminChanged(); }, 'a-accounts');
  watch(doc('counters/students'), s => { A.counter = s.exists ? s.data() : { year: 0, n: 0 }; }, 'a-counter');
  startBilling();
}
let adminTimer = 0;
function adminChanged() { scheduleRender(); clearTimeout(adminTimer); adminTimer = setTimeout(adminProcess, 1200); }

// ---------------------------------------------------------------- boot
function boot(saved) {
  chrome();
  window.addEventListener('hashchange', () => route());
  route(true);
  if (saved && saved.fields) restoreFields(saved.fields);
  if (saved && Array.isArray(saved.pos)) st.pos.lines = saved.pos;
  const timer = setTimeout(() => { if (st.dbState === 'loading') { st.dbState = 'timeout'; scheduleRender(); } }, 10000);
  const C = window.claude;
  if (!C || typeof C.use !== 'function') { st.dbState = 'absent'; clearTimeout(timer); scheduleRender(); return; }
  const dbP = C.use('db').catch(() => null);
  const userP = C.use('user').catch(() => null);
  C.use('assets').catch(() => null).then(a => { st.assets = a; scheduleRender(); });
  dbP.then(db => {
    if (!db) { st.dbState = 'absent'; clearTimeout(timer); scheduleRender(); return; }
    st.db = db; startPublic();
  });
  Promise.all([dbP, userP]).then(async ([db, user]) => {
    st.user = user;
    if (!user) { scheduleRender(); return; }
    try { st.uid = await user.id(); } catch { st.uid = null; }
    try { st.admin = !!(await user.canEdit()); } catch { st.admin = false; }
    try { st.owner = !!(await user.isOwner()); } catch { st.owner = false; }
    chrome();
    if (db && st.uid) startCustomer();
    if (db && st.admin) startAdmin();
    scheduleRender();
  });
}

// ---------------------------------------------------------------- routing & render
const VIEWS = ['home', 'about', 'products', 'sweets', 'cakes', 'bread', 'pastries', 'offers', 'student-pass', 'rewards', 'contact', 'checkout', 'account', 'custom-cake'];
const NAV = [['home', 'Home'], ['about', 'About VSB'], ['products', 'Our Products', [['sweets', 'Sweets'], ['cakes', 'Cakes & Custom Cakes'], ['bread', 'Bread & Bakery'], ['pastries', 'Pastries & Desserts'], ['products', 'Full Catalogue']]], ['offers', 'Special Offers'], ['student-pass', 'Student Pass'], ['rewards', 'Rewards'], ['contact', 'Contact']];

function route(first) {
  const h = decodeURIComponent(location.hash.slice(1));
  let r = h || 'home', tab = '';
  if (r === 'admin' || r.startsWith('admin-')) { tab = r.slice(6) || 'overview'; r = 'admin'; }
  else if (!VIEWS.includes(r)) { if (first) r = 'home'; else return; }
  const changed = r !== st.route || (r === 'admin' && tab !== st.tab);
  st.route = r; if (tab) st.tab = tab;
  $('#mnav').hidden = true;
  if (r === 'checkout') closeCart();
  render(true);
  if (changed && !first) {
    if (r === 'custom-cake') setTimeout(() => { const el = $('#custom'); el && el.scrollIntoView({ behavior: 'smooth' }); }, 50);
    else window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }
}

let raf = 0, pending = false;
function scheduleRender() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; render(false); }); }
function typing() { const a = document.activeElement; return a && $('#main').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'radio' && a.type !== 'button'; }
function collectFields() {
  const out = {};
  $$('#main input[id], #main textarea[id], #main select[id]').forEach(e => { if (e.type === 'file' || e.type === 'password') return; out[e.id] = /checkbox|radio/.test(e.type) ? e.checked : e.value; });
  return out;
}
function restoreFields(f) {
  for (const [id, v] of Object.entries(f || {})) { const e = document.getElementById(id); if (!e || !$('#main').contains(e) || e.dataset.noRestore) continue; if (/checkbox|radio/.test(e.type)) e.checked = !!v; else e.value = v; }
}
let lastKey = '';
function render(force) {
  if (!force && typing()) { pending = true; return; }
  pending = false;
  const key = st.route + '|' + st.tab;
  const keep = key === lastKey ? collectFields() : null;
  const y = window.scrollY;
  const html = (VIEW_FN[st.route] || viewHome)();
  $('#main').innerHTML = html;
  if (keep) { restoreFields(keep); window.scrollTo(0, y); }
  lastKey = key;
  afterRender();
  navActive();
}
document.addEventListener('focusout', () => setTimeout(() => { if (pending && !typing()) render(false); }, 0));

function afterRender() {
  $$('#main [data-qr]').forEach(el => { el.innerHTML = qrImg(el.dataset.qr); });
  applyFilter();
  if (st.route === 'checkout') updateQuote();
  const pg = $('#pos-grid'); if (pg && st.pos.gridScroll) pg.scrollTop = st.pos.gridScroll;
}
function qrImg(text) {
  if (typeof window.qrcode !== 'function') return icon('qr');
  try { if (window.qrcode.stringToBytesFuncs && window.qrcode.stringToBytesFuncs['UTF-8']) window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8']; const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return `<img src="${q.createDataURL(6, 2)}" alt="QR code">`; } catch { return icon('qr'); }
}

// ---------------------------------------------------------------- chrome (header, footer, cart)
function chrome() {
  const s = S();
  document.title = BIZ();
  $('#notice').hidden = !(s.sample_notice === true || s.sample_notice === '1');
  $('#cart-ico').innerHTML = icon('cart');
  $('#menu-btn').innerHTML = icon('menu');
  $('#mclose').innerHTML = icon('close');
  $('#cart-close').innerHTML = icon('close');
  $('#modal-x').innerHTML = icon('close');
  const acct = $('#acct-btn');
  acct.innerHTML = icon(st.admin ? 'settings' : 'user');
  acct.href = st.admin ? '#admin' : '#account';
  acct.setAttribute('aria-label', st.admin ? 'Admin dashboard' : 'My account');
  $('#nav').innerHTML = NAV.map(([h, l, sub]) => sub
    ? `<li class="has-sub"><a href="#${h}" data-nav="${h}">${esc(l)}</a><ul class="sub">${sub.map(([a, b]) => `<li><a href="#${a}">${esc(b)}</a></li>`).join('')}</ul></li>`
    : `<li><a href="#${h}" data-nav="${h}">${esc(l)}</a></li>`).join('');
  $('#mnav-list').innerHTML = NAV.flatMap(([h, l, sub]) => [[h, l], ...(sub ? sub.slice(0, 3).map(([a, b]) => [a, b, 1]) : [])])
    .map(([h, l, isSub]) => `<li><a href="#${h}" class="${isSub ? 'is-sub' : ''}">${esc(l)}</a></li>`).join('')
    + `<li><a href="#account">My Account</a></li>${st.admin ? '<li><a href="#admin">Admin Dashboard</a></li>' : ''}`;
  const wa = $('#wa-float');
  wa.href = waLink(`Hello ${BIZ()}! I'd like to place an order / make an enquiry.`);
  wa.innerHTML = WA + '<span>Chat with us</span>';
  $('#footer').innerHTML = footer();
  renderCart();
  navActive();
}
function navActive() {
  const map = { sweets: 'products', cakes: 'products', bread: 'products', pastries: 'products', 'custom-cake': 'products' };
  const cur = map[st.route] || st.route;
  $$('#nav [data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === cur));
}
function branches() {
  const s = S();
  const list = [[s.address, s.map_link], [s.address_2, s.map_link_2]].filter(([a, m]) => a || safeUrl(m)).map(([a, m]) => ({ address: a || '', map: safeUrl(m) }));
  return list.map((b, i) => ({ ...b, label: list.length > 1 ? `Branch ${i + 1}` : '' }));
}
const branchText = b => `${b.label ? `<strong>${b.label}</strong><br>` : ''}${esc(b.address).replace(/\n/g, '<br>')}`;
function contactLines() {
  const s = S(), out = [];
  branches().forEach(b => out.push(`<li>${icon('pin')}<span>${branchText(b)}${b.map ? `<br><a href="${esc(b.map)}" target="_blank" rel="noopener">Get directions</a>` : ''}</span></li>`));
  if (s.phone) out.push(`<li>${icon('phone')}<span><a href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a></span></li>`);
  if (s.whatsapp) out.push(`<li>${WA}<a href="${esc(waLink('Hello ' + BIZ() + '!'))}" target="_blank" rel="noopener">WhatsApp ${esc(s.whatsapp)}</a></li>`);
  if (s.email) out.push(`<li>${icon('mail')}<span>${esc(s.email)}</span></li>`);
  if (s.hours) out.push(`<li>${icon('clock')}<span>${esc(s.hours).replace(/\n/g, '<br>')}</span></li>`);
  if (!out.length) out.push(`<li>${icon('clock')}<span class="muted-light">Contact details will be published here soon.</span></li>`);
  return `<ul class="contact-list">${out.join('')}</ul>`;
}
function socials() {
  const s = S(), out = [];
  if (safeUrl(s.instagram)) out.push(`<a href="${esc(safeUrl(s.instagram))}" target="_blank" rel="noopener" aria-label="Instagram">${icon('instagram')}</a>`);
  if (safeUrl(s.facebook)) out.push(`<a href="${esc(safeUrl(s.facebook))}" target="_blank" rel="noopener" aria-label="Facebook">${icon('facebook')}</a>`);
  if (s.whatsapp) out.push(`<a href="${esc(waLink('Hello ' + BIZ() + '!'))}" target="_blank" rel="noopener" aria-label="WhatsApp">${WA}</a>`);
  return out.length ? `<div class="socials">${out.join('')}</div>` : '';
}
function brandBlock() { return `<a href="#home" class="brand"><img class="logo-mark" src="img/brand/vsb-logo-128.webp" width="128" height="128" alt=""><span class="brand-text"><span class="brand-name">VSB</span><span class="brand-sub">${esc(BIZ())}</span></span></a>`; }
function footer() {
  return `<div class="container footer-grid">
    <div class="footer-brand">${brandBlock()}<p>Freshly baked. Perfectly delicious. Premium cakes, breads, pastries and treats made to bring a little happiness to every day.</p>${socials()}</div>
    <div><h4>Shop</h4><ul><li><a href="#cakes">Cakes &amp; Custom Cakes</a></li><li><a href="#bread">Bread &amp; Bakery</a></li><li><a href="#pastries">Pastries &amp; Desserts</a></li><li><a href="#products">Full Catalogue</a></li><li><a href="#offers">Special Offers</a></li></ul></div>
    <div><h4>Membership</h4><ul><li><a href="#student-pass">VSB Student Pass</a></li><li><a href="#rewards">Loyalty &amp; Rewards</a></li><li><a href="#account">My Account &amp; Orders</a></li>${st.admin ? '<li><a href="#admin">Admin Dashboard</a></li>' : ''}</ul></div>
    <div><h4>Visit &amp; Contact</h4>${contactLines()}</div>
  </div>
  <div class="container footer-bottom"><span>© ${new Date().getFullYear()} ${esc(BIZ())}. All rights reserved.</span><span><a href="#about">About</a> · <a href="#contact">Contact</a></span></div>`;
}

// cart
function cartLines() {
  return st.cart.map(i => {
    const p = st.products.find(x => x.id === i.id);
    const v = p && p.variants.find(x => x.label === i.variant);
    return { ...i, key: i.id + '|' + i.variant, p, name: p ? p.name : 'Unavailable item', price: v ? Number(v.price) || 0 : 0, ok: !!(p && v && p.available !== false) };
  });
}
function addToCart(id, variant, qty = 1) {
  const p = st.products.find(x => x.id === id); if (!p) return;
  const it = st.cart.find(i => i.id === id && i.variant === variant);
  if (it) it.qty = Math.min(50, it.qty + qty); else st.cart.push({ id, variant, qty });
  saveCart(); renderCart();
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `${icon('check')}<span></span><a href="#checkout">Checkout</a>`; t.querySelector('span').textContent = `${p.name} (${variant}) added`;
  $('#toasts').appendChild(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
}
function renderCart() {
  const lines = cartLines();
  const count = lines.reduce((a, l) => a + l.qty, 0);
  const c = $('#cart-count'); c.textContent = count; c.hidden = !count;
  $('#cart-subtotal').textContent = inr(lines.reduce((a, l) => a + (l.ok ? l.price * l.qty : 0), 0));
  $('#cart-items').innerHTML = lines.length ? lines.map(lineItem).join('') : `<div class="cart-empty">${icon('cart')}<p>Your cart is empty.</p><a href="#products" class="btn btn-outline btn-sm" data-close-cart>Browse products</a></div>`;
  if (st.route === 'checkout' && !typing()) { const box = $('#co-items'); if (box) box.innerHTML = checkoutItems(); updateQuote(); }
}
function lineItem(l) {
  return `<div class="line-item" data-key="${esc(l.key)}"><img src="${esc(imgSrc(l.p))}" alt="" width="64" height="52">
    <div><h4>${esc(l.name)}</h4><div class="meta">${esc(l.variant)} · ${l.ok ? inr(l.price) : 'not available'}</div><button class="remove-btn" data-act="cart-remove">${icon('trash')} Remove</button></div>
    <div class="line-right"><strong>${l.ok ? inr(l.price * l.qty) : '—'}</strong><div class="qty"><button data-act="cart-dec" aria-label="Decrease quantity">${icon('minus')}</button><span>${l.qty}</span><button data-act="cart-inc" aria-label="Increase quantity">${icon('plus')}</button></div></div></div>`;
}
function openCart() { st.cartOpen = true; $('#cart').classList.add('is-open'); $('#cart').setAttribute('aria-hidden', 'false'); $('#cart-backdrop').hidden = false; document.documentElement.style.overflow = 'hidden'; }
function closeCart() { st.cartOpen = false; $('#cart').classList.remove('is-open'); $('#cart').setAttribute('aria-hidden', 'true'); $('#cart-backdrop').hidden = true; document.documentElement.style.overflow = ''; }

// ---------------------------------------------------------------- shared pieces
function dataGate(what = 'menu') {
  if (st.dbState === 'ready' && st.loaded.products && !st.products.length) return `<div class="testimonial-empty">${icon('cake')}<h3>Our ${what} is being prepared</h3><p>Products will appear here shortly. Meanwhile, message us on WhatsApp to order.</p><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${esc(waLink(`Hello ${BIZ()}! I'd like to order.`))}">${WA} Order on WhatsApp</a></div>`;
  if (st.dbState === 'absent') return `<div class="testimonial-empty">${icon('user')}<h3>Sign in to see the live ${what}</h3><p>Open this page while signed in to Claude to browse products and order online. You can still order on WhatsApp.</p><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${esc(waLink(`Hello ${BIZ()}! I'd like to order.`))}">${WA} Order on WhatsApp</a></div>`;
  if (st.dbState === 'timeout' && !st.loaded.products) return `<div class="testimonial-empty">${icon('clock')}<h3>The ${what} is taking longer than usual</h3><p>Please check your connection. It will appear as soon as it loads.</p></div>`;
  if (!st.loaded.products) return `<p class="loading center">Loading the ${what}…</p>`;
  return '';
}
function sectionHead({ eyebrow, title, text, left, link }) {
  return `<div class="section-head ${left ? 'left' : ''}">${eyebrow ? `<span class="eyebrow">${eyebrow}</span>` : ''}<h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${link ? `<a class="link-arrow" href="#${link[0]}">${link[1]} ${icon('arrow')}</a>` : ''}</div>`;
}
function pageHero({ eyebrow, title, text, image, crumbs = [], actions = '', art = '' }) {
  return `<section class="page-hero tone-dark"><div class="container page-hero-inner"><div class="page-hero-copy">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#home">Home</a>${crumbs.map(c => ` <span>/</span> ${c[1] ? `<a href="#${c[1]}">${esc(c[0])}</a>` : `<span aria-current="page">${esc(c[0])}</span>`}`).join('')}</nav>
    ${eyebrow ? `<span class="eyebrow">${eyebrow}</span>` : ''}<h1>${title}</h1>${text ? `<p class="lead">${text}</p>` : ''}${actions}</div>
    ${art ? `<div class="page-hero-art">${art}</div>` : image ? `<div class="page-hero-art"><img src="${image}" alt="" width="520" height="420"></div>` : ''}</div></section>`;
}
function productCard(p, compact) {
  const vs = p.variants.filter(v => v && v.label);
  const first = vs[0] || { label: '', price: 0 };
  const ask = !vs.length;
  const cat = st.cats.find(c => c.id === p.cat);
  const off = p.available === false;
  const variants = vs.length > 1
    ? `<div class="variants" role="radiogroup" aria-label="Choose size">${vs.map((v, i) => `<button type="button" class="variant ${i ? '' : 'is-active'}" data-variant="${esc(v.label)}" data-price="${Number(v.price) || 0}" role="radio" aria-checked="${!i}">${esc(v.label)}</button>`).join('')}</div>`
    : `<div class="variants single"><span class="variant-label">${esc(first.label)}</span></div>`;
  const priceHtml = ask ? '<div class="price price-ask">Price on request</div>' : `<div class="price" data-price-display>${inr(first.price)}</div>`;
  return `<article class="product-card${off ? ' is-unavailable' : ''}" data-product="${esc(p.id)}" data-cat="${esc(p.cat || '')}" data-egg="${p.eggless ? 1 : 0}" data-search="${esc(((p.name || '') + ' ' + (cat ? cat.name : '') + ' ' + (p.description || '')).toLowerCase())}">
    <div class="product-media"><img src="${esc(imgSrc(p))}" alt="${esc(p.name)}" loading="lazy" width="600" height="480">
      <div class="product-tags">${p.badge ? `<span class="tag tag-gold">${esc(p.badge)}</span>` : ''}${p.eggless ? `<span class="tag tag-green">${icon('leaf')}Eggless</span>` : ''}</div>
      ${off ? '<span class="sold-out">Currently unavailable</span>' : ''}</div>
    <div class="product-body">${cat ? `<span class="eyebrow">${esc(cat.name)}</span>` : ''}<h3 class="product-name">${esc(p.name)}</h3>
      ${compact ? '' : `<p class="product-desc">${esc(p.description || '')}</p>`}${ask ? '' : variants}
      <div class="product-foot">${priceHtml}
        <div class="product-actions"><a href="https://wa.me/" target="_blank" rel="noopener" class="btn-wa" data-wa-order aria-label="Order ${esc(p.name)} on WhatsApp" title="Order on WhatsApp">${WA}</a>
        ${ask ? '' : `<button type="button" class="btn btn-primary btn-sm" data-add ${off ? 'disabled' : ''}>${icon('plus')}<span>Add</span></button>`}</div></div></div></article>`;
}
function offerCard(o) {
  const [label, ic] = OFFER_META[o.type] || ['Offer', 'tag'];
  return `<article class="offer-card offer-${esc(o.type || 'offer')}"><div class="offer-icon">${icon(ic)}</div><span class="eyebrow">${label}</span><h3>${esc(o.title)}</h3><p>${esc(o.description)}</p>
    <div class="offer-foot">${o.code ? `<button class="coupon-chip" data-copy="${esc(o.code)}" title="Copy code">${icon('tag')}<span>${esc(o.code)}</span>${icon('copy')}</button>` : ''}${o.until ? `<span class="offer-until">Valid till ${fmtDate(o.until)}</span>` : ''}</div></article>`;
}
const activeOffers = home => st.offers.filter(o => o.active !== false && (!o.until || o.until >= ymd()) && (!home || o.home));
function cardMock() {
  return `<div class="member-card is-mock" aria-label="Sample VSB Student Pass card"><div class="mc-top"><img class="logo-mark mc-logo" src="img/brand/vsb-logo-128.webp" width="128" height="128" alt=""><div><span class="mc-title">Student Pass</span><span class="mc-sub">${esc(BIZ())}</span></div></div>
    <div class="mc-mid"><div><span class="mc-label">Member</span><span class="mc-name">Your Name</span><span class="mc-inst">Your College</span></div><div class="mc-qr">${icon('qr')}</div></div>
    <div class="mc-bot"><div><span class="mc-label">Member No.</span><span class="mc-no">VSB-SP-0000-0000</span></div><div><span class="mc-label">Valid till</span><span>—</span></div></div></div>`;
}
const values = list => `<div class="values">${list.map(([ic, t, d]) => `<div class="value"><div class="value-icon">${icon(ic)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>`;
const steps = list => `<div class="steps">${list.map(([ic, t, d], i) => `<div class="step"><span class="step-no">0${i + 1}</span><div class="step-icon">${icon(ic)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>`;

// ---------------------------------------------------------------- views
function viewHome() {
  const s = S();
  const avail = st.products.filter(p => p.available !== false);
  const best = (avail.some(p => p.bestseller) ? avail.filter(p => p.bestseller) : avail.filter(p => p.featured && p.variants.length && !['cakes', 'pastries'].includes((st.cats.find(c => c.id === p.cat) || {}).section))).slice(0, 8);
  const featured = st.products.filter(p => p.featured && ['cakes', 'pastries'].includes((st.cats.find(c => c.id === p.cat) || {}).section)).slice(0, 4);
  const bread = avail.filter(p => (st.cats.find(c => c.id === p.cat) || {}).section === 'bread').filter((p, i, a) => p.bestseller || a.findIndex(x => x.cat === p.cat) === i).slice(0, 4);
  const offers = activeOffers(true).slice(0, 3);
  const pct = num('student_discount_percent');
  const testis = Array.isArray(s.testimonials) ? s.testimonials.filter(t => t && t.text) : [];
  const gate = dataGate();
  return `
<section class="hero"><div class="hero-glow"></div><div class="container hero-inner">
  <div class="hero-copy"><span class="eyebrow eyebrow-light">${icon('wheat')} Sweets &amp; Bakery</span>
    <h1>Freshly Baked.<br><em>Perfectly Delicious.</em></h1><p class="hero-sub">Every bite brings happiness.</p>
    <p class="hero-text">Traditional sweets, cakes, bread, buns, puffs and savouries. Browse our counter and order for pickup or on WhatsApp.</p>
    <div class="hero-actions"><a href="#products" class="btn btn-gold btn-lg">Shop Now ${icon('arrow')}</a><a href="#sweets" class="btn btn-ghost-light btn-lg">See Our Sweets</a></div>
    <ul class="hero-points"><li>${icon('cake')} Sweets &amp; cakes</li><li>${icon('cap')} Student Pass</li><li>${icon('gift')} Rewards on every order</li></ul></div>
  <div class="hero-art"><div class="hero-plate"><img src="img/hero-cake.svg" alt="A layered chocolate celebration cake on a gold cake stand" width="560" height="560"></div>
    <img class="float f1" src="img/products/macaron-assorted.svg" alt="" width="130" height="104"><img class="float f2" src="img/products/cupcake-strawberry.svg" alt="" width="150" height="120">
    <div class="hero-badge"><span>Sweets</span><strong>&amp;</strong><span>Bakery</span></div></div>
</div></section>
<section class="section explore"><div class="container">
  ${sectionHead({ eyebrow: 'Explore VSB', title: 'Something for every <em>craving</em>', text: 'From traditional sweets to the morning loaf, browse our counter by collection.' })}
  <div class="explore-grid">${[['sweets', 'Sweets', 'Mysore pak, laddus, kova, barfis, jamun and more.', 'sweet-box'], ['cakes', 'Cakes &amp; Custom Cakes', 'Cake pieces, plain cakes, or one designed just for you.', 'cake-redvelvet'], ['bread', 'Bread &amp; Bakery', 'Bread, buns, puffs, rolls and savouries.', 'bread-milk'], ['pastries', 'Pastries &amp; Desserts', 'Cool cakes, cup cakes, dil pasand and biscuits.', 'pastry-chocolate']]
    .map(([h, t, d, img]) => `<a href="#${h}" class="explore-card"><div class="explore-img"><img src="img/products/${img}.svg" alt="" loading="lazy" width="320" height="256"></div><div class="explore-copy"><h3>${t}</h3><p>${d}</p><span class="link-arrow">Explore ${icon('arrow')}</span></div></a>`).join('')}</div>
</div></section>
<section class="section bg-ivory"><div class="container">
  ${sectionHead({ eyebrow: 'From Our Counter', title: 'A taste of <em>VSB</em>', text: 'A few picks from our sweets and bakery counter.', link: ['products', 'View full catalogue'] })}
  ${gate || `<div class="product-grid">${best.map(p => productCard(p)).join('')}</div>`}
</div></section>
<section class="section featured"><div class="container featured-grid">
  <div class="featured-intro"><span class="eyebrow">Cakes &amp; Desserts</span><h2>Made for the moments <em>that matter</em></h2>
    <p>Birthdays, anniversaries, festivals or simply a Tuesday that deserves something sweet. Choose a VSB favourite or tell us your idea and we'll bake a cake that's entirely yours.</p>
    <div class="featured-ctas"><a href="#custom-cake" class="btn btn-primary">Design a Custom Cake ${icon('arrow')}</a><a href="#cakes" class="btn btn-outline">Browse Cakes</a></div>
    <ul class="check-list"><li>${icon('check')} Tell us the flavour, size and design</li><li>${icon('check')} Ask us about eggless options</li><li>${icon('check')} Share reference photos on WhatsApp</li></ul></div>
  <div class="product-grid two">${featured.map(p => productCard(p, true)).join('')}</div>
</div></section>
<section class="section bread-band"><div class="container">
  <div class="bread-head"><div><span class="eyebrow">${icon('wheat')} Fresh From the Oven</span><h2>Freshly baked <em>bread &amp; bakery</em></h2></div>
    <p>Bread, toast, buns, puffs, rolls and savouries from our counter.</p><a href="#bread" class="link-arrow">Shop bread &amp; bakery ${icon('arrow')}</a></div>
  <div class="product-grid">${bread.map(p => productCard(p, true)).join('')}</div>
</div></section>
${offers.length ? `<section class="section"><div class="container">${sectionHead({ eyebrow: 'Today’s Special Offers', title: 'Sweet deals, <em>freshly served</em>', link: ['offers', 'See all offers'] })}<div class="offer-grid">${offers.map(offerCard).join('')}</div></div></section>` : ''}
<section class="section student-band"><div class="container student-grid">
  <div class="student-copy"><span class="eyebrow eyebrow-light">${icon('cap')} VSB Student Pass</span><h2>Student life just got <em>sweeter</em></h2>
    <p>Register with your college or school ID and get a digital membership card with ${pct ? `<strong>${pct}% off</strong> every order` : 'exclusive savings on every order'}, birthday treats and referral rewards.</p>
    <ul class="check-list light"><li>${icon('check')} Digital card with QR code</li><li>${icon('check')} Discount applied automatically at checkout</li><li>${icon('check')} Birthday benefits &amp; refer-a-friend rewards</li></ul>
    <a href="#student-pass" class="btn btn-gold btn-lg">Get Your Student Pass ${icon('arrow')}</a></div>
  <div>${cardMock()}</div>
</div></section>
<section class="section"><div class="container">
  ${sectionHead({ eyebrow: 'Loyalty &amp; Rewards', title: 'Every order brings you <em>closer to a treat</em>' })}
  ${steps([['user', 'Join free', 'Create your VSB profile in seconds with your name and mobile number.'], ['star', 'Earn points', `Collect 1 point for every ₹${num('earn_rupees_per_point')} you spend online.`], ['gift', 'Enjoy rewards', 'Redeem points at checkout, plus birthday and referral bonuses.']])}
  <div class="center mt-lg"><a href="#rewards" class="btn btn-outline">Explore Rewards ${icon('arrow')}</a></div>
</div></section>
<section class="section bg-ivory testimonials"><div class="container">
  ${sectionHead({ eyebrow: 'Kind Words', title: 'Loved by <em>our customers</em>' })}
  ${testis.length ? `<div class="testimonial-grid">${testis.map(t => { const r = Math.max(1, Math.min(5, Number(t.rating) || 5)); return `<figure class="testimonial"><div class="stars" aria-label="${r} out of 5">${Array.from({ length: 5 }, (_, i) => `<span class="${i < r ? 'on' : ''}">${icon('star')}</span>`).join('')}</div><blockquote>“${esc(t.text)}”</blockquote><figcaption>${esc(t.name)}</figcaption></figure>`; }).join('')}</div>`
    : `<div class="testimonial-empty">${icon('heart')}<h3>Tasted something you loved?</h3><p>We'd love to hear about it. Share your experience and it may be featured here.</p><a href="#contact" class="btn btn-outline">Share Your Feedback</a></div>`}
</div></section>
<section class="section visit"><div class="container visit-grid">
  <div class="visit-copy"><span class="eyebrow">Visit VSB</span><h2>Come say <em>hello</em></h2><p>Pick up your order, browse the counter, or just follow the smell of fresh baking.</p>${contactLines()}${socials()}
    <div class="visit-ctas"><a href="#contact" class="btn btn-primary">Contact Us</a>${branches().filter(b => b.map).map(b => `<a href="${esc(b.map)}" target="_blank" rel="noopener" class="btn btn-outline">${b.label ? b.label + ' directions' : 'Get Directions'}</a>`).join('')}</div></div>
  <div class="map-frame">${mapBox()}</div>
</div></section>`;
}
function mapBox() {
  const bs = branches();
  if (!bs.length) return `<div class="map-placeholder">${icon('pin')}<p>Our store location will appear here.</p></div>`;
  return `<div class="map-placeholder">${icon('pin')}${bs.map(b => `<p>${branchText(b)}</p>${b.map ? `<a href="${esc(b.map)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Open ${b.label || 'location'} in Google Maps</a>` : ''}`).join('<span style="display:block;height:.8rem"></span>')}</div>`;
}

function viewAbout() {
  return `${pageHero({ eyebrow: 'About VSB', title: 'Baked with care.<br><em>Shared with joy.</em>', text: `${esc(BIZ())} exists for one simple reason: to make every day a little more delicious, without making it expensive.`, image: 'img/products/cake-rasmalai.svg', crumbs: [['About VSB']] })}
<section class="section"><div class="container split"><div><span class="eyebrow">Our Story</span><h2>A neighbourhood bakery with <em>premium standards</em></h2>
  <p>We believe great baking shouldn't be reserved for special occasions. A soft loaf in the morning, a warm puff with evening chai, a cake that makes a birthday unforgettable: these small moments are where happiness lives.</p>
  <p>That's why everything at VSB is guided by the same promise: premium quality, honest pricing, real freshness and taste that keeps you coming back.</p>
  <a href="#products" class="btn btn-primary mt">Explore Our Bakes ${icon('arrow')}</a></div>
  <div class="about-collage">${['bread-multigrain', 'cake-blackforest', 'cookie-chocolate', 'puff-veg'].map(i => `<img src="img/products/${i}.svg" alt="" loading="lazy" width="300" height="240">`).join('')}</div></div></section>
<section class="section bg-ivory"><div class="container">${sectionHead({ eyebrow: 'What We Stand For', title: 'The VSB <em>promise</em>' })}
  ${values([['sparkle', 'Premium Quality', 'Carefully chosen ingredients and recipes we are proud to put our name on.'], ['tag', 'Affordable Pricing', 'Premium shouldn\'t mean out of reach. Fair prices, every single day.'], ['wheat', 'Freshness First', 'Baked in batches so what reaches your hands is as fresh as it can be.'], ['heart', 'Delicious Taste', 'Flavours that feel familiar and special at the same time.'], ['shield', 'Customer Satisfaction', 'If something isn\'t right, tell us. We\'ll make it right.'], ['users', 'Community', 'Student Pass and loyalty rewards that say thank you for coming back.']])}</div></section>
<section class="section cta-band"><div class="container cta-inner"><div><h2>Planning a celebration?</h2><p>Tell us about your occasion and we'll help you create the perfect cake.</p></div><a href="#custom-cake" class="btn btn-gold btn-lg">Order a Custom Cake ${icon('arrow')}</a></div></section>`;
}

function catalogue(section, withTools) {
  const cats = st.cats.filter(c => !section || c.section === section);
  const gate = dataGate();
  const blocks = cats.map(c => {
    const items = st.products.filter(p => p.cat === c.id);
    if (!items.length) return '';
    return `<section class="cat-block" id="cat-${esc(c.id)}" data-cat-block="${esc(c.id)}"><div class="cat-head"><h2>${esc(c.name)}</h2>${c.description ? `<p>${esc(c.description)}</p>` : ''}</div><div class="product-grid">${items.map(p => productCard(p)).join('')}</div></section>`;
  }).join('');
  return `<div class="cat-nav-wrap"><div class="container"><nav class="cat-nav" aria-label="Categories"><button type="button" class="chip ${st.catFilter ? '' : 'is-active'}" data-filter="">All</button>${cats.map(c => `<button type="button" class="chip ${st.catFilter === c.id ? 'is-active' : ''}" data-filter="${esc(c.id)}">${esc(c.name)}</button>`).join('')}</nav></div></div>
  <section class="section catalogue"><div class="container">
    ${withTools ? `<div class="catalogue-tools"><label class="search-box">${icon('search')}<input type="search" id="q" placeholder="Search sweets, cakes, puffs…" aria-label="Search products"></label>${st.products.some(p => p.eggless) ? '<label class="toggle"><input type="checkbox" id="egg-only"> <span>Eggless only</span></label>' : ''}</div>` : ''}
    ${gate || `<p class="empty-state" id="no-results" hidden>No products match. Try another word.</p>${blocks || '<p class="empty-state">No products here yet.</p>'}`}
  </div></section>`;
}
function applyFilter() {
  if (!$('[data-cat-block]')) return;
  const q = ($('#q') || {}).value ? $('#q').value.trim().toLowerCase() : '';
  const egg = !!($('#egg-only') || {}).checked;
  let shown = 0;
  $$('[data-cat-block]').forEach(b => {
    let n = 0;
    $$('[data-product]', b).forEach(c => { const ok = (!q || c.dataset.search.includes(q)) && (!egg || c.dataset.egg === '1'); c.hidden = !ok; if (ok) n++; });
    b.hidden = !n || (st.catFilter && b.dataset.catBlock !== st.catFilter);
    if (!b.hidden) shown += n;
  });
  const nr = $('#no-results'); if (nr) nr.hidden = shown > 0;
}
function viewProducts() {
  return pageHero({ eyebrow: 'Our Products', title: 'The VSB <em>Catalogue</em>', text: 'Sweets, cakes, bread, buns, puffs, biscuits, savouries and more. Add to cart and order for pickup, or simply order on WhatsApp.', image: 'img/products/sweet-box.svg', crumbs: [['Our Products']] }) + catalogue('', true);
}
function viewCakes() {
  return pageHero({ eyebrow: 'Cakes &amp; Custom Cakes', title: 'Cakes for every <em>celebration</em>', text: 'Cake pieces and plain cakes from our counter, or tell us about the cake you want for your celebration.', image: 'img/products/cake-rainbow.svg', crumbs: [['Our Products', 'products'], ['Cakes & Custom Cakes']], actions: `<a href="#custom-cake" class="btn btn-gold btn-lg">Design a Custom Cake ${icon('arrow')}</a>` }) + catalogue('cakes') + customCakeForm();
}
function viewBread() { return pageHero({ eyebrow: 'Bread &amp; Bakery', title: 'Fresh bread &amp; <em>everyday bakes</em>', text: 'Bread, toast, buns, veg, egg and chicken puffs, rolls and savouries.', image: 'img/products/bread-wheat.svg', crumbs: [['Our Products', 'products'], ['Bread & Bakery']] }) + catalogue('bread'); }
function viewSweets() { return pageHero({ eyebrow: 'Sweets', title: 'Traditional <em>sweets</em>', text: 'Mysore pak, laddus, jangeri, kova, barfis, jamun, rasagulla and more, sold by weight or by the box.', image: 'img/products/sweet-box.svg', crumbs: [['Our Products', 'products'], ['Sweets']] }) + catalogue('sweets'); }
function viewPastries() { return pageHero({ eyebrow: 'Pastries &amp; Desserts', title: 'Little luxuries, <em>big smiles</em>', text: 'Cool cakes, cup cakes, dil pasand, donuts and biscuits.', image: 'img/products/pastry-redvelvet.svg', crumbs: [['Our Products', 'products'], ['Pastries & Desserts']] }) + catalogue('pastries'); }

function customCakeForm() {
  const me = st.me || {};
  const opt = (arr) => arr.map(o => `<option>${o}</option>`).join('');
  return `<section class="section bg-ivory" id="custom"><div class="container split">
  <div><span class="eyebrow">${icon('cake')} Custom Cakes</span><h2>Your idea, <em>beautifully baked</em></h2>
    <p>Birthdays, weddings, anniversaries, baby showers, corporate events: share your occasion, flavour and design ideas, and our team will get back to you to confirm details and pricing.</p>
    <ul class="check-list"><li>${icon('check')} Choose flavour, size and design</li><li>${icon('check')} Ask us about eggless options</li><li>${icon('check')} Share reference photos on WhatsApp</li><li>${icon('check')} Order early so we can confirm availability</li></ul></div>
  <form class="form card" data-form="custom-cake" novalidate><h3>Request a custom cake</h3>
    <div class="field-row"><label class="field"><span>Your name</span><input id="cc-name" name="name" required autocomplete="name" value="${esc(me.name || '')}"></label><label class="field"><span>Mobile number</span><input id="cc-mobile" name="mobile" type="tel" inputmode="numeric" required autocomplete="tel" value="${esc(me.mobile || '')}"></label></div>
    <div class="field-row"><label class="field"><span>Occasion</span><select id="cc-occ" name="occasion">${opt(['Birthday', 'Anniversary', 'Wedding', 'Baby shower', 'Corporate event', 'Festival', 'Other'])}</select></label><label class="field"><span>Date needed</span><input id="cc-date" name="date" type="date" min="${ymd()}"></label></div>
    <div class="field-row"><label class="field"><span>Flavour</span><select id="cc-flav" name="flavour">${opt(['Chocolate', 'Vanilla', 'Black Forest', 'Red Velvet', 'Butterscotch', 'Strawberry', 'Pineapple', 'Orange', 'Honey', 'Not sure, suggest one'])}</select></label><label class="field"><span>Approx. weight</span><select id="cc-wt" name="weight">${opt(['500 g', '1 kg', '1.5 kg', '2 kg', '3 kg+'])}</select></label></div>
    <div class="field-row"><label class="field"><span>Message on cake</span><input id="cc-msg" name="message_on_cake" maxlength="60" placeholder="e.g. Happy Birthday Ananya"></label><label class="field"><span>Eggless?</span><select id="cc-egg" name="eggless"><option>No preference</option><option>Yes, eggless</option></select></label></div>
    <label class="field"><span>Design ideas</span><textarea id="cc-design" name="design" rows="3" maxlength="1000" placeholder="Theme, colours, toppers, tiers…"></textarea></label>
    <p class="form-error" data-form-error hidden></p>
    <button class="btn btn-primary btn-block" type="submit">${canSave() ? 'Send Request' : `${WA} Send Request on WhatsApp`}</button>
    <p class="tiny center">${canSave() ? 'We’ll also open WhatsApp so you can share reference photos.' : 'Your request opens in WhatsApp, ready to send.'}</p>
  </form></div></section>`;
}

function viewOffers() {
  const offers = activeOffers(false);
  return `${pageHero({ eyebrow: 'Special Offers', title: 'Sweet savings, <em>all season</em>', text: 'Festival specials, birthday treats, combo deals and member-only offers. Use the code at checkout where shown.', image: 'img/products/macaron-assorted.svg', crumbs: [['Special Offers']] })}
<section class="section"><div class="container">${!st.loaded.offers && st.dbState !== 'absent' ? '<p class="loading center">Loading offers…</p>' : offers.length ? `<div class="offer-grid">${offers.map(offerCard).join('')}</div>` : '<p class="empty-state">New offers are coming soon. Check back shortly!</p>'}</div></section>
<section class="section bg-ivory"><div class="container split-2">
  <div class="promo-tile">${icon('cap')}<h3>Students save on every order</h3><p>Get the VSB Student Pass and your discount applies automatically at checkout.</p><a href="#student-pass" class="link-arrow">Get Student Pass ${icon('arrow')}</a></div>
  <div class="promo-tile">${icon('share')}<h3>Refer friends, earn points</h3><p>Share your referral code. When your friend completes their first order, you both get bonus points.</p><a href="#rewards" class="link-arrow">Loyalty &amp; Rewards ${icon('arrow')}</a></div>
</div></section>`;
}

// ---- customer identity helpers
function activePass() { const sp = st.account && st.account.student; return sp && sp.status === 'approved' && sp.validUntil >= ymd() ? sp : null; }
function pendingRedeem() { const s = (st.account && st.account.statuses) || {}; return st.orders.filter(o => !s[o.id]).reduce((a, o) => a + (Number(o.pointsUsed) || 0), 0); }
function availablePoints() { return Math.max(0, ((st.account && Number(st.account.points)) || 0) - pendingRedeem()); }
function orderStatus(o) { const s = st.account && st.account.statuses && st.account.statuses[o.id]; return s || { status: 'placed', events: [{ status: 'placed', at: o.createdAt }] }; }

function signInGate(text) {
  if (st.dbState === 'absent' || (st.user === null && st.db === null && st.dbState !== 'loading')) return `<div class="card gate">${icon('user')}<h3>Sign in to continue</h3><p class="muted">${text} Open this page while signed in to Claude.</p></div>`;
  if (!st.uid || !st.meLoaded) return `<p class="loading center">Loading your account…</p>`;
  return '';
}
function profileForm(heading, sub) {
  const me = st.me || {};
  return `<form class="form card" data-form="profile" novalidate><h3>${esc(heading)}</h3><p class="muted">${esc(sub)}</p>
    <div class="field-row"><label class="field"><span>Full name</span><input id="pf-name" name="name" required autocomplete="name" maxlength="80" value="${esc(me.name || '')}"></label>
      <label class="field"><span>Mobile number</span><input id="pf-mobile" name="mobile" type="tel" inputmode="numeric" required autocomplete="tel" placeholder="10-digit mobile" value="${esc(me.mobile || '')}"></label></div>
    <div class="field-row"><label class="field"><span>Birthday <em>(for birthday rewards, set once)</em></span><input id="pf-dob" name="dob" type="date" max="${ymd()}" value="${esc(me.dob || '')}" ${me.dob ? 'disabled' : ''}></label>
      <label class="field"><span>Email <em>(optional)</em></span><input id="pf-email" name="email" type="email" autocomplete="email" maxlength="120" value="${esc(me.email || '')}"></label></div>
    ${st.me ? '' : `<label class="field"><span>Friend's referral code <em>(optional)</em></span><input id="pf-ref" name="ref" autocomplete="off" maxlength="12" placeholder="VSB…"></label>`}
    <p class="form-error" data-form-error hidden></p>
    <button class="btn btn-primary ${st.me ? '' : 'btn-block'}" type="submit">${st.me ? 'Save profile' : 'Create my VSB profile'}</button>
    ${st.me ? '' : `<p class="tiny">Your profile uses your Claude sign-in, so there is no password to remember. You get ${num('signup_bonus_points')} welcome points.</p>`}</form>`;
}

function viewRewards() {
  const g = st.uid && st.meLoaded ? '' : signInGate('Your points and rewards are saved to your account.');
  return `${pageHero({ eyebrow: 'Loyalty &amp; Rewards', title: 'Rewards that taste <em>even better</em>', text: 'Join VSB Rewards for free. Earn points on every order, redeem them for discounts, and enjoy birthday and referral bonuses.', image: 'img/products/cupcake-chocolate.svg', crumbs: [['Loyalty & Rewards']] })}
<section class="section"><div class="container"><div class="reward-rules">
  ${[['star', `1 point per ₹${num('earn_rupees_per_point')}`, 'Earn points automatically when your online order is completed.'], ['tag', `1 point = ₹${num('point_value_rupees')}`, `Redeem from ${num('min_redeem_points')} points, up to ${num('max_redeem_percent')}% of any order.`], ['gift', `${num('signup_bonus_points')} welcome points`, 'Added to your account after you create your profile.'], ['cake', `${num('birthday_bonus_points')} birthday points`, 'Claim a birthday reward every year during your birthday month.'], ['share', `${num('referral_bonus_points')} referral points`, 'For you and your friend when they complete their first order.'], ['sparkle', 'Member offers', 'Exclusive coupons and early access to seasonal specials.']]
    .map(([ic, t, d]) => `<div class="rule"><div class="value-icon">${icon(ic)}</div><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}
</div></div></section>
<section class="section bg-ivory"><div class="container ${st.me ? '' : 'narrow'}">${g || (st.me ? dashboard(false) : profileForm('Join VSB Rewards', 'Create your free profile to start earning points today.'))}</div></section>`;
}
function viewAccount() {
  const g = st.uid && st.meLoaded ? '' : signInGate('Your orders, points and Student Pass are saved to your account.');
  return `<section class="section account-section"><div class="container ${st.me ? '' : 'narrow'}">${g || (st.me ? dashboard(true) : profileForm('Welcome to VSB', 'Create your free profile to order online, track orders and earn rewards.'))}</div></section>`;
}
function dashboard(full) {
  const me = st.me, acc = st.account || {};
  const pts = availablePoints();
  const year = new Date().getFullYear(), month = new Date().getMonth() + 1;
  const bMonth = me.dob ? Number(me.dob.slice(5, 7)) : 0;
  const claimed = (acc.birthdayYears || []).includes(year);
  const requested = Number(me.birthdayClaim) === year && !claimed;
  const sp = acc.student, app = me.student;
  const ledger = Array.isArray(acc.ledger) ? acc.ledger : [];
  const share = `Join me at ${BIZ()}! Use my referral code ${me.refCode} when you create your VSB profile and we both earn reward points.`;
  return `<div class="dash">
  <div class="dash-head"><div><span class="eyebrow">My VSB</span><h2>Hello, <em>${esc(String(me.name || '').split(' ')[0] || 'there')}</em></h2></div>
    <div style="display:flex;gap:.5rem;flex-wrap:wrap">${st.admin ? '<a href="#admin" class="btn btn-gold btn-sm">Admin Dashboard</a>' : ''}<a href="#products" class="btn btn-outline btn-sm">Order now</a></div></div>
  <div class="dash-grid">
    <div class="points-card"><span class="label">Reward points</span><div class="big">${pts.toLocaleString('en-IN')}</div><p>Worth ${inr(pts * num('point_value_rupees'))}. ${st.account ? (pts >= num('min_redeem_points') ? 'Ready to redeem at checkout.' : `Redeem from ${num('min_redeem_points')} points.`) : 'Your welcome points are added once our team activates your account.'}</p></div>
    <div class="card"><h3>${icon('share')} Refer &amp; earn</h3><p class="muted">When a friend completes their first order with your code, you both get ${num('referral_bonus_points')} points.</p>
      <div class="ref-code"><span>${esc(me.refCode)}</span><button class="icon-btn" data-copy="${esc(me.refCode)}" aria-label="Copy code">${icon('copy')}</button></div>
      <a class="btn btn-whatsapp btn-sm btn-block" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(share)}">${WA} Share on WhatsApp</a>
      <p class="tiny">${plural(Number(acc.referrals) || 0, 'friend')} rewarded so far</p></div>
    <div class="card"><h3>${icon('gift')} Birthday reward</h3>
      ${!me.dob ? `<p class="muted">Add your birthday in your profile to receive ${num('birthday_bonus_points')} bonus points every year.</p><a href="#account" class="link-arrow">Add birthday</a>`
        : claimed ? '<p class="muted">You\'ve received this year\'s birthday reward. See you next year!</p>'
        : requested ? '<p class="muted">Claim received. Your birthday points will be added shortly.</p>'
        : bMonth === month ? `<p>Happy birthday month! Claim your <strong>${num('birthday_bonus_points')} bonus points</strong>.</p><button class="btn btn-gold btn-block" data-act="claim-birthday">Claim birthday reward</button>`
        : `<p class="muted">Your ${num('birthday_bonus_points')}-point reward unlocks in ${parseDay(me.dob).toLocaleDateString('en-IN', { month: 'long' })}.</p>`}</div>
    <div class="card"><h3>${icon('cap')} Student Pass</h3><p class="muted" style="margin:0">${sp && sp.status === 'approved' ? `${sp.validUntil >= ymd() ? 'Active' : 'Expired'} · ${esc(sp.memberNo)} · valid till ${fmtDate(sp.validUntil)}` : app ? 'Application under review' : 'Are you a student? Save on every order.'}</p><a href="#student-pass" class="link-arrow mt">${sp || app ? 'View Student Pass' : 'Apply now'} ${icon('arrow')}</a></div>
  </div>
  <div class="card"><h3>Your orders</h3>${st.orders.length ? st.orders.map(orderCard).join('') : '<p class="muted">No orders yet. <a href="#products" class="link-arrow">Start shopping</a></p>'}</div>
  <div class="dash-grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">
    <div class="card"><h3>Points activity</h3>${ledger.length ? `<table class="list-table"><tbody>${ledger.slice(0, 40).map(l => `<tr><td>${esc(l.reason)}<br><span class="tiny">${fmtDT(l.at)}</span></td><td style="text-align:right" class="${l.delta > 0 ? 'plus' : 'minus'}">${l.delta > 0 ? '+' : ''}${Number(l.delta) || 0}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No activity yet.</p>'}</div>
    ${full ? profileForm('Profile', 'Keep your details up to date so we can reach you about orders.') : ''}
  </div></div>`;
}
function orderCard(o) {
  const s = orderStatus(o);
  const flow = FLOW(o.mode);
  const idx = flow.indexOf(s.status);
  return `<details class="order-track" ${o.id === (st.lastOrder && st.lastOrder.id) ? 'open' : ''}><summary class="dash-head" style="cursor:pointer;padding:.7rem 0;border-top:1px solid var(--line)"><div><strong class="mono">${esc(o.id)}</strong><br><span class="tiny" style="margin:0">${fmtDT(o.createdAt)} · ${inr(o.total)}</span></div><span class="status-pill s-${esc(s.status)}">${esc(STATUS[s.status] || s.status)}</span></summary>
    ${s.status === 'cancelled' ? '<p class="form-error">This order has been cancelled. Please contact us if you have questions.</p>' : `<div class="progress-steps">${flow.map((k, i) => `<div class="${i <= idx ? 'done' : ''}">${STATUS[k]}</div>`).join('')}</div>`}
    <table class="list-table"><tbody>${(o.items || []).map(l => `<tr><td>${esc(l.name)} <span class="muted">(${esc(l.variant)})</span> × ${Number(l.qty) || 0}</td><td style="text-align:right">${inr(l.price * l.qty)}</td></tr>`).join('')}
      <tr><td><strong>Total</strong> <span class="muted">· ${o.mode === 'delivery' ? 'Delivery' : 'Store pickup'} · ${esc(PAYMENT[o.payment] || '')}</span></td><td style="text-align:right"><strong>${inr(o.total)}</strong></td></tr></tbody></table>
    <ul class="timeline">${(s.events || []).map((ev, i, a) => `<li class="${i === a.length - 1 ? 'current' : 'done'}"><strong>${esc(STATUS[ev.status] || ev.status)}</strong><span>${fmtDT(ev.at)}${ev.note ? ' · ' + esc(ev.note) : ''}</span></li>`).join('')}</ul>
    <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${esc(waLink(`Hello ${BIZ()}! About my order ${o.id}.`))}">${WA} Ask about this order</a></details>`;
}

function viewStudent() {
  const pct = num('student_discount_percent');
  const g = st.uid && st.meLoaded ? '' : signInGate('Your Student Pass is saved to your account.');
  return `<section class="page-hero tone-dark student-hero"><div class="container page-hero-inner"><div class="page-hero-copy">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#home">Home</a> <span>/</span> <span aria-current="page">Student Pass</span></nav>
    <span class="eyebrow">${icon('cap')} VSB Student Pass</span><h1>The membership made <em>for students</em></h1>
    <p class="lead">${pct ? `Save <strong>${pct}%</strong> on every order` : 'Exclusive savings on every order'}, enjoy birthday benefits, and earn rewards when your friends join. Free for school and college students.</p>
    <button class="btn btn-gold btn-lg" data-act="goto-apply">Apply Now ${icon('arrow')}</button></div><div class="page-hero-art">${cardMock()}</div></div></section>
<section class="section"><div class="container">${sectionHead({ eyebrow: 'Member Benefits', title: 'Why students <em>love</em> the pass' })}
  ${values([['tag', 'Exclusive Discounts', pct ? `${pct}% off every online order, applied automatically at checkout.` : 'Member-only pricing applied automatically at checkout.'], ['qr', 'Digital Membership Card', 'A premium digital card with your unique member number and QR code. Show it in store.'], ['cake', 'Birthday Benefits', `Claim ${num('birthday_bonus_points')} bonus points in your birthday month.`], ['share', 'Referral Programme', `Earn ${num('student_referral_points')} points for every friend whose Student Pass is approved with your code.`], ['sparkle', 'Student-only Offers', 'Access special coupons and deals reserved for Student Pass members.'], ['shield', `Valid ${num('student_validity_months')} Months`, 'Renew easily with your current student ID when your pass expires.']])}</div></section>
<section class="section bg-ivory"><div class="container">${sectionHead({ eyebrow: 'How It Works', title: 'Three steps to <em>sweeter savings</em>' })}
  ${steps([['user', 'Create your profile', 'Add your name and mobile number. Your Claude sign-in keeps it secure.'], ['cap', 'Verify your student ID', 'Fill in your details and upload a clear photo of your college or school ID card.'], ['qr', 'Get your digital card', 'Once our team approves your application, your card and QR code appear right here.']])}</div></section>
<section class="section" id="apply"><div class="container ${activePassOrAny() ? '' : 'narrow'}">${g || (st.me ? studentPanel() : profileForm('Apply for your Student Pass', 'First, create your free VSB profile. It takes under a minute.'))}</div></section>`;
}
const activePassOrAny = () => !!(st.account && st.account.student && st.account.student.status === 'approved');
function studentPanel() {
  const me = st.me, app = me.student, sp = st.account && st.account.student;
  const decidedAfterApply = sp && app && String(sp.decidedAt || '') >= String(app.appliedAt || '');
  if (sp && sp.status === 'approved' && decidedAfterApply !== false) {
    const expired = sp.validUntil < ymd();
    const share = `Get the VSB Student Pass at ${BIZ()} and save on every order! Use my code ${me.refCode} when you apply.`;
    const qrText = `${BIZ()} Student Pass\n${sp.memberNo}\n${sp.name || app.name}\n${sp.institution || app.institution}\nValid till ${sp.validUntil}`;
    return `<div class="pass-wrap"><div>
      <div class="member-card is-live ${expired ? 'is-expired' : ''}"><div class="mc-top"><img class="logo-mark mc-logo" src="img/brand/vsb-logo-128.webp" width="128" height="128" alt=""><div><span class="mc-title">Student Pass</span><span class="mc-sub">${esc(BIZ())}</span></div></div>
        <div class="mc-mid"><div><span class="mc-label">Member</span><span class="mc-name">${esc(sp.name || app.name)}</span><span class="mc-inst">${esc(sp.institution || app.institution)}${app.course ? ' · ' + esc(app.course) : ''}</span></div><div class="mc-qr" data-qr="${esc(qrText)}"></div></div>
        <div class="mc-bot"><div><span class="mc-label">Member No.</span><span class="mc-no">${esc(sp.memberNo)}</span></div><div style="text-align:right"><span class="mc-label">Valid till</span><span>${fmtDate(sp.validUntil)}</span></div></div></div>
      <div class="pass-actions" style="justify-content:center"><button class="btn btn-outline btn-sm" data-act="big-qr" data-text="${esc(qrText)}">${icon('qr')} Show large QR</button><button class="btn btn-outline btn-sm" data-copy="${esc(sp.memberNo)}">${icon('copy')} Copy member no.</button></div></div>
      <div><span class="eyebrow">${icon('cap')} ${expired ? 'Pass expired' : 'Active member'}</span><h2>Your <em>Student Pass</em></h2>
        ${expired ? '<p class="muted">Your pass has expired. Re-apply below with your current student ID to renew.</p>' : `<p class="muted">Your <strong>${num('student_discount_percent')}% student discount</strong> is applied automatically when you order here. In store, show this card or its QR code at the counter.</p>`}
        <div class="card mt"><h3 style="font-size:1.25rem">${icon('share')} Refer a friend</h3><p class="muted">Friends who apply with your code earn you ${num('student_referral_points')} points when they're approved.</p>
          <div class="ref-code"><span>${esc(me.refCode)}</span><button class="icon-btn" data-copy="${esc(me.refCode)}" aria-label="Copy code">${icon('copy')}</button></div>
          <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(share)}">${WA} Share with friends</a></div>
        <div class="pass-actions"><a href="#products" class="btn btn-primary">Start ordering</a><a href="#account" class="btn btn-outline">My account</a></div>
        ${expired ? `<div class="mt">${studentForm(null)}</div>` : ''}</div></div>`;
  }
  if (app && (!sp || !decidedAfterApply)) {
    return `<div class="card student-status"><div class="status-icon">${icon('clock')}</div><h3>Application under review</h3>
      <p class="muted">Thanks, ${esc(String(app.name || '').split(' ')[0])}! Our team is verifying your student ID. Your digital card will appear here once approved.</p>
      <dl class="kv"><dt>Institution</dt><dd>${esc(app.institution)}</dd><dt>Submitted</dt><dd>${fmtDT(app.appliedAt)}</dd><dt>ID photo</dt><dd>${app.idAsset ? 'Uploaded' : 'Not uploaded: please share it on WhatsApp'}</dd></dl>
      <a class="btn btn-whatsapp mt" target="_blank" rel="noopener" href="${esc(waLink(`Hello ${BIZ()}! I've applied for the VSB Student Pass (${app.name}, ${app.institution}).`))}">${WA} Message us on WhatsApp</a></div>`;
  }
  return studentForm(sp && (sp.status === 'rejected' || sp.status === 'revoked') ? sp : null);
}
function studentForm(prev) {
  const me = st.me, a = me.student || {};
  return `<form class="form card" data-form="student" novalidate><h3>Student Pass application</h3>
    ${prev ? `<p class="form-error">Your previous application wasn't approved${prev.note ? ': ' + esc(prev.note) : ''}. Please re-apply below.</p>` : '<p class="muted">Fill in your details exactly as they appear on your student ID.</p>'}
    <div class="field-row"><label class="field"><span>Student name</span><input id="sp-name" name="name" required maxlength="80" value="${esc(a.name || me.name || '')}"></label><label class="field"><span>Mobile number</span><input id="sp-mobile" name="mobile" type="tel" inputmode="numeric" required value="${esc(a.mobile || me.mobile || '')}"></label></div>
    <div class="field-row"><label class="field"><span>College / school name</span><input id="sp-inst" name="institution" required maxlength="120" value="${esc(a.institution || '')}"></label><label class="field"><span>Course / class <em>(optional)</em></span><input id="sp-course" name="course" maxlength="80" placeholder="e.g. B.Com 2nd year" value="${esc(a.course || '')}"></label></div>
    <div class="field-row"><label class="field"><span>Student ID number</span><input id="sp-idno" name="idNo" required maxlength="40" value="${esc(a.idNo || '')}"></label><label class="field"><span>Friend's referral code <em>(optional)</em></span><input id="sp-ref" name="ref" maxlength="12" placeholder="VSB…" value="${esc(a.ref || '')}"></label></div>
    ${st.assets ? '<label class="field"><span>Photo of student ID card <em>(JPG, PNG or WebP, max 5 MB)</em></span><input id="sp-file" name="idImage" type="file" accept="image/jpeg,image/png,image/webp" required></label>'
      : '<p class="note-line">Photo upload isn\'t available on this device. After submitting, send a photo of your ID on WhatsApp so we can verify it.</p>'}
    <label class="toggle" style="font-weight:500;font-size:.85rem"><input type="checkbox" id="sp-consent" name="consent" required> <span>I confirm I'm a current student and the details above are accurate. My ID is used only to verify my membership.</span></label>
    <p class="form-error" data-form-error hidden></p>
    <button class="btn btn-primary btn-block btn-lg" type="submit">Submit Application</button></form>`;
}

function viewContact() {
  const s = S(), me = st.me || {};
  return `${pageHero({ eyebrow: 'Contact Us', title: 'We\'d love to <em>hear from you</em>', text: 'Questions, custom orders, bulk enquiries or feedback: reach us on WhatsApp, call, or send a message below.', crumbs: [['Contact Us']] })}
<section class="section"><div class="container contact-grid"><div class="contact-cards">
  <a class="contact-card" href="${esc(waLink(`Hello ${BIZ()}!`))}" target="_blank" rel="noopener">${WA}<div><h3>WhatsApp</h3><p>${s.whatsapp ? esc(s.whatsapp) : 'Open WhatsApp'}</p></div></a>
  ${s.phone ? `<a class="contact-card" href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${icon('phone')}<div><h3>Call us</h3><p>${esc(s.phone)}</p></div></a>` : ''}
  ${s.email ? `<div class="contact-card">${icon('mail')}<div><h3>Email</h3><p>${esc(s.email)}</p></div></div>` : ''}
  <div class="contact-card">${icon('clock')}<div><h3>Business hours</h3><p>${s.hours ? esc(s.hours).replace(/\n/g, '<br>') : 'Hours will be published soon.'}</p></div></div>
  ${branches().length ? branches().map(b => `<div class="contact-card">${icon('pin')}<div><h3>${b.label ? 'Visit ' + b.label : 'Visit us'}</h3><p>${esc(b.address).replace(/\n/g, '<br>')}</p>${b.map ? `<a href="${esc(b.map)}" target="_blank" rel="noopener" class="link-arrow">Get directions ${icon('arrow')}</a>` : ''}</div></div>`).join('') : `<div class="contact-card">${icon('pin')}<div><h3>Visit us</h3><p>Store address will be published soon.</p></div></div>`}
  ${socials() ? `<div class="contact-card">${icon('heart')}<div><h3>Follow us</h3>${socials()}</div></div>` : ''}
</div>
<form class="form card" data-form="enquiry" novalidate><h3>Send us a message</h3>
  <div class="field-row"><label class="field"><span>Your name</span><input id="eq-name" name="name" required maxlength="80" autocomplete="name" value="${esc(me.name || '')}"></label><label class="field"><span>Mobile number</span><input id="eq-mobile" name="mobile" type="tel" inputmode="numeric" required value="${esc(me.mobile || '')}"></label></div>
  <div class="field-row"><label class="field"><span>Email <em>(optional)</em></span><input id="eq-email" name="email" type="email" maxlength="120" value="${esc(me.email || '')}"></label><label class="field"><span>Enquiry type</span><select id="eq-type" name="type"><option value="general">General enquiry</option><option value="custom_cake">Custom cake</option><option value="bulk">Bulk / corporate order</option><option value="feedback">Feedback</option></select></label></div>
  <label class="field"><span>Message</span><textarea id="eq-msg" name="message" rows="5" maxlength="2000" required></textarea></label>
  <p class="form-error" data-form-error hidden></p>
  <button class="btn btn-primary btn-block" type="submit">${canSave() ? 'Send Message' : `${WA} Send on WhatsApp`}</button>
</form></div></section>
<section class="section bg-ivory"><div class="container narrow">${mapBox()}</div></section>`;
}

// ---------------------------------------------------------------- checkout
function checkoutItems() {
  const lines = cartLines();
  return lines.length ? lines.map(lineItem).join('') : `<div class="cart-empty">${icon('cart')}<p>Your cart is empty.</p><a href="#products" class="btn btn-primary btn-sm">Browse products</a></div>`;
}
function viewCheckout() {
  const s = S(), me = st.me || {};
  const delivery = s.delivery_enabled === true || s.delivery_enabled === '1';
  if (st.lastOrder) return orderDone(st.lastOrder);
  return `<section class="section checkout-section"><div class="container">
  <div class="section-head left"><span class="eyebrow">Checkout</span><h1>Complete your <em>order</em></h1></div>
  <div class="checkout-grid"><div class="checkout-main">
    <div class="card"><h3>1. Your cart</h3><div id="co-items" class="checkout-items">${checkoutItems()}</div></div>
    <form class="card form" data-form="checkout" id="co-form" novalidate><h3>2. Your details</h3>
      <div class="field-row"><label class="field"><span>Full name</span><input id="co-name" name="name" required autocomplete="name" maxlength="80" value="${esc(me.name || '')}"></label><label class="field"><span>Mobile number</span><input id="co-mobile" name="mobile" type="tel" inputmode="numeric" required autocomplete="tel" value="${esc(me.mobile || '')}"></label></div>
      <h3 class="mt">3. Pickup or delivery</h3>
      <div class="choice-row"><label class="choice"><input type="radio" id="co-pickup" name="mode" value="pickup" checked><span>${icon('store')}<strong>Store pickup</strong><em>Collect from the bakery</em></span></label>
        <label class="choice ${delivery ? '' : 'is-disabled'}"><input type="radio" id="co-delivery" name="mode" value="delivery" ${delivery ? '' : 'disabled'}><span>${icon('truck')}<strong>Delivery</strong><em>${delivery ? (num('delivery_fee') ? `${inr(num('delivery_fee'))}${num('free_delivery_above') ? `, free above ${inr(num('free_delivery_above'))}` : ''}` : 'To your doorstep') : 'Currently unavailable'}</em></span></label></div>
      <label class="field" id="co-addr-wrap" hidden><span>Delivery address</span><textarea id="co-address" name="address" rows="3" maxlength="400" autocomplete="street-address" placeholder="House / flat, street, area, landmark, pincode">${esc(me.address || '')}</textarea></label>
      <div class="field-row"><label class="field"><span>Preferred date &amp; time <em>(optional)</em></span><input id="co-time" name="preferredTime" maxlength="60" placeholder="e.g. Sat 5 pm"></label>
        <label class="field"><span>Payment</span><select id="co-pay" name="payment">${Object.entries(PAYMENT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label></div>
      <label class="field"><span>Order notes <em>(optional)</em></span><textarea id="co-notes" name="notes" rows="2" maxlength="500" placeholder="Message on cake, allergies, special requests…"></textarea></label>
      <p class="form-error" data-form-error hidden></p></form></div>
    <aside class="checkout-side"><div class="card summary"><h3>Order summary</h3>
      <div class="coupon-row"><input id="co-coupon" placeholder="Coupon code" aria-label="Coupon code" value="${esc(st.coupon)}" maxlength="20"><button type="button" class="btn btn-outline btn-sm" data-act="apply-coupon">Apply</button></div>
      <div id="co-points" class="points-box" hidden></div>
      <dl class="summary-lines" id="co-summary"></dl><ul class="summary-notes" id="co-notes-list"></ul>
      <button class="btn btn-primary btn-block btn-lg" data-act="place-order" id="co-place" disabled>Place Order</button>
      <a class="btn btn-whatsapp btn-block mt" id="co-wa" href="https://wa.me/" target="_blank" rel="noopener">${WA} Order on WhatsApp instead</a>
      <p class="tiny center">${canSave() ? 'After placing your order you can confirm it instantly on WhatsApp. Payment is made at pickup or delivery.' : 'Sign in to Claude to save orders, track them and earn points. You can still send your order on WhatsApp.'}</p>
    </div></aside></div></div></section>`;
}
function quote() {
  const lines = cartLines().filter(l => l.ok);
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const notes = [], errors = [];
  const pass = activePass();
  const pct = num('student_discount_percent');
  const studentDiscount = pass && pct ? Math.round(subtotal * pct / 100) : 0;
  if (studentDiscount) notes.push(`Student Pass ${pct}% discount applied`);
  let couponDiscount = 0, coupon = '';
  const code = st.coupon.trim().toUpperCase();
  if (code) {
    const c = st.coupons.find(x => x.id.toUpperCase() === code);
    const base = subtotal - studentDiscount;
    if (!c || c.active === false) errors.push('This coupon code is not valid.');
    else if (c.until && c.until < ymd()) errors.push('This coupon has expired.');
    else if (c.studentOnly && !pass) errors.push('This coupon is for Student Pass members.');
    else if (Number(c.minOrder) && subtotal < Number(c.minOrder)) errors.push(`Add ${inr(Number(c.minOrder) - subtotal)} more to use ${code}.`);
    else {
      couponDiscount = c.type === 'flat' ? Math.min(Number(c.value) || 0, base) : Math.round(base * (Number(c.value) || 0) / 100);
      if (Number(c.maxDiscount)) couponDiscount = Math.min(couponDiscount, Number(c.maxDiscount));
      coupon = code; notes.push(`Coupon ${code} applied`);
    }
  }
  const after = Math.max(0, subtotal - studentDiscount - couponDiscount);
  const avail = availablePoints(), pv = num('point_value_rupees') || 1;
  let pointsUsed = 0;
  if (st.usePoints && avail >= num('min_redeem_points')) pointsUsed = Math.min(avail, Math.floor(after * num('max_redeem_percent') / 100 / pv));
  const pointsDiscount = pointsUsed * pv;
  const mode = ($('input[name="mode"]:checked') || {}).value || 'pickup';
  let deliveryFee = 0;
  if (mode === 'delivery') deliveryFee = num('free_delivery_above') && after >= num('free_delivery_above') ? 0 : num('delivery_fee');
  const total = Math.max(0, after - pointsDiscount + deliveryFee);
  const earn = num('earn_rupees_per_point') ? Math.floor(total / num('earn_rupees_per_point')) : 0;
  return { lines, subtotal, studentDiscount, coupon, couponDiscount, pointsUsed, pointsDiscount, deliveryFee, total, mode, notes, errors, avail, earn };
}
function updateQuote() {
  const sum = $('#co-summary'); if (!sum) return;
  const q = quote();
  const row = (a, b, c = '') => `<dt class="${c}">${a}</dt><dd class="${c}">${b}</dd>`;
  sum.innerHTML = row('Subtotal', inr(q.subtotal)) + (q.studentDiscount ? row('Student discount', '−' + inr(q.studentDiscount), 'disc') : '') + (q.couponDiscount ? row(`Coupon ${esc(q.coupon)}`, '−' + inr(q.couponDiscount), 'disc') : '') + (q.pointsDiscount ? row(`${q.pointsUsed} points`, '−' + inr(q.pointsDiscount), 'disc') : '') + (q.mode === 'delivery' ? row('Delivery', q.deliveryFee ? inr(q.deliveryFee) : 'Free') : '') + row('Total', inr(q.total), 'total');
  $('#co-notes-list').innerHTML = q.notes.map(n => `<li>${esc(n)}</li>`).concat(q.errors.map(n => `<li class="err">${esc(n)}</li>`)).concat(canSave() && st.me && q.earn ? [`<li>You'll earn ${q.earn} points when this order is completed</li>`] : []).join('');
  const pb = $('#co-points');
  if (st.account && q.avail > 0) {
    pb.hidden = false;
    pb.innerHTML = q.avail >= num('min_redeem_points') ? `<label class="toggle"><input type="checkbox" id="co-use-points" ${st.usePoints ? 'checked' : ''} data-no-restore="1"> <span>Use my points (${q.avail} available)</span></label>` : `<span class="tiny">${q.avail} points. Redeem from ${num('min_redeem_points')}.</span>`;
  } else pb.hidden = true;
  const addr = $('#co-addr-wrap'); if (addr) addr.hidden = q.mode !== 'delivery';
  const place = $('#co-place');
  place.disabled = !q.lines.length || st.busy || !canSave();
  place.textContent = canSave() ? `Place Order · ${inr(q.total)}` : 'Sign in to place an order';
  $('#co-wa').href = waLink(orderMessage(null, q, readCheckout()));
}
function readCheckout() { const f = $('#co-form'); return f ? fd(f) : {}; }
function orderMessage(code, q, d) {
  const lines = q.lines || q.items;
  const L = [`Hello ${BIZ()}! ${code ? `I've placed order ${code}.` : 'I\'d like to place an order.'}`, ''];
  lines.forEach(l => L.push(`• ${l.name} (${l.variant}) × ${l.qty} = ${inr(l.price * l.qty)}`));
  L.push('', `Subtotal: ${inr(q.subtotal)}`);
  if (q.studentDiscount) L.push(`Student discount: −${inr(q.studentDiscount)}`);
  if (q.couponDiscount) L.push(`Coupon ${q.coupon}: −${inr(q.couponDiscount)}`);
  if (q.pointsDiscount) L.push(`Points (${q.pointsUsed}): −${inr(q.pointsDiscount)}`);
  if (q.mode === 'delivery') L.push(`Delivery: ${q.deliveryFee ? inr(q.deliveryFee) : 'Free'}`);
  L.push(`Total: ${inr(q.total)}`, '');
  if (d.name) L.push(`Name: ${d.name}`);
  if (d.mobile) L.push(`Mobile: ${d.mobile}`);
  L.push(q.mode === 'delivery' ? `Delivery to: ${d.address || '(address)'}` : 'Store pickup');
  if (d.preferredTime) L.push(`Preferred time: ${d.preferredTime}`);
  if (d.payment) L.push(`Payment: ${PAYMENT[d.payment] || d.payment}`);
  if (d.notes) L.push(`Notes: ${d.notes}`);
  return L.join('\n');
}
async function placeOrder(btn) {
  const f = $('#co-form'); const d = fd(f); const q = quote();
  if (!canSave()) return showErr(f, 'Sign in to Claude to place an order here, or use WhatsApp.');
  if (!q.lines.length) return showErr(f, 'Your cart is empty.');
  if (q.errors.length) return showErr(f, q.errors[0]);
  if (!String(d.name || '').trim()) { showErr(f, 'Please enter your name.'); return $('#co-name').focus(); }
  if (!validMobile(d.mobile)) { showErr(f, 'Please enter a valid 10-digit mobile number.'); return $('#co-mobile').focus(); }
  if (q.mode === 'delivery' && String(d.address || '').trim().length < 10) { showErr(f, 'Please enter your full delivery address.'); return $('#co-address').focus(); }
  showErr(f, '');
  st.busy = true;
  await busy(btn, async () => {
    try {
      await ensureProfile({ name: d.name.trim(), mobile: normMobile(d.mobile) });
      const now = new Date();
      const code = `VSB${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${rid(4)}`;
      const order = {
        code, createdAt: now.toISOString(), name: d.name.trim().slice(0, 80), mobile: normMobile(d.mobile), mode: q.mode,
        address: q.mode === 'delivery' ? String(d.address || '').trim().slice(0, 400) : '', preferredTime: String(d.preferredTime || '').slice(0, 60),
        payment: PAYMENT[d.payment] ? d.payment : 'pay_at_store', notes: String(d.notes || '').slice(0, 500),
        items: q.lines.map(l => ({ id: l.id, name: l.name, variant: l.variant, price: l.price, qty: l.qty })),
        subtotal: q.subtotal, studentDiscount: q.studentDiscount, coupon: q.coupon, couponDiscount: q.couponDiscount,
        pointsUsed: q.pointsUsed, pointsDiscount: q.pointsDiscount, deliveryFee: q.deliveryFee, total: q.total
      };
      await doc(`customers/${st.uid}/orders/${code}`).set(order);
      st.cart = []; saveCart(); st.coupon = ''; st.usePoints = false;
      st.lastOrder = { id: code, ...order, wa: waLink(orderMessage(code, order, d)) };
      renderCart(); render(true); window.scrollTo(0, 0);
    } catch (e) { showErr(f, 'Could not place the order: ' + errMsg(e)); }
  });
  st.busy = false;
}
function orderDone(o) {
  return `<section class="section checkout-section"><div class="container"><div class="order-done card"><div class="big-check">${icon('check')}</div><span class="eyebrow">Order placed</span>
    <h2>Thank you, <em>${esc(o.name.split(' ')[0])}</em>!</h2><p class="muted">Your order has been received. Your order number is</p><div class="order-code">${esc(o.id)}</div>
    <p>Tap below to confirm on WhatsApp so we can start preparing it.</p>
    <div class="done-actions"><a class="btn btn-whatsapp btn-lg" href="${esc(o.wa)}" target="_blank" rel="noopener">${WA} Confirm on WhatsApp</a><a class="btn btn-outline btn-lg" href="#account" data-act="track-order">Track Order</a></div>
    <p class="tiny">Total payable: <strong>${inr(o.total)}</strong> · ${esc(PAYMENT[o.payment])}</p></div></div></section>`;
}
async function ensureProfile(base) {
  if (st.me) {
    const ch = {};
    if (!st.me.name && base.name) ch.name = base.name;
    if (!st.me.mobile && base.mobile) ch.mobile = base.mobile;
    if (Object.keys(ch).length) await saveMe(ch);
    return;
  }
  const me = { name: base.name || '', mobile: base.mobile || '', email: '', dob: '', refCode: 'VSB' + rid(5), referredBy: '', createdAt: new Date().toISOString() };
  await doc('customers/' + st.uid).set(me);
  st.me = me;
}
async function saveMe(changes) { const next = { ...clone(st.me), ...changes, updatedAt: new Date().toISOString() }; await doc('customers/' + st.uid).set(next); st.me = next; }

// ---------------------------------------------------------------- forms
const FORMS = {
  async profile(f, btn) {
    const d = fd(f);
    if (!String(d.name || '').trim()) return showErr(f, 'Please enter your name.');
    if (!validMobile(d.mobile)) return showErr(f, 'Please enter a valid 10-digit mobile number.');
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return showErr(f, 'Please enter a valid email address.');
    showErr(f, '');
    await busy(btn, async () => {
      try {
        const ch = { name: d.name.trim().slice(0, 80), mobile: normMobile(d.mobile), email: String(d.email || '').trim().slice(0, 120) };
        if (!(st.me && st.me.dob) && d.dob && d.dob <= ymd()) ch.dob = d.dob;
        if (!st.me) {
          await ensureProfile(ch);
          const ref = String(d.ref || '').trim().toUpperCase();
          await saveMe({ ...ch, referredBy: /^VSB[A-Z0-9]{4,8}$/.test(ref) && ref !== st.me.refCode ? ref : '' });
          toast('Welcome to VSB! Your profile is ready.');
        } else { await saveMe(ch); toast('Profile saved'); }
        render(true);
      } catch (e) { showErr(f, 'Could not save: ' + errMsg(e)); }
    });
  },
  async student(f, btn) {
    const d = fd(f);
    for (const [k, m] of [['name', 'your name'], ['institution', 'your college or school'], ['idNo', 'your student ID number']]) if (!String(d[k] || '').trim()) return showErr(f, `Please enter ${m}.`);
    if (!validMobile(d.mobile)) return showErr(f, 'Please enter a valid 10-digit mobile number.');
    if (!$('#sp-consent').checked) return showErr(f, 'Please confirm the declaration.');
    const file = $('#sp-file') && $('#sp-file').files[0];
    if (st.assets && !file) return showErr(f, 'Please add a photo of your student ID card.');
    if (file && (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024)) return showErr(f, 'The ID photo must be a JPG, PNG or WebP image under 5 MB.');
    showErr(f, '');
    await busy(btn, async () => {
      try {
        let idAsset = '';
        if (file) { const up = await st.assets.upload(file); idAsset = up.id; }
        const ref = String(d.ref || '').trim().toUpperCase();
        await saveMe({ student: { name: d.name.trim().slice(0, 80), mobile: normMobile(d.mobile), institution: d.institution.trim().slice(0, 120), course: String(d.course || '').trim().slice(0, 80), idNo: d.idNo.trim().slice(0, 40), ref: /^VSB[A-Z0-9]{4,8}$/.test(ref) && ref !== st.me.refCode ? ref : '', idAsset, appliedAt: new Date().toISOString() } });
        toast('Application submitted');
        render(true);
      } catch (e) { showErr(f, e && e.code === 'unsupported_type' ? e.message : 'Could not submit: ' + errMsg(e)); }
    });
  },
  async enquiry(f, btn) {
    const d = fd(f);
    if (!String(d.name || '').trim()) return showErr(f, 'Please enter your name.');
    if (!validMobile(d.mobile)) return showErr(f, 'Please enter a valid 10-digit mobile number.');
    if (String(d.message || '').trim().length < 5) return showErr(f, 'Please write a short message.');
    const text = `Hello ${BIZ()}! Enquiry (${d.type}) from ${d.name} (${d.mobile}):\n${d.message}`;
    await sendEnquiry(f, btn, { type: d.type, name: d.name.trim(), mobile: normMobile(d.mobile), email: String(d.email || '').slice(0, 120), message: d.message.trim().slice(0, 2000) }, text);
  },
  async 'custom-cake'(f, btn) {
    const d = fd(f);
    if (!String(d.name || '').trim()) return showErr(f, 'Please enter your name.');
    if (!validMobile(d.mobile)) return showErr(f, 'Please enter a valid 10-digit mobile number.');
    const msg = `Occasion: ${d.occasion}\nDate needed: ${d.date || 'flexible'}\nFlavour: ${d.flavour}\nWeight: ${d.weight}\nEggless: ${d.eggless}\nMessage on cake: ${d.message_on_cake || '-'}\nDesign ideas: ${d.design || '-'}`;
    await sendEnquiry(f, btn, { type: 'custom_cake', name: d.name.trim(), mobile: normMobile(d.mobile), message: msg }, `Hello ${BIZ()}! Custom cake request from ${d.name} (${d.mobile}):\n${msg}`);
  },
  async 'admin-settings'(f, btn) { await adminSaveSettings(f, btn); },
  async 'admin-product'(f, btn) { await adminSaveProduct(f, btn); },
  async 'admin-category'(f, btn) { await adminSaveSimple(f, btn, 'categories'); },
  async 'admin-offer'(f, btn) { await adminSaveSimple(f, btn, 'offers'); },
  async 'admin-coupon'(f, btn) { await adminSaveSimple(f, btn, 'coupons'); },
  async 'admin-points'(f, btn) { await adminAdjustPoints(f, btn); },
  async 'admin-verify'(f) { st.verifyQuery = String(fd(f).no || '').trim().toUpperCase(); render(true); },
  async 'admin-reject'(f, btn) { await adminDecideStudent(f.dataset.uid, 'rejected', String(fd(f).note || '').slice(0, 200), btn); closeModal(); }
};
async function sendEnquiry(f, btn, data, waText) {
  showErr(f, '');
  if (!canSave()) { f.innerHTML = enquiryDone(waText, false); return; }
  await busy(btn, async () => {
    try {
      await ensureProfile({ name: data.name, mobile: data.mobile });
      const id = `${Date.now().toString(36)}-${rid(4)}`;
      await doc(`customers/${st.uid}/enquiries/${id}`).set({ ...data, createdAt: new Date().toISOString(), handled: false });
      f.innerHTML = enquiryDone(waText, true);
    } catch (e) { showErr(f, 'Could not send: ' + errMsg(e)); }
  });
}
function enquiryDone(waText, saved) {
  return `<div class="form-success">${icon('check')}<h3>${saved ? 'Thank you!' : 'Almost there'}</h3><p class="muted">${saved ? 'We\'ve received your message and will get back to you soon.' : 'Tap below to send your message on WhatsApp.'}</p><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${esc(waLink(waText))}">${WA} ${saved ? 'Follow up on WhatsApp' : 'Send on WhatsApp'}</a></div>`;
}

// ---------------------------------------------------------------- events
document.addEventListener('click', e => {
  const t = e.target;
  const v = t.closest('[data-variant]');
  if (v) { const card = v.closest('[data-product]'); $$('[data-variant]', card).forEach(b => { b.classList.toggle('is-active', b === v); b.setAttribute('aria-checked', b === v); }); $('[data-price-display]', card).textContent = inr(v.dataset.price); return; }
  const add = t.closest('[data-add]');
  if (add) { const card = add.closest('[data-product]'); const p = st.products.find(x => x.id === card.dataset.product); if (!p || !p.variants.length) return; const act = $('[data-variant].is-active', card); addToCart(p.id, act ? act.dataset.variant : p.variants[0].label); return; }
  const wa = t.closest('[data-wa-order]');
  if (wa) { const card = wa.closest('[data-product]'); const p = st.products.find(x => x.id === card.dataset.product); const act = $('[data-variant].is-active', card); const vv = act ? act.dataset.variant : (p.variants[0] || {}).label; const pr = act ? act.dataset.price : (p.variants[0] || {}).price; wa.href = waLink(vv ? `Hello ${BIZ()}! I'd like to order:\n• ${p.name} (${vv}) × 1 = ${inr(pr)}\n\nPlease confirm availability.` : `Hello ${BIZ()}! I'd like to order ${p.name}. Please tell me the price and availability.`); return; }
  if (t.closest('[data-open-cart]')) { openCart(); return; }
  if (t.closest('[data-close-cart]') || t.id === 'cart-backdrop') { closeCart(); return; }
  if (t.closest('[data-nav-toggle]') || t.id === 'mnav') { const m = $('#mnav'); m.hidden = !m.hidden; $('#menu-btn').setAttribute('aria-expanded', String(!m.hidden)); return; }
  if (t.closest('#mnav a')) { $('#mnav').hidden = true; }
  const cp = t.closest('[data-copy]');
  if (cp) { copyText(cp.dataset.copy); return; }
  const fl = t.closest('[data-filter]');
  if (fl) { st.catFilter = fl.dataset.filter; $$('[data-filter]').forEach(c => c.classList.toggle('is-active', c === fl)); applyFilter(); return; }
  if (t.closest('[data-modal-close]') || t.id === 'modal') { closeModal(); return; }
  const a = t.closest('[data-act]');
  if (a && ACTIONS[a.dataset.act]) { if (a.tagName === 'BUTTON' || a.getAttribute('href') === '#') e.preventDefault(); ACTIONS[a.dataset.act](a, e); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  const fn = FORMS[f.dataset.form]; if (fn) fn(f, $('button[type="submit"], button:not([type])', f));
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') applyFilter();
  if (e.target.closest('#co-form')) { clearTimeout(st.qt); st.qt = setTimeout(() => { $('#co-wa') && ($('#co-wa').href = waLink(orderMessage(null, quote(), readCheckout()))); }, 300); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'egg-only') applyFilter();
  if (t.name === 'mode' && t.closest('#co-form')) updateQuote();
  if (t.id === 'co-use-points') { st.usePoints = t.checked; updateQuote(); }
  if (t.dataset.statusFor) adminSetStatus(t.dataset.uid, t.dataset.statusFor, t.value);
  if (t.id === 'pm-file') adminPreviewUpload(t);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (st.cartOpen) closeCart(); else $('#mnav').hidden = true; } });

const ACTIONS = {
  'cart-inc': a => cartQty(a, 1), 'cart-dec': a => cartQty(a, -1), 'cart-remove': a => cartQty(a, -999),
  'apply-coupon': () => { st.coupon = ($('#co-coupon').value || '').trim().toUpperCase(); updateQuote(); const q = quote(); if (q.coupon) toast(`Coupon ${q.coupon} applied`); else if (st.coupon) toast(q.errors[0] || 'Coupon not valid', true); },
  'place-order': a => placeOrder(a),
  'track-order': () => { st.lastOrder = null; },
  'goto-apply': () => { const el = $('#apply'); el && el.scrollIntoView({ behavior: 'smooth' }); },
  'claim-birthday': async a => busy(a, async () => { try { await saveMe({ birthdayClaim: new Date().getFullYear() }); toast('Birthday reward claimed'); render(true); } catch (e) { toast(errMsg(e), true); } }),
  'big-qr': a => modal(`<h2>Student Pass QR</h2><div class="qr-big">${qrImg(a.dataset.text)}</div><p class="tiny center">Show this at the counter.</p>`),
  // admin
  'adm-product': a => adminProductModal(a.dataset.id),
  'adm-product-del': a => { const p = st.products.find(x => x.id === a.dataset.id); confirmBox('Delete product?', `${p ? p.name : 'This product'} will be removed from the catalogue.`, 'Delete', () => doc('products/' + a.dataset.id).delete()); },
  'adm-product-toggle': async a => { const p = st.products.find(x => x.id === a.dataset.id); if (!p) return; try { const { id, ...rest } = p; await doc('products/' + id).set({ ...rest, available: p.available === false }); } catch (e) { toast(errMsg(e), true); } },
  'adm-pick-img': a => { $$('#pm-imgs button').forEach(b => b.classList.toggle('is-active', b === a)); $('#pm-image').value = a.dataset.img; $('#pm-asset').value = ''; $('#pm-preview').src = `img/products/${a.dataset.img}.svg`; },
  'adm-add-variant': () => { $('#pm-variants').insertAdjacentHTML('beforeend', variantRow({ label: '', price: '' })); },
  'adm-del-variant': a => { a.closest('.variant-row').remove(); },
  'adm-simple': a => adminSimpleModal(a.dataset.kind, a.dataset.id),
  'adm-simple-del': a => confirmBox('Delete?', 'This cannot be undone.', 'Delete', () => doc(`${a.dataset.kind}/${a.dataset.id}`).delete()),
  'adm-approve': a => adminDecideStudent(a.dataset.uid, 'approved', '', a),
  'adm-reject': a => modal(`<h2>Reject application</h2><form class="form" data-form="admin-reject" data-uid="${esc(a.dataset.uid)}"><label class="field"><span>Reason shown to the student <em>(optional)</em></span><input id="rj-note" name="note" maxlength="200" placeholder="e.g. ID photo is unclear"></label><button class="btn btn-primary" type="submit">Reject</button></form>`),
  'adm-revoke': a => confirmBox('Revoke pass?', 'The student discount stops immediately.', 'Revoke', () => adminDecideStudent(a.dataset.uid, 'revoked', 'Pass revoked')),
  'adm-id': a => modal(`<h2>Student ID</h2><img src="/_blob/${esc(a.dataset.asset)}" alt="Student ID photo" style="width:100%;border-radius:12px">`),
  'adm-points': a => { const c = st.A.customers[a.dataset.uid] || {}; modal(`<h2>Adjust points</h2><p class="muted">${esc(c.name || 'Customer')} · balance ${(st.A.accounts[a.dataset.uid] || {}).points || 0}</p><form class="form" data-form="admin-points" data-uid="${esc(a.dataset.uid)}"><div class="field-row"><label class="field"><span>Points (+ or −)</span><input id="ap-delta" name="delta" type="number" step="1" required></label><label class="field"><span>Reason</span><input id="ap-reason" name="reason" maxlength="80" required placeholder="e.g. In-store purchase"></label></div><button class="btn btn-primary" type="submit">Save</button></form>`); },
  'adm-enq-done': async a => { const uid = a.dataset.uid, id = a.dataset.id; const e = (st.A.enqs[uid] || []).find(x => x.id === id); if (!e) return; const { id: _, ...rest } = e; try { await doc(`customers/${uid}/enquiries/${id}`).set({ ...rest, handled: !e.handled }); } catch (err) { toast(errMsg(err), true); } },
  'adm-orders-filter': a => { st.adminOrders = a.dataset.v; render(true); },
  'adm-range': a => { st.reportRange = a.dataset.v; render(true); },
  'adm-export': () => { const data = { exportedAt: new Date().toISOString(), site: st.site, categories: st.cats, products: st.products, offers: st.offers, coupons: st.coupons, customers: st.A.customers, accounts: st.A.accounts, orders: st.A.orders, enquiries: st.A.enqs }; const txt = JSON.stringify(data, null, 1); const ta = $('#export-out'); if (ta) { ta.value = txt; ta.hidden = false; } copyText(txt); },
  'adm-testi-add': () => { $('#st-testis').insertAdjacentHTML('beforeend', testiRow({})); },
  'adm-testi-del': a => a.closest('.testi-row').remove()
};
function cartQty(a, d) {
  const key = a.closest('[data-key]').dataset.key;
  const it = st.cart.find(i => i.id + '|' + i.variant === key); if (!it) return;
  it.qty = Math.min(50, it.qty + d);
  if (it.qty <= 0) st.cart = st.cart.filter(i => i !== it);
  saveCart(); renderCart();
}

// ================================================================ ADMIN
const TABS = [['overview', 'chart', 'Dashboard'], ['billing', 'cart', 'Billing (Counter)'], ['bills', 'copy', 'Bills & Day End'], ['stock', 'store', 'Stock'], ['orders', 'box', 'Orders'], ['products', 'cake', 'Products'], ['categories', 'tag', 'Categories'], ['offers', 'sparkle', 'Offers'], ['coupons', 'gift', 'Coupons'], ['students', 'cap', 'Student Passes'], ['customers', 'users', 'Customers & Loyalty'], ['referrals', 'share', 'Referrals'], ['enquiries', 'mail', 'Enquiries'], ['reports', 'chart', 'Sales Reports'], ['verify', 'qr', 'Verify Pass'], ['settings', 'settings', 'Settings']];
function allOrders() {
  const out = [];
  for (const [uid, m] of Object.entries(st.A.orders)) for (const o of Object.values(m)) { const s = (st.A.accounts[uid] && st.A.accounts[uid].statuses && st.A.accounts[uid].statuses[o.id]) || { status: 'placed', events: [] }; out.push({ ...o, uid, st: s }); }
  return out.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}
function pendingStudents() { return Object.entries(st.A.customers).filter(([uid, c]) => { const app = c.student; if (!app) return false; const sp = (st.A.accounts[uid] || {}).student; return !sp || String(sp.decidedAt || '') < String(app.appliedAt || ''); }); }
function viewAdmin() {
  if (!st.admin) {
    if (st.user === null && st.dbState === 'loading') return '<section class="section"><div class="container"><p class="loading center">Checking access…</p></div></section>';
    return `<section class="section"><div class="container narrow"><div class="card gate">${icon('shield')}<h3>Admin access only</h3><p class="muted">The admin dashboard is available to the owner and editors of this app.</p><a href="#home" class="btn btn-outline">Back to the bakery</a></div></div></section>`;
  }
  const badges = { orders: allOrders().filter(o => o.st.status === 'placed').length, students: pendingStudents().length, enquiries: Object.values(st.A.enqs).flat().filter(e => !e.handled).length };
  // Settings is for the owner only; staff (Editors) get every other tab.
  const tabs = TABS.filter(t => t[0] !== 'settings' || st.owner);
  const tab = tabs.find(t => t[0] === st.tab) ? st.tab : 'overview';
  const title = tabs.find(t => t[0] === tab)[2];
  const loading = !st.A.custLoaded || !st.A.accLoaded;
  return `<div class="admin-wrap"><nav class="admin-tabs-m" aria-label="Admin sections">${tabs.map(([k, , l]) => `<a href="#admin-${k}" class="${k === tab ? 'is-active' : ''}">${l}${badges[k] ? `<em>${badges[k]}</em>` : ''}</a>`).join('')}</nav>
  <div class="admin-shell"><aside class="admin-side"><nav>${tabs.map(([k, ic, l]) => `<a href="#admin-${k}" class="${k === tab ? 'is-active' : ''}">${icon(ic)}<span>${l}</span>${badges[k] ? `<em>${badges[k]}</em>` : ''}</a>`).join('')}</nav>
    <div class="admin-side-foot"><a href="#home">${icon('store')} View storefront</a></div></aside>
  <div class="admin-main"><header class="admin-top"><h1>${title}</h1><span class="admin-user">${st.owner ? 'Owner' : 'Staff'}</span></header>
  <div class="admin-content">${loading ? '<p class="loading">Loading admin data…</p>' : (ADMIN_VIEWS[tab] || adminOverview)()}</div></div></div></div>`;
}
const kpi = (label, value, sub, href) => `<${href ? `a href="#admin-${href}"` : 'div'} class="kpi"><span>${label}</span><strong>${value}</strong>${sub ? `<em>${sub}</em>` : ''}</${href ? 'a' : 'div'}>`;
function adminOverview() {
  const orders = allOrders().filter(o => o.st.status !== 'cancelled');
  const today = ymd(), month = today.slice(0, 7);
  const tOrders = orders.filter(o => ymd(new Date(o.createdAt)) === today);
  const mOrders = orders.filter(o => ymd(new Date(o.createdAt)).startsWith(month));
  const open = orders.filter(o => o.st.status !== 'completed');
  const custN = Object.keys(st.A.customers).length;
  const ps = pendingStudents().length;
  const sampleNotice = S().sample_notice === true || S().sample_notice === '1';
  return `${sampleNotice || !S().whatsapp ? `<div class="admin-alert">${!S().whatsapp ? (st.owner ? 'Add your WhatsApp number, phone, address and hours in <a href="#admin-settings">Settings</a> so customers can reach you. ' : 'Contact details haven\'t been added yet. The owner can add them in Settings. ') : ''}${sampleNotice ? `Prices and photos are sample values: update them in <a href="#admin-products">Products</a>${st.owner ? ', then switch off the preview notice in Settings' : ''}.` : ''}</div>` : ''}
  <div class="kpis">${kpi('Orders today', tOrders.length, inr(tOrders.reduce((a, o) => a + o.total, 0)), 'orders')}${kpi('This month', inr(mOrders.reduce((a, o) => a + o.total, 0)), plural(mOrders.length, 'order'), 'reports')}${kpi('Open orders', open.length, `${allOrders().filter(o => o.st.status === 'placed').length} new`, 'orders')}${kpi('Customers', custN, '', 'customers')}${kpi('Student approvals', ps, 'waiting', 'students')}${kpi('Products', st.products.length, `${st.products.filter(p => p.available === false).length} unavailable`, 'products')}</div>
  <div class="admin-grid"><div class="panel"><div class="panel-head"><h2>Last 14 days</h2><a class="link-arrow" href="#admin-reports">Reports ${icon('arrow')}</a></div>${bars(series('daily', 14))}</div>
    <div class="panel"><h2>Latest orders</h2>${open.slice(0, 6).map(o => `<p style="display:flex;justify-content:space-between;gap:.6rem;margin:.4rem 0"><span><strong class="mono">${esc(o.id)}</strong><br><span class="tiny" style="margin:0">${esc(o.name)} · ${inr(o.total)}</span></span><span class="status-pill s-${esc(o.st.status)}">${esc(STATUS[o.st.status])}</span></p>`).join('') || '<p class="muted">No open orders.</p>'}<a class="link-arrow" href="#admin-orders">All orders ${icon('arrow')}</a></div></div>`;
}
function adminOrders() {
  const f = st.adminOrders;
  const list = allOrders().filter(o => f === 'all' || (f === 'active' ? !['completed', 'cancelled'].includes(o.st.status) : o.st.status === f));
  const segs = [['active', 'Active'], ['placed', 'New'], ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['all', 'All']];
  return `<div class="toolbar"><div class="seg">${segs.map(([k, l]) => `<button data-act="adm-orders-filter" data-v="${k}" class="${f === k ? 'is-active' : ''}">${l}</button>`).join('')}</div><span class="muted">${plural(list.length, 'order')}</span></div>
  <div class="order-list">${list.map(o => {
    const c = st.A.customers[o.uid] || {};
    const flagPrice = (o.items || []).some(l => { const p = st.products.find(x => x.id === l.id); const v = p && p.variants.find(x => x.label === l.variant); return !v || Number(v.price) !== Number(l.price); });
    const sum = (o.items || []).reduce((a, l) => a + l.price * l.qty, 0);
    const mathOk = sum === o.subtotal && Math.max(0, o.subtotal - (o.studentDiscount || 0) - (o.couponDiscount || 0) - (o.pointsDiscount || 0) + (o.deliveryFee || 0)) === o.total;
    const next = Object.keys(STATUS).filter(k => k !== (o.mode === 'delivery' ? 'ready' : 'out_for_delivery'));
    return `<div class="panel order-row"><div class="order-top"><div><strong class="mono">${esc(o.id)}</strong> · ${fmtDT(o.createdAt)}</div><span class="status-pill s-${esc(o.st.status)}">${esc(STATUS[o.st.status])}</span></div>
      <div class="order-body"><div><h4>${esc(o.name)}</h4><p>${esc(o.mobile)} · <a href="https://wa.me/91${esc(normMobile(o.mobile))}?text=${encodeURIComponent(`Hello ${o.name}, this is ${BIZ()} about your order ${o.id}.`)}" target="_blank" rel="noopener">WhatsApp</a></p>
        <p>${o.mode === 'delivery' ? `${icon('truck')} Delivery: ${esc(o.address)}` : `${icon('store')} Store pickup`}</p><p>Payment: ${esc(PAYMENT[o.payment] || o.payment)}${o.preferredTime ? ` · Time: ${esc(o.preferredTime)}` : ''}</p>${o.notes ? `<p>Notes: ${esc(o.notes)}</p>` : ''}${c.referredBy ? `<p class="tiny">Referred by ${esc(c.referredBy)}</p>` : ''}</div>
        <div><ul class="items">${(o.items || []).map(l => `<li>${esc(l.name)} <span class="muted">(${esc(l.variant)}) × ${Number(l.qty)}</span><b>${inr(l.price * l.qty)}</b></li>`).join('')}</ul>
          <div class="totals">${o.studentDiscount ? `<span>Student −${inr(o.studentDiscount)}</span>` : ''}${o.couponDiscount ? `<span>${esc(o.coupon)} −${inr(o.couponDiscount)}</span>` : ''}${o.pointsDiscount ? `<span>${o.pointsUsed} pts −${inr(o.pointsDiscount)}</span>` : ''}${o.deliveryFee ? `<span style="color:var(--ink)">Delivery ${inr(o.deliveryFee)}</span>` : ''}<strong>Total ${inr(o.total)}</strong></div>
          ${flagPrice || !mathOk ? `<p class="flag">${flagPrice ? 'Item prices differ from the current catalogue. ' : ''}${!mathOk ? 'Totals don\'t add up. ' : ''}Please check before confirming.</p>` : ''}${o.st.flag ? `<p class="flag">${esc(o.st.flag)}</p>` : ''}</div></div>
      <div class="order-actions"><label class="sr-only" for="os-${esc(o.id)}">Status</label><select id="os-${esc(o.id)}" data-status-for="${esc(o.id)}" data-uid="${esc(o.uid)}" data-no-restore="1" ${o.st.status === 'cancelled' || o.st.status === 'completed' ? 'disabled' : ''}>${next.map(k => `<option value="${k}" ${k === o.st.status ? 'selected' : ''}>${STATUS[k]}</option>`).join('')}</select>
        <a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/91${esc(normMobile(o.mobile))}?text=${encodeURIComponent(`Hello ${o.name}! Your ${BIZ()} order ${o.id} is now: ${STATUS[o.st.status]}.`)}">${WA} Send status</a></div></div>`;
  }).join('') || '<p class="empty-state">No orders here.</p>'}</div>`;
}
function adminProducts() {
  return `<div class="toolbar"><span class="muted">${plural(st.products.length, 'product')}</span><div class="btn-row"><button class="btn btn-outline btn-sm" data-act="adm-gst-cat">GST rate by category</button><button class="btn btn-primary btn-sm" data-act="adm-product">${icon('plus')} Add product</button></div></div>
  <div class="panel scroll-x"><table class="list-table admin-table stack"><thead><tr><th></th><th>Product</th><th>Category</th><th>Sizes &amp; prices</th><th>Available</th><th></th></tr></thead><tbody>
  ${st.products.map(p => `<tr><td><img class="thumb" src="${esc(imgSrc(p))}" alt=""></td><td data-l="Product"><strong>${esc(p.name)}</strong>${p.badge ? ` <span class="tag tag-gold">${esc(p.badge)}</span>` : ''}<br><span class="muted tiny-cell">${[p.bestseller && 'Bestseller', p.featured && 'Featured', p.eggless && 'Eggless'].filter(Boolean).join(' · ')}</span></td>
    <td data-l="Category">${esc((st.cats.find(c => c.id === p.cat) || {}).name || '—')}</td><td data-l="Prices" class="tiny-cell">${p.variants.length ? p.variants.map(v => `${esc(v.label)} ${inr(v.price)}`).join('<br>') : 'Price on request'}</td>
    <td data-l="Available"><label class="switch"><input type="checkbox" ${p.available === false ? '' : 'checked'} data-act="adm-product-toggle" data-id="${esc(p.id)}" aria-label="Available"><span></span></label></td>
    <td class="actions"><button class="btn btn-outline btn-sm" data-act="adm-product" data-id="${esc(p.id)}">Edit</button><button class="icon-del" data-act="adm-product-del" data-id="${esc(p.id)}" aria-label="Delete">${icon('trash')}</button></td></tr>`).join('')}
  </tbody></table></div>`;
}
const variantRow = v => `<div class="variant-row"><input name="vlabel" placeholder="Size, e.g. 1 kg" value="${esc(v.label)}" maxlength="30" aria-label="Size"><input name="vprice" type="number" min="0" step="1" placeholder="Price ₹" value="${esc(v.price)}" aria-label="Price"><button type="button" class="icon-del" data-act="adm-del-variant" aria-label="Remove size">${icon('trash')}</button></div>`;
function adminProductModal(id) {
  const p = st.products.find(x => x.id === id) || { name: '', cat: (st.cats[0] || {}).id, description: '', variants: [{ label: '', price: '' }], image: 'placeholder', available: true, sort: st.products.length };
  const chk = (n, l) => `<label class="toggle"><input type="checkbox" name="${n}" ${p[n] || (n === 'available' && p.available !== false) ? 'checked' : ''}> <span>${l}</span></label>`;
  modal(`<h2>${id ? 'Edit product' : 'Add product'}</h2><form class="form" data-form="admin-product" data-id="${esc(id || '')}" novalidate>
    <div style="display:flex;gap:1rem;align-items:center"><img id="pm-preview" class="thumb lg" src="${esc(imgSrc(p))}" alt=""><div style="flex:1">
      ${st.assets ? '<label class="field"><span>Upload a photo <em>(JPG, PNG or WebP)</em></span><input id="pm-file" type="file" accept="image/jpeg,image/png,image/webp"></label>' : '<p class="note-line">Photo upload is unavailable here; choose an illustration below.</p>'}
      <input type="hidden" name="image" id="pm-image" value="${esc(p.image || 'placeholder')}"><input type="hidden" name="imageAsset" id="pm-asset" value="${esc(p.imageAsset || '')}"></div></div>
    <details><summary style="cursor:pointer;font-weight:600;font-size:.9rem">Or choose an illustration</summary><div class="thumb-pick mt" id="pm-imgs">${BUILTIN_IMAGES.map(i => `<button type="button" data-act="adm-pick-img" data-img="${i}" class="${!p.imageAsset && p.image === i ? 'is-active' : ''}"><img src="img/products/${i}.svg" alt="${i}" loading="lazy"></button>`).join('')}</div></details>
    <div class="field-row"><label class="field"><span>Name</span><input name="name" required maxlength="80" value="${esc(p.name)}"></label><label class="field"><span>Category</span><select name="cat">${st.cats.map(c => `<option value="${esc(c.id)}" ${c.id === p.cat ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>
    <label class="field"><span>Description</span><textarea name="description" rows="2" maxlength="400">${esc(p.description)}</textarea></label>
    <div><span class="field"><span>Sizes &amp; prices (₹) — leave empty for “Price on request”</span></span><div id="pm-variants">${p.variants.map(variantRow).join('')}</div><button type="button" class="btn btn-outline btn-sm" data-act="adm-add-variant">${icon('plus')} Add size</button></div>
    <div class="field-row"><label class="field"><span>Badge <em>(optional)</em></span><input name="badge" maxlength="20" value="${esc(p.badge || '')}" placeholder="e.g. Bestseller"></label><label class="field"><span>Sort order</span><input name="sort" type="number" value="${Number(p.sort) || 0}"></label></div>
    <div class="field-row"><label class="field"><span>GST rate <em>(blank = default)</em></span><select name="gstRate"><option value="">Default</option>${[0, 5, 12, 18, 28].map(n => `<option value="${n}" ${p.gstRate !== null && p.gstRate !== undefined && p.gstRate !== '' && Number(p.gstRate) === n ? 'selected' : ''}>${n}%</option>`).join('')}</select></label><label class="field"><span>HSN code <em>(optional)</em></span><input name="hsn" inputmode="numeric" maxlength="8" value="${esc(p.hsn || '')}"></label></div>
    <div class="checks">${chk('available', 'Available')}${chk('bestseller', 'Best seller')}${chk('featured', 'Featured')}${chk('eggless', 'Eggless')}</div>
    <p class="form-error" data-form-error hidden></p><button class="btn btn-primary" type="submit">Save product</button></form>`);
}
async function adminPreviewUpload(input) {
  const file = input.files[0]; if (!file) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024) { toast('Use a JPG, PNG or WebP under 8 MB', true); input.value = ''; return; }
  input.disabled = true;
  try { const up = await st.assets.upload(file); $('#pm-asset').value = up.id; $('#pm-preview').src = up.url || '/_blob/' + up.id; toast('Photo uploaded'); }
  catch (e) { toast(e && e.code === 'unsupported_type' ? e.message : 'Upload failed: ' + errMsg(e), true); }
  finally { input.disabled = false; }
}
async function adminSaveProduct(f, btn) {
  const d = fd(f);
  const labels = $$('[name="vlabel"]', f).map(i => i.value.trim()), prices = $$('[name="vprice"]', f).map(i => i.value);
  const variants = labels.map((l, i) => ({ label: l.slice(0, 30), price: Math.round(Number(prices[i])) })).filter(v => v.label && Number.isFinite(v.price) && v.price >= 0);
  if (!String(d.name || '').trim()) return showErr(f, 'Please enter a name.');
    if (new Set(variants.map(v => v.label)).size !== variants.length) return showErr(f, 'Each size needs a different name.');
  const id = f.dataset.id || `${slugify(d.name)}-${rid(3).toLowerCase()}`;
  const obj = { name: d.name.trim().slice(0, 80), cat: d.cat || '', description: String(d.description || '').trim().slice(0, 400), variants, badge: String(d.badge || '').trim().slice(0, 20), image: BUILTIN_IMAGES.includes(d.image) ? d.image : 'placeholder', imageAsset: /^[\w-]+$/.test(d.imageAsset || '') ? d.imageAsset : '', available: !!d.available, bestseller: !!d.bestseller, featured: !!d.featured, eggless: !!d.eggless, sort: Number(d.sort) || 0, gstRate: d.gstRate === '' || ![0, 5, 12, 18, 28].includes(Number(d.gstRate)) ? null : Number(d.gstRate), hsn: digits(d.hsn).slice(0, 8), updatedAt: new Date().toISOString() };
  await busy(btn, async () => { try { await doc('products/' + id).set(obj); closeModal(); toast('Product saved'); } catch (e) { showErr(f, errMsg(e)); } });
}
const SIMPLE = {
  categories: { title: 'category', fields: c => `<div class="field-row"><label class="field"><span>Name</span><input name="name" required maxlength="40" value="${esc(c.name || '')}"></label><label class="field"><span>Section</span><select name="section">${Object.entries(SECTIONS).map(([k, v]) => `<option value="${k}" ${c.section === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div><label class="field"><span>Description</span><input name="description" maxlength="140" value="${esc(c.description || '')}"></label><label class="field"><span>Sort order</span><input name="sort" type="number" value="${Number(c.sort) || 0}"></label>`,
    build: (d, id) => ({ id: id || slugify(d.name), data: { name: d.name.trim().slice(0, 40), section: SECTIONS[d.section] ? d.section : 'other', description: String(d.description || '').slice(0, 140), sort: Number(d.sort) || 0 } }) },
  offers: { title: 'offer', fields: o => `<label class="field"><span>Title</span><input name="title" required maxlength="60" value="${esc(o.title || '')}"></label><label class="field"><span>Description</span><textarea name="description" rows="2" maxlength="300">${esc(o.description || '')}</textarea></label>
      <div class="field-row three"><label class="field"><span>Type</span><select name="type">${Object.entries(OFFER_META).map(([k, v]) => `<option value="${k}" ${o.type === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label><label class="field"><span>Coupon code <em>(optional)</em></span><input name="code" maxlength="20" value="${esc(o.code || '')}"></label><label class="field"><span>Valid till <em>(optional)</em></span><input name="until" type="date" value="${esc(o.until || '')}"></label></div>
      <div class="field-row"><label class="field"><span>Sort order</span><input name="sort" type="number" value="${Number(o.sort) || 0}"></label><div class="checks" style="align-self:end"><label class="toggle"><input type="checkbox" name="active" ${o.active === false ? '' : 'checked'}> <span>Active</span></label><label class="toggle"><input type="checkbox" name="home" ${o.home ? 'checked' : ''}> <span>Show on home</span></label></div></div>`,
    build: (d, id) => ({ id: id || `${slugify(d.title)}-${rid(3).toLowerCase()}`, data: { title: d.title.trim().slice(0, 60), description: String(d.description || '').slice(0, 300), type: OFFER_META[d.type] ? d.type : 'limited', code: String(d.code || '').trim().toUpperCase().slice(0, 20), until: d.until || '', active: !!d.active, home: !!d.home, sort: Number(d.sort) || 0 } }) },
  coupons: { title: 'coupon', fields: c => `<div class="field-row"><label class="field"><span>Code</span><input name="code" required maxlength="20" value="${esc(c.id || '')}" ${c.id ? 'readonly' : ''} style="text-transform:uppercase"></label><label class="field"><span>Type</span><select name="type"><option value="percent" ${c.type !== 'flat' ? 'selected' : ''}>Percent off</option><option value="flat" ${c.type === 'flat' ? 'selected' : ''}>Flat ₹ off</option></select></label></div>
      <div class="field-row three"><label class="field"><span>Value</span><input name="value" type="number" min="0" required value="${esc(c.value ?? '')}"></label><label class="field"><span>Min order ₹</span><input name="minOrder" type="number" min="0" value="${esc(c.minOrder ?? 0)}"></label><label class="field"><span>Max discount ₹ <em>(0 = none)</em></span><input name="maxDiscount" type="number" min="0" value="${esc(c.maxDiscount ?? 0)}"></label></div>
      <div class="field-row"><label class="field"><span>Valid till <em>(optional)</em></span><input name="until" type="date" value="${esc(c.until || '')}"></label><div class="checks" style="align-self:end"><label class="toggle"><input type="checkbox" name="active" ${c.active === false ? '' : 'checked'}> <span>Active</span></label><label class="toggle"><input type="checkbox" name="studentOnly" ${c.studentOnly ? 'checked' : ''}> <span>Students only</span></label></div></div>`,
    build: (d, id) => { const code = (id || String(d.code || '')).trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); return { id: code, data: { type: d.type === 'flat' ? 'flat' : 'percent', value: Math.max(0, Number(d.value) || 0), minOrder: Math.max(0, Number(d.minOrder) || 0), maxDiscount: Math.max(0, Number(d.maxDiscount) || 0), until: d.until || '', active: !!d.active, studentOnly: !!d.studentOnly } }; } }
};
function adminSimpleModal(kind, id) {
  const list = { categories: st.cats, offers: st.offers, coupons: st.coupons }[kind];
  const item = (list.find(x => x.id === id)) || {};
  modal(`<h2>${id ? 'Edit' : 'Add'} ${SIMPLE[kind].title}</h2><form class="form" data-form="admin-${kind === 'categories' ? 'category' : kind.slice(0, -1)}" data-id="${esc(id || '')}" novalidate>${SIMPLE[kind].fields(item)}<p class="form-error" data-form-error hidden></p><button class="btn btn-primary" type="submit">Save</button></form>`);
}
async function adminSaveSimple(f, btn, kind) {
  const d = fd(f);
  const { id, data } = SIMPLE[kind].build(d, f.dataset.id);
  if (!id) return showErr(f, 'Please fill in the required fields.');
  if (kind === 'coupons' && data.type === 'percent' && data.value > 100) return showErr(f, 'Percent can\'t exceed 100.');
  if (!f.dataset.id && ({ categories: st.cats, offers: st.offers, coupons: st.coupons }[kind]).some(x => x.id === id)) return showErr(f, 'That already exists. Edit it instead.');
  await busy(btn, async () => { try { await doc(`${kind}/${id}`).set(data); closeModal(); toast('Saved'); } catch (e) { showErr(f, errMsg(e)); } });
}
function simpleTable(kind, cols, rowFn) {
  const list = { categories: st.cats, offers: st.offers, coupons: st.coupons }[kind];
  return `<div class="toolbar"><span class="muted">${list.length} total</span><button class="btn btn-primary btn-sm" data-act="adm-simple" data-kind="${kind}">${icon('plus')} Add ${SIMPLE[kind].title}</button></div>
  <div class="panel scroll-x"><table class="list-table admin-table stack"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}<th></th></tr></thead><tbody>${list.map(x => `<tr>${rowFn(x).map((v, i) => `<td data-l="${cols[i]}">${v}</td>`).join('')}<td class="actions"><button class="btn btn-outline btn-sm" data-act="adm-simple" data-kind="${kind}" data-id="${esc(x.id)}">Edit</button><button class="icon-del" data-act="adm-simple-del" data-kind="${kind}" data-id="${esc(x.id)}" aria-label="Delete">${icon('trash')}</button></td></tr>`).join('') || `<tr><td colspan="${cols.length + 1}" class="muted">Nothing yet.</td></tr>`}</tbody></table></div>`;
}
const adminCategories = () => simpleTable('categories', ['Name', 'Section', 'Products', 'Sort'], c => [`<strong>${esc(c.name)}</strong><br><span class="muted tiny-cell">${esc(c.description || '')}</span>`, esc(SECTIONS[c.section] || c.section), st.products.filter(p => p.cat === c.id).length, Number(c.sort) || 0]);
const adminOffers = () => simpleTable('offers', ['Offer', 'Code', 'Valid till', 'Status'], o => [`<strong>${esc(o.title)}</strong><br><span class="muted tiny-cell">${esc((OFFER_META[o.type] || ['Offer'])[0])}</span>`, o.code ? `<span class="mono">${esc(o.code)}</span>` : '—', o.until ? fmtDate(o.until) : 'No end date', `${o.active === false ? 'Hidden' : 'Active'}${o.home ? ' · Home' : ''}`]);
const adminCoupons = () => `<p class="muted">Coupons are checked at checkout. Offers can show a coupon code to customers.</p>` + simpleTable('coupons', ['Code', 'Discount', 'Rules', 'Used', 'Status'], c => [`<span class="mono"><strong>${esc(c.id)}</strong></span>`, c.type === 'flat' ? inr(c.value) + ' off' : `${Number(c.value)}% off${Number(c.maxDiscount) ? ` (max ${inr(c.maxDiscount)})` : ''}`, `${Number(c.minOrder) ? 'Min ' + inr(c.minOrder) : 'No minimum'}${c.studentOnly ? ' · Students' : ''}${c.until ? ' · till ' + fmtDate(c.until) : ''}`, allOrders().filter(o => o.coupon === c.id && o.st.status !== 'cancelled').length, c.active === false || (c.until && c.until < ymd()) ? 'Inactive' : 'Active']);
function adminStudents() {
  const all = Object.entries(st.A.customers).filter(([, c]) => c.student);
  const pend = pendingStudents();
  const done = all.filter(([uid]) => !pend.some(p => p[0] === uid));
  const row = ([uid, c], pending) => { const a = c.student, sp = (st.A.accounts[uid] || {}).student; return `<div class="panel student-row"><div class="id-thumb">${a.idAsset ? `<button data-act="adm-id" data-asset="${esc(a.idAsset)}" aria-label="View ID"><img src="/_blob/${esc(a.idAsset)}" alt="Student ID"></button>` : '<p class="muted tiny-cell">No ID photo uploaded. Ask the student to share it on WhatsApp.</p>'}</div>
    <div class="student-info"><h4>${esc(a.name)} ${!pending && sp ? `<span class="status-pill s-${esc(sp.status)}">${esc(sp.status)}</span>` : '<span class="status-pill s-pending">pending</span>'}</h4><dl class="mini-kv"><dt>Institution</dt><dd>${esc(a.institution)}</dd><dt>Course</dt><dd>${esc(a.course || '—')}</dd><dt>Student ID</dt><dd class="mono">${esc(a.idNo)}</dd><dt>Mobile</dt><dd>${esc(a.mobile)}</dd><dt>Applied</dt><dd>${fmtDT(a.appliedAt)}</dd>${a.ref ? `<dt>Referral</dt><dd class="mono">${esc(a.ref)}</dd>` : ''}${sp && sp.memberNo ? `<dt>Member no.</dt><dd class="mono">${esc(sp.memberNo)}</dd><dt>Valid till</dt><dd>${fmtDate(sp.validUntil)}</dd>` : ''}${sp && sp.note ? `<dt>Note</dt><dd>${esc(sp.note)}</dd>` : ''}</dl></div>
    <div class="student-actions">${pending ? `<button class="btn btn-primary btn-sm" data-act="adm-approve" data-uid="${esc(uid)}">Approve</button><button class="btn btn-outline btn-sm" data-act="adm-reject" data-uid="${esc(uid)}">Reject</button>` : sp && sp.status === 'approved' ? `<button class="btn btn-outline btn-sm" data-act="adm-revoke" data-uid="${esc(uid)}">Revoke</button>` : ''}<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/91${esc(normMobile(a.mobile))}">${WA} Message</a></div></div>`; };
  return `<h2 style="margin:0">Waiting for approval (${pend.length})</h2><div class="student-list">${pend.map(p => row(p, true)).join('') || '<p class="muted">No applications waiting.</p>'}</div>
    <h2 style="margin:1rem 0 0">Decided (${done.length})</h2><div class="student-list">${done.map(p => row(p, false)).join('') || '<p class="muted">None yet.</p>'}</div>`;
}
function adminCustomers() {
  const orders = allOrders();
  const list = Object.entries(st.A.customers).map(([uid, c]) => { const os = orders.filter(o => o.uid === uid && o.st.status === 'completed'); return { uid, c, acc: st.A.accounts[uid] || {}, n: orders.filter(o => o.uid === uid).length, spent: os.reduce((a, o) => a + o.total, 0) }; }).sort((a, b) => b.spent - a.spent || String(a.c.name).localeCompare(String(b.c.name)));
  return `<div class="kpis three">${kpi('Customers', list.length)}${kpi('Points outstanding', list.reduce((a, x) => a + (Number(x.acc.points) || 0), 0).toLocaleString('en-IN'))}${kpi('Active Student Passes', list.filter(x => x.acc.student && x.acc.student.status === 'approved' && x.acc.student.validUntil >= ymd()).length)}</div>
  <div class="panel scroll-x"><table class="list-table admin-table stack"><thead><tr><th>Customer</th><th>Mobile</th><th>Orders</th><th>Spent</th><th>Points</th><th>Referral code</th><th></th></tr></thead><tbody>
  ${list.map(x => `<tr><td data-l="Customer"><strong>${esc(x.c.name || '—')}</strong><br><span class="muted tiny-cell">Joined ${fmtDate(x.c.createdAt)}${x.c.dob ? ' · Birthday ' + parseDay(x.c.dob).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}${x.acc.student && x.acc.student.status === 'approved' ? ' · Student' : ''}</span></td><td data-l="Mobile">${esc(x.c.mobile || '')}</td><td data-l="Orders">${x.n}</td><td data-l="Spent">${inr(x.spent)}</td><td data-l="Points"><strong>${Number(x.acc.points) || 0}</strong></td><td data-l="Code" class="mono">${esc(x.c.refCode || '')}</td><td class="actions"><button class="btn btn-outline btn-sm" data-act="adm-points" data-uid="${esc(x.uid)}">Adjust points</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted">No customers yet.</td></tr>'}</tbody></table></div>`;
}
function adminReferrals() {
  const byCode = Object.fromEntries(Object.entries(st.A.customers).map(([uid, c]) => [c.refCode, { uid, c }]));
  const refs = Object.entries(st.A.customers).filter(([, c]) => c.referredBy || (c.student && c.student.ref));
  return `<div class="panel scroll-x"><table class="list-table admin-table stack"><thead><tr><th>New customer</th><th>Referred by</th><th>Type</th><th>Status</th></tr></thead><tbody>
  ${refs.flatMap(([uid, c]) => { const acc = st.A.accounts[uid] || {}; const out = []; if (c.referredBy) { const r = byCode[c.referredBy]; out.push(`<tr><td data-l="Customer">${esc(c.name)}</td><td data-l="Referred by">${r ? esc(r.c.name) : '<span class="muted">Unknown code</span>'} <span class="mono tiny-cell">${esc(c.referredBy)}</span></td><td data-l="Type">First order</td><td data-l="Status">${acc.referralDone ? '<span class="status-pill s-completed">Rewarded</span>' : '<span class="status-pill s-pending">Waiting for first completed order</span>'}</td></tr>`); } if (c.student && c.student.ref) { const r = byCode[c.student.ref]; out.push(`<tr><td data-l="Customer">${esc(c.name)}</td><td data-l="Referred by">${r ? esc(r.c.name) : '<span class="muted">Unknown code</span>'} <span class="mono tiny-cell">${esc(c.student.ref)}</span></td><td data-l="Type">Student Pass</td><td data-l="Status">${acc.studentRefDone ? '<span class="status-pill s-completed">Rewarded</span>' : '<span class="status-pill s-pending">Waiting for approval</span>'}</td></tr>`); } return out; }).join('') || '<tr><td colspan="4" class="muted">No referrals yet.</td></tr>'}</tbody></table></div>`;
}
function adminEnquiries() {
  const list = Object.entries(st.A.enqs).flatMap(([uid, es]) => es.map(e => ({ ...e, uid }))).sort((a, b) => Number(a.handled) - Number(b.handled) || String(b.createdAt).localeCompare(String(a.createdAt)));
  const T = { general: 'General', custom_cake: 'Custom cake', bulk: 'Bulk / corporate', feedback: 'Feedback' };
  return `<div class="order-list">${list.map(e => `<div class="panel"><div class="order-top"><div><strong>${esc(e.name)}</strong> · ${esc(e.mobile)}${e.email ? ' · ' + esc(e.email) : ''}<br><span class="tiny" style="margin:0">${esc(T[e.type] || e.type)} · ${fmtDT(e.createdAt)}</span></div><span class="status-pill ${e.handled ? 's-completed' : 's-pending'}">${e.handled ? 'Handled' : 'New'}</span></div><p style="white-space:pre-line;margin:0">${esc(e.message)}</p>
    <div class="order-actions"><button class="btn btn-outline btn-sm" data-act="adm-enq-done" data-uid="${esc(e.uid)}" data-id="${esc(e.id)}">${e.handled ? 'Mark as new' : 'Mark handled'}</button><a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/91${esc(normMobile(e.mobile))}?text=${encodeURIComponent(`Hello ${e.name}, thank you for contacting ${BIZ()}.`)}">${WA} Reply on WhatsApp</a></div></div>`).join('') || '<p class="empty-state">No enquiries yet.</p>'}</div>`;
}
function series(range, count) {
  const orders = allOrders().filter(o => o.st.status !== 'cancelled');
  const buckets = [];
  const now = new Date(); now.setHours(0, 0, 0, 0);
  for (let i = count - 1; i >= 0; i--) {
    let start, end, label;
    if (range === 'daily') { start = new Date(now); start.setDate(now.getDate() - i); end = new Date(start); end.setDate(start.getDate() + 1); label = start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }
    else if (range === 'weekly') { const mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7) - i * 7); start = mon; end = new Date(mon); end.setDate(mon.getDate() + 7); label = 'Wk ' + mon.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }
    else { start = new Date(now.getFullYear(), now.getMonth() - i, 1); end = new Date(start.getFullYear(), start.getMonth() + 1, 1); label = start.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }); }
    const os = orders.filter(o => { const t = new Date(o.createdAt); return t >= start && t < end; });
    buckets.push({ label, revenue: os.reduce((a, o) => a + o.total, 0), count: os.length });
  }
  return buckets;
}
function bars(data) {
  const max = Math.max(1, ...data.map(d => d.revenue));
  return `<div class="bars">${data.map(d => `<div class="bar-row"><span>${esc(d.label)}</span><div class="track" title="${plural(d.count, 'order')}"><div class="fill" style="width:${(d.revenue / max * 100).toFixed(1)}%"></div></div><b>${inr(d.revenue)}</b></div>`).join('')}</div>`;
}
function adminReports() {
  const r = st.reportRange, count = { daily: 14, weekly: 12, monthly: 12 }[r];
  const data = series(r, count);
  const rev = data.reduce((a, d) => a + d.revenue, 0), n = data.reduce((a, d) => a + d.count, 0);
  const orders = allOrders().filter(o => o.st.status !== 'cancelled');
  const top = {};
  orders.forEach(o => (o.items || []).forEach(l => { const k = l.name; top[k] = top[k] || { qty: 0, rev: 0 }; top[k].qty += l.qty; top[k].rev += l.price * l.qty; }));
  const topList = Object.entries(top).sort((a, b) => b[1].rev - a[1].rev).slice(0, 10);
  return `<div class="toolbar"><div class="seg">${[['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']].map(([k, l]) => `<button data-act="adm-range" data-v="${k}" class="${r === k ? 'is-active' : ''}">${l}</button>`).join('')}</div><span class="muted">Excludes cancelled orders</span></div>
  <div class="kpis three">${kpi('Revenue', inr(rev), `last ${count} ${r === 'daily' ? 'days' : r === 'weekly' ? 'weeks' : 'months'}`)}${kpi('Orders', n)}${kpi('Average order', inr(n ? rev / n : 0))}</div>
  <div class="admin-grid"><div class="panel"><h2>Revenue</h2>${bars(data)}</div><div class="panel"><h2>Top products</h2>${topList.length ? `<table class="list-table"><tbody>${topList.map(([k, v]) => `<tr><td>${esc(k)}<br><span class="muted tiny-cell">${v.qty} sold</span></td><td style="text-align:right">${inr(v.rev)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No sales yet.</p>'}</div></div>`;
}
function adminVerify() {
  const q = st.verifyQuery || '';
  let result = '';
  if (q) {
    const hit = Object.entries(st.A.accounts).find(([, a]) => a.student && String(a.student.memberNo).toUpperCase() === q);
    if (!hit) result = `<div class="verify-card card is-invalid"><div class="verify-icon">${icon('close')}</div><h2>No pass found</h2><p class="muted">No Student Pass has the number ${esc(q)}.</p></div>`;
    else { const [uid, a] = hit; const c = st.A.customers[uid] || {}; const sp = a.student; const valid = sp.status === 'approved' && sp.validUntil >= ymd(); result = `<div class="verify-card card ${valid ? 'is-valid' : 'is-invalid'}"><div class="verify-icon">${icon(valid ? 'check' : 'close')}</div><h2>${valid ? 'Valid Student Pass' : 'Pass not valid'}</h2><dl class="kv"><dt>Member</dt><dd>${esc(sp.name || (c.student || {}).name)}</dd><dt>Institution</dt><dd>${esc(sp.institution || (c.student || {}).institution)}</dd><dt>Member no.</dt><dd class="mono">${esc(sp.memberNo)}</dd><dt>Status</dt><dd>${valid ? 'Active' : sp.status === 'approved' ? 'Expired' : esc(sp.status)}</dd><dt>Valid till</dt><dd>${fmtDate(sp.validUntil)}</dd></dl></div>`; }
  }
  return `<div class="panel"><p class="muted">Scan the QR on a student's card with your phone camera: it shows the member number. Enter it here to check the pass is genuine and active.</p><form class="inline-form" data-form="admin-verify"><label class="field"><span>Member number</span><input id="vf-no" name="no" required placeholder="VSB-SP-2026-0001" value="${esc(q)}" style="text-transform:uppercase"></label><button class="btn btn-primary" type="submit">Verify</button></form></div>${result}`;
}
const testiRow = t => `<div class="testi-row"><input name="tname" placeholder="Customer name" maxlength="40" value="${esc(t.name || '')}" aria-label="Name"><select name="trating" aria-label="Rating">${[5, 4, 3, 2, 1].map(n => `<option ${Number(t.rating) === n ? 'selected' : ''}>${n}</option>`).join('')}</select><textarea name="ttext" rows="2" maxlength="300" placeholder="What they said" aria-label="Feedback">${esc(t.text || '')}</textarea><button type="button" class="icon-del" data-act="adm-testi-del" aria-label="Remove">${icon('trash')}</button></div>`;
function adminSettings() {
  const s = S();
  const f = (k, label, type = 'text', extra = '') => `<label class="field"><span>${label}</span><input id="st-${k}" name="${k}" type="${type}" value="${esc(s[k] ?? '')}" ${extra}></label>`;
  const ta = (k, label, ph) => `<label class="field"><span>${label}</span><textarea id="st-${k}" name="${k}" rows="3" placeholder="${ph}">${esc(s[k] || '')}</textarea></label>`;
  const chk = (k, label) => `<label class="toggle"><input type="checkbox" id="st-${k}" name="${k}" ${s[k] === true || s[k] === '1' ? 'checked' : ''}> <span>${label}</span></label>`;
  return `<form class="settings" data-form="admin-settings" novalidate>
  <div class="panel"><h2>Business details</h2><p class="muted">Shown across the site. Leave blank anything you don't want to publish yet.</p>
    <div class="field-row">${f('business_name', 'Business name', 'text', 'required maxlength="60"')}${f('whatsapp', 'WhatsApp number', 'tel', 'placeholder="10-digit mobile" maxlength="15"')}</div>
    <div class="field-row">${f('phone', 'Phone', 'tel', 'maxlength="20"')}${f('email', 'Email', 'email', 'maxlength="120"')}</div>
    <div class="field-row">${ta('address', 'Branch 1 address', 'Shop no., street, area, city, pincode')}${ta('address_2', 'Branch 2 address <em>(optional)</em>', 'Leave blank if you have one shop')}</div>
    <div class="field-row">${f('map_link', 'Branch 1 Google Maps link', 'url', 'placeholder="https://maps.app.goo.gl/…"')}${f('map_link_2', 'Branch 2 Google Maps link', 'url', 'placeholder="https://maps.app.goo.gl/…"')}</div>
    <div class="field-row">${ta('hours', 'Business hours', 'e.g. Mon–Sun 8 am – 10 pm')}</div>
    <div class="field-row">${f('instagram', 'Instagram link', 'url', 'placeholder="https://instagram.com/…"')}${f('facebook', 'Facebook link', 'url', 'placeholder="https://facebook.com/…"')}</div>
    ${chk('sample_notice', 'Show the "preview catalogue" notice (turn off once real prices and photos are in)')}</div>
  <div class="panel"><h2>Ordering &amp; delivery</h2>${chk('delivery_enabled', 'Offer home delivery')}<div class="field-row">${f('delivery_fee', 'Delivery fee ₹', 'number', 'min="0"')}${f('free_delivery_above', 'Free delivery above ₹ (0 = never)', 'number', 'min="0"')}</div></div>
  <div class="panel"><h2>Loyalty points</h2><div class="field-row three">${f('earn_rupees_per_point', 'Spend ₹ to earn 1 point', 'number', 'min="1"')}${f('point_value_rupees', '1 point is worth ₹', 'number', 'min="0" step="0.5"')}${f('min_redeem_points', 'Minimum points to redeem', 'number', 'min="0"')}</div>
    <div class="field-row three">${f('max_redeem_percent', 'Max % of order payable by points', 'number', 'min="0" max="100"')}${f('signup_bonus_points', 'Welcome points', 'number', 'min="0"')}${f('referral_bonus_points', 'Referral points (each)', 'number', 'min="0"')}</div>
    <div class="field-row three">${f('birthday_bonus_points', 'Birthday points', 'number', 'min="0"')}</div></div>
  <div class="panel"><h2>Student Pass</h2><div class="field-row three">${f('student_discount_percent', 'Student discount %', 'number', 'min="0" max="90"')}${f('student_validity_months', 'Pass validity (months)', 'number', 'min="1" max="48"')}${f('student_referral_points', 'Student referral points', 'number', 'min="0"')}</div></div>
  <div class="panel"><h2>Billing &amp; GST</h2><p class="muted">Used by the counter billing screen and shown on bills. Check GST rates and HSN codes with your accountant.</p>
    <div class="field-row three">${f('branch_1_name', 'Branch 1 name', 'text', 'maxlength="40"')}${f('branch_2_name', 'Branch 2 name', 'text', 'maxlength="40"')}${f('bill_prefix', 'Bill number prefix', 'text', 'maxlength="6"')}</div>
    ${chk('gst_enabled', 'Show GST on bills (CGST + SGST)')}${chk('prices_include_gst', 'Product prices already include GST (untick to add GST on top)')}
    <div class="field-row three">${f('gstin', 'GSTIN', 'text', 'maxlength="15"')}${f('fssai', 'FSSAI licence no.', 'text', 'maxlength="20"')}<label class="field"><span>Default GST rate</span><select id="st-default_gst_rate" name="default_gst_rate">${[0, 5, 12, 18, 28].map(n => `<option value="${n}" ${Number(s.default_gst_rate) === n ? 'selected' : ''}>${n}%</option>`).join('')}</select></label></div>
    <div class="field-row">${f('receipt_footer', 'Message at the bottom of bills', 'text', 'maxlength="120"')}</div>
    ${chk('billing_points', "Give loyalty points on counter bills when the customer's mobile matches a registered customer")}</div>
  <div class="panel"><h2>Customer testimonials</h2><p class="muted">Add only real feedback you have permission to share.</p><div id="st-testis">${(Array.isArray(s.testimonials) ? s.testimonials : []).map(testiRow).join('')}</div><button type="button" class="btn btn-outline btn-sm" data-act="adm-testi-add">${icon('plus')} Add testimonial</button></div>
  <div class="panel"><h2>Backup</h2><p class="muted">Your data is stored safely with this app. To keep your own copy, copy everything as JSON and save it somewhere safe.</p><div><button type="button" class="btn btn-outline btn-sm" data-act="adm-export">${icon('copy')} Copy all data as JSON</button></div><textarea id="export-out" class="json-out" readonly hidden data-no-restore="1" aria-label="Exported data"></textarea></div>
  <p class="form-error" data-form-error hidden></p><div class="sticky-save"><button class="btn btn-primary btn-lg" type="submit">Save settings</button></div></form>`;
}
async function adminSaveSettings(f, btn) {
  if (!st.owner) return showErr(f, 'Only the owner can change settings.');
  const d = fd(f);
  if (!String(d.business_name || '').trim()) return showErr(f, 'Business name is required.');
  if (d.whatsapp && !validMobile(d.whatsapp) && digits(d.whatsapp).length < 11) return showErr(f, 'Enter the WhatsApp number as a 10-digit mobile, or with country code.');
  for (const [k, l] of [['instagram', 'Instagram link'], ['facebook', 'Facebook link'], ['map_link', 'Branch 1 Google Maps link'], ['map_link_2', 'Branch 2 Google Maps link']]) if (d[k] && !safeUrl(d[k])) return showErr(f, `The ${l} must start with https://`);
  const numbers = ['delivery_fee', 'free_delivery_above', 'earn_rupees_per_point', 'point_value_rupees', 'min_redeem_points', 'max_redeem_percent', 'signup_bonus_points', 'referral_bonus_points', 'birthday_bonus_points', 'student_discount_percent', 'student_validity_months', 'student_referral_points'];
  const out = { business_name: d.business_name.trim().slice(0, 60) };
  for (const k of ['whatsapp', 'phone', 'email', 'address', 'address_2', 'hours', 'instagram', 'facebook', 'map_link', 'map_link_2']) out[k] = String(d[k] || '').trim().slice(0, 400);
  for (const k of numbers) out[k] = Math.max(0, Number(d[k]) || 0);
  out.earn_rupees_per_point = Math.max(1, out.earn_rupees_per_point); out.max_redeem_percent = Math.min(100, out.max_redeem_percent); out.student_validity_months = Math.max(1, out.student_validity_months || 12);
  for (const k of ['sample_notice', 'delivery_enabled', 'gst_enabled', 'prices_include_gst', 'billing_points']) out[k] = !!d[k];
  for (const k of ['branch_1_name', 'branch_2_name', 'gstin', 'fssai', 'receipt_footer']) out[k] = String(d[k] || '').trim().slice(0, 120);
  out.gstin = out.gstin.toUpperCase().slice(0, 15);
  out.bill_prefix = String(d.bill_prefix || 'VSB').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'VSB';
  out.default_gst_rate = [0, 5, 12, 18, 28].includes(Number(d.default_gst_rate)) ? Number(d.default_gst_rate) : 5;
  const names = $$('[name="tname"]', f), ratings = $$('[name="trating"]', f), texts = $$('[name="ttext"]', f);
  out.testimonials = names.map((n, i) => ({ name: n.value.trim(), rating: Number(ratings[i].value) || 5, text: texts[i].value.trim() })).filter(t => t.name && t.text).slice(0, 12);
  await busy(btn, async () => { try { await doc('site/settings').set(out); toast('Settings saved'); } catch (e) { showErr(f, errMsg(e)); } });
}

// ---- admin writes: accounts are written only by admins
const accQueue = {};
function blankAccount() { return { points: 0, ledger: [], statuses: {}, birthdayYears: [], referrals: 0, createdAt: new Date().toISOString() }; }
function addPoints(acc, delta, reason) { delta = Math.round(delta); if (!delta) return; acc.points = (Number(acc.points) || 0) + delta; acc.ledger = [{ at: new Date().toISOString(), delta, reason }, ...(acc.ledger || [])].slice(0, 200); }
function writeAccount(uid, mutate) {
  const run = async () => {
    const cur = st.A.accounts[uid];
    const acc = cur ? clone(cur) : blankAccount();
    delete acc.id;
    acc.statuses = acc.statuses || {}; acc.ledger = acc.ledger || [];
    const changed = mutate(acc);
    if (changed === false) return;
    acc.updatedAt = new Date().toISOString();
    await doc('accounts/' + uid).set(acc);
    st.A.accounts[uid] = { id: uid, ...acc };
  };
  accQueue[uid] = (accQueue[uid] || Promise.resolve()).then(run, run);
  return accQueue[uid];
}
let processing = false;
async function adminProcess() {
  if (!st.admin || processing || !st.A.custLoaded || !st.A.accLoaded) return;
  processing = true;
  try {
    const year = new Date().getFullYear(), month = new Date().getMonth() + 1;
    for (const [uid, c] of Object.entries(st.A.customers)) {
      if (!st.A.ordersLoaded[uid]) continue;
      const orders = Object.values(st.A.orders[uid] || {});
      const cur = st.A.accounts[uid];
      const newOrders = orders.filter(o => !(cur && cur.statuses && cur.statuses[o.id]));
      const wantsBirthday = Number(c.birthdayClaim) === year && c.dob && Number(c.dob.slice(5, 7)) === month && !((cur && cur.birthdayYears) || []).includes(year);
      if (cur && !newOrders.length && !wantsBirthday) continue;
      await writeAccount(uid, acc => {
        if (!cur) addPoints(acc, num('signup_bonus_points'), 'Welcome bonus');
        newOrders.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))).forEach(o => {
          const s = { status: 'placed', events: [{ status: 'placed', at: o.createdAt }] };
          const want = Math.max(0, Math.round(Number(o.pointsUsed) || 0));
          if (want) { const use = Math.min(want, Math.max(0, Number(acc.points) || 0)); if (use) addPoints(acc, -use, `Redeemed on order ${o.id}`); s.redeemed = use; if (use < want) s.flag = `Customer had only ${use} of the ${want} points used on this order. Collect ${inr((want - use) * num('point_value_rupees'))} extra.`; }
          acc.statuses[o.id] = s;
        });
        if (wantsBirthday) { addPoints(acc, num('birthday_bonus_points'), `Birthday reward ${year}`); acc.birthdayYears = [...(acc.birthdayYears || []), year]; }
      });
    }
  } catch (e) { console.warn('adminProcess', e); }
  finally { processing = false; }
}
function referrerOf(code, selfUid) { const hit = Object.entries(st.A.customers).find(([uid, c]) => c.refCode && c.refCode === code && uid !== selfUid); return hit ? hit[0] : null; }
async function adminSetStatus(uid, code, status) {
  const order = (st.A.orders[uid] || {})[code]; const c = st.A.customers[uid] || {};
  if (!order || !STATUS[status]) return;
  let refUid = null;
  try {
    await writeAccount(uid, acc => {
      const s = acc.statuses[code] || { status: 'placed', events: [{ status: 'placed', at: order.createdAt }], redeemed: 0 };
      if (s.status === status || s.status === 'cancelled' || s.status === 'completed') return false;
      s.status = status; s.events = [...(s.events || []), { status, at: new Date().toISOString() }];
      if (status === 'completed') {
        const pts = num('earn_rupees_per_point') ? Math.floor(order.total / num('earn_rupees_per_point')) : 0;
        if (pts > 0) { addPoints(acc, pts, `Points for order ${code}`); s.earned = pts; }
        if (c.referredBy && !acc.referralDone) { refUid = referrerOf(c.referredBy, uid); if (refUid) { acc.referralDone = true; addPoints(acc, num('referral_bonus_points'), 'Referral bonus: your first order'); } }
      }
      if (status === 'cancelled' && s.redeemed) { addPoints(acc, s.redeemed, `Points refunded: order ${code} cancelled`); s.redeemed = 0; }
      acc.statuses[code] = s;
    });
    if (refUid) await writeAccount(refUid, a => { addPoints(a, num('referral_bonus_points'), `Referral bonus: ${c.name || 'a friend'} completed their first order`); a.referrals = (Number(a.referrals) || 0) + 1; });
    toast(`${code}: ${STATUS[status]}`);
  } catch (e) { toast(errMsg(e), true); render(true); }
}
async function adminDecideStudent(uid, status, note, btn) {
  const c = st.A.customers[uid]; if (!c || !c.student) return;
  const app = c.student;
  return busy(btn, async () => {
    try {
      let memberNo = ((st.A.accounts[uid] || {}).student || {}).memberNo || '', refUid = null;
      if (status === 'approved' && !memberNo) {
        const year = new Date().getFullYear();
        const ctr = st.A.counter || { year: 0, n: 0 };
        const n = (ctr.year === year ? Number(ctr.n) || 0 : 0) + 1;
        await doc('counters/students').set({ year, n });
        st.A.counter = { year, n };
        memberNo = `VSB-SP-${year}-${pad(n, 4)}`;
      }
      const until = new Date(); until.setMonth(until.getMonth() + num('student_validity_months'));
      await writeAccount(uid, acc => {
        acc.student = status === 'approved'
          ? { status, memberNo, validUntil: ymd(until), name: app.name, institution: app.institution, decidedAt: new Date().toISOString(), appliedAt: app.appliedAt }
          : { ...(acc.student || {}), status, note, decidedAt: new Date().toISOString(), appliedAt: app.appliedAt };
        if (status === 'approved' && app.ref && !acc.studentRefDone) { refUid = referrerOf(app.ref, uid); if (refUid) acc.studentRefDone = true; }
      });
      if (refUid) await writeAccount(refUid, a => { addPoints(a, num('student_referral_points'), `Student referral: ${app.name}`); a.referrals = (Number(a.referrals) || 0) + 1; });
      toast(status === 'approved' ? `Approved · ${memberNo}` : `Marked ${status}`);
    } catch (e) { toast(errMsg(e), true); }
  });
}
async function adminAdjustPoints(f, btn) {
  const d = fd(f); const delta = Math.round(Number(d.delta));
  if (!delta) return toast('Enter a non-zero number of points', true);
  if (!String(d.reason || '').trim()) return toast('Add a reason', true);
  await busy(btn, async () => { try { await writeAccount(f.dataset.uid, acc => addPoints(acc, delta, `${d.reason.trim().slice(0, 80)} (by admin)`)); closeModal(); toast('Points updated'); } catch (e) { toast(errMsg(e), true); } });
}

// ================================================================ BILLING (counter / POS)
// Bills live in bills/<bill no>, stock in stock/<branch>-<product id>, bill
// numbers in counters/bills-<branch>-<financial year>. Admins (owner + Editors) only.
const GST_RATES = [0, 5, 12, 18, 28];
const PAY_MODES = [['cash', 'Cash'], ['upi', 'UPI'], ['card', 'Card'], ['split', 'Split']];
const PAY_LABEL = { cash: 'Cash', upi: 'UPI', card: 'Card', split: 'Split' };
const money = n => '₹' + (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const r3 = n => Math.round((Number(n) || 0) * 1000) / 1000;
const isKg = l => /^1\s*kg$/i.test(String(l || '').trim());
const gramsOf = l => { const m = String(l || '').toLowerCase().match(/(\d+(?:\.\d+)?)\s*(kg|kgs|g|gm|gms|grams?)\b/); return m ? Number(m[1]) * (m[2].startsWith('k') ? 1000 : 1) : null; };
const qtyShow = l => isKg(l.variant) ? (l.qty < 1 ? `${Math.round(l.qty * 1000)} g` : `${+r3(l.qty)} kg`) : String(+r3(l.qty));
const fyOf = date => { const [y, m] = date.split('-').map(Number); const s = m >= 4 ? y : y - 1; return pad(s % 100) + pad((s + 1) % 100); };
const gstCfg = () => { const s = S(); return { mode: s.gst_enabled === false ? 'off' : (s.prices_include_gst === false ? 'exclusive' : 'inclusive'), rate: GST_RATES.includes(Number(s.default_gst_rate)) ? Number(s.default_gst_rate) : 5 }; };
const rateOf = p => p && p.gstRate !== null && p.gstRate !== undefined && p.gstRate !== '' && GST_RATES.includes(Number(p.gstRate)) ? Number(p.gstRate) : gstCfg().rate;
function billBranches() {
  const s = S();
  const list = [{ id: 1, name: s.branch_1_name || 'Branch 1', address: s.address || '' }];
  if (s.address_2 || s.branch_2_name) list.push({ id: 2, name: s.branch_2_name || 'Branch 2', address: s.address_2 || '' });
  return list;
}
const branchName = id => (billBranches().find(b => b.id === id) || { name: `Branch ${id}` }).name;
const stockKey = (branch, pid) => `${branch}-${pid}`;
// Stock is counted in a product's first size; other sizes convert by weight where they can.
function stockUnits(p, variant, qty) {
  const base = p && p.variants && p.variants[0];
  if (!base || base.label === variant) return qty;
  const a = gramsOf(base.label), b = gramsOf(variant);
  return a && b ? qty * b / a : qty;
}

st.pos = {
  branch: (() => { try { return Number(localStorage.getItem('vsb_branch')) === 2 ? 2 : 1; } catch { return 1; } })(),
  lines: [], discType: 'flat', disc: '', mobile: '', name: '', mode: 'cash', tendered: '', split: { cash: '', upi: '', card: '' },
  cat: 'All', q: '', last: null, gridScroll: 0, saving: false
};
st.stock = {}; st.stockLoaded = false;
st.bills = { from: '', to: '', branch: 0, q: '', rows: null, loading: false, key: '' };
st.stockView = { q: '', only: false };

function startBilling() {
  watch(st.db.collection('stock'), s => { st.stock = Object.fromEntries(rows(s).map(r => [r.id, r])); st.stockLoaded = true; if (st.route === 'admin' && st.tab === 'billing') drawPosGrid(); else if (st.route === 'admin' && st.tab === 'stock') scheduleRender(); }, 'a-stock');
}

// Prices a bill. Amounts are worked in paise so rounding stays exact.
function priceBill(lines, discType, discValue) {
  const g = gstCfg();
  const out = lines.map(l => ({ ...l, grossP: Math.round(l.price * l.qty * 100) }));
  const grossP = out.reduce((a, l) => a + l.grossP, 0);
  const dv = Number(discValue) || 0;
  let discP = dv > 0 ? (discType === 'percent' ? Math.round(grossP * Math.min(100, dv) / 100) : Math.round(dv * 100)) : 0;
  discP = Math.min(discP, grossP);
  let left = discP;
  out.forEach((l, i) => {
    const share = i === out.length - 1 ? left : Math.round(discP * (grossP ? l.grossP / grossP : 0));
    left -= share;
    const net = l.grossP - share;
    let taxable = net, tax = 0;
    if (g.mode === 'inclusive') { taxable = Math.round(net * 100 / (100 + l.rate)); tax = net - taxable; }
    else if (g.mode === 'exclusive') tax = Math.round(net * l.rate / 100);
    const c = Math.round(tax / 2);
    Object.assign(l, { taxableP: taxable, cgstP: c, sgstP: tax - c, totalP: taxable + tax });
  });
  const sum = k => out.reduce((a, l) => a + l[k], 0);
  const before = sum('totalP'), totalP = Math.round(before / 100) * 100;
  return {
    mode: g.mode,
    items: out.map(l => ({ productId: l.productId || '', name: l.name, variant: l.variant || '', price: l.price, qty: r3(l.qty), hsn: l.hsn || '', rate: l.rate,
      amount: l.grossP / 100, taxable: l.taxableP / 100, cgst: l.cgstP / 100, sgst: l.sgstP / 100, total: l.totalP / 100 })),
    gross: grossP / 100, discount: discP / 100, taxable: sum('taxableP') / 100, cgst: sum('cgstP') / 100, sgst: sum('sgstP') / 100,
    roundOff: (totalP - before) / 100, total: totalP / 100
  };
}

// ---------------------------------------------------------------- counter screen
function adminBilling() {
  const P = st.pos, br = billBranches();
  if (!br.some(b => b.id === P.branch)) P.branch = 1;
  const cats = ['All', ...new Set(st.cats.map(c => c.name))];
  return `<div class="pos">
    <section class="panel pos-left">
      <div class="pos-head">${br.length > 1 ? `<div class="seg">${br.map(b => `<button data-act="pos-branch" data-v="${b.id}" class="${b.id === P.branch ? 'is-active' : ''}">${esc(b.name)}</button>`).join('')}</div>` : `<strong>${esc(br[0].name)}</strong>`}
        <label class="sr-only" for="pos-q">Search items</label><input type="search" id="pos-q" placeholder="Search item… (Enter adds)" value="${esc(P.q)}" autocomplete="off" data-no-restore="1"></div>
      <div class="pos-cats">${cats.map(c => `<button data-act="pos-cat" data-v="${esc(c)}" class="${c === P.cat ? 'is-active' : ''}">${esc(c)}</button>`).join('')}</div>
      <div class="pos-grid" id="pos-grid">${posGridHTML()}</div>
      <button class="btn btn-outline btn-sm pos-loose" data-act="pos-loose">${icon('plus')} Loose item (not in the list)</button>
    </section>
    <section class="panel pos-right" id="pos-bill">${posBillHTML()}</section>
  </div><button class="btn btn-primary pos-jump" id="pos-jump" data-act="pos-jump" ${P.lines.length ? '' : 'hidden'}>${posJumpText()}</button>`;
}
function posPriceText(p) {
  const v = p.variants;
  if (!v.length) return 'Enter price';
  if (v.length === 1) return isKg(v[0].label) ? `${inr(v[0].price)} / kg` : `${inr(v[0].price)}${/^(1 piece|each)$/i.test(v[0].label) ? '' : ' · ' + esc(v[0].label)}`;
  return `from ${inr(Math.min(...v.map(x => x.price)))}`;
}
function posProducts() {
  const P = st.pos, q = P.q.trim().toLowerCase();
  const catName = id => (st.cats.find(c => c.id === id) || {}).name || 'Other';
  return st.products.filter(p => p.available !== false && (P.cat === 'All' || catName(p.cat) === P.cat) && (!q || p.name.toLowerCase().includes(q)));
}
function posGridHTML() {
  const list = posProducts();
  if (!list.length) return '<p class="muted">No items match. Use “Loose item” for anything not in the list.</p>';
  return list.map(p => {
    const s = st.stock[stockKey(st.pos.branch, p.id)];
    const tag = s ? `<em class="${s.qty <= 0 ? 'out' : s.qty <= (s.low || 0) ? 'low' : ''}">${+r3(s.qty)} left</em>` : '';
    return `<button class="pos-item" data-act="pos-pick" data-id="${esc(p.id)}"><img src="${esc(imgSrc(p))}" alt="" loading="lazy" decoding="async"><span class="pi-text"><strong>${esc(p.name)}</strong><span>${posPriceText(p)}</span>${tag}</span></button>`;
  }).join('');
}
function drawPosGrid() { const g = $('#pos-grid'); if (g) g.innerHTML = posGridHTML(); }
const posJumpText = () => { const L = st.pos.lines; return `View bill · ${plural(L.length, 'item')} · ${money(L.reduce((a, l) => a + l.price * l.qty, 0))}`; };
function posBillHTML() {
  const P = st.pos;
  const q = P.lines.length ? priceBill(P.lines, P.discType, P.disc) : null;
  const row = (l, v, c = '') => `<div class="${c}"><span>${l}</span><span>${v}</span></div>`;
  return `<div class="panel-head"><h2>Bill</h2>${P.lines.length ? '<button class="link-btn" data-act="pos-clear">Clear</button>' : ''}</div>
    ${P.lines.length ? `<ul class="pos-lines">${P.lines.map(l => {
      const p = st.products.find(x => x.id === l.productId);
      const s = l.productId && st.stock[stockKey(P.branch, l.productId)];
      return `<li data-key="${l.key}"><img class="pl-img" src="${esc(p ? imgSrc(p) : 'img/products/placeholder.svg')}" alt="">
        <div class="pl-name"><strong>${esc(l.name)}</strong><span>${l.weighed ? `${inr(l.price)}/kg` : `${esc(l.variant)}${l.variant ? ' · ' : ''}${money(l.price)}`}</span>${s && s.qty - stockUnits(p, l.variant, l.qty) < 0 ? `<em class="warn">Stock shows ${+r3(s.qty)} left</em>` : ''}</div>
        <div class="pl-qty">${l.weighed ? `<input type="number" min="1" step="1" value="${Math.round(l.qty * 1000)}" data-pos-grams aria-label="Grams" data-no-restore="1"><small>g</small>`
          : `<button data-act="pos-dec" aria-label="Less">−</button><input type="number" min="0.001" step="any" value="${l.qty}" data-pos-qty aria-label="Quantity" data-no-restore="1"><button data-act="pos-inc" aria-label="More">+</button>`}</div>
        <div class="pl-amt">${money(l.price * l.qty)}</div><button class="icon-del" data-act="pos-rm" aria-label="Remove">${icon('close')}</button></li>`;
    }).join('')}</ul>` : '<p class="empty-state pos-empty">Tap items on the left to start a bill.</p>'}
    <div class="pos-disc"><label for="pos-disc">Discount</label><input id="pos-disc" type="number" min="0" step="any" value="${esc(P.disc)}" placeholder="0" data-no-restore="1">
      <div class="seg">${[['flat', '₹'], ['percent', '%']].map(([v, l]) => `<button data-act="pos-disctype" data-v="${v}" class="${P.discType === v ? 'is-active' : ''}">${l}</button>`).join('')}</div></div>
    <div class="pos-totals" id="pos-totals">${q ? row('Items', money(q.gross)) + (q.discount ? row('Discount', '−' + money(q.discount), 'disc') : '') +
      (q.mode !== 'off' ? row(q.mode === 'inclusive' ? 'Taxable value' : 'Before GST', money(q.taxable), 'muted') + row('CGST', money(q.cgst), 'muted') + row('SGST', money(q.sgst), 'muted') : '') +
      (q.roundOff ? row('Round off', (q.roundOff > 0 ? '+' : '') + money(q.roundOff), 'muted') : '') + row('Total', money(q.total), 'grand') : ''}</div>
    <div class="field-row pos-cust"><label class="field"><span>Customer mobile <em>(optional${S().billing_points !== false ? ', earns points if registered' : ''})</em></span><input id="pos-mobile" type="tel" inputmode="numeric" maxlength="14" value="${esc(P.mobile)}" data-no-restore="1"></label>
      <label class="field"><span>Customer name <em>(optional)</em></span><input id="pos-name" maxlength="80" value="${esc(P.name)}" data-no-restore="1"></label></div>
    <div class="pos-pay"><div class="seg seg-pay">${PAY_MODES.map(([v, l]) => `<button data-act="pos-mode" data-v="${v}" class="${P.mode === v ? 'is-active' : ''}">${l}</button>`).join('')}</div><div id="pos-paybox">${posPayHTML(q)}</div></div>
    <p class="form-error" id="pos-err" hidden></p>
    <div class="pos-actions"><button class="btn btn-primary" data-act="pos-save" ${P.lines.length && !P.saving ? '' : 'disabled'}>Save bill</button></div>
    ${P.last ? `<div class="pos-last"><span>Last bill <strong class="mono">${esc(P.last.no)}</strong> · ${money(P.last.total)}${P.last.tendered > P.last.paid.cash && P.last.paid.cash ? ` · Change <strong>${money(P.last.tendered - P.last.paid.cash)}</strong>` : ''}</span>
      <button class="link-btn" data-act="bill-view" data-id="${esc(P.last.no)}">Show bill</button>${P.last.mobile ? `<a class="link-btn" target="_blank" rel="noopener" href="${esc(billWa(P.last))}">Send on WhatsApp</a>` : ''}</div>` : ''}`;
}
function posPayHTML(q) {
  const P = st.pos, total = q ? q.total : 0;
  if (P.mode === 'cash') {
    const t = Number(P.tendered);
    return `<div class="field-row"><label class="field"><span>Cash received ₹</span><input id="pos-tendered" type="number" min="0" step="any" inputmode="decimal" value="${esc(P.tendered)}" data-no-restore="1"></label>
      <div class="field"><span>Change to return</span><output class="pos-change" id="pos-change">${t > 0 ? (t >= total ? money(t - total) : `Short by ${money(total - t)}`) : '—'}</output></div></div>`;
  }
  if (P.mode === 'split') {
    const s = ['cash', 'upi', 'card'].reduce((a, k) => a + (Number(P.split[k]) || 0), 0), left = r2(total - s);
    return `<div class="field-row three">${['cash', 'upi', 'card'].map(k => `<label class="field"><span>${PAY_LABEL[k]} ₹</span><input id="pos-split-${k}" type="number" min="0" step="any" inputmode="decimal" value="${esc(P.split[k])}" data-pos-split="${k}" data-no-restore="1"></label>`).join('')}</div>
      <p class="tiny muted" id="pos-splitleft">${left ? (left > 0 ? `${money(left)} still to split` : `${money(-left)} too much`) : 'Split matches the bill ✓'}</p>`;
  }
  return `<p class="tiny muted">Take ${money(total)} by ${PAY_LABEL[P.mode]}, then save.</p>`;
}
function drawPosBill() {
  const b = $('#pos-bill'); if (!b) return;
  const focus = document.activeElement && b.contains(document.activeElement) ? document.activeElement.id : '';
  b.innerHTML = posBillHTML();
  const j = $('#pos-jump'); if (j) { j.hidden = !st.pos.lines.length; j.textContent = posJumpText(); }
  if (focus && document.getElementById(focus)) { const el = document.getElementById(focus); el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch { /* number inputs */ } }
}
// Totals and change update without redrawing the field being typed in.
function posRefreshTotals() {
  const b = $('#pos-totals'); if (!b) return;
  const tmp = document.createElement('div'); tmp.innerHTML = posBillHTML();
  b.innerHTML = $('#pos-totals', tmp).innerHTML;
  const q = st.pos.lines.length ? priceBill(st.pos.lines, st.pos.discType, st.pos.disc) : null;
  const ch = $('#pos-change'); if (ch) { const t = Number(st.pos.tendered), total = q ? q.total : 0; ch.textContent = t > 0 ? (t >= total ? money(t - total) : `Short by ${money(total - t)}`) : '—'; }
  const sl = $('#pos-splitleft'); if (sl) { const s = ['cash', 'upi', 'card'].reduce((a, k) => a + (Number(st.pos.split[k]) || 0), 0), left = r2((q ? q.total : 0) - s); sl.textContent = left ? (left > 0 ? `${money(left)} still to split` : `${money(-left)} too much`) : 'Split matches the bill ✓'; }
}

function posAdd(line) {
  const L = st.pos.lines;
  const same = !line.weighed && line.productId && L.find(l => l.productId === line.productId && l.variant === line.variant && l.price === line.price && !l.weighed);
  if (same) same.qty = r3(same.qty + line.qty); else L.push({ key: rid(6), ...line });
  drawPosBill();
}
function posPick(id) {
  const p = st.products.find(x => x.id === id); if (!p) return;
  const base = { productId: p.id, name: p.name, hsn: p.hsn || '', rate: rateOf(p) };
  if (!p.variants.length) {
    modal(`<h2>${esc(p.name)}</h2><p class="muted">No fixed price in Products. Enter today's price.</p><form class="form" data-form="pos-price" data-id="${esc(p.id)}">
      <div class="field-row"><label class="field"><span>Price ₹ (each)</span><input id="pp-price" name="price" type="number" min="0" step="0.01" inputmode="decimal" required></label><label class="field"><span>Quantity</span><input id="pp-qty" name="qty" type="number" min="0.001" step="any" value="1" required></label></div>
      <label class="field"><span>Size / note <em>(optional)</em></span><input id="pp-var" name="variant" maxlength="40"></label><p class="form-error" data-form-error hidden></p><button class="btn btn-primary" type="submit">Add to bill</button></form>`);
    return;
  }
  if (p.variants.length === 1 && isKg(p.variants[0].label)) return posWeight(p, p.variants[0]);
  if (p.variants.length === 1) return posAdd({ ...base, variant: p.variants[0].label, price: p.variants[0].price, qty: 1 });
  modal(`<h2>${esc(p.name)}</h2><p class="muted">Choose a size</p><div class="pos-choices">${p.variants.map((v, i) => `<button class="btn btn-outline" data-act="pos-variant" data-id="${esc(p.id)}" data-i="${i}">${esc(v.label)} · ${inr(v.price)}</button>`).join('')}</div>`);
}
function posWeight(p, v) {
  modal(`<h2>${esc(p.name)}</h2><p class="muted">${inr(v.price)} per kg. Tap a weight or type the scale reading.</p>
    <div class="pos-choices">${[100, 250, 500, 750, 1000, 2000].map(g => `<button class="btn btn-outline" data-act="pos-grams" data-id="${esc(p.id)}" data-g="${g}">${g < 1000 ? g + ' g' : g / 1000 + ' kg'} · ${money(v.price * g / 1000)}</button>`).join('')}</div>
    <form class="form" data-form="pos-weight" data-id="${esc(p.id)}"><div class="field-row"><label class="field"><span>Weight in grams</span><input id="pw-g" name="g" type="number" min="1" step="1" inputmode="numeric" placeholder="e.g. 350" required data-price="${v.price}"></label>
    <div class="field"><span>Amount</span><output id="pw-amt" class="pos-change">—</output></div></div><button class="btn btn-primary" type="submit">Add to bill</button></form>`);
}
function posAddWeight(id, g) {
  const p = st.products.find(x => x.id === id); if (!p || !(g > 0)) return;
  const v = p.variants.find(x => isKg(x.label)) || p.variants[0];
  closeModal();
  posAdd({ productId: p.id, name: p.name, hsn: p.hsn || '', rate: rateOf(p), variant: v.label, price: v.price, qty: Math.round(g) / 1000, weighed: true });
}
function posLoose() {
  const g = gstCfg();
  modal(`<h2>Loose item</h2><p class="muted">For anything not in Products. It is not counted in stock.</p><form class="form" data-form="pos-loose">
    <label class="field"><span>Item name</span><input id="pl-name" name="name" maxlength="80" required></label>
    <div class="field-row"><label class="field"><span>Price ₹ (each)</span><input id="pl-price" name="price" type="number" min="0" step="0.01" inputmode="decimal" required></label><label class="field"><span>Quantity</span><input id="pl-qty" name="qty" type="number" min="0.001" step="any" value="1" required></label></div>
    ${g.mode !== 'off' ? `<label class="field"><span>GST rate</span><select id="pl-rate" name="rate">${GST_RATES.map(n => `<option value="${n}" ${n === g.rate ? 'selected' : ''}>${n}%</option>`).join('')}</select></label>` : ''}
    <p class="form-error" data-form-error hidden></p><button class="btn btn-primary" type="submit">Add to bill</button></form>`);
}
function posReset() {
  Object.assign(st.pos, { lines: [], discType: 'flat', disc: '', mobile: '', name: '', mode: 'cash', tendered: '', split: { cash: '', upi: '', card: '' } });
  drawPosBill();
}
const stockQueue = {};
function moveStock(branch, p, delta, reason) {
  const key = stockKey(branch, p.id);
  const runIt = async () => {
    const cur = st.stock[key]; if (!cur) return; // not tracked here
    const qty = r3((Number(cur.qty) || 0) + delta);
    const next = { productId: p.id, branch, qty, low: Number(cur.low) || 0, moves: [{ at: new Date().toISOString(), delta: r3(delta), balance: qty, reason, by: st.owner ? 'Owner' : 'Staff' }, ...(cur.moves || [])].slice(0, 60) };
    await doc('stock/' + key).set(next);
    st.stock[key] = { id: key, ...next };
  };
  stockQueue[key] = (stockQueue[key] || Promise.resolve()).then(runIt, runIt);
  return stockQueue[key];
}
async function posSave(btn) {
  const P = st.pos, err = $('#pos-err');
  const fail = m => { if (err) { err.textContent = m; err.hidden = false; } toast(m, true); };
  if (P.saving || !P.lines.length) return;
  for (const l of P.lines) if (!(l.qty > 0) || !(l.price >= 0)) return fail(`Check the quantity and price of ${l.name}.`);
  const q = priceBill(P.lines, P.discType, P.disc);
  const paid = { cash: 0, upi: 0, card: 0 };
  let tendered = 0;
  if (P.mode === 'split') {
    for (const k of Object.keys(paid)) paid[k] = Math.max(0, r2(P.split[k]));
    const s = r2(paid.cash + paid.upi + paid.card);
    if (Math.abs(s - q.total) > 0.009) return fail(`Split payments add up to ${money(s)}, but the bill is ${money(q.total)}.`);
    tendered = paid.cash;
  } else {
    paid[P.mode] = q.total;
    if (P.mode === 'cash') { if (P.tendered !== '' && Number(P.tendered) < q.total) return fail('Cash received is less than the bill total.'); tendered = Math.max(q.total, Number(P.tendered) || 0); }
  }
  const mobile = normMobile(P.mobile);
  if (mobile && !validMobile(mobile)) return fail('Enter a 10-digit mobile number, or leave it blank.');
  const custUid = mobile ? (Object.entries(st.A.customers).find(([, c]) => normMobile(c.mobile) === mobile) || [])[0] : null;
  const cust = custUid ? st.A.customers[custUid] : null;
  P.saving = true; if (btn) btn.disabled = true;
  try {
    const date = ymd(), fy = fyOf(date), prefix = String(S().bill_prefix || 'VSB').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'VSB';
    const ctrRef = doc(`counters/bills-${P.branch}-${fy}`);
    const ctr = await ctrRef.get();
    let n = (ctr.exists ? Number(ctr.data().n) || 0 : 0) + 1, no;
    for (;;) { no = `${prefix}${P.branch}-${fy}-${pad(n, 5)}`; const hit = await doc('bills/' + no).get(); if (!hit.exists) break; n++; }
    await ctrRef.set({ n, updatedAt: new Date().toISOString() });
    const points = cust && S().billing_points !== false && num('earn_rupees_per_point') > 0 ? Math.floor(q.total / num('earn_rupees_per_point')) : 0;
    const bill = { no, branch: P.branch, date, createdAt: new Date().toISOString(), customerName: String(P.name || (cust && cust.name) || '').trim().slice(0, 80), mobile, uid: custUid || '',
      items: q.items, gross: q.gross, discount: q.discount, taxable: q.taxable, cgst: q.cgst, sgst: q.sgst, roundOff: q.roundOff, total: q.total, gstMode: q.mode,
      paid, tendered, mode: P.mode, points, status: 'paid', voidReason: '', voidedAt: '', by: st.owner ? 'Owner' : 'Staff' };
    await doc('bills/' + no).set(bill);
    for (const l of P.lines) { const p = l.productId && st.products.find(x => x.id === l.productId); if (p) await moveStock(P.branch, p, -stockUnits(p, l.variant, l.qty), `Sold on bill ${no}`); }
    if (points) await writeAccount(custUid, acc => addPoints(acc, points, `Shop purchase, bill ${no}`));
    P.last = bill;
    st.bills.key = ''; // reports reload next time
    toast(`Bill ${no} saved: ${money(q.total)}`);
    P.saving = false;
    posReset();
    billModal(bill, true);
  } catch (e) { P.saving = false; if (btn) btn.disabled = false; fail('Could not save the bill: ' + errMsg(e)); }
}

// ---------------------------------------------------------------- receipts
function receiptHTML(b) {
  const s = S(), br = billBranches().find(x => x.id === b.branch) || { name: branchName(b.branch), address: '' };
  const gst = b.gstMode !== 'off', t = new Date(b.createdAt);
  const rates = {};
  (b.items || []).forEach(l => { const g = rates[l.rate] = rates[l.rate] || { taxable: 0, cgst: 0, sgst: 0 }; g.taxable += l.taxable; g.cgst += l.cgst; g.sgst += l.sgst; });
  const row = (a, v, c = '') => `<tr class="${c}"><td>${a}</td><td class="r">${v}</td></tr>`;
  const cashBase = b.mode === 'split' ? b.paid.cash : b.total;
  return `<div class="rcpt">${b.status === 'void' ? '<p class="c rv">*** CANCELLED ***</p>' : ''}
    <p class="c rb">${esc(BIZ())}</p><p class="c">${esc(br.address || br.name)}</p>${s.phone ? `<p class="c">Ph: ${esc(s.phone)}</p>` : ''}
    ${gst && s.gstin ? `<p class="c">GSTIN: ${esc(s.gstin)}</p>` : ''}${s.fssai ? `<p class="c">FSSAI: ${esc(s.fssai)}</p>` : ''}<p class="c rb">${gst && s.gstin ? 'TAX INVOICE' : 'BILL'}</p>
    <table><tr><td>Bill: ${esc(b.no)}</td><td class="r">${t.toLocaleDateString('en-IN')}</td></tr><tr><td>${esc(br.name)}</td><td class="r">${t.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td></tr>
    ${b.customerName || b.mobile ? `<tr><td colspan="2">Customer: ${esc(b.customerName)} ${esc(b.mobile)}</td></tr>` : ''}</table><hr>
    <table><tr class="rh"><td>Item</td><td class="r">Qty</td><td class="r">Amt</td></tr>${(b.items || []).map(l => `<tr><td colspan="3">${esc(l.name)}${l.variant && !isKg(l.variant) ? ` (${esc(l.variant)})` : ''}${gst && l.hsn ? ` <small>HSN ${esc(l.hsn)}</small>` : ''}</td></tr>
      <tr><td class="rs">@ ${money(l.price)}${isKg(l.variant) ? '/kg' : ''}${gst ? ` · GST ${l.rate}%` : ''}</td><td class="r">${qtyShow(l)}</td><td class="r">${money(l.amount)}</td></tr>`).join('')}</table><hr>
    <table>${row('Items total', money(b.gross))}${b.discount ? row('Discount', '−' + money(b.discount)) : ''}
    ${gst ? Object.entries(rates).map(([r, g]) => row(`Taxable @${r}%`, money(g.taxable)) + (Number(r) ? row(`CGST ${Number(r) / 2}%`, money(g.cgst)) + row(`SGST ${Number(r) / 2}%`, money(g.sgst)) : '')).join('') : ''}
    ${b.roundOff ? row('Round off', money(b.roundOff)) : ''}${row('TOTAL', money(b.total), 'rt')}</table><hr>
    <table>${b.mode === 'split' ? ['cash', 'upi', 'card'].filter(k => b.paid[k]).map(k => row(PAY_LABEL[k], money(b.paid[k]))).join('') : row(`Paid by ${PAY_LABEL[b.mode]}`, money(b.total))}
    ${b.tendered > cashBase && cashBase ? row('Cash received', money(b.tendered)) + row('Change', money(b.tendered - cashBase)) : ''}
    ${gst && b.gstMode === 'inclusive' ? '<tr><td colspan="2" class="rs">Prices include GST</td></tr>' : ''}${b.points ? `<tr><td colspan="2" class="rs">Loyalty points earned: ${b.points}</td></tr>` : ''}</table>
    ${S().receipt_footer !== '' ? `<p class="c rf">${esc(S().receipt_footer || 'Thank you! Visit again.')}</p>` : ''}</div>`;
}
function billText(b) {
  const L = [BIZ(), `${branchName(b.branch)}`, `Bill ${b.no} · ${fmtDT(b.createdAt)}`, ...(S().gstin && b.gstMode !== 'off' ? [`GSTIN ${S().gstin}`] : []), '',
    ...(b.items || []).map(l => `${l.name}${l.variant && !isKg(l.variant) ? ` (${l.variant})` : ''} — ${isKg(l.variant) ? qtyShow(l) : '× ' + qtyShow(l)} — ${money(l.amount)}`), '',
    ...(b.discount ? [`Discount: −${money(b.discount)}`] : []),
    ...(b.gstMode !== 'off' ? [`GST: CGST ${money(b.cgst)} + SGST ${money(b.sgst)}${b.gstMode === 'inclusive' ? ' (included)' : ''}`] : []),
    `Total: ${money(b.total)} (${PAY_LABEL[b.mode]})`, ...(b.points ? [`Loyalty points earned: ${b.points}`] : []), '', S().receipt_footer || 'Thank you! Visit again.'];
  return L.join('\n');
}
const billWa = b => `https://wa.me/91${normMobile(b.mobile)}?text=${encodeURIComponent(billText(b))}`;
function billModal(b, fresh) {
  modal(`<h2>${fresh ? 'Bill saved' : 'Bill ' + esc(b.no)}</h2>${b.status === 'void' ? `<p class="flag">Cancelled: ${esc(b.voidReason)}</p>` : ''}
    ${fresh && b.mode === 'cash' && b.tendered > b.total ? `<p class="pos-change">Give change: ${money(b.tendered - b.total)}</p>` : ''}
    <div class="rcpt-preview">${receiptHTML(b)}</div>
    <div class="btn-row">${b.mobile ? `<a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${esc(billWa(b))}">${WA} Send on WhatsApp</a>` : ''}
      <button class="btn btn-outline btn-sm" data-act="bill-copy" data-id="${esc(b.no)}">${icon('copy')} Copy bill text</button>
      ${b.status !== 'void' && !fresh ? `<button class="btn btn-outline btn-sm danger" data-act="bill-void" data-id="${esc(b.no)}">Cancel this bill</button>` : ''}
      ${fresh ? '<button class="btn btn-primary btn-sm" data-modal-close>Next bill</button>' : ''}</div>
    <p class="tiny muted">Printing isn't available inside this app. Use WhatsApp, copy the text, or print from the website version.</p>`);
}
async function findBill(no) {
  if (st.pos.last && st.pos.last.no === no) return st.pos.last;
  const hit = (st.bills.rows || []).find(b => b.no === no); if (hit) return hit;
  const s = await doc('bills/' + no).get(); return s.exists ? { ...s.data() } : null;
}
async function billVoid(no, reason, btn) {
  const b = await findBill(no); if (!b || b.status === 'void') return;
  await busy(btn, async () => {
    try {
      const next = { ...b, status: 'void', voidReason: reason.slice(0, 200), voidedAt: new Date().toISOString() }; delete next.id;
      await doc('bills/' + no).set(next);
      for (const l of b.items || []) { const p = l.productId && st.products.find(x => x.id === l.productId); if (p) await moveStock(b.branch, p, stockUnits(p, l.variant, l.qty), `Bill ${no} cancelled`); }
      if (b.points && b.uid) await writeAccount(b.uid, acc => addPoints(acc, -b.points, `Bill ${no} cancelled`));
      if (st.pos.last && st.pos.last.no === no) st.pos.last = next;
      st.bills.key = '';
      closeModal(); toast('Bill cancelled. Stock and points were reversed.'); render(true);
    } catch (e) { toast(errMsg(e), true); }
  });
}

// ---------------------------------------------------------------- bills & day end
async function loadBills() {
  const B = st.bills, key = `${B.from}|${B.to}`;
  if (B.loading || B.key === key) return;
  B.loading = true;
  try {
    let list;
    try { list = rows(await st.db.collection('bills').where('date', '>=', B.from).where('date', '<=', B.to).get()); }
    catch { list = rows(await st.db.collection('bills').get()).filter(b => b.date >= B.from && b.date <= B.to); }
    B.rows = list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    B.key = key;
  } catch (e) { B.rows = []; toast('Could not load bills: ' + errMsg(e), true); }
  B.loading = false;
  if (st.route === 'admin' && st.tab === 'bills') render(true);
}
function billsSummary(list) {
  const paid = list.filter(b => b.status !== 'void');
  const sum = k => r2(paid.reduce((a, b) => a + (Number(k(b)) || 0), 0));
  const byRate = {}, byItem = {};
  for (const b of paid) for (const l of b.items || []) {
    const g = byRate[l.rate] = byRate[l.rate] || { rate: l.rate, taxable: 0, cgst: 0, sgst: 0, total: 0 };
    g.taxable += l.taxable; g.cgst += l.cgst; g.sgst += l.sgst; g.total += l.total;
    const k = l.name + '|' + l.variant, it = byItem[k] = byItem[k] || { name: l.name, variant: l.variant, qty: 0, total: 0 };
    it.qty = r3(it.qty + l.qty); it.total += l.total;
  }
  return {
    bills: paid.length, voided: list.length - paid.length, gross: sum(b => b.gross), discount: sum(b => b.discount), taxable: sum(b => b.taxable), cgst: sum(b => b.cgst), sgst: sum(b => b.sgst),
    roundOff: sum(b => b.roundOff), total: sum(b => b.total), cash: sum(b => b.paid && b.paid.cash), upi: sum(b => b.paid && b.paid.upi), card: sum(b => b.paid && b.paid.card),
    gst: Object.values(byRate).map(g => ({ ...g, taxable: r2(g.taxable), cgst: r2(g.cgst), sgst: r2(g.sgst), total: r2(g.total) })).sort((a, b) => a.rate - b.rate),
    items: Object.values(byItem).map(i => ({ ...i, total: r2(i.total) })).sort((a, b) => b.total - a.total)
  };
}
function adminBills() {
  const B = st.bills;
  if (!B.from) B.from = B.to = ymd();
  if (B.key !== `${B.from}|${B.to}`) { loadBills(); return '<p class="loading">Loading bills…</p>'; }
  const br = billBranches(), q = B.q.trim().toLowerCase();
  const inBranch = (B.rows || []).filter(b => !B.branch || b.branch === B.branch);
  const list = inBranch.filter(b => !q || [b.no, b.mobile, b.customerName].some(x => String(x || '').toLowerCase().includes(q)));
  const s = billsSummary(inBranch);
  const range = B.from === B.to ? fmtDate(B.from) : `${fmtDate(B.from)} – ${fmtDate(B.to)}`;
  const gstOn = gstCfg().mode !== 'off' || s.cgst > 0;
  return `<div class="toolbar bills-filter"><div class="seg">${[['today', 'Today'], ['yesterday', 'Yesterday'], ['month', 'This month'], ['lastmonth', 'Last month']].map(([v, l]) => `<button data-act="bills-range" data-v="${v}">${l}</button>`).join('')}</div>
      <label>From <input type="date" id="bills-from" value="${B.from}" data-no-restore="1"></label><label>To <input type="date" id="bills-to" value="${B.to}" data-no-restore="1"></label>
      ${br.length > 1 ? `<label class="sr-only" for="bills-branch">Branch</label><select id="bills-branch" data-no-restore="1"><option value="0">Both branches</option>${br.map(b => `<option value="${b.id}" ${B.branch === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>` : ''}
      <label class="sr-only" for="bills-q">Search bills</label><input type="search" id="bills-q" placeholder="Bill no., mobile, name" value="${esc(B.q)}" data-no-restore="1"></div>
    <div class="kpis">${kpi('Sales', inr(s.total), `${plural(s.bills, 'bill')}${s.voided ? ` · ${s.voided} cancelled` : ''}`)}${kpi('Cash', inr(s.cash), 'Should be in the drawer')}${kpi('UPI', inr(s.upi))}${kpi('Card', inr(s.card))}${kpi('Discounts', inr(s.discount))}${kpi('GST collected', inr(s.cgst + s.sgst), `CGST ${money(s.cgst)} · SGST ${money(s.sgst)}`)}</div>
    <div class="toolbar"><span class="muted">${esc(range)} · ${B.branch ? esc(branchName(B.branch)) : 'All branches'}</span>
      <div class="btn-row"><button class="btn btn-primary btn-sm" data-act="bills-dayend">Day-end report</button><button class="btn btn-outline btn-sm" data-act="bills-csv" data-v="bills">${icon('copy')} Bills CSV</button><button class="btn btn-outline btn-sm" data-act="bills-csv" data-v="items">${icon('copy')} Items CSV</button>${gstOn ? `<button class="btn btn-outline btn-sm" data-act="bills-csv" data-v="gst">${icon('copy')} GST CSV</button>` : ''}</div></div>
    <textarea id="bills-out" class="json-out" readonly hidden data-no-restore="1" aria-label="Copied data"></textarea>
    <div class="admin-grid"><div class="panel scroll-x"><h2>Bills</h2>${list.length ? `<table class="list-table stack"><thead><tr><th>Bill</th><th>Time</th><th>Customer</th><th>Paid by</th><th>Total</th><th></th></tr></thead><tbody>
      ${list.map(b => `<tr class="${b.status === 'void' ? 'is-void' : ''}"><td data-l="Bill" class="mono">${esc(b.no)}${b.status === 'void' ? ' <span class="status-pill s-cancelled">Cancelled</span>' : ''}</td><td data-l="Time">${fmtDT(b.createdAt)}</td>
        <td data-l="Customer">${esc(b.customerName || '')}${b.mobile ? `<br><span class="muted tiny-cell">${esc(b.mobile)}</span>` : ''}</td><td data-l="Paid by">${PAY_LABEL[b.mode] || ''}</td><td data-l="Total">${money(b.total)}</td>
        <td class="actions"><button class="btn btn-outline btn-sm" data-act="bill-view" data-id="${esc(b.no)}">View</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted">No bills in this period.</p>'}</div>
      <div class="stack-col">${gstOn ? `<div class="panel"><h2>GST summary</h2><table class="list-table"><thead><tr><th>Rate</th><th>Taxable</th><th>CGST</th><th>SGST</th></tr></thead><tbody>${s.gst.map(g => `<tr><td>${g.rate}%</td><td>${money(g.taxable)}</td><td>${money(g.cgst)}</td><td>${money(g.sgst)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">No sales.</td></tr>'}</tbody></table></div>` : ''}
        <div class="panel"><h2>Items sold</h2><table class="list-table"><tbody>${s.items.map(i => `<tr><td>${esc(i.name)}${i.variant && !isKg(i.variant) ? ` <span class="muted">(${esc(i.variant)})</span>` : ''}</td><td>${qtyShow(i)}</td><td class="r">${money(i.total)}</td></tr>`).join('') || '<tr><td class="muted">No sales.</td></tr>'}</tbody></table></div></div></div>`;
}
function billsRange(v) {
  const t = ymd(), [y, m] = t.split('-').map(Number), B = st.bills;
  const last = (yy, mm) => new Date(yy, mm, 0).getDate();
  if (v === 'today') B.from = B.to = t;
  if (v === 'yesterday') { const d = new Date(); d.setDate(d.getDate() - 1); B.from = B.to = ymd(d); }
  if (v === 'month') { B.from = `${y}-${pad(m)}-01`; B.to = t; }
  if (v === 'lastmonth') { const ly = m === 1 ? y - 1 : y, lm = m === 1 ? 12 : m - 1; B.from = `${ly}-${pad(lm)}-01`; B.to = `${ly}-${pad(lm)}-${pad(last(ly, lm))}`; }
  render(true);
}
function billsDayEnd() {
  const B = st.bills, inBranch = (B.rows || []).filter(b => !B.branch || b.branch === B.branch), s = billsSummary(inBranch);
  const range = B.from === B.to ? fmtDate(B.from) : `${fmtDate(B.from)} – ${fmtDate(B.to)}`;
  const row = (a, v, c = '') => `<tr class="${c}"><td>${a}</td><td class="r">${v}</td></tr>`;
  const html = `<div class="rcpt"><p class="c rb">${esc(BIZ())}</p><p class="c rb">DAY-END REPORT</p><p class="c">${esc(range)}</p><p class="c">${B.branch ? esc(branchName(B.branch)) : 'All branches'}</p><hr>
    <table>${row('Bills', s.bills)}${s.voided ? row('Cancelled bills', s.voided) : ''}${row('Items total', money(s.gross))}${row('Discounts', '−' + money(s.discount))}
    ${s.cgst || s.sgst ? row('Taxable value', money(s.taxable)) + row('CGST', money(s.cgst)) + row('SGST', money(s.sgst)) : ''}${row('Round off', money(s.roundOff))}${row('NET SALES', money(s.total), 'rt')}</table><hr>
    <table>${row('Cash', money(s.cash))}${row('UPI', money(s.upi))}${row('Card', money(s.card))}</table>
    ${s.cgst || s.sgst ? `<hr><p class="rb">GST by rate</p><table>${s.gst.map(g => row(`${g.rate}% on ${money(g.taxable)}`, money(g.cgst + g.sgst))).join('')}</table>` : ''}
    <hr><p class="rb">Items sold</p><table>${s.items.map(i => `<tr><td>${esc(i.name)}${i.variant && !isKg(i.variant) ? ` (${esc(i.variant)})` : ''}</td><td class="r">${qtyShow(i)}</td><td class="r">${money(i.total)}</td></tr>`).join('')}</table></div>`;
  const text = [BIZ(), 'DAY-END REPORT', range, B.branch ? branchName(B.branch) : 'All branches', '', `Bills: ${s.bills}${s.voided ? ` (${s.voided} cancelled)` : ''}`, `Items total: ${money(s.gross)}`, `Discounts: ${money(s.discount)}`,
    ...(s.cgst || s.sgst ? [`Taxable: ${money(s.taxable)}`, `CGST: ${money(s.cgst)}`, `SGST: ${money(s.sgst)}`] : []), `NET SALES: ${money(s.total)}`, '', `Cash: ${money(s.cash)}`, `UPI: ${money(s.upi)}`, `Card: ${money(s.card)}`, '', 'Items sold:', ...s.items.map(i => `${i.name}${i.variant && !isKg(i.variant) ? ` (${i.variant})` : ''}: ${qtyShow(i)} = ${money(i.total)}`)].join('\n');
  st.dayEndText = text;
  modal(`<h2>Day-end report</h2><div class="rcpt-preview">${html}</div><div class="btn-row"><button class="btn btn-primary btn-sm" data-act="dayend-copy">${icon('copy')} Copy report</button>${S().whatsapp ? `<a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="${esc(waLink(text))}">${WA} Send to shop WhatsApp</a>` : ''}</div>`);
}
function billsCsv(kind) {
  const B = st.bills, inBranch = (B.rows || []).filter(b => !B.branch || b.branch === B.branch), s = billsSummary(inBranch);
  const qv = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? '');
  const t = { bills: [['Bill no', 'Date', 'Branch', 'Customer', 'Mobile', 'Items total', 'Discount', 'Taxable', 'CGST', 'SGST', 'Round off', 'Total', 'Cash', 'UPI', 'Card', 'Status'],
      ...inBranch.slice().reverse().map(b => [b.no, b.date, branchName(b.branch), b.customerName, b.mobile, b.gross, b.discount, b.taxable, b.cgst, b.sgst, b.roundOff, b.total, b.paid.cash, b.paid.upi, b.paid.card, b.status === 'void' ? 'Cancelled' : 'Paid'])],
    items: [['Item', 'Size', 'Quantity', 'Amount'], ...s.items.map(i => [i.name, i.variant, i.qty, i.total])],
    gst: [['GST rate %', 'Taxable value', 'CGST', 'SGST', 'Total'], ...s.gst.map(g => [g.rate, g.taxable, g.cgst, g.sgst, g.total])] }[kind];
  const csv = t.map(r => r.map(qv).join(',')).join('\n');
  const ta = $('#bills-out'); if (ta) { ta.value = csv; ta.hidden = false; }
  copyText(csv);
}

// ---------------------------------------------------------------- stock
function adminStock() {
  const P = st.pos, V = st.stockView, br = billBranches(), q = V.q.trim().toLowerCase();
  const items = st.products.map(p => ({ p, s: st.stock[stockKey(P.branch, p.id)] }));
  const low = items.filter(x => x.s && x.s.qty <= (x.s.low || 0));
  const unit = p => (p.variants[0] || {}).label || 'unit';
  const list = items.filter(({ p, s }) => (!q || p.name.toLowerCase().includes(q)) && (!V.only || s));
  return `<div class="toolbar">${br.length > 1 ? `<div class="seg">${br.map(b => `<button data-act="pos-branch" data-v="${b.id}" class="${b.id === P.branch ? 'is-active' : ''}">${esc(b.name)}</button>`).join('')}</div>` : ''}
      <label class="sr-only" for="stock-q">Search products</label><input type="search" id="stock-q" placeholder="Search products" value="${esc(V.q)}" data-no-restore="1">
      <label class="toggle"><input type="checkbox" id="stock-only" ${V.only ? 'checked' : ''} data-no-restore="1"> <span>Only items I track</span></label></div>
    <p class="muted">Turn on tracking for the items you want to count. Each bill takes sold items out of this branch's stock; cancelling a bill puts them back. Stock is counted in each product's first size (kg, pieces, boxes).</p>
    ${low.length ? `<div class="admin-alert"><strong>${plural(low.length, 'item')} low or out of stock:</strong> ${low.map(x => `${esc(x.p.name)} (${+r3(x.s.qty)})`).join(', ')}</div>` : ''}
    <div class="panel scroll-x"><table class="list-table admin-table stack"><thead><tr><th>Product</th><th>Unit</th><th>In stock</th><th>Alert at</th><th></th></tr></thead><tbody>
    ${list.map(({ p, s }) => `<tr><td data-l="Product"><strong>${esc(p.name)}</strong></td><td data-l="Unit">${esc(unit(p))}</td>
      <td data-l="In stock">${s ? `<strong class="${s.qty <= 0 ? 'stock-out' : s.qty <= (s.low || 0) ? 'stock-low' : ''}">${+r3(s.qty)}</strong>` : '<span class="muted">Not tracked</span>'}</td><td data-l="Alert at">${s ? +r3(s.low || 0) : ''}</td>
      <td class="actions">${s ? ['add:+ Add', 'remove:− Wastage', 'set:Count'].map(x => { const [a, l] = x.split(':'); return `<button class="btn btn-outline btn-sm" data-act="stock-do" data-a="${a}" data-id="${esc(p.id)}">${l}</button>`; }).join('') + `<button class="btn btn-outline btn-sm" data-act="stock-hist" data-id="${esc(p.id)}">History</button>`
        : `<button class="btn btn-outline btn-sm" data-act="stock-do" data-a="track" data-id="${esc(p.id)}">Track stock</button>`}</td></tr>`).join('')}
    </tbody></table></div>`;
}
function stockModal(id, a) {
  const p = st.products.find(x => x.id === id); if (!p) return;
  const s = st.stock[stockKey(st.pos.branch, id)], unit = (p.variants[0] || {}).label || 'unit';
  const title = { add: 'Add stock', remove: 'Wastage / remove', set: 'Count stock', track: 'Track stock' }[a];
  const ql = { add: 'Quantity received or made', remove: 'Quantity to remove', set: 'Quantity counted now', track: 'Opening stock' }[a];
  modal(`<h2>${title}: ${esc(p.name)}</h2>${s ? `<p class="muted">Now in stock: <strong>${+r3(s.qty)}</strong> (${esc(unit)})</p>` : ''}
    <form class="form" data-form="stock" data-id="${esc(id)}" data-a="${a}"><div class="field-row"><label class="field"><span>${ql} (${esc(unit)})</span><input id="sk-qty" name="qty" type="number" min="0" step="any" inputmode="decimal" required value="${a === 'set' && s ? +r3(s.qty) : ''}"></label>
    ${a === 'set' || a === 'track' ? `<label class="field"><span>Warn when at or below</span><input id="sk-low" name="low" type="number" min="0" step="any" value="${s ? +r3(s.low || 0) : 0}"></label>` : ''}</div>
    ${a !== 'track' ? '<label class="field"><span>Note <em>(optional)</em></span><input id="sk-note" name="note" maxlength="120"></label>' : ''}
    <p class="form-error" data-form-error hidden></p><button class="btn btn-primary" type="submit">Save</button>
    ${a === 'set' ? `<button type="button" class="link-btn danger" data-act="stock-untrack" data-id="${esc(id)}">Stop tracking this item</button>` : ''}</form>`);
}
async function stockSave(f, btn) {
  const d = fd(f), a = f.dataset.a, p = st.products.find(x => x.id === f.dataset.id); if (!p) return;
  const qty = r3(d.qty), key = stockKey(st.pos.branch, p.id);
  if (!(qty >= 0) || d.qty === '') return showErr(f, 'Enter a quantity.');
  await busy(btn, async () => {
    try {
      if (a === 'track' || !st.stock[key]) { const next = { productId: p.id, branch: st.pos.branch, qty: 0, low: Math.max(0, r3(d.low)), moves: [] }; await doc('stock/' + key).set(next); st.stock[key] = { id: key, ...next }; }
      else if (d.low !== undefined) st.stock[key] = { ...st.stock[key], low: Math.max(0, r3(d.low)) };
      const cur = Number(st.stock[key].qty) || 0, note = String(d.note || '').trim();
      const delta = a === 'remove' ? -qty : a === 'set' ? qty - cur : qty;
      if (delta || a === 'set') await moveStock(st.pos.branch, p, delta, note || { add: 'Stock added', remove: 'Wastage / removed', set: 'Stock count', track: 'Opening stock' }[a]);
      closeModal(); toast('Stock updated'); render(true);
    } catch (e) { showErr(f, errMsg(e)); }
  });
}
function stockHistory(id) {
  const p = st.products.find(x => x.id === id), s = st.stock[stockKey(st.pos.branch, id)]; if (!p || !s) return;
  modal(`<h2>${esc(p.name)}</h2><p class="muted">Recent stock changes at ${esc(branchName(st.pos.branch))}</p><table class="list-table"><thead><tr><th>When</th><th>Change</th><th>Balance</th><th>Reason</th></tr></thead><tbody>
    ${(s.moves || []).map(m => `<tr><td>${fmtDT(m.at)}</td><td>${m.delta > 0 ? '+' : ''}${+r3(m.delta)}</td><td>${+r3(m.balance)}</td><td>${esc(m.reason)}<br><span class="muted tiny-cell">${esc(m.by || '')}</span></td></tr>`).join('') || '<tr><td colspan="4" class="muted">No changes yet.</td></tr>'}</tbody></table>`);
}
function gstByCategoryModal() {
  modal(`<h2>GST rate for a category</h2><p class="muted">Sets the rate (and HSN code, if given) on every product in the category. Confirm rates with your accountant.</p>
    <form class="form" data-form="gst-cat"><label class="field"><span>Category</span><select id="gc-cat" name="cat">${st.cats.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (${st.products.filter(p => p.cat === c.id).length})</option>`).join('')}</select></label>
    <div class="field-row"><label class="field"><span>GST rate</span><select id="gc-rate" name="rate"><option value="">Default rate</option>${GST_RATES.map(n => `<option value="${n}">${n}%</option>`).join('')}</select></label><label class="field"><span>HSN code <em>(optional)</em></span><input id="gc-hsn" name="hsn" inputmode="numeric" maxlength="8"></label></div>
    <p class="form-error" data-form-error hidden></p><button class="btn btn-primary" type="submit">Apply</button></form>`);
}
async function gstByCategory(f, btn) {
  const d = fd(f), rate = d.rate === '' ? null : Number(d.rate), hsn = digits(d.hsn).slice(0, 8);
  const list = st.products.filter(p => p.cat === d.cat);
  await busy(btn, async () => {
    try { for (const p of list) { const { id, ...rest } = p; await doc('products/' + id).set({ ...rest, gstRate: rate, hsn: hsn || rest.hsn || '' }); } closeModal(); toast(`Updated ${plural(list.length, 'product')}`); }
    catch (e) { showErr(f, errMsg(e)); }
  });
}

Object.assign(ACTIONS, {
  'pos-branch': a => { st.pos.branch = Number(a.dataset.v) === 2 ? 2 : 1; try { localStorage.setItem('vsb_branch', st.pos.branch); } catch { /* ignore */ } render(true); },
  'pos-cat': a => { st.pos.cat = a.dataset.v; $$('[data-act="pos-cat"]').forEach(b => b.classList.toggle('is-active', b === a)); drawPosGrid(); },
  'pos-pick': a => posPick(a.dataset.id),
  'pos-variant': a => { const p = st.products.find(x => x.id === a.dataset.id); const v = p && p.variants[Number(a.dataset.i)]; if (!v) return; closeModal(); posAdd({ productId: p.id, name: p.name, hsn: p.hsn || '', rate: rateOf(p), variant: v.label, price: v.price, qty: 1 }); },
  'pos-grams': a => posAddWeight(a.dataset.id, Number(a.dataset.g)),
  'pos-loose': () => posLoose(),
  'pos-jump': () => { const b = $('#pos-bill'); b && b.scrollIntoView({ behavior: 'smooth' }); },
  'pos-clear': () => confirmBox('Clear this bill?', 'All items on the bill will be removed.', 'Clear', async () => posReset()),
  'pos-rm': a => { const k = a.closest('[data-key]').dataset.key; st.pos.lines = st.pos.lines.filter(l => l.key !== k); drawPosBill(); },
  'pos-inc': a => { const l = st.pos.lines.find(x => x.key === a.closest('[data-key]').dataset.key); if (l) { l.qty = Math.floor(l.qty) + 1; drawPosBill(); } },
  'pos-dec': a => { const l = st.pos.lines.find(x => x.key === a.closest('[data-key]').dataset.key); if (l && l.qty > 1) { l.qty = Math.ceil(l.qty) - 1; drawPosBill(); } },
  'pos-disctype': a => { st.pos.discType = a.dataset.v; drawPosBill(); },
  'pos-mode': a => { st.pos.mode = a.dataset.v; drawPosBill(); },
  'pos-save': a => posSave(a),
  'bill-view': async a => { const b = await findBill(a.dataset.id); if (b) billModal(b, false); },
  'bill-copy': async a => { const b = await findBill(a.dataset.id); if (b) copyText(billText(b)); },
  'bill-void': a => modal(`<h2>Cancel bill ${esc(a.dataset.id)}?</h2><p class="muted">The bill stays on record marked as cancelled. Stock and loyalty points are put back.</p><form class="form" data-form="bill-void" data-id="${esc(a.dataset.id)}"><label class="field"><span>Reason</span><input id="bv-reason" name="reason" maxlength="200" required></label><p class="form-error" data-form-error hidden></p><button class="btn btn-primary" type="submit">Cancel bill</button></form>`),
  'bills-range': a => billsRange(a.dataset.v),
  'bills-dayend': () => billsDayEnd(),
  'dayend-copy': () => copyText(st.dayEndText || ''),
  'bills-csv': a => billsCsv(a.dataset.v),
  'stock-do': a => stockModal(a.dataset.id, a.dataset.a),
  'stock-hist': a => stockHistory(a.dataset.id),
  'stock-untrack': a => confirmBox('Stop tracking?', 'Stock for this item at this branch will no longer be counted.', 'Stop tracking', async () => { const k = stockKey(st.pos.branch, a.dataset.id); await doc('stock/' + k).delete(); delete st.stock[k]; render(true); }),
  'adm-gst-cat': () => gstByCategoryModal()
});
Object.assign(FORMS, {
  async 'pos-price'(f) { const d = fd(f), p = st.products.find(x => x.id === f.dataset.id); if (!p) return; if (d.price === '' || !(Number(d.price) >= 0)) return showErr(f, 'Enter a price.'); closeModal(); posAdd({ productId: p.id, name: p.name, hsn: p.hsn || '', rate: rateOf(p), variant: String(d.variant || '').trim().slice(0, 40), price: r2(d.price), qty: r3(d.qty) || 1, custom: true }); },
  async 'pos-weight'(f) { posAddWeight(f.dataset.id, Number(fd(f).g)); },
  async 'pos-loose'(f) { const d = fd(f); if (!String(d.name || '').trim()) return showErr(f, 'Enter the item name.'); if (d.price === '' || !(Number(d.price) >= 0)) return showErr(f, 'Enter a price.'); closeModal(); posAdd({ productId: '', name: d.name.trim().slice(0, 80), variant: '', price: r2(d.price), qty: r3(d.qty) || 1, hsn: '', rate: GST_RATES.includes(Number(d.rate)) ? Number(d.rate) : gstCfg().rate, custom: true }); },
  async 'bill-void'(f, btn) { const r = String(fd(f).reason || '').trim(); if (!r) return showErr(f, 'Give a reason for cancelling.'); await billVoid(f.dataset.id, r, btn); },
  async stock(f, btn) { await stockSave(f, btn); },
  async 'gst-cat'(f, btn) { await gstByCategory(f, btn); }
});
// Inputs on the billing screens update state without redrawing the page.
document.addEventListener('input', e => {
  const t = e.target, P = st.pos;
  if (t.id === 'pos-q') { P.q = t.value; drawPosGrid(); return; }
  if (t.id === 'pos-disc') { P.disc = t.value; posRefreshTotals(); return; }
  if (t.id === 'pos-mobile') { P.mobile = t.value; return; }
  if (t.id === 'pos-name') { P.name = t.value; return; }
  if (t.id === 'pos-tendered') { P.tendered = t.value; posRefreshTotals(); return; }
  if (t.dataset.posSplit) { P.split[t.dataset.posSplit] = t.value; posRefreshTotals(); return; }
  if (t.id === 'pw-g') { const o = $('#pw-amt'); if (o) o.textContent = t.value > 0 ? money(Number(t.dataset.price) * t.value / 1000) : '—'; return; }
  if (t.id === 'bills-q') { st.bills.q = t.value; clearTimeout(st.bqT); st.bqT = setTimeout(() => render(true), 300); return; }
  if (t.id === 'stock-q') { st.stockView.q = t.value; clearTimeout(st.sqT); st.sqT = setTimeout(() => render(true), 300); }
});
document.addEventListener('change', e => {
  const t = e.target, li = t.closest && t.closest('.pos-lines [data-key]');
  if (li) { const l = st.pos.lines.find(x => x.key === li.dataset.key), v = Number(t.value); if (l && v > 0) l.qty = t.hasAttribute('data-pos-grams') ? Math.round(v) / 1000 : r3(v); drawPosBill(); return; }
  if (t.id === 'bills-from' && t.value) { st.bills.from = t.value; if (st.bills.to < t.value) st.bills.to = t.value; render(true); }
  if (t.id === 'bills-to' && t.value) { st.bills.to = t.value; if (st.bills.from > t.value) st.bills.from = t.value; render(true); }
  if (t.id === 'bills-branch') { st.bills.branch = Number(t.value); render(true); }
  if (t.id === 'stock-only') { st.stockView.only = t.checked; render(true); }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.id !== 'pos-q') return;
  e.preventDefault();
  const first = posProducts()[0];
  if (first) { st.pos.q = ''; e.target.value = ''; drawPosGrid(); posPick(first.id); }
});
document.addEventListener('scroll', e => { if (e.target && e.target.id === 'pos-grid') st.pos.gridScroll = e.target.scrollTop; }, true);


const ADMIN_VIEWS = { billing: adminBilling, bills: adminBills, stock: adminStock, overview: adminOverview, orders: adminOrders, products: adminProducts, categories: adminCategories, offers: adminOffers, coupons: adminCoupons, students: adminStudents, customers: adminCustomers, referrals: adminReferrals, enquiries: adminEnquiries, reports: adminReports, verify: adminVerify, settings: adminSettings };
const VIEW_FN = { home: viewHome, about: viewAbout, products: viewProducts, sweets: viewSweets, cakes: viewCakes, 'custom-cake': viewCakes, bread: viewBread, pastries: viewPastries, offers: viewOffers, 'student-pass': viewStudent, rewards: viewRewards, contact: viewContact, checkout: viewCheckout, account: viewAccount, admin: viewAdmin };

// Export rows for "copy as Markdown"
addEventListener('claude:export', e => { if (st.products.length && e.detail && e.detail.setRows) e.detail.setRows('#main', st.products.map(p => ({ Product: p.name, Category: (st.cats.find(c => c.id === p.cat) || {}).name || '', Prices: p.variants.length ? p.variants.map(v => `${v.label} ${inr(v.price)}`).join(', ') : 'Price on request' }))); });

// state kept across a new version: route and form fields
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ fields: collectFields(), pos: st.pos.lines }));
const start = saved => { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => boot(saved)); else boot(saved); };
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
}
