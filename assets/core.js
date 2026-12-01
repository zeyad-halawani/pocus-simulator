/* POCUS simulator v2 — core: state, helpers, scan evaluation (probe physics), body SVG, probe input.
   Plain ES2017, no modules, no fetch (file:// safe). */
(function(){
'use strict';
const D = window.SIM, A = window.APP = window.APP || {};
const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, html) => { const e = document.createElement(tag); if (attrs) for (const k in attrs) { if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; };
const sv = (tag, attrs) => { const e = document.createElementNS(NS, tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const norm = a => ((a % 360) + 360) % 360;
const angDiff = (a, b) => { const d = Math.abs(norm(a) - norm(b)); return d > 180 ? 360 - d : d; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const t = (k, f) => (A.t ? A.t(k, f) : (f != null ? f : k));
Object.assign(A, { D, $, $$, el, sv, clamp, norm, angDiff, esc, smooth });

/* ---------- state ---------- */
const S = A.S = {
  mode: 'free', side: 'front', zoom: 'torso', showWin: true, showLm: false,
  probe: 'linear', preset: 'lung', pos: null, theta: 0,
  depth: 4, gain: 50, tgc: [50, 50, 50, 50, 50, 50, 50, 50], focus: .5, dr: 60, harm: false, wz: 1, wzc: [.5, .45],
  tilt: 0, rock: 0, press: 0, pressTarget: null, lift: 0, autoGel: true,
  frozen: false, labels: false, imode: 'B', phantom: false,
  cd: { x: .5, y: .4, w: .55, h: .42, scale: 40, gain: 55, steer: 0, inv: false },
  pw: { gx: .5, gy: .4, ang: 0, scale: 100, aug: 0, augT: -99 },
  mm: { x: .5, speed: 2 },
  tool: null, meas: [], annots: [], bmark: true, dual: null, cine: 0,
  vIdx: {}, override: null, quizShow: null, ghost: null, saved: 0, clips: 0, E: null,
  lang: 'en', lecture: false, bladder: null
};
const R_ON = 15, R_NEAR = 38, CM_PER_UNIT = 0.2;
A.R_ON = R_ON;
/* ---------- realistic body photo (AI-generated illustration) <-> model frame ----------
   The scanning model keeps its own frame (legacy body units, 0.2 cm/unit: X right->left, Y head->feet).
   The photo is mapped onto it with landmark tables (head, chin, sternal notch, nipple line, umbilicus,
   pubis, knee, ankle, sole) vertically and, per row, the torso / leg outline horizontally, so every
   window hotspot and every drag position lines up with the anatomy shown in the photo. */
const PH_W = 720, PH_H = 1280;
const BM = {
  front: { img: 'assets/img/body_front.jpg', mid: 355,
    vt: [[0, 10], [22, 48], [122, 152], [172, 205], [252, 291], [402, 408], [530, 505], [742, 745], [930, 1005], [972, 1150], [1000, 1215]],
    hw: [[150, 40], [205, 60], [225, 108], [260, 112], [300, 110], [340, 106], [380, 99], [400, 96], [440, 101], [470, 107], [505, 113], [535, 118], [600, 124]],
    legs: [[520, 290, 420, 60], [620, 284, 426, 56], [700, 280, 428, 49], [760, 276, 432, 42], [800, 265, 443, 38], [860, 259, 449, 43], [940, 251, 456, 30], [1000, 249, 458, 22], [1100, 231, 475, 28], [1150, 220, 485, 26]] },
  back: { img: 'assets/img/body_back.jpg', mid: 355,
    vt: [[0, 0], [22, 32], [122, 140], [172, 192], [252, 282], [402, 402], [530, 502], [742, 752], [930, 1010], [972, 1170], [1000, 1230]],
    hw: [[140, 40], [192, 60], [215, 108], [260, 112], [320, 108], [340, 104], [400, 96], [440, 101], [470, 107], [500, 113], [535, 118], [600, 124]],
    legs: [[520, 290, 420, 60], [620, 284, 426, 56], [700, 282, 426, 48], [760, 277, 431, 42], [800, 266, 442, 38], [860, 260, 446, 42], [940, 255, 451, 30], [1000, 252, 453, 21], [1100, 248, 456, 28], [1170, 250, 455, 25]] }
};
const TWm = [[150, 75], [165, 80], [180, 92], [200, 97], [250, 96], [300, 92], [350, 89], [400, 81], [450, 87], [490, 91], [520, 87], [535, 78]];
const LRm = [[520, 40], [600, 38], [700, 34], [750, 29], [830, 24], [980, 22]];
function lerpTab(T, x, col) { col = col || 1; if (x <= T[0][0]) return T[0][col]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i]; return a[col] + (b[col] - a[col]) * (x - a[0]) / (b[0] - a[0]); } return T[T.length - 1][col]; }
function invTab(T, y) { if (y <= T[0][1]) return T[0][0]; for (let i = 1; i < T.length; i++) if (y <= T[i][1]) { const a = T[i - 1], b = T[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return T[T.length - 1][0]; }
const LEG_A = 528, LEG_B = 552;
function toPhoto(x, y, side) { const B = BM[side || S.side]; const py = lerpTab(B.vt, y);
  const tor = () => B.mid + (x - 200) * lerpTab(B.hw, py) / lerpTab(TWm, y);
  const leg = () => { const sg = x < 200 ? -1 : 1; const c = lerpTab(B.legs, py, sg < 0 ? 1 : 2), R = lerpTab(B.legs, py, 3); return c + (x - (200 + sg * 42)) * R / lerpTab(LRm, y); };
  let px; if (y <= LEG_A) px = tor(); else if (y >= LEG_B) px = leg(); else { const k = (y - LEG_A) / (LEG_B - LEG_A); px = tor() * (1 - k) + leg() * k; }
  return { x: px, y: py }; }
function toModel(px, py, side) { const B = BM[side || S.side]; const y = invTab(B.vt, py);
  if (y <= (LEG_A + LEG_B) / 2) return { x: 200 + (px - B.mid) * lerpTab(TWm, y) / lerpTab(B.hw, py), y };
  const sg = px < B.mid ? -1 : 1; const c = lerpTab(B.legs, py, sg < 0 ? 1 : 2), R = lerpTab(B.legs, py, 3);
  return { x: 200 + sg * 42 + (px - c) * lerpTab(LRm, y) / R, y }; }
function kAt(x, y, side) { const a = toPhoto(x - 1, y, side), b = toPhoto(x + 1, y, side), c = toPhoto(x, y - 1, side), d = toPhoto(x, y + 1, side); return [Math.abs(b.x - a.x) / 2, Math.abs(d.y - c.y) / 2]; }
function dispAngle(theta, x, y, side) { const k = kAt(x, y, side), r = theta * Math.PI / 180; return Math.atan2(Math.sin(r) * k[0], Math.cos(r) * k[1]) * 180 / Math.PI; }
function mapPath(d, side) { d = d.replace(/cx="(-?[\d.]+)" cy="(-?[\d.]+)"/g, (m, x, y) => { const p = toPhoto(+x, +y, side); return `cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}"`; }); return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, x, y) => { const p = toPhoto(+x, +y, side); return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }); }
A.bodyMap = { toPhoto, toModel, kAt, dispAngle, BM, PH_W, PH_H };
/* zoom regions in photo pixels */
const ZOOMS = { torso: [190, 165, 340, 500], abdo: [215, 262, 280, 389], legs: [140, 540, 440, 660], whole: [104, 0, 512, 1280] };

/* ---------- data helpers ---------- */
const anat = th => S.side === 'front' ? norm(th) : norm(360 - th);
const screenA = (a, side) => (side || S.side) === 'front' ? norm(a) : norm(360 - a);
function dirName(a) { const k = Math.round(norm(a) / 45) * 45 % 360; return t('dir' + k, D.DIRS[k]); }
function hotspotsFor(v) { return D.H.filter(h => h.orient && h.orient.some(o => o.v === v)); }
function mediaIdFor(v, o) {
  if (S.override && S.override.v === v) return S.override.m;
  const list = D.V[v].variants; let i = clamp(S.vIdx[v] || 0, 0, list.length - 1); let id = list[i];
  const m = D.M[id];
  if (m && m.plane && o && o.plane) { const want = o.plane[0]; if (m.plane !== want) { const alt = list.find(x => D.M[x].plane === want); if (alt) id = alt; } }
  return id;
}
function isOkProbe(v, p) { const P = D.V[v].probes; return P.best.includes(p) ? 'best' : P.ok.includes(p) ? 'ok' : 'wrong'; }
Object.assign(A, { anat, screenA, dirName, hotspotsFor, mediaIdFor, isOkProbe });

/* ---------- geometry ---------- */
function segT(h, x, y) { const vx = h.x2 - h.x, vy = h.y2 - h.y; return clamp(((x - h.x) * vx + (y - h.y) * vy) / (vx * vx + vy * vy), 0, 1); }
function nearestPoint(h, x, y) { if (h.x2 == null) return [h.x, h.y]; const s = segT(h, x, y); return [h.x + s * (h.x2 - h.x), h.y + s * (h.y2 - h.y)]; }
function distTo(h, x, y) { const [px, py] = nearestPoint(h, x, y); return Math.hypot(x - px, y - py); }
/* front ribs: quadratic curves M118 y Q150 y+12 192 y+4 (mirrored on the patient's left) */
const RIBS_F = [196, 222, 248, 274];
function ribY(y0, x) { // returns rib centre-line y at x (or null)
  let xx = x > 200 ? 400 - x : x; if (xx < 112 || xx > 196) return null;
  let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; const X = (1 - m) * (1 - m) * 118 + 2 * (1 - m) * m * 150 + m * m * 192; if (X < xx) lo = m; else hi = m; }
  const m = (lo + hi) / 2; return y0 + 24 * m * (1 - m) + 4 * m * m;
}
function onRib(x, y) { if (S.side !== 'front') return false; for (const r of RIBS_F) { const ry = ribY(r, x); if (ry != null && Math.abs(y - ry) < 4.6) return true; } return false; }
A.onRib = onRib; A.ribY = ribY; A.RIBS_F = RIBS_F;

/* ---------- evaluation (the probe physics model) ---------- */
function orientW(a, o) {
  const d0 = angDiff(a, o.a), d1 = angDiff(a, o.a + 180), d = Math.min(d0, d1);
  const w = d <= o.tol ? 1 - 0.5 * Math.pow(d / o.tol, 2) : Math.max(0, 0.5 - (d - o.tol) / 40);
  return { d, w, flip: d1 < d0 };
}
function tgc8(a) { if (a.length === 8) return a; const n = a.length; return Array.from({ length: 8 }, (_, i) => { const f = i / 7 * (n - 1), j = Math.min(n - 2, Math.floor(f)), k = f - j; return Math.round(a[j] * (1 - k) + a[j + 1] * k); }); }
A.tgc8 = tgc8;
function evaluate() {
  if (!S.tgc || S.tgc.length !== 8) S.tgc = tgc8(S.tgc || [50, 50, 50]);
  const E = { zone: 'none', hints: [], h: null, q: 0, blend: [] };
  if (!S.pos) { E.zone = 'unplaced'; return E; }
  let best = null, bd = 1e9;
  for (const h of D.H) { if (h.side !== S.side) continue; const d = distTo(h, S.pos.x, S.pos.y); if (d < bd) { bd = d; best = h; } }
  if (!best || bd > R_NEAR) { E.zone = 'none'; return E; }
  E.h = best; E.dist = bd; E.zone = bd <= R_ON ? 'on' : 'near';
  const a = anat(S.theta); E.a = a;
  // orientation weights (continuous: rotating crossfades between planes)
  const ws = best.orient.map(o => Object.assign({ o }, orientW(a, o)));
  ws.sort((p, q) => q.w - p.w);
  const pk = ws[0]; E.o = pk.o; E.od = pk.d;
  E.orient = pk.d <= pk.o.tol ? (pk.flip ? 'flip' : 'ok') : 'off';
  const v = pk.o.v, V = D.V[v]; E.v = v; E.V = V;
  const dotRight = D.PRESETS[S.preset].dotRight;
  const mir = (view, flip) => { const VV = D.V[view]; const mm = VV.presetNeutral ? false : (dotRight !== !!VV.cardiac); return { mm, mirrored: flip !== mm }; };
  const m0 = mir(v, pk.flip); E.dotMismatch = m0.mm; E.mirrored = E.orient !== 'off' && m0.mirrored;
  // blend list: distinct views with weight
  const seen = {};
  for (const w of ws) { if (w.w <= 0.02 || !w.o.v) continue; const key = w.o.v + (w.o.plane || ''); if (seen[key]) continue; seen[key] = 1;
    const mi = mir(w.o.v, w.flip); E.blend.push({ v: w.o.v, o: w.o, w: w.w, mirror: mi.mirrored, m: mediaIdFor(w.o.v, w.o) }); }
  const tot = E.blend.reduce((s, b) => s + b.w, 0) || 1; E.blend.forEach(b => b.a = b.w / tot);
  E.probe = isOkProbe(v, S.probe);
  E.presetOk = V.presets.includes(S.preset);
  const dd = S.depth - V.depth; E.depthD = dd; E.depthOk = Math.abs(dd) <= 1;
  E.gainOk = S.gain >= 35 && S.gain <= 65;
  E.tgcOk = S.tgc.every(x => Math.abs(x - 50) <= 25);
  E.focusOk = Math.abs(S.focus - (V.focusT || .5)) <= .17;
  E.m = mediaIdFor(v, pk.o); E.M = D.M[E.m];
  // in-plane slide (pan) and out-of-plane offset
  const [tx, ty] = nearestPoint(best, S.pos.x, S.pos.y);
  const th = S.theta * Math.PI / 180, ux = Math.sin(th), uy = -Math.cos(th);
  const dx = S.pos.x - tx, dy = S.pos.y - ty;
  E.along = dx * ux + dy * uy; E.cross = dx * Math.cos(th) + dy * Math.sin(th);
  E.panCm = E.along * CM_PER_UNIT;
  const qDist = 1 - smooth(6, R_NEAR, bd) * 0.9;
  const qCross = 1 - smooth(5, 19, Math.abs(E.cross)) * 0.8;
  const sweep = !!(V.sweep && E.M && E.M.sweep);
  E.sweep = sweep;
  const qTilt = sweep ? 1 : 1 - smooth(12, 30, Math.abs(S.tilt)) * 0.6;
  const qRock = 1 - smooth(12, 30, Math.abs(S.rock)) * 0.5;
  const qOri = E.orient === 'off' ? 0.35 : 1 - 0.35 * Math.pow(pk.d / pk.o.tol, 2);
  E.q = clamp(qDist * qCross * qTilt * qRock * qOri, 0, 1);
  E.tiltOff = !sweep && Math.abs(S.tilt) > 15; E.rockOff = Math.abs(S.rock) > 15;
  // ribs
  E.rib = !!(best.rib && S.probe !== 'curvilinear' && onRib(S.pos.x, S.pos.y));
  const along90 = angDiff(S.theta, 90) < 25 || angDiff(S.theta, 270) < 25;
  if (E.rib && along90) E.rib = false;
  E.ribStripes = !!(V.cardiac && S.probe === 'curvilinear');
  // bowel gas: steady graded pressure clears it (handbook ch.8.1 pitfalls)
  E.gas = V.gas ? clamp((0.5 - S.press) / 0.5, 0, 1) : 0;
  // vein compression
  E.compressible = !!(E.M && (E.M.type === 'pair' || E.M.type === 'split' || E.M.press));
  E.compressed = S.press >= 0.6;
  E.good = E.zone === 'on' && E.orient !== 'off' && !E.mirrored && E.probe !== 'wrong';
  E.great = E.good && E.depthOk && E.gainOk && E.presetOk && !E.rib && E.q > .7;
  buildHints(E);
  return E;
}
function buildHints(E) {
  const V = E.V, H = E.hints, push = (tx, c) => H.push({ t: tx, c: c || '' });
  if (E.zone === 'near') {
    const [tx, ty] = nearestPoint(E.h, S.pos.x, S.pos.y), dx = tx - S.pos.x, dy = ty - S.pos.y;
    let dir;
    if (Math.abs(dy) >= Math.abs(dx)) dir = dy < 0 ? t('dir0', 'the head') : t('dir180', 'the feet');
    else dir = (dx > 0) === (S.side === 'front') ? t('dir90', "the patient's left") : t('dir270', "the patient's right");
    push(t('hSlide', 'Slide closer: the window is toward ') + dir + '.', 'bad');
  }
  if (E.probe === 'wrong') {
    const best = V.probes.best.map(p => D.PROBES[p].name).join(' or ');
    if (S.probe === 'linear') push('Linear = high frequency, shallow: it cannot reach this target. Use the ' + best + '.', 'bad');
    else if (V.probes.best.includes('linear')) push('Superficial target: the linear probe gives the sharp, shallow image. (' + D.PROBES[S.probe].name + ' is low frequency.)', 'bad');
    else if (V.cardiac && S.probe === 'curvilinear') push('Big footprint: the ribs block the beam (black stripes). The phased array fits between the ribs.', 'bad');
    else push('Wrong probe for this window. Use the ' + best + '.', 'bad');
  } else if (E.probe === 'ok') push('Acceptable probe. Best: ' + V.probes.best.map(p => D.PROBES[p].name).join(' or ') + '.');
  if (E.orient === 'off') {
    push('Off-plane: point the marker ' + V.marker + '.', 'bad');
    if (V.offHint) push(V.offHint);
    if (E.v === 'plax' || E.v === 'psax') push('Same spot: PLAX = marker → right shoulder; rotate 90° clockwise for PSAX (→ left shoulder). Watch the planes blend as you turn.');
    if (E.v === 'subx' || E.v === 'ivc') push('Subxiphoid: marker → patient’s left = 4-chamber; rotate to the head = IVC long axis.');
  } else if (E.mirrored) {
    if (E.orient === 'flip' && !E.dotMismatch) push('Marker reversed: the image is mirrored. Turn the probe 180° (marker ' + V.marker.split('(')[0].trim() + ').', 'bad');
    else if (V.cardiac) push('The ' + D.PRESETS[S.preset].name + ' preset puts the dot screen-left, so the heart is mirrored. Choose the Cardiac preset — or turn the probe 180° (EM convention).', 'bad');
    else push('The Cardiac preset puts the dot screen-right, so left and right are swapped. Choose the ' + D.PRESETS[V.presets[0]].name + ' preset.', 'bad');
  } else if (E.orient === 'flip' && E.dotMismatch) {
    if (V.cardiac) push('EM convention: dot screen-left + marker turned 180° — the image matches the cardiology view.', 'ok');
    else push('Marker reversed and Cardiac preset: the two flips cancel. Use the ' + D.PRESETS[V.presets[0]].name + ' preset and the standard marker direction.');
  }
  if (!E.presetOk && !(E.mirrored && E.dotMismatch)) push('Preset: choose ' + V.presets.map(p => D.PRESETS[p].name).join(' or ') + '.');
  if (E.rib) push('Rib shadow: slide into the rib space, or rotate parallel to the ribs (handbook troubleshooting).', 'bad');
  if (E.gas > .25) push('Bowel gas (SIMULATED haze): use steady, graded pressure (it may take 1–2 minutes), or scan from the side.', 'bad');
  if (E.zone === 'on' && Math.abs(E.cross) > 8) push('Off the plane: slide a little sideways (perpendicular to the probe) to bring the target back.');
  if (E.tiltOff) push(S.imode === 'B' || S.imode === 'M' ? 'Fanned off the target: bring the tilt back toward 0°.' : 'Fanned for a Doppler angle: the B-mode plane is slightly oblique (expected here).');
  if (E.rockOff) push('Rocked too far: rock back to centre the target.');
  if (E.sweep && Math.abs(S.tilt) < 2 && E.zone === 'on') push('Fan (tilt slider) through the whole organ: the real clip scrubs with your hand.', 'ok');
  if (E.zone === 'on' && E.orient !== 'off') {
    if (E.depthD <= -2) push('Too shallow: the bottom is cut off — increase depth.', 'bad');
    else if (E.depthD >= 2) push('Too deep: the target is small at the top — reduce depth.', 'bad');
    if (S.gain > 65) push('Gain too high: everything grey, fluid fills in — lower the gain until fluid looks black.', 'bad');
    else if (S.gain < 35) push('Gain too low: weak echoes disappear — raise the gain.', 'bad');
    if (!E.tgcOk) push('TGC uneven: one depth band is too dark or bright — keep the sliders in a gentle line.');
    if (!E.focusOk) push('Focus: move the focus marker (◄) to the depth of your target.');
    if (E.compressible && !E.compressed) push('Compress: press the pressure slider (or C) until the artery just deforms.');
    if (E.o && E.o.plane) push(E.o.plane + ' plane.');
  }
}
A.evaluate = evaluate; A.nearestPoint = nearestPoint;

/* ---------- body SVG (shaded schematic with surface landmarks) ---------- */
const svg = $('#body');
let gRoot, gHot, gProbe, gGhost, gLm, gGel;
const mir = d => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, x, y) => (400 - +x) + ' ' + y);
function bodyMarkup(side) {
  const P = (d, c, extra) => `<path class="${c}" d="${d}" ${extra || ''}/>`;
  const both = (d, c) => P(d, c) + P(mir(d), c);
  const arm = 'M118 168 Q92 172 84 200 L50 380 Q40 430 36 470 Q38 486 50 488 Q60 486 60 474 Q66 430 76 386 L104 252 Z';
  const leg = 'M120 528 Q110 610 122 700 Q128 760 132 830 Q136 900 128 958 Q130 972 150 972 Q172 972 176 960 Q178 900 180 830 Q186 760 190 700 Q197 620 199 556 Z';
  const torso = 'M120 165 Q150 150 184 148 L216 148 Q250 150 280 165 Q300 176 298 200 L292 300 Q286 360 280 400 Q290 450 292 490 Q294 520 282 542 Q240 560 200 560 Q160 560 118 542 Q106 520 108 490 Q110 450 120 400 Q114 360 108 300 L102 200 Q100 176 120 165 Z';
  let s = `<defs>
   <radialGradient id="gSkin" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#f6e2d2"/><stop offset=".7" stop-color="#e9c9b1"/><stop offset="1" stop-color="#cfa588"/></radialGradient>
   <linearGradient id="gLimb" x1="0" x2="1"><stop offset="0" stop-color="#d4ab8f"/><stop offset=".45" stop-color="#f1d8c4"/><stop offset="1" stop-color="#cfa385"/></linearGradient>
   <linearGradient id="gTorsoShade" x1="0" x2="1"><stop offset="0" stop-color="#7a4f36" stop-opacity=".32"/><stop offset=".18" stop-color="#7a4f36" stop-opacity="0"/><stop offset=".82" stop-color="#7a4f36" stop-opacity="0"/><stop offset="1" stop-color="#7a4f36" stop-opacity=".32"/></linearGradient>
   <radialGradient id="gHead" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#f6e2d2"/><stop offset="1" stop-color="#d2a98c"/></radialGradient>
   <linearGradient id="gProbe" x1="0" x2="1"><stop offset="0" stop-color="#cfe3df"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#b9d0cb"/></linearGradient>
   <filter id="fSh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="1.5" dy="3" stdDeviation="2.2" flood-color="#000" flood-opacity=".45"/></filter>
   <filter id="fSoft"><feGaussianBlur stdDeviation="1.4"/></filter>
  </defs>`;
  s += `<image class="photo" href="${BM[side].img}" x="0" y="0" width="${PH_W}" height="${PH_H}" preserveAspectRatio="none"/>`;
  s += side === 'front' ? `<text class="drape" x="355" y="600" text-anchor="middle">${esc(t('drapeF', 'drape · fold back to scan bladder / groin'))}</text>` : `<text class="drape" x="355" y="600" text-anchor="middle">${esc(t('drapeB', 'drape'))}</text>`;
  let a = '';
  if (side === 'front') {
    a += both('M140 170 Q170 180 196 171', 'bone'); // clavicles
    a += `<path class="sternum" d="M194 172 L206 172 L207 246 L205 296 L200 306 L195 296 L193 246 Z"/>`;
    for (const y of RIBS_F) a += both(`M118 ${y} Q150 ${y + 12} 192 ${y + 4}`, 'rib');
    a += both('M200 306 Q172 334 128 374', 'costal');
    a += both('M150 176 Q140 214 156 244 Q176 258 196 246', 'muscle'); // pectoral contour
    a += `<circle class="nip" cx="158" cy="252" r="3.4"/><circle class="nip" cx="242" cy="252" r="3.4"/>`;
    a += `<path class="ln" d="M158 160 L158 300" /><path class="ln" d="M242 160 L242 300" />`;
    a += `<path class="muscle" d="M200 310 L200 520"/>` + both('M172 330 Q168 420 176 500', 'muscle');
    a += `<ellipse class="umb" cx="200" cy="402" rx="4.5" ry="5.5"/>`;
    a += both('M118 430 Q122 452 132 470', 'bone'); // iliac crest
    a += `<circle class="asis" cx="132" cy="470" r="2.6"/><circle class="asis" cx="268" cy="470" r="2.6"/>`;
    a += both('M132 470 Q160 504 192 528', 'ing'); // inguinal ligament
    a += `<path class="bone" d="M186 526 Q200 534 214 526"/>`;
    a += both('M150 735 Q158 726 166 735 Q166 752 158 756 Q150 752 150 735 Z', 'patella');
  } else {
    a += `<path class="spine" d="M200 150 L200 520"/>`;
    for (let y = 160; y <= 510; y += 17) a += `<circle class="spp" cx="200" cy="${y}" r="2.2"/>`;
    a += both('M118 214 Q142 204 166 210 L158 312 Q130 268 118 214 Z', 'scap');
    a += both('M112 330 Q150 352 196 346', 'rib');
    a += both('M118 430 Q150 420 190 432', 'bone');
    a += both('M130 556 Q160 572 196 560', 'muscle');
    a += both('M140 736 Q158 726 176 736 L170 758 Q158 764 146 758 Z', 'popf');
    a += both('M136 800 Q150 860 156 900', 'muscle');
  }
  s += `<g class="anat">` + mapPath(a, side) + `</g>`;
  return s;
}
function lmMarkup(side) {
  let s = '';
  const T = (x, y, tx, anc) => { const p = toPhoto(x, y, side); return `<text class="lmt" x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="${anc || 'start'}">${esc(tx)}</text>`; };
  if (side === 'front') {
    s += T(211, 200, t('lmSternum', 'sternum')) + T(209, 306, t('lmXiph', 'xiphoid')) + T(118, 262, t('lmNipple', 'nipple line')) + T(98, 356, t('lmCostal', 'costal margin'));
    s += T(209, 406, t('lmUmb', 'umbilicus')) + T(84, 440, t('lmIliac', 'iliac crest')) + T(110, 496, t('lmIng', 'inguinal lig.')) + T(204, 546, t('lmPubis', 'pubis')) + T(120, 726, t('lmPatella', 'patella'));
  } else {
    s += T(206, 186, t('lmSpine', 'spine')) + T(116, 272, t('lmScap', 'scapula')) + T(120, 776, t('lmPop', 'popliteal fossa')) + T(206, 444, t('lmIliac', 'iliac crest'));
  }
  return s;
}
function probeShape(type, ghost) {
  const g = sv('g', { class: 'probe' + (ghost ? ' pghost' : '') });
  const [w, l] = { linear: [7.5, 19], curvilinear: [10, 23], phased: [7, 11] }[type];
  const inner = sv('g', { class: 'pbody' });
  if (!ghost) inner.appendChild(sv('ellipse', { class: 'press', cx: 0, cy: 0, rx: w + 6, ry: l + 6 }));
  if (type === 'curvilinear') inner.appendChild(sv('path', { class: 'fp', d: `M${-w} ${-l} Q0 ${-l - 6} ${w} ${-l} L${w} ${l} Q0 ${l + 6} ${-w} ${l} Z` }));
  else inner.appendChild(sv('rect', { class: 'fp', x: -w, y: -l, width: 2 * w, height: 2 * l, rx: type === 'phased' ? 4 : 3 }));
  inner.appendChild(sv('rect', { class: 'fpface', x: -w + 2.5, y: -l + 3, width: 2 * w - 5, height: 2 * l - 6, rx: 2 }));
  inner.appendChild(sv('path', { class: 'marr', d: `M0 ${-l - 4} L0 ${-l - 17} M-4 ${-l - 13} L0 ${-l - 18} L4 ${-l - 13}` }));
  inner.appendChild(sv('circle', { class: 'mk', cx: 0, cy: -l + 4, r: 3.6 }));
  g.appendChild(inner);
  if (!ghost) { const rh = sv('circle', { class: 'rh', cx: 0, cy: -l - 26, r: 7 }); rh.dataset.handle = '1'; g.appendChild(rh); }
  return g;
}
function drawBody() {
  svg.innerHTML = '';
  gRoot = sv('g', { id: 'bodyRoot' }); svg.appendChild(gRoot);
  gRoot.innerHTML = bodyMarkup(S.side);
  gLm = sv('g', { class: 'lms' }); gLm.innerHTML = lmMarkup(S.side); gRoot.appendChild(gLm);
  const sl = sv('g', { class: 'sidelabs' });
  sl.innerHTML = (S.side === 'front'
    ? `<text class="side-lab" x="198" y="186">${esc(t('ptRight', "PATIENT'S RIGHT"))}</text><text class="side-lab" x="522" y="186" text-anchor="end">${esc(t('ptLeftS', 'LEFT'))}</text>`
    : `<text class="side-lab" x="198" y="186">${esc(t('ptLeft', "PATIENT'S LEFT"))}</text><text class="side-lab" x="522" y="186" text-anchor="end">${esc(t('ptRightS', 'RIGHT'))}</text>`) +
    `<text class="side-lab" x="355" y="24" text-anchor="middle">${esc(t('headUp', 'HEAD ↑'))} · ${esc(S.side === 'front' ? t('frontFacing', 'FRONT (facing you)') : t('backV', 'BACK'))}</text>`;
  gRoot.appendChild(sl);
  gHot = sv('g', {}); gRoot.appendChild(gHot);
  for (const h of D.H) {
    if (h.side !== S.side) continue;
    const g = sv('g', { class: 'hs', 'data-id': h.id });
    const p = toPhoto(h.x, h.y), kk = kAt(h.x, h.y), rx = R_ON * kk[0], ry = R_ON * kk[1];
    if (h.x2 != null) { const p2 = toPhoto(h.x2, h.y2); g.appendChild(sv('rect', { class: 'ringr', x: p.x - rx, y: p.y - ry, width: 2 * rx, height: p2.y - p.y + 2 * ry, rx: rx })); }
    else { g.appendChild(sv('ellipse', { class: 'ring', cx: p.x, cy: p.y, rx, ry })); g.appendChild(sv('ellipse', { class: 'pulse', cx: p.x, cy: p.y, rx, ry })); }
    const tx = sv('text', { class: 'lab', x: h.x2 != null ? p.x + rx + 6 : p.x, y: (h.x2 != null ? (p.y + toPhoto(h.x2, h.y2).y) / 2 : p.y + ry + 13), 'text-anchor': h.x2 != null ? 'start' : 'middle' });
    tx.textContent = h.label; g.appendChild(tx);
    gHot.appendChild(g);
  }
  gGel = sv('g', { class: 'gel-l' }); gRoot.appendChild(gGel); if (A.gel) A.gel.dirty = true;
  gGhost = sv('g', {}); gRoot.appendChild(gGhost);
  gProbe = sv('g', {}); gRoot.appendChild(gProbe);
  setZoom(S.zoom, true);
  drawProbe();
  svg.classList.toggle('showlm', S.showLm);
}
let dragging = false, rotating = false, dragOff = null;
function drawProbe() {
  gProbe.innerHTML = ''; gGhost.innerHTML = '';
  if (A.gel && gGel) A.gel.draw(gGel);
  if (S.pos && A.probeArt && A.probeArt(gProbe, dragging)) { /* v4: realistic 3-D probe (probe4.js) */ }
  else if (S.pos) {
    // cable (decorative)
    const pp = toPhoto(S.pos.x, S.pos.y), kk = kAt(S.pos.x, S.pos.y), ks = ((kk[0] + kk[1]) / 2).toFixed(3);
    const cx = pp.x, cy = pp.y;
    gProbe.appendChild(sv('path', { class: 'cable', d: `M${cx} ${cy} Q${cx + 50} ${cy + 40} ${cx + 90} ${cy + 180}` }));
    const p = probeShape(S.probe);
    const tiltS = Math.cos(S.tilt * Math.PI / 180), rockS = Math.cos(S.rock * Math.PI / 180);
    p.setAttribute('transform', `translate(${pp.x.toFixed(1)} ${pp.y.toFixed(1)}) rotate(${dispAngle(S.theta, S.pos.x, S.pos.y).toFixed(1)}) scale(${ks})`);
    const b = p.querySelector('.pbody'); b.setAttribute('transform', `scale(${tiltS.toFixed(3)} ${rockS.toFixed(3)}) translate(${(S.tilt / 6).toFixed(2)} ${(-S.rock / 6).toFixed(2)})`);
    const pr = p.querySelector('.press'); if (pr) pr.style.opacity = (S.press * 0.8).toFixed(2);
    if (dragging) p.classList.add('drag');
    gProbe.appendChild(p);
  }
  if (S.ghost && S.ghost.side === S.side) {
    const g = probeShape(S.ghost.probe, true); const gp = toPhoto(S.ghost.x, S.ghost.y), gk = kAt(S.ghost.x, S.ghost.y); g.setAttribute('transform', `translate(${gp.x.toFixed(1)} ${gp.y.toFixed(1)}) rotate(${dispAngle(S.ghost.theta, S.ghost.x, S.ghost.y).toFixed(1)}) scale(${((gk[0] + gk[1]) / 2).toFixed(3)})`);
    gGhost.appendChild(g);
  }
  $('#bodytip').style.display = S.pos ? 'none' : '';
}
function setZoom(z, silent) {
  S.zoom = z; const vb = ZOOMS[z]; svg.setAttribute('viewBox', vb.join(' '));
  $$('#zoomSeg button').forEach(b => b.classList.toggle('on', b.dataset.zoom === z));
  if (!silent) A.update();
}
function setSide(side) {
  if (S.side === side) return;
  S.side = side; S.pos = null;
  $$('#sideSeg button').forEach(b => b.classList.toggle('on', b.dataset.side === side));
  drawBody(); A.update();
}
function svgPoint(evt) { const pt = svg.createSVGPoint(); pt.x = evt.clientX; pt.y = evt.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
/* loupe magnifier for touch (phones: crowded upper abdomen) */
const loupe = $('#loupe');
function showLoupe(evt, p) {
  if (evt.pointerType !== 'touch') { loupe.hidden = true; return; }
  const wr = $('#bodywrap').getBoundingClientRect();
  loupe.hidden = false;
  const lx = clamp(evt.clientX - wr.left - 55, 0, wr.width - 110), ly = clamp(evt.clientY - wr.top - 150, 0, wr.height - 110);
  loupe.style.left = lx + 'px'; loupe.style.top = ly + 'px';
  const q = toPhoto(p.x, p.y); loupe.querySelector('svg').setAttribute('viewBox', `${q.x - 30} ${q.y - 30} 60 60`);
}
svg.addEventListener('pointerdown', e => {
  e.preventDefault();
  try { svg.setPointerCapture(e.pointerId); } catch (er) {}
  if (e.target && e.target.dataset && e.target.dataset.handle) { rotating = true; return; }
  const ph = svgPoint(e), p = toModel(ph.x, ph.y);
  dragging = true;
  const cur = S.pos ? toPhoto(S.pos.x, S.pos.y) : null;
  if (cur && Math.hypot(ph.x - cur.x, ph.y - cur.y) < 20) dragOff = { x: S.pos.x - p.x, y: S.pos.y - p.y };
  else { dragOff = { x: 0, y: 0 }; S.pos = { x: p.x, y: p.y }; }
  S.lift = 0; // putting the probe down on the skin
  S.ghost = null; if (S.frozen) A.setFrozen(false); showLoupe(e, S.pos); drawProbe(); A.update();
});
svg.addEventListener('pointermove', e => {
  if (!dragging && !rotating) return;
  const ph = svgPoint(e), p = toModel(ph.x, ph.y);
  if (rotating && S.pos) { const c = toPhoto(S.pos.x, S.pos.y), kk = kAt(S.pos.x, S.pos.y); const ang = Math.atan2((ph.x - c.x) / kk[0], -(ph.y - c.y) / kk[1]) * 180 / Math.PI; S.theta = norm(Math.round(ang / 5) * 5); }
  else { S.pos = { x: p.x + dragOff.x, y: p.y + dragOff.y }; showLoupe(e, S.pos); }
  drawProbe(); A.update();
});
const endDrag = () => { if (dragging || rotating) { dragging = false; rotating = false; loupe.hidden = true; drawProbe(); A.update(); A.modeEvent && A.modeEvent('move'); } };
svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);

