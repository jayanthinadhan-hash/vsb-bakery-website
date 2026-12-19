'use strict';
// Generates the placeholder product illustrations in public/img/products.
// Run: node scripts/gen-images.js
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'img', 'products');
fs.mkdirSync(OUT, { recursive: true });

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
// Deterministic pseudo-random for sprinkles etc.
function rng(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

function frame(inner, { bg = '#F7EEE2', accent = '#EAD9C2', defs = '', scale = 1.12 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 480" width="600" height="480">
<defs>
  <radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${shade(bg, .45)}"/><stop offset=".65" stop-color="${bg}"/><stop offset="1" stop-color="${shade(bg, -.06)}"/></radialGradient>
  <radialGradient id="shadow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#3B2418" stop-opacity=".28"/><stop offset="1" stop-color="#3B2418" stop-opacity="0"/></radialGradient>
  <linearGradient id="gold" x1="0" x2="1"><stop offset="0" stop-color="#E7CD95"/><stop offset=".5" stop-color="#C49A4A"/><stop offset="1" stop-color="#A87E33"/></linearGradient>
  ${defs}
</defs>
<rect width="600" height="480" fill="url(#bg)"/>
<circle cx="300" cy="230" r="205" fill="none" stroke="${accent}" stroke-width="1.2"/>
<circle cx="300" cy="230" r="188" fill="none" stroke="${accent}" stroke-width=".6" stroke-dasharray="2 6"/>
<g transform="translate(300 262) scale(${scale}) translate(-300 -262)">${inner}</g>
</svg>`;
}

const plate = (cy = 392, rx = 190) => `<ellipse cx="300" cy="${cy + 14}" rx="${rx + 10}" ry="22" fill="url(#shadow)"/>
<ellipse cx="300" cy="${cy}" rx="${rx}" ry="${rx * .16}" fill="#fff"/><ellipse cx="300" cy="${cy - 3}" rx="${rx - 22}" ry="${(rx - 22) * .14}" fill="#F3ECE3"/>`;

// ---------- Whole cakes ----------
function cake(o) {
  const { sponge, frost, drip, top = 'none', layers = 2, seed = 1, band } = o;
  const r = rng(seed);
  const x = 150, w = 300, yTop = 190, h = 160, ry = 42;
  const id = 'c' + seed;
  let s = plate(372, 200);
  // body
  s += `<defs><linearGradient id="${id}b" x1="0" x2="1"><stop offset="0" stop-color="${shade(frost, -.12)}"/><stop offset=".35" stop-color="${frost}"/><stop offset=".7" stop-color="${shade(frost, .08)}"/><stop offset="1" stop-color="${shade(frost, -.18)}"/></linearGradient></defs>`;
  s += `<path d="M${x} ${yTop} v${h} a${w / 2} ${ry} 0 0 0 ${w} 0 v-${h} z" fill="url(#${id}b)"/>`;
  // visible layered band (cut-style stripes on body)
  if (band) for (let i = 1; i <= layers; i++) {
    const yy = yTop + (h / (layers + 1)) * i;
    s += `<path d="M${x} ${yy} a${w / 2} ${ry} 0 0 0 ${w} 0" fill="none" stroke="${band}" stroke-width="7" opacity=".55"/>`;
  }
  // drip
  if (drip) {
    let d = `M${x} ${yTop}`;
    const n = 11;
    for (let i = 0; i <= n; i++) {
      const px = x + (w / n) * i;
      const t = (px - x) / w;
      const base = yTop + Math.sin(Math.PI * t) * ry;
      const len = 18 + r() * 46;
      d += ` L${px - 9} ${base + 6} Q${px - 9} ${base + len} ${px} ${base + len} Q${px + 9} ${base + len} ${px + 9} ${base + 6}`;
    }
    d += ` L${x + w} ${yTop} Z`;
    s += `<path d="${d}" fill="${drip}"/>`;
  }
  // top
  s += `<ellipse cx="300" cy="${yTop}" rx="${w / 2}" ry="${ry}" fill="${drip || shade(frost, .12)}"/>`;
  s += `<ellipse cx="290" cy="${yTop - 8}" rx="${w / 2 - 40}" ry="${ry - 18}" fill="#fff" opacity=".12"/>`;
  // piped border
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const px = 300 + Math.cos(a) * (w / 2 - 16), py = yTop + Math.sin(a) * (ry - 8);
    s += `<circle cx="${px}" cy="${py}" r="11" fill="${shade(o.pipe || frost, .1)}"/><circle cx="${px - 3}" cy="${py - 4}" r="4" fill="#fff" opacity=".35"/>`;
  }
  // bottom piping
  for (let i = 0; i < 16; i++) {
    const px = x + 6 + (w - 12) * (i / 15);
    const t = (px - x) / w;
    const py = yTop + h + Math.sin(Math.PI * t) * ry - 2;
    s += `<circle cx="${px}" cy="${py}" r="9" fill="${shade(o.pipe || frost, -.04)}"/>`;
  }
  s += toppings(top, yTop, ry, r, o);
  return frame(s, { bg: o.bg || '#F7EEE2' });
}

function toppings(top, yTop, ry, r, o) {
  let s = '';
  const spots = n => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + .3; return [300 + Math.cos(a) * 82, yTop + Math.sin(a) * 18]; });
  if (top === 'cherries') spots(6).concat([[300, yTop - 6]]).forEach(([cx, cy]) => {
    s += `<path d="M${cx} ${cy - 14} q6 -20 18 -26" stroke="#5B7A3A" stroke-width="2.5" fill="none"/><circle cx="${cx}" cy="${cy - 6}" r="13" fill="#A3192A"/><circle cx="${cx - 4}" cy="${cy - 11}" r="4" fill="#fff" opacity=".55"/>`;
  });
  if (top === 'strawberries') spots(7).forEach(([cx, cy]) => {
    s += `<path d="M${cx - 13} ${cy - 10} Q${cx} ${cy + 22} ${cx + 13} ${cy - 10} Q${cx} ${cy - 20} ${cx - 13} ${cy - 10}z" fill="#D7263D"/><path d="M${cx - 9} ${cy - 13} l5 4 4 -6 4 6 5 -4 -3 -5h-12z" fill="#4F8A3A"/>${[[-4, -2], [3, 2], [0, 8], [5, -5]].map(([a, b]) => `<circle cx="${cx + a}" cy="${cy + b}" r="1.3" fill="#FCE6A6"/>`).join('')}`;
  });
  if (top === 'fruits') {
    const cols = ['#F2B705', '#D7263D', '#6CA644', '#F28705', '#7B2D8B', '#D7263D', '#F2B705'];
    spots(7).forEach(([cx, cy], i) => { s += `<circle cx="${cx}" cy="${cy - 4}" r="12" fill="${cols[i]}"/><circle cx="${cx - 3}" cy="${cy - 8}" r="4" fill="#fff" opacity=".4"/>`; });
    s += `<path d="M285 ${yTop - 6} q15 -30 30 0 q-15 8 -30 0z" fill="#6CA644"/>`;
  }
  if (top === 'sprinkles') for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const cx = 300 + Math.cos(a) * d * 120, cy = yTop + Math.sin(a) * d * 28;
    const col = ['#F25C78', '#F2B705', '#4FB3BF', '#8BC34A', '#fff', '#9C6ADE'][i % 6];
    s += `<rect x="${cx}" y="${cy}" width="9" height="3" rx="1.5" fill="${col}" transform="rotate(${r() * 180} ${cx} ${cy})"/>`;
  }
  if (top === 'shards') {
    [[250, -20, -18], [300, -34, 6], [350, -18, 22], [275, -6, 40], [330, -4, -36]].forEach(([cx, dy, rot]) => {
      s += `<path d="M${cx - 16} ${yTop + dy + 22} l10 -48 l24 8 l-6 44z" fill="${o.shard || '#2A160D'}" transform="rotate(${rot} ${cx} ${yTop + dy})"/><path d="M${cx - 6} ${yTop + dy - 24} l18 6" stroke="#fff" stroke-opacity=".3" stroke-width="2" transform="rotate(${rot} ${cx} ${yTop + dy})"/>`;
    });
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); s += `<circle cx="${300 + Math.cos(a) * d * 120}" cy="${yTop + Math.sin(a) * d * 28}" r="${2 + r() * 2}" fill="url(#gold)"/>`; }
  }
  if (top === 'hazelnuts') spots(8).concat([[300, yTop]]).forEach(([cx, cy]) => {
    s += `<ellipse cx="${cx}" cy="${cy - 6}" rx="12" ry="13" fill="#9A6432"/><path d="M${cx - 10} ${cy - 12} q10 -10 20 0" fill="#6E4321"/><circle cx="${cx - 4}" cy="${cy - 4}" r="3" fill="#fff" opacity=".3"/>`;
  });
  if (top === 'pista') {
    for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const cx = 300 + Math.cos(a) * d * 118, cy = yTop + Math.sin(a) * d * 27; s += `<ellipse cx="${cx}" cy="${cy}" rx="5" ry="3" fill="${i % 3 ? '#8DB255' : '#C2D98A'}" transform="rotate(${r() * 180} ${cx} ${cy})"/>`; }
    if (o.roses) [[262, 0], [330, 6], [298, -12]].forEach(([cx, dy]) => { s += `<path d="M${cx} ${yTop + dy} q-14 -6 -6 -16 q10 -4 14 6 q6 -10 14 -2 q2 12 -10 14 z" fill="#E78FA5"/>`; });
  }
  if (top === 'caramel') {
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); s += `<rect x="${300 + Math.cos(a) * d * 118}" y="${yTop + Math.sin(a) * d * 27}" width="8" height="6" rx="1" fill="${i % 2 ? '#E3A33B' : '#C97B1C'}" transform="rotate(${r() * 90})" transform-origin="center"/>`; }
    s += `<path d="M190 ${yTop + 6} q110 50 220 0" stroke="#C97B1C" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>`;
  }
  if (top === 'candles') {
    [[250, 0, '#F25C78'], [300, -10, '#4FB3BF'], [350, 0, '#F2B705']].forEach(([cx, dy, col]) => {
      s += `<rect x="${cx - 6}" y="${yTop + dy - 62}" width="12" height="58" rx="3" fill="${col}"/>${[0, 1, 2, 3].map(k => `<path d="M${cx - 6} ${yTop + dy - 52 + k * 14} l12 -6" stroke="#fff" stroke-width="3" opacity=".7"/>`).join('')}
      <path d="M${cx} ${yTop + dy - 88} q10 14 0 22 q-10 -8 0 -22z" fill="#F7B32B"/><path d="M${cx} ${yTop + dy - 80} q4 7 0 12 q-4 -5 0 -12z" fill="#FFF3C4"/>`;
    });
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = .4 + Math.sqrt(r()) * .6; s += `<circle cx="${300 + Math.cos(a) * d * 118}" cy="${yTop + Math.sin(a) * d * 27}" r="2.4" fill="${['#F25C78', '#F2B705', '#4FB3BF', '#fff'][i % 4]}"/>`; }
  }
  if (top === 'heart') {
    s += `<path d="M300 ${yTop + 14} c-40 -26 -48 -52 -24 -62 c12 -5 22 2 24 10 c2 -8 12 -15 24 -10 c24 10 16 36 -24 62z" fill="#B3192A"/><path d="M282 ${yTop - 36} q6 -6 14 -2" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none"/>`;
    for (let i = 0; i < 30; i++) { const a = r() * Math.PI * 2, d = .55 + r() * .45; s += `<circle cx="${300 + Math.cos(a) * d * 118}" cy="${yTop + Math.sin(a) * d * 27}" r="3" fill="#8E1B26"/>`; }
  }
  if (top === 'rainbow') {
    ['#F25C78', '#F28705', '#F2B705', '#6CA644', '#4FB3BF', '#7E57C2'].forEach((c, i) => { s += `<path d="M${215 + i * 6} ${yTop - 4} a${85 - i * 6} ${70 - i * 6} 0 0 1 ${170 - i * 12} 0" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`; });
    s += `<circle cx="215" cy="${yTop}" r="16" fill="#fff"/><circle cx="230" cy="${yTop - 4}" r="12" fill="#fff"/><circle cx="385" cy="${yTop}" r="16" fill="#fff"/><circle cx="370" cy="${yTop - 4}" r="12" fill="#fff"/>`;
  }
  return s;
}

// ---------- Pastry slice ----------
function pastry(o) {
  const { layers, top, frost, deco, bg } = o;
  let s = plate(392, 170);
  const fx = 190, fy = 230, fw = 230, fh = 140, dx = 60, dy = -50;
  // side face
  s += `<path d="M${fx + fw} ${fy} l${dx} ${dy} v${fh} l${-dx} ${-dy} z" fill="${shade(frost, -.15)}"/>`;
  // front layered face
  const n = layers.length;
  layers.forEach((c, i) => { s += `<rect x="${fx}" y="${fy + (fh / n) * i}" width="${fw}" height="${fh / n + 1}" fill="${c}"/>`; });
  s += `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="none" stroke="${shade(frost, -.25)}" stroke-width="1"/>`;
  // crumb texture
  const r = rng(fw + fh);
  for (let i = 0; i < 60; i++) s += `<circle cx="${fx + r() * fw}" cy="${fy + r() * fh}" r="${.8 + r() * 1.6}" fill="#000" opacity=".08"/>`;
  // top face
  s += `<path d="M${fx} ${fy} l${dx} ${dy} h${fw} l${-dx} ${-dy} z" fill="${top}"/>`;
  s += `<path d="M${fx + 20} ${fy - 8} l${dx - 10} ${dy + 8} h${fw - 60}" stroke="#fff" stroke-opacity=".25" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  // drip on front edge
  if (o.drip) { let d = `M${fx} ${fy}`; for (let i = 0; i <= 8; i++) { const px = fx + (fw / 8) * i; const l = 10 + r() * 26; d += ` L${px - 7} ${fy + 3} Q${px - 7} ${fy + l} ${px} ${fy + l} Q${px + 7} ${fy + l} ${px + 7} ${fy + 3}`; } d += ` L${fx + fw} ${fy}Z`; s += `<path d="${d}" fill="${top}"/>`; }
  // rosette & deco
  const cx = fx + fw / 2 + dx / 2, cy = fy + dy / 2;
  s += `<ellipse cx="${cx}" cy="${cy - 6}" rx="30" ry="14" fill="${shade(frost, .15)}"/><ellipse cx="${cx}" cy="${cy - 16}" rx="22" ry="11" fill="${shade(frost, .25)}"/><ellipse cx="${cx}" cy="${cy - 25}" rx="12" ry="7" fill="${shade(frost, .32)}"/>`;
  if (deco === 'cherry') s += `<path d="M${cx} ${cy - 40} q6 -20 18 -24" stroke="#5B7A3A" stroke-width="2.5" fill="none"/><circle cx="${cx}" cy="${cy - 34}" r="13" fill="#A3192A"/><circle cx="${cx - 4}" cy="${cy - 39}" r="4" fill="#fff" opacity=".55"/>`;
  if (deco === 'choc') s += `<path d="M${cx - 18} ${cy - 30} l10 -40 l22 8 l-8 36z" fill="#2A160D"/><circle cx="${cx + 18}" cy="${cy - 30}" r="5" fill="url(#gold)"/>`;
  if (deco === 'pineapple') s += `<path d="M${cx - 18} ${cy - 30} a18 18 0 1 1 36 0z" fill="#F2B705"/><path d="M${cx} ${cy - 30} v-14" stroke="#E08A00" stroke-width="2"/><circle cx="${cx + 20}" cy="${cy - 36}" r="9" fill="#C3122F"/>`;
  if (deco === 'crumb') for (let i = 0; i < 14; i++) s += `<rect x="${cx - 30 + r() * 60}" y="${cy - 40 + r() * 20}" width="7" height="7" rx="1.5" fill="#9E2A2F"/>`;
  return frame(s, { bg: bg || '#F7EEE2' });
}

// ---------- Cupcake ----------
function cupcake(o) {
  let s = plate(398, 150);
  const r = rng(7);
  // liner
  s += `<path d="M215 270 L240 392 h120 L385 270 z" fill="${o.liner}"/>`;
  for (let i = 0; i < 9; i++) { const t = i / 8; s += `<path d="M${215 + 170 * t} 270 L${240 + 120 * t} 392" stroke="${shade(o.liner, -.18)}" stroke-width="3"/>`; }
  s += `<path d="M205 270 h190 l-6 14 h-178 z" fill="${shade(o.liner, -.1)}"/>`;
  // cake top
  s += `<ellipse cx="300" cy="262" rx="100" ry="30" fill="${o.sponge}"/>`;
  // swirl
  const f = o.frost;
  s += `<path d="M195 262 q105 40 210 0 q10 -30 -20 -42 q-85 30 -170 0 q-30 12 -20 42z" fill="${shade(f, -.06)}"/>
  <path d="M215 222 q85 34 170 0 q8 -32 -24 -40 q-61 26 -122 0 q-32 8 -24 40z" fill="${f}"/>
  <path d="M240 184 q60 26 120 0 q4 -30 -26 -34 q-34 16 -68 0 q-30 4 -26 34z" fill="${shade(f, .08)}"/>
  <path d="M268 152 q32 14 64 0 q0 -34 -32 -50 q-32 16 -32 50z" fill="${shade(f, .14)}"/>
  <path d="M230 236 q40 12 70 6" stroke="#fff" stroke-opacity=".35" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  if (o.top === 'sprinkles') for (let i = 0; i < 40; i++) { const x = 225 + r() * 150, y = 120 + r() * 130; s += `<rect x="${x}" y="${y}" width="8" height="3" rx="1.5" fill="${['#F25C78', '#F2B705', '#4FB3BF', '#fff', '#9C6ADE'][i % 5]}" transform="rotate(${r() * 180} ${x} ${y})"/>`; }
  if (o.top === 'curls') { s += `<path d="M284 112 l8 -46 l26 6 l-10 42z" fill="#2A160D"/><path d="M294 72 l18 5" stroke="#fff" stroke-opacity=".3" stroke-width="2"/><circle cx="322" cy="112" r="6" fill="url(#gold)"/>`; for (let i = 0; i < 18; i++) s += `<circle cx="${230 + r() * 140}" cy="${150 + r() * 100}" r="2.5" fill="#2A160D"/>`; }
  if (o.top === 'bean') s += `<ellipse cx="300" cy="100" rx="9" ry="18" fill="#3B2418" transform="rotate(25 300 100)"/><circle cx="318" cy="112" r="5" fill="url(#gold)"/><circle cx="282" cy="116" r="4" fill="url(#gold)"/>`;
  if (o.top === 'berry') s += `<path d="M286 104 Q300 140 314 104 Q300 92 286 104z" fill="#D7263D"/><path d="M290 101 l5 4 5 -7 5 7 5 -4 -4 -5h-12z" fill="#4F8A3A"/>`;
  return frame(s, { bg: o.bg || '#F7EEE2', scale: 1.2 });
}

// ---------- Cookies ----------
function cookies(o) {
  let s = `<ellipse cx="300" cy="400" rx="210" ry="24" fill="url(#shadow)"/>`;
  const r = rng(o.seed || 3);
  const one = (cx, cy, rad, rot = 0) => {
    let c = `<g transform="rotate(${rot} ${cx} ${cy})"><ellipse cx="${cx}" cy="${cy + 8}" rx="${rad}" ry="${rad * .9}" fill="${shade(o.base, -.25)}"/><ellipse cx="${cx}" cy="${cy}" rx="${rad}" ry="${rad * .9}" fill="${o.base}"/>`;
    c += `<ellipse cx="${cx - rad * .2}" cy="${cy - rad * .25}" rx="${rad * .6}" ry="${rad * .4}" fill="#fff" opacity=".12"/>`;
    for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad * .8; c += `<circle cx="${cx + Math.cos(a) * d}" cy="${cy + Math.sin(a) * d * .9}" r="1.4" fill="#000" opacity=".12"/>`; }
    if (o.chips) for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad * .75; c += `<path d="M${cx + Math.cos(a) * d - 6} ${cy + Math.sin(a) * d * .9 + 4} q6 -14 12 0z" fill="${o.chips}"/>`; }
    if (o.raisins) for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad * .75; c += `<ellipse cx="${cx + Math.cos(a) * d}" cy="${cy + Math.sin(a) * d * .9}" rx="6" ry="4" fill="#4A1E2C"/>`; }
    if (o.oats) for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad * .8; c += `<ellipse cx="${cx + Math.cos(a) * d}" cy="${cy + Math.sin(a) * d * .9}" rx="5" ry="3" fill="${shade(o.base, .3)}"/>`; }
    if (o.pattern) { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c += `<circle cx="${cx + Math.cos(a) * rad * .72}" cy="${cy + Math.sin(a) * rad * .65}" r="4" fill="${shade(o.base, -.12)}"/>`; } c += `<circle cx="${cx}" cy="${cy}" r="${rad * .22}" fill="#C3122F"/>`; }
    return c + '</g>';
  };
  s += one(210, 310, 92, -8) + one(395, 318, 88, 10) + one(300, 245, 96, 4);
  return frame(s, { bg: o.bg || '#F5ECDF' });
}

