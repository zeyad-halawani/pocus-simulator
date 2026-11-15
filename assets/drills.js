/* POCUS simulator v3 — probe-handling drills (timed pose tasks, scored on pose accuracy and time).
   Results are stored only in this browser (localStorage). */
(function(){
'use strict';
const A = window.APP, D = A.D, S = A.S;
const { $, esc, clamp } = A;
const t = (k, f) => A.t(k, f);
const P = A.progress;
/* storage: own local key by default; another module may point it elsewhere */
const DB = A.drillDB = { key: 'pocusSim.v3.drills', d: {},
  load() { try { const x = JSON.parse(localStorage.getItem(this.key) || 'null'); if (x && typeof x === 'object') this.d = x; } catch (e) {} },
  drills() { return this.d; }, pass() { return 60; },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) { A.toast('Could not save (storage full or blocked).'); } },
  passLabel() { return t('drillPassP', 'Pass mark'); } };
DB.load();
const DR = [
  { id: 'plax', v: 'plax', h: 'parasternal', cat: 'cardiac', n: 'Find PLAX', task: 'Parasternal long axis: LV, mitral and aortic valves, LA, RV outflow in one plane.' },
  { id: 'psax', v: 'psax', h: 'parasternal', cat: 'cardiac', n: 'PLAX → PSAX', task: 'Same spot, rotate ~90° clockwise: round LV “donut” with the RV crescent.' },
  { id: 'a4c', v: 'a4c', h: 'apical', cat: 'cardiac', n: 'Find A4C', task: 'Apical 4-chamber: point of maximal impulse, aim toward the right shoulder.' },
  { id: 'subx', v: 'subx', h: 'subx', cat: 'efast', n: 'Subxiphoid 4-chamber', task: 'Below the xiphoid, probe flat, aim toward the left shoulder — heart through the liver.' },
  { id: 'ivc', v: 'ivc', h: 'subx', cat: 'cardiac', n: 'IVC long axis', task: 'From subxiphoid, marker to the head: IVC entering the right atrium; watch it vary with breathing.' },
  { id: 'ruq', v: 'rkid', h: 'rkid', cat: 'efast', n: 'Get Morison’s pouch', task: 'Right flank, coronal: liver over the right kidney, hepatorenal space in the middle.' },
  { id: 'luq', v: 'lkid', h: 'lkid', cat: 'efast', n: 'Splenorenal view', task: 'Left flank, more posterior and higher than the right: spleen over the left kidney.' },
  { id: 'lung', v: 'lungAnt', h: 'lungAntR', cat: 'lung', n: 'Pleural line (lung sliding)', task: 'Anterior chest, marker to the head: two rib shadows with the pleural line between them (“bat sign”).' },
  { id: 'aorta', v: 'aorta', h: 'aorta', cat: 'aorta', n: 'Transverse aorta', task: 'Epigastrium, transverse: steady graded pressure to move bowel gas; aorta anterior-left of the spine.' },
  { id: 'aortaS', v: 'aortaS', h: 'aorta', cat: 'aorta', n: 'Aorta long axis', task: 'Rotate to the sagittal plane: aorta as a long tube in front of the spine.' },
  { id: 'cfv', v: 'cfv', h: 'cfvR', cat: 'dvt', n: 'Compress the CFV', task: 'Groin, transverse: find the common femoral vein (medial) and artery (lateral), then press until the vein collapses — the artery stays round.', comp: [22, 21] },
  { id: 'pop', v: 'pop', h: 'popR', cat: 'dvt', n: 'Compress the popliteal vein', task: 'Popliteal fossa, transverse: vein lies superficial to the artery; compress the vein.', comp: [26, 25] },
  { id: 'bladder', v: 'bladder', h: 'bladder', cat: 'renal', n: 'Bladder transverse', task: 'Just above the pubis, transverse, aim slightly toward the feet: black bladder in the middle.' },
  { id: 'gb', v: 'gb', h: 'gb', cat: 'renal', n: 'Gallbladder long axis', task: 'Right upper quadrant below the costal margin: gallbladder through the liver.' }
];
A.DRILLS = DR;
const goodPose = (E, v) => E && E.zone !== 'none' && E.v === v && E.orient !== 'off' && !E.mirrored && E.probe !== 'wrong';
let DX = null, drillTimer = null;
function drillCrit(dr, E) {
  if (!goodPose(E, dr.v) || (E.q || 0) < .72) return false;
  if (dr.v === 'aorta' && E.gas > .15) return false;
  if (dr.comp && A.vol && A.vol.ready) {
    const vn = A.vol.stats(dr.comp[0]).n, an = A.vol.stats(dr.comp[1]).n;
    if (S.press < .2) { DX.vBase = Math.max(DX.vBase || 0, vn); DX.aBase = Math.max(DX.aBase || 0, an); return false; }
    if (!(DX.vBase > 25)) return S.press >= .6;
    return vn < DX.vBase * .3 && an > (DX.aBase || 1) * .3;
  }
  return true;
}
function drillScore(el, Q, assisted) {
  const pose = Q ? (Q.pos + Q.ang + Q.tilt) / 3 : .5; const time = clamp(1 - (el - 10) / 110, 0, 1);
  let sc = Math.round(100 * (.6 * pose + .4 * time)); if (assisted) sc = Math.min(sc, 40); return { sc, pose: Math.round(pose * 100), time: Math.round(time * 100) };
}
function startDrill(id) {
  const dr = DR.find(x => x.id === id) || DR[0];
  if (S.mode !== 'drill') A.setMode('drill');
  const tg = A.targetFor(dr.v, dr.h);
  if (S.side !== tg.side) A.setSide(tg.side);
  A.setZoom(tg.y > 600 ? 'legs' : tg.y > 560 ? 'whole' : 'torso', true);
  S.pos = null; S.ghost = null; S.probe = tg.probe; S.preset = tg.preset; S.depth = tg.depth; S.gain = 50; S.tgc = [50, 50, 50, 50, 50, 50, 50, 50]; S.focus = D.V[dr.v].focusT || .5;
  S.tilt = 0; S.rock = 0; S.press = 0; S.pressTarget = null; S.theta = 0; S.labels = false; if (S.frozen) A.setFrozen(false);
  DX = { dr, t0: null, hold: 0, done: null, assisted: false, vBase: 0, aBase: 0, last: performance.now() };
  A.drawProbe(); A.update(); drillPanel();
}
A.startDrill = startDrill;
function drillPanel() {
  const panel = $('#modePanel'); const dd = DB.drills(), PASS = DB.pass();
  if (!DX) {
    panel.innerHTML = `<h3>${esc(t('tabDrill', 'Drills'))}</h3><p class="muted">${esc(t('drillIntro', 'Task drills score probe handling: pose accuracy (position, rotation, fan/rock) and time. The probe and preset are set for you; the clock starts when the probe touches the patient. Hold the view steady for 1 s.'))}</p>
    <div class="lessons drills">${DR.map(x => { const b = dd[x.id]; return `<button class="ab ghost lesson ${b && b.best >= PASS ? 'done' : ''}" data-d="${x.id}">${b && b.best >= PASS ? '✓ ' : ''}${esc(x.n)}${b ? ` <small>· best ${b.best}</small>` : ''}</button>`; }).join('')}</div>
    <p class="muted">${esc(t('drillMove', 'Drag on the body to slide · ←/→ or two-finger twist to rotate · wheel / T to fan · Shift+wheel / R to rock · C, pinch or the Pressure slider to compress · drag the 3-D probe to fan/rock.'))}</p>`;
    panel.querySelectorAll('[data-d]').forEach(b => b.onclick = () => startDrill(b.dataset.d)); return;
  }
  const dr = DX.dr, b = dd[dr.id];
  const el = DX.done ? DX.done.el : DX.t0 ? (performance.now() - DX.t0) / 1000 : 0;
  let res = '';
  if (DX.done) { const r = DX.done; res = `<div class="drres ${r.sc >= PASS ? 'ok' : 'warn'}"><b>${esc(t('score', 'Score'))} ${r.sc}/100</b> · ${esc(t('time', 'time'))} ${r.el.toFixed(1)} s · ${esc(t('pose', 'pose'))} ${r.pose}%${r.assisted ? ' · ' + esc(t('assisted', 'assisted (capped at 40)')) : ''}<br><small>${esc(DB.passLabel())}: ${PASS} · ${esc(t('best', 'best'))} ${b ? b.best : r.sc} · ${esc(t('attempts', 'attempts'))} ${b ? b.n : 1}</small></div>`; }
  panel.innerHTML = `<h3>${esc(t('tabDrill', 'Drill'))}: ${esc(dr.n)}</h3><p>${esc(dr.task)}</p>
   <p class="muted">${esc(t('probe', 'Probe'))}: <b>${esc(S.probe)}</b> · ${esc(t('preset', 'Preset'))}: <b>${esc(S.preset)}</b></p>
   <div class="drclock" id="drClock">${DX.done ? '✓' : DX.t0 ? el.toFixed(1) + ' s' : esc(t('drWait', 'Place the probe to start the clock'))}</div><div class="drhold"><i id="drHold" style="width:${Math.round(DX.hold * 100)}%"></i></div>${res}
   <div class="row">${DX.done ? `<button class="ab" id="drAgain">${esc(t('again', 'Try again'))}</button><button class="ab ghost" id="drNext">${esc(t('next', 'Next drill'))} →</button>` : `<button class="ab ghost" id="drHelp">${esc(t('showMe', 'Show me'))} (${esc(t('capped', 'caps score'))})</button>`}<button class="ab ghost" id="drList">${esc(t('allDrills', 'All drills'))}</button></div>`;
  const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };
  on('drAgain', () => startDrill(dr.id)); on('drNext', () => startDrill(DR[(DR.indexOf(dr) + 1) % DR.length].id));
  on('drHelp', () => { DX.assisted = true; A.showGhost(dr.v, dr.h); A.update(); });
  on('drList', () => { DX = null; drillPanel(); });
}
function drillLoop() {
  if (S.mode !== 'drill' || !DX || DX.done || S.pageMode) return;
  const now = performance.now(), dt = Math.min(.5, (now - DX.last) / 1000); DX.last = now;
  if (!DX.t0 && S.pos) DX.t0 = now;
  if (!DX.t0) return;
  const E = S.E; const ok = drillCrit(DX.dr, E);
  DX.hold = ok ? Math.min(1, DX.hold + dt) : Math.max(0, DX.hold - dt * 2);
  const ck = $('#drClock'), hb = $('#drHold');
  if (ck) ck.textContent = ((now - DX.t0) / 1000).toFixed(1) + ' s'; if (hb) hb.style.width = Math.round(DX.hold * 100) + '%';
  if (DX.hold >= 1) {
    const el = (now - DX.t0) / 1000 - 1; const r = drillScore(el, A.poseQuality(), DX.assisted);
    DX.done = Object.assign({ el }, r, { assisted: DX.assisted });
    const dd = DB.drills(); const b = dd[DX.dr.id] || { best: 0, n: 0, hist: [] };
    b.n++; b.best = Math.max(b.best, r.sc); b.last = new Date().toISOString(); b.hist.push({ at: b.last, sc: r.sc, el: +el.toFixed(1), pose: r.pose, assisted: DX.assisted }); if (b.hist.length > 20) b.hist.shift();
    dd[DX.dr.id] = b; DB.save(); P.view(DX.dr.v); A.toast('✓ ' + DX.dr.n + ' · ' + r.sc + '/100'); drillPanel();
  }
}

