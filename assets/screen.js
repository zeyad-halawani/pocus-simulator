/* POCUS simulator v2 — canvas ultrasound screen: sector masks, probe-physics transforms, knobology effects,
   SIMULATED Doppler (colour / power / PW), M-mode, calipers, annotations, dual screen, cine, save.
   Only geometry is used for simulated layers: no pixel reads, so it works on a file:// (tainted) canvas. */
(function(){
'use strict';
const A = window.APP, D = A.D, S = A.S, ANN = window.ANN || {};
const { $, clamp, smooth, esc } = A;
const t = (k, f) => A.t(k, f);
const scr = $('#screen'), cv = $('#cv'), cx = cv.getContext('2d');
const bc = document.createElement('canvas'), bx = bc.getContext('2d');
const pool = $('#pool');
const strips = { mm: null, pw: null };
let W = 300, H = 200, DPR = 1;
const FILTER_OK = (() => { try { const c = document.createElement('canvas').getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } })();
function resize() {
  const r = scr.getBoundingClientRect(); DPR = Math.min(2, window.devicePixelRatio || 1);
  W = Math.max(10, r.width); H = Math.max(10, r.height);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); bc.width = cv.width; bc.height = cv.height;
  strips.mm = null; strips.pw = null;
}
if (window.ResizeObserver) new ResizeObserver(resize).observe(scr); else window.addEventListener('resize', resize);
resize();

/* ---------- noise / phantom textures ---------- */
function noiseCanvas(n, fn) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); const id = x.createImageData(n, n); for (let i = 0; i < id.data.length; i += 4) { const v = fn(); id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } x.putImageData(id, 0, 0); return c; }
const NOISE = noiseCanvas(256, () => Math.random() < .5 ? Math.random() * 120 : Math.random() * 25);
let noisePat = null;
/* Doppler phantom (SIMULATED): linear-probe longitudinal view of an artery (top) and a vein (deeper), 10° slope. */
const PH = { w: 640, h: 480, cal: { y: 106.7, x: 106.7, y0: 0 },
  ves: [ { k: 'artery', name: 'Artery', x0: 0, y0: 120, x1: 640, y1: 233, r: 40, dir: 1, v: 90 },
         { k: 'vein', name: 'Vein', x0: 0, y0: 252, x1: 640, y1: 365, r: 55, dir: -1, v: 16 } ] };
function buildPhantom() {
  const c = document.createElement('canvas'); c.width = PH.w; c.height = PH.h; const x = c.getContext('2d');
  const small = noiseCanvas(160, () => 20 + Math.random() * 110);
  x.imageSmoothingEnabled = true; x.drawImage(small, 0, 0, 160, 120, 0, 0, PH.w, PH.h);
  x.globalAlpha = .55; x.drawImage(noiseCanvas(320, () => Math.random() * 150), 0, 0, 320, 240, 0, 0, PH.w, PH.h); x.globalAlpha = 1;
  const g = x.createLinearGradient(0, 0, 0, PH.h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(0, 0, PH.w, PH.h);
  x.fillStyle = 'rgba(230,230,230,.75)'; x.fillRect(0, 0, PH.w, 6); // skin line
  for (const v of PH.ves) {
    const ang = Math.atan2(v.y1 - v.y0, v.x1 - v.x0);
    x.save(); x.translate(v.x0, v.y0); x.rotate(ang);
    const L = Math.hypot(v.x1 - v.x0, v.y1 - v.y0) + 40;
    x.fillStyle = v.k === 'artery' ? 'rgba(235,235,235,.95)' : 'rgba(200,200,200,.75)';
    const wall = v.k === 'artery' ? 9 : 4;
    x.fillRect(-20, -v.r - wall, L, wall); x.fillRect(-20, v.r, L, wall);
    const lg = x.createLinearGradient(0, -v.r, 0, v.r); lg.addColorStop(0, '#060606'); lg.addColorStop(.5, '#020202'); lg.addColorStop(1, '#070707');
    x.fillStyle = lg; x.fillRect(-20, -v.r, L, 2 * v.r);
    x.restore();
  }
  // posterior enhancement below the vein
  x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(40,40,40,.35)'; x.beginPath(); x.moveTo(0, 312); x.lineTo(640, 425); x.lineTo(640, 480); x.lineTo(0, 480); x.fill(); x.globalCompositeOperation = 'source-over';
  return c;
}
const PHC = buildPhantom();
D.M.__phantom = { type: 'gen', title: 'Doppler phantom (SIMULATED — not anatomy)', finding: 'neutral', cap: 'Simulated artery above a vein, 10° slope, linear probe. For Doppler physics only.', cr: 'SIMU', ar: [PH.w, PH.h], cal: PH.cal, phantom: true };

/* ---------- media pool ---------- */
const MP = {};
function img(src) { const i = new Image(); i.decoding = 'async'; i.src = src; return i; }
function getMedia(id) {
  if (!id) return null;
  let r = MP[id]; if (r) { r.used = performance.now(); return r; }
  const m = D.M[id]; if (!m || m.type === 'model') return null; // model findings have no media file
  r = { id, m, used: performance.now() };
  if (m.type === 'gen') r.gen = PHC;
  else if (m.type === 'clip') {
    const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.src = m.src; pool.appendChild(v);
    r.vid = v; r.poster = img(m.poster); v.addEventListener('error', () => { r.blank = true; }); const p = v.play(); if (p && p.catch) p.catch(() => {});
  } else if (m.type === 'pair') { r.img = img(m.a); r.img2 = img(m.b); }
  else r.img = img(m.src);
  MP[id] = r;
  const vids = Object.values(MP).filter(x => x.vid).sort((a, b) => b.used - a.used);
  vids.slice(6).forEach(x => { x.vid.pause(); x.vid.removeAttribute('src'); try { x.vid.load(); } catch (e) {} x.vid.remove(); delete MP[x.id]; });
  return r;
}
function dims(r) {
  const m = r.m;
  if (r.gen) return [PH.w, PH.h];
  if (r.vid && r.vid.videoWidth) return [r.vid.videoWidth, r.vid.videoHeight];
  if (r.img && r.img.naturalWidth) return m.type === 'split' ? [r.img.naturalWidth / 2, r.img.naturalHeight] : [r.img.naturalWidth, r.img.naturalHeight];
  return m.type === 'split' ? [m.ar[0] / 2, m.ar[1]] : [m.ar[0], m.ar[1]];
}
/* v5 (iOS / WebKit): some engines report a decoded frame but paint nothing when a <video> is drawn to a canvas.
   Probe once per clip; if the frame is blank, pump frames through createImageBitmap, and fall back to the poster. */
const VCHK = document.createElement('canvas'); VCHK.width = VCHK.height = 4; const VCX = VCHK.getContext('2d', { willReadFrequently: true });
function blankFrame(el) { try { VCX.clearRect(0, 0, 4, 4); VCX.drawImage(el, 0, 0, 4, 4); const d = VCX.getImageData(0, 0, 4, 4).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return false; return true; } catch (e) { return false; } } // a tainted canvas (file://) means the frame did paint
function vidCheck(r) {
  const v = r.vid; if (r.vok || !v.videoWidth || v.readyState < 2) return;
  r.vtries = (r.vtries || 0) + 1; if (!blankFrame(v)) { r.vok = true; r.blank = false; return; }
  if (r.vtries < 3) return; r.blank = true; if (r.pump || !window.createImageBitmap) return;
  r.pump = setInterval(() => { if (!MP[r.id]) { clearInterval(r.pump); return; } if (v.readyState < 2 || r.busy) return; r.busy = true;
    createImageBitmap(v).then(b => { r.busy = false; if (blankFrame(b)) { r.bmpBad = (r.bmpBad || 0) + 1; b.close && b.close(); if (r.bmpBad > 4) { clearInterval(r.pump); r.pump = 0; } return; } if (r.bmp && r.bmp.close) r.bmp.close(); r.bmp = b; }).catch(() => { r.busy = false; r.bmpBad = 99; clearInterval(r.pump); r.pump = 0; }); }, 66);
}
A.clipHealth = () => Object.values(MP).filter(r => r.vid).map(r => ({ id: r.id, ready: r.vid.readyState, ok: !!r.vok, blank: !!r.blank, bmp: !!r.bmp, err: r.vid.error ? r.vid.error.code : 0 }));
function srcOf(r, which) { // drawable element or null
  if (r.gen) return r.gen;
  if (r.vid) { const pst = r.poster && r.poster.complete && r.poster.naturalWidth ? r.poster : null;
    if (r.posterOnly) return pst;
    if (r.vid.readyState >= 2) { if (!r.vok) vidCheck(r); if (r.blank) return r.bmp || pst; return r.vid; } return pst; }
  const i = which === 2 ? r.img2 : r.img; return i && i.complete && i.naturalWidth ? i : null;
}
A.getMedia = getMedia;

/* ---------- geometry ---------- */
function sectorGeom(rect, probe) {
  const top = rect.y + 34, bot = rect.y + rect.h - 12, sh = bot - top;
  const cxm = rect.x + rect.w / 2, maxW = rect.w - 110;
  let G;
  if (probe === 'phased') { let r = sh, half = 40 * Math.PI / 180; if (2 * r * Math.sin(half) > maxW) r = maxW / (2 * Math.sin(half));
    G = { type: 'phased', ax: cxm, ay: top, r0: 0, r1: r, half }; }
  else if (probe === 'curvilinear') { let k = 1; const half = 30 * Math.PI / 180; let r0 = .5 * sh, r1 = r0 + sh; if (2 * r1 * Math.sin(half) > maxW) { k = maxW / (2 * r1 * Math.sin(half)); r0 *= k; r1 *= k; }
    G = { type: 'curv', ax: cxm, ay: top - r0, r0, r1, half }; }
  else { const w = Math.min(maxW, sh * 1.05); G = { type: 'lin', x: cxm - w / 2, y: top, w, h: sh }; }
  if (G.type !== 'lin') { const s = Math.sin(G.half); G.x = G.ax - G.r1 * s; G.w = 2 * G.r1 * s; G.y = top; G.h = (G.ay + G.r1) - top; }
  G.cx = cxm; G.top = top; G.sh = G.h; return G;
}
function sectorPath(c, G) {
  c.beginPath();
  if (G.type === 'lin') { c.rect(G.x, G.y, G.w, G.h); return; }
  const a0 = Math.PI / 2 - G.half, a1 = Math.PI / 2 + G.half;
  if (G.r0 > 0) { c.arc(G.ax, G.ay, G.r1, a0, a1); c.arc(G.ax, G.ay, G.r0, a1, a0, true); c.closePath(); }
  else { c.moveTo(G.ax, G.ay); c.arc(G.ax, G.ay, G.r1, a0, a1); c.closePath(); }
}
function inSector(G, x, y) {
  if (G.type === 'lin') return x >= G.x && x <= G.x + G.w && y >= G.y && y <= G.y + G.h;
  const dx = x - G.ax, dy = y - G.ay, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy);
  return r >= G.r0 && r <= G.r1 && Math.abs(a) <= G.half;
}
function mediaT(G, r, it, P) {
  const [mw, mh] = dims(r); const cal = r.m.cal; const y0 = cal ? cal.y0 : 0;
  const f = Math.min(G.w / mw, G.sh / (mh - y0));
  const ds = P.ds, zc = [G.x + G.w * S.wzc[0], G.y + G.sh * S.wzc[1]], wz = P.wz;
  const T = new DOMMatrix();
  T.translateSelf(zc[0], zc[1]).scaleSelf(wz, wz).translateSelf(-zc[0], -zc[1]);
  T.translateSelf(P.panPx || 0, P.vshift || 0).translateSelf(G.cx, G.top).rotateSelf(P.rock || 0);
  T.scaleSelf(f * ds * (it.mirror ? -1 : 1), f * ds).translateSelf(-mw / 2, -y0);
  const nom = (D.NOMCM && D.NOMCM[P.v]) || 12;
  const pxcmM = cal ? cal.y : mh / nom; // media px per cm (vertical)
  return { T, mw, mh, y0, f, pxcmM, cal, approx: !cal };
}
A.sectorGeom = sectorGeom; A.inSector = inSector;

