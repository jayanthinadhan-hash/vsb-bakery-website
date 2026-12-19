'use strict';
// Database layer: SQLite via Node's built-in node:sqlite (no native build step).
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_FILE = path.join(DATA_DIR, 'vsb.sqlite');

const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

db.exec(`
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  mobile TEXT NOT NULL UNIQUE,
  email TEXT DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer',
  dob TEXT DEFAULT '',
  referral_code TEXT UNIQUE,
  referred_by INTEGER REFERENCES users(id),
  points INTEGER NOT NULL DEFAULT 0,
  birthday_claimed_year INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT 'other',
  description TEXT DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  description TEXT DEFAULT '',
  variants TEXT NOT NULL DEFAULT '[]',
  image TEXT DEFAULT '',
  badge TEXT DEFAULT '',
  is_bestseller INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_available INTEGER NOT NULL DEFAULT 1,
  is_eggless INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS offers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  type TEXT NOT NULL DEFAULT 'weekly',
  coupon_code TEXT DEFAULT '',
  valid_until TEXT DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  show_on_home INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT 'percent',
  value INTEGER NOT NULL,
  min_order INTEGER NOT NULL DEFAULT 0,
  max_discount INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT DEFAULT '',
  usage_limit INTEGER NOT NULL DEFAULT 0,
  used_count INTEGER NOT NULL DEFAULT 0,
  student_only INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  fulfilment TEXT NOT NULL DEFAULT 'pickup',
  address TEXT DEFAULT '',
  preferred_time TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  items TEXT NOT NULL,
  subtotal INTEGER NOT NULL,
  delivery_fee INTEGER NOT NULL DEFAULT 0,
  student_discount INTEGER NOT NULL DEFAULT 0,
  coupon_code TEXT DEFAULT '',
  coupon_discount INTEGER NOT NULL DEFAULT 0,
  points_redeemed INTEGER NOT NULL DEFAULT 0,
  points_discount INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cod',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  status TEXT NOT NULL DEFAULT 'placed',
  points_awarded INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS student_passes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  institution TEXT NOT NULL,
  course TEXT DEFAULT '',
  student_id_number TEXT NOT NULL,
  id_image TEXT DEFAULT '',
  dob TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  member_no TEXT UNIQUE,
  referral_code TEXT UNIQUE,
  referred_by_code TEXT DEFAULT '',
  valid_from TEXT DEFAULT '',
  valid_until TEXT DEFAULT '',
  admin_note TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS points_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  order_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS referrals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  referrer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  referee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program TEXT NOT NULL DEFAULT 'loyalty',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  rewarded_at TEXT DEFAULT '',
  UNIQUE(referee_id, program)
);

CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT DEFAULT '',
  type TEXT NOT NULL DEFAULT 'general',
  message TEXT DEFAULT '',
  details TEXT DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  label TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category_id);
`);

// ---------- helpers ----------
const one = (sql, ...p) => db.prepare(sql).get(...p);
const all = (sql, ...p) => db.prepare(sql).all(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);

function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

// ---------- settings ----------
// Business details are intentionally blank: the owner fills them in Admin → Settings.
const DEFAULT_SETTINGS = {
  business_name: 'Vijaya Sweets & Bakery',
  tagline: 'Freshly Baked. Perfectly Delicious.',
  phone: '9966728588',
  whatsapp: '919966728588', // digits with country code
  email: '',
  address: 'MBT Road, Opp. Indian Oil petrol pump, Rangapuram, Palamaner - 517408 (A.P.)',
  address_2: 'MBT Road, Beside Saraswathi Cafe, Palamaner - 517408 (A.P.)',
  map_embed_url: '',       // Google Maps "Embed a map" src URL
  map_link: 'https://maps.app.goo.gl/6zLZoStwjr1d1FZYA?g_st=ic',   // Branch 1 Google Maps share link
  map_link_2: 'https://maps.app.goo.gl/pmTq9tnRRK2n2a3q7?g_st=ic', // Branch 2 Google Maps share link
  hours: 'Mon – Sun: 6:30 am – 10:30 pm', // one line per day/range
  instagram: 'https://www.instagram.com/vijaya_sweetsbakery?jplx=Z2t1MGtheWRqN3Jj',
  facebook: '',
  sample_data_notice: '0', // set to '1' to show a "sample catalogue" notice
  delivery_enabled: '1',
  delivery_fee: '0',
  free_delivery_above: '0',
  min_order: '0',
  earn_rupees_per_point: '20',  // 1 point for every ₹20 spent
  point_value_rupees: '1',      // 1 point = ₹1 off
  min_redeem_points: '50',
  max_redeem_percent: '50',
  signup_bonus_points: '25',
  referral_bonus_points: '50',
  birthday_bonus_points: '100',
  student_discount_percent: '10',
  student_validity_months: '12',
  student_referral_points: '50',
  testimonials: '[]',
  // Counter billing (Admin → Billing)
  branch_1_name: 'Rangapuram branch',
  branch_2_name: 'Saraswathi Cafe branch',
  bill_prefix: 'VSB',
  gst_enabled: '1',
  gstin: '',
  fssai: '',
  prices_include_gst: '1',   // shop prices already include GST
  default_gst_rate: '5',     // check every product's rate with your accountant
  receipt_width: '80',       // thermal paper width in mm: 58 or 80
  receipt_footer: 'Thank you! Visit again.',
  billing_points: '1'        // registered customers earn loyalty points on counter bills
};

for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
  run('INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)', k, v);
}

// One-time update: databases created before the rename keep their old default name.
run(`UPDATE settings SET value = ? WHERE key = 'business_name' AND value = 'VSB Bakery'`, DEFAULT_SETTINGS.business_name);

function getSettings() {
  const s = {};
  for (const r of all('SELECT key, value FROM settings')) s[r.key] = r.value;
  return s;
}
function setSetting(key, value) {
  run('INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, String(value ?? ''));
}
function num(settings, key) { const n = Number(settings[key]); return Number.isFinite(n) ? n : 0; }

module.exports = { db, DB_FILE, DATA_DIR, one, all, run, tx, getSettings, setSetting, num, DEFAULT_SETTINGS };

require('./seed')(module.exports);
