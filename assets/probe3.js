/* POCUS simulator v3 — probe handling: pose-quality meter, 3-D probe indicator with fan/rock handles,
   mouse-wheel fan/rock/rotate, two-finger twist (rotate) and pinch (pressure) on the body. */
(function(){
'use strict';
const A = window.APP, S = A.S, D = A.D;
const { $, clamp, smooth, esc } = A;
const t = (k, f) => A.t(k, f);
const scr = $('#screen'), wrap = $('#bodywrap');
/* ---------- quality meter (on the ultrasound screen) ---------- */
const qm = document.createElement('div'); qm.className = 'qmeter'; qm.id = 'qmeter'; qm.setAttribute('aria-live', 'off'); scr.appendChild(qm);
function bar(lab, v, tip) { const p = Math.round(clamp(v, 0, 1) * 100); const c = p >= 80 ? 'g' : p >= 50 ? 'y' : 'r'; return `<div class="qb" title="${esc(tip || '')}"><span>${esc(lab)}</span><i><b class="${c}" style="width:${p}%"></b></i><em>${p}</em></div>`; }
A.poseQuality = function () {
  const E = S.E; if (!E || !S.pos || !E.h) return null;
  const pos = 1 - smooth(3, A.R_NEAR, E.dist || 0) * .85 - smooth(4, 20, Math.abs(E.cross || 0)) * .15;
  const tol = E.o ? E.o.tol : 30; const ang = E.orient === 'off' ? Math.max(0, .45 - ((E.od || 90) - tol) / 90) : 1 - .5 * Math.pow((E.od || 0) / tol, 2);
  const tl = E.sweep ? 1 - smooth(25, 34, Math.abs(S.tilt)) : 1 - smooth(4, 26, Math.abs(S.tilt));
  const rk = 1 - smooth(4, 26, Math.abs(S.rock));
  return { pos: clamp(pos, 0, 1), ang: clamp(E.mirrored ? ang * .5 : ang, 0, 1), tilt: clamp(Math.min(tl, rk), 0, 1), q: E.q || 0, v: E.v, mirrored: E.mirrored, probe: E.probe, zone: E.zone };
};
let lastQ = '';
function meter() {
  if (!S.pos || S.phantom || S.quizShow || S.pageMode || S.dual || (A.vol && !A.vol.ready)) { if (lastQ) { qm.innerHTML = ''; qm.classList.remove('on'); lastQ = ''; } return; }
  const Q = A.poseQuality(); let h;
  if (!Q || Q.zone === 'none') h = `<div class="qt">${esc(t('qNone', 'No standard window nearby'))}</div>`;
  else {
    const V = D.V[Q.v]; const real = Math.round((A.volW || 0) * 100);
    h = `<div class="qt">${esc(t('qTarget', 'Nearest window'))}: <b>${esc(V ? V.short : '')}</b>${Q.mirrored ? ' · <span class="warn">' + esc(t('qMirror', 'marker flipped')) + '</span>' : ''}${Q.probe === 'wrong' ? ' · <span class="warn">' + esc(t('qProbe', 'probe?')) + '</span>' : ''}</div>`
      + bar(t('qPos', 'Position'), Q.pos, 'Distance from the window and off-plane slide') + bar(t('qAng', 'Rotation'), Q.ang, 'Probe rotation vs the standard plane') + bar(t('qTilt', 'Fan / rock'), Q.tilt, 'Tilt from the conventional aim')
      + `<div class="qr">${esc(t('qAll', 'Overall'))} <b>${Math.round(Q.q * 100)}%</b> · ${real > 4 ? esc(t('qReal', 'REAL reference blended')) + ' ' + real + '%' : esc(t('qModel', 'SIMULATED volume model'))}</div>`;
  }
  { const gh = A.gel && A.gel.hint(); if (gh) h += `<div class="qr warn gelhint">${esc(gh)}</div>`; }
  if (h !== lastQ) { qm.innerHTML = h; qm.classList.add('on'); lastQ = h; }
}
/* ---------- 3-D probe indicator ---------- */
const box = document.createElement('div'); box.className = 'p3d'; box.id = 'p3d';
box.innerHTML = `<canvas width="240" height="240" aria-label="3-D probe orientation: drag to fan (up/down) and rock (left/right); double-click to level"></canvas><div class="p3l">${esc(t('p3dTip', 'Drag: ↕ fan · ↔ rock'))}</div>`;
wrap.appendChild(box);
const pc = box.querySelector('canvas'), px = pc.getContext('2d');
let lastKey = '';
function proj(p, side) { const s = side === 'back' ? -1 : 1; return [s * p[0] + .5 * s * p[2] * 0 + .42 * (s * p[2]), p[1] - .55 * (s * p[2])]; }
function draw3d() {
  if (!A.vol || !A.vol.ready) return;
  if (!S.pos || S.pageMode) { box.classList.remove('on'); return; }
  box.classList.add('on');
  const key = [S.pos.x.toFixed(1), S.pos.y.toFixed(1), S.theta, S.tilt, S.rock, S.press.toFixed(2), S.probe, S.side, S.lift || 0, A.gel ? A.gel.level(S.side, S.pos.x, S.pos.y).toFixed(2) : ''].join('|'); if (key === lastKey) return; lastKey = key;
  const P = A.vol.computePose(); const W = pc.width, H = pc.height; px.clearRect(0, 0, W, H);
  if (!P || P.off) { px.fillStyle = 'rgba(255,255,255,.7)'; px.font = '600 22px Lexend, sans-serif'; px.textAlign = 'center'; px.fillText(t('p3dOff', 'off the body'), W / 2, H / 2); return; }
  const sc = A.probe4 ? 9.5 : 15, cx = W / 2, cy = H * (A.probe4 ? .5 : .56);
  const pt = v => { const q = proj(v, P.side); return [cx + q[0] * sc, cy + q[1] * sc]; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const O = [0, 0, 0];
  // skin patch (tangent plane at the contact point)
  const n = P.n, tx = (() => { const v = [n[2], 0, -n[0]]; const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; })(), ty = [0, 1, 0];
  const quad = [add(mul(tx, -4), mul(ty, -4)), add(mul(tx, 4), mul(ty, -4)), add(mul(tx, 4), mul(ty, 4)), add(mul(tx, -4), mul(ty, 4))].map(pt);
  px.fillStyle = 'rgba(233,201,177,.55)'; px.strokeStyle = 'rgba(207,165,136,.9)'; px.lineWidth = 2; px.beginPath(); quad.forEach((q, i) => i ? px.lineTo(q[0], q[1]) : px.moveTo(q[0], q[1])); px.closePath(); px.fill(); px.stroke();
  // head/feet arrow on the skin
  px.strokeStyle = 'rgba(80,60,50,.8)'; px.fillStyle = 'rgba(80,60,50,.9)'; px.font = '600 16px Lexend, sans-serif'; px.textAlign = 'center';
  const hd = pt(mul(ty, -5)); px.fillText(t('head', 'head'), hd[0], hd[1]);
  // beam fan (inside the body)
  const half = S.probe === 'linear' ? 0 : (S.probe === 'curvilinear' ? .5 : .7), dep = 6;
  const fanPts = S.probe === 'linear' ? [add(mul(P.m, -1.1), O), add(mul(P.m, 1.1), O), add(add(mul(P.m, 1.1), mul(P.w, dep)), O), add(add(mul(P.m, -1.1), mul(P.w, dep)), O)]
    : [O, add(mul(P.w, dep * Math.cos(half)), mul(P.m, dep * Math.sin(half))), add(mul(P.w, dep), O), add(mul(P.w, dep * Math.cos(half)), mul(P.m, -dep * Math.sin(half)))];
  px.fillStyle = 'rgba(140,220,200,.28)'; px.strokeStyle = 'rgba(140,220,200,.85)'; px.beginPath(); fanPts.map(pt).forEach((q, i) => i ? px.lineTo(q[0], q[1]) : px.moveTo(q[0], q[1])); px.closePath(); px.fill(); px.stroke();
  if (A.probe4) { // v4: realistic probe pivoting on the skin (+ gel film under the face)
    const gl = A.gel ? A.gel.level(S.side, S.pos.x, S.pos.y) : 1;
    if (gl > .05) { const gq = [add(mul(tx, -2.6), mul(ty, -2.2)), add(mul(tx, 2.6), mul(ty, -2.2)), add(mul(tx, 2.6), mul(ty, 2.2)), add(mul(tx, -2.6), mul(ty, 2.2))].map(pt);
      px.fillStyle = `rgba(200,235,255,${(.25 + .45 * gl).toFixed(2)})`; px.strokeStyle = 'rgba(255,255,255,.7)'; px.lineWidth = 1.5; px.beginPath(); gq.forEach((q, i) => i ? px.lineTo(q[0], q[1]) : px.moveTo(q[0], q[1])); px.closePath(); px.fill(); px.stroke(); }
    A.probe4.draw3d(px, P, pt, p => (P.side === 'back' ? -p[2] : p[2]) * .5 - p[1] * .2);
  } else {
  // probe body: box along -w (handle), width along m, thickness along k
  const L = A.probe4 ? 13 : 5.2, wd = S.probe === 'curvilinear' ? 1.6 : S.probe === 'linear' ? 1.4 : 0.9, th = .55;
  const corner = (a, b, c) => add(add(mul(P.m, a * wd), mul(P.k, b * th)), mul(P.w, -c * L));
  const faces = [[[-1, -1, 0], [1, -1, 0], [1, -1, 1], [-1, -1, 1]], [[-1, 1, 0], [1, 1, 0], [1, 1, 1], [-1, 1, 1]], [[-1, -1, 0], [-1, 1, 0], [-1, 1, 1], [-1, -1, 1]], [[1, -1, 0], [1, 1, 0], [1, 1, 1], [1, -1, 1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]];
  const fz = f => f.reduce((s, c) => { const p = corner(c[0], c[1], c[2]); return s + (P.side === 'back' ? -p[2] : p[2]) * .5 - p[1] * .2; }, 0);
  faces.map(f => ({ f, z: fz(f) })).sort((a, b) => b.z - a.z).forEach(({ f }, i) => { px.fillStyle = ['#cfe3df', '#e9f3f1', '#b9d0cb', '#dcebe8', '#ffffff'][i % 5]; px.strokeStyle = '#557'; px.lineWidth = 1.5; px.beginPath(); f.map(c => pt(corner(c[0], c[1], c[2]))).forEach((q, j) => j ? px.lineTo(q[0], q[1]) : px.moveTo(q[0], q[1])); px.closePath(); px.fill(); px.stroke(); });
  // orientation marker (on the +m side near the face)
  const mk = pt(add(mul(P.m, wd + .25), mul(P.w, -.8))); px.fillStyle = '#ff7a59'; px.beginPath(); px.arc(mk[0], mk[1], 6, 0, 7); px.fill();
  }
  // press arrow
  if (S.press > .05) { const LL = A.probe4 ? 15.5 : 5.2; const a = pt(mul(P.w, -LL - 1.6)), b = pt(mul(P.w, -LL - .2)); px.strokeStyle = '#F4C977'; px.lineWidth = 3 + S.press * 4; px.beginPath(); px.moveTo(a[0], a[1]); px.lineTo(b[0], b[1]); px.stroke(); }
  px.fillStyle = 'rgba(255,255,255,.92)'; px.font = '600 15px Lexend, sans-serif'; px.textAlign = 'left';
  px.fillText(`fan ${S.tilt > 0 ? '+' : ''}${S.tilt}° · rock ${S.rock > 0 ? '+' : ''}${S.rock}°`, 8, H - 30); px.fillText(`${t('pressure', 'Pressure')} ${Math.round(S.press * 100)}`, 8, H - 10);
}
/* drag on the indicator: fan / rock */
let pd = null;
pc.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pd = { x: e.clientX, y: e.clientY, t: S.tilt, r: S.rock }; try { pc.setPointerCapture(e.pointerId); } catch (er) {} });
pc.addEventListener('pointermove', e => { if (!pd) return; e.stopPropagation(); const dx = e.clientX - pd.x, dy = e.clientY - pd.y; S.tilt = clamp(Math.round(pd.t - dy / 3), -30, 30); S.rock = clamp(Math.round(pd.r + dx / 3), -30, 30); A.syncFine && A.syncFine(); A.drawProbe(); A.update(); });
const pend = () => { if (pd) { pd = null; A.modeEvent && A.modeEvent('tilt'); } }; pc.addEventListener('pointerup', pend); pc.addEventListener('pointercancel', pend);
pc.addEventListener('dblclick', e => { e.stopPropagation(); S.tilt = 0; S.rock = 0; A.syncFine && A.syncFine(); A.drawProbe(); A.update(); });
/* ---------- wheel on the body: fan; Shift = rock; Alt/Ctrl = rotate ---------- */
wrap.addEventListener('wheel', e => {
  if (!S.pos || S.pageMode) return; e.preventDefault();
  const d = e.deltaY > 0 ? -1 : 1;
  if (e.altKey || e.ctrlKey) A.rotate(d * 5);
  else if (e.shiftKey) { S.rock = clamp(S.rock + d * 2, -30, 30); A.drawProbe(); A.update(); A.modeEvent && A.modeEvent('rock'); }
  else { S.tilt = clamp(S.tilt + d * 2, -30, 30); A.drawProbe(); A.update(); A.modeEvent && A.modeEvent('tilt'); }
  A.syncFine && A.syncFine();
}, { passive: false });
/* ---------- two-finger gestures on the body (capture phase, before the drag handler) ---------- */
const touches = new Map(); let G2 = null;
function g2start() { const [a, b] = Array.from(touches.values()); G2 = { ang: Math.atan2(b.y - a.y, b.x - a.x), dist: Math.hypot(b.x - a.x, b.y - a.y), th: S.theta, pr: S.press }; }
wrap.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' || e.target.closest('.p3d')) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size === 2 && S.pos) { e.stopPropagation(); e.preventDefault(); g2start(); }
}, true);
wrap.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (G2 && touches.size === 2) { e.stopPropagation(); e.preventDefault();
    const [a, b] = Array.from(touches.values()); const ang = Math.atan2(b.y - a.y, b.x - a.x), dist = Math.hypot(b.x - a.x, b.y - a.y);
    let dth = (ang - G2.ang) * 180 / Math.PI; S.theta = A.norm(Math.round((G2.th + dth) / 5) * 5);
    S.press = clamp(G2.pr + (G2.dist - dist) / 160, 0, 1); S.pressTarget = null;
    A.syncFine && A.syncFine(); A.drawProbe(); A.update(); }
}, true);
const tend = e => { touches.delete(e.pointerId); if (G2 && touches.size < 2) { G2 = null; A.modeEvent && A.modeEvent('rotate'); } };
wrap.addEventListener('pointerup', tend, true); wrap.addEventListener('pointercancel', tend, true);
/* ---------- loop ---------- */
setInterval(() => { try { meter(); draw3d(); } catch (e) { /* keep the UI alive */ } }, 110);
})();