/* ---------- pane specs from the current state ---------- */
function mainSpec() {
  const E = S.E || {};
  const P = { items: [], v: null, q: 1, blur: 0, ds: 1, wz: S.wz, panPx: 0, rock: 0, rib: false, ribStripes: false, gas: 0, near: null, probe: S.probe, mode: 'none', pressK: smooth(.35, .78, S.press) };
  if (S.phantom) { P.items = [{ id: '__phantom', a: 1, mirror: false }]; P.v = 'cfv'; P.mode = 'phantom'; P.probe = 'linear'; P.ds = Math.pow(1.17, -clamp(S.depth - 3, -4, 6)); return P; }
  if (S.quizShow) { const v = S.quizShow.v; P.items = [{ id: S.quizShow.m, a: 1, mirror: !!S.quizShow.mirror }]; P.v = v; P.mode = 'quiz'; P.ds = Math.pow(1.17, -clamp(S.depth - (v ? D.V[v].depth : S.depth), -4, 6)); P.blur = S.quizShow.blur || 0; P.gas = S.quizShow.gas || 0; P.rib = !!S.quizShow.rib; return P; }
  P.vol = !!(A.vol && A.vol.ready && S.volOn !== false && S.pos);
  P.mediaW0 = (S.blendReal !== false && E.good) ? smooth(.62, .9, E.q) : 0;
  { const em = E.m && D.M[E.m]; if (em && em.type === 'model') P.mediaW0 = 0; }
  P.lungView = !!(E.v && /^lung/.test(E.v));
  if (E.zone !== 'on' && E.zone !== 'near') { P.mode = E.zone || 'unplaced'; return P; }
  P.mode = E.zone; P.v = E.v;
  P.items = E.blend.slice(0, 2).map(b => ({ id: b.m, a: b.a, mirror: b.mirror, v: b.v }));
  if (!P.items.length) P.items = [{ id: E.m, a: 1, mirror: E.mirrored, v: E.v }];
  P.ds = Math.pow(1.17, -clamp(E.depthD, -4, 6));
  if (E.probe === 'wrong') { if (S.probe === 'linear') { P.ds *= 2.3; P.blur += 1.2; } else if (!E.ribStripes) P.blur += 2.4; }
  P.q = E.q; P.blur += (1 - E.q) * 5.5;
  P.rib = E.rib; P.ribStripes = E.ribStripes; P.gas = E.gas;
  P.rock = -S.rock * 0.5;
  if (E.zone === 'near' && S.pos && E.h) { const [tx, ty] = A.nearestPoint(E.h, S.pos.x, S.pos.y); P.near = [clamp(.5 + (tx - S.pos.x) / 60, .1, .9), clamp(.35 + (ty - S.pos.y) / 80, .1, .8)]; }
  P.panCm = clamp(E.panCm || 0, -4, 4) * (D.PRESETS[S.preset].dotRight ? -1 : 1);
  if (E.sweep && Math.abs(S.tilt) > 1) P.scrub = (S.tilt + 30) / 60;
  else if (E.M && E.M.press && E.M.type === 'clip') { P.scrub = P.pressK; P.pressClip = true; } // v5: real compression loop follows the Pressure slider
  if (A.machineFx) A.machineFx(P, E);
  return P;
}

/* ---------- frame state ---------- */
// strips declared near the top (used by resize)
const panes = {}; A.panes = panes;
let lastT = performance.now(), frameNo = 0, simTags = new Set(), fpsShown = 30;
let frozenClock = null;
function now() { return S.frozen ? (frozenClock || performance.now()) : performance.now(); }
const drawnIds = new Set();