// ---------- Macarons ----------
function macarons(o) {
  let s = `<ellipse cx="300" cy="402" rx="200" ry="22" fill="url(#shadow)"/>`;
  const mac = (cx, cy, shell, fill, sc = 1) => {
    const w = 120 * sc, h = 30 * sc;
    return `<g>
    <path d="M${cx - w / 2} ${cy + h * .5} q0 ${h * 1.3} ${w / 2} ${h * 1.3} q${w / 2} 0 ${w / 2} ${-h * 1.3} z" fill="${shade(shell, -.08)}"/>
    <path d="M${cx - w / 2 - 4} ${cy + h * .55} h${w + 8}" stroke="${shade(shell, -.2)}" stroke-width="${6 * sc}" stroke-dasharray="3 3" stroke-linecap="round"/>
    <rect x="${cx - w / 2 + 3}" y="${cy - h * .1}" width="${w - 6}" height="${h * .6}" rx="${h * .3}" fill="${fill}"/>
    <path d="M${cx - w / 2 - 4} ${cy - h * .1} h${w + 8}" stroke="${shade(shell, -.2)}" stroke-width="${6 * sc}" stroke-dasharray="3 3" stroke-linecap="round"/>
    <path d="M${cx - w / 2} ${cy - h * .15} q0 ${-h * 1.6} ${w / 2} ${-h * 1.6} q${w / 2} 0 ${w / 2} ${h * 1.6} z" fill="${shell}"/>
    <ellipse cx="${cx - w * .15}" cy="${cy - h * 1.05}" rx="${w * .22}" ry="${h * .28}" fill="#fff" opacity=".35"/></g>`;
  };
  const sets = o.sets;
  s += mac(300, 340, sets[0][0], sets[0][1], 1.15);
  s += mac(300, 262, sets[1][0], sets[1][1], 1.05);
  s += mac(300, 188, sets[2][0], sets[2][1], .95);
  s += mac(160, 362, sets[3][0], sets[3][1], .85);
  s += mac(442, 362, sets[4][0], sets[4][1], .85);
  return frame(s, { bg: o.bg || '#F7EEE2' });
}

