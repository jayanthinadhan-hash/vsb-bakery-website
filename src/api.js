'use strict';
const fs = require('fs');
const express = require('express');
const QRCode = require('qrcode');
const { one, all, run, tx, getSettings, num } = require('./db');
const A = require('./auth');
const S = require('./services');
const { studentIdUpload, looksLikeImage } = require('./uploads');

const push = require('./push');
const r = express.Router();
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

// ---------------- Auth ----------------
r.post('/auth/register', A.rateLimit('register', 10, 15 * 60e3), (req, res) => {
  const name = str(req.body.name, 80);
  const mobile = A.normaliseMobile(req.body.mobile);
  const password = String(req.body.password || '');
  const email = str(req.body.email, 120);
  const dob = /^\d{4}-\d{2}-\d{2}$/.test(req.body.dob || '') ? req.body.dob : '';
  const refCode = str(req.body.referralCode, 20).toUpperCase();

  if (name.length < 2) return bad(res, 'Please enter your name.');
  if (!A.validMobile(mobile)) return bad(res, 'Please enter a valid 10-digit mobile number.');
  if (password.length < 8) return bad(res, 'Password must be at least 8 characters.');
  if (one('SELECT 1 FROM users WHERE mobile = ?', mobile)) return bad(res, 'An account with this mobile number already exists. Please log in.');

  const s = getSettings();
  const user = tx(() => {
    let referralCode;
    do referralCode = A.randomCode('VSB'); while (one('SELECT 1 FROM users WHERE referral_code = ?', referralCode));
    const referrer = refCode ? one('SELECT id FROM users WHERE referral_code = ?', refCode) : null;
    const info = run(`INSERT INTO users(name, mobile, email, password_hash, dob, referral_code, referred_by) VALUES (?,?,?,?,?,?,?)`,
      name, mobile, email, A.hashPassword(password), dob, referralCode, referrer ? referrer.id : null);
    const id = Number(info.lastInsertRowid);
    if (referrer) run(`INSERT INTO referrals(referrer_id, referee_id, program) VALUES (?,?, 'loyalty')`, referrer.id, id);
    S.addPoints(id, num(s, 'signup_bonus_points'), 'Welcome bonus');
    return { id };
  });
  A.createSession(res, user.id);
  res.json({ ok: true, invalidReferral: !!refCode && !one('SELECT 1 FROM users WHERE referral_code = ?', refCode) });
});

r.post('/auth/login', A.rateLimit('login', 10, 15 * 60e3), (req, res) => {
  const mobile = A.normaliseMobile(req.body.mobile);
  const u = one('SELECT id, password_hash, role FROM users WHERE mobile = ?', mobile);
  if (!u || !A.verifyPassword(String(req.body.password || ''), u.password_hash)) return bad(res, 'Incorrect mobile number or password.', 401);
  run(`DELETE FROM sessions WHERE user_id = ? AND expires_at < ?`, u.id, new Date().toISOString());
  A.createSession(res, u.id);
  res.json({ ok: true, role: u.role });
});

r.post('/auth/logout', (req, res) => { A.destroySession(req, res); res.json({ ok: true }); });

r.post('/auth/password', A.requireUser, A.rateLimit('pw', 10, 15 * 60e3), (req, res) => {
  const u = one('SELECT password_hash FROM users WHERE id = ?', req.user.id);
  if (!A.verifyPassword(String(req.body.current || ''), u.password_hash)) return bad(res, 'Current password is incorrect.');
  if (String(req.body.next || '').length < 8) return bad(res, 'New password must be at least 8 characters.');
  run('UPDATE users SET password_hash = ? WHERE id = ?', A.hashPassword(String(req.body.next)), req.user.id);
  res.json({ ok: true });
});

