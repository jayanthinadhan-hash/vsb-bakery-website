'use strict';
const fs = require('fs');
const path = require('path');
const express = require('express');
const { one, all, run, tx, getSettings, setSetting, num, DEFAULT_SETTINGS, db, DATA_DIR } = require('./db');
const A = require('./auth');
const S = require('./services');
const sharp = require('sharp');
const { productUpload, looksLikeImage, PRIVATE_UPLOADS, PUBLIC_UPLOADS } = require('./uploads');

const r = express.Router();
r.use(A.requireAdmin);

// ---- Phone notifications (Web Push) ----
const push = require('./push');
r.get('/push', (req, res) => res.json({ publicKey: push.publicKey(), devices: push.count() }));
r.post('/push/subscribe', (req, res) => {
  if (!push.subscribe(req.user.id, req.body.subscription, req.get('user-agent'))) return bad(res, 'This browser did not give a valid notification subscription.');
  res.json({ ok: true, devices: push.count() });
});
r.post('/push/unsubscribe', (req, res) => { push.unsubscribe(req.body.endpoint); res.json({ ok: true, devices: push.count() }); });
r.post('/push/test', async (req, res) => {
  const r2 = await push.notifyAdmins({ title: 'Order alerts are on ✅', body: 'New orders and cake requests will appear here.', url: '/admin' });
  res.json({ ok: true, ...r2 });
});

// Counter billing, bills, GST and stock
r.use('/billing', require('./billing'));

const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const int = (v, d = 0) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? n : d; };
const bool = v => (v === true || v === 1 || v === '1' || v === 'true' || v === 'on') ? 1 : 0;
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const slugify = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'item';

// ---------------- Dashboard / reports ----------------
r.get('/overview', (_req, res) => {
  const sum = where => one(`SELECT COUNT(*) AS orders, COALESCE(SUM(total),0) AS revenue FROM orders WHERE status != 'cancelled' AND ${where}`);
  res.json({
    today: sum(`date(created_at,'localtime') = date('now','localtime')`),
    week: sum(`created_at >= datetime('now','-7 days')`),
    month: sum(`created_at >= datetime('now','-30 days')`),
    allTime: sum('1=1'),
    pendingOrders: one(`SELECT COUNT(*) AS n FROM orders WHERE status IN ('placed','confirmed','baking','ready','out_for_delivery')`).n,
    pendingStudents: one(`SELECT COUNT(*) AS n FROM student_passes WHERE status = 'pending'`).n,
    newEnquiries: one(`SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new'`).n,
    customers: one(`SELECT COUNT(*) AS n FROM users WHERE role = 'customer'`).n,
    activeStudents: one(`SELECT COUNT(*) AS n FROM student_passes WHERE status = 'approved' AND valid_until >= ?`, S.today()).n,
    series: S.revenueSeries(30),
    topProducts: topProducts(30),
    sampleNotice: getSettings().sample_data_notice === '1'
  });
});

function topProducts(days) {
  const counts = {};
  for (const o of all(`SELECT items FROM orders WHERE status != 'cancelled' AND created_at >= datetime('now', ?)`, `-${days} days`)) {
    for (const l of JSON.parse(o.items)) {
      const k = l.name;
      counts[k] = counts[k] || { name: k, qty: 0, revenue: 0 };
      counts[k].qty += l.qty; counts[k].revenue += l.lineTotal;
    }
  }
  return Object.values(counts).sort((a, b) => b.revenue - a.revenue).slice(0, 8);
}

r.get('/reports', (req, res) => {
  const period = ['daily', 'weekly', 'monthly'].includes(req.query.period) ? req.query.period : 'daily';
  const fmt = { daily: '%Y-%m-%d', weekly: '%Y-W%W', monthly: '%Y-%m' }[period];
  const range = { daily: '-30 days', weekly: '-182 days', monthly: '-365 days' }[period];
  const rows = all(`SELECT strftime('${fmt}', created_at, 'localtime') AS period, COUNT(*) AS orders, COALESCE(SUM(total),0) AS revenue,
      COALESCE(SUM(student_discount + coupon_discount + points_discount),0) AS discounts
      FROM orders WHERE status != 'cancelled' AND created_at >= datetime('now', ?) GROUP BY period ORDER BY period`, range);
  res.json({ period, rows, topProducts: topProducts({ daily: 30, weekly: 182, monthly: 365 }[period]) });
});

