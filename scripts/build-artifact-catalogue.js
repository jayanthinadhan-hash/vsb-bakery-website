'use strict';
// Writes the catalogue (src/catalogue.js) as one JSON file per artifact db
// document into artifact-seed/catalogue/, ready for db_write_files.
const fs = require('fs');
const path = require('path');
const { CATEGORIES, PRODUCTS } = require('../src/catalogue');
const out = path.join(__dirname, '..', 'artifact-seed', 'catalogue');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const w = (name, obj) => fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify(obj));
CATEGORIES.forEach(([slug, name, section, description], i) => w(`categories__${slug}`, { name, section, description, sort: i }));
PRODUCTS.forEach((p, i) => w(`products__${p.slug}`, {
  name: p.name, cat: p.cat, description: p.description,
  variants: p.variants.map(([label, price]) => ({ label, price })),
  badge: p.badge || '', image: p.image, imageAsset: '', available: true,
  bestseller: !!p.bestseller, featured: !!p.featured, eggless: !!p.eggless, sort: i
}));
console.log(`${CATEGORIES.length} categories, ${PRODUCTS.length} products → ${out}`);
