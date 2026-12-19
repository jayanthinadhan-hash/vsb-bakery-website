'use strict';
// Vijaya Sweets & Bakery catalogue, from the shop's own price list.
// Products with no variants have no published price: the site shows
// "Price on request" for them and offers WhatsApp ordering only.
// Shared by the website seed (src/seed.js) and the artifact data
// (scripts/build-artifact-catalogue.js).

const CATEGORIES = [
  // [slug, name, section, description]
  ['traditional-sweets', 'Traditional Sweets', 'sweets', 'Mysore pak, laddus, jangeri and other counter favourites, sold by weight.'],
  ['kova-sweets', 'Kova & Milk Sweets', 'sweets', 'Kova and milk-based sweets, sold by weight.'],
  ['barfis', 'Barfis', 'sweets', 'Barfis in fruit, nut and malt flavours, sold by weight.'],
  ['jamun-rasagulla', 'Jamun & Rasagulla', 'sweets', 'Syrup sweets by weight or by the box.'],
  ['cake-slices', 'Cake Pieces', 'cakes', 'Cake sold by the piece.'],
  ['plain-cakes', 'Plain & Tea Cakes', 'cakes', 'Plain cakes by weight.'],
  ['cool-cakes', 'Cool Cakes', 'pastries', 'Cream cool cakes sold by the piece.'],
  ['cupcakes-dilpasand', 'Cup Cakes, Dil Pasand & Donuts', 'pastries', 'Sweet bakes sold by the piece.'],
  ['biscuits', 'Biscuits', 'pastries', 'Biscuits in 250 g boxes.'],
  ['bread-toast', 'Bread & Toast', 'bread', 'Loaves and toast.'],
  ['buns', 'Buns', 'bread', 'Buns sold by the piece.'],
  ['puffs-rolls', 'Puffs & Rolls', 'bread', 'Veg, egg and chicken puffs and rolls, sold by the piece.'],
  ['savouries', 'Snacks & Savouries', 'bread', 'Mixtures, chips, murukku and other savouries. Ask us for today’s prices.'],
  ['beverages', 'Beverages', 'other', 'Something to sip. Ask us for today’s prices.']
];

// [slug, name, category, description, image, variants[[label, price]], flags]
const P = (slug, name, cat, description, image, variants, flags = {}) => ({ slug, name, cat, description, image, variants, ...flags });
const kg = price => [['1 kg', price]];
const pc = price => [['1 piece', price]];
const ASK = []; // price on request