// ---------------- Categories ----------------
r.get('/categories', (_req, res) => res.json(all(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS products FROM categories c ORDER BY sort, id`)));
r.post('/categories', (req, res) => {
  const name = str(req.body.name, 60);
  if (!name) return bad(res, 'Name is required.');
  const section = ['sweets', 'cakes', 'bread', 'pastries', 'other'].includes(req.body.section) ? req.body.section : 'other';
  let slug = slugify(req.body.slug || name);
  if (one('SELECT 1 FROM categories WHERE slug = ?', slug)) slug += '-' + Date.now().toString(36);
  run('INSERT INTO categories(slug, name, section, description, sort) VALUES (?,?,?,?,?)', slug, name, section, str(req.body.description, 300), int(req.body.sort));
  res.json({ ok: true });
});
r.put('/categories/:id', (req, res) => {
  const section = ['sweets', 'cakes', 'bread', 'pastries', 'other'].includes(req.body.section) ? req.body.section : 'other';
  run('UPDATE categories SET name = ?, section = ?, description = ?, sort = ? WHERE id = ?', str(req.body.name, 60), section, str(req.body.description, 300), int(req.body.sort), int(req.params.id));
  res.json({ ok: true });
});
r.delete('/categories/:id', (req, res) => {
  if (one('SELECT COUNT(*) AS n FROM products WHERE category_id = ?', int(req.params.id)).n) return bad(res, 'Move or delete the products in this category first.');
  run('DELETE FROM categories WHERE id = ?', int(req.params.id));
  res.json({ ok: true });
});

// ---------------- Products ----------------
r.get('/products', (_req, res) => {
  res.json(all(`SELECT p.*, c.name AS category FROM products p LEFT JOIN categories c ON c.id = p.category_id ORDER BY c.sort, p.sort, p.id`).map(S.parseProduct));
});

const GST_RATES = [0, 5, 12, 18, 28];
function productFields(b) {
  let variants = [];
  try { variants = typeof b.variants === 'string' ? JSON.parse(b.variants) : (b.variants || []); } catch { /* ignore */ }
  variants = variants.map(v => ({ label: str(v.label, 40), price: Math.max(0, int(v.price)) })).filter(v => v.label).slice(0, 10);
  return {
    name: str(b.name, 100), category_id: int(b.category_id) || null, description: str(b.description, 600), variants,
    badge: str(b.badge, 30), is_bestseller: bool(b.is_bestseller), is_featured: bool(b.is_featured),
    is_available: bool(b.is_available), is_eggless: bool(b.is_eggless), sort: int(b.sort),
    gst_rate: b.gst_rate === '' || b.gst_rate === undefined || !GST_RATES.includes(Number(b.gst_rate)) ? null : Number(b.gst_rate),
    hsn: str(b.hsn, 8).replace(/\D/g, '')
  };
}

function withImage(req, res, next) {
  productUpload.single('image')(req, res, async err => {
    if (err) return bad(res, err.message);
    if (!req.file) return next();
    if (!looksLikeImage(req.file.path)) { fs.unlink(req.file.path, () => {}); return bad(res, 'That file doesn\'t look like an image.'); }
    // Phone photos are often 3–5 MB. Shrink to at most 1000 px and save as
    // WebP (usually 40–120 KB) so product pages load fast on mobile data.
    const original = req.file.path;
    const filename = require('crypto').randomBytes(12).toString('hex') + '.webp';
    try {
      await sharp(original, { limitInputPixels: 50e6 }).rotate()
        .resize({ width: 1000, height: 1000, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 }).toFile(path.join(PUBLIC_UPLOADS, filename));
    } catch {
      fs.unlink(original, () => {});
      return bad(res, 'That image couldn\'t be read. Please try a different photo.');
    }
    fs.unlink(original, () => {});
    req.file.filename = filename;
    req.file.path = path.join(PUBLIC_UPLOADS, filename);
    next();
  });
}
function removeOldUpload(imagePath) {
  if (imagePath && imagePath.startsWith('/uploads/')) fs.unlink(path.join(PUBLIC_UPLOADS, path.basename(imagePath)), () => {});
}

r.post('/products', withImage, (req, res) => {
  const f = productFields(req.body);
  if (!f.name) return bad(res, 'Product name is required.');
  let slug = slugify(f.name);
  if (one('SELECT 1 FROM products WHERE slug = ?', slug)) slug += '-' + Date.now().toString(36);
  const image = req.file ? `/uploads/${req.file.filename}` : str(req.body.image_url, 300);
  run(`INSERT INTO products(slug, name, category_id, description, variants, image, badge, is_bestseller, is_featured, is_available, is_eggless, sort, gst_rate, hsn)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, slug, f.name, f.category_id, f.description, JSON.stringify(f.variants), image, f.badge,
    f.is_bestseller, f.is_featured, f.is_available, f.is_eggless, f.sort, f.gst_rate, f.hsn);
  res.json({ ok: true });
});

