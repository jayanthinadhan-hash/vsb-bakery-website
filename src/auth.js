'use strict';
const crypto = require('crypto');
const { one, run } = require('./db');

const COOKIE = 'vsb_sid';
const SESSION_DAYS = 30;
const SECURE_COOKIES = process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== '1';

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}
function verifyPassword(pw, stored) {
  const [alg, saltHex, hashHex] = String(stored).split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(pw, Buffer.from(saltHex, 'hex'), expected.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(expected, actual);
}

function parseCookies(header = '') {
  const out = {};
  header.split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  run('INSERT INTO sessions(token, user_id, expires_at) VALUES (?,?,?)', sha(token), userId, expires.toISOString());
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Expires=${expires.toUTCString()}${SECURE_COOKIES ? '; Secure' : ''}`);
}
function destroySession(req, res) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (token) run('DELETE FROM sessions WHERE token = ?', sha(token));
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}
const sha = t => crypto.createHash('sha256').update(t).digest('hex');

// Attaches req.user (or null) on every request.
function loadUser(req, _res, next) {
  req.user = null;
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (token) {
    const row = one(`SELECT u.id, u.name, u.mobile, u.email, u.role, u.dob, u.points, u.referral_code, u.birthday_claimed_year, s.expires_at
                     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`, sha(token));
    if (row && new Date(row.expires_at) > new Date()) req.user = row;
  }
  next();
}

function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please log in to continue.' });
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
  next();
}

// CSRF defence for cookie-authenticated APIs: state-changing requests must come
// from our own origin (checked via Origin/Referer) and SameSite=Lax cookies.
function sameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin || req.headers.referer;
  if (!origin) return next(); // non-browser clients (no cookies sent cross-site anyway)
  try {
    if (new URL(origin).host === req.headers.host) return next();
  } catch { /* fallthrough */ }
  res.status(403).json({ error: 'Cross-origin request blocked.' });
}

// Small in-memory rate limiter (per IP + key).
const buckets = new Map();
function rateLimit(key, max, windowMs) {
  return (req, res, next) => {
    const id = `${key}:${req.ip}`;
    const now = Date.now();
    const b = buckets.get(id) || { n: 0, reset: now + windowMs };
    if (now > b.reset) { b.n = 0; b.reset = now + windowMs; }
    b.n++;
    buckets.set(id, b);
    if (b.n > max) return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
    next();
  };
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k); }, 60e3).unref();

function randomCode(prefix, len = 6) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  const bytes = crypto.randomBytes(len);
  for (let i = 0; i < len; i++) s += alphabet[bytes[i] % alphabet.length];
  return prefix + s;
}

function normaliseMobile(m) {
  const digits = String(m || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}
const validMobile = m => /^[6-9]\d{9}$/.test(m);

module.exports = { hashPassword, verifyPassword, createSession, destroySession, loadUser, requireUser, requireAdmin, sameOrigin, rateLimit, randomCode, normaliseMobile, validMobile };