// ---------- Breads ----------
function bread(o) {
  let s = `<ellipse cx="300" cy="392" rx="215" ry="24" fill="url(#shadow)"/>`;
  s += `<rect x="110" y="340" width="380" height="36" rx="8" fill="#B98A5A"/><rect x="110" y="340" width="380" height="8" rx="4" fill="#CFA171"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${130 + i * 62} 350 h40" stroke="#A67646" stroke-width="2"/>`).join('')}`;
  s += `<defs><linearGradient id="crust" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(o.crust, .15)}"/><stop offset=".55" stop-color="${o.crust}"/><stop offset="1" stop-color="${shade(o.crust, -.25)}"/></linearGradient></defs>`;
  s += `<path d="M150 342 v-80 q0 -100 150 -100 q150 0 150 100 v80 z" fill="url(#crust)"/>`;
  s += `<path d="M175 255 q10 -75 125 -78" stroke="#fff" stroke-opacity=".25" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  if (o.scores) [0, 1, 2].forEach(i => { s += `<path d="M${215 + i * 60} ${190 + Math.abs(i - 1) * 8} q15 30 32 50" stroke="${shade(o.crust, -.35)}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M${219 + i * 60} ${190 + Math.abs(i - 1) * 8} q14 28 30 46" stroke="${shade(o.crust, .4)}" stroke-width="3" fill="none" stroke-linecap="round"/>`; });
  const r = rng(11);
  if (o.seeds) for (let i = 0; i < 90; i++) { const x = 165 + r() * 270, y = 175 + r() * 150; if (Math.hypot((x - 300) / 150, (y - 262) / 100) > 1.05 && y < 262) continue; s += `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.2" fill="${['#F3E3C3', '#5A3A28', '#C9A66B', '#2F1C12'][i % 4]}" transform="rotate(${r() * 180} ${x} ${y})"/>`; }
  if (o.herbs) { for (let i = 0; i < 50; i++) { const x = 170 + r() * 260, y = 185 + r() * 120; s += `<circle cx="${x}" cy="${y}" r="2.2" fill="#4E7A3A"/>`; } s += `<path d="M180 250 q120 -40 240 0" stroke="#F3D98B" stroke-width="10" fill="none" opacity=".55" stroke-linecap="round"/>`; }
  if (o.slice) s += `<g transform="translate(420 250) rotate(14)"><path d="M0 0 v95 h70 v-95 q0 -38 -35 -38 q-35 0 -35 38z" fill="${o.crumb}" stroke="${o.crust}" stroke-width="7"/>${Array.from({ length: 20 }, () => `<circle cx="${8 + r() * 54}" cy="${-20 + r() * 108}" r="${1 + r() * 2}" fill="#000" opacity=".08"/>`).join('')}</g>`;
  return frame(s, { bg: o.bg || '#F3E9DB' });
}

