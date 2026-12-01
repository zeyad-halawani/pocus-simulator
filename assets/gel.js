/* POCUS simulator v4 — ultrasound gel: deposits on the skin, spreading along the probe path, the gel bottle, and lifting the probe.
   Gel couples the probe to the skin (no air gap). The beam model (volume.js) reads A.gel.level() per transducer element:
   no gel / an air gap / a lifted probe → dropout with air reverberation, exactly where contact is lost. Everything here is SIMULATED. */
(function(){
'use strict';
const A = window.APP, S = A.S;
const { $, clamp, sv, esc } = A;
const t = (k, f) => A.t(k, f);
const CMU = A.CM_PER_UNIT || .2;
const FP = { linear: [9.8, 2.9], curvilinear: [15, 5], phased: [5, 4.1] }; // footprint half length / half width (SVG units, 5 per cm)
const G = { front: [], back: [] }; let carry = 0, last = null, lastSide = null, ver = 0, drawnVer = -1;
const isPh = () => A.isPhone && A.isPhone();
function level(side, x, y) {
  const L = G[side || S.side]; let s = 0;
  for (let i = 0; i < L.length; i++) { const d = L[i], dx = x - d.x, dy = y - d.y; if (dx * dx + dy * dy > 9 * d.rx * d.rx) continue;
    const u = dx * d.c + dy * d.s, v = -dx * d.s + dy * d.c; s += d.a * Math.exp(-(u * u) / (d.rx * d.rx) - (v * v) / (d.ry * d.ry)); if (s > 1.6) break; }
  return Math.min(1, s);
}
function push(side, x, y, rx, ry, ang, a) {
  const L = G[side]; L.push({ x, y, rx, ry, c: Math.cos(ang), s: Math.sin(ang), ang, a, seed: Math.random() });
  if (L.length > (isPh() ? 70 : 120)) { let k = 0; for (let i = 1; i < L.length; i++) if (L[i].a < L[k].a) k = i; L.splice(k, 1); }
  ver++;
}
/* a fresh blob from the bottle (a few overlapping drops → an organic puddle) */
function blob(side, x, y, amt) {
  amt = amt == null ? 1.25 : amt;
  push(side, x, y, 15, 12.5, Math.random() * 3, amt * .8);
  for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, r = 5 + Math.random() * 6; push(side, x + Math.cos(a) * r, y + Math.sin(a) * r, 7 + Math.random() * 4, 5.5 + Math.random() * 3, Math.random() * 3, amt * .45); }
  carry = Math.max(carry, 1);
}
function prime(side, x, y) { if (S.autoGel === false) return; if (level(side, x, y) < .6) blob(side, x, y, 1.1); carry = Math.max(carry, 1); last = { x, y }; lastSide = side; }
/* probe sweeping over the skin: picks gel up, smears it along the path, and slowly runs out */
function tick() {
  const p = S.pos;
  if (!p || S.lift > .05) { if (!p) last = null; else last = { x: p.x, y: p.y }; lastSide = S.side; return; }
  if (!last || lastSide !== S.side) { // scanning starts: the probe goes down on the skin
    if (S.autoGel !== false && level(S.side, p.x, p.y) < .3) apply(true);
    last = { x: p.x, y: p.y }; lastSide = S.side; return; }
  const dx = p.x - last.x, dy = p.y - last.y, d = Math.hypot(dx, dy); if (d < .4) return;
  const fp = FP[S.probe] || FP.curvilinear, th = ((S.theta || 0) - 90) * Math.PI / 180; // footprint long axis on the body
  const n = Math.min(30, Math.ceil(d / 2.5));
  for (let i = 1; i <= n; i++) { const qx = last.x + dx * i / n, qy = last.y + dy * i / n, st = d / n;
    const under = level(S.side, qx, qy);
    carry = Math.max(carry * Math.exp(-st * CMU / 14), under * .85); // ~14 cm of travel uses up the film on the probe
    if (under < carry * .7 && carry > .08) push(S.side, qx, qy, fp[0] * 1.05, fp[1] * 1.6, th, carry * .55);
  }
  last = { x: p.x, y: p.y };
}
/* the gel bottle: squeeze a blob at the probe (or at the window centre if the probe is off) */
function apply(auto) {
  const p = S.pos; if (!p) return;
  const side = S.side, x = p.x, y = p.y; let k = 0; const t0 = performance.now();
  bottle(x, y, !!auto);
  const step = () => { const kk = Math.min(1, (performance.now() - t0) / 520); const da = (kk - k) * 1.25; k = kk; if (da > 0) { if (G[side].length && G[side][G[side].length - 1].pour) G[side][G[side].length - 1].a += da * .8; else { push(side, x, y, 14, 12, Math.random() * 3, da * .8); G[side][G[side].length - 1].pour = 1; } }
    if (kk < 1) requestAnimationFrame(step); else { G[side].forEach(g => delete g.pour); blob(side, x, y, .5); A.drawProbe(); A.update(); }
    A.drawProbe(); };
  requestAnimationFrame(step); carry = 1;
  A.modeEvent && A.modeEvent('gel');
}
function wipe() { G.front.length = 0; G.back.length = 0; carry = 0; ver++; A.drawProbe(); A.update(); }
/* ---------- drawing: glossy translucent gel (goo-merged drops + specular highlight) ---------- */
let defsOk = false;
function defs() {
  if (defsOk && document.getElementById('gelF')) return; defsOk = true;
  const d = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); d.setAttribute('width', 0); d.setAttribute('height', 0); d.style.position = 'absolute';
  d.innerHTML = `<defs>
  <filter id="gelF" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
   <feGaussianBlur in="SourceAlpha" stdDeviation="1.7" result="b"/>
   <feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 14 -5" result="goo"/>
   <feFlood flood-color="#d6efff" flood-opacity=".34"/><feComposite in2="goo" operator="in" result="tint"/>
   <feMorphology in="goo" operator="erode" radius="1.1" result="er"/><feComposite in="goo" in2="er" operator="out" result="edge"/>
   <feFlood flood-color="#6f93a8" flood-opacity=".55"/><feComposite in2="edge" operator="in" result="rim"/>
   <feGaussianBlur in="goo" stdDeviation="1.8" result="gb"/>
   <feSpecularLighting in="gb" surfaceScale="3.2" specularConstant="1.25" specularExponent="28" lighting-color="#ffffff" result="sp"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting>
   <feComposite in="sp" in2="er" operator="in" result="spi"/>
   <feMerge><feMergeNode in="tint"/><feMergeNode in="rim"/><feMergeNode in="spi"/></feMerge>
  </filter>
  <filter id="gelFlite" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="b"/><feColorMatrix in="b" type="matrix" values="0 0 0 0 .84  0 0 0 0 .94  0 0 0 0 1  0 0 0 14 -5" result="goo"/><feComponentTransfer in="goo" result="t"><feFuncA type="linear" slope=".42"/></feComponentTransfer><feMorphology in="goo" operator="erode" radius="1" result="er"/><feComposite in="goo" in2="er" operator="out" result="edge"/><feColorMatrix in="edge" type="matrix" values="0 0 0 0 .45  0 0 0 0 .58  0 0 0 0 .66  0 0 0 .55 0" result="rim"/><feMerge><feMergeNode in="t"/><feMergeNode in="rim"/></feMerge></filter>
  <linearGradient id="gBottle" x1="0" x2="1"><stop offset="0" stop-color="#4a8fc4" stop-opacity=".85"/><stop offset=".35" stop-color="#9fd3f5" stop-opacity=".9"/><stop offset=".7" stop-color="#5aa2d6" stop-opacity=".85"/><stop offset="1" stop-color="#2f6f9f" stop-opacity=".9"/></linearGradient>
  </defs>`;
  document.body.appendChild(d);
}
function draw(g) {
  if (ver === drawnVer && g.childNodes.length && !A.gel.dirty) return; drawnVer = ver; A.gel.dirty = false; defs();
  const L = G[S.side]; g.innerHTML = ''; if (!L.length) return;
  const lite = isPh();
  const grp = sv('g', { filter: `url(#${lite ? 'gelFlite' : 'gelF'})`, class: 'gel' });
  let h = '';
  for (const d of L) { const p = A.toPhoto(d.x, d.y), k = A.kAt(d.x, d.y); const al = clamp(d.a * 1.4, .12, 1);
    h += `<ellipse cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" rx="${(d.rx * k[0] * Math.sqrt(Math.min(1.3, d.a + .35))).toFixed(1)}" ry="${(d.ry * k[1] * Math.sqrt(Math.min(1.3, d.a + .35))).toFixed(1)}" transform="rotate(${(A.dispAngle((d.ang * 180 / Math.PI) + 90, d.x, d.y) - 90).toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})" fill="rgba(205,236,255,${(al * .55).toFixed(2)})"/>`; }
  grp.innerHTML = h; g.appendChild(grp);
  // wet sheen rim (refraction) — thin, cheap
  const rim = sv('g', { class: 'gelrim' }); let r = '';
  for (const d of L) { if (d.a < .35) continue; const p = A.toPhoto(d.x, d.y), k = A.kAt(d.x, d.y);
    r += `<ellipse cx="${(p.x - d.rx * k[0] * .25).toFixed(1)}" cy="${(p.y - d.ry * k[1] * .35).toFixed(1)}" rx="${(d.rx * k[0] * .35).toFixed(1)}" ry="${(d.ry * k[1] * .16).toFixed(1)}" fill="rgba(255,255,255,${Math.min(.55, d.a * .4).toFixed(2)})"/>`; }
  rim.innerHTML = r; g.appendChild(rim);
}
/* bottle animation on the body */
function bottle(x, y, auto) {
  const g = document.querySelector('#body .gel-l'); if (!g) return;
  const p = A.toPhoto(x, y);
  const b = sv('g', { class: 'gelbottle', transform: `translate(${(p.x + 14).toFixed(1)} ${(p.y - 40).toFixed(1)}) rotate(-140)` });
  b.innerHTML = `<rect x="-7" y="-2" width="14" height="30" rx="5" fill="url(#gBottle)" stroke="#1d4d73" stroke-width=".8"/>
   <rect x="-5.5" y="3" width="11" height="13" rx="2" fill="rgba(255,255,255,.85)"/><text x="0" y="11.5" font-size="4.2" text-anchor="middle" fill="#1d4d73" font-weight="700">GEL</text>
   <rect x="-4" y="-6" width="8" height="5" rx="1.2" fill="#f2f4f6" stroke="#9aa" stroke-width=".5"/><path d="M-1.6 -6 L-0.6 -13 L0.6 -13 L1.6 -6 Z" fill="#f2f4f6" stroke="#9aa" stroke-width=".5"/>
   <path class="drip" d="M0 -13 Q-2 -20 0 -26 Q2 -20 0 -13" fill="rgba(210,238,255,.85)"/>`;
  g.parentNode.appendChild(b);
  setTimeout(() => b.classList.add('go'), 20); setTimeout(() => b.remove(), auto ? 700 : 900);
}
/* contact hints for the quality meter */
function hint() {
  if (!S.pos) return '';
  if (S.lift > .05) return t('gelLifted', 'Probe lifted: no contact, no image (U or tap the body to put it down)');
  const R = A.vol && A.vol.R; if (!R || R.couple == null) return '';
  if (R.couple < .45) return (R.gelC < .25 ? t('gelNone', 'No gel: air between probe and skin. Add gel (J)') : t('gelPoor', 'Poor contact at the edge: level the probe or press a little'));
  if (R.couple < .8) return t('gelPart', 'Partial contact: dark edge(s). More gel (J), level the probe or press');
  return '';
}
setInterval(() => { try { tick(); if (ver !== drawnVer) A.drawProbe(); } catch (e) {} }, 60);
A.gel = { level, apply, wipe, prime, draw, hint, deposits: G, carry: () => carry, dirty: true,
  levelAtWorld(side, X, Y) { const x = side === 'back' ? 200 - X / CMU : 200 + X / CMU; return level(side, x, Y / CMU); } };
