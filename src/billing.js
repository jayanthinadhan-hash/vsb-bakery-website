'use strict';
// Counter billing (POS): bills with GST, two branches, payment modes and stock.
// Mounted under /api/admin/billing, so every route here is admin-only.
const express = require('express');
const { db, one, all, run, tx, getSettings, num } = require('./db');
const S = require('./services');

// ---------- Schema ----------
db.exec(`
CREATE TABLE IF NOT EXISTS bills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bill_no TEXT NOT NULL UNIQUE,
  branch INTEGER NOT NULL DEFAULT 1,
  bill_date TEXT NOT NULL,                 -- shop's local (IST) date, YYYY-MM-DD
  customer_name TEXT DEFAULT '',
  mobile TEXT DEFAULT '',
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  items TEXT NOT NULL,
  gross REAL NOT NULL,                     -- sum of item amounts before discount
  discount REAL NOT NULL DEFAULT 0,
  taxable REAL NOT NULL DEFAULT 0,
  cgst REAL NOT NULL DEFAULT 0,
  sgst REAL NOT NULL DEFAULT 0,
  round_off REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  gst_mode TEXT NOT NULL DEFAULT 'off',    -- off | inclusive | exclusive
  paid_cash REAL NOT NULL DEFAULT 0,
  paid_upi REAL NOT NULL DEFAULT 0,
  paid_card REAL NOT NULL DEFAULT 0,
  cash_tendered REAL NOT NULL DEFAULT 0,
  payment_mode TEXT NOT NULL DEFAULT 'cash', -- cash | upi | card | split
  points_awarded INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'paid',     -- paid | void
  void_reason TEXT DEFAULT '',
  voided_at TEXT DEFAULT '',
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_bills_date ON bills(bill_date, branch);

CREATE TABLE IF NOT EXISTS bill_counters (key TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS stock (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  branch INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  low_at REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, branch)
);

CREATE TABLE IF NOT EXISTS stock_moves (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  branch INTEGER NOT NULL,
  delta REAL NOT NULL,
  balance REAL NOT NULL,
  reason TEXT NOT NULL,
  bill_id INTEGER,
  user_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_stock_moves ON stock_moves(product_id, branch, id);
`);

// GST rate and HSN code per product (blank rate = the default rate in Settings).
const productCols = all('PRAGMA table_info(products)').map(c => c.name);
if (!productCols.includes('gst_rate')) db.exec('ALTER TABLE products ADD COLUMN gst_rate REAL');
if (!productCols.includes('hsn')) db.exec(`ALTER TABLE products ADD COLUMN hsn TEXT DEFAULT ''`);

// ---------- Helpers ----------
const BRANCHES = [1, 2];
const GST_RATES = [0, 5, 12, 18, 28];
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const int = (v, d = 0) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? n : d; };
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const rupees = paise => Math.round(paise) / 100;
const round3 = n => Math.round(n * 1000) / 1000;
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const branchOf = v => (int(v) === 2 ? 2 : 1);

// The shop is in India: bill dates and financial years follow IST even when the
// server's clock is UTC.
function istDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
function financialYear(date) { // '2026-12-19' → '2627'
  const [y, m] = date.split('-').map(Number);
  const start = m >= 4 ? y : y - 1;
  return `${String(start % 100).padStart(2, '0')}${String((start + 1) % 100).padStart(2, '0')}`;
}

// "1 kg" → 1000, "250 g box" → 250, "1 piece" → null.
function grams(label) {
  const m = String(label || '').toLowerCase().match(/(\d+(?:\.\d+)?)\s*(kg|kgs|g|gm|gms|grams?)\b/);
  if (!m) return null;
  return Number(m[1]) * (m[2].startsWith('k') ? 1000 : 1);
}
// Stock is counted in the unit of a product's first size (e.g. kg for "1 kg",
// pieces for "1 piece"). Selling another size converts by weight where it can.
function stockUnits(product, variantLabel, qty) {
  const base = product.variants[0];
  if (!base || base.label === variantLabel) return qty;
  const g1 = grams(base.label), g2 = grams(variantLabel);
  return g1 && g2 ? qty * g2 / g1 : qty;
}
const isWeighed = label => grams(label) === 1000; // per-kg items can be sold by weight