r.put('/products/:id', withImage, (req, res) => {
  const id = int(req.params.id);
  const cur = one('SELECT * FROM products WHERE id = ?', id);
  if (!cur) return bad(res, 'Product not found.', 404);
  const f = productFields(req.body);
  if (!f.name) return bad(res, 'Product name is required.');
  let image = cur.image;
  if (req.file) { removeOldUpload(cur.image); image = `/uploads/${req.file.filename}`; }
  run(`UPDATE products SET name=?, category_id=?, description=?, variants=?, image=?, badge=?, is_bestseller=?, is_featured=?, is_available=?, is_eggless=?, sort=?, gst_rate=?, hsn=? WHERE id=?`,
    f.name, f.category_id, f.description, JSON.stringify(f.variants), image, f.badge, f.is_bestseller, f.is_featured, f.is_available, f.is_eggless, f.sort, f.gst_rate, f.hsn, id);
  res.json({ ok: true });
});

r.patch('/products/:id/availability', (req, res) => {
  run('UPDATE products SET is_available = ? WHERE id = ?', bool(req.body.is_available), int(req.params.id));
  res.json({ ok: true });
});

r.delete('/products/:id', (req, res) => {
  const cur = one('SELECT image FROM products WHERE id = ?', int(req.params.id));
  if (cur) removeOldUpload(cur.image);
  run('DELETE FROM products WHERE id = ?', int(req.params.id));
  res.json({ ok: true });
});

// ---------------- Orders ----------------
r.get('/orders', (req, res) => {
  const status = str(req.query.status, 30);
  const q = `%${str(req.query.q, 60)}%`;
  const rows = all(`SELECT * FROM orders WHERE (? = '' OR status = ? OR (? = 'active' AND status NOT IN ('completed','cancelled')))
                    AND (code LIKE ? OR customer_name LIKE ? OR mobile LIKE ?) ORDER BY id DESC LIMIT 300`,
    status, status, status, q, q, q);
  res.json(rows.map(o => ({ ...o, items: JSON.parse(o.items), statusLabel: S.STATUS_LABELS[o.status] })));
});

r.patch('/orders/:id', (req, res) => {
  const id = int(req.params.id);
  const order = one('SELECT * FROM orders WHERE id = ?', id);
  if (!order) return bad(res, 'Order not found.', 404);
  const status = req.body.status;
  const paymentStatus = ['unpaid', 'paid', 'refunded'].includes(req.body.payment_status) ? req.body.payment_status : order.payment_status;
  if (status && !S.ORDER_STATUSES.includes(status)) return bad(res, 'Unknown status.');
  if (order.status === 'cancelled' && status && status !== 'cancelled') return bad(res, 'A cancelled order cannot be reopened. Please create a new order.');
  tx(() => {
    if (status && status !== order.status) {
      S.onOrderStatusChange(order, status);
      run(`INSERT INTO order_events(order_id, status, note) VALUES (?,?,?)`, id, status, str(req.body.note, 200));
    }
    run(`UPDATE orders SET status = ?, payment_status = ?, updated_at = datetime('now') WHERE id = ?`, status || order.status, paymentStatus, id);
  });
  res.json({ ok: true });
});

