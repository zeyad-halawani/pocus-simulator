/* Automated probe-movement tests for the volumetric model.
   Run in the browser console (or headless via tests/run_movement_tests.py) after the simulator has loaded:
     await POCUS_TESTS.run()
   Each test sets a probe pose, waits for frames, and asserts an anatomical change measured on the
   rendered slice (label positions from the model) and on displayed pixels. Results: [{name, pass, detail}]. */
(function(){
'use strict';
const A = window.APP, S = A.S;
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = async (ms) => { A.update(); await wait(ms || 350); };
async function at(v, h, f) { A.jumpTo(v, h, { instant: true, drillTest: true }); S.blendReal = false; S.labels = false; if (f) f(); A.syncFine && A.syncFine(); A.drawProbe(); await frame(450); }
const st = id => A.vol.stats(id);
const fx = (n, d) => (n == null || isNaN(n)) ? String(n) : n.toFixed(d == null ? 2 : d);
/* displayed-pixel probe: mean luminance of the ultrasound canvas inside a box (fractions of the image rect) */
function pix(x0, x1, y0, y1) { const c = document.getElementById('cv'), g = c.getContext('2d'); const G = A.vol.R.G; if (!G) return NaN;
  const X0 = Math.round(G.x + G.w * x0), Y0 = Math.round(G.y + G.h * y0), W = Math.max(1, Math.round(G.w * (x1 - x0))), H = Math.max(1, Math.round(G.h * (y1 - y0)));
  const d = g.getImageData(X0, Y0, W, H).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3; }
const T = [];
const test = (name, fn) => T.push({ name, fn });

test('Slide (transverse aorta): 2 cm slide toward the patient’s left moves the aorta across the image', async () => {
  await at('aorta', 'aorta', () => { S.press = .6; }); const a = st(8);
  S.pos = { x: S.pos.x + 10, y: S.pos.y }; await frame(); const b = st(8);
  S.pos = { x: S.pos.x - 20, y: S.pos.y }; await frame(); const c = st(8);
  const d1 = b.u - a.u, d2 = c.u - a.u;
  return { pass: a.n > 30 && b.n > 30 && c.n > 30 && Math.abs(d1) > .08 && Math.abs(d2) > .08 && Math.sign(d1) === -Math.sign(d2), detail: `aorta u: centre ${fx(a.u)}, +2 cm ${fx(b.u)}, −2 cm ${fx(c.u)} (normalised image width −1…1)` };
});
test('Slide (bladder): 4 cm toward the head leaves the bladder', async () => {
  await at('bladder', 'bladder'); const a = st(19); S.pos = { x: S.pos.x, y: S.pos.y - 20 }; await frame(); const b = st(19);
  return { pass: a.n > 300 && b.n < a.n * .35, detail: `bladder samples ${a.n} → ${b.n}` };
});
test('Fan (right kidney): fanning 25° sweeps out of the kidney', async () => {
  await at('rkid', 'rkid'); const a = st(5); S.tilt = 25; await frame(); const b = st(5); S.tilt = -25; await frame(); const c = st(5);
  return { pass: a.n > 300 && Math.min(b.n, c.n) < a.n * .6, detail: `kidney samples: neutral ${a.n}, fan +25° ${b.n}, fan −25° ${c.n}` };
});
test('Rotation (aorta): transverse = short axis (narrow), rotate 90° = long axis (long tube)', async () => {
  await at('aorta', 'aorta', () => { S.press = .6; }); const a = st(8);
  await at('aortaS', 'aorta', () => { S.press = .6; }); const b = st(8);
  return { pass: a.n > 30 && b.n > 30 && b.uSpan > a.uSpan * 2.5, detail: `aorta lateral extent: transverse ${fx(a.uSpan)}, sagittal ${fx(b.uSpan)}` };
});
test('Rotation (heart): PLAX → PSAX turns the elongated LV into a round short-axis', async () => {
  const ratio = async () => { let s = 0, n = 0, last = null; for (let i = 0; i < 6; i++) { await wait(150); const x = st(14); if (x.n) { s += x.uSpan / Math.max(.01, x.dSpan / A.vol.R.depth * 2); n++; last = x; } } return [n ? s / n : 0, last || { n: 0 }]; }; // averaged over the cardiac cycle
  await at('plax', 'parasternal'); const [ra, a] = await ratio(); await at('psax', 'parasternal'); const [rb, b] = await ratio();
  return { pass: a.n > 300 && b.n > 300 && ra > rb * 1.15, detail: `LV extent ratio (lateral/axial, normalised, mean of 6 frames): PLAX ${fx(ra)}, PSAX ${fx(rb)}` };
});
test('Rock (heart, PLAX): rocking ±15° shifts the LV in-plane in opposite directions', async () => {
  await at('plax', 'parasternal'); const a = st(14); S.rock = 15; await frame(); const b = st(14); S.rock = -15; await frame(); const c = st(14);
  const d1 = b.u - a.u, d2 = c.u - a.u;
  return { pass: Math.abs(d1) > .05 && Math.abs(d2) > .05 && Math.sign(d1) === -Math.sign(d2), detail: `LV u: 0° ${fx(a.u)}, +15° ${fx(b.u)}, −15° ${fx(c.u)}` };
});
test('Compression (groin): the CFV collapses, the CFA stays open', async () => {
  await at('cfv', 'cfvR'); const v0 = st(22), a0 = st(21); const p0 = pix(.25, .75, .35, .85);
  S.press = .95; S.pressTarget = null; await frame(600); const v1 = st(22), a1 = st(21); const p1 = pix(.25, .75, .35, .85);
  return { pass: v0.n > 200 && v1.n < v0.n * .3 && a1.n > a0.n * .6, detail: `CFV ${v0.n} → ${v1.n}; CFA ${a0.n} → ${a1.n}; displayed mean luminance ${fx(p0, 1)} → ${fx(p1, 1)}` };
});
test('Compression (popliteal): the vein collapses, the artery stays open', async () => {
  await at('pop', 'popR'); const v0 = st(26), a0 = st(25); S.press = .95; S.pressTarget = null; await frame(600); const v1 = st(26), a1 = st(25);
  return { pass: v0.n > 100 && v1.n < v0.n * .3 && a1.n > a0.n * .6, detail: `pop. vein ${v0.n} → ${v1.n}; pop. artery ${a0.n} → ${a1.n}` };
});
test('Respiration (IVC long axis): diameter varies over the breathing cycle', async () => {
  await at('ivc', 'subx'); let mn = 1e9, mx = 0; for (let i = 0; i < 12; i++) { await wait(420); const s = st(9); if (s.n) { const d = s.n / Math.max(1, s.uSpan); mn = Math.min(mn, d); mx = Math.max(mx, d); } }
  return { pass: mx > mn * 1.15, detail: `IVC samples per unit length: min ${fx(mn, 0)}, max ${fx(mx, 0)} (ratio ${fx(mx / mn)})` };
});
test('Rib shadow: on a rib the far field goes dark; in the intercostal space it is clear', async () => {
  await at('plax', 'parasternal'); const a = A.vol.meanVal(-.3, .3, 4, 12), pa = pix(.4, .6, .4, .8);
  const y0 = S.pos.y; let best = null; for (const dy of [-9, -8, -7, -6, -5, -4, 4, 5, 6, 7, 8, 9]) { S.pos = { x: S.pos.x, y: y0 + dy }; await frame(300); const m = A.vol.meanVal(-.3, .3, 4, 12); if (!best || m < best.m) best = { m, dy, p: pix(.4, .6, .4, .8), rib: st(11).n }; }
  return { pass: best.rib > 20 && best.m < a * .5, detail: `far-field echo (model) ${fx(a, 3)} → ${fx(best.m, 3)} on rib (Δy ${best.dy / 5} cm, rib samples ${best.rib}); displayed luminance ${fx(pa, 1)} → ${fx(best.p, 1)}` };
});
test('Lung: pleural line with A-line reverberations below it', async () => {
  await at('lungAnt', 'lungAntR'); const s = st(12); const pd = s.dmin;
  // look for the first A-line between the intercostal columns: brighter band near 2x the pleural depth than at 1.5x
  let best = 0, bu = 0; for (let u = -.9; u <= .7; u += .1) { const a2 = A.vol.meanVal(u, u + .2, 2 * pd - .2, 2 * pd + .2), a15 = A.vol.meanVal(u, u + .2, 1.5 * pd - .15, 1.5 * pd + .15); if (a15 > 0 && a2 / a15 > best) { best = a2 / a15; bu = u; } }
  return { pass: s.n > 500 && pd < 2.5 && best > 1.3, detail: `lung-air samples ${s.n}, pleural line at ${fx(pd)} cm; A-line band at ${fx(2 * pd)} cm is ${fx(best)}× brighter than the gap above it` };
});
test('Off-window: 8 cm away from the window the target disappears and quality drops', async () => {
  await at('a4c', 'apical'); const a = st(14), qa = A.poseQuality().q; S.pos = { x: S.pos.x + 40, y: S.pos.y + 25 }; await frame(); const b = st(14), q = A.poseQuality(), qb = q ? q.q : 0;
  return { pass: a.n > 300 && b.n < a.n * .4 && qb < qa - .3, detail: `LV samples ${a.n} → ${b.n}; pose quality ${fx(qa)} → ${fx(qb)}` };
});
test('Depth: increasing depth shows deeper anatomy (spine/retroperitoneum enters the image)', async () => {
  await at('aorta', 'aorta', () => { S.press = .6; S.depth = 4; }); const a = A.vol.R.depth, sa = st(10).n; S.depth = 9; await frame(); const b = A.vol.R.depth, sb = st(10).n;
  return { pass: b > a && sb > sa, detail: `depth ${a} → ${b} cm; spine samples ${sa} → ${sb}` };
});
test('Gain: raising gain brightens the displayed image', async () => {
  await at('rkid', 'rkid'); S.gain = 30; await frame(); const a = pix(.3, .7, .2, .8); S.gain = 80; await frame(); const b = pix(.3, .7, .2, .8); S.gain = 50;
  return { pass: b > a * 1.2, detail: `displayed luminance ${fx(a, 1)} → ${fx(b, 1)}` };
});
test('Real reference blending: at the ideal pose the real clip is blended in; off-pose the model dominates', async () => {
  await at('gb', 'gb'); S.blendReal = true; await frame(500); const w1 = A.volW; S.tilt = 25; S.pos = { x: S.pos.x + 12, y: S.pos.y }; await frame(500); const w2 = A.volW;
  return { pass: w1 > .8 && w2 < w1 - .3, detail: `real-reference weight ${fx(w1)} at ideal pose → ${fx(w2)} off-pose` };
});
/* ---------- v4: findings drawn by the model, artefacts and physics ---------- */
const pick = (v, id) => { const i = A.D.V[v].variants.indexOf(id); if (i < 0) throw new Error('no variant ' + id); S.vIdx[v] = i; };
const unpick = v => { S.vIdx[v] = 0; };
async function frames(n, ms) { const out = []; for (let i = 0; i < n; i++) { await frame(ms || 140); out.push(Float32Array.from(A.vol.R.val)); } return out; }
function tVar(fr, u0, u1, d0, d1) { const { NB, ND } = A.vol.R; let s = 0, n = 0; for (let b = 0; b < NB; b++) { const u = (b + .5) / NB * 2 - 1; if (u < u0 || u > u1) continue; for (let k = 0; k < ND; k++) { const d = (k + .5) / ND * A.vol.R.depth; if (d < d0 || d > d1) continue; for (let f = 1; f < fr.length; f++) { s += Math.abs(fr[f][b * ND + k] - fr[f - 1][b * ND + k]); n++; } } } return n ? s / n : 0; }
const finding = (name, v, h, id, lab, minN, f) => test(name, async () => {
  await at(v, h, f); const a = st(lab).n; pick(v, id); await frame(500); const b = st(lab); unpick(v); await frame(200);
  return { pass: a === 0 && b.n >= minN, detail: `label ${lab} samples: normal ${a} → ${id} ${b.n}${b.n ? ` (depth ${fx(b.dmin, 1)}–${fx(b.dmax, 1)} cm)` : ''}` };
});
finding('Finding (RUQ): free fluid in Morison’s pouch appears when the free-fluid example is selected', 'rkid', 'rkid', 'ruq-fluid', 43, 40);
finding('Finding (LUQ, SIMULATED model): splenorenal / perisplenic free fluid', 'lkid', 'lkid', 'luq-fluid-model', 43, 40);
finding('Finding (pelvis, SIMULATED model): free fluid behind the bladder', 'bladder', 'bladder', 'pelvic-fluid-model', 43, 40);
finding('Finding (PLAX): pericardial effusion = anechoic stripe around the heart', 'plax', 'parasternal', 'pe-plax', 38, 60);
finding('Finding (lung base): pleural effusion above the diaphragm', 'lungLat', 'plapsR', 'pleural-effusion', 36, 150);
finding('Finding (right kidney): hydronephrosis = dilated anechoic collecting system', 'rkid', 'rkid', 'hydro-still', 41, 40);
finding('Finding (gallbladder): gallstones (bright, shadowing)', 'gb', 'gb', 'gallstone-still', 40, 5);
finding('Finding (lung): B-lines when the B-line example is selected', 'lungAnt', 'lungAntR', 'b-lines', 45, 150);
finding('Finding (aorta): AAA with mural thrombus', 'aorta', 'aorta', 'aaa-still', 39, 20, () => { S.press = .6; });
test('Finding (groin DVT): the vein with thrombus does not compress', async () => {
  await at('cfv', 'cfvR'); pick('cfv', 'cfv-thrombus'); await frame(400); const v0 = st(22).n + st(42).n, t0 = st(42).n;
  S.press = .95; S.pressTarget = null; await frame(700); const v1 = st(22).n + st(42).n, a1 = st(21).n; unpick('cfv'); S.press = 0; await frame(200);
  return { pass: t0 > 50 && v1 > v0 * .6 && a1 > 50, detail: `vein + thrombus samples ${v0} → ${v1} under full pressure (thrombus ${t0}); normal CFV collapses to <30 % (see compression test)` };
});
test('Finding (IVC): plethoric IVC is wider than a collapsing IVC', async () => {
  const w = async () => { let s = 0, n = 0; for (let i = 0; i < 10; i++) { await wait(300); const x = st(9); if (x.n) { s += x.n / Math.max(.05, x.uSpan); n++; } } return n ? s / n : 0; };
  await at('ivc', 'subx'); pick('ivc', 'ivc-plethoric'); const p = await w(); pick('ivc', 'ivc-collapse'); const c = await w(); unpick('ivc');
  return { pass: p > c * 1.3, detail: `IVC samples per unit length: plethoric ${fx(p, 0)}, collapsing ${fx(c, 0)}` };
});
test('Pneumothorax: no lung sliding — the sub-pleural pattern stops moving (barcode) and there are no B-lines', async () => {
  await at('lungAnt', 'lungAntR'); const pd = st(12).dmin; const n0 = tVar(await frames(6), -.25, .25, pd * 1.2, pd * 2.6);
  pick('lungAnt', 'no-sliding'); await frame(300); const n1 = tVar(await frames(6), -.25, .25, pd * 1.2, pd * 2.6); const bl = st(45).n; unpick('lungAnt');
  return { pass: n0 > n1 * 1.6 && bl === 0, detail: `frame-to-frame change below the pleura: sliding ${fx(n0, 4)} vs pneumothorax ${fx(n1, 4)}; B-line samples ${bl}` };
});
test('Mirror image: aerated lung above the diaphragm mirrors the liver / spleen; an effusion removes it', async () => {
  let best = 0, where = ''; for (const [v, h] of [['lungLat', 'plapsR'], ['rkid', 'rkid'], ['gb', 'gb'], ['lkid', 'lkid']]) { await at(v, h); const n = st(44).n; if (n > best) { best = n; where = v; } }
  await at('lungLat', 'plapsR'); const m0 = st(44).n, sp0 = st(10).n; pick('lungLat', 'pleural-effusion'); await frame(500); const m1 = st(44).n, sp1 = st(10).n; unpick('lungLat');
  return { pass: best > 100 && m1 < Math.max(1, m0) * .5 + 1, detail: `mirror-image samples: max ${best} (${where}); lung base ${m0} → ${m1} with effusion; spine samples ${sp0} → ${sp1}` };
});
test('Posterior acoustic enhancement: tissue behind the bladder is brighter than at the same depth beside it', async () => {
  await at('bladder', 'bladder'); const b = st(19); const d0 = b.dmax + .2, d1 = b.dmax + .9; const beh = A.vol.meanVal(b.u - .1, b.u + .1, d0, d1);
  const side = Math.max(A.vol.meanVal(-.98, -.86, d0, d1), A.vol.meanVal(.86, .98, d0, d1));
  return { pass: b.n > 300 && beh > side * 1.1, detail: `echo behind the bladder ${fx(beh, 3)} vs beside it ${fx(side, 3)} at ${fx(d0, 1)}–${fx(d1, 1)} cm` };
});
test('Frequency: a 10 MHz linear probe cannot reach 8–11 cm; the 3.5 MHz curvilinear can', async () => {
  await at('rkid', 'rkid'); const dep = S.depth; const c = A.vol.meanVal(-.4, .4, 8, 11);
  S.probe = 'linear'; A.update(); await frame(500); const l = A.vol.meanVal(-.4, .4, 8, 11), ln = A.vol.meanVal(-.4, .4, 1, 3); S.probe = 'curvilinear'; S.depth = dep; await frame(300);
  return { pass: c > l * 2.5 && ln > .12, detail: `mean echo 8–11 cm: curvilinear ${fx(c, 3)}, linear ${fx(l, 3)} (linear near field 1–3 cm ${fx(ln, 3)}) at depth ${A.vol.R.depth} cm` };
});
test('On-screen data: probe name, MHz, frame rate, MI and TIs are shown', async () => {
  await at('gb', 'gb'); const t = document.getElementById('osdTL').innerText + ' ' + document.getElementById('osdTR').innerText;
  const ok = /MHz/.test(t) && /MI\s*[\d.]+/.test(t) && /TIs\s*[\d.]+/.test(t) && /FR\s*\d+/.test(t);
  return { pass: ok, detail: t.replace(/\s+/g, ' ').slice(0, 160) };
});
test('SIMULATED model examples never blend a real clip and are tagged', async () => {
  await at('lkid', 'lkid'); S.blendReal = true; pick('lkid', 'luq-fluid-model'); await frame(600); const w = A.volW, m = A.D.M['luq-fluid-model']; unpick('lkid'); S.blendReal = false;
  return { pass: w < .03 && m.type === 'model' && /SIMULATED/.test(m.title), detail: `real-clip weight ${fx(w)} at the ideal pose (model only); title “${m.title}”` };
});
/* ---------- v4: probe models, gel and contact ---------- */
const dotv = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
test('Gel: without gel the image drops out (air); with gel it returns', async () => {
  await at('rkid', 'rkid'); const a = A.vol.meanVal(-.6, .6, 3, 12), ca = A.vol.contact().couple;
  S.autoGel = false; A.gel.wipe(); await frame(500); const b = A.vol.meanVal(-.6, .6, 3, 12), cb = A.vol.contact().couple;
  A.gel.apply(); await frame(1100); const c = A.vol.meanVal(-.6, .6, 3, 12), cc = A.vol.contact().couple; S.autoGel = true;
  return { pass: ca > .85 && cb < .2 && b < a * .4 && c > a * .8, detail: `mean echo 3–12 cm: with gel ${fx(a, 3)} (contact ${fx(ca)}) → wiped ${fx(b, 3)} (contact ${fx(cb)}) → gel re-applied ${fx(c, 3)} (contact ${fx(cc)})` };
});
test('Lift: lifting the probe off the skin loses the image; putting it down restores it', async () => {
  await at('gb', 'gb'); const a = A.vol.meanVal(-.6, .6, 3, 12); A.lift(true); await frame(400); const b = A.vol.meanVal(-.6, .6, 3, 12), cb = A.vol.contact().couple; A.lift(false); await frame(400); const c = A.vol.meanVal(-.6, .6, 3, 12);
  return { pass: cb < .02 && b < a * .3 && c > a * .8, detail: `mean echo ${fx(a, 3)} → lifted ${fx(b, 3)} (contact ${fx(cb)}) → down ${fx(c, 3)}` };
});
test('Partial contact: rocking the flat linear probe 25° lifts one edge (dark, reverberating side)', async () => {
  await at('cfv', 'cfvR'); S.rock = 25; await frame(450); const c = A.vol.contact().cpl; const n = c.length, L = c.slice(0, n / 4 | 0), Rr = c.slice(n - (n / 4 | 0));
  const mL = L.reduce((x, y) => x + y, 0) / L.length, mR = Rr.reduce((x, y) => x + y, 0) / Rr.length; S.rock = -25; await frame(450); const c2 = A.vol.contact().cpl; const mL2 = c2.slice(0, n / 4 | 0).reduce((x, y) => x + y, 0) / (n / 4 | 0), mR2 = c2.slice(n - (n / 4 | 0)).reduce((x, y) => x + y, 0) / (n / 4 | 0); S.rock = 0;
  return { pass: Math.min(mL, mR) < .3 && Math.max(mL, mR) > .8 && Math.sign(mL - mR) === -Math.sign(mL2 - mR2), detail: `edge contact at rock +25°: left ${fx(mL)} / right ${fx(mR)}; at −25°: left ${fx(mL2)} / right ${fx(mR2)}` };
});
test('Gel spreads along the probe path and runs out after a long dry sweep', async () => {
  await at('aorta', 'aorta'); const s0 = { ...S.pos }; const lv0 = A.gel.level(S.side, s0.x, s0.y);
  for (let i = 0; i < 15; i++) { S.pos = { x: S.pos.x, y: S.pos.y + 1 }; await wait(80); } const lv1 = A.gel.level(S.side, S.pos.x, S.pos.y);
  S.autoGel = false; for (let i = 0; i < 70; i++) { S.pos = { x: S.pos.x + (i % 20 < 10 ? 2 : -2), y: S.pos.y + 2.2 }; await wait(70); } const car = A.gel.carry(); S.autoGel = true;
  return { pass: lv0 > .8 && lv1 > .25 && car < .5, detail: `gel level at the start ${fx(lv0)}, 3 cm along the path ${fx(lv1)}; film left on the probe after ~33 cm of dry sweep ${fx(car)}` };
});
test('Probe model: the face rests on the skin without cutting into it (all probes, fan/rock ±25°)', async () => {
  let worst = 0, n = 0; for (const [v, h] of [['cfv', 'cfvR'], ['gb', 'gb'], ['plax', 'parasternal']]) { await at(v, h);
    for (const tl of [-25, 0, 25]) for (const rk of [-25, 0, 25]) { S.tilt = tl; S.rock = rk; const P = A.vol.computePose(); const B = A.probe4.buildRings(S.probe, P, 20);
      for (const r of B.rings) for (const p of r.pts) { const hgt = -dotv(p, P.n); /* P.n points into the body */ worst = Math.min(worst, hgt); n++; } } }
  S.tilt = 0; S.rock = 0; await frame(200);
  return { pass: n > 1000 && worst > -.11, detail: `${n} housing points checked; deepest point ${fx(worst)} cm relative to the skin (allowed: 0.1 cm soft-tissue indentation at zero pressure)` };
});
test('Probe model: the orientation ridge / light is on the side shown by the on-screen dot', async () => {
  const out = []; let ok = true;
  for (const [v, h] of [['cfv', 'cfvR'], ['aorta', 'aorta'], ['plax', 'parasternal']]) { await at(v, h); const G = A.vol.R.G, P = A.vol.R.pose, dr = A.D.PRESETS[S.preset].dotRight;
    const sx = dr ? G.x + G.w * .92 : G.x + G.w * .08; const w = A.vol.screenToWorld(sx, G.y + G.h * .25); const side = w ? dotv([w.p[0] - P.C[0], w.p[1] - P.C[1], w.p[2] - P.C[2]], P.m) : NaN;
    const B = A.probe4.buildRings(S.probe, P, 16); const mk = B.m; ok = ok && side > 0 && dotv(mk, P.m) > .99; out.push(`${v}: dot ${dr ? 'right' : 'left'}, image edge on marker side ${side > 0 ? 'yes' : 'NO'}`); }
  return { pass: ok, detail: out.join('; ') };
});
test('Probe models: three distinct footprints (linear flat wide, curvilinear convex, phased small square)', async () => {
  const M = A.probe4.MESH, f = k => M[k].rings[0]; const lin = f('linear'), cur = f('curvilinear'), ph = f('phased');
  const ok = lin[1] / lin[2] > 3 && M.linear.R === 0 && M.curvilinear.R > 3 && cur[1] > lin[1] && ph[1] < 1.3 && ph[1] / ph[2] < 1.4;
  return { pass: ok, detail: `footprint (cm, length × thickness): linear ${fx(2 * lin[1], 1)}×${fx(2 * lin[2], 1)} flat, curvilinear ${fx(2 * cur[1], 1)}×${fx(2 * cur[2], 1)} convex R ${M.curvilinear.R} cm, phased ${fx(2 * ph[1], 1)}×${fx(2 * ph[2], 1)}` };
});
window.POCUS_TESTS = { list: T.map(x => x.name), async run(filter) {
  const out = []; const save = JSON.stringify({ blend: S.blendReal, vIdx: S.vIdx, probe: S.probe, depth: S.depth });
  for (const x of T) { if (filter && !x.name.includes(filter)) continue; try { const r = await x.fn(); out.push(Object.assign({ name: x.name }, r)); } catch (e) { out.push({ name: x.name, pass: false, detail: 'ERROR ' + e.message }); } }
  S.autoGel = true; S.lift = 0;
  S.vIdx = JSON.parse(save).vIdx; S.probe = JSON.parse(save).probe; S.depth = JSON.parse(save).depth;
  S.blendReal = JSON.parse(save).blend; S.tilt = 0; S.rock = 0; S.press = 0; A.update(); return out; } };
})();
