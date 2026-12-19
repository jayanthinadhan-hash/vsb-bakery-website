'use strict';
// Phone notifications for the shop owner/staff (Web Push).
// The admin taps "Turn on order alerts" in Admin on their phone; from then
// on every new order or cake request shows a notification there, even when
// the browser is closed. Keys are created on first run and kept on the disk
// (DATA_DIR/vapid.json), so no setup or third-party account is needed.
const fs = require('fs');
const path = require('path');
const webpush = require('web-push');
const { DATA_DIR, all, run } = require('./db');

const KEY_FILE = path.join(DATA_DIR, 'vapid.json');
function loadKeys() {
  try { return JSON.parse(fs.readFileSync(KEY_FILE, 'utf8')); } catch { /* first run */ }
  const keys = webpush.generateVAPIDKeys();
  fs.writeFileSync(KEY_FILE, JSON.stringify(keys), { mode: 0o600 });
  return keys;
}
const keys = loadKeys();
// The contact address is only seen by browser push services if they need to reach the site operator.
webpush.setVapidDetails(process.env.PUSH_CONTACT || 'mailto:admin@localhost', keys.publicKey, keys.privateKey);

const publicKey = () => keys.publicKey;

function subscribe(userId, sub, label) {
  if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint) || sub.endpoint.length > 1000) return false;
  const k = sub.keys || {};
  if (typeof k.p256dh !== 'string' || typeof k.auth !== 'string' || k.p256dh.length > 200 || k.auth.length > 100) return false;
  run(`INSERT INTO push_subscriptions(user_id, endpoint, p256dh, auth, label) VALUES (?,?,?,?,?)
       ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label`,
    userId, sub.endpoint, k.p256dh, k.auth, String(label || '').slice(0, 80));
  return true;
}
function unsubscribe(endpoint) { run('DELETE FROM push_subscriptions WHERE endpoint = ?', String(endpoint || '')); }
function count() { return all('SELECT COUNT(*) AS n FROM push_subscriptions')[0].n; }

// Send to every admin device. Never throws: a failed notification must not
// affect the customer's order. Devices that have unsubscribed are removed.
async function notifyAdmins({ title, body, url = '/admin#orders', tag }) {
  const subs = all(`SELECT s.* FROM push_subscriptions s JOIN users u ON u.id = s.user_id WHERE u.role = 'admin'`);
  const payload = JSON.stringify({ title, body, url, tag });
  let sent = 0;
  await Promise.all(subs.map(async s => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 24 * 3600, urgency: 'high' });
      sent++;
    } catch (e) {
      if (e && (e.statusCode === 404 || e.statusCode === 410)) unsubscribe(s.endpoint);
      else console.error('Push failed:', e && (e.statusCode || e.message));
    }
  }));
  return { sent, devices: subs.length };
}

module.exports = { publicKey, subscribe, unsubscribe, count, notifyAdmins };