A.drillReset = () => { DX = null; };
/* =================== mode integration =================== */
const baseSet = A.setMode;
A.setMode = function (m, opts) {
  if (m === 'drill') {
    const keep = S.mode === 'drill' && opts && opts.keep; baseSet('free', opts);
    S.mode = 'drill'; A.$$('.tab').forEach(x => x.classList.toggle('on', x.dataset.mode === 'drill'));
    if (!keep) DX = null; drillPanel(); return;
  }
  baseSet(m, opts);
};
const baseTick = A.modeTick;
A.modeTick = function (E) { if (S.mode !== 'drill') baseTick(E); else if (S.bladder && A.bladderResult()) P.skill('bladderVol'); };
const baseCTV = A.currentTargetView;
A.currentTargetView = function () { if (S.mode === 'drill' && DX) return { v: DX.dr.v, h: DX.dr.h }; return baseCTV(); };
const baseJump = A.jumpTo;
A.jumpTo = function (v, h, o) { if (S.mode === 'drill' && DX && !DX.done && !(o && o.drillTest)) { DX.assisted = true; A.toast(t('assisted', 'assisted (capped at 40)')); } return baseJump(v, h, o); };
setInterval(drillLoop, 100);
{ const qd = /[?&]drill=(\w+)/.exec(location.search); if (qd) setTimeout(() => startDrill(qd[1]), 0); }
})();
