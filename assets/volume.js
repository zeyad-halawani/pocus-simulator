/* POCUS simulator v3 — procedural 3-D anatomical volume + real-time B-mode slice renderer.
   Everything here is SIMULATED (a teaching model, not patient data). Units: cm.
   Body frame: X = towards the patient's LEFT, Y = towards the FEET, Z = towards the BACK (0 = coronal mid-plane).
   The probe pose (position on the drawn body, rotation, fan/tilt, rock, pressure) defines an imaging plane;
   each frame we march ~120 beams through the volume with speckle, attenuation, specular interfaces,
   bone shadows, air reverberation (A-lines), posterior enhancement, heart beat, breathing and vein compression. */
(function(){
'use strict';
const A = window.APP, S = A.S;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function rot(v, k, ang) { const c = Math.cos(ang), s = Math.sin(ang), d = dot(k, v), cr = cross(k, v); return [v[0] * c + cr[0] * s + k[0] * d * (1 - c), v[1] * c + cr[1] * s + k[1] * d * (1 - c), v[2] * c + cr[2] * s + k[2] * d * (1 - c)]; }
const CMU = 0.2; // cm per SVG unit (same as core.js)
const DEPTH_CM = [0, 2, 3, 4, 6, 8, 12, 16, 18, 20, 22, 24, 26];
A.depthCm = lv => DEPTH_CM[clamp(Math.round(lv), 1, 12)];

/* ---------- body surface (from the drawn outline) ---------- */
const TW = [[30, 15], [33, 16], [36, 18.4], [40, 19.4], [50, 19.2], [60, 18.4], [70, 17.8], [80, 16.2], [90, 17.4], [98, 18.2], [104, 17.4], [107, 15.6]];
const TD = [[30, 8.5], [40, 10.8], [55, 11.2], [70, 10.6], [85, 10.2], [100, 9.4], [107, 9]];
const LR = [[104, 8], [120, 7.6], [140, 6.8], [150, 5.8], [166, 4.8], [196, 4.4]];
function lerpT(T, y) { if (y <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [y0, v0] = T[i - 1], [y1, v1] = T[i]; return v0 + (v1 - v0) * (y - y0) / (y1 - y0); } return T[T.length - 1][1]; }
const LEGX = 8.4;
const TORSO_END = 106;
function isTorsoY(y, x) { return y >= 31 && (y <= TORSO_END - 2 || (y <= TORSO_END + 1 && Math.abs(x) < 3)); }
function skin(X, Y, side) { // contact point + inward normal, or null if not on the body
  if (Y < 31 || Y > 196) return null;
  if (Y <= TORSO_END) {
    const a = lerpT(TW, Y), b = lerpT(TD, Y); if (Math.abs(X) > a * 0.99) return null;
    const xx = clamp(X, -a * 0.985, a * 0.985); const zz = (side === 'back' ? 1 : -1) * b * Math.sqrt(1 - (xx / a) * (xx / a));
    const n = nrm([-xx / (a * a), 0, -zz / (b * b)]); return { p: [xx, Y, zz], n, leg: false };
  }
  const xc = X < 0 ? -LEGX : LEGX, R = lerpT(LR, Y); const dx = X - xc; if (Math.abs(dx) > R * 0.99) return null;
  const zz = (side === 'back' ? 1 : -1) * Math.sqrt(R * R - dx * dx);
  return { p: [X, Y, zz], n: nrm([-dx, 0, -zz]), leg: true };
}
A.volSkin = skin;
/* skin depth of an interior point (approx.) ; also returns body membership */
let SD = 0, INLEG = false, LEGC = 0;
function inside(x, y, z) {
  if (y < 31 || y > 196) return false;
  if (isTorsoY(y, x)) { const a = lerpT(TW, y), b = lerpT(TD, y); const e = Math.sqrt((x / a) * (x / a) + (z / b) * (z / b)); if (e >= 1) return false;
    const L = e > 1e-3 ? Math.hypot(x, z) / e : b; SD = (1 - e) * L; INLEG = false; return true; }
  const xc = x < 0 ? -LEGX : LEGX, R = lerpT(LR, y), r = Math.hypot(x - xc, z); if (r >= R) return false; SD = R - r; INLEG = true; LEGC = xc; return true;
}

/* ---------- hashing / noise ---------- */
function hash3(i, j, k) { let h = (i * 374761393 + j * 668265263 + k * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; h = h ^ (h >>> 16); return (h >>> 0) / 4294967296; }
function vnoise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
  const a = hash3(i, j, k), b = hash3(i + 1, j, k), c = hash3(i, j + 1, k), d = hash3(i + 1, j + 1, k), e = hash3(i, j, k + 1), f = hash3(i + 1, j, k + 1), g = hash3(i, j + 1, k + 1), h = hash3(i + 1, j + 1, k + 1);
  const x1 = a + (b - a) * ux, x2 = c + (d - c) * ux, x3 = e + (f - e) * ux, x4 = g + (h - g) * ux; const y1 = x1 + (x2 - x1) * uy, y2 = x3 + (x4 - x3) * uy; return y1 + (y2 - y1) * uz; }
function spk(x, y, z, cs) { return hash3(Math.floor(x / cs), Math.floor(y / cs), Math.floor(z / cs)); }

/* ---------- primitives ---------- */
function ell(c, axes, radii, o) { // axes: 3 unit vectors
  const ax = axes.map((u, i) => mul(nrm(u), 1 / radii[i]));
  return Object.assign({ t: 'ell', c, ax, rb: Math.max.apply(null, radii), mob: 0 }, o);
}
function ellV(P, x, y, z) { const dx = x - P.c[0], dy = y - P.c[1], dz = z - P.c[2]; let v = 0; for (let i = 0; i < 3; i++) { const a = P.ax[i]; const q = dx * a[0] + dy * a[1] + dz * a[2]; v += q * q; } return v; }
function tube(pts, r, kind, o) {
  const segs = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = sub(b, a), L = len(d); segs.push({ a, d: mul(d, 1 / L), L, c: mul(add(a, b), .5), rb: L / 2 + r * 1.6 + 1 }); }
  return Object.assign({ t: 'tube', pts, segs, r, kind, mob: 0 }, o);
}
const EX = [1, 0, 0], EY = [0, 1, 0], EZ = [0, 0, 1];

/* ---------- build the model ---------- */
const M = { prims: [], win: [] };
function build() {
  const F = (X, Y) => skin(X, Y, 'front'), B = (X, Y) => skin(X, Y, 'back');
  // --- heart (derived from the parasternal + apical windows of the drawn body) ---
  const Sp = F(3.2, 47.2), Sa = F(10.8, 57.2); M.apW = [10.8, 56.0];
  const T = add(Sp.p, mul(Sp.n, 7));
  const d = nrm(sub(T, Sa.p));
  const ph = nrm(sub(Sp.n, mul(d, dot(Sp.n, d)))); // deep direction in PLAX
  let e3 = mul(ph, -1); // anterior
  let e2 = nrm(cross(e3, d)); if (e2[0] < 0) e2 = mul(e2, -1); // towards the patient's left
  e3 = nrm(cross(d, e2)); if (dot(e3, ph) > 0) e3 = mul(e3, -1);
  let Pa = add(Sa.p, mul(d, 3.4));
  const H = { t: 'heart', d, e2, e3, Pa, L: 8, mob: 0 };
  H.r = nrm(add(mul(e3, .7), mul(e2, -.71))); H.s = nrm(cross(d, H.r));
  // auto-fit: heart surface ~2.5 cm below the parasternal skin along the parasternal aim
  M.heart = H; heartPlace(H);
  for (let it = 0; it < 3; it++) {
    const aim = nrm(sub(add(H.Pa, mul(H.d, 6.6)), Sp.p));
    let tHit = 0; for (let tt = 0.5; tt < 14; tt += 0.05) { const p = add(Sp.p, mul(aim, tt)); if (heartEnv(H, p[0], p[1], p[2], 1)) { tHit = tt; break; } }
    if (tHit) { H.Pa = add(H.Pa, mul(aim, 2.5 - tHit)); heartPlace(H); }
  }
  M.prims.push(H);
  // --- great vessels ---
  const LAc = H.LAc, DA0 = add(LAc, mul(H.e3, -3.3));
  M.aoPts = [[DA0[0] + .3, DA0[1] - 9, DA0[2] + .8], DA0, [1.0, 62, -2.0], [0.6, 70, -3.0], [0.6, 80.4, -3.2]];
  M.prims.push(tube(M.aoPts, 1.0, 'A', { lab: 8, name: 'aorta', flow: 1, v: 70 }));
  M.prims.push(tube([[0.6, 80.4, -3.2], [-3.6, 88, -2.4], [-6.5, 100, -1.5]], .62, 'A', { lab: 8, name: 'right iliac a.', flow: 1, v: 60 }));
  M.prims.push(tube([[0.6, 80.4, -3.2], [4.8, 88, -2.4], [7.0, 100, -1.5]], .62, 'A', { lab: 8, name: 'left iliac a.', flow: 1, v: 60 }));
  M.prims.push(tube([[1.0, 66, -3.2], [1.2, 66.8, -5.2], [1.4, 70.5, -6.4]], .35, 'A', { lab: 8, name: 'SMA', flow: 1, v: 50 }));
  const RAc = H.RAc;
  M.prims.push(tube([[-2.0, 84, -2.4], [-2.3, 72, -2.6], [-2.4, 63, -3.4], [RAc[0] - .2, RAc[1] + 2.4, RAc[2] + .3], RAc], 1.0, 'IVC', { lab: 9, name: 'IVC', flow: -1, v: 25 }));
  M.prims.push(tube([[-2.3, 84, -2.4], [-6.2, 98, -1.4]], .75, 'V', { lab: 9, name: 'right iliac v.', flow: -1, v: 15 }));
  // renal vessels
  M.prims.push(tube([[1.0, 73, -3.0], [6.8, 73.2, 1.6]], .3, 'A', { lab: 8, name: 'left renal a.', flow: 1, v: 45 }));
  M.prims.push(tube([[1.0, 73.5, -3.0], [-7.0, 75, 1.5]], .3, 'A', { lab: 8, name: 'right renal a.', flow: 1, v: 45 }));
  // hepatic / portal veins (inside the liver)
  const hvj = [-2.2, 58.5, -3.3];
  M.prims.push(tube([[-11, 62, -2], [-6, 60, -2.6], hvj], .45, 'HV', { lab: 30, name: 'right hepatic v.', mob: 1.2 }));
  M.prims.push(tube([[-6, 64.5, -7], [-3.5, 61, -4.6], hvj], .4, 'HV', { lab: 30, name: 'middle hepatic v.', mob: 1.2 }));
  M.prims.push(tube([[2.5, 61, -7], [-.5, 59.5, -4.4], hvj], .35, 'HV', { lab: 30, name: 'left hepatic v.', mob: 1.2 }));
  M.prims.push(tube([[-1.2, 71.5, -3.3], [-4.0, 67.5, -3.4], [-8.5, 65.5, -3.0], [-11.5, 64.5, -2.2]], .55, 'PV', { lab: 30, name: 'portal v.', mob: 1.2 }));
  // --- abdominal organs ---
  M.liver = [ell([-8.3, 63.5, -1.2], [EX, EY, EZ], [8.2, 8.6, 8.4]), ell([.8, 60.5, -6.0], [EX, EY, EZ], [6.6, 4.4, 3.8])];
  const Sg = F(-9.6, 66); const gbc = add(Sg.p, mul(Sg.n, 5.6));
  M.gb = ell(gbc, [[.15, 1, .25], [1, -.15, 0], cross([1, -.15, 0], [.15, 1, .25])], [3.4, 1.4, 1.35], { lab: 4, mob: 1.2 });
  M.rk = ell([-8.6, 74.2, 3.4], [[.22, 1, .18], [1, -.22, 0], cross([1, -.22, 0], [.22, 1, .18])], [5.2, 2.7, 2.3], { lab: 5, mob: 1.0 });
  M.lk = ell([8.3, 71.2, 3.9], [[-.22, 1, .18], [1, .22, 0], cross([1, .22, 0], [-.22, 1, .18])], [5.1, 2.6, 2.3], { lab: 6, mob: 1.0 });
  M.sp = ell([11.6, 61.5, 4.8], [[.35, 1, .2], [1, -.35, 0], cross([1, -.35, 0], [.35, 1, .2])], [5.4, 3.0, 3.8], { lab: 7, mob: 1.2 });
  const Sb = F(0, 98.8); M.bl = ell(add(Sb.p, mul(Sb.n, 4.6)), [EX, EY, EZ], [4.4, 3.2, 3.3], { lab: 19 });
  M.prims.push(Object.assign(M.rk, { t: 'kid' }), Object.assign(M.lk, { t: 'kid' }), Object.assign(M.gb, { t: 'cyst', wall: .1, we: .75 }), Object.assign(M.bl, { t: 'cyst', wall: .12, we: .6 }));
  M.prims.push(Object.assign(M.sp, { t: 'solid', e: .5 }));
  M.liver.forEach(l => { l.t = 'liver'; l.lab = 3; l.mob = 1.2; M.prims.push(l); });
  // --- legs: common femoral vessels at the groin, popliteal vessels behind the knee ---
  for (const sgn of [-1, 1]) {
    const Sx = F(sgn * 8.0, 108.4), z0 = Sx.p[2];
    const cfa = [sgn * 8.9, 0, 0], cfv = [sgn * 7.3, 0, 0];
    M.prims.push(tube([[sgn * 7.6, 101, z0 + 3.4], [sgn * 8.9, 106, z0 + 2.7], [sgn * 8.9, 111.5, z0 + 2.7], [sgn * 8.5, 125, z0 + 3.6], [sgn * 8.6, 145, 3.6]], .42, 'A', { lab: 21, name: 'CFA / SFA', flow: 1, v: 80 }));
    M.prims.push(tube([[sgn * 8.9, 111.5, z0 + 2.75], [sgn * 9.6, 116, z0 + 4.6], [sgn * 9.9, 125, z0 + 5.6]], .3, 'A', { lab: 21, name: 'deep femoral a.', flow: 1, v: 50 }));
    M.prims.push(tube([[sgn * 6.4, 101, z0 + 3.6], [sgn * 7.3, 106, z0 + 2.95], [sgn * 7.4, 112.5, z0 + 3.1], [sgn * 8.0, 125, z0 + 4.1], [sgn * 8.3, 145, 3.9]], .58, 'V', { lab: 22, name: 'CFV / femoral v.', flow: -1, v: 18 }));
    M.prims.push(tube([[sgn * 6.0, 122, z0 + 1.0], [sgn * 6.4, 112, z0 + 1.0], [sgn * 6.9, 109.2, z0 + 2.2], [sgn * 7.2, 108.6, z0 + 2.6]], .27, 'V', { lab: 23, name: 'GSV', flow: -1, v: 10 }));
    // popliteal (behind the knee): vein superficial (posterior) to the artery
    const Sq = B(sgn * 8.4, 149.6), zb = Sq.p[2];
    M.prims.push(tube([[sgn * 8.4, 138, zb - 4.4], [sgn * 8.4, 149.6, zb - 3.4], [sgn * 8.2, 162, zb - 3.6]], .3, 'A', { lab: 25, name: 'popliteal a.', flow: 1, v: 60 }));
    M.prims.push(tube([[sgn * 8.5, 138, zb - 3.5], [sgn * 8.5, 149.6, zb - 2.5], [sgn * 8.3, 162, zb - 2.7]], .42, 'V', { lab: 26, name: 'popliteal v.', flow: -1, v: 12 }));
  }
  // --- windows (neutral aim: the conventional hold for that window; tilt/rock are deviations) ---
  const hs = A.D.H; const W = [];
  const toBody = (h) => [(h.side === 'back' ? (200 - h.x) : (h.x - 200)) * CMU, h.y * CMU];
  for (const h of hs) {
    const [X, Y] = toBody(h); const sk = skin(X, Y, h.side); if (!sk) continue;
    const aims = h.orient.map(o => ({ a: o.a, aim: aimFor(h.id, o.v, sk) }));
    W.push({ id: h.id, side: h.side, X, Y, sk, aims });
    if (h.x2 != null) { const [X2, Y2] = toBody({ x: h.x2, y: h.y2, side: h.side }); const s2 = skin(X2, Y2, h.side); if (s2) W.push({ id: h.id + '_2', side: h.side, X: X2, Y: Y2, sk: s2, aims: h.orient.map(o => ({ a: o.a, aim: s2.n })) }); }
  }
  M.win = W;
}
function aimFor(id, v, sk) {
  const H = M.heart;
  if (v === 'plax' || v === 'psax') return nrm(sub(add(H.Pa, mul(H.d, 6.6)), sk.p));
  if (v === 'a4c') return nrm(sub(add(H.B, add(mul(H.d, 1.0), mul(H.e2, -.9))), sk.p));
  if (v === 'subx') return nrm(sub(add(H.Hc, mul(H.r, 1.0)), sk.p));
  if (v === 'ivc') return nrm(sub([-2.3, 60.5, -3.3], sk.p));
  if (v === 'rkid') return nrm(sub(M.rk.c, sk.p));
  if (v === 'lkid') return nrm(sub(M.lk.c, sk.p));
  if (v === 'gb') return nrm(sub(M.gb.c, sk.p));
  if (v === 'lungLat') return nrm(add(sk.n, [0, -.35, 0]));
  return sk.n;
}
/* heart geometry helpers */
function heartPlace(H) {
  H.B = add(H.Pa, mul(H.d, H.L)); H.Hc = add(H.Pa, mul(H.d, H.L / 2));
  H.LAc = add(H.B, add(mul(H.d, 2.0), add(mul(H.e2, .8), mul(H.e3, -1.0))));
  H.RAc = add(H.B, add(mul(H.d, 1.7), add(mul(H.e2, -2.4), mul(H.e3, -.3))));
  H.AoR = add(H.B, add(mul(H.d, .2), mul(H.e3, 1.15)));
  H.AoDir = nrm(add(mul(H.d, .85), mul(H.e3, .35)));
  H.c = H.Hc; H.rb = 9;
}
function heartEnv(H, x, y, z, k) { // inside the (scaled) heart envelope?
  const px = x - H.Pa[0], py = y - H.Pa[1], pz = z - H.Pa[2];
  const l = px * H.d[0] + py * H.d[1] + pz * H.d[2];
  const a2 = px * H.e2[0] + py * H.e2[1] + pz * H.e2[2], a3 = px * H.e3[0] + py * H.e3[1] + pz * H.e3[2];
  const u = (l - 5.4) / (6.0 * k), r2 = (a2 + 1.0) / (4.6 * k), r3 = (a3 - .6) / (4.3 * k);
  return u * u + r2 * r2 + r3 * r3 < 1;
}

/* ---------- time-varying state ---------- */
let TT = 0, INSP = 0, SYS = 0, PH = 0, BEAT = 0;
function setTime(t) {
  TT = t; INSP = .5 - .5 * Math.cos(2 * Math.PI * t / 4.6);
  PH = (t % .86) / .86; SYS = PH < .36 ? Math.sin(Math.PI * PH / .36) : 0;
  BEAT = PH; // used for arterial pulsation
}
function ydia(x, z) {
  const base = x < 0 ? 51.6 + .018 * (x + 8) * (x + 8) : 55.0 + .02 * (x - 7) * (x - 7);
  return base + .08 * Math.max(0, z) * Math.max(0, z) + .03 * Math.max(0, Math.abs(x) - 10) * Math.max(0, Math.abs(x) - 10) + 1.7 * INSP;
}

/* ---------- per-frame pose ---------- */
let POSE = null, CULL = [], PRESS = 0, BW = [0, 0, 1], CONTACT = [0, 0, 0], PRLOC = 0;
function aimField(X, Y, side, sk, aDeg) {
  let v = sk.n.slice(), wsum = 0;
  let acc = [0, 0, 0];
  for (const w of M.win) {
    if (w.side !== side) continue; const dd = Math.hypot(X - w.X, Y - w.Y); const wt = Math.exp(-(dd * dd) / (4.2 * 4.2)); if (wt < .01) continue;
    // orientation-weighted aim
    let ow = 0, aim = [0, 0, 0];
    for (const o of w.aims) { const da = ((aDeg - o.a) % 180 + 180) % 180; const c = Math.cos(da * Math.PI / 180); const q = Math.pow(c * c, 3) + 1e-3; ow += q; aim = add(aim, mul(o.aim, q)); }
    aim = mul(aim, 1 / ow);
    acc = add(acc, mul(sub(aim, w.sk.n), wt)); wsum += wt;
  }
  if (wsum > 1) acc = mul(acc, 1 / wsum);
  v = nrm(add(v, acc));
  if (dot(v, sk.n) < .2) v = nrm(add(v, mul(sk.n, .4)));
  return v;
}
function computePose(st) {
  st = st || S;
  if (!st.pos) return null;
  const side = st.side, X = (side === 'back' ? (200 - st.pos.x) : (st.pos.x - 200)) * CMU, Y = st.pos.y * CMU;
  const sk = skin(X, Y, side); if (!sk) return { off: true, X, Y };
  const a = A.anat(st.theta) * Math.PI / 180;
  const m2 = [Math.sin(a), -Math.cos(a), 0];
  const w0 = aimField(X, Y, side, sk, A.anat(st.theta));
  let m = nrm(sub(m2, mul(w0, dot(m2, w0))));
  const w1 = rot(w0, m, (st.tilt || 0) * Math.PI / 180);
  const k = nrm(cross(m, w1));
  const rk = -(st.rock || 0) * Math.PI / 180;
  const w = rot(w1, k, rk), mm = rot(m, k, rk);
  return { X, Y, side, C: sk.p, n: sk.n, w0, w, m: mm, k, leg: sk.leg, aDeg: A.anat(st.theta) };
}

/* ---------- tissue model ---------- */
// outputs
let E_ = 0, K_ = 0, L_ = 0, AT_ = .06, VEL_ = null, TP = 0;
// K: 0 outside, 1 soft, 2 fluid/blood, 3 bone, 4 lung air, 5 bowel gas
const RIBS_BACK = [0, 1, 2, 3, 4, 5, 6].map(k => 34.2 + 5.2 * k);
function ribHit(x, y, z) {
  const ax = Math.abs(x);
  if (z < 0) { // anterior ribs follow the drawn rib curves
    const sx = 200 - ax / CMU; const sxx = Math.max(sx, 112);
    if (ax < 1.4) return false;
    if (M.apW && (x - M.apW[0]) * (x - M.apW[0]) + (y - M.apW[1]) * (y - M.apW[1]) < 5.3) return false; // apical intercostal window (left lateral position)
    for (const r of A.RIBS_F) { const ry = A.ribY(r, sxx); if (ry != null && Math.abs(y - ry * CMU) < .75) return true; }
    if (ax > 13) { for (const yy of [60, 65.2]) if (Math.abs(y - yy) < .75) return true; }
    if (y < 37 && ax > 3 && ax < 15 && Math.abs(y - (35 + .05 * ax)) < .8) return true; // first rib / clavicle region
    return false;
  }
  if (ax < 2.2) return false;
  for (const yy of RIBS_BACK) if (Math.abs(y - (yy + .1 * ax)) < .75) return true;
  return false;
}
function tubeHit(P, x, y, z) {
  // nearest point on the polyline
  let best = 1e9, bq = null, bd = null;
  for (const s of P.segs) {
    const dx = x - s.c[0], dy = y - s.c[1], dz = z - s.c[2]; if (dx * dx + dy * dy + dz * dz > s.rb * s.rb) continue;
    const ox = x - s.a[0], oy = y - s.a[1], oz = z - s.a[2];
    let t = ox * s.d[0] + oy * s.d[1] + oz * s.d[2]; t = t < 0 ? 0 : t > s.L ? s.L : t;
    const qx = ox - s.d[0] * t, qy = oy - s.d[1] * t, qz = oz - s.d[2] * t; const d2 = qx * qx + qy * qy + qz * qz;
    if (d2 < best) { best = d2; bq = [qx, qy, qz]; bd = s.d; }
  }
  if (!bq) return 0;
  let r = P.r, cw = 1;
  if (P.kind === 'A') r *= 1 + .05 * Math.exp(-Math.pow((BEAT - .12) / .08, 2));
  if (P.kind === 'V' || P.kind === 'IVC') {
    const press = PRLOC * Math.exp(-Math.max(0, dot(sub([x, y, z], CONTACT), BW)) / (P.kind === 'IVC' ? 9 : 6));
    cw = 1 - (P.kind === 'IVC' ? .45 : 1.0) * smooth(.1, P.kind === 'IVC' ? .7 : .55, press);
    if (P.kind === 'IVC') cw *= 1 - .33 * INSP;
    if (P.kind === 'V') cw *= 1 - .06 * INSP;
    cw = Math.max(cw, .045);
  }
  const qw = bq[0] * BW[0] + bq[1] * BW[1] + bq[2] * BW[2];
  const qp2 = Math.max(0, best - qw * qw);
  const rw = r * cw, rp = r * (1 + .4 * (1 - cw));
  const v = (qw * qw) / (rw * rw) + qp2 / (rp * rp);
  const wallT = P.kind === 'A' ? .16 : P.kind === 'PV' ? .12 : .05;
  const vo = (Math.abs(qw) + wallT) * (Math.abs(qw) + wallT) / ((rw + wallT) * (rw + wallT)) + qp2 / ((rp + wallT) * (rp + wallT));
  if (v < 1) { TUBE_REL = 1 - v; TUBE_DIR = bd; return 2; }
  if (vo < 1) return 1; // wall
  return 0;
}
let TUBE_REL = 0, TUBE_DIR = null, TUBE_P = null;
function kidEcho(P, x, y, z) {
  const v = ellV(P, x, y, z); if (v >= 1) return -1;
  if (v > .9) return .62; // capsule
  if (v < .16) return .85 + .1 * spk(x, y, z, .25); // sinus fat
  if (v < .5) { // medullary pyramids
    const dx = x - P.c[0], dy = y - P.c[1], dz = z - P.c[2]; const a = P.ax[0]; const along = (dx * a[0] + dy * a[1] + dz * a[2]) * 5.2;
    const ang = Math.atan2(dz, dx); const pat = Math.cos(along * 1.6) * Math.cos(ang * 3);
    return pat > .15 ? .07 : .24;
  }
  return .25;
}
function tissue(x, y, z) {
  VEL_ = null;
  if (!inside(x, y, z)) { K_ = 0; E_ = 0; L_ = 0; AT_ = 0; return; }
  const sd = SD, sw = Math.max(SD, TP * .85);
  K_ = 1; AT_ = .06;
  if (sw < .1) { E_ = .8; L_ = 1; return; }
  if (!INLEG) {
    // bone first
    if (y < 72 && sd > .7 && sd < 1.75 && ribHit(x, y, z)) { K_ = 3; E_ = 1; L_ = 11; return; }
    if (y > 103.6 && y < 106.8 && Math.abs(x) < 4.6 && z < 0 && sd > 1.4 && sd < 3.4) { K_ = 3; E_ = 1; L_ = 27; return; }
    const dz = z - .9; if (y > 36 && y < 104 && x * x + dz * dz < 4.6) { K_ = 3; E_ = 1; L_ = 10; return; }
    if (z > 0 && Math.abs(x) < .9 && sd < 3.2 && sd > .8 && y > 33 && y < 104) { K_ = 3; E_ = 1; L_ = 10; return; }
  } else {
    const fx = LEGC + (LEGC < 0 ? -.7 : .7), fz = y < 140 ? .6 : 0; const dfx = x - fx, dfz = z - fz;
    if (dfx * dfx + dfz * dfz < (y > 144 && y < 156 ? 2.6 : 1.6)) { K_ = 3; E_ = 1; L_ = 24; return; }
  }
  // culled organ primitives (priority order)
  for (let i = 0; i < CULL.length; i++) {
    const P = CULL[i];
    let yy = y; if (P.mob) yy = y - P.mob * INSP;
    if (P.t === 'tube') { const h = tubeHit(P, x, yy, z); if (!h) continue;
      if (h === 1) { E_ = P.kind === 'A' ? .62 : P.kind === 'PV' ? .7 : .4; L_ = P.lab; return; }
      K_ = 2; E_ = .02; AT_ = .012; L_ = P.lab; VEL_ = { P, rel: TUBE_REL, dir: TUBE_DIR }; return; }
    if (P.t === 'heart') { if (heartEval(P, x, y, z)) return; continue; }
    if (P.t === 'kid') { const e = kidEcho(P, x, yy, z); if (e < 0) continue; E_ = e; L_ = P.lab; AT_ = .065; return; }
    if (P.t === 'cyst') { const v = ellV(P, x, yy, z); if (v >= 1) continue; const wl = 1 - P.wall / P.rb * 2.2; if (v > wl * wl) { E_ = P.we; L_ = P.lab; return; } K_ = 2; E_ = .006; AT_ = .006; L_ = P.lab; return; }
    if (P.t === 'solid' || P.t === 'liver') { const v = ellV(P, x, yy, z); if (v >= 1) continue; const yd = ydia(x, z); if (y < yd) continue;
      if (y - yd < .28) { E_ = .95; L_ = 28; return; } if (v > .965) { E_ = .55; L_ = P.lab; return; }
      E_ = P.t === 'liver' ? .46 : .5; L_ = P.lab; AT_ = .07; return; }
  }
  if (INLEG) { if (sw < .9) { E_ = .2 + .5 * (spk(x, y * .3, z, .18) > .82); L_ = 1; return; }
    E_ = .3 + .2 * (Math.sin(z * 22 + Math.sin(x * 3) * 2) > .55); L_ = 33; return; }
  // lungs
  const yd = ydia(x, z);
  const thorax = y > 33 && y < yd;
  const H = M.heart;
  if (thorax && sd > 1.85) {
    const medi = Math.abs(x - .6) < 3.3 && z > -9.5 && z < 4.5 && y < 56;
    if (!medi && !heartEnv(H, x, y, z, 1.22)) { K_ = 4; E_ = 1; L_ = 12; AT_ = 0; return; }
  }
  if (sw < 1.3) { E_ = .16 + .45 * (spk(x * .4, y, z * 2.5, .2) > .86); L_ = 1; return; }
  if (sw < (thorax ? 1.9 : 2.5)) { E_ = .3 + .18 * (Math.sin(sw * 26 + Math.sin(x * 1.3) * 3) > .5); L_ = 2; return; }
  if (!thorax && Math.abs(y - yd) < .3 && sd > 2) { E_ = .9; L_ = 28; return; }
  if (!thorax && y > 64 && y < 103 && z < -1.5 - Math.max(0, Math.abs(x) - 8) * .9 && Math.abs(x) < 13.5) { // bowel: wall echoes, fluid, gas pockets
    const cs = 1.7, gi = Math.floor((x + TT * .05) / cs), gj = Math.floor(y / cs), gk = Math.floor(z / cs);
    const h = hash3(gi, gj, gk);
    const gasK = (1 - smooth(.15, .85, PRLOC) * Math.exp(-((x - CONTACT[0]) * (x - CONTACT[0]) + (y - CONTACT[1]) * (y - CONTACT[1])) / 30));
    if (h < (z < -5 ? .26 : .12) * gasK) { const cx0 = (gi + .5) * cs - TT * .05, cy0 = (gj + .5) * cs, cz0 = (gk + .5) * cs; const rr = (x - cx0) * (x - cx0) + (y - cy0) * (y - cy0) + (z - cz0) * (z - cz0); if (rr < .5) { K_ = 5; E_ = 1; L_ = 20; return; } }
    E_ = .28 + .3 * (hash3(gi * 7, gj * 3, gk) > .5 ? .5 : 0) + .25 * (Math.abs(Math.sin(x * 2.1 + y * 1.3 + z * 1.7)) > .93); L_ = 20; return;
  }
  E_ = thorax ? .34 : (.42 + .3 * (vnoise(x * 2.2, y * 2.2, z * 2.2) > .62)); L_ = thorax ? 35 : 34; return;
}
function heartEval(H, x, y, z) {
  const px = x - H.Pa[0], py = y - H.Pa[1], pz = z - H.Pa[2];
  const l = px * H.d[0] + py * H.d[1] + pz * H.d[2];
  if (l < -1.6 || l > 13) return false;
  const a2 = px * H.e2[0] + py * H.e2[1] + pz * H.e2[2], a3 = px * H.e3[0] + py * H.e3[1] + pz * H.e3[2];
  const ar = px * H.r[0] + py * H.r[1] + pz * H.r[2], as = px * H.s[0] + py * H.s[1] + pz * H.s[2];
  const kin = 1 - .2 * SYS, kl = 1 - .07 * SYS, ko = 1 - .06 * SYS;
  // aortic root (tube from base along AoDir)
  { const ox = x - H.AoR[0], oy = y - H.AoR[1], oz = z - H.AoR[2]; let t = ox * H.AoDir[0] + oy * H.AoDir[1] + oz * H.AoDir[2];
    if (t > -.4 && t < 4.5) { const qx = ox - H.AoDir[0] * t, qy = oy - H.AoDir[1] * t, qz = oz - H.AoDir[2] * t; const d = Math.sqrt(qx * qx + qy * qy + qz * qz);
      if (d < 1.42) { if (d > 1.22) { E_ = .7; L_ = 31; K_ = 1; return true; }
        if (t > -.15 && t < .2 && SYS < .05) { E_ = .75; L_ = 31; K_ = 1; return true; } // closed aortic cusps
        K_ = 2; E_ = .03; AT_ = .012; L_ = 31; return true; } } }
  // LV
  const lvU = (l - 4.4) / (3.75 * kl), lvR = Math.hypot(a2, a3) / (2.25 * kin);
  const lvIn = lvU * lvU + lvR * lvR;
  const oU = (l - 4.25) / (4.45 * ko), oR = Math.hypot(a2, a3) / (3.1 * ko); const lvOut = oU * oU + oR * oR;
  // mitral leaflets at the base plane
  const rr = Math.hypot(a2, a3);
  if (Math.abs(l - H.L) < .16 && rr < 2.3) { const open = PH > .42 && PH < .72 ? 1.5 : PH > .82 && PH < .95 ? .9 : 0; if (rr > open * .9 && !(a3 > 0 && rr < open)) { E_ = .8; L_ = 13; K_ = 1; return true; } }
  if (l < H.L && lvIn < 1) { K_ = 2; E_ = .025; AT_ = .012; L_ = 14; return true; }
  if (l < H.L + .1 && lvOut < 1) { E_ = .5 + .12 * (lvOut > .9); L_ = 13; K_ = 1; return true; }
  // RV (crescent anterior-right of the LV)
  if (lvOut >= 1 && l > 1.2 && l < 9.4) {
    const rho = Math.hypot(a2, a3), cth = rho > 1e-3 ? (ar / rho) : 0;
    const lu = (l - 5.3) / 4.1, taper = Math.sqrt(Math.max(0, 1 - lu * lu));
    const th = 2.5 * Math.pow(Math.max(0, cth), .6) * taper * (1 - .16 * SYS);
    const r0 = 3.1 * ko;
    if (th > .15 && rho < r0 + th + .32) { if (rho < r0 + th) { K_ = 2; E_ = .025; AT_ = .012; L_ = 15; return true; } E_ = .45; L_ = 13; K_ = 1; return true; }
  }
  // atria
  const la = sub([x, y, z], H.LAc), lav = (la[0] * la[0] + la[1] * la[1] + la[2] * la[2]) / Math.pow(2.0 + .15 * SYS, 2);
  if (lav < 1) { if (lav > .86) { E_ = .5; L_ = 13; K_ = 1; return true; } K_ = 2; E_ = .025; AT_ = .012; L_ = 16; return true; }
  const ra = sub([x, y, z], H.RAc), rav = (ra[0] * ra[0] + ra[1] * ra[1] + ra[2] * ra[2]) / Math.pow(1.85 + .12 * SYS, 2);
  if (rav < 1) { if (rav > .86) { E_ = .45; L_ = 13; K_ = 1; return true; } K_ = 2; E_ = .025; AT_ = .012; L_ = 17; return true; }
  // pericardium: bright shell around the envelope
  if (heartEnv(H, x, y, z, 1.0) && !heartEnv(H, x, y, z, .93)) { E_ = .95; L_ = 18; K_ = 1; return true; }
  if (heartEnv(H, x, y, z, .93)) { E_ = .3; L_ = 13; K_ = 1; return true; }
  return false;
}

/* ---------- renderer ---------- */
const R = { NB: 0, ND: 0, val: null, lab: null, out: null, outC: null, lutKey: '', lut: null, lutF: null, geo: null };
function cullFor(P, depthMax) {
  CULL = [];
  for (const pr of M.prims) {
    if (pr.t === 'tube') { let keep = false; for (const s of pr.segs) { const dc = sub(s.c, P.C); if (Math.abs(dot(dc, P.k)) < s.rb + 1.5 && len(dc) < depthMax + s.rb + 6) { keep = true; break; } } if (keep) CULL.push(pr); }
    else { const dc = sub(pr.c, P.C); if (Math.abs(dot(dc, P.k)) < pr.rb + 2 && len(dc) < depthMax + pr.rb + 6) CULL.push(pr); }
  }
  // priority: tubes first (vessels inside organs), then heart, kidneys, cysts, solid organs
  const pri = p => p.t === 'tube' ? 0 : p.t === 'heart' ? 1 : p.t === 'kid' ? 2 : p.t === 'cyst' ? 3 : 4;
  CULL.sort((a, b) => pri(a) - pri(b));
}
function geomFor(G, probe, depth) {
  // returns screen↔beam mapping
  if (G.type === 'lin') { const pxcm = G.sh / depth; return { type: 'lin', pxcm, halfW: G.w / 2 / pxcm, R0: 0, half: 0 }; }
  if (G.type === 'curv') { const pxcm = (G.r1 - G.r0) / depth; return { type: 'curv', pxcm, R0: G.r0 / pxcm, half: G.half }; }
  const pxcm = G.r1 / depth; return { type: 'phased', pxcm, R0: 0, half: G.half };
}
function render(G, opts) {
  const probe = opts.probe, depth = A.depthCm(opts.depth);
  const P = opts.pose; R.pose = P;
  const phone = A.isPhone && A.isPhone();
  const NB = phone ? 92 : 124, ND = phone ? 150 : 190;
  if (R.NB !== NB || R.ND !== ND) { R.NB = NB; R.ND = ND; R.val = new Float32Array(NB * ND); R.lab = new Uint8Array(NB * ND); R.vel = new Float32Array(NB * ND); R.ent = new Float32Array(NB); }
  const g = geomFor(G, probe, depth); R.geo = g; R.depth = depth; R.G = G;
  setTime(opts.time);
  const val = R.val, lab = R.lab;
  val.fill(0); lab.fill(0);
  R.clear = 0; R.contact = 0;
  if (!P || P.off) { R.ok = false; return; }
  R.ok = true;
  const dotR = opts.dotRight ? 1 : -1;
  CONTACT = P.C; PRESS = opts.press || 0; PRLOC = PRESS;
  cullFor(P, depth + g.R0);
  const dt = depth / ND;
  const freqK = probe === 'linear' ? 1.6 : 1.0, harmK = opts.harm ? 1.15 : 1;
  const cs = probe === 'linear' ? .05 : .1;
  const comp = PRESS * (P.leg ? .9 : 1.4);
  const slideOff = .32 * INSP; // pleural sliding (visceral pleura moves with breathing)
  let clearN = 0, centreN = 0, contactN = 0;
  for (let b = 0; b < NB; b++) {
    const u = (b + .5) / NB * 2 - 1;
    let o, dir, t0 = 0;
    if (g.type === 'lin') { o = add(P.C, mul(P.m, dotR * u * g.halfW)); dir = P.w; }
    else { const phi = u * g.half; dir = add(mul(P.w, Math.cos(phi)), mul(P.m, dotR * Math.sin(phi))); o = g.type === 'curv' ? sub(P.C, mul(P.w, g.R0)) : P.C; t0 = g.R0; }
    BW = dir;
    // find the skin along this beam (the footprint couples through gel up to 3 cm of curvature)
    let ent = -1; for (let q = -1.2; q < 3; q += .05) { const tq = t0 + q; if (inside(o[0] + dir[0] * tq, o[1] + dir[1] * tq, o[2] + dir[2] * tq)) { ent = q; break; } }
    R.ent[b] = ent;
    if (ent < 0) { continue; }
    t0 += ent;
    let Tr = 1, air = -1, airK = 0, airT = 1, prevL = -1, prevK = -1, bone = false, inBody = false, contact = true, blocked = false;
    const central = Math.abs(u) < .55; if (central) centreN++;
    const ox = o[0], oy = o[1], oz = o[2], dx = dir[0], dy = dir[1], dz = dir[2];
    for (let s = 0; s < ND; s++) {
      const td = (s + .5) * dt; const tw = td + comp * (1 - Math.exp(-td / 3)); const tt = t0 + tw;
      const x = ox + dx * tt, y = oy + dy * tt, z = oz + dz * tt;
      const idx = b * ND + s;
      if (air >= 0) { // below an air interface: reverberation only
        const dd = td - air; let v;
        if (airK === 4) { const k = td / air; const fk = k - Math.round(k); const n = Math.round(k); v = n >= 2 ? .5 * Math.pow(.62, n - 2) * Math.exp(-(fk * air) * (fk * air) / .006) : 0; v += .035 * hash3(b, s, 7); }
        else { v = .22 * Math.exp(-dd / 2.6) * (.4 + .6 * hash3(b, s >> 1, Math.floor(TT * 3))); }
        val[idx] = v * airT; lab[idx] = airK === 4 ? 12 : 20; continue;
      }
      TP = td; tissue(x, y, z);
      if (K_ === 0) { if (s < 3 && !inBody) contact = false; if (inBody) { val[idx] = 0; continue; } val[idx] = 0; continue; }
      if (!contact) { val[idx] = 0; continue; }
      inBody = true;
      lab[idx] = L_;
      let v = 0;
      if (K_ === 4 || K_ === 5) {
        air = td; airK = K_; airT = Math.min(1, Tr * 1.2);
        if (K_ === 4) { const pl = .85 + .5 * hash3(Math.floor((x * P.k[0] * 0 + (y + slideOff) * 9)), Math.floor(x * 9), Math.floor(z * 3)); v = pl * Tr; if (central && !opts.lungView && td < depth * .45) blocked = true; }
        else { v = 1.05 * Tr; if (central && td < depth * .45) blocked = true; }
        val[idx] = v; continue;
      }
      if (K_ === 3) { if (!bone) { v = 1.15 * Tr; bone = true; Tr *= .035; if (central && td < depth * .5) blocked = true; } else { v = .25 * Tr; } val[idx] = v; prevL = L_; prevK = K_; continue; }
      bone = false;
      const sp = spk(x, y, z, cs); const tx = vnoise(x * 1.6, y * 1.6, z * 1.6); const spe = (.2 + 1.45 * sp * sp) * (.62 + .76 * tx);
      v = E_ * spe * Tr;
      if (K_ === 2 && L_ >= 14 && L_ <= 17) v += .02 * hash3(b, s, Math.floor(TT * 20)); // blood speckle
      if (prevL >= 0 && L_ !== prevL) v += (prevK === 2 || K_ === 2 ? .38 : .18) * Tr;
      val[idx] = v; R.vel[idx] = 0;
      if (VEL_) { const P2 = VEL_.P; const fd = VEL_.dir; const fl = P2.flow || 0; R.vel[idx] = 0; }
      Tr *= Math.exp(-AT_ * freqK * harmK * dt * 2);
      prevL = L_; prevK = K_;
    }
    contactN++;
    if (central && contact && !blocked) clearN++;
  }
  R.clear = centreN ? clearN / centreN : 0; R.contact = contactN / NB;
  // lateral smoothing (beam width), wider away from the focus
  const fs = Math.round(clamp(opts.focus, 0, 1) * ND);
  const tmp = R.tmp && R.tmp.length === val.length ? R.tmp : (R.tmp = new Float32Array(val.length));
  for (let b = 0; b < NB; b++) for (let s = 0; s < ND; s++) {
    const i = b * ND + s, w = .18 + .3 * Math.min(1, Math.abs(s - fs) / (ND * .45));
    const l = b > 0 ? val[i - ND] : val[i], r = b < NB - 1 ? val[i + ND] : val[i];
    tmp[i] = val[i] * (1 - 2 * w) + (l + r) * w;
  }
  for (let b = 0; b < NB; b++) for (let s = 1; s < ND - 1; s++) { const i = b * ND + s; val[i] = tmp[i] * .6 + (tmp[i - 1] + tmp[i + 1]) * .2; }
  if (false)
  val.set(tmp);
}
function lutFor(G, OW, OH, scale) {
  const key = [G.type, G.x, G.y, G.w, G.h, OW, OH, R.NB, R.ND, G.r0 || 0, G.r1 || 0].map(v => typeof v === 'number' ? v.toFixed(1) : v).join('|');
  if (R.lutKey === key) return;
  R.lutKey = key; const n = OW * OH; R.lut = new Int32Array(n); R.lutF = new Float32Array(n);
  const NB = R.NB, ND = R.ND;
  for (let j = 0; j < OH; j++) for (let i = 0; i < OW; i++) {
    const sx = G.x + (i + .5) / scale, sy = G.y + (j + .5) / scale; let u, fd;
    if (G.type === 'lin') { u = (sx - G.x) / G.w * 2 - 1; fd = (sy - G.y) / G.h; }
    else { const dx = sx - G.ax, dy = sy - G.ay, r = Math.hypot(dx, dy), ph = Math.atan2(dx, dy); u = ph / G.half; fd = (r - G.r0) / (G.r1 - G.r0); }
    const k = j * OW + i;
    if (u < -1 || u > 1 || fd < 0 || fd >= 1) { R.lut[k] = -1; continue; }
    const bf = (u + 1) / 2 * NB - .5; let b0 = Math.floor(bf); let f = bf - b0; if (b0 < 0) { b0 = 0; f = 0; } if (b0 >= NB - 1) { b0 = NB - 2; f = 1; }
    const s = Math.min(ND - 1, Math.floor(fd * ND));
    R.lut[k] = b0 * ND + s; R.lutF[k] = f;
  }
}
function paint(G) {
  const scale = Math.min(1, 380 / Math.max(G.w, 1));
  const OW = Math.max(8, Math.round(G.w * scale)), OH = Math.max(8, Math.round(G.h * scale));
  if (!R.outC) R.outC = document.createElement('canvas');
  if (R.outC.width !== OW || R.outC.height !== OH) { R.outC.width = OW; R.outC.height = OH; R.img = null; }
  const ctx = R.outC.getContext('2d'); if (!R.img) R.img = ctx.createImageData(OW, OH);
  lutFor(G, OW, OH, scale);
  const d = R.img.data, val = R.val, lut = R.lut, lf = R.lutF, ND = R.ND;
  for (let k = 0, n = OW * OH; k < n; k++) {
    const i = lut[k]; const p = k * 4;
    if (i < 0) { d[p] = d[p + 1] = d[p + 2] = 0; d[p + 3] = 0; continue; }
    const f = lf[k]; let v = val[i] * (1 - f) + val[i + ND] * f;
    v = v <= 0 ? 0 : Math.pow(v, .78) * 205; if (v > 255) v = 255;
    d[p] = v; d[p + 1] = v; d[p + 2] = v * .98; d[p + 3] = 255;
  }
  ctx.putImageData(R.img, 0, 0);
  return R.outC;
}

/* ---------- vessel / flow lookup at a world point (for Doppler on the model) ---------- */
function flowAtWorld(x, y, z, beam) {
  BW = beam;
  let best = null;
  for (const P of CULL) { if (P.t !== 'tube' || !P.flow) continue; const yy = P.mob ? y - P.mob * INSP : y; const h = tubeHit(P, x, yy, z); if (h === 2) { best = { P, rel: TUBE_REL, dir: TUBE_DIR }; break; } }
  if (!best) { // heart / aortic root: no colour model
    return null; }
  return best;
}
function screenToWorld(sx, sy) {
  const g = R.geo, G = R.G, P = R.pose; if (!g || !P || P.off) return null;
  const dotR = R.dotR; let u, td, dir, o;
  if (G.type === 'lin') { u = (sx - G.x) / G.w * 2 - 1; td = (sy - G.y) / g.pxcm; o = add(P.C, mul(P.m, dotR * u * g.halfW)); dir = P.w; }
  else { const dx = sx - G.ax, dy = sy - G.ay, r = Math.hypot(dx, dy), ph = Math.atan2(dx, dy); td = (r - G.r0) / g.pxcm; dir = add(mul(P.w, Math.cos(ph)), mul(P.m, dotR * Math.sin(ph))); o = G.type === 'curv' ? sub(P.C, mul(P.w, g.R0)) : P.C; td += g.R0; u = ph / G.half; }
  const bi = clamp(Math.floor((u + 1) / 2 * R.NB), 0, R.NB - 1); const ent = R.ent ? R.ent[bi] : 0; if (ent < 0) return null;
  const comp = PRESS * (P.leg ? .9 : 1.4); const tdd = td - g.R0; td += ent; const tw = g.R0 + ent + tdd + comp * (1 - Math.exp(-tdd / 3));
  return { p: add(o, mul(dir, tw)), dir, u, td: tdd };
}

/* ---------- public API ---------- */
const V = A.vol = {
  M, R, skin, computePose, render, paint, setTime, screenToWorld,
  enabled: true,
  frame(G, st) { // st: { probe, depth, focus, harm, press, dotRight, time }
    const P = computePose(); R.dotR = st.dotRight ? 1 : -1;
    render(G, Object.assign({ pose: P }, st));
    if (!R.ok) return null;
    return paint(G);
  },
  flowAt(sx, sy) { // Doppler sample on the model: {vs, rel, cos}
    const w = screenToWorld(sx, sy); if (!w) return null; const f = flowAtWorld(w.p[0], w.p[1], w.p[2], w.dir); if (!f) return null;
    const fd = mul(f.dir, f.P.flow); return { P: f.P, rel: f.rel, cos: -dot(fd, w.dir) };
  },
  /* structure statistics in the last rendered slice (used by drills and automated tests) */
  stats(labId) {
    const { NB, ND, lab } = R; let n = 0, su = 0, sd = 0, umin = 1e9, umax = -1e9, dmin = 1e9, dmax = -1e9;
    if (!lab) return { n: 0 };
    for (let b = 0; b < NB; b++) for (let s = 0; s < ND; s++) if (lab[b * ND + s] === labId) { n++; const u = (b + .5) / NB * 2 - 1, d = (s + .5) / ND * R.depth; su += u; sd += d; if (u < umin) umin = u; if (u > umax) umax = u; if (d < dmin) dmin = d; if (d > dmax) dmax = d; }
    return n ? { n, frac: n / (NB * ND), u: su / n, d: sd / n, uSpan: umax - umin, dSpan: dmax - dmin, dmin, dmax } : { n: 0, frac: 0 };
  },
  meanVal(u0, u1, d0, d1) { const { NB, ND, val } = R; let s = 0, n = 0; for (let b = 0; b < NB; b++) { const u = (b + .5) / NB * 2 - 1; if (u < u0 || u > u1) continue; for (let k = 0; k < ND; k++) { const d = (k + .5) / ND * R.depth; if (d < d0 || d > d1) continue; s += val[b * ND + k]; n++; } } return n ? s / n : 0; },
  labels: { 1: 'skin/fat', 2: 'muscle', 3: 'liver', 4: 'gallbladder', 5: 'right kidney', 6: 'left kidney', 7: 'spleen', 8: 'aorta / artery', 9: 'IVC / iliac vein', 10: 'spine', 11: 'rib', 12: 'lung (air)', 13: 'myocardium', 14: 'LV', 15: 'RV', 16: 'LA', 17: 'RA', 18: 'pericardium', 19: 'bladder', 20: 'bowel', 21: 'CFA', 22: 'CFV', 23: 'GSV', 24: 'femur', 25: 'popliteal a.', 26: 'popliteal v.', 27: 'pubis', 28: 'diaphragm', 30: 'hepatic / portal v.', 31: 'aortic root', 33: 'thigh muscle', 34: 'retroperitoneum', 35: 'mediastinum' },
  insp: () => INSP, sys: () => SYS,
  /* anatomy labels computed from the rendered slice: one spot per connected structure (beam clusters) */
  labelSpots() {
    const { NB, ND, lab } = R; if (!lab || !R.ok) return [];
    const SKIP = { 0: 1, 1: 1, 2: 1, 13: 1, 33: 1, 34: 1, 35: 1 };
    const NM = { 10: 'vertebra (shadow)', 11: 'rib (shadow)', 12: 'pleural line · A-lines', 20: 'bowel gas', 24: 'femur', 27: 'pubic bone', 28: 'diaphragm', 18: 'pericardium', 31: 'aortic root', 19: 'bladder' };
    const per = {};
    for (let b = 0; b < NB; b++) { const seen = {}; for (let s = 0; s < ND; s++) { const L = lab[b * ND + s]; if (SKIP[L]) continue; (per[L] || (per[L] = { cols: {} })); const c = per[L].cols[b] || (per[L].cols[b] = []); c.push(s); } }
    const out = [], minN = Math.max(30, NB * ND * .0025);
    for (const L in per) {
      const cols = Object.keys(per[L].cols).map(Number).sort((a, b) => a - b); let cl = [];
      const flush = () => { if (!cl.length) return; let n = 0, su = 0, sd = 0, dmin = 1e9; for (const b of cl) for (const s of per[L].cols[b]) { n++; su += b; sd += s; if (s < dmin) dmin = s; } if (n >= minN) { const cb = su / n, cs = sd / n; // pick an in-structure sample nearest the centroid
          let best = null, bd = 1e9; for (const b of cl) for (const s of per[L].cols[b]) { const d = (b - cb) * (b - cb) + (s - cs) * (s - cs) * .6; if (d < bd) { bd = d; best = [b, s]; } }
          if (+L === 12 || +L === 11 || +L === 10 || +L === 20 || +L === 24 || +L === 27) { const bm = Math.round(cb); const cc = per[L].cols[bm] || per[L].cols[cl[0]]; best = [per[L].cols[bm] ? bm : cl[0], Math.min.apply(null, cc)]; }
          out.push({ lab: +L, n, b: best[0], s: best[1], u: (best[0] + .5) / NB * 2 - 1, fd: (best[1] + .5) / ND }); } cl = []; };
      for (let i = 0; i < cols.length; i++) { if (cl.length && cols[i] - cl[cl.length - 1] > 3) flush(); cl.push(cols[i]); } flush();
    }
    for (const o of out) {
      let nm = NM[o.lab] || V.labels[o.lab] || '';
      if (o.lab === 12 && !(S.E && /^lung/.test(S.E.v || ''))) nm = 'lung (air)';
      if (o.lab === 8 || o.lab === 9 || o.lab === 30 || o.lab === 21 || o.lab === 22) { const sc = V.toScreen(o.u, o.fd); const w = sc && screenToWorld(sc.x, sc.y); if (w) { let bd = 1e9, bn = null; for (const P of CULL) { if (P.t !== 'tube' || P.lab !== o.lab || !P.name) continue; const yy = P.mob ? w.p[1] - P.mob * INSP : w.p[1]; for (const g of P.segs) { const d = sub([w.p[0], yy, w.p[2]], g.a); const t = clamp(dot(d, g.d), 0, g.L); const q = sub(d, mul(g.d, t)); const dd = len(q) - P.r; if (dd < bd) { bd = dd; bn = P.name; } } } if (bn) nm = bn; } }
      if (o.lab === 8 && nm === 'aorta' && out.some(x => x.lab === 14 || x.lab === 16)) nm = 'descending aorta';
      o.name = nm;
    }
    return out.filter(o => o.name);
  },
  toScreen(u, fd) { const G = R.G; if (!G) return null; if (G.type === 'lin') return { x: G.x + (u + 1) / 2 * G.w, y: G.y + fd * G.h }; const ph = u * G.half, r = G.r0 + fd * (G.r1 - G.r0); return { x: G.ax + r * Math.sin(ph), y: G.ay + r * Math.cos(ph) }; }
};
try { build(); V.ready = true; } catch (e) { V.ready = false; V.err = String(e && e.stack || e); console.warn('volume build failed', e); }
})();
