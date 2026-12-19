'use strict';
// Server-side rendering helpers: layout, icons, product cards.

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');

const ICON_PATHS = {
  cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  phone: '<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>',
  facebook: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5a.5.5 0 0 1 .5-.5z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8S10.5 3 8 3.5 7 8 12 8zm0 0s1.5-5 4-4.5S17 8 12 8z"/>',
  cake: '<path d="M4 21h16M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M5 16c2 1.2 3.5 1.2 5 0s3.5-1.2 5 0 3 1.2 4 0M12 12V8M12 5.5c.8-.8.8-1.7 0-2.5-.8.8-.8 1.7 0 2.5z"/>',
  wheat: '<path d="M12 21V9M12 9c-2-1-3-3-3-5 2 1 3 3 3 5zm0 0c2-1 3-3 3-5-2 1-3 3-3 5zM12 13c-2-1-3.5-2.5-3.5-4.5 2 .5 3.5 2.5 3.5 4.5zm0 0c2-1 3.5-2.5 3.5-4.5-2 .5-3.5 2.5-3.5 4.5zM12 17c-2-1-3.5-2.5-3.5-4.5 2 .5 3.5 2.5 3.5 4.5zm0 0c2-1 3.5-2.5 3.5-4.5-2 .5-3.5 2.5-3.5 4.5z"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  leaf: '<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15M5 19l7-7"/>',
  truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
  store: '<path d="M4 9h16l-1.5-5h-13zM5 9v11h14V9M9 20v-6h6v6M4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3M14 20h2"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  heart: '<path d="M12 20s-8-4.6-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.4 12 20 12 20z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3"/>',
  box: '<path d="m12 3 9 5v8l-9 5-9-5V8z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c1.8.8 3 2.6 3.5 5.4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>'
};
const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;

const WA_ICON = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z"/></svg>`;

// Brand logo (circular badge, transparent background). Sizes: 128 / 256 / 512.
const logo = (cls = '') => `<img class="logo-mark ${cls}" src="/img/brand/vsb-logo-128.webp" srcset="/img/brand/vsb-logo-128.webp 1x, /img/brand/vsb-logo-256.webp 2x, /img/brand/vsb-logo-512.webp 3x" width="128" height="128" alt="VSB, Vijaya Sweets &amp; Bakery logo" decoding="async">`;

function brand() {
  return `<a href="/" class="brand" aria-label="Vijaya Sweets &amp; Bakery home">${logo()}<span class="brand-text"><span class="brand-name">VSB</span><span class="brand-sub">Vijaya Sweets &amp; Bakery</span></span></a>`;
}

const NAV = [
  ['/', 'Home'],
  ['/about', 'About VSB'],
  ['/products', 'Our Products', [['/sweets', 'Sweets'], ['/cakes', 'Cakes & Custom Cakes'], ['/bread', 'Bread & Bakery'], ['/pastries', 'Pastries & Desserts'], ['/products', 'Full Catalogue']]],
  ['/offers', 'Special Offers'],
  ['/student-pass', 'Student Pass'],
  ['/rewards', 'Rewards'],
  ['/contact', 'Contact']
];

