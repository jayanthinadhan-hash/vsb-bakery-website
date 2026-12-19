'use strict';
// First-run seed. Prices below are SAMPLE values for demonstration only:
// replace them in Admin → Products before launch. A site-wide notice says so
// until "sample_data_notice" is switched off in Admin → Settings.

const CATEGORIES = [
  ['birthday-cakes', 'Birthday Cakes', 'cakes', 'Celebration cakes made to order for every birthday.'],
  ['chocolate-cakes', 'Chocolate Cakes', 'cakes', 'Rich, layered and unapologetically chocolate.'],
  ['cream-cakes', 'Cream Cakes', 'cakes', 'Light sponge, whipped cream and fresh fruit.'],
  ['milk-cakes', 'Milk Cakes', 'cakes', 'Soaked, silky and gently sweet.'],
  ['pastries', 'Pastries', 'pastries', 'Single-serve indulgence, layered by hand.'],
  ['cupcakes', 'Cupcakes', 'pastries', 'Little cakes with generous frosting.'],
  ['cookies', 'Cookies', 'pastries', 'Baked in small batches, crisp edges and soft centres.'],
  ['macaroons', 'Macaroons', 'pastries', 'Delicate almond shells with silky fillings.'],
  ['breads', 'Breads', 'bread', 'Loaves baked fresh through the day.'],
  ['buns', 'Buns', 'bread', 'Soft, pillowy and perfect any time.'],
  ['puffs', 'Puffs', 'bread', 'Flaky, golden and filled to the edges.'],
  ['snacks', 'Snacks', 'bread', 'Savoury bakes for tea time.'],
  ['beverages', 'Beverages', 'other', 'Something to sip alongside.']
];

// [slug, name, category, description, image, variants[[label, price]], flags]
const P = (slug, name, cat, description, image, variants, flags = {}) => ({ slug, name, cat, description, image, variants, ...flags });
const cake = (a, b, c) => [['500 g', a], ['1 kg', b], ['2 kg', c]];