// ---------- Buns ----------
function buns(o) {
  let s = plate(392, 190);
  const r = rng(5);
  const bun = (cx, cy, rx) => {
    let b = `<ellipse cx="${cx}" cy="${cy + 10}" rx="${rx}" ry="${rx * .45}" fill="${shade(o.crust, -.25)}"/><path d="M${cx - rx} ${cy + 8} q0 ${-rx * 1.1} ${rx} ${-rx * 1.1} q${rx} 0 ${rx} ${rx * 1.1} q-${rx} ${rx * .5} -${rx * 2} 0z" fill="${o.crust}"/>`;
    b += `<ellipse cx="${cx - rx * .3}" cy="${cy - rx * .55}" rx="${rx * .45}" ry="${rx * .22}" fill="#fff" opacity=".2"/>`;
    if (o.sesame) for (let i = 0; i < 18; i++) { const x = cx - rx * .7 + r() * rx * 1.4, y = cy - rx * .8 + r() * rx * .6; b += `<ellipse cx="${x}" cy="${y}" rx="3" ry="1.6" fill="#FBF1DA" transform="rotate(${r() * 180} ${x} ${y})"/>`; }
    if (o.coconut) for (let i = 0; i < 26; i++) { const x = cx - rx * .75 + r() * rx * 1.5, y = cy - rx * .85 + r() * rx * .75; b += `<rect x="${x}" y="${y}" width="7" height="2.5" rx="1" fill="#fff" transform="rotate(${r() * 180} ${x} ${y})"/>`; }
    return b;
  };
  if (o.cream) {
    s += `<ellipse cx="300" cy="352" rx="150" ry="40" fill="${shade(o.crust, -.25)}"/><path d="M150 348 q0 -60 150 -64 q150 4 150 64 q-150 30 -300 0z" fill="${o.crust}"/>`;
    s += `<path d="M160 300 q140 -44 280 0 q-10 -30 -40 -36 q-100 26 -200 0 q-30 8 -40 36z" fill="#FFFBF2"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${185 + i * 38}" cy="${284 - Math.sin((i / 6) * Math.PI) * 14}" r="17" fill="#FFF8EA"/>`).join('')}`;
    s += `<path d="M160 278 q0 -90 140 -96 q140 6 140 96 q-140 -22 -280 0z" fill="${o.crust}"/><ellipse cx="260" cy="214" rx="60" ry="16" fill="#fff" opacity=".2"/>`;
    s += `<path d="M230 186 q70 -20 140 0" stroke="#fff" stroke-width="5" opacity=".8" fill="none" stroke-dasharray="2 10" stroke-linecap="round"/>`;
  } else s += bun(210, 330, 92) + bun(395, 330, 92) + bun(302, 268, 100);
  return frame(s, { bg: o.bg || '#F5ECDF' });
}

// ---------- Puffs ----------
function puffs(o) {
  let s = plate(392, 190);
  const puff = (cx, cy, w, rot) => {
    let p = `<g transform="rotate(${rot} ${cx} ${cy})">`;
    for (let i = 5; i >= 0; i--) p += `<rect x="${cx - w / 2 - i}" y="${cy - 40 + i * 9}" width="${w + i * 2}" height="14" rx="6" fill="${i % 2 ? '#E8B15C' : '#D99A3F'}"/>`;
    p += `<path d="M${cx - w / 2} ${cy - 40} q${w / 2} -50 ${w} 0 z" fill="#F0C276"/><path d="M${cx - w / 2 + 10} ${cy - 44} q${w / 2 - 10} -36 ${w - 20} 0" stroke="#FBE3B0" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    p += `<ellipse cx="${cx}" cy="${cy + 8}" rx="${w * .32}" ry="16" fill="${o.fill}"/>`;
    if (o.egg) p += `<ellipse cx="${cx}" cy="${cy + 6}" rx="${w * .2}" ry="12" fill="#fff"/><circle cx="${cx}" cy="${cy + 6}" r="8" fill="#F5B82E"/>`;
    if (o.green) [-14, 0, 14].forEach(dx => { p += `<circle cx="${cx + dx}" cy="${cy + 4}" r="4" fill="#5C9A3C"/>`; });
    if (o.paneer) [-16, 2, 18].forEach(dx => { p += `<rect x="${cx + dx - 6}" y="${cy}" width="12" height="10" rx="2" fill="#FFF6E0"/>`; });
    return p + '</g>';
  };
  s += puff(220, 330, 170, -6) + puff(390, 320, 170, 8);
  return frame(s, { bg: o.bg || '#F5ECDF', scale: 1.32 });
}