function header(active, user) {
  const links = NAV.map(([href, label, sub]) => {
    const isActive = active === href || (sub && sub.some(s => s[0] === active));
    if (!sub) return `<li><a href="${href}" class="${isActive ? 'active' : ''}">${label}</a></li>`;
    return `<li class="has-sub"><a href="${href}" class="${isActive ? 'active' : ''}">${label}</a>
      <ul class="sub">${sub.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></li>`;
  }).join('');
  const accountHref = user && user.role === 'admin' ? '/admin' : '/account';
  return `<header class="site-header" id="top">
  <div class="container header-inner">
    ${brand()}
    <nav class="main-nav" aria-label="Main"><ul>${links}</ul></nav>
    <div class="header-actions">
      <a href="${accountHref}" class="icon-btn" aria-label="${user ? 'My account' : 'Log in'}" title="${user ? esc(user.name) : 'Log in'}">${icon('user')}</a>
      <button class="icon-btn cart-btn" data-open-cart aria-label="Open cart">${icon('cart')}<span class="cart-count" data-cart-count hidden>0</span></button>
      <a href="/products" class="btn btn-gold btn-sm header-cta">Order Now</a>
      <button class="icon-btn nav-toggle" data-nav-toggle aria-label="Open menu" aria-expanded="false">${icon('menu')}</button>
    </div>
  </div>
</header>
<div class="mobile-nav" data-mobile-nav hidden>
  <div class="mobile-nav-panel">
    <div class="mobile-nav-head">${brand()}<button class="icon-btn" data-nav-toggle aria-label="Close menu">${icon('close')}</button></div>
    <ul>${NAV.flatMap(([h, l, sub]) => [[h, l], ...(sub ? sub.slice(0, 3).map(([a, b]) => [a, b, true]) : [])]).map(([h, l, isSub]) => `<li><a href="${h}" class="${isSub ? 'is-sub' : ''}">${l}</a></li>`).join('')}
      <li><a href="${accountHref}">${user ? 'My Account' : 'Log in / Register'}</a></li></ul>
    <a href="/products" class="btn btn-gold btn-block">Order Now</a>
  </div>
</div>`;
}

// Shop branches: Branch 1 uses address/map_link, Branch 2 uses address_2/map_link_2.
function branches(s) {
  const url = u => /^https:\/\//.test(u || '') ? u : '';
  const list = [[s.address, s.map_link], [s.address_2, s.map_link_2]].filter(([a, m]) => a || url(m)).map(([a, m]) => ({ address: a || '', map: url(m) }));
  return list.map((b, i) => ({ ...b, label: list.length > 1 ? `Branch ${i + 1}` : '' }));
}
const branchText = b => `${b.label ? `<strong>${b.label}</strong><br>` : ''}${esc(b.address).replace(/\n/g, '<br>')}`;

function contactLines(s, { compact = false } = {}) {
  const rows = [];
  for (const b of branches(s)) rows.push(`<li>${icon('pin')}<span>${branchText(b)}${b.map ? `<br><a href="${esc(b.map)}" target="_blank" rel="noopener">Get directions</a>` : ''}</span></li>`);
  if (s.phone) rows.push(`<li>${icon('phone')}<a href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a></li>`);
  if (s.whatsapp) rows.push(`<li>${WA_ICON}<a href="https://wa.me/${esc(s.whatsapp.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp us</a></li>`);
  if (s.email) rows.push(`<li>${icon('mail')}<a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>`);
  if (!compact && s.hours) rows.push(`<li>${icon('clock')}<span>${esc(s.hours).replace(/\n/g, '<br>')}</span></li>`);
  if (!rows.length) rows.push(`<li>${icon('clock')}<span class="muted-light">Contact details will be published here soon.</span></li>`);
  return `<ul class="contact-list">${rows.join('')}</ul>`;
}

function socials(s) {
  const out = [];
  if (s.instagram) out.push(`<a href="${esc(s.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${icon('instagram')}</a>`);
  if (s.facebook) out.push(`<a href="${esc(s.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${icon('facebook')}</a>`);
  if (s.whatsapp) out.push(`<a href="https://wa.me/${esc(s.whatsapp.replace(/\D/g, ''))}" target="_blank" rel="noopener" aria-label="WhatsApp">${WA_ICON}</a>`);
  return out.length ? `<div class="socials">${out.join('')}</div>` : '';
}