// ---------------- Account / loyalty ----------------
r.get('/me', (req, res) => {
  if (!req.user) return res.json({ user: null });
  const u = req.user;
  const s = getSettings();
  const pass = one('SELECT status, member_no, valid_until FROM student_passes WHERE user_id = ?', u.id);
  const orders = all(`SELECT code, total, status, fulfilment, created_at, items FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 50`, u.id)
    .map(o => ({ ...o, items: JSON.parse(o.items), statusLabel: S.STATUS_LABELS[o.status] }));
  const ledger = all('SELECT delta, reason, created_at FROM points_ledger WHERE user_id = ? ORDER BY id DESC LIMIT 50', u.id);
  const referrals = one(`SELECT COUNT(*) AS total, SUM(status = 'rewarded') AS rewarded FROM referrals WHERE referrer_id = ? AND program = 'loyalty'`, u.id);
  const year = new Date().getFullYear();
  res.json({
    user: { name: u.name, mobile: u.mobile, email: u.email, dob: u.dob, role: u.role, points: u.points, referralCode: u.referral_code },
    birthday: { eligible: S.isBirthdayMonth(u.dob) && u.birthday_claimed_year !== year, claimed: u.birthday_claimed_year === year, isMonth: S.isBirthdayMonth(u.dob), points: num(s, 'birthday_bonus_points') },
    rules: {
      earnRupeesPerPoint: num(s, 'earn_rupees_per_point'), pointValue: num(s, 'point_value_rupees'), minRedeem: num(s, 'min_redeem_points'),
      maxRedeemPercent: num(s, 'max_redeem_percent'), referralBonus: num(s, 'referral_bonus_points')
    },
    studentPass: pass || null, orders, ledger, referrals: { total: referrals.total || 0, rewarded: referrals.rewarded || 0 }
  });
});

r.patch('/me', A.requireUser, (req, res) => {
  const name = str(req.body.name, 80) || req.user.name;
  const email = str(req.body.email, 120);
  // Birthday can be set once (prevents gaming birthday rewards).
  let dob = req.user.dob;
  if (!dob && /^\d{4}-\d{2}-\d{2}$/.test(req.body.dob || '')) dob = req.body.dob;
  run('UPDATE users SET name = ?, email = ?, dob = ? WHERE id = ?', name, email, dob, req.user.id);
  res.json({ ok: true });
});

r.post('/me/birthday-claim', A.requireUser, (req, res) => {
  const year = new Date().getFullYear();
  const u = one('SELECT dob, birthday_claimed_year FROM users WHERE id = ?', req.user.id);
  if (!S.isBirthdayMonth(u.dob)) return bad(res, 'Birthday rewards can be claimed during your birthday month.');
  if (u.birthday_claimed_year === year) return bad(res, 'You have already claimed this year\'s birthday reward.');
  const pts = num(getSettings(), 'birthday_bonus_points');
  tx(() => {
    run('UPDATE users SET birthday_claimed_year = ? WHERE id = ?', year, req.user.id);
    S.addPoints(req.user.id, pts, `Birthday reward ${year}`);
  });
  res.json({ ok: true, points: pts });
});

// ---------------- Catalogue (for cart refresh) ----------------
r.get('/products', (_req, res) => {
  const rows = all(`SELECT p.*, c.name AS category FROM products p LEFT JOIN categories c ON c.id = p.category_id ORDER BY p.sort, p.id`).map(S.parseProduct);
  res.json(rows.map(p => ({ id: p.id, name: p.name, image: p.image, category: p.category, variants: p.variants, available: !!p.is_available })));
});

// ---------------- Ordering ----------------
r.post('/quote', (req, res) => {
  res.json(S.computeQuote({ items: req.body.items, user: req.user, couponCode: str(req.body.couponCode, 30), redeemPoints: req.body.redeemPoints, fulfilment: req.body.fulfilment }));
});