function gstSettings(s = getSettings()) {
  const mode = s.gst_enabled !== '1' ? 'off' : (s.prices_include_gst === '0' ? 'exclusive' : 'inclusive');
  const def = Number(s.default_gst_rate);
  return { mode, defaultRate: Number.isFinite(def) ? def : 5 };
}
const rateFor = (p, def) => (p && p.gst_rate !== null && p.gst_rate !== undefined && p.gst_rate !== '' ? Number(p.gst_rate) : def);

/**
 * Prices a bill on the server. items: [{ productId?, variant?, qty, price?, name? }]
 *  - catalogue items use the catalogue price;
 *  - items with no catalogue price ("price on request") and loose items use
 *    the price typed at the counter.
 * discount: { type: 'flat'|'percent', value }
 */
function priceBill({ items, discount }) {
  const s = getSettings();
  const gst = gstSettings(s);
  const errors = [];
  const lines = [];
  for (const it of Array.isArray(items) ? items.slice(0, 150) : []) {
    const qty = round3(Number(it.qty));
    if (!(qty > 0) || qty > 10000) { errors.push('Every item needs a quantity above zero.'); continue; }
    let line;
    if (it.productId) {
      const p = S.parseProduct(one('SELECT * FROM products WHERE id = ?', int(it.productId)));
      if (!p) { errors.push('An item on the bill no longer exists. Remove it and add it again.'); continue; }
      const v = p.variants.find(x => x.label === it.variant);
      let price;
      if (v) price = v.price;
      else if (!p.variants.length) price = Number(it.price);
      else { errors.push(`Choose a size for ${p.name}.`); continue; }
      if (!(price >= 0) || price > 1e6) { errors.push(`Enter a price for ${p.name}.`); continue; }
      line = { productId: p.id, name: p.name, variant: v ? v.label : str(it.variant, 40), price, qty, hsn: p.hsn || '', rate: rateFor(p, gst.defaultRate), _p: p };
    } else {
      const name = str(it.name, 80);
      const price = Number(it.price);
      if (!name || !(price >= 0) || price > 1e6) { errors.push('Loose items need a name and a price.'); continue; }
      line = { productId: null, name, variant: str(it.variant, 40), price, qty, hsn: '', rate: GST_RATES.includes(Number(it.rate)) ? Number(it.rate) : gst.defaultRate };
    }
    if (!GST_RATES.includes(line.rate)) line.rate = gst.defaultRate;
    line.grossPaise = Math.round(line.price * line.qty * 100);
    lines.push(line);
  }

  const grossPaise = lines.reduce((a, l) => a + l.grossPaise, 0);
  let discPaise = 0;
  const dv = Number(discount && discount.value) || 0;
  if (dv > 0) discPaise = discount.type === 'percent' ? Math.round(grossPaise * Math.min(100, dv) / 100) : Math.round(dv * 100);
  discPaise = Math.min(discPaise, grossPaise);

  // Spread the discount over the lines in proportion, so tax is worked out on
  // what the customer actually pays for each item.
  let left = discPaise;
  lines.forEach((l, i) => {
    const share = i === lines.length - 1 ? left : Math.round(discPaise * (grossPaise ? l.grossPaise / grossPaise : 0));
    left -= share;
    const net = l.grossPaise - share;
    let taxable, tax;
    if (gst.mode === 'off') { taxable = net; tax = 0; }
    else if (gst.mode === 'inclusive') { taxable = Math.round(net * 100 / (100 + l.rate)); tax = net - taxable; }
    else { taxable = net; tax = Math.round(net * l.rate / 100); }
    const cgst = Math.round(tax / 2);
    Object.assign(l, { netPaise: net, taxablePaise: taxable, cgstPaise: cgst, sgstPaise: tax - cgst, totalPaise: taxable + tax });
  });

  const sum = k => lines.reduce((a, l) => a + l[k], 0);
  const beforeRound = sum('totalPaise');
  const totalPaise = Math.round(beforeRound / 100) * 100;
  return {
    errors, gstMode: gst.mode,
    lines,
    gross: rupees(grossPaise), discount: rupees(discPaise),
    taxable: rupees(sum('taxablePaise')), cgst: rupees(sum('cgstPaise')), sgst: rupees(sum('sgstPaise')),
    roundOff: rupees(totalPaise - beforeRound), total: rupees(totalPaise)
  };
}