function footer(s) {
  const year = new Date().getFullYear();
  return `<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      ${brand()}
      <p>Freshly baked. Perfectly delicious. Traditional sweets, cakes, bread and savouries from Palamaner.</p>
      ${socials(s)}
    </div>
    <div><h4>Shop</h4><ul>
      <li><a href="/sweets">Sweets</a></li><li><a href="/cakes">Cakes &amp; Custom Cakes</a></li><li><a href="/bread">Bread &amp; Bakery</a></li>
      <li><a href="/pastries">Pastries &amp; Desserts</a></li><li><a href="/products">Full Catalogue</a></li><li><a href="/offers">Special Offers</a></li></ul></div>
    <div><h4>Membership</h4><ul>
      <li><a href="/student-pass">VSB Student Pass</a></li><li><a href="/rewards">Loyalty &amp; Rewards</a></li>
      <li><a href="/account">My Account</a></li><li><a href="/track">Track Order</a></li></ul></div>
    <div><h4>Visit &amp; Contact</h4>${contactLines(s, { compact: false })}</div>
  </div>
  <div class="container footer-bottom">
    <span>© ${year} ${esc(s.business_name)}. All rights reserved.</span>
    <span><a href="/about">About</a> · <a href="/contact">Contact</a></span>
  </div>
</footer>`;
}

function cartDrawer() {
  return `<div class="drawer-backdrop" data-cart-backdrop hidden></div>
<aside class="cart-drawer" data-cart-drawer aria-label="Shopping cart" aria-hidden="true">
  <div class="drawer-head"><h3>Your Cart</h3><button class="icon-btn" data-close-cart aria-label="Close cart">${icon('close')}</button></div>
  <div class="drawer-body" data-cart-items></div>
  <div class="drawer-foot">
    <div class="drawer-total"><span>Subtotal</span><strong data-cart-subtotal>₹0</strong></div>
    <p class="tiny">Discounts, points and delivery are calculated at checkout.</p>
    <a href="/checkout" class="btn btn-primary btn-block" data-checkout-link>Proceed to Checkout ${icon('arrow')}</a>
  </div>
</aside>`;
}

function waFloat(s) {
  const n = String(s.whatsapp || '').replace(/\D/g, '');
  const text = encodeURIComponent(`Hello ${s.business_name}! I'd like to place an order / make an enquiry.`);
  return `<a class="wa-float" href="https://wa.me/${n}?text=${text}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">${WA_ICON}<span>Chat with us</span></a>`;
}