// ---------- Snacks ----------
function snack(kind) {
  let s = plate(392, 190);
  if (kind === 'khari') {
    [[230, 320, -10], [370, 325, 12], [300, 270, 2], [300, 345, -3]].forEach(([cx, cy, rot]) => {
      s += `<g transform="rotate(${rot} ${cx} ${cy})">${[0, 1, 2, 3, 4].map(i => `<rect x="${cx - 80}" y="${cy - 20 + i * 8}" width="160" height="9" rx="4" fill="${i % 2 ? '#E6B464' : '#D69A42'}"/>`).join('')}<rect x="${cx - 80}" y="${cy - 26}" width="160" height="10" rx="5" fill="#F0C77C"/></g>`;
    });
  }
  if (kind === 'sandwich') {
    const tri = (dx, rot) => `<g transform="translate(${dx} 0) rotate(${rot} 300 300)"><path d="M190 360 L300 200 L410 360z" fill="#C98A4B"/><path d="M200 352 L300 212 L400 352z" fill="#FFF3DD"/>
      <path d="M215 336 h170" stroke="#6CA644" stroke-width="10" stroke-linecap="round"/><path d="M225 322 h150" stroke="#D7263D" stroke-width="9" stroke-linecap="round"/><path d="M238 306 h124" stroke="#F2D06B" stroke-width="8" stroke-linecap="round"/>
      ${[0, 1, 2, 3].map(i => `<path d="M${245 + i * 30} 250 l10 10 m0 -10 l-10 10" stroke="#B5763A" stroke-width="2" opacity=".5"/>`).join('')}</g>`;
    s += tri(-70, -8) + tri(70, 8);
  }
  if (kind === 'breadsticks') {
    [-30, -15, 0, 15, 30].forEach((rot, i) => {
      s += `<g transform="rotate(${rot} 300 380)"><rect x="288" y="150" width="24" height="230" rx="12" fill="#DDA455"/><rect x="292" y="156" width="8" height="200" rx="4" fill="#F2C67C" opacity=".7"/>${[0, 1, 2, 3, 4, 5].map(k => `<circle cx="${296 + (k % 2) * 8}" cy="${180 + k * 30}" r="2.4" fill="#4E7A3A"/>`).join('')}<path d="M290 ${170 + i * 6} q10 10 20 0" stroke="#FFE7A8" stroke-width="5" fill="none" opacity=".8"/></g>`;
    });
  }
  return frame(s, { bg: '#F5ECDF', scale: 1.15 });
}

