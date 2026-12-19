'use strict';
// Business rules: pricing, discounts, loyalty points, referrals, student pass.
const { one, all, run, getSettings, num } = require('./db');

const ORDER_STATUSES = ['placed', 'confirmed', 'baking', 'ready', 'out_for_delivery', 'completed', 'cancelled'];
const STATUS_LABELS = {
  placed: 'Order placed', confirmed: 'Confirmed', baking: 'Being prepared', ready: 'Ready for pickup',
  out_for_delivery: 'Out for delivery', completed: 'Completed', cancelled: 'Cancelled'
};

const today = () => new Date().toISOString().slice(0, 10);

function parseProduct(p) {
  if (!p) return p;
  let variants = [];
  try { variants = JSON.parse(p.variants || '[]'); } catch { /* ignore */ }
  const prices = variants.map(v => v.price);
  return { ...p, variants, price_from: prices.length ? Math.min(...prices) : 0 };
}

function activeStudentPass(userId) {
  if (!userId) return null;
  const pass = one(`SELECT * FROM student_passes WHERE user_id = ?`, userId);
  if (pass && pass.status === 'approved' && pass.valid_until >= today()) return pass;
  return null;
}

function addPoints(userId, delta, reason, orderId = null) {
  if (!delta) return;
  run('UPDATE users SET points = MAX(0, points + ?) WHERE id = ?', delta, userId);
  run('INSERT INTO points_ledger(user_id, delta, reason, order_id) VALUES (?,?,?,?)', userId, delta, reason, orderId);
}

function findCoupon(code) {
  if (!code) return null;
  return one('SELECT * FROM coupons WHERE code = ? COLLATE NOCASE', String(code).trim());
}

/**
 * Server-side price calculation. The client never decides a price.
 * items: [{ productId, variant, qty }]
 */
function computeQuote({ items, user, couponCode, redeemPoints, fulfilment }) {
  const s = getSettings();
  const errors = [];
  const notes = [];
  const lines = [];

  for (const it of Array.isArray(items) ? items.slice(0, 60) : []) {
    const p = parseProduct(one('SELECT * FROM products WHERE id = ?', Number(it.productId)));
    if (!p) { errors.push('An item in your cart is no longer available.'); continue; }
    if (!p.is_available) { errors.push(`${p.name} is currently unavailable.`); continue; }
    const v = p.variants.find(x => x.label === it.variant) || (p.variants.length === 1 ? p.variants[0] : null);
    if (!v) { errors.push(`Please choose a size for ${p.name}.`); continue; }
    const qty = Math.max(1, Math.min(50, Math.floor(Number(it.qty) || 1)));
    lines.push({ productId: p.id, name: p.name, variant: v.label, price: v.price, qty, lineTotal: v.price * qty, image: p.image });
  }

  const subtotal = lines.reduce((a, l) => a + l.lineTotal, 0);

  // Student Pass discount
  let studentDiscount = 0;
  const pass = activeStudentPass(user && user.id);
  if (pass && subtotal > 0) {
    studentDiscount = Math.round(subtotal * num(s, 'student_discount_percent') / 100);
    if (studentDiscount) notes.push(`Student Pass discount (${num(s, 'student_discount_percent')}%) applied.`);
  }

  // Coupon
  let couponDiscount = 0;
  let appliedCoupon = '';
  if (couponCode) {
    const c = findCoupon(couponCode);
    const base = subtotal - studentDiscount;
    if (!c || !c.active) errors.push('That coupon code is not valid.');
    else if (c.expires_at && c.expires_at < today()) errors.push('That coupon has expired.');
    else if (c.usage_limit && c.used_count >= c.usage_limit) errors.push('That coupon has reached its usage limit.');
    else if (c.student_only && !pass) errors.push('That coupon is for VSB Student Pass members only.');
    else if (base < c.min_order) errors.push(`Add ₹${c.min_order - base} more to use coupon ${c.code}.`);
    else {
      couponDiscount = c.type === 'percent' ? Math.round(base * c.value / 100) : c.value;
      if (c.max_discount) couponDiscount = Math.min(couponDiscount, c.max_discount);
      couponDiscount = Math.min(couponDiscount, base);
      appliedCoupon = c.code;
      notes.push(`Coupon ${c.code} applied.`);
    }
  }

  // Loyalty points redemption
  let pointsRedeemed = 0;
  let pointsDiscount = 0;
  const want = Math.floor(Number(redeemPoints) || 0);
  if (want > 0) {
    if (!user) errors.push('Log in to redeem reward points.');
    else {
      const minPts = num(s, 'min_redeem_points');
      const value = Math.max(0.01, num(s, 'point_value_rupees'));
      const available = one('SELECT points FROM users WHERE id = ?', user.id).points;
      const base = subtotal - studentDiscount - couponDiscount;
      const capRupees = Math.floor(base * num(s, 'max_redeem_percent') / 100);
      const pts = Math.min(want, available, Math.floor(capRupees / value));
      if (available < minPts) errors.push(`You need at least ${minPts} points to redeem.`);
      else if (pts > 0) {
        pointsRedeemed = pts;
        pointsDiscount = Math.floor(pts * value);
        if (pts < want) notes.push(`Up to ${num(s, 'max_redeem_percent')}% of an order can be paid with points.`);
      }
    }
  }

  // Delivery
  let deliveryFee = 0;
  if (fulfilment === 'delivery') {
    if (s.delivery_enabled !== '1') errors.push('Delivery is not available right now. Please choose store pickup.');
    else {
      deliveryFee = num(s, 'delivery_fee');
      const freeAbove = num(s, 'free_delivery_above');
      if (freeAbove && subtotal >= freeAbove) deliveryFee = 0;
    }
  }

  const minOrder = num(s, 'min_order');
  if (lines.length && minOrder && subtotal < minOrder) errors.push(`Minimum order value is ₹${minOrder}.`);

  const total = Math.max(0, subtotal - studentDiscount - couponDiscount - pointsDiscount + deliveryFee);
  const earnRate = num(s, 'earn_rupees_per_point');
  return {
    lines, subtotal, studentDiscount, couponDiscount, coupon: appliedCoupon, pointsRedeemed, pointsDiscount,
    deliveryFee, total, errors, notes, studentPass: !!pass,
    pointsToEarn: user && earnRate > 0 ? Math.floor(total / earnRate) : 0
  };
}