/* dial */
const dial = $('#dial'); let dialDrag = false;
(function () { let s = ''; for (let a = 0; a < 360; a += 45) { const r = a * Math.PI / 180; s += `<line x1="${Math.sin(r) * 40}" y1="${-Math.cos(r) * 40}" x2="${Math.sin(r) * 46}" y2="${-Math.cos(r) * 46}" stroke="#2b6a92" stroke-width="2"/>`; } $('#dialTicks').innerHTML = s; })();
function dialAngle(e) { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI; }
dial.addEventListener('pointerdown', e => { dialDrag = true; try { dial.setPointerCapture(e.pointerId); } catch (er) {} S.theta = norm(Math.round(dialAngle(e) / 5) * 5); drawProbe(); A.update(); });
dial.addEventListener('pointermove', e => { if (!dialDrag) return; S.theta = norm(Math.round(dialAngle(e) / 5) * 5); drawProbe(); A.update(); });
dial.addEventListener('pointerup', () => dialDrag = false); dial.addEventListener('pointercancel', () => dialDrag = false);
function rotate(d) { S.theta = norm(S.theta + d); drawProbe(); A.update(); }
function nudge(dir, step) {
  if (!S.pos) return; step = step || 2;
  const front = S.side === 'front';
  const m = { h: [0, -1], f: [0, 1], r: [front ? -1 : 1, 0], l: [front ? 1 : -1, 0] }[dir];
  S.pos = { x: S.pos.x + m[0] * step, y: S.pos.y + m[1] * step }; drawProbe(); A.update();
}