// ---------------- Customers & loyalty ----------------
r.get('/customers', (req, res) => {
  const q = `%${str(req.query.q, 60)}%`;
  res.json(all(`SELECT u.id, u.name, u.mobile, u.email, u.dob, u.points, u.referral_code, u.role, u.created_at,
      (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id AND o.status != 'cancelled') AS orders,
      (SELECT COALESCE(SUM(total),0) FROM orders o WHERE o.user_id = u.id AND o.status != 'cancelled') AS spent,
      (SELECT COUNT(*) FROM referrals rf WHERE rf.referrer_id = u.id) AS referrals,
      (SELECT status FROM student_passes sp WHERE sp.user_id = u.id) AS student_status
      FROM users u WHERE u.name LIKE ? OR u.mobile LIKE ? ORDER BY u.id DESC LIMIT 500`, q, q));
});

r.get('/customers/:id', (req, res) => {
  const id = int(req.params.id);
  const u = one('SELECT id, name, mobile, email, dob, points, referral_code, role, created_at FROM users WHERE id = ?', id);
  if (!u) return bad(res, 'Customer not found.', 404);
  res.json({
    ...u,
    ledger: all('SELECT delta, reason, created_at FROM points_ledger WHERE user_id = ? ORDER BY id DESC LIMIT 100', id),
    orders: all('SELECT code, total, status, created_at FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 50', id)
  });
});

r.post('/customers/:id/points', (req, res) => {
  const delta = int(req.body.delta);
  const reason = str(req.body.reason, 120) || 'Manual adjustment by admin';
  if (!delta) return bad(res, 'Enter a non-zero number of points.');
  tx(() => S.addPoints(int(req.params.id), delta, reason));
  res.json({ ok: true });
});

r.get('/referrals', (_req, res) => {
  res.json(all(`SELECT rf.*, a.name AS referrer_name, a.mobile AS referrer_mobile, b.name AS referee_name, b.mobile AS referee_mobile
                FROM referrals rf JOIN users a ON a.id = rf.referrer_id JOIN users b ON b.id = rf.referee_id ORDER BY rf.id DESC LIMIT 500`));
});

r.post('/referrals/:id/reward', (req, res) => {
  const ref = one(`SELECT * FROM referrals WHERE id = ?`, int(req.params.id));
  if (!ref || ref.status !== 'pending') return bad(res, 'Referral is not pending.');
  const bonus = num(getSettings(), ref.program === 'student' ? 'student_referral_points' : 'referral_bonus_points');
  tx(() => {
    S.addPoints(ref.referrer_id, bonus, 'Referral reward (approved by admin)');
    if (ref.program === 'loyalty') S.addPoints(ref.referee_id, bonus, 'Referral welcome reward');
    run(`UPDATE referrals SET status = 'rewarded', rewarded_at = datetime('now') WHERE id = ?`, ref.id);
  });
  res.json({ ok: true });
});

// ---------------- Student passes ----------------
r.get('/students', (req, res) => {
  const status = str(req.query.status, 20);
  res.json(all(`SELECT sp.*, u.name AS account_name, u.mobile AS account_mobile FROM student_passes sp JOIN users u ON u.id = sp.user_id
                WHERE (? = '' OR sp.status = ?) ORDER BY (sp.status = 'pending') DESC, sp.id DESC LIMIT 500`, status, status));
});

r.get('/students/:id/id-image', (req, res) => {
  const p = one('SELECT id_image FROM student_passes WHERE id = ?', int(req.params.id));
  if (!p || !p.id_image) return res.status(404).end();
  res.setHeader('Cache-Control', 'private, no-store');
  res.sendFile(path.join(PRIVATE_UPLOADS, path.basename(p.id_image)));
});

