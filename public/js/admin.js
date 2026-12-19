/* Vijaya Sweets & Bakery: admin dashboard */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
  const dt = s => s ? new Date(s.replace(' ', 'T') + (s.length > 10 ? 'Z' : '')).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: s.length > 10 ? 'short' : undefined }) : '—';
  const pill = (s, label) => `<span class="status-pill s-${esc(s)}">${esc(label || String(s).replace(/_/g, ' '))}</span>`;

  async function api(url, opts = {}) {
    const init = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
    if (opts.form) init.body = opts.form;
    else if (opts.body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    const res = await fetch(url, init);
    let data = {};
    try { data = await res.json(); } catch { /* binary or empty */ }
    if (res.status === 401 || res.status === 403) { if (!url.includes('/auth/')) location.reload(); }
    if (!res.ok) throw new Error(data.error || 'Request failed.');
    return data;
  }
  function toast(msg, error) {
    const w = $('[data-toasts]'); if (!w) return;
    const t = document.createElement('div'); t.className = 'toast' + (error ? ' err' : ''); t.textContent = msg; w.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3000);
  }
  const fail = e => toast(e.message, true);

  // ---------- Login screen ----------
  const loginForm = $('[data-admin-login]');
  if (loginForm) loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('[data-form-error]', loginForm); err.hidden = true;
    try {
      const r = await api('/api/auth/login', { method: 'POST', body: Object.fromEntries(new FormData(loginForm)) });
      if (r.role !== 'admin') { err.textContent = 'This account does not have admin access.'; err.hidden = false; await api('/api/auth/logout', { method: 'POST' }); return; }
      location.reload();
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  });
  $$('[data-logout]').forEach(b => b.addEventListener('click', async () => { await api('/api/auth/logout', { method: 'POST' }); location.href = '/admin'; }));
  const shell = $('[data-admin]');
  if (!shell) return;

  // ---------- Modal ----------
  const modal = $('[data-modal]');
  const openModal = html => { $('[data-modal-body]').innerHTML = html; modal.hidden = false; const f = $('input,select,textarea', modal); f && f.focus(); };
  const closeModal = () => { modal.hidden = true; $('[data-modal-body]').innerHTML = ''; };
  $('[data-modal-close]').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  // Generic form builder: fields = [{name,label,type,options,value,help,full}]
  function formHTML(fields, submitLabel = 'Save') {
    return `<form class="form" data-modal-form>${fields.map(f => {
      const v = f.value ?? '';
      let input;
      if (f.type === 'textarea') input = `<textarea name="${f.name}" rows="${f.rows || 3}">${esc(v)}</textarea>`;
      else if (f.type === 'select') input = `<select name="${f.name}">${f.options.map(([ov, ol]) => `<option value="${esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${esc(ol)}</option>`).join('')}</select>`;
      else if (f.type === 'checkbox') return `<label class="toggle"><input type="checkbox" name="${f.name}" ${v ? 'checked' : ''}> <span>${esc(f.label)}</span></label>`;
      else if (f.type === 'html') return f.html;
      else input = `<input name="${f.name}" type="${f.type || 'text'}" value="${esc(v)}" ${f.attrs || ''}>`;
      return `<label class="field"><span>${esc(f.label)}${f.help ? ` <em>${esc(f.help)}</em>` : ''}</span>${input}</label>`;
    }).join('')}<p class="form-error" data-form-error hidden></p><button class="btn btn-primary">${esc(submitLabel)}</button></form>`;
  }
  function bindModalForm(onSubmit) {
    const form = $('[data-modal-form]');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('[data-form-error]', form); err.hidden = true;
      const data = {};
      for (const el of form.elements) if (el.name) data[el.name] = el.type === 'checkbox' ? el.checked : el.value;
      try { await onSubmit(data, form); closeModal(); } catch (ex) { err.textContent = ex.message; err.hidden = false; }
    });
  }
  const confirmDo = async (msg, fn) => { if (confirm(msg)) { try { await fn(); } catch (e) { fail(e); } } };

  // ---------- Routing ----------
  const content = $('[data-admin-content]');
  const title = $('[data-admin-title]');
  const VIEWS = {};
  let current = '';
  async function route() {
    const tab = (location.hash.slice(1) || 'overview').split('?')[0];
    const view = VIEWS[tab] ? tab : 'overview';
    current = view;
    $$('[data-tab]').forEach(a => a.classList.toggle('is-active', a.dataset.tab === view));
    title.textContent = $(`[data-tab="${view}"] span`).textContent;
    shell.classList.remove('menu-open');
    if (!modal.hidden) closeModal();
    content.innerHTML = '<div class="loading">Loading…</div>';
    try { await VIEWS[view](); } catch (e) { content.innerHTML = `<p class="form-error">${esc(e.message)}</p>`; }
  }
  window.addEventListener('hashchange', route);
  $('[data-admin-menu]').addEventListener('click', () => shell.classList.toggle('menu-open'));
  const refresh = () => route();

  async function badges() {
    try {
      const o = await api('/api/admin/overview');
      const set = (k, n) => { const b = $(`[data-badge="${k}"]`); b.textContent = n; b.hidden = !n; };
      set('orders', o.pendingOrders); set('students', o.pendingStudents); set('enquiries', o.newEnquiries);
    } catch { /* ignore */ }
  }

  // ---------- Bar chart (single series, SVG, hover tooltip) ----------
  function barChart(rows, { valueKey = 'revenue', labelKey = 'day', days = 30 } = {}) {
    // Fill missing days with zero so the time axis is continuous.
    let data = rows;
    if (labelKey === 'day') {
      const map = Object.fromEntries(rows.map(r => [r.day, r]));
      data = Array.from({ length: days }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (days - 1 - i));
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return map[key] || { day: key, revenue: 0, orders: 0 };
      });
    }
    if (!data.length) return '<p class="muted">No sales in this period yet.</p>';
    const W = 760, H = 240, padL = 56, padB = 28, padT = 12;
    const max = Math.max(...data.map(d => d[valueKey]), 1);
    const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))); return Math.ceil(max / p) * p; })();
    const slot = (W - padL) / data.length;
    const bw = Math.max(3, Math.min(28, slot - 2));
    const y = v => padT + (H - padT - padB) * (1 - v / nice);
    const grid = [0, .5, 1].map(t => `<line x1="${padL}" x2="${W}" y1="${y(nice * t)}" y2="${y(nice * t)}" class="grid"/><text x="${padL - 8}" y="${y(nice * t) + 4}" text-anchor="end" class="axis">${inr(nice * t)}</text>`).join('');
    const step = Math.ceil(data.length / 8);
    const bars = data.map((d, i) => {
      const x = padL + i * slot + (slot - bw) / 2;
      const h = Math.max(0, y(0) - y(d[valueKey]));
      const r = Math.min(4, bw / 2, h);
      const label = labelKey === 'day' ? new Date(d.day + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : d[labelKey];
      const path = h > 0 ? `M${x} ${y(0)} V${y(0) - h + r} Q${x} ${y(0) - h} ${x + r} ${y(0) - h} H${x + bw - r} Q${x + bw} ${y(0) - h} ${x + bw} ${y(0) - h + r} V${y(0)} Z` : '';
      return `<g class="bar" data-tip="${esc(label)}|${inr(d[valueKey])}|${d.orders} order${d.orders === 1 ? '' : 's'}">
        <rect x="${padL + i * slot}" y="${padT}" width="${slot}" height="${H - padT - padB}" fill="transparent"/>
        ${path ? `<path d="${path}"/>` : ''}
        ${i % step === 0 ? `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" class="axis">${esc(label)}</text>` : ''}</g>`;
    }).join('');
    return `<div class="chart-wrap"><svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Revenue by ${labelKey === 'day' ? 'day' : 'period'}">${grid}<line x1="${padL}" x2="${W}" y1="${y(0)}" y2="${y(0)}" class="base"/>${bars}</svg><div class="chart-tip" hidden></div></div>`;
  }
  function bindChart(root) {
    $$('.chart-wrap', root).forEach(wrap => {
      const tip = $('.chart-tip', wrap);
      wrap.addEventListener('mousemove', e => {
        const g = e.target.closest('.bar');
        $$('.bar', wrap).forEach(b => b.classList.toggle('is-hover', b === g));
        if (!g) { tip.hidden = true; return; }
        const [a, b, c] = g.dataset.tip.split('|');
        tip.innerHTML = `<strong>${esc(a)}</strong><span>${esc(b)}</span><em>${esc(c)}</em>`;
        const r = wrap.getBoundingClientRect();
        tip.hidden = false;
        tip.style.left = Math.min(r.width - 140, Math.max(0, e.clientX - r.left + 12)) + 'px';
        tip.style.top = Math.max(0, e.clientY - r.top - 60) + 'px';
      });
      wrap.addEventListener('mouseleave', () => { tip.hidden = true; $$('.bar', wrap).forEach(b => b.classList.remove('is-hover')); });
    });
  }

  // ======================= Overview =======================
  VIEWS.overview = async () => {
    const o = await api('/api/admin/overview');
    const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
    const tile = (label, value, sub, href) => `<a class="kpi" ${href ? `href="${href}"` : ''}><span>${label}</span><strong>${value}</strong>${sub ? `<em>${sub}</em>` : ''}</a>`;
    content.innerHTML = `
      ${o.sampleNotice ? `<div class="admin-alert"><strong>Your catalogue is showing sample data.</strong> Replace product photos and prices in <a href="#products">Products</a>, add your phone, WhatsApp, address and hours in <a href="#settings">Settings</a>, then switch off the "sample catalogue" notice.</div>` : ''}
      <section class="panel alerts-panel" data-alerts><div class="panel-head"><h2>Order alerts on this phone</h2></div><p class="muted">Checking…</p></section>
      <div class="kpis">
        ${tile('Today', inr(o.today.revenue), n(o.today.orders, 'order'))}
        ${tile('Last 7 days', inr(o.week.revenue), n(o.week.orders, 'order'))}
        ${tile('Last 30 days', inr(o.month.revenue), n(o.month.orders, 'order'))}
        ${tile('Open orders', o.pendingOrders, 'Need attention', '#orders')}
        ${tile('Student approvals', o.pendingStudents, `${o.activeStudents} active members`, '#students')}
        ${tile('New enquiries', o.newEnquiries, `${o.customers} registered customers`, '#enquiries')}
      </div>
      <div class="admin-grid">
        <section class="panel"><div class="panel-head"><h2>Revenue, last 30 days</h2><a href="#reports" class="link-arrow">Full reports</a></div>${barChart(o.series)}</section>
        <section class="panel"><div class="panel-head"><h2>Top products (30 days)</h2></div>
          ${o.topProducts.length ? `<table class="list-table"><thead><tr><th>Product</th><th>Qty</th><th style="text-align:right">Revenue</th></tr></thead><tbody>${o.topProducts.map(p => `<tr><td>${esc(p.name)}</td><td>${p.qty}</td><td style="text-align:right">${inr(p.revenue)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No sales yet.</p>'}</section>
      </div>`;
    bindChart(content);
    alertsPanel($('[data-alerts]', content));
  };

  // ---------- Phone notifications for new orders (Web Push) ----------
  const b64ToBytes = b64 => { const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };
  async function alertsPanel(box) {
    if (!box) return;
    const head = '<div class="panel-head"><h2>Order alerts on this phone</h2></div>';
    const show = (html) => { box.innerHTML = head + html; };
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      return show(ios && !standalone
        ? '<p>On iPhone: tap <strong>Share</strong> → <strong>Add to Home Screen</strong>, open <strong>VSB Admin</strong> from your home screen, log in, and turn on alerts here.</p>'
        : '<p class="muted">This browser can’t show notifications. On Android, open this page in <strong>Chrome</strong>.</p>');
    }
    let info = { devices: 0 };
    try { info = await api('/api/admin/push'); } catch (e) { return show(`<p class="form-error">${esc(e.message)}</p>`); }
    const reg = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    const devices = n => `<p class="tiny muted">${n} device${n === 1 ? '' : 's'} receiving alerts.</p>`;
    if (Notification.permission === 'denied') {
      return show('<p>Notifications are blocked for this site. Open your browser’s site settings for this address, allow <strong>Notifications</strong>, then reload this page.</p>' + devices(info.devices));
    }
    if (sub) {
      show(`<p><span class="status-pill s-completed">On</span> This phone gets a notification for every new order and cake request, even when the browser is closed.</p>
        <div class="btn-row"><button class="btn btn-outline btn-sm" data-push-test>Send a test</button><button class="btn btn-outline btn-sm" data-push-off>Turn off on this phone</button></div>${devices(info.devices)}`);
      $('[data-push-test]', box).addEventListener('click', async () => { try { const r = await api('/api/admin/push/test', { method: 'POST' }); toast(r.sent ? 'Test sent: check your notifications' : 'No device received it. Turn alerts off and on again.', !r.sent); } catch (e) { fail(e); } });
      $('[data-push-off]', box).addEventListener('click', async () => { try { await api('/api/admin/push/unsubscribe', { method: 'POST', body: { endpoint: sub.endpoint } }); await sub.unsubscribe(); toast('Alerts turned off on this phone'); alertsPanel(box); } catch (e) { fail(e); } });
      return;
    }
    show(`<p>Get a notification on this phone whenever a customer places an order or sends a cake request. Do this on each phone that should get alerts.</p>
      <button class="btn btn-primary" data-push-on>Turn on order alerts</button>${devices(info.devices)}`);
    $('[data-push-on]', box).addEventListener('click', async e => {
      e.target.disabled = true;
      try {
        if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications were not allowed.');
        const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(info.publicKey) });
        await api('/api/admin/push/subscribe', { method: 'POST', body: { subscription: s.toJSON() } });
        await api('/api/admin/push/test', { method: 'POST' });
        toast('Order alerts are on. A test notification was sent.');
      } catch (err) { fail(err); }
      alertsPanel(box);
    });
  }

  // ======================= Orders =======================
  const STATUSES = [['placed', 'Order placed'], ['confirmed', 'Confirmed'], ['baking', 'Being prepared'], ['ready', 'Ready for pickup'], ['out_for_delivery', 'Out for delivery'], ['completed', 'Completed'], ['cancelled', 'Cancelled']];
  const PAY = { cod: 'Cash on delivery', pay_at_store: 'Pay at store', upi_on_delivery: 'UPI on delivery/pickup' };
  let orderFilter = { status: 'active', q: '' };
  VIEWS.orders = async () => {
    const list = await api(`/api/admin/orders?status=${orderFilter.status}&q=${encodeURIComponent(orderFilter.q)}`);
    content.innerHTML = `<div class="toolbar">
        <div class="seg">${[['active', 'Open'], ['', 'All'], ['completed', 'Completed'], ['cancelled', 'Cancelled']].map(([v, l]) => `<button data-of="${v}" class="${orderFilter.status === v ? 'is-active' : ''}">${l}</button>`).join('')}</div>
        <input type="search" placeholder="Search order no., name, mobile" value="${esc(orderFilter.q)}" data-oq>
      </div>
      ${list.length ? `<div class="order-list">${list.map(o => `<article class="panel order-row">
        <div class="order-top"><div><strong class="mono">${esc(o.code)}</strong> ${pill(o.status, o.statusLabel)} ${pill(o.payment_status)}</div><span class="muted">${dt(o.created_at)}</span></div>
        <div class="order-body">
          <div><h4>${esc(o.customer_name)}</h4><a href="tel:${esc(o.mobile)}">${esc(o.mobile)}</a> · <a target="_blank" rel="noopener" href="https://wa.me/91${esc(o.mobile)}?text=${encodeURIComponent(`Hello ${o.customer_name}, this is Vijaya Sweets & Bakery about your order ${o.code}.`)}">WhatsApp</a>
            <p class="muted">${o.fulfilment === 'delivery' ? `Delivery: ${esc(o.address)}` : 'Store pickup'}${o.preferred_time ? ` · Preferred: ${esc(o.preferred_time)}` : ''}<br>Payment: ${PAY[o.payment_method] || esc(o.payment_method)}${o.notes ? `<br>Notes: ${esc(o.notes)}` : ''}</p></div>
          <div><ul class="items">${o.items.map(l => `<li>${esc(l.name)} <span class="muted">(${esc(l.variant)})</span> × ${l.qty}<b>${inr(l.lineTotal)}</b></li>`).join('')}</ul>
            <div class="totals">${o.student_discount ? `<span>Student −${inr(o.student_discount)}</span>` : ''}${o.coupon_discount ? `<span>${esc(o.coupon_code)} −${inr(o.coupon_discount)}</span>` : ''}${o.points_discount ? `<span>Points −${inr(o.points_discount)}</span>` : ''}${o.delivery_fee ? `<span>Delivery +${inr(o.delivery_fee)}</span>` : ''}<strong>Total ${inr(o.total)}</strong></div></div>
        </div>
        <div class="order-actions">
          <select data-status="${o.id}" ${o.status === 'cancelled' ? 'disabled' : ''}>${STATUSES.map(([v, l]) => `<option value="${v}" ${v === o.status ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <select data-paid="${o.id}">${['unpaid', 'paid', 'refunded'].map(v => `<option ${v === o.payment_status ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <a class="btn btn-outline btn-sm" href="/track?code=${encodeURIComponent(o.code)}" target="_blank">Customer view</a>
        </div></article>`).join('')}</div>` : '<p class="empty-state">No orders here.</p>'}`;
    $$('[data-of]').forEach(b => b.addEventListener('click', () => { orderFilter.status = b.dataset.of; refresh(); }));
    let t; $('[data-oq]').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { orderFilter.q = e.target.value; refresh().then(() => { const i = $('[data-oq]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 350); });
    $$('[data-status]').forEach(s => s.addEventListener('change', async () => {
      const note = s.value === 'cancelled' ? prompt('Reason for cancellation (shown to customer, optional):') : '';
      if (s.value === 'cancelled' && note === null) { refresh(); return; }
      try { await api(`/api/admin/orders/${s.dataset.status}`, { method: 'PATCH', body: { status: s.value, note } }); toast('Order updated'); badges(); refresh(); } catch (e) { fail(e); refresh(); }
    }));
    $$('[data-paid]').forEach(s => s.addEventListener('change', async () => {
      try { await api(`/api/admin/orders/${s.dataset.paid}`, { method: 'PATCH', body: { payment_status: s.value } }); toast('Payment status updated'); } catch (e) { fail(e); }
    }));
  };

  // ======================= Products =======================
  let cats = [];
  VIEWS.products = async () => {
    const [list, c] = await Promise.all([api('/api/admin/products'), api('/api/admin/categories')]);
    cats = c;
    content.innerHTML = `<div class="toolbar"><input type="search" placeholder="Search products" data-pq><button class="btn btn-primary btn-sm" data-new-product>+ Add product</button></div>
      <div class="panel scroll-x"><table class="list-table admin-table"><thead><tr><th></th><th>Product</th><th>Category</th><th>Sizes &amp; prices</th><th>Flags</th><th>Available</th><th></th></tr></thead><tbody>
      ${list.map(p => `<tr data-row="${esc(p.name.toLowerCase())} ${esc((p.category || '').toLowerCase())}">
        <td><img src="${esc(p.image || '/img/products/placeholder.svg')}" class="thumb" alt=""></td>
        <td><strong>${esc(p.name)}</strong>${p.badge ? `<br><span class="tag tag-gold">${esc(p.badge)}</span>` : ''}</td>
        <td>${esc(p.category || '—')}</td>
        <td>${p.variants.length ? p.variants.map(v => `${esc(v.label)}: <b>${inr(v.price)}</b>`).join('<br>') : 'Price on request'}</td>
        <td class="tiny-cell">${[p.is_bestseller && 'Bestseller', p.is_featured && 'Featured', p.is_eggless && 'Eggless'].filter(Boolean).join(', ') || '—'}</td>
        <td><label class="switch"><input type="checkbox" data-avail="${p.id}" ${p.is_available ? 'checked' : ''}><span></span></label></td>
        <td class="actions"><button class="btn btn-outline btn-sm" data-edit="${p.id}">Edit</button><button class="icon-del" data-del="${p.id}" title="Delete">✕</button></td></tr>`).join('')}
      </tbody></table></div>`;
    $('[data-pq]').addEventListener('input', e => { const q = e.target.value.toLowerCase(); $$('[data-row]').forEach(r => { r.hidden = !r.dataset.row.includes(q); }); });
    $('[data-new-product]').addEventListener('click', () => productForm());
    $$('[data-edit]').forEach(b => b.addEventListener('click', () => productForm(list.find(p => p.id === Number(b.dataset.edit)))));
    $$('[data-del]').forEach(b => b.addEventListener('click', () => confirmDo('Delete this product permanently?', async () => { await api(`/api/admin/products/${b.dataset.del}`, { method: 'DELETE' }); toast('Product deleted'); refresh(); })));
    $$('[data-avail]').forEach(cb => cb.addEventListener('change', async () => { try { await api(`/api/admin/products/${cb.dataset.avail}/availability`, { method: 'PATCH', body: { is_available: cb.checked } }); toast(cb.checked ? 'Marked available' : 'Marked unavailable'); } catch (e) { fail(e); } }));
  };

  function productForm(p = null) {
    const variants = p ? p.variants : [{ label: '500 g', price: '' }];
    const vRow = v => `<div class="variant-row"><input placeholder="Size / weight (e.g. 1 kg)" value="${esc(v.label)}" data-vl><input type="number" min="0" placeholder="Price ₹" value="${esc(v.price)}" data-vp><button type="button" class="icon-del" data-vrm>✕</button></div>`;
    openModal(`<h2>${p ? 'Edit product' : 'Add product'}</h2>
      <form class="form" data-product-form enctype="multipart/form-data">
        <div class="field-row"><label class="field"><span>Product name</span><input name="name" required value="${esc(p?.name || '')}"></label>
          <label class="field"><span>Category</span><select name="category_id">${cats.map(c => `<option value="${c.id}" ${p?.category_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>
        <label class="field"><span>Description</span><textarea name="description" rows="3">${esc(p?.description || '')}</textarea></label>
        <div class="field"><span>Sizes / weights &amp; prices (₹) — leave empty for “Price on request”</span><div data-variants>${variants.map(vRow).join('')}</div><button type="button" class="btn btn-outline btn-sm" data-vadd style="justify-self:start">+ Add size</button></div>
        <div class="field-row"><label class="field"><span>Photo <em>(JPG/PNG/WebP, max 15 MB, resized automatically)</em></span><input type="file" name="image" accept="image/jpeg,image/png,image/webp"></label>
          ${p?.image ? `<div class="field"><span>Current photo</span><img src="${esc(p.image)}" class="thumb lg" alt=""></div>` : ''}</div>
        <div class="field-row"><label class="field"><span>GST rate <em>(blank = default in Settings)</em></span><select name="gst_rate"><option value="">Default</option>${[0, 5, 12, 18, 28].map(n => `<option value="${n}" ${p && p.gst_rate !== null && Number(p.gst_rate) === n ? 'selected' : ''}>${n}%</option>`).join('')}</select></label>
          <label class="field"><span>HSN code <em>(optional, printed on GST bills)</em></span><input name="hsn" inputmode="numeric" maxlength="8" value="${esc(p?.hsn || '')}"></label></div>
        <div class="field-row"><label class="field"><span>Badge <em>(optional, e.g. "New")</em></span><input name="badge" value="${esc(p?.badge || '')}"></label>
          <label class="field"><span>Sort order</span><input name="sort" type="number" value="${esc(p?.sort ?? 0)}"></label></div>
        <div class="checks">${[['is_available', 'Available', p ? p.is_available : 1], ['is_bestseller', 'Bestseller (home page)', p?.is_bestseller], ['is_featured', 'Featured cake / dessert', p?.is_featured], ['is_eggless', 'Eggless', p?.is_eggless]]
          .map(([n, l, v]) => `<label class="toggle"><input type="checkbox" name="${n}" ${v ? 'checked' : ''}> <span>${l}</span></label>`).join('')}</div>
        <p class="form-error" data-form-error hidden></p>
        <button class="btn btn-primary">${p ? 'Save changes' : 'Add product'}</button></form>`);
    const form = $('[data-product-form]');
    const vbox = $('[data-variants]', form);
    $('[data-vadd]', form).addEventListener('click', () => vbox.insertAdjacentHTML('beforeend', vRow({ label: '', price: '' })));
    vbox.addEventListener('click', e => { if (e.target.closest('[data-vrm]') && $$('.variant-row', vbox).length > 1) e.target.closest('.variant-row').remove(); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('[data-form-error]', form); err.hidden = true;
      const fd = new FormData(form);
      ['is_available', 'is_bestseller', 'is_featured', 'is_eggless'].forEach(n => fd.set(n, form[n].checked ? '1' : '0'));
      fd.set('variants', JSON.stringify($$('.variant-row', vbox).map(r => ({ label: $('[data-vl]', r).value, price: $('[data-vp]', r).value })).filter(v => v.label && v.price !== '')));
      if (!form.image.files.length) fd.delete('image');
      try { await api(p ? `/api/admin/products/${p.id}` : '/api/admin/products', { method: p ? 'PUT' : 'POST', form: fd }); closeModal(); toast(p ? 'Product saved' : 'Product added'); refresh(); }
      catch (ex) { err.textContent = ex.message; err.hidden = false; }
    });
  }

  // ======================= Categories =======================
  const SECTIONS = [['sweets', 'Sweets page'], ['cakes', 'Cakes & Custom Cakes page'], ['bread', 'Bread & Bakery page'], ['pastries', 'Pastries & Desserts page'], ['other', 'Products page only']];
  VIEWS.categories = async () => {
    const list = await api('/api/admin/categories');
    content.innerHTML = `<div class="toolbar"><span class="muted">Categories group products and decide which page they appear on.</span><button class="btn btn-primary btn-sm" data-new>+ Add category</button></div>
      <div class="panel"><table class="list-table"><thead><tr><th>Name</th><th>Shown on</th><th>Products</th><th>Sort</th><th></th></tr></thead><tbody>
      ${list.map(c => `<tr><td><strong>${esc(c.name)}</strong><br><span class="muted tiny-cell">${esc(c.description)}</span></td><td>${esc((SECTIONS.find(s => s[0] === c.section) || [])[1] || c.section)}</td><td>${c.products}</td><td>${c.sort}</td>
        <td class="actions"><button class="btn btn-outline btn-sm" data-edit="${c.id}">Edit</button><button class="icon-del" data-del="${c.id}">✕</button></td></tr>`).join('')}</tbody></table></div>`;
    const form = (c = {}) => {
      openModal(`<h2>${c.id ? 'Edit' : 'Add'} category</h2>` + formHTML([
        { name: 'name', label: 'Name', value: c.name }, { name: 'section', label: 'Show on page', type: 'select', options: SECTIONS, value: c.section || 'other' },
        { name: 'description', label: 'Short description', value: c.description }, { name: 'sort', label: 'Sort order', type: 'number', value: c.sort ?? 0 }]));
      bindModalForm(async d => { await api(c.id ? `/api/admin/categories/${c.id}` : '/api/admin/categories', { method: c.id ? 'PUT' : 'POST', body: d }); toast('Saved'); refresh(); });
    };
    $('[data-new]').addEventListener('click', () => form());
    $$('[data-edit]').forEach(b => b.addEventListener('click', () => form(list.find(c => c.id === Number(b.dataset.edit)))));
    $$('[data-del]').forEach(b => b.addEventListener('click', () => confirmDo('Delete this category?', async () => { await api(`/api/admin/categories/${b.dataset.del}`, { method: 'DELETE' }); toast('Deleted'); refresh(); })));
  };

  // ======================= Offers =======================
  const OTYPES = [['festival', 'Festival offer'], ['birthday', 'Birthday cake offer'], ['student', 'Student exclusive'], ['combo', 'Combo deal'], ['weekly', 'Weekly special'], ['limited', 'Limited-time discount'], ['referral', 'Referral discount']];
  VIEWS.offers = async () => {
    const list = await api('/api/admin/offers');
    content.innerHTML = `<div class="toolbar"><span class="muted">Offers appear on the Special Offers page${''} and (if chosen) on the home page. Pair an offer with a coupon to make it redeemable online.</span><button class="btn btn-primary btn-sm" data-new>+ Add offer</button></div>
      <div class="panel"><table class="list-table"><thead><tr><th>Offer</th><th>Type</th><th>Coupon</th><th>Valid till</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map(o => `<tr><td><strong>${esc(o.title)}</strong><br><span class="muted tiny-cell">${esc(o.description)}</span></td><td>${esc((OTYPES.find(t => t[0] === o.type) || [])[1] || o.type)}</td><td class="mono">${esc(o.coupon_code || '—')}</td><td>${esc(o.valid_until || 'No end date')}</td>
        <td>${o.active ? pill('approved', 'Live') : pill('cancelled', 'Hidden')}${o.show_on_home ? ' ' + pill('new', 'Home') : ''}</td>
        <td class="actions"><button class="btn btn-outline btn-sm" data-edit="${o.id}">Edit</button><button class="icon-del" data-del="${o.id}">✕</button></td></tr>`).join('')}</tbody></table></div>`;
    const form = (o = { active: 1, show_on_home: 1 }) => {
      openModal(`<h2>${o.id ? 'Edit' : 'Add'} offer</h2>` + formHTML([
        { name: 'title', label: 'Title', value: o.title }, { name: 'type', label: 'Type', type: 'select', options: OTYPES, value: o.type || 'weekly' },
        { name: 'description', label: 'Description', type: 'textarea', value: o.description },
        { name: 'coupon_code', label: 'Coupon code', help: '(optional, create it under Coupons)', value: o.coupon_code },
        { name: 'valid_until', label: 'Valid until', help: '(optional)', type: 'date', value: o.valid_until },
        { name: 'sort', label: 'Sort order', type: 'number', value: o.sort ?? 0 },
        { name: 'active', label: 'Show this offer on the website', type: 'checkbox', value: o.active },
        { name: 'show_on_home', label: 'Feature on home page', type: 'checkbox', value: o.show_on_home }]));
      bindModalForm(async d => { await api(o.id ? `/api/admin/offers/${o.id}` : '/api/admin/offers', { method: o.id ? 'PUT' : 'POST', body: d }); toast('Offer saved'); refresh(); });
    };
    $('[data-new]').addEventListener('click', () => form());
    $$('[data-edit]').forEach(b => b.addEventListener('click', () => form(list.find(o => o.id === Number(b.dataset.edit)))));
    $$('[data-del]').forEach(b => b.addEventListener('click', () => confirmDo('Delete this offer?', async () => { await api(`/api/admin/offers/${b.dataset.del}`, { method: 'DELETE' }); toast('Deleted'); refresh(); })));
  };

  // ======================= Coupons =======================
  VIEWS.coupons = async () => {
    const list = await api('/api/admin/coupons');
    content.innerHTML = `<div class="toolbar"><span class="muted">Customers enter coupon codes at checkout.</span><button class="btn btn-primary btn-sm" data-new>+ Create coupon</button></div>
      <div class="panel scroll-x"><table class="list-table"><thead><tr><th>Code</th><th>Discount</th><th>Min. order</th><th>Expires</th><th>Used</th><th>Rules</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.length ? list.map(c => `<tr><td class="mono"><strong>${esc(c.code)}</strong></td><td>${c.type === 'percent' ? `${c.value}%${c.max_discount ? ` (max ${inr(c.max_discount)})` : ''}` : inr(c.value)}</td><td>${c.min_order ? inr(c.min_order) : '—'}</td>
        <td>${esc(c.expires_at || 'Never')}</td><td>${c.used_count}${c.usage_limit ? ' / ' + c.usage_limit : ''}</td><td>${c.student_only ? 'Students only' : 'Everyone'}</td><td>${c.active ? pill('approved', 'Active') : pill('cancelled', 'Off')}</td>
        <td class="actions"><button class="btn btn-outline btn-sm" data-edit="${c.id}">Edit</button><button class="icon-del" data-del="${c.id}">✕</button></td></tr>`).join('') : '<tr><td colspan="8" class="muted">No coupons yet.</td></tr>'}</tbody></table></div>`;
    const form = (c = { active: 1, type: 'percent' }) => {
      openModal(`<h2>${c.id ? 'Edit' : 'Create'} coupon</h2>` + formHTML([
        { name: 'code', label: 'Code', value: c.code, attrs: c.id ? 'disabled' : 'style="text-transform:uppercase" required' },
        { name: 'type', label: 'Discount type', type: 'select', options: [['percent', 'Percentage (%)'], ['flat', 'Flat amount (₹)']], value: c.type },
        { name: 'value', label: 'Discount value', type: 'number', value: c.value, attrs: 'min="1" required' },
        { name: 'max_discount', label: 'Maximum discount ₹', help: '(0 = no cap)', type: 'number', value: c.max_discount ?? 0 },
        { name: 'min_order', label: 'Minimum order ₹', type: 'number', value: c.min_order ?? 0 },
        { name: 'expires_at', label: 'Expires on', help: '(optional)', type: 'date', value: c.expires_at },
        { name: 'usage_limit', label: 'Total usage limit', help: '(0 = unlimited)', type: 'number', value: c.usage_limit ?? 0 },
        { name: 'student_only', label: 'Student Pass members only', type: 'checkbox', value: c.student_only },
        { name: 'active', label: 'Active', type: 'checkbox', value: c.active }]));
      bindModalForm(async d => { await api(c.id ? `/api/admin/coupons/${c.id}` : '/api/admin/coupons', { method: c.id ? 'PUT' : 'POST', body: d }); toast('Coupon saved'); refresh(); });
    };
    $('[data-new]').addEventListener('click', () => form());
    $$('[data-edit]').forEach(b => b.addEventListener('click', () => form(list.find(c => c.id === Number(b.dataset.edit)))));
    $$('[data-del]').forEach(b => b.addEventListener('click', () => confirmDo('Delete this coupon?', async () => { await api(`/api/admin/coupons/${b.dataset.del}`, { method: 'DELETE' }); toast('Deleted'); refresh(); })));
  };

  // ======================= Student passes =======================
  let studentFilter = 'pending';
  VIEWS.students = async () => {
    const list = await api(`/api/admin/students?status=${studentFilter}`);
    content.innerHTML = `<div class="toolbar"><div class="seg">${[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['', 'All']].map(([v, l]) => `<button data-sf="${v}" class="${studentFilter === v ? 'is-active' : ''}">${l}</button>`).join('')}</div></div>
      ${list.length ? `<div class="student-list">${list.map(s => `<article class="panel student-row">
        <a href="/api/admin/students/${s.id}/id-image" target="_blank" class="id-thumb" title="Open ID photo"><img src="/api/admin/students/${s.id}/id-image" alt="Student ID of ${esc(s.student_name)}" loading="lazy"></a>
        <div class="student-info"><h4>${esc(s.student_name)} ${pill(s.status)}</h4>
          <dl class="mini-kv"><dt>Institution</dt><dd>${esc(s.institution)}${s.course ? ' · ' + esc(s.course) : ''}</dd><dt>Student ID no.</dt><dd>${esc(s.student_id_number)}</dd>
          <dt>Mobile</dt><dd>${esc(s.mobile)} <span class="muted">(account: ${esc(s.account_name)}, ${esc(s.account_mobile)})</span></dd><dt>Birthday</dt><dd>${esc(s.dob || '—')}</dd>
          ${s.referred_by_code ? `<dt>Referred by</dt><dd class="mono">${esc(s.referred_by_code)}</dd>` : ''}
          ${s.member_no ? `<dt>Member no.</dt><dd class="mono">${esc(s.member_no)}</dd><dt>Valid</dt><dd>${esc(s.valid_from)} → ${esc(s.valid_until)}</dd>` : ''}
          <dt>Applied</dt><dd>${dt(s.created_at)}</dd>${s.admin_note ? `<dt>Note</dt><dd>${esc(s.admin_note)}</dd>` : ''}</dl></div>
        <div class="student-actions">
          ${s.status === 'pending' || s.status === 'rejected' ? `<button class="btn btn-primary btn-sm" data-dec="approve" data-id="${s.id}">Approve</button>` : ''}
          ${s.status === 'pending' ? `<button class="btn btn-outline btn-sm" data-dec="reject" data-id="${s.id}">Reject</button>` : ''}
          ${s.status === 'approved' ? `<button class="btn btn-outline btn-sm" data-dec="renew" data-id="${s.id}">Renew</button><button class="btn btn-outline btn-sm" data-dec="revoke" data-id="${s.id}">Revoke</button><a class="btn btn-outline btn-sm" target="_blank" href="/verify/${encodeURIComponent(s.member_no)}">Verify page</a>` : ''}
          ${s.status === 'revoked' ? `<button class="btn btn-outline btn-sm" data-dec="renew" data-id="${s.id}">Reactivate</button>` : ''}
        </div></article>`).join('')}</div>` : '<p class="empty-state">No applications here.</p>'}`;
    $$('[data-sf]').forEach(b => b.addEventListener('click', () => { studentFilter = b.dataset.sf; refresh(); }));
    $$('[data-dec]').forEach(b => b.addEventListener('click', async () => {
      const d = b.dataset.dec;
      let note = '';
      if (d === 'reject' || d === 'revoke') { note = prompt(d === 'reject' ? 'Reason shown to the student (e.g. "ID photo is unclear"):' : 'Reason (internal):'); if (note === null) return; }
      try { await api(`/api/admin/students/${b.dataset.id}/decision`, { method: 'POST', body: { decision: d, note } }); toast({ approve: 'Approved: membership card issued', reject: 'Application rejected', renew: 'Membership renewed', revoke: 'Membership revoked' }[d]); badges(); refresh(); } catch (e) { fail(e); }
    }));
  };

  // ======================= Customers & loyalty =======================
  let custQ = '';
  VIEWS.customers = async () => {
    const list = await api(`/api/admin/customers?q=${encodeURIComponent(custQ)}`);
    content.innerHTML = `<div class="toolbar"><input type="search" placeholder="Search name or mobile" value="${esc(custQ)}" data-cq><span class="muted">${list.length} accounts</span></div>
      <div class="panel scroll-x"><table class="list-table admin-table"><thead><tr><th>Customer</th><th>Mobile</th><th>Orders</th><th>Spent</th><th>Points</th><th>Referrals</th><th>Student</th><th>Joined</th><th></th></tr></thead><tbody>
      ${list.map(u => `<tr><td><strong>${esc(u.name)}</strong>${u.role === 'admin' ? ' ' + pill('new', 'admin') : ''}<br><span class="muted tiny-cell">${esc(u.email || '')}</span></td><td>${esc(u.mobile)}</td><td>${u.orders}</td><td>${inr(u.spent)}</td>
        <td><strong>${u.points}</strong></td><td>${u.referrals}</td><td>${u.student_status ? pill(u.student_status) : '—'}</td><td>${dt(u.created_at).split(',')[0]}</td>
        <td class="actions"><button class="btn btn-outline btn-sm" data-view="${u.id}">Details</button><button class="btn btn-outline btn-sm" data-pts="${u.id}" data-name="${esc(u.name)}">± Points</button></td></tr>`).join('')}</tbody></table></div>`;
    let t; $('[data-cq]').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { custQ = e.target.value; refresh().then(() => { const i = $('[data-cq]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 350); });
    $$('[data-pts]').forEach(b => b.addEventListener('click', () => {
      openModal(`<h2>Adjust points: ${esc(b.dataset.name)}</h2>` + formHTML([{ name: 'delta', label: 'Points to add (use a minus sign to deduct)', type: 'number', attrs: 'required' }, { name: 'reason', label: 'Reason (visible to customer)', value: 'In-store purchase' }], 'Apply'));
      bindModalForm(async d => { await api(`/api/admin/customers/${b.dataset.pts}/points`, { method: 'POST', body: d }); toast('Points updated'); refresh(); });
    }));
    $$('[data-view]').forEach(b => b.addEventListener('click', async () => {
      const u = await api(`/api/admin/customers/${b.dataset.view}`);
      openModal(`<h2>${esc(u.name)}</h2><p class="muted">${esc(u.mobile)} · ${esc(u.email || 'no email')} · Birthday ${esc(u.dob || '—')} · Referral code <span class="mono">${esc(u.referral_code)}</span></p>
        <h3>Orders</h3>${u.orders.length ? `<table class="list-table"><tbody>${u.orders.map(o => `<tr><td class="mono">${esc(o.code)}</td><td>${dt(o.created_at)}</td><td>${inr(o.total)}</td><td>${pill(o.status)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No orders.</p>'}
        <h3 class="mt">Points history (balance ${u.points})</h3>${u.ledger.length ? `<table class="list-table"><tbody>${u.ledger.map(l => `<tr><td>${esc(l.reason)}</td><td>${dt(l.created_at)}</td><td class="${l.delta > 0 ? 'plus' : 'minus'}">${l.delta > 0 ? '+' : ''}${l.delta}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No activity.</p>'}`);
    }));
  };

  // ======================= Referrals =======================
  VIEWS.referrals = async () => {
    const list = await api('/api/admin/referrals');
    content.innerHTML = `<div class="toolbar"><span class="muted">Loyalty referrals reward both people automatically when the new customer's first order is marked completed. Student referrals reward the referrer when the new member is approved. You can also reward a pending referral manually.</span></div>
      <div class="panel scroll-x"><table class="list-table"><thead><tr><th>Referrer</th><th>New customer</th><th>Programme</th><th>Status</th><th>Date</th><th></th></tr></thead><tbody>
      ${list.length ? list.map(r => `<tr><td>${esc(r.referrer_name)}<br><span class="muted tiny-cell">${esc(r.referrer_mobile)}</span></td><td>${esc(r.referee_name)}<br><span class="muted tiny-cell">${esc(r.referee_mobile)}</span></td>
        <td>${r.program === 'student' ? 'Student Pass' : 'Loyalty'}</td><td>${pill(r.status === 'rewarded' ? 'approved' : 'pending', r.status)}</td><td>${dt(r.created_at)}</td>
        <td>${r.status === 'pending' ? `<button class="btn btn-outline btn-sm" data-reward="${r.id}">Reward now</button>` : ''}</td></tr>`).join('') : '<tr><td colspan="6" class="muted">No referrals yet.</td></tr>'}</tbody></table></div>`;
    $$('[data-reward]').forEach(b => b.addEventListener('click', () => confirmDo('Credit referral points now?', async () => { await api(`/api/admin/referrals/${b.dataset.reward}/reward`, { method: 'POST' }); toast('Referral rewarded'); refresh(); })));
  };

  // ======================= Enquiries =======================
  const ETYPES = { general: 'General', custom_cake: 'Custom cake', bulk: 'Bulk / corporate', feedback: 'Feedback' };
  VIEWS.enquiries = async () => {
    const list = await api('/api/admin/enquiries');
    content.innerHTML = list.length ? `<div class="student-list">${list.map(e => `<article class="panel">
      <div class="order-top"><div><strong>${esc(e.name)}</strong> · ${esc(ETYPES[e.type] || e.type)} ${pill(e.status)}</div><span class="muted">${dt(e.created_at)}</span></div>
      <p><a href="tel:${esc(e.mobile)}">${esc(e.mobile)}</a> · <a target="_blank" rel="noopener" href="https://wa.me/91${esc(e.mobile)}">WhatsApp</a>${e.email ? ` · <a href="mailto:${esc(e.email)}">${esc(e.email)}</a>` : ''}</p>
      ${e.message ? `<p>${esc(e.message)}</p>` : ''}
      ${Object.keys(e.details).length ? `<dl class="mini-kv">${Object.entries(e.details).map(([k, v]) => `<dt>${esc(k.replace(/_/g, ' '))}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
      <div class="order-actions"><select data-es="${e.id}">${[['new', 'New'], ['in_progress', 'In progress'], ['closed', 'Closed']].map(([v, l]) => `<option value="${v}" ${v === e.status ? 'selected' : ''}>${l}</option>`).join('')}</select></div></article>`).join('')}</div>` : '<p class="empty-state">No enquiries yet.</p>';
    $$('[data-es]').forEach(s => s.addEventListener('change', async () => { try { await api(`/api/admin/enquiries/${s.dataset.es}`, { method: 'PATCH', body: { status: s.value } }); toast('Updated'); badges(); } catch (e) { fail(e); } }));
  };

  // ======================= Reports =======================
  let period = 'daily';
  VIEWS.reports = async () => {
    const r = await api(`/api/admin/reports?period=${period}`);
    const total = r.rows.reduce((a, x) => a + x.revenue, 0), orders = r.rows.reduce((a, x) => a + x.orders, 0);
    const labelFor = p => period === 'daily' ? new Date(p + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : p;
    content.innerHTML = `<div class="toolbar"><div class="seg">${[['daily', 'Daily (30 days)'], ['weekly', 'Weekly (26 weeks)'], ['monthly', 'Monthly (12 months)']].map(([v, l]) => `<button data-per="${v}" class="${period === v ? 'is-active' : ''}">${l}</button>`).join('')}</div>
      <a class="btn btn-outline btn-sm" data-csv>Download CSV</a></div>
      <div class="kpis three"><div class="kpi"><span>Revenue</span><strong>${inr(total)}</strong></div><div class="kpi"><span>Orders</span><strong>${orders}</strong></div><div class="kpi"><span>Average order</span><strong>${inr(orders ? Math.round(total / orders) : 0)}</strong></div></div>
      <section class="panel"><div class="panel-head"><h2>Revenue by ${period === 'daily' ? 'day' : period === 'weekly' ? 'week' : 'month'}</h2><span class="muted tiny-cell">Excludes cancelled orders</span></div>
        ${period === 'daily' ? barChart(r.rows.map(x => ({ ...x, day: x.period })), { days: 30 }) : barChart(r.rows, { labelKey: 'period' })}</section>
      <div class="admin-grid">
        <section class="panel scroll-x"><h2>Breakdown</h2><table class="list-table"><thead><tr><th>Period</th><th>Orders</th><th>Discounts</th><th style="text-align:right">Revenue</th></tr></thead><tbody>
          ${r.rows.length ? r.rows.slice().reverse().map(x => `<tr><td>${esc(labelFor(x.period))}</td><td>${x.orders}</td><td>${inr(x.discounts)}</td><td style="text-align:right">${inr(x.revenue)}</td></tr>`).join('') : '<tr><td colspan="4" class="muted">No sales yet.</td></tr>'}</tbody></table></section>
        <section class="panel"><h2>Top products</h2><table class="list-table"><tbody>${r.topProducts.map(p => `<tr><td>${esc(p.name)}</td><td>${p.qty} sold</td><td style="text-align:right">${inr(p.revenue)}</td></tr>`).join('') || '<tr><td class="muted">No sales yet.</td></tr>'}</tbody></table></section>
      </div>`;
    bindChart(content);
    $$('[data-per]').forEach(b => b.addEventListener('click', () => { period = b.dataset.per; refresh(); }));
    $('[data-csv]').addEventListener('click', () => {
      const csv = 'Period,Orders,Discounts,Revenue\n' + r.rows.map(x => `${x.period},${x.orders},${x.discounts},${x.revenue}`).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `vsb-sales-${period}.csv`; a.click();
    });
  };

  // ======================= Billing (counter / POS) =======================
  const MODES = [['cash', 'Cash'], ['upi', 'UPI'], ['card', 'Card'], ['split', 'Split']];
  const MODE_LABEL = { cash: 'Cash', upi: 'UPI', card: 'Card', split: 'Split' };
  const money = n => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const qtyText = (l) => /^1 kg$/i.test(l.variant) ? `${Number(l.qty) < 1 ? Math.round(l.qty * 1000) + ' g' : (+Number(l.qty).toFixed(3)) + ' kg'}` : `${+Number(l.qty).toFixed(3)} × ${l.variant || 'item'}`;
  const isKg = label => /^1\s*kg$/i.test(String(label || '').trim());
  const pos = {
    branch: Number(localStorage.getItem('vsb_branch')) === 2 ? 2 : 1,
    lines: [], discount: { type: 'flat', value: '' }, mobile: '', name: '', mode: 'cash', tendered: '', split: { cash: '', upi: '', card: '' },
    cat: 'All', q: '', catalogue: null, quote: null, last: null
  };
  let quoteTimer = 0, quoteSeq = 0;
  const posItems = () => pos.lines.map(l => ({ productId: l.productId || null, variant: l.variant, qty: l.qty, price: l.price, name: l.name, rate: l.rate }));

  VIEWS.billing = async () => {
    pos.catalogue = await api(`/api/admin/billing/catalogue?branch=${pos.branch}`);
    const st = pos.catalogue.settings;
    if (!st.branches.some(b => b.id === pos.branch)) pos.branch = 1;
    const cats = ['All', ...new Set(pos.catalogue.products.map(p => p.category))];
    content.innerHTML = `<div class="pos">
      <section class="panel pos-left">
        <div class="pos-head">
          ${st.branches.length > 1 ? `<div class="seg">${st.branches.map(b => `<button data-branch="${b.id}" class="${b.id === pos.branch ? 'is-active' : ''}">${esc(b.name)}</button>`).join('')}</div>` : `<strong>${esc(st.branches[0].name)}</strong>`}
          <input type="search" placeholder="Search item… (Enter adds)" value="${esc(pos.q)}" data-pos-q autocomplete="off">
        </div>
        <div class="pos-cats">${cats.map(c => `<button data-cat="${esc(c)}" class="${c === pos.cat ? 'is-active' : ''}">${esc(c)}</button>`).join('')}</div>
        <div class="pos-grid" data-pos-grid></div>
        <button class="btn btn-outline btn-sm" data-loose>+ Loose item (not in the list)</button>
      </section>
      <section class="panel pos-right" data-pos-bill></section>
    </div><button class="btn btn-primary pos-jump" data-pos-jump hidden></button>`;
    drawGrid();
    drawBill();
    $$('[data-branch]').forEach(b => b.addEventListener('click', () => {
      if (pos.lines.length && !confirm('Switch branch? The current bill stays, but stock will be taken from the other branch.')) return;
      pos.branch = Number(b.dataset.branch); localStorage.setItem('vsb_branch', pos.branch); refresh();
    }));
    $$('[data-cat]').forEach(b => b.addEventListener('click', () => { pos.cat = b.dataset.cat; $$('[data-cat]').forEach(x => x.classList.toggle('is-active', x === b)); drawGrid(); }));
    const qi = $('[data-pos-q]');
    qi.addEventListener('input', () => { pos.q = qi.value; drawGrid(); });
    qi.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const first = $('[data-pid]', $('[data-pos-grid]'));
      if (first) { pickProduct(Number(first.dataset.pid)); qi.value = ''; pos.q = ''; drawGrid(); }
    });
    $('[data-loose]').addEventListener('click', looseItem);
    $('[data-pos-jump]').addEventListener('click', () => $('[data-pos-bill]').scrollIntoView({ behavior: 'smooth' }));
    if (matchMedia('(min-width: 900px)').matches) qi.focus();
  };

  function priceText(p) {
    if (!p.variants.length) return 'Enter price';
    if (p.variants.length === 1) return isKg(p.variants[0].label) ? `${inr(p.variants[0].price)} / kg` : `${inr(p.variants[0].price)}${/^(1 piece|each)$/i.test(p.variants[0].label) ? '' : ' · ' + esc(p.variants[0].label)}`;
    return `from ${inr(Math.min(...p.variants.map(v => v.price)))}`;
  }
  function drawGrid() {
    const q = pos.q.trim().toLowerCase();
    const list = pos.catalogue.products.filter(p => (pos.cat === 'All' || p.category === pos.cat) && (!q || p.name.toLowerCase().includes(q)));
    $('[data-pos-grid]').innerHTML = list.length ? list.map(p => {
      const s = p.stock;
      const stockTag = s ? `<em class="${s.qty <= 0 ? 'out' : s.qty <= s.low ? 'low' : ''}">${+Number(s.qty).toFixed(3)} left</em>` : '';
      return `<button class="pos-item" data-pid="${p.id}"><img src="${esc(p.image || '/img/products/placeholder.svg')}" alt="" loading="lazy" decoding="async"><div class="pi-text"><strong>${esc(p.name)}</strong><span>${priceText(p)}</span>${stockTag}</div></button>`;
    }).join('') : '<p class="muted">No items match. Use “Loose item” for anything not in the list.</p>';
    $$('[data-pid]').forEach(b => b.addEventListener('click', () => pickProduct(Number(b.dataset.pid))));
  }

  function addLine(line) {
    const same = !line.weighed && pos.lines.find(l => l.productId && l.productId === line.productId && l.variant === line.variant && l.price === line.price);
    if (same) same.qty = Math.round((same.qty + line.qty) * 1000) / 1000;
    else pos.lines.push({ key: Math.random().toString(36).slice(2), ...line });
    drawBill();
  }

  function pickProduct(id) {
    const p = pos.catalogue.products.find(x => x.id === id);
    if (!p) return;
    if (!p.variants.length) return askPrice(p);
    if (p.variants.length === 1) return isKg(p.variants[0].label) ? askWeight(p, p.variants[0]) : addLine({ productId: p.id, name: p.name, variant: p.variants[0].label, price: p.variants[0].price, qty: 1, rate: p.rate });
    openModal(`<h2>${esc(p.name)}</h2><p class="muted">Choose a size</p><div class="pos-choices">${p.variants.map((v, i) => `<button class="btn btn-outline" data-vi="${i}">${esc(v.label)} · ${inr(v.price)}</button>`).join('')}</div>`);
    $$('[data-vi]').forEach(b => b.addEventListener('click', () => {
      const v = p.variants[Number(b.dataset.vi)];
      closeModal();
      addLine({ productId: p.id, name: p.name, variant: v.label, price: v.price, qty: 1, rate: p.rate });
    }));
  }

  function askWeight(p, v) {
    const quick = [100, 250, 500, 750, 1000, 2000];
    openModal(`<h2>${esc(p.name)}</h2><p class="muted">${inr(v.price)} per kg. Tap a weight or type the scale reading.</p>
      <div class="pos-choices">${quick.map(g => `<button class="btn btn-outline" data-g="${g}">${g < 1000 ? g + ' g' : g / 1000 + ' kg'} · ${money(v.price * g / 1000)}</button>`).join('')}</div>
      <form class="form" data-wform><div class="field-row"><label class="field"><span>Weight in grams</span><input name="g" type="number" min="1" step="1" inputmode="numeric" placeholder="e.g. 350" required></label>
      <label class="field"><span>Amount</span><input data-wamt readonly value="—"></label></div><button class="btn btn-primary">Add to bill</button></form>`);
    const add = g => { closeModal(); addLine({ productId: p.id, name: p.name, variant: v.label, price: v.price, qty: Math.round(g) / 1000, weighed: true, rate: p.rate }); };
    $$('[data-g]').forEach(b => b.addEventListener('click', () => add(Number(b.dataset.g))));
    const f = $('[data-wform]');
    f.g.focus();
    f.g.addEventListener('input', () => { $('[data-wamt]').value = f.g.value > 0 ? money(v.price * f.g.value / 1000) : '—'; });
    f.addEventListener('submit', e => { e.preventDefault(); if (f.g.value > 0) add(Number(f.g.value)); });
  }

  function askPrice(p) {
    openModal(`<h2>${esc(p.name)}</h2><p class="muted">This item has no fixed price in Products. Enter today's price.</p>` + formHTML([
      { name: 'price', label: 'Price ₹ (each)', type: 'number', attrs: 'required min="0" step="0.01" inputmode="decimal"' },
      { name: 'qty', label: 'Quantity', type: 'number', value: 1, attrs: 'required min="0.001" step="any"' },
      { name: 'variant', label: 'Size / note (optional)', value: '' }], 'Add to bill'));
    bindModalForm(async d => {
      if (!(Number(d.price) >= 0) || d.price === '') throw new Error('Enter a price.');
      addLine({ productId: p.id, name: p.name, variant: d.variant.trim(), price: Number(d.price), qty: Number(d.qty) || 1, rate: p.rate, custom: true });
    });
  }

  function looseItem() {
    const st = pos.catalogue.settings;
    openModal('<h2>Loose item</h2><p class="muted">For anything not in Products. It is not counted in stock.</p>' + formHTML([
      { name: 'name', label: 'Item name', attrs: 'required maxlength="80"' },
      { name: 'price', label: 'Price ₹ (each)', type: 'number', attrs: 'required min="0" step="0.01" inputmode="decimal"' },
      { name: 'qty', label: 'Quantity', type: 'number', value: 1, attrs: 'required min="0.001" step="any"' },
      ...(st.gst.mode !== 'off' ? [{ name: 'rate', label: 'GST rate', type: 'select', value: st.gst.defaultRate, options: [0, 5, 12, 18, 28].map(n => [n, n + '%']) }] : [])], 'Add to bill'));
    bindModalForm(async d => {
      if (!d.name.trim()) throw new Error('Enter the item name.');
      addLine({ productId: null, name: d.name.trim(), variant: '', price: Number(d.price), qty: Number(d.qty) || 1, rate: Number(d.rate ?? st.gst.defaultRate), custom: true });
    });
  }

  function drawBill() {
    const box = $('[data-pos-bill]');
    if (!box) return;
    const st = pos.catalogue.settings;
    const stockOf = id => (pos.catalogue.products.find(p => p.id === id) || {}).stock;
    box.innerHTML = `<div class="panel-head"><h2>Bill</h2>${pos.lines.length ? '<button class="link-btn" data-clear>Clear</button>' : ''}</div>
      ${pos.lines.length ? `<ul class="pos-lines">${pos.lines.map(l => {
        const s = l.productId && stockOf(l.productId);
        const img = (l.productId && (pos.catalogue.products.find(p => p.id === l.productId) || {}).image) || '/img/products/placeholder.svg';
        return `<li data-key="${l.key}"><img class="pl-img" src="${esc(img)}" alt="">
          <div class="pl-name"><strong>${esc(l.name)}</strong><span>${l.weighed ? `${inr(l.price)}/kg` : `${esc(l.variant || '')}${l.variant ? ' · ' : ''}${money(l.price)}`}</span>${s && s.qty - l.qty < 0 ? `<em class="warn">Stock shows ${+Number(s.qty).toFixed(3)} left</em>` : ''}</div>
          <div class="pl-qty">${l.weighed ? `<input type="number" min="1" step="1" value="${Math.round(l.qty * 1000)}" data-grams aria-label="Grams"><small>g</small>`
            : `<button data-dec aria-label="Less">−</button><input type="number" min="0.001" step="any" value="${l.qty}" data-qty aria-label="Quantity"><button data-inc aria-label="More">+</button>`}</div>
          <div class="pl-amt">${money(l.price * l.qty)}</div>
          <button class="icon-del" data-rm aria-label="Remove">✕</button></li>`;
      }).join('')}</ul>` : '<p class="empty-state pos-empty">Tap items on the left to start a bill.</p>'}
      <div class="pos-disc"><label>Discount</label><input type="number" min="0" step="any" value="${esc(pos.discount.value)}" data-disc placeholder="0">
        <div class="seg">${[['flat', '₹'], ['percent', '%']].map(([v, l]) => `<button data-dt="${v}" class="${pos.discount.type === v ? 'is-active' : ''}">${l}</button>`).join('')}</div></div>
      <div class="pos-totals" data-totals></div>
      <div class="field-row pos-cust"><label class="field"><span>Customer mobile <em>(optional${st.billing_points ? ', earns points if registered' : ''})</em></span><input type="tel" inputmode="numeric" maxlength="14" value="${esc(pos.mobile)}" data-mobile></label>
        <label class="field"><span>Customer name <em>(optional)</em></span><input value="${esc(pos.name)}" data-cname maxlength="80"></label></div>
      <div class="pos-pay"><div class="seg seg-pay">${MODES.map(([v, l]) => `<button data-mode="${v}" class="${pos.mode === v ? 'is-active' : ''}">${l}</button>`).join('')}</div><div data-paybox></div></div>
      <p class="form-error" data-pos-err hidden></p>
      <div class="pos-actions"><button class="btn btn-primary" data-save="print" ${pos.lines.length ? '' : 'disabled'}>Save &amp; print</button><button class="btn btn-outline" data-save="" ${pos.lines.length ? '' : 'disabled'}>Save without printing</button></div>
      ${pos.last ? `<div class="pos-last"><span>Last bill <strong class="mono">${esc(pos.last.bill_no)}</strong> · ${money(pos.last.total)}${pos.last.paid_cash && pos.last.cash_tendered > pos.last.total ? ` · Change <strong>${money(pos.last.cash_tendered - pos.last.total)}</strong>` : ''}</span>
        <button class="link-btn" data-reprint>Print again</button>${pos.last.mobile ? `<a class="link-btn" target="_blank" rel="noopener" href="${waLink(pos.last, st)}">Send on WhatsApp</a>` : ''}</div>` : ''}`;

    const line = el => pos.lines.find(l => l.key === el.closest('[data-key]').dataset.key);
    $$('[data-rm]', box).forEach(b => b.addEventListener('click', () => { pos.lines = pos.lines.filter(l => l !== line(b)); drawBill(); }));
    $$('[data-inc]', box).forEach(b => b.addEventListener('click', () => { const l = line(b); l.qty = Math.floor(l.qty) + 1; drawBill(); }));
    $$('[data-dec]', box).forEach(b => b.addEventListener('click', () => { const l = line(b); if (l.qty > 1) { l.qty = Math.ceil(l.qty) - 1; drawBill(); } }));
    $$('[data-qty]', box).forEach(i => i.addEventListener('change', () => { const l = line(i); const v = Number(i.value); if (v > 0) l.qty = Math.round(v * 1000) / 1000; drawBill(); }));
    $$('[data-grams]', box).forEach(i => i.addEventListener('change', () => { const l = line(i); const v = Number(i.value); if (v > 0) l.qty = Math.round(v) / 1000; drawBill(); }));
    const clear = $('[data-clear]', box);
    if (clear) clear.addEventListener('click', () => { if (confirm('Clear this bill?')) resetBill(); });
    $('[data-disc]', box).addEventListener('input', e => { pos.discount.value = e.target.value; requestQuote(); });
    $$('[data-dt]', box).forEach(b => b.addEventListener('click', () => { pos.discount.type = b.dataset.dt; drawBill(); }));
    $('[data-mobile]', box).addEventListener('input', e => { pos.mobile = e.target.value; });
    $('[data-cname]', box).addEventListener('input', e => { pos.name = e.target.value; });
    $$('[data-mode]', box).forEach(b => b.addEventListener('click', () => { pos.mode = b.dataset.mode; $$('[data-mode]', box).forEach(x => x.classList.toggle('is-active', x === b)); drawPay(); }));
    $$('[data-save]', box).forEach(b => b.addEventListener('click', () => saveBill(!!b.dataset.save)));
    const rp = $('[data-reprint]', box);
    if (rp) rp.addEventListener('click', () => printReceipt(pos.last, st));
    drawPay();
    requestQuote();
    const jump = $('[data-pos-jump]');
    if (jump) { const n = pos.lines.length; jump.hidden = !n; jump.textContent = `View bill · ${n} item${n === 1 ? '' : 's'} · ${money(pos.lines.reduce((a, l) => a + l.price * l.qty, 0))}`; }
  }

  function drawPay() {
    const box = $('[data-paybox]');
    if (!box) return;
    const total = pos.quote ? pos.quote.total : 0;
    if (pos.mode === 'cash') {
      box.innerHTML = `<div class="field-row"><label class="field"><span>Cash received ₹</span><input type="number" min="0" step="any" inputmode="decimal" value="${esc(pos.tendered)}" data-tendered></label>
        <div class="field"><span>Change to return</span><output class="pos-change" data-change>—</output></div></div>`;
      const upd = () => { const t = Number(pos.tendered); $('[data-change]', box).textContent = t > 0 ? (t >= total ? money(t - total) : `Short by ${money(total - t)}`) : '—'; };
      $('[data-tendered]', box).addEventListener('input', e => { pos.tendered = e.target.value; upd(); });
      upd();
    } else if (pos.mode === 'split') {
      box.innerHTML = `<div class="field-row three">${['cash', 'upi', 'card'].map(k => `<label class="field"><span>${MODE_LABEL[k]} ₹</span><input type="number" min="0" step="any" inputmode="decimal" value="${esc(pos.split[k])}" data-split="${k}"></label>`).join('')}</div><p class="tiny muted" data-split-left></p>`;
      const upd = () => { const s = ['cash', 'upi', 'card'].reduce((a, k) => a + (Number(pos.split[k]) || 0), 0); const left = Math.round((total - s) * 100) / 100; $('[data-split-left]', box).textContent = left ? (left > 0 ? `${money(left)} still to split` : `${money(-left)} too much`) : 'Split matches the bill ✓'; };
      $$('[data-split]', box).forEach(i => i.addEventListener('input', () => { pos.split[i.dataset.split] = i.value; upd(); }));
      upd();
    } else box.innerHTML = `<p class="tiny muted">Take ${money(total)} by ${MODE_LABEL[pos.mode]}, then save.</p>`;
  }

  function requestQuote() {
    clearTimeout(quoteTimer);
    const box = $('[data-totals]');
    if (!pos.lines.length) { pos.quote = null; if (box) box.innerHTML = ''; return; }
    quoteTimer = setTimeout(async () => {
      const seq = ++quoteSeq;
      try {
        const q = await api('/api/admin/billing/quote', { method: 'POST', body: { items: posItems(), discount: pos.discount } });
        if (seq !== quoteSeq) return;
        pos.quote = q;
        const b = $('[data-totals]'); if (!b) return;
        const row = (l, v, cls = '') => `<div class="${cls}"><span>${l}</span><span>${v}</span></div>`;
        b.innerHTML = (q.errors.length ? `<p class="form-error">${esc(q.errors[0])}</p>` : '') +
          row('Items', money(q.gross)) + (q.discount ? row('Discount', '−' + money(q.discount), 'disc') : '') +
          (q.gstMode !== 'off' ? row(q.gstMode === 'inclusive' ? 'Taxable value' : 'Before GST', money(q.taxable), 'muted') + row('CGST', money(q.cgst), 'muted') + row('SGST', money(q.sgst), 'muted') : '') +
          (q.roundOff ? row('Round off', (q.roundOff > 0 ? '+' : '') + money(q.roundOff), 'muted') : '') + row('Total', money(q.total), 'grand');
        drawPay();
      } catch (e) { fail(e); }
    }, 150);
  }

  function resetBill() {
    Object.assign(pos, { lines: [], discount: { type: 'flat', value: '' }, mobile: '', name: '', mode: 'cash', tendered: '', split: { cash: '', upi: '', card: '' }, quote: null });
    drawBill();
  }

  let saving = false;
  async function saveBill(print) {
    if (saving) return;
    const err = $('[data-pos-err]'); err.hidden = true;
    if (pos.mode === 'cash' && pos.tendered !== '' && pos.quote && Number(pos.tendered) < pos.quote.total) { err.textContent = 'Cash received is less than the bill total.'; err.hidden = false; return; }
    saving = true;
    $$('[data-save]').forEach(b => { b.disabled = true; });
    try {
      const r = await api('/api/admin/billing/bills', { method: 'POST', body: {
        branch: pos.branch, items: posItems(), discount: pos.discount, mobile: pos.mobile, customer_name: pos.name,
        payment_mode: pos.mode, cash_tendered: pos.tendered, payments: pos.split } });
      pos.last = r.bill;
      const st = pos.catalogue.settings;
      if (print) printReceipt(r.bill, st);
      toast(`Bill ${r.bill.bill_no} saved: ${money(r.bill.total)}`);
      resetBill();
      // Refresh stock numbers on the item buttons.
      api(`/api/admin/billing/catalogue?branch=${pos.branch}`).then(c => { pos.catalogue = c; if (current === 'billing') { drawGrid(); } }).catch(() => {});
    } catch (e) { err.textContent = e.message; err.hidden = false; $$('[data-save]').forEach(b => { b.disabled = false; }); }
    saving = false;
  }

  // ---------- Receipts ----------
  function branchInfo(st, id) { return st.branches.find(b => b.id === id) || { name: `Branch ${id}`, address: '' }; }
  function receiptHTML(b, st) {
    const br = branchInfo(st, b.branch);
    const gst = b.gst_mode !== 'off';
    const t = new Date(b.created_at.replace(' ', 'T') + 'Z');
    const rates = {};
    b.items.forEach(l => { const g = rates[l.rate] = rates[l.rate] || { taxable: 0, cgst: 0, sgst: 0 }; g.taxable += l.taxable; g.cgst += l.cgst; g.sgst += l.sgst; });
    const row = (a, v, cls = '') => `<tr class="${cls}"><td>${a}</td><td class="r">${v}</td></tr>`;
    return `<div class="rcpt">
      ${b.status === 'void' ? '<p class="c rv">*** CANCELLED ***</p>' : ''}
      <p class="c rb">${esc(st.business_name)}</p>
      <p class="c">${esc(br.address || br.name)}</p>
      ${st.phone ? `<p class="c">Ph: ${esc(st.phone)}</p>` : ''}
      ${gst && st.gstin ? `<p class="c">GSTIN: ${esc(st.gstin)}</p>` : ''}${st.fssai ? `<p class="c">FSSAI: ${esc(st.fssai)}</p>` : ''}
      <p class="c rb">${gst && st.gstin ? 'TAX INVOICE' : 'BILL'}</p>
      <table><tr><td>Bill: ${esc(b.bill_no)}</td><td class="r">${t.toLocaleDateString('en-IN')}</td></tr><tr><td>${esc(br.name)}</td><td class="r">${t.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td></tr>
      ${b.customer_name || b.mobile ? `<tr><td colspan="2">Customer: ${esc(b.customer_name)} ${esc(b.mobile)}</td></tr>` : ''}</table>
      <hr><table class="ri"><tr class="rh"><td>Item</td><td class="r">Qty</td><td class="r">Amt</td></tr>
      ${b.items.map(l => `<tr><td colspan="3">${esc(l.name)}${l.variant && !isKg(l.variant) ? ` (${esc(l.variant)})` : ''}${gst && l.hsn ? ` <small>HSN ${esc(l.hsn)}</small>` : ''}</td></tr>
        <tr><td class="rs">${isKg(l.variant) ? `@ ${money(l.price)}/kg` : `@ ${money(l.price)}`}${gst ? ` · GST ${l.rate}%` : ''}</td><td class="r">${isKg(l.variant) ? qtyText(l) : +Number(l.qty).toFixed(3)}</td><td class="r">${money(l.amount)}</td></tr>`).join('')}</table>
      <hr><table>${row('Items total', money(b.gross))}${b.discount ? row('Discount', '−' + money(b.discount)) : ''}
      ${gst ? Object.entries(rates).map(([r, g]) => row(`Taxable @${r}%`, money(g.taxable)) + (Number(r) ? row(`CGST ${Number(r) / 2}%`, money(g.cgst)) + row(`SGST ${Number(r) / 2}%`, money(g.sgst)) : '')).join('') : ''}
      ${b.round_off ? row('Round off', money(b.round_off)) : ''}${row('TOTAL', money(b.total), 'rt')}</table>
      <hr><table>${b.payment_mode === 'split' ? ['cash', 'upi', 'card'].filter(k => b['paid_' + k]).map(k => row(MODE_LABEL[k], money(b['paid_' + k]))).join('') : row(`Paid by ${MODE_LABEL[b.payment_mode]}`, money(b.total))}
      ${b.cash_tendered > (b.payment_mode === 'split' ? b.paid_cash : b.total) ? row('Cash received', money(b.cash_tendered)) + row('Change', money(b.cash_tendered - (b.payment_mode === 'split' ? b.paid_cash : b.total))) : ''}
      ${gst && b.gst_mode === 'inclusive' ? '<tr><td colspan="2" class="rs">Prices include GST</td></tr>' : ''}
      ${b.points_awarded ? `<tr><td colspan="2" class="rs">Loyalty points earned: ${b.points_awarded}</td></tr>` : ''}</table>
      ${st.receipt_footer ? `<p class="c rf">${esc(st.receipt_footer)}</p>` : ''}</div>`;
  }
  function printHTML(html, width) {
    const area = $('[data-print-area]');
    area.innerHTML = `<style>@page { size: ${width ? width + 'mm auto' : 'A4'}; margin: ${width ? '0' : '12mm'}; }</style>` + html;
    area.style.setProperty('--rw', width ? `${width - 6}mm` : '100%');
    document.body.classList.add('printing');
    setTimeout(() => { window.print(); document.body.classList.remove('printing'); }, 50);
  }
  const printReceipt = (b, st) => printHTML(receiptHTML(b, st), st.receipt_width);
  function waLink(b, st) {
    const lines = [`*${st.business_name}*`, `Bill ${b.bill_no} · ${new Date(b.created_at.replace(' ', 'T') + 'Z').toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`, '',
      ...b.items.map(l => `${l.name}${l.variant && !isKg(l.variant) ? ` (${l.variant})` : ''} — ${isKg(l.variant) ? qtyText(l) : '× ' + (+Number(l.qty).toFixed(3))} — ${money(l.amount)}`), '',
      ...(b.discount ? [`Discount: −${money(b.discount)}`] : []),
      ...(b.gst_mode !== 'off' ? [`GST (CGST ${money(b.cgst)} + SGST ${money(b.sgst)})${b.gst_mode === 'inclusive' ? ' included' : ''}`] : []),
      `*Total: ${money(b.total)}* (${MODE_LABEL[b.payment_mode]})`,
      ...(b.points_awarded ? [`You earned ${b.points_awarded} loyalty points.`] : []), '', st.receipt_footer || 'Thank you!'];
    return `https://wa.me/91${encodeURIComponent(b.mobile)}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  // ======================= Bills & day end =======================
  const istToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const billFilter = { from: '', to: '', branch: 0, q: '' };
  VIEWS.bills = async () => {
    if (!billFilter.from) billFilter.from = billFilter.to = istToday();
    const d = await api(`/api/admin/billing/bills?from=${billFilter.from}&to=${billFilter.to}&branch=${billFilter.branch}&q=${encodeURIComponent(billFilter.q)}`);
    const st = d.settings, s = d.summary;
    const gstOn = st.gst.mode !== 'off' || s.cgst > 0;
    const range = d.from === d.to ? new Date(d.from + 'T00:00:00').toLocaleDateString('en-IN', { dateStyle: 'medium' }) : `${new Date(d.from + 'T00:00:00').toLocaleDateString('en-IN', { dateStyle: 'medium' })} – ${new Date(d.to + 'T00:00:00').toLocaleDateString('en-IN', { dateStyle: 'medium' })}`;
    content.innerHTML = `<div class="toolbar bills-filter">
        <div class="seg">${[['today', 'Today'], ['yesterday', 'Yesterday'], ['month', 'This month'], ['lastmonth', 'Last month']].map(([v, l]) => `<button data-qr="${v}">${l}</button>`).join('')}</div>
        <label>From <input type="date" value="${d.from}" data-from></label><label>To <input type="date" value="${d.to}" data-to></label>
        ${st.branches.length > 1 ? `<select data-bbranch><option value="0">Both branches</option>${st.branches.map(b => `<option value="${b.id}" ${billFilter.branch === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>` : ''}
        <input type="search" placeholder="Bill no., mobile, name" value="${esc(billFilter.q)}" data-bq>
      </div>
      <div class="kpis">
        <div class="kpi"><span>Sales</span><strong>${inr(Math.round(s.total))}</strong><em>${s.bills} bill${s.bills === 1 ? '' : 's'}${s.voided ? ` · ${s.voided} cancelled` : ''}</em></div>
        <div class="kpi"><span>Cash</span><strong>${inr(Math.round(s.cash))}</strong><em>Should be in the drawer</em></div>
        <div class="kpi"><span>UPI</span><strong>${inr(Math.round(s.upi))}</strong></div>
        <div class="kpi"><span>Card</span><strong>${inr(Math.round(s.card))}</strong></div>
        <div class="kpi"><span>Discounts</span><strong>${inr(Math.round(s.discount))}</strong></div>
        <div class="kpi"><span>GST collected</span><strong>${inr(Math.round(s.cgst + s.sgst))}</strong><em>CGST ${money(s.cgst)} · SGST ${money(s.sgst)}</em></div>
      </div>
      <div class="toolbar"><span class="muted">${esc(range)} · ${billFilter.branch ? esc(branchInfo(st, billFilter.branch).name) : 'All branches'}</span>
        <div class="btn-row"><button class="btn btn-primary btn-sm" data-dayend>Print day-end report</button><button class="btn btn-outline btn-sm" data-csv-bills>Bills CSV</button><button class="btn btn-outline btn-sm" data-csv-items>Item-wise CSV</button>${gstOn ? '<button class="btn btn-outline btn-sm" data-csv-gst>GST summary CSV</button>' : ''}</div></div>
      <div class="admin-grid">
        <section class="panel scroll-x"><h2>Bills</h2>${d.bills.length ? `<table class="list-table"><thead><tr><th>Bill</th><th>Time</th><th>Customer</th><th>Paid by</th><th style="text-align:right">Total</th><th></th></tr></thead><tbody>
          ${d.bills.map(b => `<tr class="${b.status === 'void' ? 'is-void' : ''}"><td class="mono">${esc(b.bill_no)}${b.status === 'void' ? ' <span class="status-pill s-cancelled">Cancelled</span>' : ''}</td>
            <td>${dt(b.created_at)}</td><td>${esc(b.customer_name || '')}${b.mobile ? `<br><span class="muted tiny-cell">${esc(b.mobile)}</span>` : ''}</td><td>${MODE_LABEL[b.payment_mode]}</td>
            <td style="text-align:right">${money(b.total)}</td><td class="actions"><button class="btn btn-outline btn-sm" data-view="${b.id}">View</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted">No bills in this period.</p>'}</section>
        <div class="stack">
          ${gstOn ? `<section class="panel"><h2>GST summary</h2><table class="list-table"><thead><tr><th>Rate</th><th style="text-align:right">Taxable</th><th style="text-align:right">CGST</th><th style="text-align:right">SGST</th></tr></thead><tbody>
            ${d.gst.map(g => `<tr><td>${g.rate}%</td><td style="text-align:right">${money(g.taxable)}</td><td style="text-align:right">${money(g.cgst)}</td><td style="text-align:right">${money(g.sgst)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">No sales.</td></tr>'}</tbody></table></section>` : ''}
          <section class="panel"><h2>Items sold</h2><table class="list-table"><tbody>${d.items.map(i => `<tr><td>${esc(i.name)}${i.variant && !isKg(i.variant) ? ` <span class="muted">(${esc(i.variant)})</span>` : ''}</td><td>${isKg(i.variant) ? qtyText(i) : +i.qty.toFixed(3)}</td><td style="text-align:right">${money(i.total)}</td></tr>`).join('') || '<tr><td class="muted">No sales.</td></tr>'}</tbody></table></section>
        </div>
      </div>`;
    const go = () => refresh();
    $$('[data-qr]').forEach(b => b.addEventListener('click', () => {
      const t = istToday(), [y, m] = t.split('-').map(Number);
      const ymd = (yy, mm, dd) => `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
      const last = (yy, mm) => new Date(yy, mm, 0).getDate();
      if (b.dataset.qr === 'today') billFilter.from = billFilter.to = t;
      if (b.dataset.qr === 'yesterday') { const x = new Date(t + 'T12:00:00'); x.setDate(x.getDate() - 1); billFilter.from = billFilter.to = ymd(x.getFullYear(), x.getMonth() + 1, x.getDate()); }
      if (b.dataset.qr === 'month') { billFilter.from = ymd(y, m, 1); billFilter.to = t; }
      if (b.dataset.qr === 'lastmonth') { const ly = m === 1 ? y - 1 : y, lm = m === 1 ? 12 : m - 1; billFilter.from = ymd(ly, lm, 1); billFilter.to = ymd(ly, lm, last(ly, lm)); }
      go();
    }));
    $('[data-from]').addEventListener('change', e => { billFilter.from = e.target.value; if (billFilter.to < billFilter.from) billFilter.to = billFilter.from; go(); });
    $('[data-to]').addEventListener('change', e => { billFilter.to = e.target.value; if (billFilter.to < billFilter.from) billFilter.from = billFilter.to; go(); });
    const bb = $('[data-bbranch]'); if (bb) bb.addEventListener('change', () => { billFilter.branch = Number(bb.value); go(); });
    let t; $('[data-bq]').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { billFilter.q = e.target.value; refresh().then(() => { const i = $('[data-bq]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 350); });
    $$('[data-view]').forEach(b => b.addEventListener('click', () => viewBill(d.bills.find(x => x.id === Number(b.dataset.view)), st)));
    const csv = (name, head, rows) => { const q = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([[head, ...rows].map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' })); a.download = `${name}-${d.from}_to_${d.to}.csv`; a.click(); };
    $('[data-csv-bills]').addEventListener('click', () => csv('vsb-bills', ['Bill no', 'Date', 'Branch', 'Customer', 'Mobile', 'Items total', 'Discount', 'Taxable', 'CGST', 'SGST', 'Round off', 'Total', 'Cash', 'UPI', 'Card', 'Status'],
      d.bills.slice().reverse().map(b => [b.bill_no, b.bill_date, branchInfo(st, b.branch).name, b.customer_name, b.mobile, b.gross, b.discount, b.taxable, b.cgst, b.sgst, b.round_off, b.total, b.paid_cash, b.paid_upi, b.paid_card, b.status === 'void' ? 'Cancelled' : 'Paid'])));
    $('[data-csv-items]').addEventListener('click', () => csv('vsb-items-sold', ['Item', 'Size', 'Quantity', 'Amount'], d.items.map(i => [i.name, i.variant, i.qty, i.total])));
    const cg = $('[data-csv-gst]'); if (cg) cg.addEventListener('click', () => csv('vsb-gst-summary', ['GST rate %', 'Taxable value', 'CGST', 'SGST', 'Total'], d.gst.map(g => [g.rate, g.taxable, g.cgst, g.sgst, g.total])));
    $('[data-dayend]').addEventListener('click', () => printHTML(dayEndHTML(d, range), st.receipt_width));
  };

  function dayEndHTML(d, range) {
    const st = d.settings, s = d.summary;
    const row = (a, v, cls = '') => `<tr class="${cls}"><td>${a}</td><td class="r">${v}</td></tr>`;
    return `<div class="rcpt"><p class="c rb">${esc(st.business_name)}</p><p class="c rb">DAY-END REPORT</p><p class="c">${esc(range)}</p>
      <p class="c">${d.branch ? esc(branchInfo(st, d.branch).name) : 'All branches'}</p><p class="c">Printed ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p><hr>
      <table>${row('Bills', s.bills)}${s.voided ? row('Cancelled bills', s.voided) : ''}${row('Items total', money(s.gross))}${row('Discounts', '−' + money(s.discount))}
      ${s.cgst || s.sgst ? row('Taxable value', money(s.taxable)) + row('CGST', money(s.cgst)) + row('SGST', money(s.sgst)) : ''}${row('Round off', money(s.roundOff))}${row('NET SALES', money(s.total), 'rt')}</table><hr>
      <table>${row('Cash', money(s.cash))}${row('UPI', money(s.upi))}${row('Card', money(s.card))}</table>
      ${d.gst.length && (s.cgst || s.sgst) ? `<hr><p class="rb">GST by rate</p><table>${d.gst.map(g => row(`${g.rate}% on ${money(g.taxable)}`, money(g.cgst + g.sgst))).join('')}</table>` : ''}
      <hr><p class="rb">Items sold</p><table class="ri">${d.items.map(i => `<tr><td>${esc(i.name)}${i.variant && !isKg(i.variant) ? ` (${esc(i.variant)})` : ''}</td><td class="r">${isKg(i.variant) ? qtyText(i) : +i.qty.toFixed(3)}</td><td class="r">${money(i.total)}</td></tr>`).join('')}</table>
      <hr><p>Cash counted: ____________</p><p>Signature: ____________</p></div>`;
  }

  function viewBill(b, st) {
    openModal(`<h2>Bill ${esc(b.bill_no)}</h2>${b.status === 'void' ? `<p class="form-error">Cancelled: ${esc(b.void_reason)}</p>` : ''}
      <div class="rcpt-preview">${receiptHTML(b, st)}</div>
      <div class="btn-row"><button class="btn btn-primary btn-sm" data-pr>Print</button>${b.mobile ? `<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="${waLink(b, st)}">Send on WhatsApp</a>` : ''}
      ${b.status !== 'void' ? '<button class="btn btn-outline btn-sm danger" data-void>Cancel this bill</button>' : ''}</div>`);
    $('[data-pr]').addEventListener('click', () => printReceipt(b, st));
    const v = $('[data-void]');
    if (v) v.addEventListener('click', async () => {
      const reason = prompt('Why is this bill being cancelled? (kept on record)');
      if (!reason || !reason.trim()) return;
      try { await api(`/api/admin/billing/bills/${b.id}/void`, { method: 'POST', body: { reason } }); closeModal(); toast('Bill cancelled. Stock and points were reversed.'); refresh(); } catch (e) { fail(e); }
    });
  }

  // ======================= Stock =======================
  const stockView = { branch: Number(localStorage.getItem('vsb_branch')) === 2 ? 2 : 1, q: '', only: false };
  const fmtQ = (q) => q === null ? '—' : +Number(q).toFixed(3);
  VIEWS.stock = async () => {
    const [list, cat] = await Promise.all([api(`/api/admin/billing/stock?branch=${stockView.branch}`), api(`/api/admin/billing/catalogue?branch=${stockView.branch}`)]);
    const st = cat.settings;
    const low = list.filter(p => p.tracked && p.qty <= p.low);
    content.innerHTML = `<div class="toolbar">
        ${st.branches.length > 1 ? `<div class="seg">${st.branches.map(b => `<button data-sb="${b.id}" class="${b.id === stockView.branch ? 'is-active' : ''}">${esc(b.name)}</button>`).join('')}</div>` : ''}
        <input type="search" placeholder="Search products" value="${esc(stockView.q)}" data-sq>
        <label class="toggle"><input type="checkbox" data-only ${stockView.only ? 'checked' : ''}> <span>Only items I track</span></label></div>
      <p class="muted">Turn on tracking for the items you want to count. Each bill takes sold items out of this branch's stock automatically; cancelling a bill puts them back. Stock is counted in each product's first size (for example kg or pieces).</p>
      ${low.length ? `<div class="admin-alert"><strong>${low.length} item${low.length === 1 ? ' is' : 's are'} low or out of stock:</strong> ${low.map(p => `${esc(p.name)} (${fmtQ(p.qty)})`).join(', ')}</div>` : ''}
      <div class="panel scroll-x"><table class="list-table admin-table"><thead><tr><th>Product</th><th>Unit</th><th>In stock</th><th>Alert below</th><th>Sold (7 days)</th><th></th></tr></thead><tbody>
      ${list.map(p => `<tr data-srow="${esc(p.name.toLowerCase())} ${esc(p.category.toLowerCase())}" data-tracked="${p.tracked ? 1 : 0}">
        <td><strong>${esc(p.name)}</strong><br><span class="muted tiny-cell">${esc(p.category)}${p.available ? '' : ' · hidden from billing'}</span></td>
        <td>${esc(p.unit)}</td>
        <td>${p.tracked ? `<strong class="${p.qty <= 0 ? 'stock-out' : p.qty <= p.low ? 'stock-low' : ''}">${fmtQ(p.qty)}</strong>` : '<span class="muted">Not tracked</span>'}</td>
        <td>${p.tracked ? fmtQ(p.low) : ''}</td><td>${p.sold7 || ''}</td>
        <td class="actions">${p.tracked ? `<button class="btn btn-outline btn-sm" data-sa="add" data-id="${p.id}">+ Add</button><button class="btn btn-outline btn-sm" data-sa="remove" data-id="${p.id}">− Wastage</button><button class="btn btn-outline btn-sm" data-sa="set" data-id="${p.id}">Count</button><button class="btn btn-outline btn-sm" data-sh="${p.id}">History</button>`
          : `<button class="btn btn-outline btn-sm" data-sa="track" data-id="${p.id}">Track stock</button>`}</td></tr>`).join('')}
      </tbody></table></div>`;
    const filter = () => { const q = stockView.q.toLowerCase(); $$('[data-srow]').forEach(r => { r.hidden = !r.dataset.srow.includes(q) || (stockView.only && r.dataset.tracked !== '1'); }); };
    filter();
    $('[data-sq]').addEventListener('input', e => { stockView.q = e.target.value; filter(); });
    $('[data-only]').addEventListener('change', e => { stockView.only = e.target.checked; filter(); });
    $$('[data-sb]').forEach(b => b.addEventListener('click', () => { stockView.branch = Number(b.dataset.sb); refresh(); }));
    $$('[data-sa]').forEach(b => b.addEventListener('click', () => {
      const p = list.find(x => x.id === Number(b.dataset.id));
      const a = b.dataset.sa;
      const titles = { add: `Add stock: ${p.name}`, remove: `Wastage / remove: ${p.name}`, set: `Count stock: ${p.name}`, track: `Track stock: ${p.name}` };
      const qtyLabel = { add: `Quantity received or baked (${p.unit})`, remove: `Quantity to remove (${p.unit})`, set: `Quantity counted now (${p.unit})`, track: `Opening stock (${p.unit})` }[a];
      openModal(`<h2>${esc(titles[a])}</h2>${p.tracked ? `<p class="muted">Now in stock: <strong>${fmtQ(p.qty)}</strong></p>` : ''}` + formHTML([
        { name: 'qty', label: qtyLabel, type: 'number', value: a === 'set' ? fmtQ(p.qty) : '', attrs: 'required min="0" step="any" inputmode="decimal"' },
        ...(a === 'track' || a === 'set' ? [{ name: 'low', label: `Warn me when stock is at or below (${p.unit})`, type: 'number', value: p.low ?? 0, attrs: 'min="0" step="any"' }] : []),
        ...(a !== 'track' ? [{ name: 'note', label: 'Note (optional)', value: '' }] : []),
        ...(a === 'set' ? [{ type: 'html', html: '<button type="button" class="link-btn danger" data-untrack>Stop tracking this item</button>' }] : [])], 'Save'));
      bindModalForm(async d => { await api(`/api/admin/billing/stock/${p.id}`, { method: 'POST', body: { ...d, action: a, branch: stockView.branch } }); toast('Stock updated'); refresh(); });
      const ut = $('[data-untrack]');
      if (ut) ut.addEventListener('click', () => confirmDo(`Stop tracking stock for ${p.name} at this branch?`, async () => { await api(`/api/admin/billing/stock/${p.id}`, { method: 'POST', body: { action: 'untrack', branch: stockView.branch } }); closeModal(); toast('Tracking stopped'); refresh(); }));
    }));
    $$('[data-sh]').forEach(b => b.addEventListener('click', async () => {
      const p = list.find(x => x.id === Number(b.dataset.sh));
      try {
        const h = await api(`/api/admin/billing/stock/${p.id}/history?branch=${stockView.branch}`);
        openModal(`<h2>${esc(p.name)}</h2><p class="muted">Last 100 stock changes at ${esc(branchInfo(st, stockView.branch).name)} (${esc(p.unit)})</p>
          <table class="list-table"><thead><tr><th>When</th><th>Change</th><th>Balance</th><th>Reason</th></tr></thead><tbody>${h.map(m => `<tr><td>${dt(m.created_at)}</td><td>${m.delta > 0 ? '+' : ''}${fmtQ(m.delta)}</td><td>${fmtQ(m.balance)}</td><td>${esc(m.reason)}${m.by_name ? `<br><span class="muted tiny-cell">${esc(m.by_name)}</span>` : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">No changes yet.</td></tr>'}</tbody></table>`);
      } catch (e) { fail(e); }
    }));
  };

  // ======================= Settings =======================
  VIEWS.settings = async () => {
    const s = await api('/api/admin/settings');
    let testimonials = []; try { testimonials = JSON.parse(s.testimonials || '[]'); } catch { /* ignore */ }
    const f = (name, label, help = '', type = 'text') => `<label class="field"><span>${label}${help ? ` <em>${help}</em>` : ''}</span>${type === 'textarea' ? `<textarea name="${name}" rows="3">${esc(s[name])}</textarea>` : `<input name="${name}" type="${type}" value="${esc(s[name])}">`}</label>`;
    content.innerHTML = `<form class="settings" data-settings>
      <section class="panel"><h2>Business details</h2><p class="muted">These appear in the header, footer, contact page and WhatsApp buttons. Leave blank anything you don't want shown.</p>
        <div class="field-row">${f('business_name', 'Business name')}${f('phone', 'Phone number', '(as displayed)')}</div>
        <div class="field-row">${f('whatsapp', 'WhatsApp number', '(with country code, e.g. 91XXXXXXXXXX)')}${f('email', 'Email')}</div>
        <div class="field-row">${f('address', 'Branch 1 address', '', 'textarea')}${f('address_2', 'Branch 2 address', '(leave blank if you have one shop)', 'textarea')}</div>
        ${f('hours', 'Business hours', '(one line per day / range)', 'textarea')}
        <div class="field-row">${f('instagram', 'Instagram URL', '(https://…)')}${f('facebook', 'Facebook URL', '(https://…)')}</div>
        <div class="field-row">${f('map_link', 'Branch 1 Google Maps link', '(Share → Copy link)')}${f('map_link_2', 'Branch 2 Google Maps link', '(Share → Copy link)')}</div>
        ${f('map_embed_url', 'Google Maps embed URL', '(Share → Embed a map → copy the src="…" URL only)')}
        <label class="toggle"><input type="checkbox" name="sample_data_notice" ${s.sample_data_notice === '1' ? 'checked' : ''}> <span>Show "sample catalogue" notice on the website (switch off once real photos &amp; prices are added)</span></label>
      </section>
      <section class="panel"><h2>Ordering &amp; delivery</h2>
        <label class="toggle"><input type="checkbox" name="delivery_enabled" ${s.delivery_enabled === '1' ? 'checked' : ''}> <span>Offer home delivery</span></label>
        <div class="field-row three">${f('delivery_fee', 'Delivery fee ₹', '', 'number')}${f('free_delivery_above', 'Free delivery above ₹', '(0 = never)', 'number')}${f('min_order', 'Minimum order ₹', '(0 = none)', 'number')}</div>
      </section>
      <section class="panel"><h2>Loyalty &amp; rewards</h2>
        <div class="field-row three">${f('earn_rupees_per_point', 'Spend ₹ to earn 1 point', '', 'number')}${f('point_value_rupees', 'Value of 1 point ₹', '', 'number')}${f('min_redeem_points', 'Minimum points to redeem', '', 'number')}</div>
        <div class="field-row three">${f('max_redeem_percent', 'Max % of order payable by points', '', 'number')}${f('signup_bonus_points', 'Welcome bonus points', '', 'number')}${f('referral_bonus_points', 'Referral bonus points (each)', '', 'number')}</div>
        <div class="field-row three">${f('birthday_bonus_points', 'Birthday bonus points', '', 'number')}</div>
      </section>
      <section class="panel"><h2>Student Pass</h2>
        <div class="field-row three">${f('student_discount_percent', 'Student discount %', '', 'number')}${f('student_validity_months', 'Membership validity (months)', '', 'number')}${f('student_referral_points', 'Student referral points', '', 'number')}</div>
      </section>
      <section class="panel"><h2>Billing &amp; GST</h2><p class="muted">Used by the counter billing screen and printed on bills. Check GST rates and HSN codes with your accountant.</p>
        <div class="field-row three">${f('branch_1_name', 'Branch 1 name')}${f('branch_2_name', 'Branch 2 name', '(shown when Branch 2 address is filled in)')}${f('bill_prefix', 'Bill number prefix', '(up to 6 letters)')}</div>
        <label class="toggle"><input type="checkbox" name="gst_enabled" ${s.gst_enabled === '1' ? 'checked' : ''}> <span>Show GST on bills (CGST + SGST)</span></label>
        <label class="toggle"><input type="checkbox" name="prices_include_gst" ${s.prices_include_gst !== '0' ? 'checked' : ''}> <span>Product prices already include GST (untick to add GST on top)</span></label>
        <div class="field-row three">${f('gstin', 'GSTIN', '(15 characters)')}${f('fssai', 'FSSAI licence no.', '(optional)')}<label class="field"><span>Default GST rate</span><select name="default_gst_rate">${[0, 5, 12, 18, 28].map(n => `<option value="${n}" ${Number(s.default_gst_rate) === n ? 'selected' : ''}>${n}%</option>`).join('')}</select></label></div>
        <div class="field-row three"><label class="field"><span>Receipt paper width</span><select name="receipt_width">${[['80', '80 mm (3 inch)'], ['58', '58 mm (2 inch)']].map(([v, l]) => `<option value="${v}" ${s.receipt_width === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>${f('receipt_footer', 'Message at the bottom of bills')}</div>
        <label class="toggle"><input type="checkbox" name="billing_points" ${s.billing_points === '1' ? 'checked' : ''}> <span>Give loyalty points on counter bills when the customer's mobile matches a registered account</span></label>
        <div><button type="button" class="btn btn-outline btn-sm" data-gst-cat>Set GST rate for a whole category</button></div>
      </section>
      <section class="panel"><h2>Customer testimonials</h2><p class="muted">Add genuine reviews from your customers (with their permission). The home page shows a feedback invitation until you add some.</p>
        <div data-testis>${testimonials.map(t => testiRow(t)).join('')}</div>
        <button type="button" class="btn btn-outline btn-sm" data-add-testi>+ Add testimonial</button></section>
      <div class="sticky-save"><button class="btn btn-primary">Save settings</button></div>
    </form>
    <section class="panel"><h2>Admin access &amp; backups</h2>
      <p class="muted">Daily backups are saved automatically on the server (latest 14 kept). You can also download a full copy of the database now.</p>
      <div class="toolbar"><a class="btn btn-outline btn-sm" href="/api/admin/backup">Download database backup</a><button class="btn btn-outline btn-sm" data-add-admin>Give admin access to a customer</button><button class="btn btn-outline btn-sm" data-change-pw>Change my password</button></div></section>`;
    const box = $('[data-testis]');
    $('[data-add-testi]').addEventListener('click', () => box.insertAdjacentHTML('beforeend', testiRow({})));
    box.addEventListener('click', e => { if (e.target.closest('[data-trm]')) e.target.closest('.testi-row').remove(); });
    $('[data-settings]').addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.target;
      const d = {};
      for (const el of form.elements) if (el.name) d[el.name] = el.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value;
      d.testimonials = JSON.stringify($$('.testi-row', box).map(r => ({ name: $('[data-tn]', r).value, text: $('[data-tt]', r).value, rating: $('[data-tr]', r).value })));
      try { await api('/api/admin/settings', { method: 'PUT', body: d }); toast('Settings saved'); refresh(); } catch (ex) { fail(ex); }
    });
    $('[data-gst-cat]').addEventListener('click', async () => {
      const cs = await api('/api/admin/categories');
      openModal('<h2>GST rate for a category</h2><p class="muted">Sets the rate (and HSN code, if given) on every product in the category. You can still change single products in Products.</p>' + formHTML([
        { name: 'category_id', label: 'Category', type: 'select', options: cs.map(c => [c.id, `${c.name} (${c.products})`]) },
        { name: 'rate', label: 'GST rate', type: 'select', options: [['', 'Default rate'], ...[0, 5, 12, 18, 28].map(n => [n, n + '%'])] },
        { name: 'hsn', label: 'HSN code (optional)', attrs: 'inputmode="numeric" maxlength="8"' }], 'Apply'));
      bindModalForm(async d => { const r = await api('/api/admin/billing/gst-by-category', { method: 'POST', body: d }); toast(`Updated ${r.updated} product${r.updated === 1 ? '' : 's'}`); });
    });
    $('[data-add-admin]').addEventListener('click', () => {
      openModal('<h2>Give admin access</h2><p class="muted">The person must first create a customer account on the website.</p>' + formHTML([{ name: 'mobile', label: 'Their mobile number', type: 'tel', attrs: 'required' }], 'Make admin'));
      bindModalForm(async d => { await api('/api/admin/admins', { method: 'POST', body: d }); toast('Admin access granted'); });
    });
    $('[data-change-pw]').addEventListener('click', () => {
      openModal('<h2>Change password</h2>' + formHTML([{ name: 'current', label: 'Current password', type: 'password', attrs: 'required' }, { name: 'next', label: 'New password (min. 8 characters)', type: 'password', attrs: 'required minlength="8"' }], 'Update password'));
      bindModalForm(async d => { await api('/api/auth/password', { method: 'POST', body: d }); toast('Password updated'); });
    });
  };
  function testiRow(t) {
    return `<div class="testi-row"><input placeholder="Customer name" value="${esc(t.name || '')}" data-tn><select data-tr>${[5, 4, 3, 2, 1].map(n => `<option ${Number(t.rating || 5) === n ? 'selected' : ''}>${n}</option>`).join('')}</select><textarea placeholder="What they said" data-tt rows="2">${esc(t.text || '')}</textarea><button type="button" class="icon-del" data-trm>✕</button></div>`;
  }

  route();
  badges();
  setInterval(badges, 60000);
})();