/* ---------- jumps / ghost ---------- */
function targetFor(v, hid) {
  let H = hid ? D.H.find(h => h.id === hid && h.orient.some(o => o.v === v)) : null;
  if (!H) H = D.H.find(h => h.orient.some(o => o.v === v));
  const o = H.orient.find(o => o.v === v);
  const V = D.V[v];
  return { h: H, side: H.side, x: H.x, y: H.y, theta: screenA(o.a, H.side), probe: V.probes.best[0], preset: V.presets[0], depth: V.depth };
}
let tween = null;
function jumpTo(v, hid, opts) {
  const tg = targetFor(v, hid);
  if (S.side !== tg.side) { S.side = tg.side; S.pos = null; $$('#sideSeg button').forEach(b => b.classList.toggle('on', b.dataset.side === tg.side)); drawBody(); }
  const z = tg.y > 600 ? 'legs' : (tg.y > 560 ? 'whole' : (A.isPhone() && tg.y > 300 && tg.y < 420 ? 'abdo' : 'torso'));
  setZoom(z, true);
  S.probe = tg.probe; S.preset = tg.preset;
  if (!opts || !opts.keepKnobs) { S.depth = tg.depth; S.gain = 50; S.tgc = [50, 50, 50, 50, 50, 50, 50, 50]; S.focus = D.V[v].focusT || .5; }
  S.tilt = 0; S.rock = 0; S.press = 0; S.pressTarget = null; S.lift = 0;
  if (A.gel) A.gel.prime(tg.side, tg.x, tg.y, S.probe); // jumps put the probe down on gel
  S.ghost = null; if (S.frozen) A.setFrozen(false);
  const from = S.pos ? { x: S.pos.x, y: S.pos.y, th: S.theta } : null;
  if (!from || (opts && opts.instant) || matchMedia('(prefers-reduced-motion: reduce)').matches) { S.pos = { x: tg.x, y: tg.y }; S.theta = tg.theta; drawProbe(); A.update(); return; }
  let dth = ((tg.theta - from.th + 540) % 360) - 180;
  const t0 = performance.now(), dur = 420;
  cancelAnimationFrame(tween);
  const step = now => { const k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
    S.pos = { x: from.x + (tg.x - from.x) * e, y: from.y + (tg.y - from.y) * e }; S.theta = norm(from.th + dth * e);
    if (k >= 1) S.theta = tg.theta;
    drawProbe(); A.update(); if (k < 1) tween = requestAnimationFrame(step); };
  tween = requestAnimationFrame(step);
}
function showGhost(v, hid) {
  const tg = targetFor(v, hid);
  if (S.side !== tg.side) setSide(tg.side);
  if (tg.y > 600) setZoom('legs', true);
  S.ghost = { side: tg.side, x: tg.x, y: tg.y, theta: tg.theta, probe: tg.probe };
  drawProbe(); A.update();
  const o = tg.h.orient.find(o => o.v === v);
  A.toast(t('ghost', 'Ghost probe') + ': ' + D.PROBES[tg.probe].name + ', ' + D.PRESETS[tg.preset].name + ' preset, marker → ' + dirName(o.a));
}
Object.assign(A, { toPhoto, kAt, dispAngle, probeShape, drawBody, drawProbe, setZoom, setSide, rotate, nudge, jumpTo, showGhost, targetFor, svg, ZOOMS, R_NEAR, CM_PER_UNIT });
A.isPhone = () => window.matchMedia('(max-width:760px)').matches;
})();
