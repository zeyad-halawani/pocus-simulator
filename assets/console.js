/* POCUS simulator v3.1 — ultrasound-machine console: rotary knobs (drag / wheel / arrow keys),
   TGC slider bank, trackball with Set / Enter, probe / preset / mode keys. Works with mouse, pen and touch.
   All controls drive the same state and functions as before (A.setDepth, A.setGain, …). */
(function(){
'use strict';
const A = window.APP, S = A.S, $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const KN = {
  depth: { min: 1, max: 12, step: 1, px: 22, get: () => S.depth, set: v => A.setDepth(v), fmt: () => { const c = A.scr && A.scr.depthCm; return c != null ? (A.scr.approx ? '≈' : '') + c.toFixed(0) + ' cm' : String(S.depth); } },
  gain: { min: 0, max: 100, step: 1, px: 2, wheel: 2, get: () => S.gain, set: v => A.setGain(v), fmt: () => Math.round(S.gain) + ' %' },
  focus: { min: 5, max: 95, step: 1, px: 2, wheel: 3, get: () => Math.round(S.focus * 100), set: v => { S.focus = v / 100; A.update(); A.modeEvent && A.modeEvent('focus'); }, fmt: () => { const c = A.scr && A.scr.depthCm; return c != null ? (S.focus * c).toFixed(1) + ' cm' : Math.round(S.focus * 100) + ' %'; } },
  zoom: { min: 1, max: 3, step: .25, px: 18, get: () => S.wz, set: v => A.setZoomW(v), fmt: () => '×' + S.wz.toFixed(2).replace(/0$/, '') },
  dr: { min: 30, max: 90, step: 5, px: 14, get: () => S.dr, set: v => { S.dr = v; A.update(); A.modeEvent && A.modeEvent('dr'); A.progress && A.progress.skill('dr'); }, fmt: () => S.dr + ' dB' }
};
const ANG = 135; // ±135° sweep like a real knob
function knobAngle(k) { const d = KN[k]; return -ANG + (d.get() - d.min) / (d.max - d.min) * 2 * ANG; }
function ticks(el) { const g = el.querySelector('.rk-ticks'); if (!g || g.childNodes.length) return; let s = ''; for (let i = 0; i <= 10; i++) { const a = (-ANG + i * 27) * Math.PI / 180; s += `<line x1="${(Math.sin(a) * 39).toFixed(1)}" y1="${(-Math.cos(a) * 39).toFixed(1)}" x2="${(Math.sin(a) * (i % 5 ? 44 : 46)).toFixed(1)}" y2="${(-Math.cos(a) * (i % 5 ? 44 : 46)).toFixed(1)}"/>`; } g.innerHTML = s; }
function bindKnob(el) {
  const k = el.dataset.k, d = KN[k]; if (!d || el._b) return; el._b = 1; ticks(el);
  let drag = null;
  const apply = nv => { nv = clamp(Math.round(nv / d.step) * d.step, d.min, d.max); if (nv !== d.get()) d.set(nv); sync(); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.focus({ preventScroll: true }); try { el.setPointerCapture(e.pointerId); } catch (er) {} const r = el.getBoundingClientRect(); drag = { x: e.clientX, y: e.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2, v: d.get(), acc: 0, a0: Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) }; el.classList.add('turning'); });
  el.addEventListener('pointermove', e => {
    if (!drag) return; e.preventDefault();
    // turn like a real knob: rotational drag around the centre, plus vertical drag (up = more)
    const a = Math.atan2(e.clientX - drag.cx, -(e.clientY - drag.cy)); let da = a - drag.a0; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; drag.a0 = a;
    const far = Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy) > 14;
    const dy = drag.y - e.clientY; drag.y = e.clientY;
    drag.acc += (far ? da * 180 / Math.PI / 270 * (d.max - d.min) : 0) + dy / (d.px * 2) * d.step * (far ? .4 : 1);
    const nv = drag.v + drag.acc; apply(nv);
  });
  const end = () => { if (drag) { drag = null; el.classList.remove('turning'); A.modeEvent && A.modeEvent('knob'); } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); apply(d.get() + (e.deltaY < 0 ? 1 : -1) * d.step * (d.wheel || 1)); }, { passive: false });
  el.addEventListener('keydown', e => { const m = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]; if (m) { e.preventDefault(); e.stopPropagation(); apply(d.get() + m * d.step * (d.wheel || 1)); } if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); apply(d.min); } if (e.key === 'End') { e.preventDefault(); e.stopPropagation(); apply(d.max); } });
}
/* ---------- trackball ---------- */
const TB = { x: .5, y: .45, vis: 0, t: 0 };
let cur = null;
function cursorEl() { if (!cur || !cur.isConnected) { cur = document.createElement('div'); cur.className = 'tb-cursor'; cur.innerHTML = '<i></i>'; $('#screen').appendChild(cur); } return cur; }
function screenGeo() { const c = $('#cv'); return c ? c.getBoundingClientRect() : null; }
function placeCursor() { const el = cursorEl(), r = screenGeo(); if (!r) return; const show = TB.vis && (S.tool || Date.now() - TB.t < 2500); el.style.display = show ? 'block' : 'none'; el.style.left = (TB.x * r.width) + 'px'; el.style.top = (TB.y * r.height) + 'px'; el.classList.toggle('cal', S.tool === 'cal'); }
function sector() { const pn = A.panes && A.panes.main; return pn && pn.G; }
function tbMove(dx, dy) {
  const r = screenGeo(); if (!r) return; TB.t = Date.now();
  const G = sector();
  if (S.frozen && !S.tool) { if (A.cine) { A.cine(clamp(S.cine + dx / 240, -3, 0)); A.update(); } return; }
  if (!S.tool && G && (S.imode === 'M' || S.imode === 'PW' || S.imode === 'CD' || S.imode === 'PD')) {
    const fx = dx / G.w, fy = dy / G.sh;
    if (S.imode === 'M') S.mm.x = clamp(S.mm.x + fx, .02, .98);
    else if (S.imode === 'PW') { S.pw.gx = clamp(S.pw.gx + fx, .02, .98); S.pw.gy = clamp(S.pw.gy + fy, .02, .98); }
    else { S.cd.x = clamp(S.cd.x + fx, .1, .9); S.cd.y = clamp(S.cd.y + fy, .1, .9); }
    A.update(); A.modeEvent && A.modeEvent('screen'); return;
  }
  TB.vis = 1; TB.x = clamp(TB.x + dx / r.width, .02, .98); TB.y = clamp(TB.y + dy / r.height, .03, .97); placeCursor();
  if (TB.rubber && S.tool === 'cal') fire('pointermove');
}
function fire(type) { const c = $('#cv'), r = screenGeo(); if (!c || !r) return; const ev = new PointerEvent(type, { bubbles: true, cancelable: true, clientX: r.left + TB.x * r.width, clientY: r.top + TB.y * r.height, pointerId: 77, pointerType: 'mouse', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 }); c.dispatchEvent(ev); }
function tbSet() {
  TB.vis = 1; TB.t = Date.now(); placeCursor();
  if (!S.tool) { A.toast && A.toast(A.t('tbNoTool', 'Set: choose Measure, Annot or Zoom ⌖ first (the trackball also moves the colour box / gate / M-line, or scrolls the cine when frozen).')); return; }
  const last = S.meas && S.meas[S.meas.length - 1];
  const second = S.tool === 'cal' && last && !last.b;
  fire('pointerdown'); fire('pointerup');
  TB.rubber = S.tool === 'cal' && !second; // after the first point the second follows the ball until Set
}
function tbEnter() { TB.rubber = false; if (!$('#annInput').hidden) { const i = $('#annInput'); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return; } if (S.tool) { A.setTool(null); A.toast && A.toast(A.t('tbDone', 'Done — measurement kept.')); } else if (S.frozen) A.setFrozen(false); }
function bindTrackball() {
  const tb = $('#tball'); if (!tb || tb._b) return; tb._b = 1;
  let last = null; const ball = tb.querySelector('.tball-ball');
  tb.addEventListener('pointerdown', e => { e.preventDefault(); try { tb.setPointerCapture(e.pointerId); } catch (er) {} last = { x: e.clientX, y: e.clientY }; tb.classList.add('rolling'); TB.vis = 1; placeCursor(); });
  tb.addEventListener('pointermove', e => { if (!last) return; e.preventDefault(); const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; const k = e.pointerType === 'touch' ? 1.6 : 1.3; tbMove(dx * k, dy * k); TB.rot = (TB.rot || 0) + dx; TB.rotY = (TB.rotY || 0) + dy; if (ball) ball.style.backgroundPosition = `${TB.rot}px ${TB.rotY}px, 0 0`; });
  const end = () => { last = null; tb.classList.remove('rolling'); };
  tb.addEventListener('pointerup', end); tb.addEventListener('pointercancel', end);
  tb.addEventListener('wheel', e => { e.preventDefault(); tbMove(0, e.deltaY * .3); }, { passive: false });
  $('#btnSet').onclick = tbSet; $('#btnEnter').onclick = tbEnter;
}
/* ---------- sync visuals ---------- */
function sync() {
  for (const el of $$('.rk')) { const k = el.dataset.k, d = KN[k]; if (!d) continue; bindKnob(el); const g = el.querySelector('svg'); const a = knobAngle(k); const ind = el.querySelector('.rk-ind'), grip = el.querySelector('.rk-grip'); if (ind) ind.setAttribute('transform', `rotate(${a.toFixed(1)})`); if (grip) grip.setAttribute('transform', `rotate(${a.toFixed(1)})`); el.setAttribute('aria-valuenow', d.get()); el.setAttribute('aria-valuemin', d.min); el.setAttribute('aria-valuemax', d.max); el.setAttribute('aria-valuetext', d.fmt()); const o = el.parentNode.querySelector('.rk-v'); if (o) o.textContent = d.fmt(); }
  $$('.tgcR').forEach((r, i) => { if (S.tgc && S.tgc[i] != null && document.activeElement !== r) r.value = S.tgc[i]; });
  $$('.ck').forEach(b => { if (b.classList.contains('on') !== b.classList.contains('lit')) b.classList.toggle('lit', b.classList.contains('on')); });
  const sg = $('#cineG'); if (sg) sg.classList.toggle('dis', !S.frozen);
  bindTrackball(); placeCursor();
}
A.syncConsole = sync;
A.tb = { state: TB, move: tbMove, set: tbSet, enter: tbEnter };
setInterval(() => { if (document.hidden) return; placeCursor(); }, 400);
setTimeout(sync, 0);
})();