const publicLine = l => ({
  productId: l.productId, name: l.name, variant: l.variant, price: l.price, qty: l.qty, hsn: l.hsn, rate: l.rate,
  amount: rupees(l.grossPaise), taxable: rupees(l.taxablePaise), cgst: rupees(l.cgstPaise), sgst: rupees(l.sgstPaise), total: rupees(l.totalPaise)
});

function moveStock(productId, branch, delta, reason, billId, userId) {
  const row = one('SELECT qty FROM stock WHERE product_id = ? AND branch = ?', productId, branch);
  if (!row) return false; // stock isn't tracked for this product at this branch
  const balance = round3(row.qty + delta);
  run('UPDATE stock SET qty = ? WHERE product_id = ? AND branch = ?', balance, productId, branch);
  run('INSERT INTO stock_moves(product_id, branch, delta, balance, reason, bill_id, user_id) VALUES (?,?,?,?,?,?,?)', productId, branch, round3(delta), balance, reason, billId, userId);
  return true;
}

function nextBillNo(branch, date) {
  const s = getSettings();
  const prefix = (str(s.bill_prefix, 6).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'VSB');
  const fy = financialYear(date);
  const key = `${branch}:${fy}`;
  run('INSERT INTO bill_counters(key, n) VALUES (?, 0) ON CONFLICT(key) DO NOTHING', key);
  run('UPDATE bill_counters SET n = n + 1 WHERE key = ?', key);
  const n = one('SELECT n FROM bill_counters WHERE key = ?', key).n;
  // GST invoices: at most 16 characters, unique within a financial year.
  return `${prefix}${branch}-${fy}-${String(n).padStart(5, '0')}`;
}

function billOut(b) {
  return b && { ...b, items: JSON.parse(b.items) };
}

// ---------- Routes ----------
const r = express.Router();

// Everything the counter screen needs in one request.
r.get('/catalogue', (req, res) => {
  const branch = branchOf(req.query.branch);
  const s = getSettings();
  const stock = Object.fromEntries(all('SELECT product_id, qty, low_at FROM stock WHERE branch = ?', branch).map(x => [x.product_id, x]));
  const products = all(`SELECT p.*, c.name AS category, c.sort AS csort FROM products p LEFT JOIN categories c ON c.id = p.category_id
                        WHERE p.is_available = 1 ORDER BY c.sort, p.sort, p.id`).map(S.parseProduct).map(p => ({
    id: p.id, name: p.name, category: p.category || 'Other', image: p.image, variants: p.variants,
    weighed: p.variants.some(v => isWeighed(v.label)), hsn: p.hsn || '', rate: rateFor(p, gstSettings(s).defaultRate),
    stock: stock[p.id] ? { qty: stock[p.id].qty, low: stock[p.id].low_at, unit: p.variants[0] ? p.variants[0].label : 'unit' } : null
  }));
  res.json({ products, settings: billingSettings(s) });
});

function billingSettings(s) {
  return {
    business_name: s.business_name, phone: s.phone, gstin: s.gstin, fssai: s.fssai,
    branches: BRANCHES.map(b => ({ id: b, name: s[`branch_${b}_name`] || `Branch ${b}`, address: b === 1 ? s.address : s.address_2 })).filter(b => b.id === 1 || b.address || s.branch_2_name),
    gst: gstSettings(s), receipt_width: s.receipt_width === '58' ? 58 : 80, receipt_footer: s.receipt_footer,
    earn_rupees_per_point: num(s, 'earn_rupees_per_point'), billing_points: s.billing_points === '1'
  };
}