const PRODUCTS = [
  P('classic-chocolate-truffle', 'Classic Chocolate Truffle', 'chocolate-cakes', 'Moist chocolate sponge layered with silky dark chocolate ganache and finished with a glossy truffle glaze.', 'cake-chocolate', cake(450, 850, 1650), { bestseller: 1, featured: 1, badge: 'Bestseller' }),
  P('belgian-chocolate-fudge', 'Belgian Chocolate Fudge Cake', 'chocolate-cakes', 'Dense fudge layers with Belgian chocolate cream and a crunchy chocolate shard crown.', 'cake-fudge', cake(550, 1000, 1950), { featured: 1 }),
  P('choco-hazelnut-crunch', 'Choco Hazelnut Crunch', 'chocolate-cakes', 'Chocolate sponge, praline hazelnut cream and a crisp feuilletine crunch.', 'cake-hazelnut', cake(520, 980, 1900)),

  P('happy-birthday-vanilla', 'Celebration Vanilla Cake', 'birthday-cakes', 'Soft vanilla sponge with fresh cream, sprinkles and your personalised message.', 'cake-vanilla', cake(400, 750, 1450), { bestseller: 1, badge: 'Personalise' }),
  P('rainbow-birthday-cake', 'Rainbow Layer Cake', 'birthday-cakes', 'Six colourful layers of vanilla sponge with whipped cream frosting. Pure joy in every slice.', 'cake-rainbow', cake(550, 1050, 2000), { featured: 1 }),
  P('red-velvet-celebration', 'Red Velvet Celebration', 'birthday-cakes', 'Velvety cocoa sponge with tangy cream cheese frosting, a timeless birthday favourite.', 'cake-redvelvet', cake(500, 950, 1850), { bestseller: 1, featured: 1, badge: 'Bestseller' }),

  P('black-forest', 'Black Forest', 'cream-cakes', 'Chocolate sponge, whipped cream, cherries and chocolate shavings. A classic done right.', 'cake-blackforest', cake(380, 720, 1400), { bestseller: 1, badge: 'Classic' }),
  P('fresh-fruit-cream', 'Fresh Fruit Cream Cake', 'cream-cakes', 'Light vanilla sponge with whipped cream and seasonal fresh fruit.', 'cake-fruit', cake(450, 850, 1650), { eggless: 1 }),
  P('butterscotch-crunch', 'Butterscotch Crunch', 'cream-cakes', 'Butterscotch sponge with caramel cream and golden praline crunch.', 'cake-butterscotch', cake(400, 760, 1480)),
  P('strawberry-cream', 'Strawberry Cream Cake', 'cream-cakes', 'Pink strawberry cream layered between airy sponge, topped with berry glaze.', 'cake-strawberry', cake(420, 800, 1550)),

  P('rasmalai-milk-cake', 'Rasmalai Milk Cake', 'milk-cakes', 'Saffron-cardamom sponge soaked in rabri milk, finished with pistachio and rose.', 'cake-rasmalai', cake(480, 900, 1750), { featured: 1, badge: 'Signature' }),
  P('tres-leches', 'Tres Leches', 'milk-cakes', 'Sponge soaked in three milks and crowned with light whipped cream.', 'cake-milk', cake(450, 850, 1650)),
  P('pista-milk-cake', 'Pistachio Milk Cake', 'milk-cakes', 'Pistachio sponge drenched in sweet milk and dusted with crushed pistachios.', 'cake-pista', cake(500, 950, 1850)),

  P('chocolate-pastry', 'Chocolate Truffle Pastry', 'pastries', 'A single slice of our signature chocolate truffle cake.', 'pastry-chocolate', [['1 piece', 90], ['Box of 4', 340]], { bestseller: 1, badge: 'Bestseller' }),
  P('blackforest-pastry', 'Black Forest Pastry', 'pastries', 'Cherries, cream and chocolate sponge in a perfect single serve.', 'pastry-blackforest', [['1 piece', 80], ['Box of 4', 300]]),
  P('pineapple-pastry', 'Pineapple Pastry', 'pastries', 'Light vanilla sponge with pineapple cream and a glossy glaze.', 'pastry-pineapple', [['1 piece', 70], ['Box of 4', 260]], { eggless: 1 }),
  P('red-velvet-pastry', 'Red Velvet Pastry', 'pastries', 'Red velvet sponge layered with cream cheese frosting.', 'pastry-redvelvet', [['1 piece', 95], ['Box of 4', 360]]),

  P('chocolate-cupcake', 'Double Chocolate Cupcake', 'cupcakes', 'Chocolate cupcake, chocolate frosting, chocolate curls.', 'cupcake-chocolate', [['1 piece', 60], ['Box of 6', 340]], { bestseller: 1 }),
  P('vanilla-cupcake', 'Vanilla Bean Cupcake', 'cupcakes', 'Vanilla sponge topped with a swirl of vanilla buttercream.', 'cupcake-vanilla', [['1 piece', 55], ['Box of 6', 310]]),
  P('strawberry-cupcake', 'Strawberry Swirl Cupcake', 'cupcakes', 'Strawberry sponge with pink buttercream and sprinkles.', 'cupcake-strawberry', [['1 piece', 60], ['Box of 6', 340]]),

  P('choco-chip-cookies', 'Choco Chip Cookies', 'cookies', 'Golden butter cookies loaded with chocolate chips.', 'cookie-chocolate', [['200 g', 160], ['400 g', 300]], { bestseller: 1 }),
  P('butter-cookies', 'Classic Butter Cookies', 'cookies', 'Melt-in-the-mouth butter cookies, baked golden.', 'cookie-butter', [['200 g', 140], ['400 g', 260]], { eggless: 1 }),
  P('oatmeal-raisin-cookies', 'Oatmeal Raisin Cookies', 'cookies', 'Hearty oats, plump raisins and a hint of cinnamon.', 'cookie-oat', [['200 g', 150], ['400 g', 280]]),

  P('assorted-macarons', 'Assorted Macaroons', 'macaroons', 'A mixed box of almond macaroons in our seasonal flavours.', 'macaron-assorted', [['Box of 6', 360], ['Box of 12', 690]], { featured: 1, badge: 'Gift box' }),
  P('chocolate-macarons', 'Dark Chocolate Macaroons', 'macaroons', 'Cocoa almond shells filled with dark chocolate ganache.', 'macaron-chocolate', [['Box of 6', 380], ['Box of 12', 720]]),
  P('pistachio-macarons', 'Pistachio Rose Macaroons', 'macaroons', 'Pistachio shells with a delicate rose buttercream.', 'macaron-pistachio', [['Box of 6', 390], ['Box of 12', 740]]),

  P('milk-bread', 'Soft Milk Bread', 'breads', 'Pillow-soft milk loaf, perfect for toast and sandwiches.', 'bread-milk', [['400 g', 55]], { bestseller: 1, badge: 'Daily fresh' }),
  P('whole-wheat-bread', 'Whole Wheat Bread', 'breads', 'Wholesome whole wheat loaf with a tender crumb.', 'bread-wheat', [['400 g', 60]], { eggless: 1 }),
  P('multigrain-bread', 'Multigrain Loaf', 'breads', 'Packed with seeds and grains for a hearty bite.', 'bread-multigrain', [['400 g', 75]]),
  P('garlic-loaf', 'Garlic Herb Loaf', 'breads', 'Soft loaf swirled with garlic butter and herbs.', 'bread-garlic', [['300 g', 90]]),

  P('cream-bun', 'Fresh Cream Bun', 'buns', 'Soft sweet bun filled with whipped vanilla cream.', 'bun-cream', [['1 piece', 30], ['Pack of 4', 110]], { bestseller: 1 }),
  P('coconut-bun', 'Coconut Bun', 'buns', 'Sweet bun with a fragrant coconut and sugar filling.', 'bun-coconut', [['1 piece', 25], ['Pack of 4', 90]]),
  P('masala-bun', 'Masala Bun', 'buns', 'Savoury bun stuffed with spiced vegetable masala.', 'bun-masala', [['1 piece', 30], ['Pack of 4', 110]]),

  P('veg-puff', 'Veg Puff', 'puffs', 'Flaky golden pastry filled with spiced potato and vegetables.', 'puff-veg', [['1 piece', 25], ['Pack of 4', 95]], { bestseller: 1, badge: 'Bestseller' }),
  P('egg-puff', 'Egg Puff', 'puffs', 'Buttery puff pastry with masala and a boiled egg.', 'puff-egg', [['1 piece', 30], ['Pack of 4', 115]]),
  P('paneer-puff', 'Paneer Puff', 'puffs', 'Crisp layers filled with spiced paneer tikka.', 'puff-paneer', [['1 piece', 35], ['Pack of 4', 130]]),

  P('khari-biscuit', 'Butter Khari', 'snacks', 'Crisp, flaky, buttery khari. Made for chai.', 'snack-khari', [['200 g', 80], ['400 g', 150]]),
  P('veg-sandwich', 'Grilled Veg Sandwich', 'snacks', 'Toasted milk bread with fresh vegetables and herb mayo.', 'snack-sandwich', [['1 piece', 70]]),
  P('garlic-breadsticks', 'Cheese Garlic Breadsticks', 'snacks', 'Golden breadsticks with garlic butter and melted cheese.', 'snack-breadsticks', [['4 pieces', 110]]),

  P('cold-coffee', 'Classic Cold Coffee', 'beverages', 'Chilled, creamy and freshly blended.', 'drink-coffee', [['300 ml', 90]]),
  P('hot-chocolate', 'Rich Hot Chocolate', 'beverages', 'Steamed milk with real melted chocolate.', 'drink-chocolate', [['250 ml', 100]]),
  P('fresh-lime-soda', 'Fresh Lime Soda', 'beverages', 'Sweet, salted or mixed. Always refreshing.', 'drink-lime', [['300 ml', 60]])
];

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
