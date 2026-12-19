'use strict';
process.removeAllListeners('warning'); // silence node:sqlite experimental warning
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const compression = require('compression');

const { one, run, db, DATA_DIR, getSettings } = require('./src/db');
const A = require('./src/auth');
const R = require('./src/render');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false);
app.disable('x-powered-by');

// ---- Security headers ----
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: blob:",
    "frame-src https://www.google.com https://maps.google.com",
    "connect-src 'self'",
    "form-action 'self'",
    "base-uri 'self'",
    "frame-ancestors 'self'"
  ].join('; '));
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  next();
});

app.get('/healthz', (_req, res) => { one('SELECT 1 AS ok'); res.type('text/plain').send('ok'); });
// Compress pages, CSS, JS, SVG and JSON (often 70–85% smaller on mobile data).
app.use(compression({ threshold: 1024 }));
// Static files. Versioned CSS/JS (?v=…), fonts and uploaded photos never change
// at the same address, so phones may keep them for a year. Other files: 7 days.
const YEAR = 'public, max-age=31536000, immutable';
const staticFiles = express.static(path.join(__dirname, 'public'), { index: false, cacheControl: false });
app.use((req, res, next) => {
  const long = req.query.v || req.path.startsWith('/fonts/');
  const fresh = req.path === '/sw.js' || req.path.endsWith('.webmanifest');
  res.setHeader('Cache-Control', long ? YEAR : (fresh || process.env.NODE_ENV !== 'production' ? 'no-cache' : 'public, max-age=604800'));
  staticFiles(req, res, err => { res.removeHeader('Cache-Control'); next(err); });
});
app.use('/uploads', express.static(require('./src/uploads').PUBLIC_UPLOADS, { index: false, dotfiles: 'deny', cacheControl: false, setHeaders: res => res.setHeader('Cache-Control', YEAR) }));
app.use(express.json({ limit: '200kb' }));
app.use(express.urlencoded({ extended: false, limit: '200kb' }));
app.use(A.loadUser);
app.use('/api', A.sameOrigin);
app.use('/api', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });

app.use('/api/admin', require('./src/admin-api'));
app.use('/api', require('./src/api'));
app.use('/', require('./src/pages'));

app.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /checkout\nDisallow: /account\nSitemap: ${req.protocol}://${req.get('host')}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  const pages = ['/', '/about', '/products', '/sweets', '/cakes', '/bread', '/pastries', '/offers', '/student-pass', '/rewards', '/contact'];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(p => `<url><loc>${base}${p}</loc></url>`).join('')}</urlset>`);
});

// ---- 404 & errors ----
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use((req, res) => {
  res.status(404).send(R.layout({
    settings: getSettings(), user: req.user, req, title: 'Page not found', noindex: true,
    body: `<section class="section"><div class="container narrow center"><span class="eyebrow">404</span><h1>This page has been <em>eaten</em></h1><p class="lead">We couldn't find what you were looking for.</p><a class="btn btn-primary" href="/">Back to home</a></div></section>`
  }));
});
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  console.error(err);
  if (req.path.startsWith('/api')) return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  res.status(500).send('Something went wrong. Please try again.');
});

// ---- First admin account ----
function ensureAdmin() {
  if (one(`SELECT 1 FROM users WHERE role = 'admin'`)) return;
  const mobile = A.normaliseMobile(process.env.ADMIN_MOBILE || '9000000000');
  const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
  const existing = one('SELECT id FROM users WHERE mobile = ?', mobile);
  if (existing) run(`UPDATE users SET role = 'admin', password_hash = ? WHERE id = ?`, A.hashPassword(password), existing.id);
  else run(`INSERT INTO users(name, mobile, password_hash, role, referral_code) VALUES ('VSB Admin', ?, ?, 'admin', ?)`, mobile, A.hashPassword(password), A.randomCode('VSB'));
  if (!process.env.ADMIN_PASSWORD) {
    const file = path.join(DATA_DIR, 'initial-admin.txt');
    fs.writeFileSync(file, `Admin login\nMobile: ${mobile}\nPassword: ${password}\nChange this password after first login and delete this file.\n`, { mode: 0o600 });
    console.log(`\n  Admin account created. Mobile: ${mobile}  Password: ${password}\n  (also saved to ${file})\n`);
  } else console.log(`  Admin account created for mobile ${mobile}.`);
}
ensureAdmin();

// ---- Daily automatic backups (keeps the latest 14) ----
function backup() {
  const dir = path.join(DATA_DIR, 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `vsb-${new Date().toISOString().slice(0, 10)}.sqlite`);
  if (fs.existsSync(file)) return;
  try {
    db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.sqlite')).sort();
    files.slice(0, Math.max(0, files.length - 14)).forEach(f => fs.unlinkSync(path.join(dir, f)));
  } catch (e) { console.error('Backup failed:', e.message); }
}
backup();
setInterval(backup, 6 * 3600e3).unref();
setInterval(() => run('DELETE FROM sessions WHERE expires_at < ?', new Date().toISOString()), 3600e3).unref();

app.listen(PORT, () => console.log(`Vijaya Sweets & Bakery running at http://localhost:${PORT}`));