function orderCode() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  for (;;) {
    const code = `VSB${ymd}${Math.floor(1000 + Math.random() * 9000)}`;
    if (!one('SELECT 1 FROM orders WHERE code = ?', code)) return code;
  }
}

// Called inside a transaction whenever an admin changes order status.
function onOrderStatusChange(order, newStatus) {
  const s = getSettings();
  if (!order.user_id) return;

  if (newStatus === 'completed' && !order.points_awarded) {
    const rate = num(s, 'earn_rupees_per_point');
    const pts = rate > 0 ? Math.floor(order.total / rate) : 0;
    if (pts) addPoints(order.user_id, pts, `Earned on order ${order.code}`, order.id);
    run('UPDATE orders SET points_awarded = ? WHERE id = ?', pts || -1, order.id); // -1 = processed, zero points

    // Referral reward on the referee's first completed order
    const ref = one(`SELECT * FROM referrals WHERE referee_id = ? AND program = 'loyalty' AND status = 'pending'`, order.user_id);
    if (ref) {
      const bonus = num(s, 'referral_bonus_points');
      addPoints(ref.referrer_id, bonus, 'Referral reward: your friend completed their first order');
      addPoints(ref.referee_id, bonus, 'Referral welcome reward');
      run(`UPDATE referrals SET status = 'rewarded', rewarded_at = datetime('now') WHERE id = ?`, ref.id);
    }
  }

  if (newStatus === 'cancelled' && order.status !== 'cancelled') {
    if (order.points_redeemed > 0) addPoints(order.user_id, order.points_redeemed, `Points returned: order ${order.code} cancelled`, order.id);
    if (order.points_awarded > 0) {
      addPoints(order.user_id, -order.points_awarded, `Points reversed: order ${order.code} cancelled`, order.id);
      run('UPDATE orders SET points_awarded = 0 WHERE id = ?', order.id);
    }
  }
}

function isBirthdayMonth(dob) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return false;
  return Number(dob.slice(5, 7)) === new Date().getMonth() + 1;
}

function revenueSeries(days) {
  return all(`SELECT date(created_at, 'localtime') AS day, COUNT(*) AS orders, COALESCE(SUM(total),0) AS revenue
              FROM orders WHERE status != 'cancelled' AND created_at >= datetime('now', ?)
              GROUP BY day ORDER BY day`, `-${days} days`);
}

module.exports = { ORDER_STATUSES, STATUS_LABELS, parseProduct, activeStudentPass, addPoints, computeQuote, orderCode, onOrderStatusChange, isBirthdayMonth, revenueSeries, findCoupon, today };