r.post('/students/:id/decision', (req, res) => {
  const p = one('SELECT * FROM student_passes WHERE id = ?', int(req.params.id));
  if (!p) return bad(res, 'Application not found.', 404);
  const decision = req.body.decision;
  const s = getSettings();
  if (decision === 'approve') {
    tx(() => {
      let memberNo = p.member_no;
      if (!memberNo) {
        const year = new Date().getFullYear();
        const seq = one(`SELECT COUNT(*) AS n FROM student_passes WHERE member_no LIKE ?`, `VSB-SP-${year}-%`).n + 1;
        memberNo = `VSB-SP-${year}-${String(seq).padStart(4, '0')}`;
        while (one('SELECT 1 FROM student_passes WHERE member_no = ?', memberNo)) memberNo = `VSB-SP-${year}-${A.randomCode('', 5)}`;
      }
      let refCode = p.referral_code;
      if (!refCode) do refCode = A.randomCode('STU'); while (one('SELECT 1 FROM student_passes WHERE referral_code = ?', refCode));
      const from = new Date();
      const until = new Date(from); until.setMonth(until.getMonth() + Math.max(1, num(s, 'student_validity_months')));
      run(`UPDATE student_passes SET status='approved', member_no=?, referral_code=?, valid_from=?, valid_until=?, admin_note=?, decided_at=datetime('now') WHERE id=?`,
        memberNo, refCode, from.toISOString().slice(0, 10), until.toISOString().slice(0, 10), str(req.body.note, 200), p.id);

      // Student referral: credit the referring student once the new member is approved.
      if (p.referred_by_code) {
        const referrer = one(`SELECT user_id FROM student_passes WHERE referral_code = ? AND status = 'approved'`, p.referred_by_code);
        if (referrer && referrer.user_id !== p.user_id && !one(`SELECT 1 FROM referrals WHERE referee_id = ? AND program = 'student'`, p.user_id)) {
          run(`INSERT INTO referrals(referrer_id, referee_id, program, status, rewarded_at) VALUES (?,?, 'student', 'rewarded', datetime('now'))`, referrer.user_id, p.user_id);
          S.addPoints(referrer.user_id, num(s, 'student_referral_points'), 'Student Pass referral reward');
        }
      }
    });
  } else if (decision === 'reject') {
    run(`UPDATE student_passes SET status='rejected', admin_note=?, decided_at=datetime('now') WHERE id=?`, str(req.body.note, 200) || 'Please re-apply with a clear photo of a valid student ID.', p.id);
  } else if (decision === 'revoke') {
    run(`UPDATE student_passes SET status='revoked', admin_note=?, decided_at=datetime('now') WHERE id=?`, str(req.body.note, 200), p.id);
  } else if (decision === 'renew') {
    const base = p.valid_until && p.valid_until > S.today() ? new Date(p.valid_until) : new Date();
    base.setMonth(base.getMonth() + Math.max(1, num(s, 'student_validity_months')));
    run(`UPDATE student_passes SET status='approved', valid_until=?, decided_at=datetime('now') WHERE id=? AND member_no IS NOT NULL`, base.toISOString().slice(0, 10), p.id);
  } else return bad(res, 'Unknown decision.');
  res.json({ ok: true });
});

// ---------------- Offers ----------------
const OFFER_TYPES = ['festival', 'birthday', 'student', 'combo', 'weekly', 'limited', 'referral'];
r.get('/offers', (_req, res) => res.json(all('SELECT * FROM offers ORDER BY sort, id')));
function offerFields(b) {
  return [str(b.title, 100), str(b.description, 600), OFFER_TYPES.includes(b.type) ? b.type : 'weekly', str(b.coupon_code, 30).toUpperCase(),
    /^\d{4}-\d{2}-\d{2}$/.test(b.valid_until || '') ? b.valid_until : '', bool(b.active), bool(b.show_on_home), int(b.sort)];
}
r.post('/offers', (req, res) => {
  const f = offerFields(req.body);
  if (!f[0]) return bad(res, 'Title is required.');
  run('INSERT INTO offers(title, description, type, coupon_code, valid_until, active, show_on_home, sort) VALUES (?,?,?,?,?,?,?,?)', ...f);
  res.json({ ok: true });
});
r.put('/offers/:id', (req, res) => {
  const f = offerFields(req.body);
  if (!f[0]) return bad(res, 'Title is required.');
  run('UPDATE offers SET title=?, description=?, type=?, coupon_code=?, valid_until=?, active=?, show_on_home=?, sort=? WHERE id=?', ...f, int(req.params.id));
  res.json({ ok: true });
});
r.delete('/offers/:id', (req, res) => { run('DELETE FROM offers WHERE id = ?', int(req.params.id)); res.json({ ok: true }); });