function whatsappLink(settings, text) {
  const n = String(settings.whatsapp || '').replace(/\D/g, '');
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

r.post('/orders', A.rateLimit('order', 20, 60 * 60e3), (req, res) => {
  const b = req.body;
  const name = str(b.name, 80);
  const mobile = A.normaliseMobile(b.mobile);
  const fulfilment = b.fulfilment === 'delivery' ? 'delivery' : 'pickup';
  const address = str(b.address, 400);
  const paymentMethod = ['cod', 'pay_at_store', 'upi_on_delivery'].includes(b.paymentMethod) ? b.paymentMethod : (fulfilment === 'pickup' ? 'pay_at_store' : 'cod');

  if (name.length < 2) return bad(res, 'Please enter your name.');
  if (!A.validMobile(mobile)) return bad(res, 'Please enter a valid 10-digit mobile number.');
  if (fulfilment === 'delivery' && address.length < 10) return bad(res, 'Please enter your full delivery address.');

  const quote = S.computeQuote({ items: b.items, user: req.user, couponCode: str(b.couponCode, 30), redeemPoints: b.redeemPoints, fulfilment });
  if (!quote.lines.length) return bad(res, 'Your cart is empty.');
  if (quote.errors.length) return bad(res, quote.errors[0]);

  const s = getSettings();
  const order = tx(() => {
    const code = S.orderCode();
    const info = run(`INSERT INTO orders(code, user_id, customer_name, mobile, fulfilment, address, preferred_time, notes, items, subtotal, delivery_fee,
        student_discount, coupon_code, coupon_discount, points_redeemed, points_discount, total, payment_method)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      code, req.user ? req.user.id : null, name, mobile, fulfilment, fulfilment === 'delivery' ? address : '', str(b.preferredTime, 60), str(b.notes, 500),
      JSON.stringify(quote.lines), quote.subtotal, quote.deliveryFee, quote.studentDiscount, quote.coupon, quote.couponDiscount,
      quote.pointsRedeemed, quote.pointsDiscount, quote.total, paymentMethod);
    const id = Number(info.lastInsertRowid);
    run(`INSERT INTO order_events(order_id, status, note) VALUES (?, 'placed', 'Order received online')`, id);
    if (quote.coupon) run('UPDATE coupons SET used_count = used_count + 1 WHERE code = ?', quote.coupon);
    if (quote.pointsRedeemed) S.addPoints(req.user.id, -quote.pointsRedeemed, `Redeemed on order ${code}`, id);
    return { id, code };
  });

  const lines = quote.lines.map(l => `• ${l.name} (${l.variant}) × ${l.qty} = ₹${l.lineTotal}`).join('\n');
  const msg = `Hello ${s.business_name}! I've placed an order.\n\nOrder: ${order.code}\nName: ${name}\nMobile: ${mobile}\n${fulfilment === 'delivery' ? `Delivery to: ${address}` : 'Store pickup'}${b.preferredTime ? `\nPreferred time: ${str(b.preferredTime, 60)}` : ''}\n\n${lines}\n\nTotal: ₹${quote.total}\n\nPlease confirm my order. Thank you!`;
  res.json({ ok: true, code: order.code, total: quote.total, whatsappUrl: whatsappLink(s, msg) });
  const items = quote.lines.map(l => `${l.name} (${l.variant}) ×${l.qty}`).join(', ');
  push.notifyAdmins({ title: `New order ${order.code} · ₹${quote.total}`, body: `${name} · ${fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}\n${items}`.slice(0, 300), url: '/admin#orders', tag: order.code });
});

r.get('/orders/:code', A.rateLimit('track', 60, 15 * 60e3), (req, res) => {
  const o = one('SELECT * FROM orders WHERE code = ?', str(req.params.code, 20).toUpperCase());
  const mobile = A.normaliseMobile(req.query.mobile);
  const owner = o && req.user && (o.user_id === req.user.id || req.user.role === 'admin');
  if (!o || (!owner && o.mobile !== mobile)) return bad(res, 'We couldn\'t find an order with that number and mobile.', 404);
  const events = all('SELECT status, note, created_at FROM order_events WHERE order_id = ? ORDER BY id', o.id);
  res.json({
    code: o.code, name: o.customer_name, status: o.status, statusLabel: S.STATUS_LABELS[o.status], fulfilment: o.fulfilment,
    items: JSON.parse(o.items), subtotal: o.subtotal, deliveryFee: o.delivery_fee, studentDiscount: o.student_discount,
    couponCode: o.coupon_code, couponDiscount: o.coupon_discount, pointsDiscount: o.points_discount, total: o.total,
    paymentMethod: o.payment_method, paymentStatus: o.payment_status, createdAt: o.created_at,
    events: events.map(e => ({ ...e, label: S.STATUS_LABELS[e.status] }))
  });
});

// ---------------- Enquiries ----------------
r.post('/enquiries', A.rateLimit('enquiry', 8, 60 * 60e3), (req, res) => {
  const name = str(req.body.name, 80);
  const mobile = A.normaliseMobile(req.body.mobile);
  if (name.length < 2) return bad(res, 'Please enter your name.');
  if (!A.validMobile(mobile)) return bad(res, 'Please enter a valid 10-digit mobile number.');
  const type = ['general', 'custom_cake', 'bulk', 'feedback'].includes(req.body.type) ? req.body.type : 'general';
  const details = {};
  for (const k of ['occasion', 'flavour', 'weight', 'date', 'message_on_cake', 'eggless', 'design']) if (req.body[k]) details[k] = str(req.body[k], 300);
  run('INSERT INTO enquiries(name, mobile, email, type, message, details) VALUES (?,?,?,?,?,?)',
    name, mobile, str(req.body.email, 120), type, str(req.body.message, 2000), JSON.stringify(details));
  res.json({ ok: true });
  const kind = { custom_cake: 'Custom cake request', bulk: 'Bulk order enquiry', general: 'New enquiry', feedback: 'New feedback' }[type];
  push.notifyAdmins({ title: `${kind} from ${name}`, body: (type === 'custom_cake' ? [details.occasion, details.flavour, details.weight, details.date].filter(Boolean).join(' · ') : str(req.body.message, 200)) || mobile, url: '/admin#enquiries' });
});

// ---------------- Student Pass ----------------
r.get('/student-pass', A.requireUser, async (req, res) => {
  const p = one('SELECT * FROM student_passes WHERE user_id = ?', req.user.id);
  if (!p) return res.json({ pass: null });
  const out = {
    status: p.status, studentName: p.student_name, institution: p.institution, course: p.course, memberNo: p.member_no,
    validFrom: p.valid_from, validUntil: p.valid_until, referralCode: p.referral_code, adminNote: p.status === 'rejected' ? p.admin_note : '',
    createdAt: p.created_at, expired: p.status === 'approved' && p.valid_until < S.today(),
    discountPercent: num(getSettings(), 'student_discount_percent')
  };
  if (p.status === 'approved') {
    const url = `${req.protocol}://${req.get('host')}/verify/${encodeURIComponent(p.member_no)}`;
    out.verifyUrl = url;
    out.qr = await QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: '#3B2418', light: '#FFFFFF' }, errorCorrectionLevel: 'M' });
    out.referrals = one(`SELECT COUNT(*) AS n FROM referrals WHERE referrer_id = ? AND program = 'student'`, req.user.id).n;
  }
  res.json({ pass: out });
});

r.post('/student-pass', A.requireUser, A.rateLimit('student', 5, 60 * 60e3), (req, res) => {
  studentIdUpload.single('idImage')(req, res, err => {
    const cleanup = () => { if (req.file) fs.unlink(req.file.path, () => {}); };
    if (err) return bad(res, err.message || 'Upload failed.');
    const b = req.body;
    const existing = one('SELECT * FROM student_passes WHERE user_id = ?', req.user.id);
    if (existing && existing.status !== 'rejected') { cleanup(); return bad(res, 'You have already applied for a Student Pass.'); }

    const studentName = str(b.studentName, 80);
    const mobile = A.normaliseMobile(b.mobile || req.user.mobile);
    const institution = str(b.institution, 120);
    const idNumber = str(b.studentIdNumber, 40);
    const dob = /^\d{4}-\d{2}-\d{2}$/.test(b.dob || '') ? b.dob : '';
    if (studentName.length < 2) { cleanup(); return bad(res, 'Please enter the student\'s name.'); }
    if (!A.validMobile(mobile)) { cleanup(); return bad(res, 'Please enter a valid 10-digit mobile number.'); }
    if (institution.length < 3) { cleanup(); return bad(res, 'Please enter your college or school name.'); }
    if (idNumber.length < 2) { cleanup(); return bad(res, 'Please enter your student ID number.'); }
    if (!req.file) return bad(res, 'Please upload a photo of your student ID card.');
    if (!looksLikeImage(req.file.path)) { cleanup(); return bad(res, 'That file doesn\'t look like an image.'); }

    const refBy = str(b.referralCode, 20).toUpperCase();
    tx(() => {
      if (existing) {
        if (existing.id_image) fs.unlink(require('path').join(require('./uploads').PRIVATE_UPLOADS, existing.id_image), () => {});
        run(`UPDATE student_passes SET student_name=?, mobile=?, institution=?, course=?, student_id_number=?, id_image=?, dob=?, status='pending',
             referred_by_code=?, admin_note='', created_at=datetime('now'), decided_at='' WHERE id = ?`,
          studentName, mobile, institution, str(b.course, 80), idNumber, req.file.filename, dob, refBy, existing.id);
      } else {
        run(`INSERT INTO student_passes(user_id, student_name, mobile, institution, course, student_id_number, id_image, dob, referred_by_code)
             VALUES (?,?,?,?,?,?,?,?,?)`, req.user.id, studentName, mobile, institution, str(b.course, 80), idNumber, req.file.filename, dob, refBy);
      }
      if (dob && !req.user.dob) run('UPDATE users SET dob = ? WHERE id = ?', dob, req.user.id);
    });
    res.json({ ok: true });
  });
});

module.exports = r;