r.post('/quote', (req, res) => {
  const q = priceBill(req.body);
  res.json({ ...q, lines: q.lines.map(publicLine) });
});

r.post('/bills', (req, res) => {
  const branch = branchOf(req.body.branch);
  const q = priceBill(req.body);
  if (q.errors.length) return bad(res, q.errors[0]);
  if (!q.lines.length) return bad(res, 'Add at least one item to the bill.');

  // Payment: cash / upi / card, or split across them.
  const mode = ['cash', 'upi', 'card', 'split'].includes(req.body.payment_mode) ? req.body.payment_mode : 'cash';
  let paid = { cash: 0, upi: 0, card: 0 };
  if (mode === 'split') {
    const p = req.body.payments || {};
    paid = { cash: Math.max(0, Number(p.cash) || 0), upi: Math.max(0, Number(p.upi) || 0), card: Math.max(0, Number(p.card) || 0) };
    const sum = Math.round((paid.cash + paid.upi + paid.card) * 100) / 100;
    if (Math.abs(sum - q.total) > 0.009) return bad(res, `Split payments add up to ₹${sum}, but the bill is ₹${q.total}.`);
  } else paid[mode] = q.total;
  const tendered = mode === 'cash' ? Math.max(q.total, Number(req.body.cash_tendered) || 0) : (mode === 'split' ? paid.cash : 0);

  const mobile = String(req.body.mobile || '').replace(/\D/g, '').slice(-10);
  if (mobile && !/^[6-9]\d{9}$/.test(mobile)) return bad(res, 'Enter a 10-digit mobile number, or leave it blank.');
  const s = getSettings();
  const customer = mobile ? one(`SELECT id, name FROM users WHERE mobile = ?`, mobile) : null;
  const date = istDate();

  const bill = tx(() => {
    const billNo = nextBillNo(branch, date);
    const points = customer && s.billing_points === '1' && num(s, 'earn_rupees_per_point') > 0 ? Math.floor(q.total / num(s, 'earn_rupees_per_point')) : 0;
    const info = run(`INSERT INTO bills(bill_no, branch, bill_date, customer_name, mobile, user_id, items, gross, discount, taxable, cgst, sgst, round_off, total, gst_mode,
        paid_cash, paid_upi, paid_card, cash_tendered, payment_mode, points_awarded, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      billNo, branch, date, str(req.body.customer_name, 80) || (customer ? customer.name : ''), mobile, customer ? customer.id : null,
      JSON.stringify(q.lines.map(publicLine)), q.gross, q.discount, q.taxable, q.cgst, q.sgst, q.roundOff, q.total, q.gstMode,
      paid.cash, paid.upi, paid.card, tendered, mode, points, req.user.id);
    const id = Number(info.lastInsertRowid);
    for (const l of q.lines) if (l.productId) moveStock(l.productId, branch, -stockUnits(l._p, l.variant, l.qty), `Sold on bill ${billNo}`, id, req.user.id);
    if (points) S.addPoints(customer.id, points, `Shop purchase, bill ${billNo}`);
    return one('SELECT * FROM bills WHERE id = ?', id);
  });
  res.json({ ok: true, bill: billOut(bill) });
});

r.get('/bills', (req, res) => {
  const from = isDate(req.query.from) ? req.query.from : istDate();
  const to = isDate(req.query.to) ? req.query.to : from;
  const branch = int(req.query.branch); // 0 = both
  const q = str(req.query.q, 40);
  const where = `bill_date BETWEEN ? AND ? AND (? = 0 OR branch = ?)`;
  const args = [from, to, branch, branch];
  const bills = all(`SELECT * FROM bills WHERE ${where} AND (? = '' OR bill_no LIKE ? OR mobile LIKE ? OR customer_name LIKE ?) ORDER BY id DESC LIMIT 1000`,
    ...args, q, `%${q}%`, `%${q}%`, `%${q}%`).map(billOut);

  const paidRows = all(`SELECT * FROM bills WHERE ${where} AND status = 'paid'`, ...args).map(billOut);
  const sum = (rows, k) => Math.round(rows.reduce((a, b) => a + b[k], 0) * 100) / 100;
  const summary = {
    bills: paidRows.length, voided: one(`SELECT COUNT(*) AS n FROM bills WHERE ${where} AND status = 'void'`, ...args).n,
    gross: sum(paidRows, 'gross'), discount: sum(paidRows, 'discount'), taxable: sum(paidRows, 'taxable'),
    cgst: sum(paidRows, 'cgst'), sgst: sum(paidRows, 'sgst'), roundOff: sum(paidRows, 'round_off'), total: sum(paidRows, 'total'),
    cash: sum(paidRows, 'paid_cash'), upi: sum(paidRows, 'paid_upi'), card: sum(paidRows, 'paid_card')
  };
  const byRate = {}, byItem = {};
  for (const b of paidRows) for (const l of b.items) {
    const g = byRate[l.rate] = byRate[l.rate] || { rate: l.rate, taxable: 0, cgst: 0, sgst: 0, total: 0 };
    g.taxable += l.taxable; g.cgst += l.cgst; g.sgst += l.sgst; g.total += l.total;
    const key = `${l.name}|${l.variant}`;
    const it = byItem[key] = byItem[key] || { name: l.name, variant: l.variant, qty: 0, total: 0 };
    it.qty = round3(it.qty + l.qty); it.total += l.total;
  }
  const r2 = n => Math.round(n * 100) / 100;
  res.json({
    from, to, branch, bills, summary,
    gst: Object.values(byRate).map(g => ({ rate: g.rate, taxable: r2(g.taxable), cgst: r2(g.cgst), sgst: r2(g.sgst), total: r2(g.total) })).sort((a, b) => a.rate - b.rate),
    items: Object.values(byItem).map(i => ({ ...i, total: r2(i.total) })).sort((a, b) => b.total - a.total),
    settings: billingSettings(getSettings())
  });
});

r.get('/bills/:id', (req, res) => {
  const b = one('SELECT * FROM bills WHERE id = ?', int(req.params.id));
  if (!b) return bad(res, 'Bill not found.', 404);
  res.json({ bill: billOut(b), settings: billingSettings(getSettings()) });
});

// Cancelling a bill keeps it on record (marked VOID), puts the stock back and
// takes back any loyalty points it earned.
r.post('/bills/:id/void', (req, res) => {
  const b = one('SELECT * FROM bills WHERE id = ?', int(req.params.id));
  if (!b) return bad(res, 'Bill not found.', 404);
  if (b.status === 'void') return bad(res, 'This bill is already cancelled.');
  const reason = str(req.body.reason, 200);
  if (!reason) return bad(res, 'Give a reason for cancelling the bill.');
  tx(() => {
    run(`UPDATE bills SET status = 'void', void_reason = ?, voided_at = datetime('now') WHERE id = ?`, reason, b.id);
    for (const l of JSON.parse(b.items)) {
      if (!l.productId) continue;
      const p = S.parseProduct(one('SELECT * FROM products WHERE id = ?', l.productId));
      if (p) moveStock(p.id, b.branch, stockUnits(p, l.variant, l.qty), `Bill ${b.bill_no} cancelled`, b.id, req.user.id);
    }
    if (b.points_awarded && b.user_id) S.addPoints(b.user_id, -b.points_awarded, `Bill ${b.bill_no} cancelled`);
  });
  res.json({ ok: true });
});

// ---------- Stock ----------
r.get('/stock', (req, res) => {
  const branch = branchOf(req.query.branch);
  const stock = Object.fromEntries(all('SELECT * FROM stock WHERE branch = ?', branch).map(x => [x.product_id, x]));
  const sold = Object.fromEntries(all(`SELECT product_id, -SUM(delta) AS qty FROM stock_moves WHERE branch = ? AND bill_id IS NOT NULL AND created_at >= datetime('now','-7 days') GROUP BY product_id`, branch).map(x => [x.product_id, x.qty]));
  res.json(all(`SELECT p.*, c.name AS category FROM products p LEFT JOIN categories c ON c.id = p.category_id ORDER BY c.sort, p.sort, p.id`).map(S.parseProduct).map(p => ({
    id: p.id, name: p.name, category: p.category || 'Other', unit: p.variants[0] ? p.variants[0].label : 'unit', available: !!p.is_available,
    tracked: !!stock[p.id], qty: stock[p.id] ? stock[p.id].qty : null, low: stock[p.id] ? stock[p.id].low_at : null, sold7: round3(sold[p.id] || 0)
  })));
});

// action: 'add' (received / baked), 'remove' (wastage, damage), 'set' (counted), 'track', 'untrack'
r.post('/stock/:productId', (req, res) => {
  const branch = branchOf(req.body.branch);
  const p = S.parseProduct(one('SELECT * FROM products WHERE id = ?', int(req.params.productId)));
  if (!p) return bad(res, 'Product not found.', 404);
  const action = req.body.action;
  const qty = round3(Number(req.body.qty));
  const note = str(req.body.note, 120);
  const cur = one('SELECT * FROM stock WHERE product_id = ? AND branch = ?', p.id, branch);
  tx(() => {
    if (action === 'untrack') { run('DELETE FROM stock WHERE product_id = ? AND branch = ?', p.id, branch); return; }
    if (!cur) run('INSERT INTO stock(product_id, branch, qty, low_at) VALUES (?,?,0,0)', p.id, branch);
    if (req.body.low !== undefined && req.body.low !== '') run('UPDATE stock SET low_at = ? WHERE product_id = ? AND branch = ?', Math.max(0, round3(Number(req.body.low) || 0)), p.id, branch);
    if (action === 'track' && !(qty > 0)) return;
    if (!Number.isFinite(qty) || qty < 0 || qty > 1e6) throw Object.assign(new Error('Enter a quantity.'), { user: true });
    const now = cur ? cur.qty : 0;
    if (action === 'add' || action === 'track') moveStock(p.id, branch, qty, note || 'Stock added', null, req.user.id);
    else if (action === 'remove') moveStock(p.id, branch, -qty, note || 'Wastage / removed', null, req.user.id);
    else if (action === 'set') moveStock(p.id, branch, qty - now, note || 'Stock count', null, req.user.id);
    else throw Object.assign(new Error('Unknown stock action.'), { user: true });
  });
  res.json({ ok: true });
});

r.get('/stock/:productId/history', (req, res) => {
  res.json(all(`SELECT m.*, u.name AS by_name FROM stock_moves m LEFT JOIN users u ON u.id = m.user_id
                WHERE m.product_id = ? AND m.branch = ? ORDER BY m.id DESC LIMIT 100`, int(req.params.productId), branchOf(req.query.branch)));
});

// Set the GST rate (and optionally HSN) for every product in a category.
r.post('/gst-by-category', (req, res) => {
  const rate = req.body.rate === '' || req.body.rate === null ? null : Number(req.body.rate);
  if (rate !== null && !GST_RATES.includes(rate)) return bad(res, 'Choose a GST rate of 0, 5, 12, 18 or 28%.');
  const n = run('UPDATE products SET gst_rate = ?, hsn = CASE WHEN ? = \'\' THEN hsn ELSE ? END WHERE category_id = ?',
    rate, str(req.body.hsn, 8), str(req.body.hsn, 8), int(req.body.category_id)).changes;
  res.json({ ok: true, updated: n });
});

r.use((err, req, res, next) => { if (err && err.user) return bad(res, err.message); next(err); });

module.exports = r;
module.exports.priceBill = priceBill;
module.exports._test = { grams, stockUnits, financialYear, istDate };