// ---------------- Coupons ----------------
r.get('/coupons', (_req, res) => res.json(all('SELECT * FROM coupons ORDER BY id DESC')));
function couponFields(b) {
  return {
    code: str(b.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, ''), type: b.type === 'flat' ? 'flat' : 'percent', value: Math.max(0, int(b.value)),
    min_order: Math.max(0, int(b.min_order)), max_discount: Math.max(0, int(b.max_discount)),
    expires_at: /^\d{4}-\d{2}-\d{2}$/.test(b.expires_at || '') ? b.expires_at : '', usage_limit: Math.max(0, int(b.usage_limit)),
    student_only: bool(b.student_only), active: bool(b.active)
  };
}
r.post('/coupons', (req, res) => {
  const c = couponFields(req.body);
  if (c.code.length < 3) return bad(res, 'Coupon code must be at least 3 letters/numbers.');
  if (!c.value || (c.type === 'percent' && c.value > 100)) return bad(res, 'Enter a valid discount value.');
  if (one('SELECT 1 FROM coupons WHERE code = ?', c.code)) return bad(res, 'That coupon code already exists.');
  run('INSERT INTO coupons(code, type, value, min_order, max_discount, expires_at, usage_limit, student_only, active) VALUES (?,?,?,?,?,?,?,?,?)',
    c.code, c.type, c.value, c.min_order, c.max_discount, c.expires_at, c.usage_limit, c.student_only, c.active);
  res.json({ ok: true });
});
r.put('/coupons/:id', (req, res) => {
  const c = couponFields(req.body);
  if (!c.value || (c.type === 'percent' && c.value > 100)) return bad(res, 'Enter a valid discount value.');
  run('UPDATE coupons SET type=?, value=?, min_order=?, max_discount=?, expires_at=?, usage_limit=?, student_only=?, active=? WHERE id=?',
    c.type, c.value, c.min_order, c.max_discount, c.expires_at, c.usage_limit, c.student_only, c.active, int(req.params.id));
  res.json({ ok: true });
});
r.delete('/coupons/:id', (req, res) => { run('DELETE FROM coupons WHERE id = ?', int(req.params.id)); res.json({ ok: true }); });

// ---------------- Enquiries ----------------
r.get('/enquiries', (_req, res) => res.json(all('SELECT * FROM enquiries ORDER BY id DESC LIMIT 500').map(e => ({ ...e, details: JSON.parse(e.details || '{}') }))));
r.patch('/enquiries/:id', (req, res) => {
  const status = ['new', 'in_progress', 'closed'].includes(req.body.status) ? req.body.status : 'new';
  run('UPDATE enquiries SET status = ? WHERE id = ?', status, int(req.params.id));
  res.json({ ok: true });
});

// ---------------- Settings ----------------
r.get('/settings', (_req, res) => res.json(getSettings()));
r.put('/settings', (req, res) => {
  tx(() => {
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (!(key in req.body)) continue;
      let v = String(req.body[key] ?? '').slice(0, 5000);
      if (key === 'testimonials') {
        try {
          const arr = JSON.parse(v);
          v = JSON.stringify((Array.isArray(arr) ? arr : []).map(t => ({ name: str(t.name, 60), text: str(t.text, 400), rating: Math.min(5, Math.max(1, int(t.rating, 5))) })).filter(t => t.name && t.text).slice(0, 12));
        } catch { v = '[]'; }
      }
      if (key === 'map_embed_url' && v && !/^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/.test(v)) v = '';
      if (['instagram', 'facebook', 'map_link', 'map_link_2'].includes(key) && v && !/^https:\/\//.test(v)) v = '';
      setSetting(key, v);
    }
  });
  res.json({ ok: true });
});

// ---------------- Admin users / password ----------------
r.post('/admins', (req, res) => {
  const mobile = A.normaliseMobile(req.body.mobile);
  const u = one('SELECT id FROM users WHERE mobile = ?', mobile);
  if (!u) return bad(res, 'No account with that mobile. Ask them to register first.');
  run(`UPDATE users SET role = 'admin' WHERE id = ?`, u.id);
  res.json({ ok: true });
});

// ---------------- Backup ----------------
r.get('/backup', (_req, res) => {
  const file = path.join(DATA_DIR, `backup-download-${Date.now()}.sqlite`);
  db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  res.download(file, `vsb-backup-${new Date().toISOString().slice(0, 10)}.sqlite`, () => fs.unlink(file, () => {}));
});

module.exports = r;
