'use strict';
const express = require('express');
const { one, all, getSettings, num } = require('./db');
const S = require('./services');
const R = require('./render');
const { esc, inr, icon, WA_ICON, layout, productCard, sectionHead, pageHero, offerCard, authPanel, contactLines, socials } = R;

const r = express.Router();

function products(where = '1=1', ...params) {
  return all(`SELECT p.*, c.name AS category, c.slug AS category_slug, c.section FROM products p
              LEFT JOIN categories c ON c.id = p.category_id WHERE ${where} ORDER BY c.sort, p.sort, p.id`, ...params).map(S.parseProduct);
}
const categories = (section) => section
  ? all('SELECT * FROM categories WHERE section = ? ORDER BY sort, id', section)
  : all('SELECT * FROM categories ORDER BY sort, id');
const activeOffers = (homeOnly) => all(`SELECT * FROM offers WHERE active = 1 AND (valid_until = '' OR valid_until >= ?) ${homeOnly ? 'AND show_on_home = 1' : ''} ORDER BY sort, id`, S.today());

function send(req, res, opts) {
  res.send(layout({ settings: getSettings(), user: req.user, req, ...opts }));
}

// ======================= HOME =======================
r.get('/', (req, res) => {
  const s = getSettings();
  const anyBest = products('p.is_bestseller = 1 AND p.is_available = 1');
  const best = (anyBest.length ? anyBest : products(`p.is_featured = 1 AND p.is_available = 1 AND c.section NOT IN ('cakes','pastries')`).filter(p => p.variants.length)).slice(0, 8);
  const featured = products(`p.is_featured = 1 AND c.section IN ('cakes','pastries')`).slice(0, 4);
  const bread = products(`c.section = 'bread' AND p.is_available = 1`).filter((p, i, a) => a.findIndex(x => x.category_slug === p.category_slug) === i || p.is_bestseller).slice(0, 4);
  const offers = activeOffers(true).slice(0, 3);
  let testimonials = [];
  try { testimonials = JSON.parse(s.testimonials || '[]'); } catch { /* ignore */ }
  const studentPct = num(s, 'student_discount_percent');

  const body = `
<section class="hero">
  <div class="hero-glow"></div>
  <div class="container hero-inner">
    <div class="hero-copy">
      <span class="eyebrow eyebrow-light reveal">${icon('wheat')} Sweets &amp; Bakery</span>
      <h1 class="reveal">Freshly Baked.<br><em>Perfectly Delicious.</em></h1>
      <p class="hero-sub reveal">Every bite brings happiness.</p>
      <p class="hero-text reveal">Traditional sweets, cakes, bread, buns, puffs and savouries. Browse our counter and order for pickup or on WhatsApp.</p>
      <div class="hero-actions reveal">
        <a href="/products" class="btn btn-gold btn-lg">Shop Now ${icon('arrow')}</a>
        <a href="#explore" class="btn btn-ghost-light btn-lg">Explore Our Products</a>
      </div>
      <ul class="hero-points reveal">
        <li>${icon('cake')} Custom cakes</li><li>${icon('cap')} Student Pass</li><li>${icon('gift')} Rewards on every order</li>
      </ul>
    </div>
    <div class="hero-art reveal">
      <div class="hero-plate"><img src="/img/hero-cake.svg" alt="A layered chocolate celebration cake on a gold cake stand" width="560" height="560" fetchpriority="high"></div>
      <img class="float f1" src="/img/products/macaron-assorted.svg" alt="" width="130" height="104">
      <img class="float f2" src="/img/products/cupcake-strawberry.svg" alt="" width="150" height="120">
      <div class="hero-badge"><span>Sweets</span><strong>&amp;</strong><span>Bakery</span></div>
    </div>
  </div>
  <div class="hero-scroll" aria-hidden="true"><span></span></div>
</section>

<section class="section explore" id="explore">
  <div class="container">
    ${sectionHead({ eyebrow: 'Explore VSB', title: 'Something for every <em>craving</em>', text: 'From traditional sweets to the morning loaf, browse our counter by collection.' })}
    <div class="explore-grid">
      ${[
        ['/sweets', 'Sweets', 'Mysore pak, laddus, kova, barfis, jamun and more.', '/img/products/sweet-box.svg'],
        ['/cakes', 'Cakes &amp; Custom Cakes', 'Cake pieces, plain cakes, or one designed just for you.', '/img/products/cake-redvelvet.svg'],
        ['/bread', 'Bread &amp; Bakery', 'Bread, buns, puffs, rolls and savouries.', '/img/products/bread-milk.svg'],
        ['/pastries', 'Pastries &amp; Desserts', 'Cool cakes, cup cakes, dil pasand and biscuits.', '/img/products/pastry-chocolate.svg']
      ].map(([href, t, d, img]) => `<a href="${href}" class="explore-card reveal"><div class="explore-img"><img src="${img}" alt="" loading="lazy" width="320" height="256"></div><div class="explore-copy"><h3>${t}</h3><p>${d}</p><span class="link-arrow">Explore ${icon('arrow')}</span></div></a>`).join('')}
    </div>
  </div>
</section>

<section class="section bg-ivory">
  <div class="container">
    ${sectionHead({ eyebrow: 'From Our Counter', title: 'A taste of <em>VSB</em>', text: 'A few picks from our sweets and bakery counter.', link: ['/products', 'View full catalogue'] })}
    <div class="product-grid">${best.map(p => productCard(p)).join('')}</div>
  </div>
</section>

<section class="section featured">
  <div class="container featured-grid">
    <div class="featured-intro reveal">
      <span class="eyebrow">Cakes &amp; Desserts</span>
      <h2>Made for the moments <em>that matter</em></h2>
      <p>Birthdays, anniversaries, festivals or simply a Tuesday that deserves something sweet. Choose a VSB favourite or tell us your idea and we'll bake a cake that's entirely yours.</p>
      <div class="featured-ctas">
        <a href="/cakes#custom" class="btn btn-primary">Design a Custom Cake ${icon('arrow')}</a>
        <a href="/cakes" class="btn btn-outline">Browse Cakes</a>
      </div>
      <ul class="check-list"><li>${icon('check')} Tell us the flavour, size and design</li><li>${icon('check')} Ask us about eggless options</li><li>${icon('check')} Share reference photos on WhatsApp</li></ul>
    </div>
    <div class="product-grid two">${featured.map(p => productCard(p, { compact: true })).join('')}</div>
  </div>
</section>

<section class="section bread-band">
  <div class="container">
    <div class="bread-head reveal">
      <div>
        <span class="eyebrow">${icon('wheat')} Fresh From the Oven</span>
        <h2>Freshly baked <em>bread &amp; bakery</em></h2>
      </div>
      <p>Bread, toast, buns, puffs, rolls and savouries from our counter.</p>
      <a href="/bread" class="link-arrow">Shop bread &amp; bakery ${icon('arrow')}</a>
    </div>
    <div class="product-grid">${bread.map(p => productCard(p, { compact: true })).join('')}</div>
  </div>
</section>

${offers.length ? `<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Today’s Special Offers', title: 'Sweet deals, <em>freshly served</em>', link: ['/offers', 'See all offers'] })}
    <div class="offer-grid">${offers.map(offerCard).join('')}</div>
  </div>
</section>` : ''}

<section class="section student-band">
  <div class="container student-grid">
    <div class="student-copy reveal">
      <span class="eyebrow eyebrow-light">${icon('cap')} VSB Student Pass</span>
      <h2>Student life just got <em>sweeter</em></h2>
      <p>Register with your college or school ID and get a digital membership card with ${studentPct ? `<strong>${studentPct}% off</strong> every order` : 'exclusive savings on every order'}, birthday treats and referral rewards.</p>
      <ul class="check-list light">
        <li>${icon('check')} Instant digital card with QR code</li>
        <li>${icon('check')} Discount applied automatically at checkout</li>
        <li>${icon('check')} Birthday benefits &amp; refer-a-friend rewards</li>
      </ul>
      <a href="/student-pass" class="btn btn-gold btn-lg">Get Your Student Pass ${icon('arrow')}</a>
    </div>
    <div class="reveal">${membershipCardMock(s)}</div>
  </div>
</section>

<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Loyalty &amp; Rewards', title: 'Every order brings you <em>closer to a treat</em>' })}
    <div class="steps">
      ${[
        ['user', 'Join free', 'Create your VSB account in seconds with just your mobile number.'],
        ['star', 'Earn points', `Collect 1 point for every ₹${num(s, 'earn_rupees_per_point')} you spend online.`],
        ['gift', 'Enjoy rewards', 'Redeem points at checkout, plus birthday and referral bonuses.']
      ].map(([ic, t, d], i) => `<div class="step reveal"><span class="step-no">0${i + 1}</span><div class="step-icon">${icon(ic)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div>
    <div class="center mt-lg"><a href="/rewards" class="btn btn-outline">Explore Rewards ${icon('arrow')}</a></div>
  </div>
</section>

<section class="section bg-ivory testimonials">
  <div class="container">
    ${sectionHead({ eyebrow: 'Kind Words', title: 'Loved by <em>our customers</em>' })}
    ${testimonials.length ? `<div class="testimonial-grid">${testimonials.map(t => `<figure class="testimonial reveal"><div class="stars" aria-label="${t.rating} out of 5">${Array.from({ length: 5 }, (_, i) => `<span class="${i < t.rating ? 'on' : ''}">${icon('star')}</span>`).join('')}</div><blockquote>“${esc(t.text)}”</blockquote><figcaption>${esc(t.name)}</figcaption></figure>`).join('')}</div>`
      : `<div class="testimonial-empty reveal">${icon('heart')}<h3>Tasted something you loved?</h3><p>We'd love to hear about it. Share your experience and it may be featured here.</p><a href="/contact#enquiry" class="btn btn-outline">Share Your Feedback</a></div>`}
  </div>
</section>

<section class="section visit">
  <div class="container visit-grid">
    <div class="visit-copy reveal">
      <span class="eyebrow">Visit VSB</span>
      <h2>Come say <em>hello</em></h2>
      <p>Pick up your order, browse the counter, or just follow the smell of fresh baking.</p>
      ${contactLines(s)}
      ${socials(s)}
      <div class="visit-ctas"><a href="/contact" class="btn btn-primary">Contact Us</a>${R.branches(s).filter(b => b.map).map(b => `<a href="${esc(b.map)}" target="_blank" rel="noopener" class="btn btn-outline">${b.label ? b.label + ' directions' : 'Get Directions'}</a>`).join('')}</div>
    </div>
    <div class="map-frame reveal">${mapEmbed(s)}</div>
  </div>
</section>`;
  send(req, res, { title: '', active: '/', body, bodyClass: 'page-home' });
});

function mapEmbed(s) {
  if (s.map_embed_url) return `<iframe src="${esc(s.map_embed_url)}" title="Vijaya Sweets &amp; Bakery location on Google Maps" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`;
  const bs = R.branches(s);
  if (!bs.length) return `<div class="map-placeholder">${icon('pin')}<p>Our store location map will appear here.</p></div>`;
  return `<div class="map-placeholder">${icon('pin')}${bs.map(b => `<p>${R.branchText(b)}</p>${b.map ? `<a href="${esc(b.map)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Open ${b.label || 'location'} in Google Maps</a>` : ''}`).join('<span style="display:block;height:.8rem"></span>')}</div>`;
}

function membershipCardMock(s) {
  return `<div class="member-card is-mock" aria-label="Sample VSB Student Pass card">
    <div class="mc-top">${R.logo('mc-logo')}<div><span class="mc-title">Student Pass</span><span class="mc-sub">${esc(s.business_name)}</span></div></div>
    <div class="mc-mid"><div><span class="mc-label">Member</span><span class="mc-name">Your Name</span><span class="mc-inst">Your College</span></div>
    <div class="mc-qr">${icon('qr')}</div></div>
    <div class="mc-bot"><div><span class="mc-label">Member No.</span><span class="mc-no">VSB-SP-0000-0000</span></div><div><span class="mc-label">Valid till</span><span>—</span></div></div>
  </div>`;
}

// ======================= ABOUT =======================
r.get('/about', (req, res) => {
  const body = `
${pageHero({ eyebrow: 'About VSB', title: 'Baked with care.<br><em>Shared with joy.</em>', text: 'Vijaya Sweets &amp; Bakery exists for one simple reason: to make every day a little more delicious, without making it expensive.', image: '/img/products/cake-rasmalai.svg', crumbs: [['About VSB']] })}
<section class="section">
  <div class="container split">
    <div class="reveal">
      <span class="eyebrow">Our Story</span>
      <h2>A neighbourhood bakery with <em>premium standards</em></h2>
      <p>We believe great baking shouldn't be reserved for special occasions. A soft loaf in the morning, a warm puff with evening chai, a cake that makes a birthday unforgettable: these small moments are where happiness lives.</p>
      <p>That's why everything at VSB is guided by the same promise: premium quality, honest pricing, real freshness and taste that keeps you coming back.</p>
      <a href="/products" class="btn btn-primary mt">Explore Our Bakes ${icon('arrow')}</a>
    </div>
    <div class="about-collage reveal">
      <img src="/img/products/bread-multigrain.svg" alt="" loading="lazy" width="300" height="240">
      <img src="/img/products/cake-blackforest.svg" alt="" loading="lazy" width="300" height="240">
      <img src="/img/products/cookie-chocolate.svg" alt="" loading="lazy" width="300" height="240">
      <img src="/img/products/puff-veg.svg" alt="" loading="lazy" width="300" height="240">
    </div>
  </div>
</section>
<section class="section bg-ivory">
  <div class="container">
    ${sectionHead({ eyebrow: 'What We Stand For', title: 'The VSB <em>promise</em>' })}
    <div class="values">
      ${[
        ['sparkle', 'Premium Quality', 'Carefully chosen ingredients and recipes we are proud to put our name on.'],
        ['tag', 'Affordable Pricing', 'Premium shouldn\'t mean out of reach. Fair prices, every single day.'],
        ['wheat', 'Freshness First', 'Baked in batches so what reaches your hands is as fresh as it can be.'],
        ['heart', 'Delicious Taste', 'Flavours that feel familiar and special at the same time.'],
        ['shield', 'Customer Satisfaction', 'If something isn\'t right, tell us. We\'ll make it right.'],
        ['users', 'Community', 'Student Pass and loyalty rewards that say thank you for coming back.']
      ].map(([ic, t, d]) => `<div class="value reveal"><div class="value-icon">${icon(ic)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div>
  </div>
</section>
<section class="section cta-band">
  <div class="container cta-inner reveal">
    <div><h2>Planning a celebration?</h2><p>Tell us about your occasion and we'll help you create the perfect cake.</p></div>
    <a href="/cakes#custom" class="btn btn-gold btn-lg">Order a Custom Cake ${icon('arrow')}</a>
  </div>
</section>`;
  send(req, res, { title: 'About VSB', active: '/about', description: 'About Vijaya Sweets & Bakery: premium quality, affordable pricing, freshness, delicious taste and customer satisfaction.', body });
});

// ======================= CATALOGUE =======================
function catalogueSection(cats, list) {
  return cats.map(c => {
    const items = list.filter(p => p.category_id === c.id);
    if (!items.length) return '';
    return `<section class="cat-block" id="${esc(c.slug)}" data-cat-block="${esc(c.slug)}">
      <div class="cat-head reveal"><h2>${esc(c.name)}</h2>${c.description ? `<p>${esc(c.description)}</p>` : ''}</div>
      <div class="product-grid">${items.map(p => productCard(p)).join('')}</div>
    </section>`;
  }).join('');
}

function catNav(cats, withAll = true) {
  return `<div class="cat-nav-wrap"><div class="container"><nav class="cat-nav" aria-label="Categories" data-cat-nav>
    ${withAll ? '<button type="button" class="chip is-active" data-filter="">All</button>' : ''}
    ${cats.map(c => `<button type="button" class="chip" data-filter="${esc(c.slug)}">${esc(c.name)}</button>`).join('')}
  </nav></div></div>`;
}

r.get('/products', (req, res) => {
  const cats = categories();
  const list = products();
  const body = `
${pageHero({ eyebrow: 'Our Products', title: 'The VSB <em>Catalogue</em>', text: 'Sweets, cakes, bread, buns, puffs, biscuits, savouries and more. Add to cart and order for pickup, or simply order on WhatsApp.', image: '/img/products/sweet-box.svg', crumbs: [['Our Products']] })}
${catNav(cats)}
<section class="section catalogue">
  <div class="container">
    <div class="catalogue-tools">
      <label class="search-box">${icon('search')}<input type="search" placeholder="Search sweets, cakes, puffs…" data-search aria-label="Search products"></label>
      ${list.some(p => p.is_eggless) ? '<label class="toggle"><input type="checkbox" data-eggless-only> <span>Eggless only</span></label>' : ''}
    </div>
    <p class="empty-state" data-no-results hidden>No products match your search. Try another word.</p>
    ${catalogueSection(cats, list)}
  </div>
</section>`;
  send(req, res, { title: 'Our Products', active: '/products', description: 'Browse the Vijaya Sweets & Bakery catalogue: traditional sweets, kova, barfis, cakes, cool cakes, bread, buns, puffs, biscuits, savouries and beverages.', body });
});

function sectionPage({ path, section, title, h1, text, image, extra = '', description }) {
  return (req, res) => {
    const cats = categories(section);
    const list = products('c.section = ?', section);
    const body = `
${pageHero({ eyebrow: title, title: h1, text, image, crumbs: [['Our Products', '/products'], [title]] })}
${catNav(cats)}
<section class="section catalogue"><div class="container">
  <p class="empty-state" data-no-results hidden>No products here yet.</p>
  ${catalogueSection(cats, list)}
</div></section>
${extra}`;
    send(req, res, { title, active: path, description, body });
  };
}

const customCakeForm = `
<section class="section bg-ivory" id="custom">
  <div class="container split">
    <div class="reveal">
      <span class="eyebrow">${icon('cake')} Custom Cakes</span>
      <h2>Your idea, <em>beautifully baked</em></h2>
      <p>Birthdays, weddings, anniversaries, baby showers, corporate events: share your occasion, flavour and design ideas, and our team will get back to you to confirm details and pricing.</p>
      <ul class="check-list">
        <li>${icon('check')} Choose flavour, size and design</li>
        <li>${icon('check')} Ask us about eggless options</li>
        <li>${icon('check')} Share reference photos on WhatsApp</li>
        <li>${icon('check')} Order early so we can confirm availability</li>
      </ul>
    </div>
    <form class="form card reveal" data-enquiry-form novalidate>
      <input type="hidden" name="type" value="custom_cake">
      <h3>Request a custom cake</h3>
      <div class="field-row">
        <label class="field"><span>Your name</span><input name="name" required autocomplete="name"></label>
        <label class="field"><span>Mobile number</span><input name="mobile" type="tel" inputmode="numeric" required autocomplete="tel"></label>
      </div>
      <div class="field-row">
        <label class="field"><span>Occasion</span><select name="occasion"><option>Birthday</option><option>Anniversary</option><option>Wedding</option><option>Baby shower</option><option>Corporate event</option><option>Festival</option><option>Other</option></select></label>
        <label class="field"><span>Date needed</span><input name="date" type="date"></label>
      </div>
      <div class="field-row">
        <label class="field"><span>Flavour</span><select name="flavour"><option>Chocolate</option><option>Vanilla</option><option>Black Forest</option><option>Red Velvet</option><option>Butterscotch</option><option>Strawberry</option><option>Pineapple</option><option>Orange</option><option>Honey</option><option>Not sure, suggest one</option></select></label>
        <label class="field"><span>Approx. weight</span><select name="weight"><option>500 g</option><option>1 kg</option><option>1.5 kg</option><option>2 kg</option><option>3 kg+</option></select></label>
      </div>
      <div class="field-row">
        <label class="field"><span>Message on cake</span><input name="message_on_cake" maxlength="60" placeholder="e.g. Happy Birthday Ananya"></label>
        <label class="field"><span>Eggless?</span><select name="eggless"><option value="No preference">No preference</option><option value="Yes">Yes, eggless</option></select></label>
      </div>
      <label class="field"><span>Design ideas</span><textarea name="design" rows="3" placeholder="Theme, colours, toppers, tiers…"></textarea></label>
      <p class="form-error" data-form-error hidden></p>
      <button class="btn btn-primary btn-block" type="submit">Send Request</button>
      <p class="tiny center">Prefer chatting? <a href="#" data-wa-custom>Send your idea on WhatsApp</a>.</p>
    </form>
  </div>
</section>`;

r.get('/sweets', sectionPage({ path: '/sweets', section: 'sweets', title: 'Sweets', h1: 'Traditional <em>sweets</em>', text: 'Mysore pak, laddus, jangeri, kova, barfis, jamun, rasagulla and more, sold by weight or by the box.', image: '/img/products/sweet-box.svg', description: 'Mysore pak, laddus, jangeri, kova, barfis, jamun and rasagulla from Vijaya Sweets & Bakery, Palamaner.' }));
r.get('/cakes', sectionPage({ path: '/cakes', section: 'cakes', title: 'Cakes & Custom Cakes', h1: 'Cakes for every <em>celebration</em>', text: 'Cake pieces and plain cakes from our counter, or tell us about the cake you want for your celebration.', image: '/img/products/cake-rainbow.svg', extra: customCakeForm, description: 'Cake pieces, plain cakes and custom celebration cakes from Vijaya Sweets & Bakery.' }));
r.get('/bread', sectionPage({ path: '/bread', section: 'bread', title: 'Bread & Bakery', h1: 'Fresh bread &amp; <em>everyday bakes</em>', text: 'Bread, toast, buns, veg, egg and chicken puffs, rolls and savouries.', image: '/img/products/bread-wheat.svg', description: 'Bread, buns, puffs, rolls and savouries from Vijaya Sweets & Bakery, Palamaner.' }));
r.get('/pastries', sectionPage({ path: '/pastries', section: 'pastries', title: 'Pastries & Desserts', h1: 'Little luxuries, <em>big smiles</em>', text: 'Cool cakes, cup cakes, dil pasand, donuts and biscuits.', image: '/img/products/pastry-redvelvet.svg', description: 'Pastries, cupcakes, cookies and macaroons from Vijaya Sweets & Bakery. Order online or on WhatsApp.' }));

// ======================= OFFERS =======================
r.get('/offers', (req, res) => {
  const offers = activeOffers(false);
  const body = `
${pageHero({ eyebrow: 'Special Offers', title: 'Sweet savings, <em>all season</em>', text: 'Festival specials, birthday treats, combo deals and member-only offers. Use the code at checkout where shown.', image: '/img/products/macaron-assorted.svg', crumbs: [['Special Offers']] })}
<section class="section"><div class="container">
  ${offers.length ? `<div class="offer-grid">${offers.map(offerCard).join('')}</div>` : '<p class="empty-state">New offers are coming soon. Check back shortly!</p>'}
</div></section>
<section class="section bg-ivory"><div class="container split-2">
  <div class="promo-tile reveal">${icon('cap')}<h3>Students save on every order</h3><p>Get the VSB Student Pass and your discount applies automatically at checkout.</p><a href="/student-pass" class="link-arrow">Get Student Pass ${icon('arrow')}</a></div>
  <div class="promo-tile reveal">${icon('share')}<h3>Refer friends, earn points</h3><p>Share your referral code. When your friend completes their first order, you both get bonus points.</p><a href="/rewards" class="link-arrow">Loyalty &amp; Rewards ${icon('arrow')}</a></div>
</div></section>`;
  send(req, res, { title: 'Special Offers', active: '/offers', description: 'Current Vijaya Sweets & Bakery offers: festival specials, birthday cake offers, student discounts, combo deals and referral rewards.', body });
});

// ======================= STUDENT PASS =======================
r.get('/student-pass', (req, res) => {
  const s = getSettings();
  const pct = num(s, 'student_discount_percent');
  const body = `
<section class="page-hero tone-dark student-hero">
  <div class="container page-hero-inner">
    <div class="page-hero-copy">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <span aria-current="page">Student Pass</span></nav>
      <span class="eyebrow">${icon('cap')} VSB Student Pass</span>
      <h1>The membership made <em>for students</em></h1>
      <p class="lead">${pct ? `Save <strong>${pct}%</strong> on every order` : 'Exclusive savings on every order'}, enjoy birthday benefits, and earn rewards when your friends join. Free for school and college students.</p>
      <a href="#apply" class="btn btn-gold btn-lg">Apply Now ${icon('arrow')}</a>
    </div>
    <div class="page-hero-art">${membershipCardMock(s)}</div>
  </div>
</section>
<section class="section"><div class="container">
  ${sectionHead({ eyebrow: 'Member Benefits', title: 'Why students <em>love</em> the pass' })}
  <div class="values">
    ${[
      ['tag', 'Exclusive Discounts', pct ? `${pct}% off every online order, applied automatically at checkout.` : 'Member-only pricing applied automatically at checkout.'],
      ['qr', 'Digital Membership Card', 'A premium digital card with your unique member number and QR code. Show it in store.'],
      ['cake', 'Birthday Benefits', `Claim ${num(s, 'birthday_bonus_points')} bonus points in your birthday month.`],
      ['share', 'Referral Programme', `Earn ${num(s, 'student_referral_points')} points for every friend who joins the Student Pass with your code.`],
      ['sparkle', 'Student-only Offers', 'Access special coupons and deals reserved for Student Pass members.'],
      ['shield', `Valid ${num(s, 'student_validity_months')} Months`, 'Renew easily with your current student ID when your pass expires.']
    ].map(([ic, t, d]) => `<div class="value reveal"><div class="value-icon">${icon(ic)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}
  </div>
</div></section>
<section class="section bg-ivory"><div class="container">
  ${sectionHead({ eyebrow: 'How It Works', title: 'Three steps to <em>sweeter savings</em>' })}
  <div class="steps">
    ${[['user', 'Create your account', 'Sign up with your mobile number, or log in if you already have a VSB account.'],
       ['cap', 'Verify your student ID', 'Fill in your details and upload a clear photo of your college or school ID card.'],
       ['qr', 'Get your digital card', 'Once our team approves your application, your card and QR code appear right here.']]
      .map(([ic, t, d], i) => `<div class="step reveal"><span class="step-no">0${i + 1}</span><div class="step-icon">${icon(ic)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}
  </div>
</div></section>
<section class="section" id="apply"><div class="container ${req.user ? '' : 'narrow'}">
  <div data-student-root>
    ${req.user ? '<div class="loading">Loading your Student Pass…</div>' : authPanel({ heading: 'Apply for your Student Pass', sub: 'Log in or create a free VSB account first. It takes under a minute.', next: '/student-pass#apply' })}
  </div>
</div></section>`;
  send(req, res, { title: 'VSB Student Pass', active: '/student-pass', description: 'VSB Student Pass: exclusive student discounts, a digital membership card with QR code, birthday benefits and referral rewards.', body, bodyClass: 'page-student' });
});

r.get('/verify/:memberNo', (req, res) => {
  const p = one(`SELECT student_name, institution, member_no, status, valid_until FROM student_passes WHERE member_no = ?`, String(req.params.memberNo).slice(0, 40));
  const valid = p && p.status === 'approved' && p.valid_until >= S.today();
  const body = `<section class="section"><div class="container narrow center">
    <div class="verify-card card ${valid ? 'is-valid' : 'is-invalid'}">
      <div class="verify-icon">${icon(valid ? 'check' : 'close')}</div>
      <h1>${valid ? 'Valid Student Pass' : 'Pass not valid'}</h1>
      ${p ? `<dl class="kv"><dt>Member</dt><dd>${esc(p.student_name)}</dd><dt>Institution</dt><dd>${esc(p.institution)}</dd><dt>Member No.</dt><dd>${esc(p.member_no)}</dd><dt>Status</dt><dd>${valid ? 'Active' : esc(p.status === 'approved' ? 'Expired' : p.status)}</dd><dt>Valid till</dt><dd>${esc(p.valid_until || '—')}</dd></dl>`
        : '<p>We couldn\'t find a Student Pass with this number.</p>'}
    </div></div></section>`;
  send(req, res, { title: 'Verify Student Pass', body, noindex: true });
});

// ======================= REWARDS =======================
r.get('/rewards', (req, res) => {
  const s = getSettings();
  const body = `
${pageHero({ eyebrow: 'Loyalty & Rewards', title: 'Rewards that taste <em>even better</em>', text: 'Join VSB Rewards for free. Earn points on every order, redeem them for discounts, and enjoy birthday and referral bonuses.', image: '/img/products/cupcake-chocolate.svg', crumbs: [['Loyalty & Rewards']] })}
<section class="section"><div class="container">
  <div class="reward-rules">
    ${[
      ['star', `1 point per ₹${num(s, 'earn_rupees_per_point')}`, 'Earn points automatically when your online order is completed.'],
      ['tag', `1 point = ₹${num(s, 'point_value_rupees')}`, `Redeem from ${num(s, 'min_redeem_points')} points, up to ${num(s, 'max_redeem_percent')}% of any order.`],
      ['gift', `${num(s, 'signup_bonus_points')} welcome points`, 'Added to your account the moment you sign up.'],
      ['cake', `${num(s, 'birthday_bonus_points')} birthday points`, 'Claim a birthday reward every year during your birthday month.'],
      ['share', `${num(s, 'referral_bonus_points')} referral points`, 'For you and your friend when they complete their first order.'],
      ['sparkle', 'Member offers', 'Exclusive coupons and early access to seasonal specials.']
    ].map(([ic, t, d]) => `<div class="rule reveal"><div class="value-icon">${icon(ic)}</div><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}
  </div>
</div></section>
<section class="section bg-ivory" id="account"><div class="container ${req.user ? '' : 'narrow'}">
  <div data-rewards-root>
    ${req.user ? '<div class="loading">Loading your rewards…</div>' : authPanel({ heading: 'Join VSB Rewards', sub: 'Create your free account to start earning points today.', next: '/rewards#account' })}
  </div>
</div></section>`;
  send(req, res, { title: 'Loyalty & Rewards', active: '/rewards', description: 'VSB Rewards: earn points on every order, redeem for discounts, and get birthday and referral rewards.', body, bodyClass: 'page-rewards' });
});

r.get('/account', (req, res) => {
  const body = `<section class="section account-section"><div class="container ${req.user ? '' : 'narrow'}">
    ${req.user ? '<div data-rewards-root data-full-account><div class="loading">Loading your account…</div></div>' : authPanel({ next: '/account' })}
  </div></section>`;
  send(req, res, { title: 'My Account', active: '/account', body, noindex: true, bodyClass: 'page-account' });
});

// ======================= CONTACT =======================
r.get('/contact', (req, res) => {
  const s = getSettings();
  const body = `
${pageHero({ eyebrow: 'Contact Us', title: 'We\'d love to <em>hear from you</em>', text: 'Questions, custom orders, bulk enquiries or feedback: reach us on WhatsApp, call, or send a message below.', crumbs: [['Contact Us']] })}
<section class="section"><div class="container contact-grid">
  <div class="contact-cards">
    <a class="contact-card reveal" href="https://wa.me/${esc(String(s.whatsapp || '').replace(/\D/g, ''))}" target="_blank" rel="noopener">${WA_ICON}<div><h3>WhatsApp</h3><p>${s.whatsapp ? 'Chat with us to order or ask anything' : 'Open WhatsApp'}</p></div></a>
    ${s.phone ? `<a class="contact-card reveal" href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${icon('phone')}<div><h3>Call us</h3><p>${esc(s.phone)}</p></div></a>` : ''}
    ${s.email ? `<a class="contact-card reveal" href="mailto:${esc(s.email)}">${icon('mail')}<div><h3>Email</h3><p>${esc(s.email)}</p></div></a>` : ''}
    <div class="contact-card reveal">${icon('clock')}<div><h3>Business hours</h3><p>${s.hours ? esc(s.hours).replace(/\n/g, '<br>') : 'Hours will be published soon.'}</p></div></div>
    ${R.branches(s).length ? R.branches(s).map(b => `<div class="contact-card reveal">${icon('pin')}<div><h3>${b.label ? 'Visit ' + b.label : 'Visit us'}</h3><p>${esc(b.address).replace(/\n/g, '<br>')}</p>${b.map ? `<a href="${esc(b.map)}" target="_blank" rel="noopener" class="link-arrow">Get directions ${icon('arrow')}</a>` : ''}</div></div>`).join('') : `<div class="contact-card reveal">${icon('pin')}<div><h3>Visit us</h3><p>Store address will be published soon.</p></div></div>`}
    ${socials(s) ? `<div class="contact-card reveal">${icon('heart')}<div><h3>Follow us</h3>${socials(s)}</div></div>` : ''}
  </div>
  <form class="form card reveal" id="enquiry" data-enquiry-form novalidate>
    <h3>Send us a message</h3>
    <div class="field-row">
      <label class="field"><span>Your name</span><input name="name" required autocomplete="name"></label>
      <label class="field"><span>Mobile number</span><input name="mobile" type="tel" inputmode="numeric" required autocomplete="tel"></label>
    </div>
    <div class="field-row">
      <label class="field"><span>Email <em>(optional)</em></span><input name="email" type="email" autocomplete="email"></label>
      <label class="field"><span>Enquiry type</span><select name="type"><option value="general">General enquiry</option><option value="custom_cake">Custom cake</option><option value="bulk">Bulk / corporate order</option><option value="feedback">Feedback</option></select></label>
    </div>
    <label class="field"><span>Message</span><textarea name="message" rows="5" required></textarea></label>
    <p class="form-error" data-form-error hidden></p>
    <button class="btn btn-primary btn-block" type="submit">Send Message</button>
  </form>
</div></section>
<section class="map-full">${mapEmbed(s)}</section>`;
  send(req, res, { title: 'Contact Us', active: '/contact', description: 'Contact Vijaya Sweets & Bakery on WhatsApp or phone, find our store location and business hours, or send us an enquiry.', body });
});

// ======================= CHECKOUT & ORDERS =======================
r.get('/checkout', (req, res) => {
  const s = getSettings();
  const delivery = s.delivery_enabled === '1';
  const body = `<section class="section checkout-section"><div class="container">
  <div class="section-head left"><span class="eyebrow">Checkout</span><h1>Complete your <em>order</em></h1></div>
  <div class="checkout-grid" data-checkout>
    <div class="checkout-main">
      <div class="card">
        <h3>1. Your cart</h3>
        <div data-checkout-items class="checkout-items"></div>
      </div>
      <form class="card form" data-checkout-form novalidate>
        <h3>2. Your details</h3>
        <div class="field-row">
          <label class="field"><span>Full name</span><input name="name" required autocomplete="name" value="${req.user ? esc(req.user.name) : ''}"></label>
          <label class="field"><span>Mobile number</span><input name="mobile" type="tel" inputmode="numeric" required autocomplete="tel" value="${req.user ? esc(req.user.mobile) : ''}"></label>
        </div>
        <h3 class="mt">3. Pickup or delivery</h3>
        <div class="choice-row">
          <label class="choice"><input type="radio" name="fulfilment" value="pickup" checked><span>${icon('store')}<strong>Store pickup</strong><em>Collect from the bakery</em></span></label>
          <label class="choice ${delivery ? '' : 'is-disabled'}"><input type="radio" name="fulfilment" value="delivery" ${delivery ? '' : 'disabled'}><span>${icon('truck')}<strong>Delivery</strong><em>${delivery ? (num(s, 'delivery_fee') ? `₹${num(s, 'delivery_fee')}${num(s, 'free_delivery_above') ? `, free above ₹${num(s, 'free_delivery_above')}` : ''}` : 'To your doorstep') : 'Currently unavailable'}</em></span></label>
        </div>
        <label class="field" data-address-field hidden><span>Delivery address</span><textarea name="address" rows="3" autocomplete="street-address" placeholder="House / flat, street, area, landmark, pincode"></textarea></label>
        <div class="field-row">
          <label class="field"><span>Preferred date &amp; time <em>(optional)</em></span><input name="preferredTime" placeholder="e.g. Sat 5 pm"></label>
          <label class="field"><span>Payment</span><select name="paymentMethod" data-payment>
            <option value="pay_at_store">Pay at store</option><option value="cod">Cash on delivery</option><option value="upi_on_delivery">UPI on delivery / pickup</option></select></label>
        </div>
        <label class="field"><span>Order notes <em>(optional)</em></span><textarea name="notes" rows="2" placeholder="Message on cake, allergies, special requests…"></textarea></label>
        <p class="form-error" data-form-error hidden></p>
      </form>
    </div>
    <aside class="checkout-side">
      <div class="card summary">
        <h3>Order summary</h3>
        <div class="coupon-row"><input data-coupon placeholder="Coupon code" aria-label="Coupon code"><button type="button" class="btn btn-outline btn-sm" data-apply-coupon>Apply</button></div>
        <div data-points-box hidden class="points-box"></div>
        <dl class="summary-lines" data-summary></dl>
        <ul class="summary-notes" data-summary-notes></ul>
        <button class="btn btn-primary btn-block btn-lg" data-place-order disabled>Place Order</button>
        <p class="tiny center">You'll be able to confirm instantly on WhatsApp after placing your order.</p>
        ${req.user ? '' : `<p class="tiny center"><a href="/account">Log in</a> to earn reward points${s.student_discount_percent !== '0' ? ' and apply your Student Pass discount' : ''}.</p>`}
      </div>
    </aside>
  </div>
  <div data-order-success hidden></div>
</div></section>`;
  send(req, res, { title: 'Checkout', body, noindex: true, bodyClass: 'page-checkout' });
});

r.get('/track', (req, res) => {
  const body = `${pageHero({ eyebrow: 'Order Status', title: 'Track your <em>order</em>', text: 'Enter your order number and mobile number to see the latest status.', crumbs: [['Track Order']], tone: 'light' })}
  <section class="section"><div class="container narrow">
    <form class="form card" data-track-form novalidate>
      <div class="field-row">
        <label class="field"><span>Order number</span><input name="code" required placeholder="VSB…" value="${esc(String(req.query.code || '').slice(0, 20))}"></label>
        <label class="field"><span>Mobile number</span><input name="mobile" type="tel" inputmode="numeric" required></label>
      </div>
      <p class="form-error" data-form-error hidden></p>
      <button class="btn btn-primary btn-block" type="submit">Track Order</button>
    </form>
    <div data-track-result></div>
  </div></section>`;
  send(req, res, { title: 'Track Order', body, bodyClass: 'page-track' });
});

// ======================= ADMIN =======================
r.get('/admin', (req, res) => {
  const s = getSettings();
  const isAdmin = req.user && req.user.role === 'admin';
  res.send(`<!DOCTYPE html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Admin | ${esc(s.business_name)}</title><meta name="robots" content="noindex"><link rel="icon" href="/img/favicon-48.png" type="image/png">
<link rel="manifest" href="/admin.webmanifest"><meta name="theme-color" content="#3B2418"><link rel="apple-touch-icon" href="/img/brand/apple-touch-icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="VSB Admin">
<link rel="stylesheet" href="/css/style.css?v=${R.ASSET_V}"><link rel="stylesheet" href="/css/admin.css?v=${R.ASSET_V}"></head>
<body class="admin-body">
${isAdmin ? `<div class="admin-shell" data-admin>
  <aside class="admin-side">
    <a href="/" class="brand">${R.logo()}<span class="brand-text"><span class="brand-name">VSB</span><span class="brand-sub">Admin</span></span></a>
    <nav>${[['overview', 'chart', 'Dashboard'], ['billing', 'cart', 'Billing (Counter)'], ['bills', 'copy', 'Bills & Day End'], ['stock', 'store', 'Stock'], ['orders', 'box', 'Orders'], ['products', 'cake', 'Products'], ['categories', 'tag', 'Categories'], ['offers', 'sparkle', 'Offers'], ['coupons', 'gift', 'Coupons'],
      ['students', 'cap', 'Student Passes'], ['customers', 'users', 'Customers & Loyalty'], ['referrals', 'share', 'Referrals'], ['enquiries', 'mail', 'Enquiries'], ['reports', 'chart', 'Sales Reports'], ['settings', 'settings', 'Settings']]
      .map(([k, ic, l]) => `<a href="#${k}" data-tab="${k}">${icon(ic)}<span>${l}</span><em data-badge="${k}" hidden></em></a>`).join('')}</nav>
    <div class="admin-side-foot"><a href="/" target="_blank">${icon('store')} View website</a><button data-logout>${icon('logout')} Log out</button></div>
  </aside>
  <main class="admin-main"><header class="admin-top"><button class="icon-btn admin-menu" data-admin-menu aria-label="Menu">${icon('menu')}</button><h1 data-admin-title>Dashboard</h1><span class="admin-user">${esc(req.user.name)}</span></header>
  <div class="admin-content" data-admin-content><div class="loading">Loading…</div></div></main>
</div>
<div class="modal" data-modal hidden><div class="modal-card"><button class="icon-btn modal-close" data-modal-close aria-label="Close">${icon('close')}</button><div data-modal-body></div></div></div>
<div class="toast-wrap" data-toasts aria-live="polite"></div>
<div class="print-area" data-print-area aria-hidden="true"></div>
<script src="/js/admin.js?v=${R.ASSET_V}" defer></script>`
    : `<div class="admin-login"><div class="admin-login-card card">${R.logo('admin-logo')}<h1>VSB Admin</h1>
      ${req.user ? '<p class="form-error">This account doesn\'t have admin access. Log out and sign in with an admin account.</p><button class="btn btn-outline btn-block" data-logout>Log out</button>' : `
      <form class="form" data-admin-login novalidate>
        <label class="field"><span>Mobile number</span><input name="mobile" type="tel" required autocomplete="username"></label>
        <label class="field"><span>Password</span><input name="password" type="password" required autocomplete="current-password"></label>
        <p class="form-error" data-form-error hidden></p>
        <button class="btn btn-primary btn-block">Log in</button>
      </form>`}
      <a href="/" class="tiny">← Back to website</a></div></div>
      <div class="toast-wrap" data-toasts></div><script src="/js/admin.js?v=${R.ASSET_V}" defer></script>`}
</body></html>`);
});

module.exports = r;