function drawBmode(c, rect, P, key) {
  const G = sectorGeom(rect, P.probe);
  const info = { G, rect, P, items: [], key };
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  sectorPath(c, G); c.save(); c.clip();
  c.fillStyle = '#000'; c.fillRect(G.x - 2, G.y - 2, G.w + 4, G.sh + 4);
  // knobs → filter
  const g = S.gain; let b = 0.35 + 1.3 * g / 100; let k = g > 60 ? 1 - (g - 60) / 120 : 1 + (50 - Math.min(g, 50)) / 200;
  k *= 1 + (60 - S.dr) / 80; if (S.harm) { k *= 1.12; b *= 0.97; }
  const blur = Math.max(0, P.blur);
  const filt = `brightness(${b.toFixed(3)}) contrast(${k.toFixed(3)})` + (blur > .2 ? ` blur(${blur.toFixed(1)}px)` : '');
  let MW = 1, volC = null;
  if (P.vol) {
    const tt = (now() + (S.frozen ? (S.cine || 0) * 1000 : 0)) / 1000;
    volC = A.vol.frame(G, { probe: S.probe, depth: S.depth, focus: S.focus, harm: S.harm, press: S.press, dotRight: D.PRESETS[S.preset].dotRight, time: tt, lungView: P.lungView });
    const R = A.vol.R;
    MW = volC ? P.mediaW0 * smooth(.35, .8, R.clear) * smooth(.5, .9, R.contact) : 0;
    if (S.E && (S.E.v === 'cfv' || S.E.v === 'pop' || S.E.v === 'fv') && !(S.E.M && S.E.M.press)) MW *= 1 - smooth(.15, .45, S.press); // real compression clips deform themselves
    { const tid = P.items[0] && P.items[0].id, tm = tid && D.M[tid]; const hasAnn = !!(tm && tm.ann && ANN[tm.ann] && ANN[tm.ann].ann); if (S.labels && volC && !S.quizShow && !hasAnn) { MW = 0; info.labelModel = true; } } // compression is shown by the model (the real stills cannot deform)
    info.vol = true; info.mediaW = MW; info.volOk = !!volC;
    if (volC) {
      c.save(); const zc = [G.x + G.w * S.wzc[0], G.y + G.sh * S.wzc[1]];
      c.translate(zc[0], zc[1]); c.scale(S.wz, S.wz); c.translate(-zc[0], -zc[1]);
      // gain, TGC and dynamic range are applied inside the beam model (time-gain + log compression), not as a filter
      c.imageSmoothingEnabled = true; c.globalAlpha = 1; c.drawImage(volC, G.x, G.y, G.w, G.h); c.restore(); c.filter = 'none';
      if (MW < .5) simTags.add(t('simVol', 'volumetric model'));
    }
  }
  A.volW = MW;
  if (P.vol) { const tg = document.getElementById('mtag'); const st = volC && MW < .5 ? 'SIMULATED · VOLUMETRIC MODEL' + (MW > .05 ? ' · REAL REF ' + Math.round(MW * 100) + '%' : '') : null; A.volTagOn = !!st; if (st && tg && tg.textContent !== st) { tg.textContent = st; tg.className = 'mtag sim'; } }
  else if (!P.noTag) A.volTagOn = false;
  for (const it of P.items) {
    const r = getMedia(it.id); if (!r) continue; drawnIds.add(it.id);
    const panPx = 0;
    const MT0 = mediaT(G, r, it, Object.assign({}, P, { panPx: 0 }));
    const pan = (P.panCm || 0) * MT0.pxcmM * MT0.f * P.ds;
    const MT = mediaT(G, r, it, Object.assign({}, P, { panPx: pan + panPx }));
    info.items.push(Object.assign({ id: it.id, a: it.a, mirror: it.mirror }, MT));
    r.posterOnly = !!(P.posterOnly && r.vid);
    if (r.vid && P.scrub != null && r.vid.duration && !r.posterOnly) { const tt = P.scrub * (r.vid.duration - .05); if (!r.vid.paused) r.vid.pause(); if (Math.abs(r.vid.currentTime - tt) > .03) r.vid.currentTime = tt; r.scrubbing = true; }
    else if (r.vid && r.scrubbing && !S.frozen) { r.scrubbing = false; const p = r.vid.play(); if (p && p.catch) p.catch(() => {}); }
    if (P.vol && MW < .01) continue;
    c.save(); const T = MT.T; c.transform(T.a, T.b, T.c, T.d, T.e, T.f);
    if (FILTER_OK) c.filter = filt;
    const m = r.m; const a0 = it.a; it.a = a0 * (P.vol ? MW : 1);
    if (m.type === 'pair') { const s1 = srcOf(r, 1), s2 = srcOf(r, 2); if (s1) { c.globalAlpha = it.a * (1 - P.pressK); c.drawImage(s1, 0, 0, MT.mw, MT.mh); } if (s2 && P.pressK > 0) { c.globalAlpha = it.a * P.pressK; c.drawImage(s2, 0, 0, MT.mw, MT.mh); } }
    else if (m.type === 'split') { const s = srcOf(r); if (s) { const nw = s.naturalWidth, nh = s.naturalHeight; c.globalAlpha = it.a * (1 - P.pressK); c.drawImage(s, 0, 0, nw / 2, nh, 0, 0, MT.mw, MT.mh); if (P.pressK > 0) { c.globalAlpha = it.a * P.pressK; c.drawImage(s, nw / 2, 0, nw / 2, nh, 0, 0, MT.mw, MT.mh); } } }
    else { const s = srcOf(r); if (s) { c.globalAlpha = it.a; c.drawImage(s, 0, 0, MT.mw, MT.mh); } }
    it.a = a0;
    c.restore();
  }
  c.filter = 'none'; c.globalAlpha = 1;
  if (P.vol && volC) { // the model slice is the live image: expose calibrated (cm) coordinates for calipers / Doppler / ruler
    const g = A.vol.R.geo, zc = [G.x + G.w * S.wzc[0], G.y + G.sh * S.wzc[1]];
    const T = new DOMMatrix(); T.translateSelf(zc[0], zc[1]).scaleSelf(S.wz, S.wz).translateSelf(-zc[0], -zc[1]); T.translateSelf(G.x, G.top).scaleSelf(g.pxcm, g.pxcm);
    const vi = { id: '__vol', a: 1 - MW, mirror: false, T, mw: G.w / g.pxcm, mh: A.depthCm(S.depth), y0: 0, f: 1, pxcmM: 1, cal: { x: 1, y: 1, y0: 0 }, approx: false };
    if (MW < .5) info.items.unshift(vi); else info.items.push(vi);
  }
  if (!FILTER_OK && P.items.length && !P.vol) { // fallback: brightness via overlays
    if (b < 1) { c.fillStyle = `rgba(0,0,0,${(1 - b) * .8})`; c.fillRect(G.x, G.y, G.w, G.sh); } else { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,255,255,${(b - 1) * .25})`; c.fillRect(G.x, G.y, G.w, G.sh); c.globalCompositeOperation = 'source-over'; }
  }
  const ovK = P.vol && volC ? MW : 1; // screen-space approximations below only apply to the real-media share of the image
  if ((P.items.length || (P.vol && volC)) && ovK > .01) {
    // focus: lateral resolution best in the focal zone → soften outside it
    const fy = G.y + S.focus * G.sh, hb = G.sh * .15;
    if (!softC) { softC = document.createElement('canvas'); }
    const sw = Math.max(8, Math.round(G.w * DPR / 4)), shh = Math.max(8, Math.round(G.sh * DPR / 4));
    if (softC.width !== sw || softC.height !== shh) { softC.width = sw; softC.height = shh; }
    const sx = softC.getContext('2d'); sx.clearRect(0, 0, sw, shh);
    sx.drawImage(c.canvas, G.x * DPR, G.y * DPR, G.w * DPR, G.sh * DPR, 0, 0, sw, shh);
    c.save(); c.beginPath(); c.rect(G.x, G.y, G.w, Math.max(0, fy - hb - G.y)); c.rect(G.x, fy + hb, G.w, Math.max(0, G.y + G.sh - fy - hb)); c.clip();
    c.globalAlpha = .55 * ovK; c.imageSmoothingEnabled = true; c.drawImage(softC, 0, 0, sw, shh, G.x, G.y, G.w, G.sh); c.restore(); c.globalAlpha = 1;
    // speckle (live grain)
    if (!noisePat) noisePat = c.createPattern(NOISE, 'repeat');
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = ((S.harm ? .05 : .09) + g / 100 * .06) * ovK;
    c.translate(Math.random() * 256, Math.random() * 256); c.fillStyle = noisePat; c.fillRect(G.x - 256, G.y - 256, G.w + 512, G.sh + 512); c.restore();
    // far-field attenuation (harmonics penetrate less)
    const at = c.createLinearGradient(0, G.y + G.sh * .55, 0, G.y + G.sh); at.addColorStop(0, 'rgba(0,0,0,0)'); at.addColorStop(1, `rgba(0,0,0,${(S.harm ? .42 : .22) * ovK})`); c.fillStyle = at; c.fillRect(G.x, G.y, G.w, G.sh);
    // TGC
    const td = S.tgc.map(v => Math.max(0, (50 - v) / 50) * .8 * ovK), tl = S.tgc.map(v => Math.max(0, (v - 50) / 50) * .45 * ovK);
    const nT = S.tgc.length, stops = S.tgc.map((_, i) => [nT > 1 ? (i + .5) / nT : .5, i]); stops.unshift([0, 0]); stops.push([1, nT - 1]); // one band per slider, top = near field
    const gd = c.createLinearGradient(0, G.y, 0, G.y + G.sh); stops.forEach(([o, i]) => gd.addColorStop(o, `rgba(0,0,0,${td[i]})`)); c.fillStyle = gd; c.fillRect(G.x, G.y, G.w, G.sh);
    if (tl.some(x => x > 0)) { c.globalCompositeOperation = 'screen'; const gl = c.createLinearGradient(0, G.y, 0, G.y + G.sh); stops.forEach(([o, i]) => gl.addColorStop(o, `rgba(255,255,255,${tl[i]})`)); c.fillStyle = gl; c.fillRect(G.x, G.y, G.w, G.sh); c.globalCompositeOperation = 'source-over'; }
    // SIMULATED artefacts
    if (P.vol && volC) { /* artefacts come from the physics of the model */ }
    else {
    if (P.rib) { simTags.add(t('simRib', 'rib shadow')); drawRibShadow(c, G); }
    if (P.ribStripes) { simTags.add(t('simRib', 'rib shadows')); drawRibStripes(c, G); }
    if (P.gas > 0.02) { simTags.add(t('simGas', 'bowel gas')); drawGas(c, G, P.gas); }
    }
    if (P.near && !(P.vol && volC)) { c.globalCompositeOperation = 'destination-in'; const rg = c.createRadialGradient(G.x + G.w * P.near[0], G.y + G.sh * P.near[1], G.sh * .12, G.x + G.w * P.near[0], G.y + G.sh * P.near[1], G.sh * .62); rg.addColorStop(0, 'rgba(0,0,0,.75)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(G.x, G.y, G.w, G.sh); c.globalCompositeOperation = 'source-over'; }
  } else {
    // no image: live noise
    if (!noisePat) noisePat = c.createPattern(NOISE, 'repeat');
    c.save(); c.globalAlpha = P.mode === 'none' ? .5 : .28; c.translate(Math.random() * 256, Math.random() * 256); c.fillStyle = noisePat; c.fillRect(G.x - 256, G.y - 256, G.w + 512, G.sh + 512); c.restore();
  }
  c.restore(); // clip
  c.restore();
  return info;
}
let softC = null;
function drawRibShadow(c, G) {
  c.save();
  if (G.type === 'lin') { const x0 = G.x + G.w * .36, w = G.w * .28; const gr = c.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.15, 'rgba(0,0,0,.93)'); gr.addColorStop(.85, 'rgba(0,0,0,.93)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x0, G.y + G.sh * .08, w, G.sh); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0 + w * .1, G.y + G.sh * .1); c.quadraticCurveTo(x0 + w / 2, G.y + G.sh * .06, x0 + w * .9, G.y + G.sh * .1); c.stroke(); }
  else { const a = .3; c.translate(G.ax, G.ay); const rr = G.r1 + 5; c.beginPath(); c.moveTo(0, G.r0); c.arc(0, 0, rr, Math.PI / 2 - a, Math.PI / 2 + a); c.closePath(); const gr = c.createRadialGradient(0, 0, G.r0, 0, 0, rr); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(.1, 'rgba(0,0,0,.94)'); gr.addColorStop(1, 'rgba(0,0,0,.94)'); c.fillStyle = gr; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, G.r0 + G.sh * .07, Math.PI / 2 - a * .8, Math.PI / 2 + a * .8); c.stroke(); }
  c.restore();
}
function drawRibStripes(c, G) { c.save(); c.translate(G.ax || G.cx, G.ay || G.y); for (const a0 of [-.42, -.1, .22]) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, (G.r1 || G.sh) + 10, Math.PI / 2 + a0, Math.PI / 2 + a0 + .16); c.closePath(); c.fillStyle = 'rgba(0,0,0,.9)'; c.fill(); } c.restore(); }
const GAS = Array.from({ length: 14 }, (_, i) => ({ x: Math.random(), y: .18 + Math.random() * .3, r: .05 + Math.random() * .09 }));
function drawGas(c, G, k) {
  c.save(); c.globalAlpha = Math.min(1, k * 1.1);
  for (const b of GAS) { const x = G.x + G.w * b.x, y = G.y + G.sh * b.y, r = G.w * b.r; const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(235,235,235,.95)'); rg.addColorStop(.5, 'rgba(160,160,160,.55)'); rg.addColorStop(1, 'rgba(120,120,120,0)'); c.fillStyle = rg; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    const sg = c.createLinearGradient(x - r * .8, 0, x + r * .8, 0); sg.addColorStop(0, 'rgba(20,20,20,0)'); sg.addColorStop(.3, 'rgba(45,45,45,.7)'); sg.addColorStop(.7, 'rgba(45,45,45,.7)'); sg.addColorStop(1, 'rgba(20,20,20,0)'); c.fillStyle = sg; c.fillRect(x - r * .8, y, r * 1.6, G.y + G.sh - y); }
  c.restore();
}

/* ---------- Doppler (SIMULATED) ---------- */
function artW(ph) { const gss = (x, m, s) => Math.exp(-Math.pow((x - m) / s, 2)); return 1.0 * gss(ph, .1, .045) - .3 * gss(ph, .26, .04) + .14 * gss(ph, .4, .05) + .02; }
function velAt(vs, tt, k) { // signed along-flow speed (cm/s) at centreline for vessel spec
  if (vs.k === 'artery') return vs.v * artW(((tt + (vs.ph || 0)) % .9) / .9);
  const aug = S.pw.augT > 0 ? Math.max(0, tt - S.pw.augT) : 99; const augV = aug < 3 ? 35 * Math.exp(-aug / .6) * (1 - Math.exp(-aug / .12)) : 0;
  return vs.v * (1 + .45 * Math.sin(2 * Math.PI * tt / 4)) + augV;
}
function flowSet(r) { // vessels in media coordinates
  if (r.gen) return PH.ves.map(v => Object.assign({ seg: true }, v));
  return (r.m.flow || []).map(f => ({ k: f.k, name: f.name, cx: f.cx, cy: f.cy, rx: f.rx, ry: f.ry, through: true, dir: f.dir, v: (f.k === 'artery' ? 80 : 20) * f.v, ph: f.k === 'artery' ? .05 : 0 }));
}
function vesselHit(vs, px, py) {
  if (vs.seg) { const vx = vs.x1 - vs.x0, vy = vs.y1 - vs.y0, L2 = vx * vx + vy * vy; const s = clamp(((px - vs.x0) * vx + (py - vs.y0) * vy) / L2, -0.2, 1.2); const qx = vs.x0 + s * vx, qy = vs.y0 + s * vy; const d = Math.hypot(px - qx, py - qy); return d <= vs.r * 1.6 ? { rel: 1 - Math.pow(d / vs.r, 2), d: d / vs.r, fx: vx / Math.sqrt(L2) * vs.dir, fy: vy / Math.sqrt(L2) * vs.dir } : null; }
  const d = Math.sqrt(Math.pow((px - vs.cx) / vs.rx, 2) + Math.pow((py - vs.cy) / vs.ry, 2)); return d <= 1.6 ? { rel: 1 - d * d, d } : null;
}
const LUT_R = [], LUT_B = [];
for (let i = 0; i < 64; i++) { const f = i / 63; LUT_R.push(`rgb(${Math.round(80 + 175 * f)},${Math.round(Math.max(0, f - .6) * 520)},${Math.round(Math.max(0, f - .85) * 560)})`); LUT_B.push(`rgb(${Math.round(Math.max(0, f - .7) * 470)},${Math.round(Math.max(0, f - .45) * 400)},${Math.round(90 + 165 * f)})`); }
function beamAt(G, x, y) { // unit vector of the beam (pointing deep) in screen coords
  if (G.type === 'lin') { const s = S.cd.steer * Math.PI / 180; return [Math.sin(s), Math.cos(s)]; }
  const dx = x - G.ax, dy = y - G.ay, L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L];
}
function dopplerSample(info, sx, sy, tt) { // returns {vc (cm/s toward probe), hit, vs, cos}
  const it = info.items[0]; if (!it) return null;
  if (it.id === '__vol') { const f = A.vol.flowAt(sx, sy); if (!f) return null; const vs = { k: f.P.kind === 'A' ? 'artery' : 'vein', v: f.P.v || 20, ph: .05, name: f.P.name };
    const sp = velAt(vs, tt, 0) * Math.max(0, f.rel); return { vc: sp * f.cos, sp, cos: f.cos, hit: true, d: Math.sqrt(Math.max(0, 1 - f.rel)), vs }; }
  const r = MP[it.id]; if (!r) return null;
  const inv = it.T.inverse(); const p = inv.transformPoint(new DOMPoint(sx, sy));
  const set = flowSet(r); let best = null;
  for (const vs of set) { const h = vesselHit(vs, p.x, p.y); if (h && (!best || h.d < best.h.d)) best = { vs, h }; }
  if (!best) return null;
  const { vs, h } = best; const b = beamAt(info.G, sx, sy);
  let cos;
  if (vs.through) { cos = -vs.dir * Math.sin(S.tilt * Math.PI / 180); }
  else { const T = it.T; let fx = T.a * h.fx + T.c * h.fy, fy = T.b * h.fx + T.d * h.fy; const L = Math.hypot(fx, fy) || 1; fx /= L; fy /= L; cos = -(fx * b[0] + fy * b[1]); }
  const sp = velAt(vs, tt, 0) * Math.max(0, h.rel);
  return { vc: sp * cos, sp, cos, hit: h.d <= 1, d: h.d, vs };
}
function colourBoxRect(G) { const b = S.cd; return { x: G.x + G.w * b.x - G.w * b.w / 2, y: G.y + G.sh * b.y - G.sh * b.h / 2, w: G.w * b.w, h: G.sh * b.h }; }
function drawColour(c, info, power) {
  const G = info.G, bx0 = colourBoxRect(G), tt = now() / 1000;
  const cell = A.isPhone() ? 4 : 5, scale = S.cd.scale, gain = S.cd.gain;
  const pDetect = clamp(.15 + gain / 70, 0, 1), bleed = gain > 60 ? 1 + (gain - 60) / 70 : 1, noiseP = gain > 78 ? (gain - 78) / 160 : 0;
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0); sectorPath(c, G); c.clip();
  c.beginPath(); c.rect(bx0.x, bx0.y, bx0.w, bx0.h); c.clip();
  const hasFlow = info.items[0] && (info.items[0].id === '__vol' || (MP[info.items[0].id] && flowSet(MP[info.items[0].id]).length));
  if (hasFlow) for (let y = bx0.y; y < bx0.y + bx0.h; y += cell) for (let x = bx0.x; x < bx0.x + bx0.w; x += cell) {
    const cxp = x + cell / 2, cyp = y + cell / 2; if (!inSector(G, cxp, cyp)) continue;
    const s = dopplerSample(info, cxp, cyp, tt);
    let vc = null, amp = 0;
    if (s && (s.hit || s.d <= bleed)) { if (Math.random() < pDetect) { vc = s.vc; amp = Math.abs(s.sp); } }
    else if (noiseP && Math.random() < noiseP) { vc = (Math.random() - .5) * scale * 1.6; amp = Math.abs(vc); }
    if (vc == null) continue;
    if (power) { if (amp < scale * .02) continue; const f = clamp(amp / (scale * .9), 0, 1); c.fillStyle = `rgba(255,${Math.round(110 + 130 * f)},${Math.round(30 + 60 * f)},${(.55 + .4 * f).toFixed(2)})`; c.fillRect(x, y, cell, cell); continue; }
    if (Math.abs(vc) < scale * .04) continue; // wall filter
    let w = vc; if (Math.abs(w) > scale) w = ((w + scale) % (2 * scale) + 2 * scale) % (2 * scale) - scale; // aliasing wrap
    let toward = w > 0; if (S.cd.inv) toward = !toward;
    const f = clamp(Math.abs(w) / scale, 0, 1), idx = Math.round(f * 63);
    c.fillStyle = toward ? LUT_R[idx] : LUT_B[idx]; c.fillRect(x, y, cell, cell);
  }
  c.restore();
  // box outline + colour bar
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.strokeStyle = power ? 'rgba(255,190,90,.9)' : 'rgba(140,220,200,.9)'; c.lineWidth = 1.5; c.setLineDash([5, 4]);
  if (G.type === 'lin' && S.cd.steer && !power) { const off = Math.tan(S.cd.steer * Math.PI / 180) * bx0.h; c.beginPath(); c.moveTo(bx0.x, bx0.y); c.lineTo(bx0.x + bx0.w, bx0.y); c.lineTo(bx0.x + bx0.w + off, bx0.y + bx0.h); c.lineTo(bx0.x + off, bx0.y + bx0.h); c.closePath(); c.stroke(); }
  else c.strokeRect(bx0.x, bx0.y, bx0.w, bx0.h);
  c.setLineDash([]);
  const bxL = G.x - 34, byT = G.y + 10, bh = Math.min(120, G.sh * .4);
  for (let i = 0; i < bh; i++) { const f = Math.abs(i - bh / 2) / (bh / 2); let top = i < bh / 2; if (S.cd.inv) top = !top; c.fillStyle = power ? `rgb(255,${Math.round(110 + 130 * (1 - i / bh))},40)` : (top ? LUT_R : LUT_B)[Math.round(f * 63)]; c.fillRect(bxL, byT + i, 9, 1); }
  c.fillStyle = '#d9efe8'; c.font = '600 10px Lexend, sans-serif'; c.textAlign = 'center';
  if (!power) { c.fillText('+' + scale, bxL + 4, byT - 2); c.fillText('−' + scale, bxL + 4, byT + bh + 11); c.fillText('cm/s', bxL + 4, byT + bh + 22); }
  c.restore();
  simTags.add(power ? t('simPD', 'power Doppler') : t('simCD', 'colour flow'));
  if (!hasFlow) info.noFlow = true;
}
function drawGate(c, info) {
  const G = info.G, gx = G.x + G.w * S.pw.gx, gy = G.y + G.sh * S.pw.gy, b = beamAt(G, gx, gy);
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.strokeStyle = 'rgba(244,201,119,.85)'; c.lineWidth = 1.2; c.setLineDash([3, 4]);
  c.beginPath(); c.moveTo(gx - b[0] * (gy - G.y) / b[1], G.y); c.lineTo(gx + b[0] * 40, gy + b[1] * 40); c.stroke(); c.setLineDash([]);
  const n = [-b[1], b[0]]; c.lineWidth = 2.2; c.strokeStyle = '#F4C977';
  for (const s of [-1, 1]) { const px = gx + b[0] * 6 * s, py = gy + b[1] * 6 * s; c.beginPath(); c.moveTo(px - n[0] * 8, py - n[1] * 8); c.lineTo(px + n[0] * 8, py + n[1] * 8); c.stroke(); }
  const ac = S.pw.ang * Math.PI / 180, ba = Math.atan2(b[0], b[1]); const la = ba + ac; // angle-correct line relative to beam
  c.strokeStyle = '#8CDCC8'; c.lineWidth = 2; c.beginPath(); c.moveTo(gx - Math.sin(la) * 26, gy - Math.cos(la) * 26); c.lineTo(gx + Math.sin(la) * 26, gy + Math.cos(la) * 26); c.stroke();
  c.restore();
}
function stripCanvas(key, w, h) { let s = strips[key]; if (!s || s.width !== w || s.height !== h) { s = document.createElement('canvas'); s.width = w; s.height = h; const x = s.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); strips[key] = s; } return s; }
let pwHist = [];
function drawPW(c, info, rect) {
  const sw = Math.round(rect.w * DPR), shh = Math.round(rect.h * DPR); const sp = stripCanvas('pw', sw, shh), x = sp.getContext('2d');
  const G = info.G, gx = G.x + G.w * S.pw.gx, gy = G.y + G.sh * S.pw.gy, scale = S.pw.scale;
  const base = shh * .62, pxv = (shh * .55) / scale;
  if (!S.frozen) {
    const step = Math.max(1, Math.round(2 * DPR));
    x.drawImage(sp, -step, 0); x.fillStyle = '#000'; x.fillRect(sw - step, 0, step, shh);
    const tt = performance.now() / 1000; const s = dopplerSample(info, gx, gy, tt);
    let disp = 0, has = false;
    if (s && s.hit) { has = true; const cc = Math.cos(S.pw.ang * Math.PI / 180); disp = s.vc / Math.max(.09, cc); }
    pwHist.push({ t: tt, v: has ? disp : null }); pwHist = pwHist.filter(h => tt - h.t < 2.2);
    for (let i = 0; i < step; i++) {
      const X = sw - step + i;
      x.fillStyle = 'rgba(255,255,255,.05)'; for (let k = 0; k < 6; k++) x.fillRect(X, Math.random() * shh, 1, 1);
      if (has) {
        const seg = (a0, a1, al) => { const y0 = base - a0 * pxv, y1 = base - a1 * pxv; x.fillStyle = `rgba(235,240,240,${al})`; x.fillRect(X, Math.min(y0, y1), 1, Math.abs(y1 - y0) + 1); };
        let v = disp; const lo = v * .55;
        if (Math.abs(v) <= scale) { seg(0, lo, .35); seg(lo, v, .9); }
        else { const sg = Math.sign(v); seg(0, sg * scale, .8); const wrap = v - sg * 2 * scale; seg(-sg * scale, wrap, .8); }
      }
    }
    x.fillStyle = 'rgba(140,220,200,.5)'; x.fillRect(0, base, sw, 1);
  }
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.fillStyle = '#000'; c.fillRect(rect.x, rect.y, rect.w, rect.h); c.drawImage(sp, rect.x, rect.y, rect.w, rect.h);
  c.strokeStyle = 'rgba(217,239,232,.35)'; c.strokeRect(rect.x + .5, rect.y + .5, rect.w - 1, rect.h - 1);
  c.fillStyle = '#d9efe8'; c.font = '600 11px Lexend, sans-serif'; c.textAlign = 'right';
  const by = rect.y + base / DPR, pv = pxv / DPR;
  for (const v of [scale, scale / 2, 0, -scale / 2]) { const y = by - v * pv; c.fillText((v > 0 ? '+' : '') + Math.round(v), rect.x + rect.w - 4, y + 4); c.fillRect(rect.x + rect.w - 34, y, 6, 1); }
  c.textAlign = 'left'; c.fillText('cm/s', rect.x + rect.w - 38, rect.y + 12);
  const vals = pwHist.filter(h => h.v != null).map(h => h.v); const pk = vals.length ? Math.max.apply(null, vals.map(Math.abs)) : null;
  c.fillStyle = '#F4C977'; c.fillText(`PW · ${t('angle', 'angle')} ${S.pw.ang}° · ${t('scale', 'scale')} ±${scale}` + (pk != null ? ` · ${t('peak', 'peak')} ≈ ${Math.round(pk)} cm/s` : ` · ${t('gateNo', 'gate not in a vessel')}`), rect.x + 8, rect.y + 14);
  c.restore();
  simTags.add(t('simPW', 'PW spectrum'));
  A.pwPeak = pk;
}
function drawMM(c, info, rect) {
  const sw = Math.round(rect.w * DPR), shh = Math.round(rect.h * DPR); const sp = stripCanvas('mm', sw, shh), x = sp.getContext('2d');
  const G = info.G; let ax, ay, ang, len;
  if (G.type === 'lin') { ax = G.x + G.w * S.mm.x; ay = G.y; ang = 0; len = G.sh; }
  else { const a = (S.mm.x - .5) * 2 * G.half; ax = G.ax + Math.sin(a) * G.r0; ay = G.ay + Math.cos(a) * G.r0; ang = a; len = G.r1 - G.r0; }
  info.mmLine = { ax, ay, ang, len };
  if (!S.frozen && info.items.length) {
    const step = Math.max(1, Math.round(S.mm.speed * DPR));
    x.drawImage(sp, -step, 0);
    if (!lineC) { lineC = document.createElement('canvas'); }
    const LH = Math.round(len * DPR); if (lineC.width !== 1 || lineC.height !== LH) { lineC.width = 1; lineC.height = LH; }
    const lx = lineC.getContext('2d'); lx.setTransform(1, 0, 0, 1, 0, 0); lx.fillStyle = '#000'; lx.fillRect(0, 0, 1, LH);
    lx.rotate(ang); lx.translate(-ax * DPR, -ay * DPR); lx.drawImage(bc, 0, 0);
    x.imageSmoothingEnabled = true; x.drawImage(lineC, 0, 0, 1, LH, sw - step, 0, step, shh);
  }
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.fillStyle = '#000'; c.fillRect(rect.x, rect.y, rect.w, rect.h); c.drawImage(sp, rect.x, rect.y, rect.w, rect.h);
  c.strokeStyle = 'rgba(217,239,232,.35)'; c.strokeRect(rect.x + .5, rect.y + .5, rect.w - 1, rect.h - 1);
  c.fillStyle = '#F4C977'; c.font = '600 11px Lexend, sans-serif'; c.fillText(t('mmLabel2', 'M-mode · time →  (trace from the live B-mode line)'), rect.x + 8, rect.y + 14);
  // cursor line on B-mode
  c.strokeStyle = '#F4C977'; c.lineWidth = 1.4; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + Math.sin(ang) * len, ay + Math.cos(ang) * len); c.stroke(); c.setLineDash([]);
  c.restore();
  simTags.add(t('simMM', 'M-mode display'));
}
let lineC = null;

/* ---------- chrome: ruler, focus, dot, body marker ---------- */
function drawChrome(c, info, P) {
  const G = info.G; const it = info.items[0];
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.strokeStyle = 'rgba(140,220,200,.18)'; c.lineWidth = 1; sectorPath(c, G); c.stroke();
  // orientation dot (preset convention)
  const dotR = D.PRESETS[S.preset].dotRight && !S.phantom;
  { let mx, my; const sg = dotR ? 1 : -1;
    if (G.type === 'lin') { mx = dotR ? G.x + G.w + 10 : G.x - 10; my = G.top + 6; }
    else if (G.type === 'curv') { mx = G.ax + sg * (G.r0 * Math.sin(G.half) + 12); my = G.ay + G.r0 * Math.cos(G.half) - 4; }
    else { mx = G.ax + sg * 18; my = G.ay + 4; }
    c.fillStyle = '#8CDCC8'; c.shadowColor = '#8CDCC8'; c.shadowBlur = 10; c.beginPath(); c.arc(mx, my, 5.5, 0, 7); c.fill(); c.shadowBlur = 0; }
  // grey-scale bar (as on a scanner)
  { const gh = Math.min(110, G.sh * .3), gx = Math.max(6, G.x - 26), gy = G.top + G.sh - gh - 8; const gg = c.createLinearGradient(0, gy, 0, gy + gh); gg.addColorStop(0, '#fff'); gg.addColorStop(1, '#000'); c.fillStyle = gg; c.fillRect(gx, gy, 6, gh); c.strokeStyle = 'rgba(217,239,232,.4)'; c.strokeRect(gx - .5, gy - .5, 7, gh + 1); }
  // depth ruler (cm)
  const rx = G.x + G.w + 14; let depthCm = null, approx = true;
  if (it) {
    approx = it.approx;
    const p0 = it.T.transformPoint(new DOMPoint(it.mw / 2, it.y0));
    const p1 = it.T.transformPoint(new DOMPoint(it.mw / 2, it.y0 + it.pxcmM));
    const pxcm = Math.abs(p1.y - p0.y) || 1;
    depthCm = (G.top + G.sh - p0.y) / pxcm;
    c.strokeStyle = 'rgba(217,239,232,.6)'; c.fillStyle = 'rgba(217,239,232,.85)'; c.font = '600 10px Lexend, sans-serif'; c.textAlign = 'left';
    c.beginPath(); c.moveTo(rx, G.top); c.lineTo(rx, G.top + G.sh); c.stroke();
    const stepCm = pxcm < 9 ? 5 : 1;
    for (let k = 0; k <= Math.ceil(depthCm) + 1; k += stepCm) { const y = p0.y + k * pxcm; if (y < G.top - 1 || y > G.top + G.sh + 1) continue; const major = k % 5 === 0; c.beginPath(); c.moveTo(rx, y); c.lineTo(rx + (major ? 9 : 5), y); c.stroke(); if (major) c.fillText(String(k), rx + 11, y + 3.5); }
    // focus marker
    const fy = G.top + S.focus * G.sh; c.fillStyle = '#F4C977'; c.beginPath(); c.moveTo(rx - 2, fy); c.lineTo(rx - 10, fy - 5); c.lineTo(rx - 10, fy + 5); c.closePath(); c.fill();
  }
  // body marker pictogram
  if (S.bmark && S.pos && !S.phantom && !S.quizShow) drawBodyMarker(c, G.x + 6, G.top + G.sh - 64);
  c.restore();
  return { depthCm, approx };
}
function drawBodyMarker(c, x, y) {
  c.save(); c.translate(x, y); c.globalAlpha = .9;
  c.strokeStyle = 'rgba(217,239,232,.8)'; c.lineWidth = 1.2; c.fillStyle = 'rgba(0,24,52,.5)';
  c.beginPath(); c.roundRect ? c.roundRect(0, 0, 44, 58, 6) : c.rect(0, 0, 44, 58); c.fill();
  c.beginPath(); c.arc(22, 8, 5, 0, 7); c.stroke(); c.beginPath(); c.moveTo(13, 15); c.lineTo(31, 15); c.lineTo(33, 48); c.lineTo(11, 48); c.closePath(); c.stroke();
  c.font = '600 7px Lexend, sans-serif'; c.fillStyle = 'rgba(217,239,232,.75)'; c.fillText(S.side === 'front' ? 'F' : 'B', 37, 55);
  const px = 3 + (S.pos.x - 60) / 280 * 38, py = 2 + (S.pos.y - 20) / 560 * 54; const th = S.theta * Math.PI / 180;
  c.strokeStyle = '#F4C977'; c.lineWidth = 3; c.beginPath(); c.moveTo(px - Math.sin(th) * 6, py + Math.cos(th) * 6); c.lineTo(px + Math.sin(th) * 6, py - Math.cos(th) * 6); c.stroke();
  c.fillStyle = '#FF8E7E'; c.beginPath(); c.arc(px + Math.sin(th) * 6, py - Math.cos(th) * 6, 2.2, 0, 7); c.fill();
  c.restore();
}

/* ---------- calipers & annotations ---------- */
function paneByKey(k) { return panes[k]; }
function mediaToScreen(pn, p) { const it = pn.items[0]; const q = it.T.transformPoint(new DOMPoint(p.x, p.y)); return [q.x, q.y]; }
function measure(pn, a, b) {
  const it = pn.items[0]; const cal = it.cal;
  if (cal) { const dx = (b.x - a.x) / cal.x, dy = (b.y - a.y) / cal.y; return { cm: Math.hypot(dx, dy), approx: false }; }
  const dx = b.x - a.x, dy = b.y - a.y; return { cm: Math.hypot(dx, dy) / it.pxcmM, approx: true };
}
function drawMeas(c) {
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.font = '600 12px Lexend, sans-serif';
  S.meas.forEach((m, i) => {
    const pn = panes[m.pane]; if (!pn || !pn.items[0] || pn.items[0].id !== m.id) return;
    const [ax, ay] = mediaToScreen(pn, m.a); const pts = [[ax, ay]]; if (m.b) pts.push(mediaToScreen(pn, m.b));
    c.strokeStyle = '#F4C977'; c.fillStyle = '#F4C977'; c.lineWidth = 1.6;
    for (const [x, y] of pts) { c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x + 6, y); c.moveTo(x, y - 6); c.lineTo(x, y + 6); c.stroke(); }
    if (m.b) { const [bx2, by2] = pts[1]; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx2, by2); c.stroke(); c.setLineDash([]);
      const r = measure(pn, m.a, m.b); m.cm = r.cm; m.approx = r.approx;
      const lab = (m.tag ? m.tag + ' ' : 'D' + (i + 1) + ' ') + (r.approx ? '≈' : '') + r.cm.toFixed(2) + ' cm';
      const tx = (ax + bx2) / 2 + 8, ty = (ay + by2) / 2 - 8; c.fillStyle = 'rgba(0,24,52,.85)'; const w = c.measureText(lab).width + 10; c.fillRect(tx - 4, ty - 13, w, 18); c.fillStyle = '#F4C977'; c.fillText(lab, tx + 1, ty); }
  });
  S.annots.forEach(n => { const pn = panes[n.pane]; if (!pn || !pn.items[0] || pn.items[0].id !== n.id) return; const [x, y] = mediaToScreen(pn, n); c.fillStyle = '#FF8E7E'; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); c.font = '600 13px Lexend, sans-serif'; const w = c.measureText(n.text).width + 10; c.fillStyle = 'rgba(0,24,52,.85)'; c.fillRect(x + 6, y - 20, w, 19); c.fillStyle = '#fff'; c.fillText(n.text, x + 11, y - 6); });
  c.restore();
}

/* ---------- main loop ---------- */
let annKey = '';
function layoutRects() {
  const full = { x: 0, y: 0, w: W, h: H };
  if (S.dual) return { L: { x: 0, y: 0, w: W / 2, h: H }, R: { x: W / 2, y: 0, w: W / 2, h: H } };
  if (S.imode === 'M' || S.imode === 'PW') { const bh = Math.round(H * (A.isPhone() ? .58 : .6)); return { main: { x: 0, y: 0, w: W, h: bh }, strip: { x: 8, y: bh + 2, w: W - 16, h: H - bh - 8 } }; }
  return { main: full };
}
function frame(ts) {
  requestAnimationFrame(frame);
  if (ts - lastT < 30) return; // ~30 fps
  if (W < 80 || H < 80 || S.pageMode) return; // screen hidden (Progress / Credits pages)
  const dt = ts - lastT; lastT = ts; frameNo++;
  if (document.hidden || !W) return;
  // animate pressure toward target (C key)
  if (S.pressTarget != null) { const d = S.pressTarget - S.press; if (Math.abs(d) < .02) { S.press = S.pressTarget; S.pressTarget = null; } else S.press += d * .25; A.syncFine && A.syncFine(); if (frameNo % 3 === 0) A.update(); }
  simTags = new Set(); drawnIds.clear();
  bx.setTransform(1, 0, 0, 1, 0, 0); bx.fillStyle = '#000'; bx.fillRect(0, 0, bc.width, bc.height);
  const R = layoutRects(); for (const k in panes) delete panes[k];
  if (S.dual) {
    const L = S.dual.left, Rt = S.dual.right || mainSpec();
    panes.L = drawBmode(bx, R.L, L, 'L'); panes.R = drawBmode(bx, R.R, Rt, 'R');
  } else panes.main = drawBmode(bx, R.main, mainSpec(), 'main');
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(bc, 0, 0);
  let chrome = null;
  for (const k in panes) {
    const pn = panes[k]; if (!pn.items.length) { chrome = chrome || { depthCm: null }; continue; }
    if ((S.imode === 'CD' || S.imode === 'PD') && !S.dual) drawColour(cx, pn, S.imode === 'PD');
    if (S.imode === 'PW' && !S.dual) { drawGate(cx, pn); drawPW(cx, pn, R.strip); }
    if (S.imode === 'M' && !S.dual) drawMM(cx, pn, R.strip);
    const ch = drawChrome(cx, pn, pn.P); if (k === 'main' || k === 'R') chrome = ch;
    if (S.dual) { cx.save(); cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.fillStyle = '#8CDCC8'; cx.font = '600 12px Lexend, sans-serif'; cx.fillText(k === 'L' ? (S.dual.labelL || 'A') : (S.dual.labelR || 'B'), pn.rect.x + 10, pn.rect.y + pn.rect.h - 10); cx.restore(); }
  }
  if (S.dual) { cx.save(); cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.fillStyle = 'rgba(140,220,200,.35)'; cx.fillRect(W / 2 - 1, 8, 2, H - 16); cx.restore(); }
  if ((S.imode === 'M' || S.imode === 'PW') && !S.dual && !panes.main.items.length) { cx.save(); cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.fillStyle = '#000'; const r = R.strip; cx.fillRect(r.x, r.y, r.w, r.h); cx.restore(); }
  drawMeas(cx);
  // pause videos not drawn
  for (const id in MP) { const r = MP[id]; if (!r.vid) continue; const used = drawnIds.has(id); if (!used && !r.vid.paused) r.vid.pause(); else if (used && r.vid.paused && !S.frozen && !r.scrubbing && !r.cineHold) { const p = r.vid.play(); if (p && p.catch) p.catch(() => {}); } }
  // OSD every ~5 frames
  if (frameNo % 5 === 0) osd(chrome);
  annSync();
}
function osd(ch) {
  const P = D.PRESETS[S.preset], pn = panes.main || panes.R;
  const V = pn && pn.P.v ? D.V[pn.P.v] : null;
  const modeTxt = { B: 'B-mode', M: 'B + M-mode', CD: 'Colour Doppler', PD: 'Power Doppler', PW: 'Duplex PW' }[S.imode];
  const pr = S.phantom ? 'linear' : S.probe, fMHz = { linear: 10, curvilinear: 3.5, phased: 2.5 }[pr];
  const freq = ({ linear: 'L12-5', curvilinear: 'C5-2', phased: 'P4-1' }[pr]) + ' · ' + (S.harm ? 'THI ' + (fMHz * 2).toFixed(fMHz * 2 % 1 ? 1 : 0) : fMHz.toFixed(fMHz % 1 ? 1 : 0)) + ' MHz';
  $('#osdTL').innerHTML = `<b>${esc(S.phantom ? 'Doppler phantom' : P.name)}</b> · ${esc(freq)}<br>${esc(modeTxt)}${S.harm ? ' · THI' : ''}${V && !S.phantom ? '<br>' + esc(V.short) : ''}`;
  const dcm = ch && ch.depthCm != null ? (ch.approx ? '≈' : '') + ch.depthCm.toFixed(1) + ' cm' : '—';
  // frame rate limited by the speed of sound: FR = c / (2 · depth · lines); colour needs an ensemble of pulses per line
  const dch = ch && ch.depthCm ? ch.depthCm : A.depthCm(S.depth), lines = pr === 'linear' ? 128 : pr === 'phased' ? 96 : 128;
  let fr = Math.round(clamp(154000 / (2 * dch * lines * (S.harm ? 1.6 : 1)) / (S.imode === 'CD' || S.imode === 'PD' ? 3.2 : 1) / (S.dual ? 1 : 1), 6, 60));
  const fcm = S.focus * dch, MI = clamp((pr === 'linear' ? 1.2 : pr === 'phased' ? 1.3 : 1.25) - .025 * fcm - (S.imode === 'PW' ? -.1 : 0), .4, 1.4), TIs = S.imode === 'PW' ? (pr === 'linear' ? .9 : 1.2) : S.imode === 'CD' || S.imode === 'PD' ? .5 : (pr === 'linear' ? .3 : .2);
  fpsShown = fr;
  $('#osdTR').innerHTML = `Depth <b>${dcm}</b><br>Gain <b>${S.gain}%</b> · DR <b>${S.dr}</b><br>FR <b>${fr}</b> · MI <b>${MI.toFixed(1)}</b> · TIs <b>${TIs.toFixed(1)}</b> <span class="sim-s">sim</span>` + (S.wz > 1.01 ? `<br>Zoom <b>×${S.wz.toFixed(1)}</b>` : '');
  A.scr = { depthCm: ch && ch.depthCm, approx: ch && ch.approx, fr };
  const tags = Array.from(simTags);
  const st = $('#simTag'); const txt = tags.length ? 'SIMULATED · ' + tags.join(' · ') : (pn && pn.items[0] && pn.items[0].id === '__phantom' ? 'SIMULATED · phantom' : '');
  if (S.phantom && !/phantom/.test(txt)) st.textContent = 'SIMULATED · phantom' + (tags.length ? ' · ' + tags.join(' · ') : ''); else st.textContent = txt;
  if (pn && pn.noFlow && (S.imode === 'CD' || S.imode === 'PD' || S.imode === 'PW')) st.textContent += ' · ' + t('noFlowSrc', 'no vessel map for this image: use the phantom or a REAL Doppler image');
}
/* model-derived anatomy labels: positions come from the structure map of the rendered slice, so they are exact for every pose */
let mlT = 0;
function modelLabels(pn) {
  const box = document.getElementById('mLabs'); if (!box) return; const tnow = now(); if (tnow - mlT < 180) return; mlT = tnow;
  const G = pn.G, spots = A.vol.labelSpots(), zc = [G.x + G.w * S.wzc[0], G.y + G.sh * S.wzc[1]];
  const placed = []; let h = `<div class="mltag">${esc(t('labModel', 'LABELS · SIMULATED MODEL (from the slice)'))}</div>`;
  const cnt = {}; spots.sort((a, b) => b.n - a.n).filter(o => { cnt[o.name] = (cnt[o.name] || 0) + 1; return cnt[o.name] <= (/^rib/.test(o.name) ? 2 : 1); }).slice(0, 9).forEach(o => { const p = A.vol.toScreen(o.u, o.fd); if (!p) return; const x = zc[0] + (p.x - zc[0]) * S.wz, y = zc[1] + (p.y - zc[1]) * S.wz; if (x < G.x || x > G.x + G.w || y < G.top || y > G.top + G.sh) return;
    const hit = (xx, yy, left) => placed.some(q => Math.abs(yy - q.y) < 16 && (left ? (xx - 140 < q.x2 && xx > q.x1) : (xx < q.x2 && xx + 140 > q.x1)));
    let left = false; if (hit(x, y, false)) left = !hit(x, y, true) || x > G.x + G.w * .6;
    placed.push({ x1: left ? x - 140 : x, x2: left ? x : x + 140, y });
    h += `<div class="mlab${left ? ' l' : ''}" data-lab="${o.lab}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px"><i></i><span>${esc(o.name)}</span></div>`; });
  box.innerHTML = h; box.style.clipPath = `inset(${G.top}px ${W - G.x - G.w}px ${H - G.top - G.sh}px ${G.x}px)`;
  A.lastModelLabels = Array.from(new Set(spots.map(o => o.name)));
}
/* deck annotation overlay follows the image transform */
function annSync() {
  const host = $('#annLayer'); const pn = panes.main;
  let key = '', html = '';
  const show = S.labels && pn && pn.items.length && pn.items[0].a > .6 && !S.dual && (!S.E || S.E.probe !== 'wrong' || S.quizShow);
  const m = show ? D.M[pn.items[0].id] : null;
  if (m && m.ann && ANN[m.ann] && ANN[m.ann].ann && (!S.quizShow || !S.quizShow.noLabels)) { key = m.ann; html = ANN[m.ann].ann; }
  const modelLab = !key && S.labels && pn && pn.vol && pn.volOk && (A.volW || 0) < .5 && !S.dual && !(S.quizShow && (S.quizShow.noLabels || (S.mode === 'quiz'))) && (!S.E || S.E.probe !== 'wrong');
  $('#screen').classList.toggle('mlabon', !!modelLab);
  if (modelLab) { if (annKey !== '__model') { annKey = '__model'; host.innerHTML = '<div class="mlabs" id="mLabs"></div>'; host.style.clipPath = ''; } modelLabels(pn); return; }
  if (key !== annKey) { annKey = key; host.innerHTML = key ? `<div class="ann-layer" id="annBox">${html}</div>` : ''; host.style.clipPath = ''; }
  if (!key) return;
  const it = pn.items[0], box = host.firstChild; if (!box) return;
  const [mw, mh] = [it.mw, it.mh]; const sx = (m.type === 'split' ? 1 : 1);
  box.style.width = mw + 'px'; box.style.height = mh + 'px';
  const T = it.T; box.style.transform = `matrix(${T.a},${T.b},${T.c},${T.d},${T.e},${T.f})`;
  box.classList.toggle('mir', !!it.mirror);
  if (m.type === 'split') { box.style.width = (mw * 2) + 'px'; box.style.transform += ` translateX(${-mw * smooth(.35, .78, S.press)}px)`; box.style.clipPath = ''; }
  const G = pn.G; host.style.clipPath = `inset(${G.top}px ${W - G.x - G.w}px ${H - G.top - G.sh}px ${G.x}px)`;
}
requestAnimationFrame(frame);

/* ---------- interaction on the screen ---------- */
function paneAt(x, y) { for (const k in panes) { const p = panes[k]; if (p.items.length && A.inSector(p.G, x, y)) return k; } for (const k in panes) { const r = panes[k].rect; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return k; } return null; }
function toMedia(k, x, y) { const it = panes[k].items[0]; const p = it.T.inverse().transformPoint(new DOMPoint(x, y)); return { x: p.x, y: p.y }; }
let drag = null;
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const k = paneAt(x, y); if (!k) return;
  const pn = panes[k]; const G = pn.G; try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  if (S.tool === 'cal' && pn.items.length) {
    if (k === 'main' && !S.frozen) A.setFrozen(true);
    // grab an existing endpoint?
    for (const m of S.meas) { if (m.pane !== k || m.id !== pn.items[0].id) continue; for (const end of ['a', 'b']) { if (!m[end]) continue; const [sx, sy] = mediaToScreen(pn, m[end]); if (Math.hypot(sx - x, sy - y) < 14) { drag = { kind: 'cal', m, end, k }; return; } } }
    const last = S.meas[S.meas.length - 1];
    const p = toMedia(k, x, y);
    if (last && !last.b && last.pane === k) { last.b = p; drag = { kind: 'cal', m: last, end: 'b', k }; setTimeout(() => { A.onMeasure && A.onMeasure(last); }, 60); }
    else { const m = { pane: k, id: pn.items[0].id, a: p, b: null, tag: A.calTag ? A.calTag() : null }; S.meas.push(m); }
    A.update(); return;
  }
  if (S.tool === 'annot' && pn.items.length) { const p = toMedia(k, x, y); const inp = $('#annInput'); inp.hidden = false; inp.value = ''; inp.style.left = Math.min(x, W - 160) + 'px'; inp.style.top = Math.max(0, y - 34) + 'px'; e.preventDefault(); setTimeout(() => inp.focus(), 30); inp.onkeydown = ev => { if (ev.key === 'Enter') { if (inp.value.trim()) { S.annots.push({ pane: k, id: pn.items[0].id, x: p.x, y: p.y, text: inp.value.trim() }); A.modeEvent && A.modeEvent('annot'); A.progress && A.progress.skill('annot'); } inp.hidden = true; A.update(); } else if (ev.key === 'Escape') inp.hidden = true; ev.stopPropagation(); }; return; }
  if (S.tool === 'zoom') { S.wzc = [clamp((x - G.x) / G.w, .1, .9), clamp((y - G.top) / G.sh, .1, .9)]; if (S.wz < 1.3) S.wz = 1.6; A.update(); return; }
  if (S.imode === 'M') { drag = { kind: 'mm', k }; S.mm.x = clamp((x - G.x) / G.w, .02, .98); return; }
  if (S.imode === 'PW') { drag = { kind: 'pw', k }; S.pw.gx = clamp((x - G.x) / G.w, .02, .98); S.pw.gy = clamp((y - G.top) / G.sh, .02, .98); A.update(); return; }
  if (S.imode === 'CD' || S.imode === 'PD') { const b = colourBoxRect(G); const corner = Math.hypot(x - (b.x + b.w), y - (b.y + b.h)) < 18; drag = { kind: corner ? 'cdr' : 'cd', k, ox: x, oy: y, b0: Object.assign({}, S.cd) }; if (!corner) { S.cd.x = clamp((x - G.x) / G.w, .1, .9); S.cd.y = clamp((y - G.top) / G.sh, .1, .9); } A.update(); return; }
});
cv.addEventListener('pointermove', e => {
  if (!drag) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const pn = panes[drag.k]; if (!pn) return; const G = pn.G;
  if (drag.kind === 'cal') { drag.m[drag.end] = toMedia(drag.k, x, y); }
  else if (drag.kind === 'mm') S.mm.x = clamp((x - G.x) / G.w, .02, .98);
  else if (drag.kind === 'pw') { S.pw.gx = clamp((x - G.x) / G.w, .02, .98); S.pw.gy = clamp((y - G.top) / G.sh, .02, .98); }
  else if (drag.kind === 'cd') { S.cd.x = clamp((x - G.x) / G.w, .1, .9); S.cd.y = clamp((y - G.top) / G.sh, .1, .9); }
  else if (drag.kind === 'cdr') { S.cd.w = clamp(drag.b0.w + (x - drag.ox) / G.w * 2, .15, .9); S.cd.h = clamp(drag.b0.h + (y - drag.oy) / G.sh * 2, .12, .9); }
});
const endD = () => { if (drag) { drag = null; A.update(); A.modeEvent && A.modeEvent('screen'); } };
cv.addEventListener('pointerup', endD); cv.addEventListener('pointercancel', endD);

/* ---------- freeze / cine ---------- */
function setFrozen(f) {
  S.frozen = f; frozenClock = f ? performance.now() : null; S.cine = 0;
  for (const id in MP) { const r = MP[id]; if (!r.vid) continue; if (f) { r.vid.pause(); r.frozenT = r.vid.currentTime; } else { r.cineHold = false; const p = r.vid.play(); if (p && p.catch) p.catch(() => {}); } }
  $('#frozenTag').classList.toggle('on', f);
  A.update(); A.modeEvent && A.modeEvent('freeze');
}
function cine(off) { // seconds, ≤ 0
  if (!S.frozen) setFrozen(true);
  S.cine = clamp(off, -3, 0);
  for (const id in MP) { const r = MP[id]; if (!r.vid || !drawnIds.has(id) || r.frozenT == null) continue; const d = r.vid.duration || 1; let tt = r.frozenT + S.cine; tt = ((tt % d) + d) % d; r.vid.currentTime = tt; r.cineHold = true; }
  A.modeEvent && A.modeEvent('cine'); A.progress && A.progress.skill('cine');
}
A.setFrozen = setFrozen; A.cine = cine;
A.hasClip = () => { const pn = panes.main; return !!(pn && pn.items[0] && MP[pn.items[0].id] && MP[pn.items[0].id].vid); };

/* ---------- dual ---------- */
A.dualToggle = function (opts) {
  if (S.dual) { S.dual = null; A.update(); return; }
  const cur = mainSpec();
  if (opts && opts.left) { S.dual = { left: opts.left, right: opts.right || null, labelL: opts.labelL, labelR: opts.labelR }; A.update(); return; }
  const left = JSON.parse(JSON.stringify(cur)); left.pressK = 0; left.near = null; left.vol = false; left.noTag = true;
  const m0 = cur.items[0] && D.M[cur.items[0].id]; const isComp = m0 && (/pair|split/.test(m0.type) || m0.press);
  if (m0 && m0.press) { left.posterOnly = true; left.scrub = null; }
  S.dual = { left, right: null, labelL: isComp ? t('noPress', 'A · no pressure') : t('dualL', 'A · reference'), labelR: isComp ? t('withPress', 'B · live (press)') : t('dualR', 'B · live') };
  if (S.imode !== 'B') S.imode = 'B';
  A.update(); A.progress && A.progress.skill('dual');
};

/* ---------- save image / clip ---------- */
const shots = A.shots = [];
function snapshot(w) { const sc = w / W; const c = document.createElement('canvas'); c.width = Math.round(W * sc); c.height = Math.round(H * sc); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, 0, 0, c.width, c.height);
  x.fillStyle = 'rgba(140,220,200,.9)'; x.font = `600 ${Math.round(13 * sc * 1.4)}px Lexend, sans-serif`; x.fillText('POCUS SIMULATOR — not for clinical use', 10, c.height - 10); return c; }
function meta() { const pn = panes.main || panes.R; const id = pn && pn.items[0] ? pn.items[0].id : null; const m = id ? D.M[id] : null; const cr = m && D.CR[m.cr];
  return { id, title: m ? m.title : 'No image', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }), credit: cr ? cr.t + ' (' + cr.l + ')' : '', meas: S.meas.filter(x => x.b && x.cm).map((x, i) => (x.tag || 'D' + (i + 1)) + ' ' + (x.approx ? '≈' : '') + x.cm.toFixed(2) + ' cm') }; }
A.saveFrame = function () {
  shots.unshift({ kind: 'img', c: snapshot(Math.min(960, W)), meta: meta() }); S.saved++;
  A.renderGallery(); A.toast(t('savedT', 'Saved to the gallery') + ' (' + shots.length + ')'); A.update(); A.modeEvent && A.modeEvent('save'); A.progress && A.progress.skill('save');
};
A.saveClip = function () {
  const secs = 3; let rec = null;
  try {
    if (!window.MediaRecorder || !cv.captureStream) throw new Error('no recorder');
    const stream = cv.captureStream(30);
    const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
    const mt = types.find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x)) || '';
    rec = new MediaRecorder(stream, mt ? { mimeType: mt } : undefined);
    const chunks = []; rec.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
    rec.onstop = () => { const blob = new Blob(chunks, { type: rec.mimeType || 'video/webm' }); if (!blob.size) { flipbook(secs); return; } const url = URL.createObjectURL(blob); shots.unshift({ kind: 'clip', url, c: snapshot(320), meta: meta(), ext: /mp4/.test(blob.type) ? 'mp4' : 'webm' }); S.clips++; A.renderGallery(); A.toast(t('clipSaved', 'Clip saved to the gallery')); A.modeEvent && A.modeEvent('clip'); A.progress && A.progress.skill('clip'); };
    rec.start(); A.toast(t('recording', 'Recording 3 s clip…')); setTimeout(() => { try { rec.stop(); } catch (e) {} }, secs * 1000);
  } catch (e) { flipbook(secs); }
};
function flipbook(secs) { // fallback when the canvas cannot be captured (e.g. file:// security)
  const frames = []; const n = secs * 8; let i = 0; A.toast(t('recordingFb', 'Recording 3 s clip (frame sequence)…'));
  const iv = setInterval(() => { frames.push(snapshot(Math.min(640, W))); if (++i >= n) { clearInterval(iv); shots.unshift({ kind: 'flip', frames, c: frames[0], meta: meta() }); S.clips++; A.renderGallery(); A.toast(t('clipSaved', 'Clip saved to the gallery')); A.modeEvent && A.modeEvent('clip'); A.progress && A.progress.skill('clip'); } }, 125);
}
A.canExport = function (c) { try { c.toDataURL('image/png'); return true; } catch (e) { return false; } };
A.resetStrips = () => { strips.mm = null; strips.pw = null; pwHist = []; };
A.staticSpec = (id, v, probe, extra) => Object.assign({ items: [{ id, a: 1, mirror: false }], v, q: 1, blur: 0, ds: 1, wz: 1, panPx: 0, rock: 0, rib: false, ribStripes: false, gas: 0, near: null, probe: probe || 'curvilinear', mode: 'static', pressK: 0 }, extra || {});
A.gateVessel = function () { const pn = panes.main; if (!pn || !pn.items.length) return null; const G = pn.G; const s = dopplerSample(pn, G.x + G.w * S.pw.gx, G.y + G.sh * S.pw.gy, performance.now() / 1000); return s && s.hit ? s.vs.k : null; };
A.boxHits = function () { const pn = panes.main; if (!pn || !pn.items.length) return {}; const G = pn.G, b = colourBoxRect(G), out = {}; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const s = dopplerSample(pn, b.x + b.w * i / 8, b.y + b.h * j / 8, 1); if (s && s.hit) out[s.vs.k] = 1; } return out; };
A.PH = PH; A.mainSpec = mainSpec; A.MP = MP;
A.screenSize = () => [W, H];
/* place the PW gate / colour box on a phantom vessel (media px → screen fractions) */
A.placeOnVessel = function (k, moveBox) {
  const pn = panes.main; if (!pn || !pn.items.length || pn.items[0].id !== '__phantom' || !pn.G) return false;
  const vs = PH.ves.find(v => v.k === (k || 'artery')); const T = pn.items[0].T, G = pn.G;
  const mx = (vs.x0 + vs.x1) / 2, my = (vs.y0 + vs.y1) / 2; const p = T.transformPoint(new DOMPoint(mx, my));
  S.pw.gx = clamp((p.x - G.x) / G.w, .05, .95); S.pw.gy = clamp((p.y - G.y) / G.sh, .05, .95);
  if (moveBox) { S.cd.x = clamp(S.pw.gx, .3, .7); S.cd.y = clamp(S.pw.gy, .25, .75); } return true;
};
})();