const PRODUCTS = [
  // Traditional sweets (per kg)
  P('sada-mysore-pak', 'Sada Mysore Pak', 'traditional-sweets', 'Classic Mysore pak. Price per kg.', 'sweet-mysorepak', kg(300), { featured: 1 }),
  P('ghee-mysore-pak', 'Ghee Mysore Pak', 'traditional-sweets', 'Mysore pak made with ghee. Price per kg.', 'sweet-mysorepak-ghee', kg(480), { featured: 1 }),
  P('milk-mysore-pak', 'Milk Mysore Pak', 'traditional-sweets', 'Milk Mysore pak. Price per kg.', 'sweet-mysorepak-milk', kg(480)),
  P('sada-laddu', 'Sada Laddu', 'traditional-sweets', 'Plain laddu. Price per kg.', 'sweet-laddu', kg(300)),
  P('motichoor-laddu', 'Motichoor Laddu', 'traditional-sweets', 'Motichoor laddu. Price per kg.', 'sweet-laddu-motichoor', kg(400), { featured: 1 }),
  P('special-laddu', 'Special Laddu', 'traditional-sweets', 'Special laddu. Price per kg.', 'sweet-laddu-special', kg(400)),
  P('dry-fruit-laddu', 'Dry Fruit Laddu', 'traditional-sweets', 'Dry fruit laddu. Price per kg.', 'sweet-laddu-dryfruit', kg(500)),
  P('malai-laddu', 'Malai Laddu', 'traditional-sweets', 'Malai laddu. Price per kg.', 'sweet-laddu-malai', kg(700)),
  P('jangeri', 'Jangeri', 'traditional-sweets', 'Jangeri. Price per kg.', 'sweet-jangeri', kg(300)),
  P('mini-jangeri', 'Mini Jangeri', 'traditional-sweets', 'Small jangeri. Price per kg.', 'sweet-jangeri-mini', kg(300)),
  P('badhusa', 'Badhusa', 'traditional-sweets', 'Badhusa. Price per kg.', 'sweet-badhusa', kg(300)),
  P('surya-kala', 'Surya Kala', 'traditional-sweets', 'Surya kala. Price per kg.', 'sweet-chandrakala', kg(320)),
  P('chandrakala', 'Chandrakala', 'traditional-sweets', 'Chandrakala. Price per kg.', 'sweet-chandrakala', kg(320)),
  P('malai-kaja', 'Malai Kaja', 'traditional-sweets', 'Malai kaja. Price per kg.', 'sweet-malai-kaja', kg(320)),
  P('arasalu', 'Arasalu', 'traditional-sweets', 'Arasalu. Price per kg.', 'sweet-arasalu', kg(300)),
  P('banaras-sompapdi', 'Banaras Sompapdi', 'traditional-sweets', 'Banaras sompapdi. Price per kg.', 'sweet-sompapdi', kg(400)),
  P('kaju-katli', 'Kaju Katli', 'traditional-sweets', 'Kaju katli. Price per kg.', 'sweet-kaju-katli', kg(900), { featured: 1 }),
  P('putharekulu', 'Putharekulu', 'traditional-sweets', 'Putharekulu. Ask us for the price.', 'sweet-putharekulu', ASK),

  // Kova & milk sweets (per kg)
  P('white-kova', 'White Kova', 'kova-sweets', 'White kova. Price per kg.', 'sweet-kova-white', kg(400)),
  P('green-kova', 'Green Kova', 'kova-sweets', 'Green kova. Price per kg.', 'sweet-kova-green', kg(400)),
  P('orange-kova', 'Orange Kova', 'kova-sweets', 'Orange kova. Price per kg.', 'sweet-kova-orange', kg(400)),
  P('cake-kova', 'Cake Kova', 'kova-sweets', 'Cake kova. Price per kg.', 'sweet-kova-cake', kg(480)),
  P('doodh-peda', 'Doodh Peda', 'kova-sweets', 'Doodh peda. Price per kg.', 'sweet-doodh-peda', kg(400)),
  P('malai-kova', 'Malai Kova', 'kova-sweets', 'Malai kova. Price per kg.', 'sweet-malai-kova', kg(400)),
  P('kova-jangeri', 'Kova Jangeri', 'kova-sweets', 'Kova jangeri. Price per kg.', 'sweet-jangeri-kova', kg(400)),
  P('mini-kova-jangeri', 'Mini Kova Jangeri', 'kova-sweets', 'Small kova jangeri. Price per kg.', 'sweet-jangeri-kova-mini', kg(400)),

  // Barfis (per kg)
  P('mango-barfi', 'Mango Barfi', 'barfis', 'Mango barfi. Price per kg.', 'sweet-barfi-mango', kg(400)),
  P('pineapple-barfi', 'Pineapple Barfi', 'barfis', 'Pineapple barfi. Price per kg.', 'sweet-barfi-pineapple', kg(400)),
  P('strawberry-barfi', 'Strawberry Barfi', 'barfis', 'Strawberry barfi. Price per kg.', 'sweet-barfi-strawberry', kg(400)),
  P('badam-barfi', 'Badam Barfi', 'barfis', 'Badam barfi. Price per kg.', 'sweet-barfi-badam', kg(400)),
  P('apple-barfi', 'Apple Barfi', 'barfis', 'Apple barfi. Price per kg.', 'sweet-barfi-apple', kg(400)),
  P('boost-barfi', 'Boost Barfi', 'barfis', 'Boost barfi. Price per kg.', 'sweet-barfi-boost', kg(480)),
  P('horlicks-barfi', 'Horlicks Barfi', 'barfis', 'Horlicks barfi. Price per kg.', 'sweet-barfi-horlicks', kg(480)),
  P('dry-fruit-barfi', 'Dry Fruit Barfi', 'barfis', 'Dry fruit barfi. Price per kg.', 'sweet-barfi-dryfruit', kg(500)),

  // Jamun & rasagulla
  P('gulab-jamun-box', 'Gulab Jamun Box', 'jamun-rasagulla', 'Gulab jamun, price per box.', 'sweet-jamun', [['1 box', 30]], { featured: 1 }),
  P('dry-jamun', 'Dry Jamun', 'jamun-rasagulla', 'Dry jamun. Price per kg.', 'sweet-jamun-dry', kg(400)),
  P('rasagulla', 'Rasagulla', 'jamun-rasagulla', 'Rasagulla. Price per kg.', 'sweet-rasagulla', kg(400)),
  P('bengali-sandwich', 'Bengali Sandwich', 'jamun-rasagulla', 'Bengali sandwich sweet. Price per kg.', 'sweet-bengali-sandwich', kg(400)),
  P('rasamalai-box', 'Rasamalai Box', 'jamun-rasagulla', 'Rasamalai, price per box.', 'sweet-rasamalai', [['1 box', 40]]),

  // Cake pieces
  P('vanilla-cake-piece', 'Vanilla Cake', 'cake-slices', 'Vanilla cake, price per piece.', 'cake-vanilla', pc(10)),
  P('strawberry-cake-piece', 'Strawberry Cake', 'cake-slices', 'Strawberry cake, price per piece.', 'cake-strawberry', pc(10)),
  P('orange-cake-piece', 'Orange Cake', 'cake-slices', 'Orange cake, price per piece.', 'cake-fruit', pc(10)),
  P('pineapple-cake-piece', 'Pineapple Cake', 'cake-slices', 'Pineapple cake, price per piece.', 'pastry-pineapple', pc(10)),
  P('chocolate-cake-piece-15', 'Chocolate Cake (₹15 piece)', 'cake-slices', 'Chocolate cake, price per piece.', 'cake-chocolate', pc(15)),
  P('honey-cake-piece', 'Honey Cake', 'cake-slices', 'Honey cake, price per piece.', 'cake-butterscotch', pc(15)),
  P('chocolate-cake-piece-30', 'Chocolate Cake (₹30 piece)', 'cake-slices', 'Chocolate cake, price per piece.', 'pastry-chocolate', pc(30)),
  P('butterscotch-cake-piece', 'Butterscotch Cake', 'cake-slices', 'Butterscotch cake, price per piece.', 'cake-butterscotch', pc(30)),

  // Plain & tea cakes
  P('plain-cake', 'Plain Cake', 'plain-cakes', 'Plain cake. Price per kg.', 'cake-milk', kg(280), { featured: 1 }),
  P('milk-maid-cake', 'Milk Maid Cake', 'plain-cakes', 'Milk maid cake, 250 g.', 'cake-rasmalai', [['250 g', 90]]),

  // Cool cakes (per piece)
  P('strawberry-cool-cake', 'Strawberry Cool Cake', 'cool-cakes', 'Strawberry cool cake, price per piece.', 'cake-strawberry', pc(50), { featured: 1 }),
  P('pineapple-cool-cake', 'Pineapple Cool Cake', 'cool-cakes', 'Pineapple cool cake, price per piece.', 'pastry-pineapple', pc(50)),
  P('black-forest-cool-cake', 'Black Forest Cool Cake', 'cool-cakes', 'Black forest cool cake, price per piece.', 'pastry-blackforest', pc(60), { featured: 1 }),
  P('red-velvet-cool-cake', 'Red Velvet Cool Cake', 'cool-cakes', 'Red velvet cool cake, price per piece.', 'pastry-redvelvet', pc(60), { featured: 1 }),
  P('cup-cool-cake', 'Cup Cool Cake', 'cool-cakes', 'Cool cake in a cup, price per piece.', 'cupcake-strawberry', pc(40)),

  // Cup cakes, dil pasand & donuts
  P('cup-cake', 'Cup Cake', 'cupcakes-dilpasand', 'Cup cake.', 'cupcake-vanilla', [['Each', 80]]),
  P('dil-pasand', 'Dil Pasand', 'cupcakes-dilpasand', 'Dil pasand, price per piece.', 'bakery-dilpasand', [['Normal', 40], ['Special', 60], ['Kova', 70]]),
  P('donut', 'Donut', 'cupcakes-dilpasand', 'Donut, price per piece.', 'bakery-donut', pc(30)),

  // Biscuits (250 g box)
  P('butter-biscuits', 'Butter Biscuits', 'biscuits', 'Butter biscuits, 250 g box.', 'cookie-butter', [['250 g box', 80]]),
  P('ragi-biscuits', 'Ragi Biscuits', 'biscuits', 'Ragi biscuits, 250 g box.', 'cookie-oat', [['250 g box', 80]]),
  P('chocolate-biscuits', 'Chocolate Biscuits', 'biscuits', 'Chocolate biscuits, 250 g box.', 'cookie-chocolate', [['250 g box', 80]]),
  P('coco-chips-biscuits', 'Coco Chips Biscuits', 'biscuits', 'Coco chips biscuits, 250 g box.', 'cookie-chocolate', [['250 g box', 80]]),
  P('badam-biscuits', 'Badam Biscuits', 'biscuits', 'Badam biscuits, 250 g box.', 'cookie-butter', [['250 g box', 80]]),
  P('kaju-biscuits', 'Kaju Biscuits', 'biscuits', 'Kaju biscuits, 250 g box.', 'cookie-butter', [['250 g box', 80]]),

  // Bread & toast
  P('bread', 'Bread', 'bread-toast', 'Bread loaf.', 'bread-milk', [['300 g', 35], ['500 g', 50]], { featured: 1 }),
  P('normal-toast', 'Toast', 'bread-toast', 'Toast, 200 g pack.', 'snack-khari', [['200 g', 50]]),
  P('butter-garlic-toast', 'Butter Garlic Toast', 'bread-toast', 'Butter garlic toast. Price per kg.', 'bread-garlic', kg(400)),

  // Buns (per piece)
  P('plain-bun', 'Plain Bun', 'buns', 'Plain bun, price per piece.', 'bun-coconut', pc(5)),
  P('cream-bun', 'Cream Bun', 'buns', 'Cream bun, price per piece.', 'bun-cream', pc(20), { featured: 1 }),
  P('jam-bun', 'Jam Bun', 'buns', 'Jam bun, price per piece.', 'bun-cream', pc(20)),
  P('civil-bun', 'Civil Bun', 'buns', 'Civil bun, price per piece.', 'bun-masala', pc(20)),
  P('sweet-puff-cherries', 'Sweet Puff (Cherries)', 'buns', 'Sweet puff with cherries, price per piece.', 'puff-paneer', pc(20)),
  P('chocolate-bun', 'Chocolate Bun', 'buns', 'Chocolate bun, price per piece.', 'bun-coconut', pc(25)),
  P('anarkali', 'Anarkali', 'buns', 'Anarkali, price per piece.', 'bun-cream', pc(20)),

  // Puffs & rolls (per piece)
  P('veg-puff', 'Veg Puff', 'puffs-rolls', 'Veg puff, price per piece.', 'puff-veg', pc(20), { featured: 1 }),
  P('egg-puff', 'Egg Puff', 'puffs-rolls', 'Egg puff, price per piece.', 'puff-egg', pc(20)),
  P('full-egg-puff', 'Full Egg Puff', 'puffs-rolls', 'Puff with a full egg, price per piece.', 'puff-egg', pc(25)),
  P('chicken-puff', 'Chicken Puff', 'puffs-rolls', 'Chicken puff, price per piece.', 'puff-paneer', pc(30)),
  P('chicken-roll', 'Chicken Roll', 'puffs-rolls', 'Chicken roll, price per piece.', 'snack-breadsticks', pc(30)),

  // Snacks & savouries (price on request)
  P('onion-pakoda', 'Onion Pakoda', 'savouries', 'Onion pakoda. Ask us for the price.', 'savoury-pakoda', ASK),
  P('pakoda', 'Pavaka Pakoda', 'savouries', 'Pavaka pakoda. Ask us for the price.', 'savoury-pakoda', ASK),
  P('sada-mixture', 'Sada Mixture', 'savouries', 'Plain mixture. Ask us for the price.', 'savoury-mixture', ASK),
  P('special-mixture', 'Special Mixture', 'savouries', 'Special mixture. Ask us for the price.', 'savoury-mixture-special', ASK),
  P('om-podi', 'Om Podi', 'savouries', 'Om podi. Ask us for the price.', 'savoury-omapodi', ASK),
  P('karasa', 'Karasa', 'savouries', 'Karasa. Ask us for the price.', 'savoury-karasa', ASK),
  P('white-chokodi', 'White Chokodi', 'savouries', 'White chokodi. Ask us for the price.', 'savoury-chokodi-white', ASK),
  P('red-chokodi', 'Red Chokodi', 'savouries', 'Red chokodi. Ask us for the price.', 'savoury-chokodi-red', ASK),
  P('chekelu', 'Chekelu', 'savouries', 'Chekelu. Ask us for the price.', 'savoury-chekelu', ASK),
  P('ragi-chekelu', 'Ragi Chekelu', 'savouries', 'Ragi chekelu. Ask us for the price.', 'savoury-chekelu-ragi', ASK),
  P('om-karalu', 'Om Karalu', 'savouries', 'Om karalu. Ask us for the price.', 'savoury-omapodi', ASK),
  P('mirapakaya-karalu', 'Mereyalu Karalu', 'savouries', 'Mereyalu karalu. Ask us for the price.', 'savoury-karasa', ASK),
  P('butter-murukku', 'Butter Murukulu', 'savouries', 'Butter murukulu. Ask us for the price.', 'savoury-murukku', ASK),
  P('green-spesalu', 'Green Spesalu', 'savouries', 'Green spesalu. Ask us for the price.', 'savoury-mixture', ASK),
  P('masala-groundnut', 'Masala Groundnut', 'savouries', 'Masala groundnut. Ask us for the price.', 'savoury-groundnut', ASK),
  P('masala-kaju-fry', 'Masala Kaju Fry', 'savouries', 'Masala kaju fry. Ask us for the price.', 'savoury-kaju-fry', ASK),
  P('aloo-chips', 'Aloo Chips', 'savouries', 'Potato chips. Ask us for the price.', 'savoury-chips', ASK),
  P('banana-chips', 'Banana Chips', 'savouries', 'Banana chips. Ask us for the price.', 'savoury-chips-banana', ASK),
  P('masala-banana-chips', 'Masala Banana Chips', 'savouries', 'Masala banana chips. Ask us for the price.', 'savoury-chips-masala', ASK),
  P('kerala-finger-chips', 'Kerala Finger Chips', 'savouries', 'Kerala finger chips. Ask us for the price.', 'savoury-chips-finger', ASK),
  P('sweet-gavalu', 'Sweet Gavalu', 'savouries', 'Sweet gavalu. Ask us for the price.', 'savoury-gavalu', ASK),

  // Beverages (price on request)
  P('pal-sarbath', 'Pal Sarbath', 'beverages', 'Pal sarbath. Ask us for the price.', 'drink-sarbath', ASK),
  P('badam-milk', 'Badam Milk', 'beverages', 'Badam milk. Ask us for the price.', 'drink-badam-milk', ASK),
  P('fruit-mix', 'Fruit Mix', 'beverages', 'Fruit mix. Ask us for the price.', 'drink-fruit-mix', ASK)
];

module.exports = { CATEGORIES, PRODUCTS };
