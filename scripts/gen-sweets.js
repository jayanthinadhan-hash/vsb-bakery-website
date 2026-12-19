'use strict';
// Illustrations for Indian sweets, savouries and a few bakery items, in the same
// style as scripts/gen-images.js. Writes into public/img/products and artifact/img/products.
// Run: node scripts/gen-sweets.js
const fs = require('fs');
const path = require('path');
const OUTS = [path.join(__dirname, '..', 'public', 'img', 'products'), path.join(__dirname, '..', 'artifact', 'img', 'products')];

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
function rng(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

function frame(inner, { bg = '#F7EEE2', accent = '#EAD9C2', scale = 1.12 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 480" width="600" height="480">
<defs>
  <radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${shade(bg, .45)}"/><stop offset=".65" stop-color="${bg}"/><stop offset="1" stop-color="${shade(bg, -.06)}"/></radialGradient>
  <radialGradient id="shadow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#3B2418" stop-opacity=".28"/><stop offset="1" stop-color="#3B2418" stop-opacity="0"/></radialGradient>
  <radialGradient id="ball" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient>
</defs>
<rect width="600" height="480" fill="url(#bg)"/>
<circle cx="300" cy="230" r="205" fill="none" stroke="${accent}" stroke-width="1.2"/>
<circle cx="300" cy="230" r="188" fill="none" stroke="${accent}" stroke-width=".6" stroke-dasharray="2 6"/>
<g transform="translate(300 262) scale(${scale}) translate(-300 -262)">${inner}</g>
</svg>`;
}
const plate = (cy = 380, rx = 200) => `<ellipse cx="300" cy="${cy + 16}" rx="${rx + 12}" ry="24" fill="url(#shadow)"/>
<ellipse cx="300" cy="${cy}" rx="${rx}" ry="${rx * .2}" fill="#fff"/><ellipse cx="300" cy="${cy - 4}" rx="${rx - 24}" ry="${(rx - 24) * .17}" fill="#F3ECE3"/>
<ellipse cx="300" cy="${cy}" rx="${rx}" ry="${rx * .2}" fill="none" stroke="#C49A4A" stroke-width="3" opacity=".7"/>`;
const bowl = (fill, cy = 300) => `<ellipse cx="300" cy="${cy + 108}" rx="190" ry="22" fill="url(#shadow)"/>
<path d="M120 ${cy} Q120 ${cy + 110} 300 ${cy + 110} Q480 ${cy + 110} 480 ${cy} Z" fill="#fff"/>
<path d="M120 ${cy} Q120 ${cy + 110} 300 ${cy + 110} Q480 ${cy + 110} 480 ${cy} Z" fill="none" stroke="#C49A4A" stroke-width="3" opacity=".7"/>
<ellipse cx="300" cy="${cy}" rx="180" ry="34" fill="${fill}"/>`;
const sphere = (cx, cy, r, color) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#ball)"/>`;

// pile positions for round sweets on a plate
const PILE = [[230, 330], [300, 336], [370, 330], [265, 280], [335, 280], [300, 232]];

function laddu(color, { seed = 1, texture = 'boondi', nuts = false } = {}) {
  const r = rng(seed);
  let s = plate();
  for (const [x, y] of PILE) {
    s += sphere(x, y, 46, color);
    if (texture === 'boondi') for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = r() * 38; s += `<circle cx="${x + Math.cos(a) * d}" cy="${y + Math.sin(a) * d}" r="${4 + r() * 3}" fill="${shade(color, r() > .5 ? .25 : -.15)}" opacity=".8"/>`; }
    if (texture === 'grain') for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = r() * 40; s += `<circle cx="${x + Math.cos(a) * d}" cy="${y + Math.sin(a) * d}" r="1.8" fill="${shade(color, -.3)}" opacity=".6"/>`; }
    if (nuts) for (let i = 0; i < 4; i++) { const a = r() * Math.PI * 2, d = r() * 26; s += `<ellipse cx="${x + Math.cos(a) * d}" cy="${y + Math.sin(a) * d}" rx="7" ry="4" fill="${i % 2 ? '#8DB255' : '#E9D3A8'}" transform="rotate(${r() * 180} ${x + Math.cos(a) * d} ${y + Math.sin(a) * d})"/>`; }
  }
  return frame(s);
}
function mysorePak(color, { seed = 2, porous = true } = {}) {
  const r = rng(seed);
  let s = plate();
  const blocks = [[180, 300], [300, 300], [420, 300], [240, 228], [360, 228]];
  for (const [x, y] of blocks) {
    const w = 104, h = 58, d = 26;
    s += `<path d="M${x - w / 2} ${y} l${d} -${d} h${w} l-${d} ${d} z" fill="${shade(color, .25)}"/>`;
    s += `<path d="M${x + w / 2} ${y} l${d} -${d} v${h} l-${d} ${d} z" fill="${shade(color, -.18)}"/>`;
    s += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
    if (porous) for (let i = 0; i < 16; i++) s += `<ellipse cx="${x - w / 2 + 8 + r() * (w - 16)}" cy="${y + 8 + r() * (h - 16)}" rx="${2 + r() * 3}" ry="${1.5 + r() * 2}" fill="${shade(color, -.3)}" opacity=".55"/>`;
    s += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="8" fill="${shade(color, -.25)}" opacity=".35"/>`;
  }
  return frame(s);
}
function jangeri(color, { mini = false } = {}) {
  let s = plate();
  const spots = mini ? [[200, 330], [300, 340], [400, 330], [250, 280], [350, 280], [300, 228]] : [[230, 320], [370, 320], [300, 250]];
  const R = mini ? 40 : 62;
  for (const [x, y] of spots) {
    let d = '';
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const px = x + Math.cos(a) * R * .62, py = y + Math.sin(a) * R * .62 * .6; d += `<circle cx="${px}" cy="${py}" r="${R * .32}" fill="none" stroke="${color}" stroke-width="${R * .16}"/>`; }
    s += d + `<ellipse cx="${x}" cy="${y}" rx="${R * .9}" ry="${R * .55}" fill="none" stroke="${shade(color, -.12)}" stroke-width="${R * .14}"/>`;
    s += `<ellipse cx="${x - R * .3}" cy="${y - R * .25}" rx="${R * .25}" ry="${R * .1}" fill="#fff" opacity=".35"/>`;
  }
  return frame(s);
}
function barfi(color, { seed = 3, garnish = '#8DB255', layer = null, silver = false, diamond = false } = {}) {
  const r = rng(seed);
  let s = plate();
  const pcs = [[190, 320], [300, 330], [410, 320], [245, 255], [355, 255]];
  for (const [x, y] of pcs) {
    const w = 96, h = 30, d = 30;
    if (diamond) {
      s += `<path d="M${x} ${y - 44} L${x + 66} ${y} L${x} ${y + 44} L${x - 66} ${y} Z" fill="${shade(color, .2)}"/>`;
      s += `<path d="M${x - 66} ${y} L${x} ${y + 44} L${x + 66} ${y} L${x + 66} ${y + 14} L${x} ${y + 58} L${x - 66} ${y + 14} Z" fill="${shade(color, -.12)}"/>`;
      if (silver) s += `<path d="M${x} ${y - 40} L${x + 60} ${y} L${x} ${y + 40} L${x - 60} ${y} Z" fill="#fff" opacity=".45"/>`;
      continue;
    }
    s += `<path d="M${x - w / 2} ${y} l${d} -${d} h${w} l-${d} ${d} z" fill="${shade(color, .22)}"/>`;
    s += `<path d="M${x + w / 2} ${y} l${d} -${d} v${h} l-${d} ${d} z" fill="${shade(color, -.18)}"/>`;
    s += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
    if (layer) s += `<rect x="${x - w / 2}" y="${y + h * .45}" width="${w}" height="${h * .3}" fill="${layer}"/>`;
    if (silver) s += `<path d="M${x - w / 2 + 6} ${y - 3} l${d - 4} -${d - 6} h${w - 10} l-${d - 4} ${d - 6} z" fill="#fff" opacity=".5"/>`;
    if (garnish) for (let i = 0; i < 5; i++) s += `<circle cx="${x - w / 2 + d * .5 + 14 + r() * (w - 20)}" cy="${y - d * .5 + (r() - .5) * 14}" r="3.5" fill="${garnish}"/>`;
  }
  return frame(s);
}
function peda(color, { seed = 4, dot = '#C49A4A' } = {}) {
  let s = plate();
  for (const [x, y] of PILE) {
    s += `<ellipse cx="${x}" cy="${y + 10}" rx="52" ry="24" fill="${shade(color, -.18)}"/>`;
    s += `<ellipse cx="${x}" cy="${y}" rx="52" ry="24" fill="${color}"/>`;
    s += `<ellipse cx="${x}" cy="${y}" rx="18" ry="8" fill="${shade(color, -.12)}"/>`;
    if (dot) s += `<circle cx="${x}" cy="${y - 1}" r="5" fill="${dot}"/>`;
    s += `<ellipse cx="${x - 22}" cy="${y - 9}" rx="14" ry="4" fill="#fff" opacity=".35"/>`;
  }
  return frame(s);
}
function syrupBowl(ballColor, syrup, { flat = false, garnish = null, coconut = false, dry = false } = {}) {
  if (dry) {
    const r = rng(9); let s = plate();
    for (const [x, y] of PILE) { s += `<ellipse cx="${x}" cy="${y}" rx="52" ry="36" fill="${ballColor}"/><ellipse cx="${x}" cy="${y}" rx="52" ry="36" fill="url(#ball)"/>`; if (coconut) for (let i = 0; i < 30; i++) { const a = r() * Math.PI * 2, d = r() * 40; s += `<rect x="${x + Math.cos(a) * d}" y="${y + Math.sin(a) * d * .65}" width="5" height="2" fill="#fff" opacity=".9" transform="rotate(${r() * 180} ${x + Math.cos(a) * d} ${y + Math.sin(a) * d * .65})"/>`; } }
    return frame(s);
  }
  let s = bowl(syrup);
  const spots = [[230, 292], [300, 300], [370, 292], [300, 262]];
  for (const [x, y] of spots) {
    if (flat) { s += `<ellipse cx="${x}" cy="${y}" rx="46" ry="20" fill="${ballColor}"/><ellipse cx="${x - 14}" cy="${y - 6}" rx="14" ry="4" fill="#fff" opacity=".5"/>`; }
    else s += sphere(x, y - 14, 40, ballColor);
    if (garnish) for (let i = 0; i < 4; i++) s += `<ellipse cx="${x - 16 + i * 10}" cy="${y - (flat ? 4 : 30)}" rx="5" ry="2.5" fill="${garnish}"/>`;
  }
  return frame(s);
}
function sompapdi(color) {
  const r = rng(7); let s = plate();
  for (const [x, y] of [[200, 300], [320, 305], [260, 238], [380, 240]]) {
    const w = 96;
    s += `<path d="M${x - w / 2} ${y} l26 -26 h${w} l-26 26 z" fill="${shade(color, .25)}"/><path d="M${x + w / 2} ${y} l26 -26 v70 l-26 26 z" fill="${shade(color, -.15)}"/><rect x="${x - w / 2}" y="${y}" width="${w}" height="70" fill="${color}"/>`;
    for (let i = 0; i < 18; i++) s += `<path d="M${x - w / 2 + 4} ${y + 4 + i * 3.6} q${w / 2} ${(r() - .5) * 6} ${w - 8} 0" stroke="${shade(color, -.2)}" stroke-width="1" fill="none" opacity=".6"/>`;
  }
  return frame(s);
}
function roundPastry(color, { glaze = true, half = false, seed = 5 } = {}) {
  let s = plate();
  const r = rng(seed);
  for (const [x, y] of PILE) {
    if (half) s += `<path d="M${x - 54} ${y + 10} A54 40 0 0 1 ${x + 54} ${y + 10} Z" fill="${color}"/><path d="M${x - 54} ${y + 10} h108" stroke="${shade(color, -.25)}" stroke-width="6" stroke-dasharray="6 5"/>`;
    else s += `<ellipse cx="${x}" cy="${y + 8}" rx="50" ry="26" fill="${shade(color, -.2)}"/><ellipse cx="${x}" cy="${y}" rx="50" ry="26" fill="${color}"/>`;
    if (!half) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; s += `<path d="M${x + Math.cos(a) * 20} ${y + Math.sin(a) * 10} L${x + Math.cos(a) * 46} ${y + Math.sin(a) * 23}" stroke="${shade(color, -.25)}" stroke-width="3"/>`; }
    if (glaze) s += `<ellipse cx="${x - 16}" cy="${y - 8}" rx="18" ry="6" fill="#fff" opacity=".45"/>`;
    if (r() > .3) s += `<circle cx="${x}" cy="${y}" r="5" fill="#8DB255"/>`;
  }
  return frame(s);
}
function savoury(base, bits, { seed = 6, kind = 'mix' } = {}) {
  const r = rng(seed); let s = bowl(base);
  if (kind === 'mix') for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const x = 300 + Math.cos(a) * d * 165, y = 300 + Math.sin(a) * d * 28 - r() * 30; const c = bits[i % bits.length]; s += r() > .5 ? `<rect x="${x}" y="${y}" width="${8 + r() * 10}" height="3" rx="1.5" fill="${c}" transform="rotate(${r() * 180} ${x} ${y})"/>` : `<circle cx="${x}" cy="${y}" r="${3 + r() * 4}" fill="${c}"/>`; }
  if (kind === 'chips') for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const x = 300 + Math.cos(a) * d * 140, y = 290 + Math.sin(a) * d * 22 - r() * 40; s += `<ellipse cx="${x}" cy="${y}" rx="${26 + r() * 10}" ry="${16 + r() * 6}" fill="${bits[i % bits.length]}" stroke="${shade(bits[0], -.2)}" stroke-width="2" transform="rotate(${r() * 60 - 30} ${x} ${y})"/>`; }
  if (kind === 'sticks') for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const x = 300 + Math.cos(a) * d * 150, y = 290 + Math.sin(a) * d * 24 - r() * 36; s += `<rect x="${x}" y="${y}" width="${46 + r() * 20}" height="10" rx="5" fill="${bits[i % bits.length]}" transform="rotate(${r() * 140 - 70} ${x} ${y})"/>`; }
  if (kind === 'fritter') for (let i = 0; i < 18; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const x = 300 + Math.cos(a) * d * 130, y = 288 + Math.sin(a) * d * 22 - r() * 44; s += `<path d="M${x - 24} ${y} q${8} -${22 + r() * 8} 24 -6 q14 -${16 + r() * 10} 24 8 q-6 18 -24 14 q-20 4 -24 -16z" fill="${bits[i % bits.length]}" stroke="${shade(bits[0], -.25)}" stroke-width="2"/>`; }
  if (kind === 'nuts') for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const x = 300 + Math.cos(a) * d * 160, y = 296 + Math.sin(a) * d * 26 - r() * 34; s += `<ellipse cx="${x}" cy="${y}" rx="${bits === 'kaju' ? 14 : 9}" ry="${bits === 'kaju' ? 8 : 6}" fill="${base === '#B5651D' ? '#C4782F' : '#D69A48'}" stroke="#9B5A1E" stroke-width="1.5" transform="rotate(${r() * 180} ${x} ${y})"/>`; }
  return frame(s);
}
function murukku(color, { spiral = true } = {}) {
  let s = plate();
  const spots = [[220, 320], [380, 320], [300, 250]];
  for (const [x, y] of spots) {
    if (spiral) { let d = `M${x} ${y}`; for (let t = 0; t < 4 * Math.PI; t += .2) d += ` L${x + Math.cos(t) * t * 5.2} ${y + Math.sin(t) * t * 3}`; s += `<path d="${d}" fill="none" stroke="${shade(color, -.2)}" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="4 3"/>`; }
    else { s += `<ellipse cx="${x}" cy="${y + 6}" rx="62" ry="30" fill="${shade(color, -.2)}"/><ellipse cx="${x}" cy="${y}" rx="62" ry="30" fill="${color}"/>`; const r = rng(x); for (let i = 0; i < 24; i++) s += `<circle cx="${x - 50 + r() * 100}" cy="${y - 20 + r() * 40}" r="2.5" fill="${shade(color, -.35)}"/>`; }
  }
  return frame(s);
}
function donut() {
  let s = plate();
  const r = rng(11);
  for (const [x, y, ic] of [[220, 320, '#5A3420'], [380, 320, '#F2A7C3'], [300, 250, '#F7EBD8']]) {
    s += `<ellipse cx="${x}" cy="${y + 8}" rx="70" ry="34" fill="#B77A3C"/><ellipse cx="${x}" cy="${y}" rx="70" ry="34" fill="#D49A55"/>`;
    s += `<path d="M${x - 62} ${y} q10 -32 62 -32 q52 0 62 32 q-8 20 -20 12 q-10 14 -22 4 q-12 14 -22 2 q-12 12 -24 0 q-14 10 -22 -4 q-12 8 -14 -14z" fill="${ic}"/>`;
    s += `<ellipse cx="${x}" cy="${y - 2}" rx="20" ry="9" fill="#F3ECE3"/>`;
    for (let i = 0; i < 12; i++) s += `<rect x="${x - 50 + r() * 100}" y="${y - 24 + r() * 16}" width="8" height="3" rx="1.5" fill="${['#E85D75', '#F5C542', '#5DB7E8', '#8DB255'][i % 4]}" transform="rotate(${r() * 180} ${x} ${y})"/>`;
  }
  return frame(s);
}
function dilPasand() {
  let s = plate();
  for (const [x, y] of [[230, 320], [370, 320], [300, 252]]) {
    s += `<path d="M${x - 70} ${y + 18} L${x - 70} ${y - 12} Q${x} ${y - 40} ${x + 70} ${y - 12} L${x + 70} ${y + 18} Z" fill="#D9A25B"/>`;
    s += `<path d="M${x - 70} ${y - 12} Q${x} ${y - 40} ${x + 70} ${y - 12}" fill="none" stroke="#B47A35" stroke-width="5"/>`;
    s += `<rect x="${x - 70}" y="${y}" width="140" height="10" fill="#E8466B" opacity=".85"/>`;
    for (let i = 0; i < 6; i++) s += `<path d="M${x - 60 + i * 24} ${y - 18} q6 -6 12 0" stroke="#F3D49B" stroke-width="3" fill="none"/>`;
  }
  return frame(s);
}
function glass(fill, { top = null } = {}) {
  let s = `<ellipse cx="300" cy="412" rx="110" ry="18" fill="url(#shadow)"/>`;
  s += `<path d="M220 150 L240 400 Q300 416 360 400 L380 150 Z" fill="#fff" opacity=".55" stroke="#E2D3BF" stroke-width="3"/>`;
  s += `<path d="M226 190 L242 396 Q300 410 358 396 L374 190 Z" fill="${fill}"/>`;
  s += `<ellipse cx="300" cy="190" rx="74" ry="12" fill="${shade(fill, .2)}"/>`;
  if (top) s += top;
  s += `<path d="M236 170 L252 380" stroke="#fff" stroke-width="8" opacity=".35" stroke-linecap="round"/>`;
  return frame(s);
}
function box(sweetColor, label = '') {
  let s = `<ellipse cx="300" cy="400" rx="190" ry="22" fill="url(#shadow)"/>`;
  s += `<path d="M130 250 L300 210 L470 250 L300 290 Z" fill="#F5ECDF"/><path d="M130 250 V360 L300 400 V290 Z" fill="#E7D6BD"/><path d="M470 250 V360 L300 400 V290 Z" fill="#D8C2A1"/>`;
  s += `<path d="M150 252 L300 218 L450 252 L300 284 Z" fill="${shade(sweetColor, -.2)}" opacity=".35"/>`;
  for (const [x, y] of [[230, 250], [300, 236], [370, 250], [300, 264]]) s += `<ellipse cx="${x}" cy="${y}" rx="30" ry="14" fill="${sweetColor}"/><ellipse cx="${x - 8}" cy="${y - 4}" rx="9" ry="3" fill="#fff" opacity=".45"/>`;
  s += `<path d="M300 290 V400" stroke="#C49A4A" stroke-width="3"/>`;
  return frame(s);
}

const ITEMS = {
  'sweet-mysorepak': mysorePak('#E9B949'),
  'sweet-mysorepak-ghee': mysorePak('#D9962A', { seed: 12 }),
  'sweet-mysorepak-milk': mysorePak('#F1DDB0', { seed: 13, porous: false }),
  'sweet-laddu': laddu('#F1A72E', { texture: 'grain' }),
  'sweet-laddu-motichoor': laddu('#F28C28', { texture: 'boondi', seed: 21 }),
  'sweet-laddu-special': laddu('#E89A2F', { texture: 'boondi', nuts: true, seed: 22 }),
  'sweet-laddu-dryfruit': laddu('#8A5A3B', { texture: 'grain', nuts: true, seed: 23 }),
  'sweet-laddu-malai': laddu('#F6E9C9', { texture: 'grain', nuts: true, seed: 24 }),
  'sweet-jangeri': jangeri('#F07A1A'),
  'sweet-jangeri-mini': jangeri('#F07A1A', { mini: true }),
  'sweet-jangeri-kova': jangeri('#A0522D'),
  'sweet-jangeri-kova-mini': jangeri('#A0522D', { mini: true }),
  'sweet-badhusa': roundPastry('#D8A048'),
  'sweet-chandrakala': roundPastry('#D49A44', { half: true, seed: 31 }),
  'sweet-arasalu': murukku('#8B4A22', { spiral: false }),
  'sweet-putharekulu': sompapdi('#FBF4E6'),
  'sweet-sompapdi': sompapdi('#EED9A4'),
  'sweet-kova-white': peda('#F7EFDC'),
  'sweet-kova-green': peda('#B9D98A', { dot: '#F7EFDC' }),
  'sweet-kova-orange': peda('#F5A65B', { dot: '#F7EFDC' }),
  'sweet-kova-cake': peda('#C98A4B', { dot: '#8DB255' }),
  'sweet-doodh-peda': peda('#E6C79A'),
  'sweet-malai-kova': peda('#FFF6E2', { dot: '#E3B23C' }),
  'sweet-barfi-mango': barfi('#F6B93B', { garnish: '#8DB255' }),
  'sweet-barfi-pineapple': barfi('#F3D65A', { garnish: '#8DB255', seed: 41 }),
  'sweet-barfi-strawberry': barfi('#F49AB2', { garnish: '#FFFFFF', layer: '#F7EFDC', seed: 42 }),
  'sweet-barfi-badam': barfi('#EFD9A8', { garnish: '#C4782F', silver: true, seed: 43 }),
  'sweet-barfi-apple': barfi('#E25B4B', { garnish: '#8DB255', layer: '#F7EFDC', seed: 44 }),
  'sweet-barfi-boost': barfi('#7A4A2E', { garnish: '#F7EFDC', seed: 45 }),
  'sweet-barfi-horlicks': barfi('#E9CFA0', { garnish: '#C49A4A', seed: 46 }),
  'sweet-barfi-dryfruit': barfi('#9A6A44', { garnish: '#8DB255', layer: '#E9D3A8', seed: 47 }),
  'sweet-kaju-katli': barfi('#F2E6CF', { diamond: true, silver: true }),
  'sweet-jamun': syrupBowl('#6B2E16', '#C8792A'),
  'sweet-jamun-dry': syrupBowl('#5A2512', null, { dry: true, coconut: true }),
  'sweet-rasagulla': syrupBowl('#FFFDF5', '#F4E6C8'),
  'sweet-rasamalai': syrupBowl('#FFF8E6', '#F6E3B4', { flat: true, garnish: '#8DB255' }),
  'sweet-bengali-sandwich': barfi('#FFF5E0', { garnish: null, layer: '#F2B8C6', seed: 48 }),
  'sweet-malai-kaja': mysorePak('#E7B567', { seed: 49, porous: false }),
  'sweet-box': box('#6B2E16'),
  'savoury-mixture': savoury('#E2B25A', ['#E8A23C', '#C66A2B', '#F2D27A', '#8DB255', '#B5651D']),
  'savoury-mixture-special': savoury('#D9A24C', ['#E8A23C', '#C66A2B', '#F2D27A', '#8DB255', '#B5651D', '#F7EFDC'], { seed: 61 }),
  'savoury-omapodi': savoury('#F0C766', ['#F2CF6E', '#E5B54E'], { kind: 'sticks', seed: 62 }),
  'savoury-karasa': savoury('#D98B3A', ['#D98B3A', '#C2702A'], { kind: 'sticks', seed: 63 }),
  'savoury-chokodi-white': savoury('#F0D9A8', ['#F3DFB2', '#E6C98F'], { kind: 'mix', seed: 64 }),
  'savoury-chokodi-red': savoury('#D9672E', ['#D9672E', '#C2502A', '#E88A4A'], { kind: 'mix', seed: 65 }),
  'savoury-chekelu': murukku('#E3B15C', { spiral: false }),
  'savoury-chekelu-ragi': murukku('#7A4E3A', { spiral: false }),
  'savoury-murukku': murukku('#E2AF5C'),
  'savoury-pakoda': savoury('#C9782F', ['#C9782F', '#B86A26', '#D98B3A'], { kind: 'fritter', seed: 66 }),
  'savoury-chips': savoury('#F2C94C', ['#F2CC5B', '#EBC04A'], { kind: 'chips', seed: 67 }),
  'savoury-chips-banana': savoury('#F0D36A', ['#F1D46E', '#E8C85A'], { kind: 'chips', seed: 68 }),
  'savoury-chips-masala': savoury('#E39A3C', ['#E8A04A', '#D9823A'], { kind: 'chips', seed: 69 }),
  'savoury-chips-finger': savoury('#F2C94C', ['#F2CC5B', '#EBC04A'], { kind: 'sticks', seed: 70 }),
  'savoury-groundnut': savoury('#B5651D', 'groundnut', { kind: 'nuts', seed: 71 }),
  'savoury-kaju-fry': savoury('#C9852F', 'kaju', { kind: 'nuts', seed: 72 }),
  'savoury-gavalu': savoury('#F0C38A', ['#F3C98E', '#E8B677'], { kind: 'fritter', seed: 73 }),
  'bakery-donut': donut(),
  'bakery-dilpasand': dilPasand(),
  'drink-badam-milk': glass('#F2D78F', { top: '<circle cx="280" cy="186" r="6" fill="#C4782F"/><circle cx="310" cy="188" r="5" fill="#8DB255"/>' }),
  'drink-sarbath': glass('#E85D75', { top: '<circle cx="300" cy="186" r="8" fill="#fff" opacity=".5"/>' }),
  'drink-fruit-mix': glass('#F7A440', { top: '<circle cx="280" cy="184" r="14" fill="#E25B4B"/><circle cx="318" cy="186" r="12" fill="#8DB255"/>' })
};

for (const dir of OUTS) {
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, svg] of Object.entries(ITEMS)) fs.writeFileSync(path.join(dir, name + '.svg'), svg);
}
console.log(`Wrote ${Object.keys(ITEMS).length} illustrations to`, OUTS.length, 'folders');