function jsonLd(s, base) {
  const data = { '@context': 'https://schema.org', '@type': 'Bakery', name: s.business_name, url: base, logo: base + '/img/brand/vsb-logo-512.png', image: base + '/img/brand/vsb-logo-512.png', servesCuisine: 'Bakery', priceRange: '₹' };
  if (s.phone) data.telephone = s.phone;
  if (s.address) data.address = s.address;
  if (s.email) data.email = s.email;
  const same = [s.instagram, s.facebook].filter(Boolean);
  if (same.length) data.sameAs = same;
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

/**
 * Full page layout.
 */
function layout({ title, description, body, active = '', settings: s, user, req, bodyClass = '', noindex = false, scripts = '' }) {
  const base = `${req.protocol}://${req.get('host')}`;
  const url = base + req.originalUrl.split('?')[0];
  const fullTitle = title ? `${title} | ${s.business_name}` : `${s.business_name} | Freshly Baked. Perfectly Delicious.`;
  const desc = description || 'Vijaya Sweets & Bakery, Palamaner: traditional sweets, cakes, bread, buns, puffs and savouries. Order online for pickup or on WhatsApp.';
  const notice = s.sample_data_notice === '1'
    ? `<div class="notice-bar">Preview catalogue: product photos and prices shown are placeholders and will be updated soon.</div>` : '';
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${base}/img/og.png">
<meta name="theme-color" content="#3B2418">
<link rel="icon" href="/img/favicon-48.png" type="image/png">
<link rel="apple-touch-icon" href="/img/brand/apple-touch-icon.png">
<link rel="preload" href="/fonts/manrope-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/cormorant-garamond-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/style.css?v=${ASSET_V}">
${jsonLd(s, base)}
</head>
<body class="${bodyClass}" data-wa="${esc(String(s.whatsapp || '').replace(/\D/g, ''))}" data-business="${esc(s.business_name)}" data-logged-in="${user ? '1' : ''}">
<a class="skip-link" href="#main">Skip to content</a>
${notice}
${header(active, user)}
<main id="main">${body}</main>
${footer(s)}
${cartDrawer()}
${waFloat(s)}
<div class="toast-wrap" data-toasts aria-live="polite"></div>
<script src="/js/app.js?v=${ASSET_V}" defer></script>
${scripts}
</body>
</html>`;
}
// Changes only when the CSS or JS changes, so browsers can cache them for a year.
const ASSET_V = require('crypto').createHash('sha1')
  .update(['css/style.css', 'css/admin.css', 'js/app.js', 'js/admin.js'].map(f => require('fs').readFileSync(require('path').join(__dirname, '..', 'public', f))).join(''))
  .digest('hex').slice(0, 10);

// ---------- Components ----------
function productCard(p, { compact = false } = {}) {
  const first = p.variants[0] || { label: '', price: 0 };
  const ask = !p.variants.length;
  const variants = p.variants.length > 1
    ? `<div class="variants" role="radiogroup" aria-label="Choose size">${p.variants.map((v, i) =>
      `<button type="button" class="variant ${i === 0 ? 'is-active' : ''}" data-variant="${esc(v.label)}" data-price="${v.price}" role="radio" aria-checked="${i === 0}">${esc(v.label)}</button>`).join('')}</div>`
    : `<div class="variants single"><span class="variant-label">${esc(first.label)}</span></div>`;
  const unavailable = !p.is_available;
  return `<article class="product-card reveal${unavailable ? ' is-unavailable' : ''}" data-product data-id="${p.id}" data-name="${esc(p.name)}" data-image="${esc(p.image)}" data-category="${esc(p.category_slug || '')}" data-search="${esc((p.name + ' ' + (p.category || '') + ' ' + p.description).toLowerCase())}">
  <div class="product-media">
    <img src="${esc(p.image || '/img/products/placeholder.svg')}" alt="${esc(p.name)}" loading="lazy" width="600" height="480">
    <div class="product-tags">${p.badge ? `<span class="tag tag-gold">${esc(p.badge)}</span>` : ''}${p.is_eggless ? `<span class="tag tag-green">${icon('leaf')}Eggless</span>` : ''}</div>
    ${unavailable ? '<span class="sold-out">Currently unavailable</span>' : ''}
  </div>
  <div class="product-body">
    ${p.category ? `<span class="eyebrow">${esc(p.category)}</span>` : ''}
    <h3 class="product-name">${esc(p.name)}</h3>
    ${compact ? '' : `<p class="product-desc">${esc(p.description)}</p>`}
    ${ask ? '' : variants}
    <div class="product-foot">
      ${ask ? '<div class="price price-ask" data-price-ask>Price on request</div>' : `<div class="price" data-price-display>${inr(first.price)}</div>`}
      <div class="product-actions">
        <a href="#" class="btn-wa" data-wa-order aria-label="Order ${esc(p.name)} on WhatsApp" title="Order on WhatsApp">${WA_ICON}</a>
        ${ask ? '' : `<button type="button" class="btn btn-primary btn-sm" data-add-to-cart ${unavailable ? 'disabled' : ''}>${icon('plus')}<span>Add</span></button>`}
      </div>
    </div>
  </div>
</article>`;
}

function sectionHead({ eyebrow, title, text, align = 'center', link }) {
  return `<div class="section-head ${align === 'left' ? 'left' : ''} reveal">
    ${eyebrow ? `<span class="eyebrow">${esc(eyebrow)}</span>` : ''}
    <h2>${title}</h2>
    ${text ? `<p>${text}</p>` : ''}
    ${link ? `<a class="link-arrow" href="${link[0]}">${link[1]} ${icon('arrow')}</a>` : ''}
  </div>`;
}

function pageHero({ eyebrow, title, text, image, crumbs = [], tone = 'dark', actions = '' }) {
  return `<section class="page-hero tone-${tone}">
  <div class="container page-hero-inner">
    <div class="page-hero-copy">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a>${crumbs.map(c => ` <span>/</span> ${c[1] ? `<a href="${c[1]}">${esc(c[0])}</a>` : `<span aria-current="page">${esc(c[0])}</span>`}`).join('')}</nav>
      ${eyebrow ? `<span class="eyebrow">${esc(eyebrow)}</span>` : ''}
      <h1>${title}</h1>
      ${text ? `<p class="lead">${text}</p>` : ''}
      ${actions}
    </div>
    ${image ? `<div class="page-hero-art"><img src="${image}" alt="" width="520" height="420"></div>` : ''}
  </div>
</section>`;
}

const OFFER_META = {
  festival: ['Festival Offer', 'sparkle'], birthday: ['Birthday', 'cake'], student: ['Student Exclusive', 'cap'], combo: ['Combo Deal', 'gift'],
  weekly: ['Weekly Special', 'star'], limited: ['Limited Time', 'clock'], referral: ['Referral', 'share']
};
function offerCard(o) {
  const [label, ic] = OFFER_META[o.type] || ['Offer', 'tag'];
  const until = o.valid_until ? new Date(o.valid_until + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  return `<article class="offer-card offer-${esc(o.type)} reveal">
    <div class="offer-icon">${icon(ic)}</div>
    <span class="eyebrow">${label}</span>
    <h3>${esc(o.title)}</h3>
    <p>${esc(o.description)}</p>
    <div class="offer-foot">
      ${o.coupon_code ? `<button class="coupon-chip" data-copy="${esc(o.coupon_code)}" title="Copy code">${icon('tag')}<span>${esc(o.coupon_code)}</span>${icon('copy')}</button>` : ''}
      ${until ? `<span class="offer-until">Valid till ${until}</span>` : ''}
    </div>
  </article>`;
}

function authPanel({ heading = 'Welcome to VSB', sub = 'Log in or create a free account to continue.', next = '' } = {}) {
  return `<div class="auth-panel card" data-auth-panel>
  <div class="auth-tabs" role="tablist">
    <button type="button" class="is-active" data-auth-tab="login" role="tab">Log in</button>
    <button type="button" data-auth-tab="register" role="tab">Create account</button>
  </div>
  <h3>${esc(heading)}</h3><p class="muted">${esc(sub)}</p>
  <form class="form" data-auth-form="login" data-next="${esc(next)}" novalidate>
    <label class="field"><span>Mobile number</span><input name="mobile" type="tel" inputmode="numeric" autocomplete="tel" placeholder="10-digit mobile" required></label>
    <label class="field"><span>Password</span><input name="password" type="password" autocomplete="current-password" required></label>
    <p class="form-error" data-form-error hidden></p>
    <button class="btn btn-primary btn-block" type="submit">Log in</button>
  </form>
  <form class="form" data-auth-form="register" data-next="${esc(next)}" hidden novalidate>
    <label class="field"><span>Full name</span><input name="name" autocomplete="name" required></label>
    <label class="field"><span>Mobile number</span><input name="mobile" type="tel" inputmode="numeric" autocomplete="tel" placeholder="10-digit mobile" required></label>
    <div class="field-row">
      <label class="field"><span>Birthday <em>(for birthday rewards)</em></span><input name="dob" type="date"></label>
      <label class="field"><span>Referral code <em>(optional)</em></span><input name="referralCode" autocomplete="off" placeholder="VSB…"></label>
    </div>
    <label class="field"><span>Email <em>(optional)</em></span><input name="email" type="email" autocomplete="email"></label>
    <label class="field"><span>Create password</span><input name="password" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"></label>
    <p class="form-error" data-form-error hidden></p>
    <button class="btn btn-primary btn-block" type="submit">Create my account</button>
  </form>
</div>`;
}

module.exports = { ASSET_V, esc, inr, icon, WA_ICON, logo, layout, productCard, sectionHead, pageHero, offerCard, authPanel, contactLines, socials, branches, branchText, OFFER_META };
