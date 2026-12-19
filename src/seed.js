'use strict';
// First-run seed: the shop's own price list (src/catalogue.js) plus the
// starter offers below. Runs only on an empty database; after that, edit
// products in Admin → Products.

const { CATEGORIES, PRODUCTS } = require('./catalogue');

const OFFERS = [
  ['Festival Specials', 'Celebrate the season with festive cakes, gift boxes and hampers. Ask us about bulk and corporate orders.', 'festival', '', 1],
  ['Birthday Cake Offer', 'Order your birthday cake in advance and get a personalised message and candles included.', 'birthday', '', 1],
  ['Student Exclusive', 'VSB Student Pass members save on every order. Your discount is applied automatically at checkout.', 'student', '', 1],
  ['Tea-Time Combo', 'Pair any two puffs with a beverage. The perfect evening break.', 'combo', '', 0],
  ['Weekly Special', 'A new chef\'s special every week. Ask in store or check here for this week\'s bake.', 'weekly', '', 0],
  ['Refer a Friend', 'Share your referral code. When your friend completes their first order, you both earn reward points.', 'referral', '', 0]
];

module.exports = function seed({ one, run, tx }) {
  if (one('SELECT COUNT(*) AS n FROM categories').n > 0) return;
  tx(() => {
    CATEGORIES.forEach(([slug, name, section, description], i) =>
      run('INSERT INTO categories(slug, name, section, description, sort) VALUES (?,?,?,?,?)', slug, name, section, description, i));
    PRODUCTS.forEach((p, i) => {
      const cat = one('SELECT id FROM categories WHERE slug = ?', p.cat);
      run(`INSERT INTO products(slug, name, category_id, description, variants, image, badge, is_bestseller, is_featured, is_eggless, sort)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        p.slug, p.name, cat.id, p.description,
        JSON.stringify(p.variants.map(([label, price]) => ({ label, price }))),
        `/img/products/${p.image}.svg`, p.badge || '', p.bestseller || 0, p.featured || 0, p.eggless || 0, i);
    });
    OFFERS.forEach(([title, description, type, code, home], i) =>
      run('INSERT INTO offers(title, description, type, coupon_code, show_on_home, sort) VALUES (?,?,?,?,?,?)', title, description, type, code, home, i));
  });
};