// ---------- Beverages ----------
function drink(kind) {
  let s = `<ellipse cx="300" cy="404" rx="150" ry="20" fill="url(#shadow)"/>`;
  if (kind === 'coffee' || kind === 'lime') {
    const liquid = kind === 'coffee' ? '#9C6A45' : '#E9F3C8';
    s += `<path d="M215 130 L240 395 h120 L385 130 z" fill="#fff" opacity=".55" stroke="#E4D8C8" stroke-width="3"/>`;
    s += `<path d="M222 ${kind === 'coffee' ? 175 : 165} L242 388 h116 L378 ${kind === 'coffee' ? 175 : 165} z" fill="${liquid}"/>`;
    if (kind === 'coffee') { s += `<path d="M222 175 h156 l-2 22 h-152z" fill="#C89B72"/><path d="M220 150 q20 -40 50 -20 q20 -40 60 -10 q40 -20 50 30z" fill="#FFF8EE"/><path d="M220 150 h160" stroke="#FFF8EE" stroke-width="20" stroke-linecap="round"/>${[0, 1, 2].map(i => `<path d="M${250 + i * 40} 135 q10 -6 20 0" stroke="#7A4E35" stroke-width="3" fill="none"/>`).join('')}`; }
    if (kind === 'lime') { [[262, 240], [325, 300], [290, 330], [340, 215]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="5" fill="#fff" opacity=".8"/>`; }); s += `<circle cx="372" cy="150" r="46" fill="#8DC63F"/><circle cx="372" cy="150" r="38" fill="#D9F08A"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M372 150 l${Math.cos(i * Math.PI / 4) * 36} ${Math.sin(i * Math.PI / 4) * 36}" stroke="#8DC63F" stroke-width="3"/>`).join('')}<path d="M250 230 l-6 -8 h12z" fill="#fff"/><rect x="226" y="180" width="140" height="46" rx="8" fill="#fff" opacity=".25" transform="rotate(-10 296 203)"/>`; }
    s += `<rect x="318" y="70" width="12" height="230" rx="6" fill="${kind === 'coffee' ? '#3B2418' : '#C3122F'}" transform="rotate(12 324 185)"/>`;
    s += `<path d="M228 160 l14 200" stroke="#fff" stroke-width="8" opacity=".45" stroke-linecap="round"/>`;
  } else {
    s += `<ellipse cx="300" cy="390" rx="135" ry="20" fill="#fff"/><ellipse cx="300" cy="386" rx="110" ry="14" fill="#F3ECE3"/>`;
    s += `<path d="M195 190 v130 q0 60 60 60 h90 q60 0 60 -60 v-130z" fill="#7A3B2E"/><path d="M405 220 q60 0 60 50 q0 50 -60 50" stroke="#7A3B2E" stroke-width="20" fill="none"/>`;
    s += `<ellipse cx="300" cy="190" rx="105" ry="24" fill="#5A2A1E"/><ellipse cx="300" cy="192" rx="94" ry="18" fill="#4A2214"/>`;
    s += `<path d="M230 186 q30 -40 70 -20 q30 -40 70 0 q-10 26 -70 26 q-60 0 -70 -6z" fill="#FFF8EE"/>`;
    s += `<path d="M260 150 q-10 -30 10 -50 M300 140 q-14 -36 6 -62 M340 150 q-8 -26 8 -44" stroke="#C9B7A6" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`;
    s += `<path d="M215 230 v80" stroke="#fff" stroke-opacity=".2" stroke-width="12" stroke-linecap="round"/>`;
    for (let i = 0; i < 8; i++) s += `<rect x="${262 + i * 9}" y="${170 + (i % 3) * 4}" width="6" height="4" rx="1" fill="#2A160D"/>`;
  }
  return frame(s, { bg: '#F5ECDF' });
}

const FILES = {
  'cake-chocolate': cake({ sponge: '#4A2A1B', frost: '#5A3322', drip: '#2E170D', top: 'shards', pipe: '#6B3D27', seed: 2, band: '#2E170D' }),
  'cake-fudge': cake({ sponge: '#3E2216', frost: '#4A2A1B', drip: '#24120A', top: 'shards', shard: '#5B3220', pipe: '#3E2216', seed: 3 }),
  'cake-hazelnut': cake({ frost: '#8A5A36', drip: '#4A2A1B', top: 'hazelnuts', pipe: '#A9784E', seed: 4 }),
  'cake-vanilla': cake({ frost: '#FBF3E4', top: 'candles', pipe: '#FFFFFF', seed: 5, bg: '#F6EADF' }),
  'cake-rainbow': cake({ frost: '#FFFFFF', top: 'rainbow', pipe: '#FFFFFF', seed: 6, band: '#F7A8B8', layers: 3, bg: '#F3EAF0' }),
  'cake-redvelvet': cake({ frost: '#FFF6EE', drip: '', top: 'heart', pipe: '#FFFFFF', seed: 7, band: '#A4202E', layers: 2, bg: '#F6E6E2' }),
  'cake-blackforest': cake({ frost: '#FFFDF8', drip: '#3B2016', top: 'cherries', pipe: '#FFFFFF', seed: 8 }),
  'cake-fruit': cake({ frost: '#FFFDF6', top: 'fruits', pipe: '#FFFFFF', seed: 9, bg: '#EEF1E2' }),
  'cake-butterscotch': cake({ frost: '#F4D9A4', drip: '#C98326', top: 'caramel', pipe: '#F9E7C3', seed: 10, bg: '#F6EAD6' }),
  'cake-strawberry': cake({ frost: '#F8C9CF', drip: '#E0566F', top: 'strawberries', pipe: '#FBDDE1', seed: 11, bg: '#F7E7E6' }),
  'cake-rasmalai': cake({ frost: '#FBEBC7', drip: '', top: 'pista', roses: true, pipe: '#FFF5DC', seed: 12, bg: '#F6EEDB' }),
  'cake-milk': cake({ frost: '#FFF8EC', top: 'strawberries', pipe: '#FFFFFF', seed: 13, band: '#F4E1BE' }),
  'cake-pista': cake({ frost: '#E3ECC8', top: 'pista', pipe: '#EEF3DA', seed: 14, bg: '#EEF0E0' }),
  'pastry-chocolate': pastry({ layers: ['#4A2A1B', '#2E170D', '#4A2A1B', '#2E170D', '#4A2A1B'], top: '#2E170D', frost: '#6B3D27', deco: 'choc', drip: true }),
  'pastry-blackforest': pastry({ layers: ['#FFFDF8', '#4A2A1B', '#FFFDF8', '#4A2A1B'], top: '#FFFDF8', frost: '#F3EAE0', deco: 'cherry' }),
  'pastry-pineapple': pastry({ layers: ['#F8E7B8', '#FFF8E8', '#F8E7B8', '#FFF8E8'], top: '#F6C94C', frost: '#FFF4D6', deco: 'pineapple', drip: true, bg: '#F6EEDB' }),
  'pastry-redvelvet': pastry({ layers: ['#A4202E', '#FFF6EE', '#A4202E', '#FFF6EE'], top: '#FFF6EE', frost: '#F2E6DC', deco: 'crumb', bg: '#F6E6E2' }),
  'cupcake-chocolate': cupcake({ liner: '#C49A4A', sponge: '#4A2A1B', frost: '#5A3322', top: 'curls' }),
  'cupcake-vanilla': cupcake({ liner: '#3B2418', sponge: '#E9C98F', frost: '#FBF1DC', top: 'bean' }),
  'cupcake-strawberry': cupcake({ liner: '#F2A7B5', sponge: '#E9C98F', frost: '#F8C9CF', top: 'sprinkles', bg: '#F7E7E6' }),
  'cookie-chocolate': cookies({ base: '#D9A05B', chips: '#3B2016', seed: 3 }),
  'cookie-butter': cookies({ base: '#EBC27E', pattern: true, seed: 4 }),
  'cookie-oat': cookies({ base: '#C99158', raisins: true, oats: true, seed: 5 }),
  'macaron-assorted': macarons({ sets: [['#F4B6C2', '#FFF4F6'], ['#BFD89A', '#FFF8EA'], ['#C9A8E0', '#FFF4FB'], ['#F6D58A', '#FFFDF2'], ['#9ED3D9', '#FFFFFF']] }),
  'macaron-chocolate': macarons({ sets: [['#6B3D27', '#2E170D'], ['#7C4A30', '#3B2016'], ['#5A3322', '#24120A'], ['#8A5A36', '#3B2016'], ['#6B3D27', '#2E170D']], bg: '#F3E6D8' }),
  'macaron-pistachio': macarons({ sets: [['#BFD89A', '#F9D9E1'], ['#C7DDA4', '#F9D9E1'], ['#F4C2CE', '#EEF6E2'], ['#BFD89A', '#F9D9E1'], ['#F4C2CE', '#EEF6E2']], bg: '#EEF0E0' }),
  'bread-milk': bread({ crust: '#D9A05B', crumb: '#FFF4DE', slice: true }),
  'bread-wheat': bread({ crust: '#A8693A', crumb: '#E9CFA6', scores: true, slice: true }),
  'bread-multigrain': bread({ crust: '#8F5A31', crumb: '#DDBF94', seeds: true, slice: true }),
  'bread-garlic': bread({ crust: '#D69A48', crumb: '#FFF1D6', herbs: true, scores: true }),
  'bun-cream': buns({ crust: '#D58E3F', cream: true }),
  'bun-coconut': buns({ crust: '#D9A05B', coconut: true }),
  'bun-masala': buns({ crust: '#C8792D', sesame: true }),
  'puff-veg': puffs({ fill: '#E7B43C', green: true }),
  'puff-egg': puffs({ fill: '#C46B2B', egg: true }),
  'puff-paneer': puffs({ fill: '#D9572B', paneer: true }),
  'snack-khari': snack('khari'),
  'snack-sandwich': snack('sandwich'),
  'snack-breadsticks': snack('breadsticks'),
  'drink-coffee': drink('coffee'),
  'drink-chocolate': drink('chocolate'),
  'drink-lime': drink('lime'),
  'placeholder': frame(`<g transform="translate(300 230)" fill="none" stroke="#C49A4A" stroke-width="3"><circle r="60"/><path d="M-26 6 h52 M-20 6 v26 h40 v-26 M0 -26 c8 8 8 16 0 22 c-8 -6 -8 -14 0 -22z"/></g><text x="300" y="350" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#8A6249">Vijaya Sweets &amp; Bakery</text>`)
};

for (const [name, svg] of Object.entries(FILES)) fs.writeFileSync(path.join(OUT, name + '.svg'), svg.replace(/\n\s*/g, '\n'));
console.log(`Wrote ${Object.keys(FILES).length} illustrations to ${OUT}`);

// ---------- Hero cake (transparent, larger) ----------
function hero() {
  const r = rng(42);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560" width="560" height="560"><defs>
  <linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#E7CD95"/><stop offset=".5" stop-color="#C49A4A"/><stop offset="1" stop-color="#8E6A2B"/></linearGradient>
  <linearGradient id="t1" x1="0" x2="1"><stop offset="0" stop-color="#3A2014"/><stop offset=".4" stop-color="#5E3624"/><stop offset=".75" stop-color="#4A2A1B"/><stop offset="1" stop-color="#2A160D"/></linearGradient>
  <linearGradient id="t2" x1="0" x2="1"><stop offset="0" stop-color="#E9DCC8"/><stop offset=".4" stop-color="#FFF8EC"/><stop offset=".75" stop-color="#F6ECDC"/><stop offset="1" stop-color="#D9C7AE"/></linearGradient>
  <radialGradient id="sh" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>`;
  // stand
  s += `<ellipse cx="280" cy="500" rx="150" ry="18" fill="url(#sh)"/>
  <path d="M235 495 h90 l-14 -70 h-62z" fill="url(#g)"/><ellipse cx="280" cy="495" rx="70" ry="12" fill="url(#g)"/>
  <ellipse cx="280" cy="425" rx="200" ry="34" fill="#8E6A2B"/><ellipse cx="280" cy="418" rx="200" ry="34" fill="url(#g)"/><ellipse cx="280" cy="414" rx="184" ry="27" fill="#F0DDB0" opacity=".35"/>`;
  // bottom tier
  const tier = (cx, top, w, h, ry, fill, drip, pearls) => {
    let t = `<path d="M${cx - w / 2} ${top} v${h} a${w / 2} ${ry} 0 0 0 ${w} 0 v-${h}z" fill="${fill}"/>`;
    if (drip) {
      let d = `M${cx - w / 2} ${top}`;
      for (let i = 0; i <= 12; i++) { const px = cx - w / 2 + (w / 12) * i; const tt = i / 12; const base = top + Math.sin(Math.PI * tt) * ry; const l = 16 + r() * 50; d += ` L${px - 8} ${base + 5} Q${px - 8} ${base + l} ${px} ${base + l} Q${px + 8} ${base + l} ${px + 8} ${base + 5}`; }
      t += `<path d="${d} L${cx + w / 2} ${top}Z" fill="${drip}"/>`;
    }
    t += `<ellipse cx="${cx}" cy="${top}" rx="${w / 2}" ry="${ry}" fill="${drip || '#FFF8EC'}"/>`;
    if (pearls) for (let i = 0; i <= 18; i++) { const px = cx - w / 2 + 6 + (w - 12) * (i / 18); const tt = (px - cx + w / 2) / w; t += `<circle cx="${px}" cy="${top + h + Math.sin(Math.PI * tt) * ry - 3}" r="6" fill="url(#g)"/>`; }
    return t;
  };
  s += tier(280, 300, 320, 110, 46, 'url(#t1)', '#2A160D', true);
  // gold band on bottom tier
  s += `<path d="M120 380 a160 46 0 0 0 320 0" stroke="url(#g)" stroke-width="5" fill="none"/>`;
  s += tier(280, 190, 220, 100, 32, 'url(#t2)', null, true);
  s += `<path d="M170 255 a110 32 0 0 0 220 0" stroke="#E8C8D0" stroke-width="9" fill="none" opacity=".6"/>`;
  // ganache top on upper tier
  let d = 'M170 190';
  for (let i = 0; i <= 9; i++) { const px = 170 + 22 * i, tt = i / 9, base = 190 + Math.sin(Math.PI * tt) * 32, l = 14 + r() * 34; d += ` L${px - 7} ${base + 4} Q${px - 7} ${base + l} ${px} ${base + l} Q${px + 7} ${base + l} ${px + 7} ${base + 4}`; }
  s += `<path d="${d} L390 190Z" fill="#3B2016"/><ellipse cx="280" cy="190" rx="110" ry="32" fill="#3B2016"/><ellipse cx="270" cy="183" rx="70" ry="14" fill="#fff" opacity=".1"/>`;
  // toppings: strawberries, macarons, gold leaf
  s += `<path d="M232 186 Q248 226 264 186 Q248 170 232 186z" fill="#D7263D"/><path d="M236 182 l6 5 6 -8 6 8 6 -5 -4 -6h-16z" fill="#4F8A3A"/>`;
  s += `<path d="M300 180 Q318 226 336 180 Q318 162 300 180z" fill="#C81E36" transform="rotate(14 318 190)"/><path d="M304 176 l6 5 6 -8 6 8 6 -5 -4 -6h-16z" fill="#4F8A3A" transform="rotate(14 318 190)"/>`;
  s += `<g transform="translate(268 132) rotate(-12)"><path d="M-30 14 q0 18 30 18 q30 0 30 -18z" fill="#E9A8B6"/><rect x="-28" y="6" width="56" height="10" rx="5" fill="#FFF4F6"/><path d="M-30 8 q0 -24 30 -24 q30 0 30 24z" fill="#F4B6C2"/><ellipse cx="-8" cy="-6" rx="10" ry="4" fill="#fff" opacity=".4"/></g>`;
  s += `<path d="M286 120 l10 -50 l22 6 l-6 46z" fill="#2A160D"/><path d="M294 82 l16 5" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>`;
  [[250, 160], [325, 150], [300, 200], [215, 196], [350, 196]].forEach(([x, y]) => { s += `<path d="M${x} ${y} l6 -8 l7 5 l-3 9z" fill="url(#g)"/>`; });
  // sparkles
  [[90, 150, 10], [470, 110, 14], [460, 300, 8], [80, 330, 7]].forEach(([x, y, k]) => { s += `<path d="M${x} ${y - k} L${x + k * .3} ${y - k * .3} L${x + k} ${y} L${x + k * .3} ${y + k * .3} L${x} ${y + k} L${x - k * .3} ${y + k * .3} L${x - k} ${y} L${x - k * .3} ${y - k * .3}z" fill="#E7CD95" opacity=".9"/>`; });
  return s + '</svg>';
}
fs.writeFileSync(path.join(__dirname, '..', 'public', 'img', 'hero-cake.svg'), hero());

fs.writeFileSync(path.join(__dirname, '..', 'public', 'img', 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="31" fill="#3B2418"/><circle cx="32" cy="32" r="26" fill="none" stroke="#C49A4A" stroke-width="1.5"/><text x="32" y="40" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="20" fill="#E7CD95">VSB</text></svg>`);
console.log('Wrote hero-cake.svg and favicon.svg');