A.lift = function (on) { S.lift = (on == null ? !(S.lift > .05) : on) ? 1.5 : 0; A.drawProbe(); A.update(); A.modeEvent && A.modeEvent('lift'); };
/* tray buttons: gel bottle + lift (inserted next to the probe choice) */
const tray = $('#probeBtns');
if (tray && !$('#gelRow')) {
  const row = document.createElement('div'); row.className = 'gelrow'; row.id = 'gelRow';
  row.innerHTML = `<button class="gelb" id="btnGel" title="${esc(t('gelTip', 'Squeeze ultrasound gel onto the skin at the probe (J)'))}"><svg viewBox="-12 -16 24 40" aria-hidden="true"><rect x="-7" y="-2" width="14" height="30" rx="5" fill="#7fbde6" stroke="#1d4d73" stroke-width="1"/><rect x="-5" y="4" width="10" height="11" rx="2" fill="#fff"/><rect x="-4" y="-6" width="8" height="5" rx="1.2" fill="#f2f4f6"/><path d="M-1.6 -6 L-0.6 -13 L0.6 -13 L1.6 -6 Z" fill="#f2f4f6"/></svg><span>${esc(t('gel', 'Gel'))}</span></button>
   <button class="gelb" id="btnLift" aria-pressed="false" title="${esc(t('liftTip', 'Lift the probe off the skin (U): the image is lost'))}"><span class="ic">⤒</span><span>${esc(t('lift', 'Lift'))}</span></button>
   <label class="gelauto" title="${esc(t('autoGelTip', 'Put gel on automatically when you start scanning or jump to a window'))}"><input type="checkbox" id="autoGel" checked> ${esc(t('autoGel', 'Auto gel'))}</label>
   <button class="gelb sm" id="btnWipe" title="${esc(t('wipeTip', 'Wipe the gel off the patient'))}">${esc(t('wipe', 'Wipe'))}</button>`;
  tray.parentNode.insertBefore(row, tray.nextSibling);
  $('#btnGel').onclick = () => { if (!S.pos) return; S.lift = 0; apply(false); };
  $('#btnLift').onclick = () => A.lift();
  $('#autoGel').onchange = e => { S.autoGel = e.target.checked; };
  $('#btnWipe').onclick = wipe;
  setInterval(() => { const b = $('#btnLift'); if (b) { const on = S.lift > .05; b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); } }, 200);
}
document.addEventListener('keydown', e => {
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'j' || e.key === 'J') { if (S.pos) { S.lift = 0; apply(false); } }
  else if (e.key === 'u' || e.key === 'U') A.lift();
});
})();
