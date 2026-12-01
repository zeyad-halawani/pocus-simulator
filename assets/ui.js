/* POCUS simulator v2 — UI: knobs, panels, gallery, keyboard, update loop. */
(function(){
'use strict';
const A = window.APP, D = A.D, S = A.S;
const { $, $$, esc, clamp } = A;
const t = (k, f) => A.t(k, f);

/* ---------- toast / modal ---------- */
let tt; A.toast = function (x) { const e = $('#toast'); e.textContent = x; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2300); };
A.openModal = id => { $('#' + id).hidden = false; };
A.closeModals = () => $$('.modal').forEach(m => m.hidden = true);
$$('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m || (e.target.hasAttribute && e.target.hasAttribute('data-close'))) m.hidden = true; }));

/* ---------- knobs ---------- */
const ICON = { linear: '<svg viewBox="0 0 40 40"><rect x="13" y="4" width="14" height="22" rx="4" fill="#e8f4f1"/><rect x="9" y="26" width="22" height="8" rx="2" fill="#5cc3aa"/><circle cx="12" cy="30" r="2.4" fill="#FF8E7E"/></svg>',
  curvilinear: '<svg viewBox="0 0 40 40"><rect x="14" y="4" width="12" height="18" rx="4" fill="#e8f4f1"/><path d="M7 26 Q20 18 33 26 L31 32 Q20 27 9 32 Z" fill="#5cc3aa"/><circle cx="10" cy="28" r="2.4" fill="#FF8E7E"/></svg>',
  phased: '<svg viewBox="0 0 40 40"><rect x="14" y="4" width="12" height="22" rx="4" fill="#e8f4f1"/><rect x="13" y="26" width="14" height="7" rx="3" fill="#5cc3aa"/><circle cx="15" cy="29.5" r="2.2" fill="#FF8E7E"/></svg>' };
function buildKnobs() {
  const IMT = { B: 'B-mode (2D)', M: 'M-mode: motion along one line over time (X)', CD: 'Colour Doppler: direction + mean velocity (D cycles)', PD: 'Power Doppler: amplitude only, no direction', PW: 'Pulsed-wave spectral Doppler at a sample gate' };
  $('#imodes').innerHTML = `<span class="dhint">${esc(t('dopCtl', 'Doppler / M-mode controls'))}</span>
   <button class="chip" id="btnPhantom" aria-pressed="false" title="SIMULATED vessel phantom for Doppler physics">${esc(t('phantom', 'Doppler phantom'))}</button>
   <span class="dctl" id="dCtl"></span>`;
  const KN = (id, k, lab) => `<div class="rkw"><div class="rk" id="${id}" data-k="${k}" tabindex="0" role="slider" aria-label="${esc(lab)}" title="${esc(lab)}: drag, mouse wheel or arrow keys"><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle class="rk-skirt" r="47"/><g class="rk-ticks"></g><circle class="rk-cap" r="33"/><circle class="rk-grip" r="27"/><line class="rk-ind" x1="0" y1="-12" x2="0" y2="-29"/></svg></div><span class="rk-l">${esc(lab)}</span><output class="rk-v" data-for="${k}"></output></div>`;
  const KEY = (id, lab, title, cls) => `<button class="ck ${cls || ''}" id="${id}" title="${esc(title)}"><i class="led"></i><span>${esc(lab)}</span></button>`;
  $('#knobs').innerHTML = `<div class="console" dir="ltr" aria-label="${esc(t('consoleL', 'Ultrasound machine console'))}">
  <div class="c-row c-top">
   <div class="c-blk"><span class="c-h">${esc(t('cProbe', 'Probe'))}</span><div class="c-keys" id="cProbeKeys">${Object.keys(D.PROBES).map(k => `<button class="ck sel" data-cp="${k}" title="${esc(D.PROBES[k].desc)}"><i class="led"></i><span>${esc({ linear: 'L 12-5', curvilinear: 'C 5-2', phased: 'P 4-1' }[k] || k)}</span><small>${esc(D.PROBES[k].name)}</small></button>`).join('')}</div></div>
   <div class="c-blk"><span class="c-h">${esc(t('presets', 'Preset'))}</span><div class="c-keys presets" id="presetBtns">${Object.keys(D.PRESETS).map(k => `<button class="ck sel pbtn" data-p="${k}" title="${D.PRESETS[k].dotRight ? 'Dot screen-right (cardiology)' : 'Dot screen-left (radiology)'}"><i class="led"></i><span>${esc(D.PRESETS[k].name)}</span></button>`).join('')}</div></div>
   <div class="c-blk"><span class="c-h">${esc(t('cMode', 'Mode'))}</span><div class="c-keys im" id="imSeg">${[['B', 'B'], ['M', 'M'], ['CD', t('cdL', 'Color')], ['PW', 'PW'], ['PD', t('pdL', 'Power')]].map(([k, l]) => `<button class="ck mode" data-im="${k}" title="${esc(IMT[k])}"><i class="led"></i><span>${esc(l)}</span></button>`).join('')}</div></div>
  </div>
  <div class="c-row c-main">
   <div class="c-blk tgcbank"><span class="c-h">TGC</span><div class="tgcs">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<label class="tgcs-s" title="TGC ${i === 0 ? 'near field' : i === 7 ? 'far field' : 'band ' + (i + 1)}"><input type="range" class="tgcR" data-i="${i}" min="0" max="100" aria-label="TGC band ${i + 1} of 8 (top = near field)"></label>`).join('')}</div><span class="c-sub">${esc(t('tgcNF', 'near field ↑ · far ↓ · gain →'))}</span></div>
   <div class="c-blk knobsblk">
    <div class="rk-col">${KN('rkDepth', 'depth', t('depth', 'Depth'))}<div class="rk-keys"><button class="cb sm" id="depthDn" aria-label="Less depth">−</button><output id="depthOut"></output><button class="cb sm" id="depthUp" aria-label="More depth">+</button></div></div>
    <div class="rk-col">${KN('rkGain', 'gain', t('gain', 'Gain'))}<div class="rk-keys"><button class="cb sm" id="gainDn" aria-label="Gain down">−</button><button class="cb sm" id="gainUp" aria-label="Gain up">+</button></div></div>
    <div class="rk-col">${KN('rkFocus', 'focus', t('focus', 'Focus'))}</div>
    <div class="rk-col sm">${KN('rkZoom', 'zoom', t('zoom', 'Zoom'))}<div class="rk-keys"><button class="cb sm" id="zDn">−</button><output id="zOut"></output><button class="cb sm" id="zUp">+</button></div></div>
    <div class="rk-col sm">${KN('rkDr', 'dr', t('dr', 'Dyn. range'))}<output id="drOut" hidden></output></div>
    <div class="sr-only"><input type="range" id="gain" min="0" max="100" step="1" aria-label="Gain"><input type="range" id="focus" min="5" max="95" step="1" aria-label="Focus depth"><input type="range" id="dr" min="30" max="90" step="5" aria-label="Dynamic range"></div>
   </div>
   <div class="c-blk tbblk">
    <div class="tball" id="tball" title="${esc(t('tbT', 'Trackball: moves the caliper / annotation cursor, the colour box, PW gate or M-line; scrolls the cine when frozen'))}"><div class="tball-ball"></div></div>
    <div class="tb-keys">${KEY('btnSet', t('kSet', 'Set'), 'Set: place the caliper point / annotation / zoom centre at the trackball cursor', 'set')}${KEY('btnEnter', t('kEnter', 'Enter'), 'Enter: finish the current measurement and leave the tool', 'set')}</div>
    <div class="cg cine" id="cineG"><button class="cb sm" id="cineB" title="Previous frame ([)">◀</button><input type="range" id="cine" min="-3" max="0" step="0.0333" value="0" aria-label="Cine scroll-back (seconds)"><button class="cb sm" id="cineF" title="Next frame (])">▶</button><output id="cineOut">0.0 s</output></div>
   </div>
   <div class="c-blk fkeys">
    ${KEY('btnCal', t('kMeasure', 'Measure'), 'Calipers (G): Set two points with the trackball or click the image', '')}
    ${KEY('btnBlad', t('kCalc', 'Calc'), 'Calc: bladder volume package — W (transverse) + L, H (sagittal)', '')}
    ${KEY('btnAnnot', t('annot', 'Annot'), 'Annotate (A): type a label on the image', '')}
    ${KEY('btnLabels', t('labels', 'Labels'), 'Anatomy / findings labels overlay (L)', '')}
    ${KEY('btnBM', t('bmark', 'Body mark'), 'Body-marker pictogram', '')}
    ${KEY('btnZoomTool', t('kZoomK', 'Zoom ⌖'), 'Write zoom: Set the zoom centre on the image', '')}
    ${KEY('btnHarm', 'THI', 'Tissue harmonic imaging (H): more contrast, less speckle, less penetration', '')}
    ${KEY('btnDual', t('dual', 'Dual'), 'Dual screen (Y)', '')}
    ${KEY('btnReal', t('realRef', 'Real ref'), 'Blend the REAL reference clip near the ideal pose. Off = SIMULATED volumetric model only.', '')}
    ${KEY('btnClear', t('clear', 'Clear'), 'Clear measurements and annotations', '')}
    ${KEY('btnClip', t('clip', 'Clip'), 'Store a 3-s clip (E)', 'store')}
    ${KEY('btnSave', t('kStore', 'Store'), 'Store / save frame (S)', 'store')}
    <button class="ck freeze" id="btnFreeze" title="Freeze (F)">${esc(t('freeze', 'Freeze'))}</button>
   </div>
  </div></div>`;
  $$('.pbtn').forEach(b => b.onclick = () => { S.preset = b.dataset.p; S.depth = D.PRESETS[S.preset].depth; A.update(); A.modeEvent('preset'); });
  $('#probeBtns').innerHTML = Object.keys(D.PROBES).map(k => `<button class="prb" data-p="${k}" title="${esc(D.PROBES[k].desc)}">${ICON[k]}<span>${esc(D.PROBES[k].name)}</span></button>`).join('');
  $$('.prb,[data-cp]').forEach(b => b.onclick = () => { S.probe = b.dataset.p || b.dataset.cp; A.drawProbe(); A.update(); A.modeEvent('probe'); });
  $('#depthDn').onclick = () => setDepth(S.depth - 1); $('#depthUp').onclick = () => setDepth(S.depth + 1);
  $('#gain').oninput = e => { S.gain = +e.target.value; A.update(); A.modeEvent('gain'); };
  $('#gainDn').onclick = () => setGain(S.gain - 5); $('#gainUp').onclick = () => setGain(S.gain + 5);
  $$('.tgcR').forEach(r => r.oninput = () => { S.tgc[+r.dataset.i] = +r.value; A.update(); A.modeEvent('tgc'); });
  $('#focus').oninput = e => { S.focus = +e.target.value / 100; A.update(); A.modeEvent('focus'); };
  $('#dr').oninput = e => { S.dr = +e.target.value; A.update(); A.modeEvent('dr'); A.progress.skill('dr'); };
  $('#btnHarm').onclick = toggleHarm;
  $('#zDn').onclick = () => setZoomW(S.wz - .25); $('#zUp').onclick = () => setZoomW(S.wz + .25);
  $('#btnZoomTool').onclick = () => setTool(S.tool === 'zoom' ? null : 'zoom');
  $('#btnFreeze').onclick = () => A.setFrozen(!S.frozen);
  $('#cine').oninput = e => { A.cine(+e.target.value); A.update(); };
  $('#cineB').onclick = () => { A.cine(S.cine - 1 / 30); A.update(); }; $('#cineF').onclick = () => { A.cine(S.cine + 1 / 30); A.update(); };
  $('#btnSave').onclick = A.saveFrame; $('#btnClip').onclick = A.saveClip;
  $('#btnLabels').onclick = toggleLabels;
  $('#btnReal').onclick = () => { S.blendReal = S.blendReal === false; A.toast(S.blendReal === false ? 'Real reference OFF — SIMULATED volumetric model only' : 'Real reference ON near the ideal pose'); A.update(); };
  $('#btnCal').onclick = () => setTool(S.tool === 'cal' ? null : 'cal');
  $('#btnBlad').onclick = () => A.bladderTool(!S.bladder);
  $('#btnAnnot').onclick = () => setTool(S.tool === 'annot' ? null : 'annot');
  $('#btnBM').onclick = () => { S.bmark = !S.bmark; A.update(); A.progress.skill('bmark'); };
  $('#btnDual').onclick = () => A.dualToggle();
  $('#btnClear').onclick = () => { S.meas = []; S.annots = []; A.update(); };
  $$('#imSeg button').forEach(b => b.onclick = () => setIMode(b.dataset.im));
  $('#btnPhantom').onclick = () => setPhantom(!S.phantom);
  $('#rotL').onclick = e => A.rotate(e.shiftKey ? -5 : -15); $('#rotR').onclick = e => A.rotate(e.shiftKey ? 5 : 15); $('#rotFlip').onclick = () => A.rotate(180);
  $$('[data-nudge]').forEach(b => b.onclick = () => A.nudge(b.dataset.nudge));
  $('#tilt').oninput = e => { S.tilt = +e.target.value; A.drawProbe(); A.update(); A.modeEvent('tilt'); };
  $('#rock').oninput = e => { S.rock = +e.target.value; A.drawProbe(); A.update(); A.modeEvent('rock'); };
  $('#press').oninput = e => { S.press = +e.target.value / 100; S.pressTarget = null; A.drawProbe(); A.update(); A.modeEvent('press'); };
  $('#btnShow').onclick = () => { const v = A.currentTargetView(); if (v) A.showGhost(v.v, v.h); else A.toast('Choose a window from the list (or a lesson) first.'); };
  $$('#sideSeg button').forEach(b => b.onclick = () => { A.setSide(b.dataset.side); A.setZoom(b.dataset.side === 'back' ? 'torso' : S.zoom); });
  $$('#zoomSeg button').forEach(b => b.onclick = () => A.setZoom(b.dataset.zoom));
  $('#btnWin').onclick = () => { S.showWin = !S.showWin; A.update(); };
  $('#btnLm').onclick = () => { S.showLm = !S.showLm; A.svg.classList.toggle('showlm', S.showLm); $('#btnLm').setAttribute('aria-pressed', S.showLm); };
  $('#btnProj').onclick = toggleProj; $('#btnFull').onclick = toggleFull; $('#btnHelp').onclick = () => A.openModal('help');
  $('#btnLang').onclick = () => setLang(A.LANG === 'ar' ? 'en' : 'ar');
  $$('.tab').forEach(x => x.onclick = () => A.setMode(x.dataset.mode));
  renderDCtl();
}
function setLang(l) { A.applyLang(l); S.lang = l; buildKnobs(); A.drawBody(); A.setMode(S.pageMode || S.mode, { keep: true }); A.update(); A.progress.skill(l === 'ar' ? 'arabic' : null); }
A.setLang = setLang;
function renderDCtl() {
  const c = $('#dCtl'); let h = '';
  if (S.imode === 'CD' || S.imode === 'PD') h = `<label class="cg"><span class="cl">${esc(t('colScale', 'Scale/PRF'))}</span><input type="range" id="cdScale" min="5" max="120" step="1" value="${S.cd.scale}"><output id="cdScaleO">±${S.cd.scale}</output></label>
   <label class="cg"><span class="cl">${esc(t('colGain', 'Colour gain'))}</span><input type="range" id="cdGain" min="0" max="100" step="1" value="${S.cd.gain}"><output id="cdGainO">${S.cd.gain}</output></label>` +
   (S.imode === 'CD' ? `<div class="cg"><span class="cl">${esc(t('steer', 'Steer'))}</span><div class="seg" id="steerSeg">${[-20, 0, 20].map(v => `<button data-st="${v}" class="${S.cd.steer === v ? 'on' : ''}">${v > 0 ? '+' : ''}${v}°</button>`).join('')}</div></div><button class="chip ${S.cd.inv ? 'on' : ''}" id="cdInv">${esc(t('invert', 'Invert'))}</button>` : '');
  else if (S.imode === 'PW') h = `<label class="cg"><span class="cl">${esc(t('angle', 'Angle'))}</span><input type="range" id="pwAng" min="0" max="80" step="1" value="${S.pw.ang}"><output id="pwAngO">${S.pw.ang}°</output></label>
   <label class="cg"><span class="cl">${esc(t('scale', 'Scale'))}</span><input type="range" id="pwScale" min="10" max="200" step="5" value="${S.pw.scale}"><output id="pwScaleO">±${S.pw.scale}</output></label>
   <div class="cg"><span class="cl">${esc(t('steer', 'Steer'))}</span><div class="seg" id="steerSeg">${[-20, 0, 20].map(v => `<button data-st="${v}" class="${S.cd.steer === v ? 'on' : ''}">${v > 0 ? '+' : ''}${v}°</button>`).join('')}</div></div>
   <button class="ab sm" id="pwAug" title="Squeeze the calf: venous augmentation (SIMULATED)">${esc(t('augment', 'Augment'))}</button>`;
  else if (S.imode === 'M') h = `<label class="cg"><span class="cl">${esc(t('speed', 'Sweep'))}</span><input type="range" id="mmSpeed" min="1" max="4" step="1" value="${S.mm.speed}"></label><span class="muted">Drag on the image to move the M-line.</span>`;
  c.innerHTML = h;
  const on = (id, f) => { const e = $('#' + id); if (e) e.oninput = f; };
  on('cdScale', e => { S.cd.scale = +e.target.value; $('#cdScaleO').textContent = '±' + S.cd.scale; A.update(); A.modeEvent('cdScale'); });
  on('cdGain', e => { S.cd.gain = +e.target.value; $('#cdGainO').textContent = S.cd.gain; A.update(); A.modeEvent('cdGain'); });
  on('pwAng', e => { S.pw.ang = +e.target.value; $('#pwAngO').textContent = S.pw.ang + '°'; A.update(); A.modeEvent('pwAng'); });
  on('pwScale', e => { S.pw.scale = +e.target.value; $('#pwScaleO').textContent = '±' + S.pw.scale; A.resetStrips(); A.update(); A.modeEvent('pwScale'); });
  on('mmSpeed', e => { S.mm.speed = +e.target.value; });
  $$('#steerSeg button').forEach(b => b.onclick = () => { S.cd.steer = +b.dataset.st; renderDCtl(); A.update(); A.modeEvent('steer'); });
  const inv = $('#cdInv'); if (inv) inv.onclick = () => { S.cd.inv = !S.cd.inv; renderDCtl(); A.update(); A.modeEvent('invert'); };
  const aug = $('#pwAug'); if (aug) aug.onclick = () => { S.pw.augT = performance.now() / 1000; A.modeEvent('augment'); A.progress.skill('augment'); };
}
A.renderDCtl = renderDCtl;
function setIMode(m) {
  if (S.dual && m !== 'B') { S.dual = null; }
  S.imode = m; A.resetStrips(); renderDCtl(); A.update(); A.modeEvent('imode');
  if (m !== 'B') A.progress.skill({ M: 'mmode', CD: 'colour', PD: 'power', PW: 'pw' }[m]);
}
function setPhantom(on) { S.phantom = on; if (on) { S.dual = null; if (S.imode === 'B' || S.imode === 'M') { S.imode = 'CD'; } S.depth = 3; S.probe = 'linear'; A.drawProbe(); if (S.mode === 'free' || S.mode === 'lecture') setTimeout(() => { A.placeOnVessel && A.placeOnVessel('artery'); A.update(); }, 120); } A.resetStrips(); renderDCtl(); A.update(); A.modeEvent('phantom'); }
A.setIMode = setIMode; A.setPhantom = setPhantom;
function setDepth(d) { S.depth = clamp(d, 1, 12); A.update(); A.modeEvent('depth'); }
function setGain(g) { S.gain = clamp(g, 0, 100); A.update(); A.modeEvent('gain'); }
function setZoomW(z) { S.wz = clamp(Math.round(z * 4) / 4, 1, 3); A.update(); A.modeEvent('zoom'); if (S.wz > 1) A.progress.skill('zoom'); }
function toggleHarm() { S.harm = !S.harm; A.update(); A.modeEvent('harm'); A.progress.skill('harm'); }
function toggleLabels() { S.labels = !S.labels; A.update(); A.modeEvent('labels'); }
function setTool(tl) { S.tool = tl; $('#annInput').hidden = true; A.update(); if (tl === 'cal') { A.toast('Calipers: click two points (drag the crosses to adjust).'); A.progress.skill('cal'); } if (tl === 'annot') A.toast('Annotate: click the image, type, press Enter.'); if (tl === 'zoom') A.toast('Click the image to set the zoom centre.'); }
Object.assign(A, { setDepth, setGain, setZoomW, toggleHarm, toggleLabels, setTool });
A.togglePress = function () { S.pressTarget = S.press > .4 ? 0 : .85; A.modeEvent('press'); };
A.syncFine = function () { $('#press').value = Math.round(S.press * 100); $('#pressOut').textContent = Math.round(S.press * 100); A.drawProbe(); };
function toggleProj() { const on = document.documentElement.classList.toggle('proj'); $('#btnProj').classList.toggle('on', on); setTimeout(A.update, 60); A.toast(on ? 'Projector mode on (P)' : 'Projector mode off'); }
function toggleFull() { const de = document.documentElement, fe = document.fullscreenElement || document.webkitFullscreenElement; if (!fe) { const r = de.requestFullscreen || de.webkitRequestFullscreen; if (r) { try { const pr = r.call(de); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} } else A.toast('Fullscreen is not available in this browser (on iPhone: Share → Add to Home Screen).'); } else { const x = document.exitFullscreen || document.webkitExitFullscreen; if (x) { try { const pr = x.call(document); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} } } }
document.addEventListener('fullscreenchange', () => $('#btnFull').classList.toggle('on', !!document.fullscreenElement));
A.toggleProj = toggleProj;

/* ---------- bladder volume tool ---------- */
A.bladderTool = function (on) {
  if (!on) { S.bladder = null; if (S.dual && S.dual.bladder) S.dual = null; S.tool = null; A.update(); return; }
  S.bladder = { k: .52 }; S.imode = 'B'; renderDCtl();
  S.dual = { bladder: true, left: A.staticSpec('bl-trans', 'bladder', 'curvilinear'), right: A.staticSpec('bl-sag', 'bladder', 'curvilinear'), labelL: 'TRANSVERSE → W', labelR: 'SAGITTAL → L, H' };
  S.meas = S.meas.filter(m => !/^[WLH]$/.test(m.tag || '')); S.tool = 'cal';
  A.toast('Bladder volume: measure W on the transverse image, then L and H on the sagittal image.'); A.update(); A.modeEvent('bladder');
};
function bladderVals() { const v = {}; for (const m of S.meas) if (m.b && m.cm && /^[WLH]$/.test(m.tag || '')) v[m.tag] = m; return v; }
A.calTag = function () { if (!S.bladder) return null; const v = bladderVals(); return !v.W ? 'W' : !v.L ? 'L' : !v.H ? 'H' : null; };
A.onMeasure = function (m) {
  if (S.bladder && m.tag) { const want = m.tag === 'W' ? 'L' : 'R'; if (S.dual && S.dual.bladder && m.pane !== want) { S.meas = S.meas.filter(x => x !== m); A.toast(m.tag === 'W' ? 'Width is measured on the TRANSVERSE image (left).' : 'Length and height (depth) are measured on the SAGITTAL image (right).'); A.update(); return; } }
  A.modeEvent('measure'); A.update();
};
A.bladderResult = function () { const v = bladderVals(); if (!(v.W && v.L && v.H)) return null; const k = S.bladder ? S.bladder.k : .52; return { W: v.W.cm, L: v.L.cm, H: v.H.cm, k, vol: v.W.cm * v.L.cm * v.H.cm * k }; };
function measHTML() {
  const ms = S.meas.filter(m => m.b && m.cm != null);
  let h = '';
  if (ms.length) h += ms.map((m, i) => `<div><b>${esc(m.tag || 'D' + (i + 1))}</b> ${m.approx ? '≈' : ''}${m.cm.toFixed(2)} cm${m.approx ? ' <span class="muted">(uncalibrated: sim scale)</span>' : ''}</div>`).join('');
  if (S.bladder) {
    const v = bladderVals(), r = A.bladderResult(), nx = A.calTag();
    h += `<div class="bv"><b>Bladder volume</b> ≈ L × W × H × <select id="bvK"><option value=".52" ${S.bladder.k === .52 ? 'selected' : ''}>0.52 (π/6, handbook)</option><option value=".72" ${S.bladder.k === .72 ? 'selected' : ''}>0.72 (Bih 1998)</option></select>`;
    h += `<div>W ${v.W ? v.W.cm.toFixed(2) : '—'} · L ${v.L ? v.L.cm.toFixed(2) : '—'} · H ${v.H ? v.H.cm.toFixed(2) : '—'} cm</div>`;
    h += r ? `<div class="bvr">≈ ${Math.round(r.vol)} mL</div>` : `<div class="muted">Next: measure <b>${nx}</b> ${nx === 'W' ? 'on the transverse image' : 'on the sagittal image'}.</div>`;
    h += `<small>Coefficients vary (shape, device, study); no retention / PVR cut-off is given — use local criteria. Practice images: a diverticulum case (source).</small></div>`;
  }
  return h;
}

/* ---------- gallery / viewer ---------- */
A.renderGallery = function () {
  const g = $('#gallery'); g.innerHTML = ''; $('#galCount').textContent = A.shots.length;
  if (!A.shots.length) { g.innerHTML = '<p class="muted">Save (S) a frame or a 3-s clip (E).</p>'; return; }
  A.shots.slice(0, 12).forEach((s, i) => { const w = A.el('div', { class: 'gi' + (s.kind !== 'img' ? ' clip' : '') }); s.c.title = s.meta.title + ' · ' + s.meta.time; w.appendChild(s.c); w.onclick = () => openViewer(i); g.appendChild(w); });
};
let flipT = null;
function openViewer(i) {
  const s = A.shots[i]; clearInterval(flipT);
  const vb = $('#viewerBody'); vb.innerHTML = `<h2>${esc(s.meta.title)} <small class="muted">${esc(s.meta.time)}</small></h2>`;
  let exportable = true;
  if (s.kind === 'clip') { const v = A.el('video', { controls: '', loop: '', autoplay: '', muted: '', playsinline: '', src: s.url }); v.muted = true; vb.appendChild(v); }
  else if (s.kind === 'flip') { const c = document.createElement('canvas'); c.width = s.frames[0].width; c.height = s.frames[0].height; const x = c.getContext('2d'); let k = 0; flipT = setInterval(() => { x.drawImage(s.frames[k++ % s.frames.length], 0, 0); }, 125); vb.appendChild(c); exportable = A.canExport(s.frames[0]); }
  else { const c = document.createElement('canvas'); c.width = s.c.width; c.height = s.c.height; c.getContext('2d').drawImage(s.c, 0, 0); vb.appendChild(c); exportable = A.canExport(s.c); }
  vb.insertAdjacentHTML('beforeend', `<p class="muted">Source: ${esc(s.meta.credit)}${s.meta.meas.length ? '<br>Measurements: ' + esc(s.meta.meas.join(' · ')) : ''}</p>`);
  $('#viewerNote').textContent = exportable ? '' : 'Opened from a file (file://): the browser blocks exporting images drawn from local files. Use “Print / Save as PDF”, take a screenshot, or serve the folder (see README: python3 -m http.server) to download PNG/WebM.';
  $('#viewerDl').hidden = !exportable && s.kind !== 'clip';
  $('#viewerDl').onclick = () => {
    try {
      const a = document.createElement('a');
      if (s.kind === 'clip') { a.href = s.url; a.download = 'pocus-sim-clip-' + Date.now() + '.' + (s.ext || 'webm'); }
      else { a.href = (s.kind === 'flip' ? s.frames[0] : s.c).toDataURL('image/png'); a.download = 'pocus-sim-' + Date.now() + '.png'; }
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { $('#viewerNote').textContent = 'Download blocked by the browser on file://. Use Print / Save as PDF.'; }
  };
  $('#viewerPrint').onclick = () => { document.body.classList.add('print-viewer'); setTimeout(() => { window.print(); document.body.classList.remove('print-viewer'); }, 50); };
  A.openModal('viewer');
}

/* ---------- info / variants ---------- */
let lastVarSig = '';
function renderVariants(v) {
  const box = $('#variants');
  const sig = (S.quizShow ? 'q' : v || '-') + ':' + (v ? (S.vIdx[v] || 0) : '') + ':' + (S.override ? S.override.m : '') + S.mode + S.phantom + (S.dual ? 'd' : '');
  if (sig === lastVarSig) return; lastVarSig = sig;
  if (S.phantom) { box.innerHTML = '<span class="vl">SIMULATED Doppler phantom — artery (top) and vein (deeper). Not anatomy. Real Doppler examples:</span>' + ['cd-carotid-box', 'cd-carotid-flow', 'pw-carotid', 'pw-kidney', 'cd-kidney-hydro', 'cfv-dvt-doppler', 'sfv-dvt-doppler'].map(id => `<button class="vchip ref" data-ref="${id}">${esc(D.M[id].title.replace('REAL ', ''))}</button>`).join(''); box.querySelectorAll('[data-ref]').forEach(b => b.onclick = () => A.showRef(b.dataset.ref)); return; }
  if (!v || S.quizShow || S.override || S.mode === 'quiz') { box.innerHTML = S.override ? '<span class="vl">Image fixed for this step (fictional case / protocol).</span>' : (S.mode === 'quiz' ? '<span class="vl">Quiz in progress — image choice locked.</span>' : '<span class="vl">Place the probe on a window to choose its real clip / still.</span>'); return; }
  const V = D.V[v]; let lastG = null, h = `<span class="vl">${esc(V.short)}:</span>`;
  V.variants.forEach((id, i) => { const m = D.M[id]; if (m.grp && m.grp !== lastG) { h += `<span class="vg">${esc(m.grp)}</span>`; lastG = m.grp; } h += `<button class="vchip ${m.finding === 'abnormal' ? 'abn' : m.finding === 'normal' ? 'nor' : ''} ${(S.vIdx[v] || 0) === i ? 'on' : ''}" data-i="${i}" title="${esc(m.cap)}">${m.type === 'clip' ? '▶ ' : ''}${esc(m.title.replace(/ \((still|stills|clip)\)/, ''))}</button>`; });
  if (V.missingSome) h += `<span class="vchip na" title="${esc(V.missingSome)}">✕ ${esc(V.missingSome.split(':')[0])}: no image yet</span>`;
  box.innerHTML = h;
  box.querySelectorAll('.vchip[data-i]').forEach(b => b.onclick = () => { S.vIdx[v] = +b.dataset.i; S.press = 0; S.meas = []; if (S.frozen) A.setFrozen(false); A.syncFine(); A.update(); A.modeEvent('variant'); });
}
A.showRef = function (id) { const m = D.M[id], cr = D.CR[m.cr]; A.progress && A.progress.skill('realDoppler'); const vb = $('#viewerBody'); vb.innerHTML = `<h2>${esc(m.title)}</h2><img src="${m.src}" alt="${esc(m.title)}" style="width:100%;border-radius:10px;background:#000"><p>${esc(m.cap)}</p><p class="muted">Source: ${esc(cr.t)} (${esc(cr.l)})${cr.u ? ` · <a href="${cr.u}" target="_blank" rel="noopener">source page</a>` : ''}</p>`; $('#viewerNote').textContent = 'REAL image (not simulated).'; $('#viewerDl').hidden = true; $('#viewerPrint').onclick = () => window.print(); A.openModal('viewer'); A.progress.skill('realDoppler'); };
let lastInfo = '';
function renderInfo(E) {
  const box = $('#infoPanel');
  const st = (ok, tx) => `<span class="st ${ok === true ? 'ok' : ok === 'mid' ? 'mid' : ok === false ? 'bad' : ''}">${tx}</span>`;
  let h = '';
  if (S.phantom) h = `<h3>Doppler phantom <span class="badge sim">SIMULATED</span></h3><p class="muted">Artery (upper tube) flows left → right; vein (deeper) flows right → left; both slope 10° downward to the right. Beam straight down = nearly 90° to flow → weak colour. Steer, then fix aliasing with the scale.</p><div class="kv"><b>Colour</b>BART: Blue Away, Red Toward the probe. Colour = direction, not artery vs vein (handbook).</div><div class="kv"><b>Power</b>Amplitude only: no direction; more sensitive to slow flow (handbook).</div><div class="kv"><b>PW</b>Gate in the vessel, angle-correct line parallel to the wall, scale to fit the waveform. Waveforms are schematic.</div>`;
  else if (S.quizShow) { const v = S.quizShow.v; h = `<h3>Quiz image</h3><p class="muted">${v && !S.quizShow.hideWin ? 'Window: ' + esc(D.V[v].name) : 'Interpret the real image, then answer.'}</p>`; }
  else if (!E.h || E.zone === 'none' || E.zone === 'unplaced') h = `<h3>${esc(t('probe101', 'Probe 101'))}</h3><div class="kv"><b>Probe</b>${esc(D.PROBES[S.probe].name)} — ${esc(D.PROBES[S.probe].desc)}</div><div class="kv"><b>Marker = dot</b>Whatever is under the marker side appears on the dot side of the screen. Radiology presets: dot screen-left. Cardiac preset: dot screen-right.</div><div class="kv"><b>Probe moves</b>Slide · Fan/tilt · Rock · Rotate · Pressure (handbook ch.3). Use the sliders under the body, the red handle, or Shift + arrows.</div><div class="kv"><b>Fix-it order</b>Probe + preset → depth → gain → TGC → focus → freeze · measure · save.</div>`;
  else {
    const V = E.V, m = E.M;
    h = `<div class="vname">${esc(V.name)}</div><div class="status">` + st(E.probe === 'best' ? true : E.probe === 'ok' ? 'mid' : false, 'Probe') + st(E.presetOk ? true : 'mid', 'Preset') + st(E.zone === 'on' ? true : false, E.zone === 'on' ? 'On window' : 'Near') + st(E.orient === 'off' ? false : E.mirrored ? false : true, 'Marker') + st(E.depthOk, 'Depth') + st(E.gainOk, 'Gain') + st(E.focusOk ? true : 'mid', 'Focus') + st(E.q > .8 ? true : E.q > .5 ? 'mid' : false, 'Plane ' + Math.round(E.q * 100) + '%') + (E.rib ? st(false, 'Rib') : '') + (V.gas ? st(E.gas < .1 ? true : false, 'Gas') : '') + (E.compressible ? st(E.compressed ? true : 'mid', 'Pressure') : '') + `</div>` +
      `<div class="kv"><b>Where</b>${esc(V.place)}</div><div class="kv"><b>Marker</b>${esc(V.marker)}</div>` +
      `<div class="kv"><b>Probe</b>${V.probes.best.map(p => D.PROBES[p].name).join(' or ')}${V.probes.ok.length ? ' (' + V.probes.ok.map(p => D.PROBES[p].name).join(', ') + ' OK)' : ''} · preset ${V.presets.map(p => D.PRESETS[p].name).join(' / ')}</div>` +
      `<div class="kv"><b>You should see</b></div><ul class="see">${V.see.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` +
      (m && m.cal ? `<p class="muted">📏 Calibrated: ${esc(m.cal.src)}.</p>` : m ? '<p class="muted">📏 No on-image scale: calipers show an approximate sim scale (≈).</p>' : '') +
      (V.missingSome ? `<p class="muted">⚠ ${esc(V.missingSome)}</p>` : '') + (V.note ? `<p class="muted">${esc(V.note)}</p>` : '') + refFig(V);
  }
  if (h === lastInfo) return; lastInfo = h; box.innerHTML = h;
}
function refFig(V) {
  if (V.imgKind === 'ai') return `<figure class="ref"><img src="${V.img}" alt="AI-generated illustration of probe placement for ${esc(V.name)}" loading="lazy"><span class="rtag">AI-GENERATED ILLUSTRATION</span><figcaption>Probe placement. AI-generated illustration (not a real patient; Nov 2026), from the beginner deck.</figcaption></figure>`;
  if (V.imgKind === 'real') return `<figure class="ref"><img src="${V.img}" alt="Real photo of probe levels on the leg" loading="lazy" style="max-height:240px;object-fit:contain;background:#000"><span class="rtag real">REAL PHOTO</span><figcaption>${esc(V.imgCap)}</figcaption></figure>`;
  return `<p class="muted">${esc(V.imgNote || '')}</p>`;
}

/* ---------- update (DOM) ---------- */
let pend = false, holdV = null, holdT = 0;
A.update = function () { if (pend) return; pend = true; requestAnimationFrame(doUpdate); };
A.updateNow = function () { pend = true; doUpdate(); };
function doUpdate() {
  pend = false;
  const E = A.evaluate(); S.E = E;
  const m = S.phantom ? D.M.__phantom : S.quizShow ? D.M[S.quizShow.m] : (E.zone === 'on' || E.zone === 'near') ? E.M : null;
  // centre message
  let cm = '';
  if (!S.frozen && !S.phantom && !S.quizShow && !S.dual) {
    if (E.zone === 'unplaced') cm = `<div class="cm"><b>${esc(t('ready', 'Ready'))}</b>${esc(t('readyT', 'Pick a probe, then drag it onto the patient. Highlighted circles are the teaching windows.'))}</div>`;
    else if (E.zone === 'none' && !(A.vol && A.vol.ready)) cm = `<div class="cm"><b>${esc(t('noWin', 'No window here'))}</b>${esc(t('noWinT', 'Gel on, probe down… nothing useful in this spot. Drag toward a highlighted window.'))}</div>`;
  }
  if (A.cardHTML) cm = A.cardHTML;
  $('#cmsg').innerHTML = cm;
  // hints
  let hints = (E.zone === 'on' || E.zone === 'near') && !S.quizShow && !S.phantom && !S.dual ? E.hints.slice(0, A.isPhone() ? 2 : 3) : [];
  if (S.frozen) hints = [{ t: 'Frozen — scroll the cine, measure, or press F to go live.', c: '' }];
  if (S.tool === 'cal') hints.unshift({ t: S.bladder ? 'Bladder: measure ' + (A.calTag() || 'done') + (A.calTag() === 'W' ? ' (transverse)' : A.calTag() ? ' (sagittal)' : '') : 'Calipers: click two points; drag a cross to adjust.', c: 'ok' });
  if (S.mode === 'quiz' && S.quizShow) hints = S.tool === 'cal' ? hints.slice(0, 1) : [];
  if (S.lecture) hints = hints.slice(0, 1);
  $('#hintbar').innerHTML = hints.map(h => `<div class="${h.c}">${esc(h.t)}</div>`).join('');
  // tags
  const tag = $('#mtag');
  if (A.volTagOn && !S.phantom && !S.quizShow) { /* tag owned by the volume renderer */ }
  else if (m) { tag.textContent = m.phantom ? 'SIMULATED PHANTOM' : m.type === 'model' ? 'SIMULATED MODEL' : (m.type === 'clip' ? 'REAL CLIP' + (S.frozen ? ' · FROZEN' : E.sweep && Math.abs(S.tilt) > 1 ? ' · SCRUB' : m.press ? ' · PRESSURE-DRIVEN' : ' · LOOPING') : 'REAL IMAGE · STILL') + (m.finding === 'abnormal' ? ' · ABNORMAL' : ''); tag.className = 'mtag' + (m.finding === 'abnormal' ? ' abn' : '') + (m.phantom ? ' sim' : ''); } else tag.textContent = '';
  const cr = m && D.CR[m.cr];
  $('#credline').innerHTML = S.dual && S.dual.bladder ? `<b>${esc(D.M['bl-trans'].title)}</b> / <b>${esc(D.M['bl-sag'].title)}</b> — Source: ${esc(D.CR.I42.t)} (${esc(D.CR.I42.l)})` : m ? `<b>${esc(m.title)}</b> — ${esc(m.cap)}${cr ? ` · Source: ${esc(cr.t)} (${esc(cr.l)})` : ''}` : '';
  // looklist
  const ll = $('#looklist'); const V = E.V;
  if (S.labels && m && V && !S.quizShow && !S.phantom && E.zone === 'on' && E.probe !== 'wrong' && !S.lecture) { const hasAnn = m.ann && window.ANN[m.ann] && window.ANN[m.ann].ann; ll.innerHTML = `<b>Look for</b><ul>${V.see.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` + (E.mirrored ? '<small>⚠ Image mirrored: labels follow the anatomy, but left/right on screen is wrong — fix the marker or preset.</small>' : '') + (hasAnn && (A.volW || 0) >= .5 ? '<small>Drawn labels: deck overlays on the REAL image (structures named in the source caption).</small>' : '<small>Labels are computed from the SIMULATED model slice, so they sit exactly on the structures shown. This real clip has no verified overlay, so the real-reference blend pauses while Labels is on.</small>'); ll.classList.add('on'); }
  else ll.classList.remove('on');
  $('#measBox').innerHTML = measHTML(); const sk = $('#bvK'); if (sk) sk.onchange = e => { S.bladder.k = +e.target.value; A.update(); };
  // outputs
  const dcm = A.scr && A.scr.depthCm != null ? ` <small>${A.scr.approx ? '≈' : ''}${A.scr.depthCm.toFixed(0)} cm</small>` : '';
  $('#depthOut').innerHTML = S.depth + dcm; $('#gain').value = S.gain; $$('.tgcR').forEach((r, i) => r.value = S.tgc[i]);
  $('#focus').value = Math.round(S.focus * 100); $('#dr').value = S.dr; $('#drOut').textContent = S.dr; $('#zOut').textContent = '×' + S.wz.toFixed(2).replace(/0$/, '');
  $('#btnHarm').classList.toggle('on', S.harm); $('#btnZoomTool').classList.toggle('on', S.tool === 'zoom');
  $('#btnFreeze').textContent = S.frozen ? t('unfreeze', 'Unfreeze') : t('freeze', 'Freeze'); $('#btnFreeze').classList.toggle('on', S.frozen);
  $('#cine').value = S.cine; $('#cineOut').textContent = S.cine.toFixed(1) + ' s'; $('#cineG').classList.toggle('dis', !S.frozen);
  $('#btnLabels').classList.toggle('on', S.labels); $('#btnReal').classList.toggle('on', S.blendReal !== false); $('#btnCal').classList.toggle('on', S.tool === 'cal'); $('#btnAnnot').classList.toggle('on', S.tool === 'annot'); $('#btnBM').classList.toggle('on', S.bmark); $('#btnDual').classList.toggle('on', !!S.dual); $('#btnBlad').classList.toggle('on', !!S.bladder);
  $$('#imSeg button').forEach(b => b.classList.toggle('on', b.dataset.im === S.imode)); $('#btnPhantom').setAttribute('aria-pressed', S.phantom); $('#btnPhantom').classList.toggle('on', S.phantom);
  $$('.pbtn').forEach(b => b.classList.toggle('on', b.dataset.p === S.preset)); $$('.prb').forEach(b => b.classList.toggle('on', b.dataset.p === S.probe)); $$('[data-cp]').forEach(b => b.classList.toggle('on', b.dataset.cp === S.probe)); A.syncConsole && A.syncConsole();
  $('#tilt').value = S.tilt; $('#tiltOut').textContent = (S.tilt > 0 ? '+' : '') + S.tilt + '°'; $('#rock').value = S.rock; $('#rockOut').textContent = (S.rock > 0 ? '+' : '') + S.rock + '°'; $('#press').value = Math.round(S.press * 100); $('#pressOut').textContent = Math.round(S.press * 100);
  $('#dialProbe').setAttribute('transform', `rotate(${S.theta})`);
  $('#markerTxt').textContent = 'Marker → ' + A.dirName(A.anat(S.theta)) + ' · ' + Math.round(A.anat(S.theta)) + '°';
  $$('.hs').forEach(g => g.classList.toggle('hit', !!(E.h && g.dataset.id === E.h.id && E.zone === 'on')));
  A.svg.classList.toggle('hidewin', !S.showWin); $('#btnWin').setAttribute('aria-pressed', S.showWin);
  $('#screen').classList.toggle('tool-cal', S.tool === 'cal'); $('#screen').classList.toggle('mirrored', !!E.mirrored);
  renderVariants((E.zone === 'on' || E.zone === 'near') ? E.v : null);
  renderInfo(E);
  // progress: a clean, optimised view held for 0.8 s counts as acquired
  if (E.great && !S.quizShow && !S.phantom) { if (holdV !== E.v) { holdV = E.v; holdT = Date.now(); setTimeout(A.update, 850); } else if (Date.now() - holdT > 800) A.progress.view(E.v); } else holdV = null;
  A.modeTick && A.modeTick(E);
}

/* ---------- keyboard ---------- */
const KEYS = [['1 … 9, 0', 'Jump to window (probe, preset, position, marker set correctly)'], ['Shift + 1 … 8', 'Left flank · bladder · femoral · popliteal · aorta sagittal · femoral mid-thigh · LUQ supine · PLAPS supine'], ['Shift + arrows', 'Slide the probe (head / feet / right / left)'], ['← / →', 'Rotate 15° (Alt = 5°)'], ['M', 'Turn probe 180° (marker flip)'], ['T / Shift+T', 'Fan / tilt + / −'], ['R / Shift+R', 'Rock + / − (outside lecture mode)'], ['C', 'Compress (pressure on / off)'],
  ['+ / −', 'Depth'], ['↑ / ↓', 'Gain'], ['H', 'Tissue harmonics'], ['Z / Shift+Z', 'Zoom in / out'], ['L', 'Labels'], ['F', 'Freeze / unfreeze'], ['[ / ]', 'Cine: previous / next frame (frozen)'], ['S', 'Save frame'], ['E', 'Save 3-s clip'], ['G', 'Calipers'], ['A', 'Annotate'], ['Y', 'Dual screen'], ['X', 'M-mode on / off'], ['D', 'Cycle Doppler: colour → power → PW → off'], ['V', 'Next real image for this window'],
  ['B', 'Front / back view'], ['W', 'Show / hide windows'], ['P', 'Projector mode'], ['Shift + F', 'Fullscreen'], ['PageDown / PageUp', 'Lecture: next / previous stop'], ['Q', 'Lecture: audience quiz'], ['Space', 'Lecture: reveal answer'], ['K', 'Lecture: blackout'], ['N', 'Facilitator blind mode (hide names / findings)'], ['O', 'Probe coach on / off'], ['U', 'Machine profile: cart / handheld / older cart'], ['?', 'This help'], ['Esc', 'Close dialogs / tools']];
function renderKeys() { $('#keysList').innerHTML = KEYS.map(k => `<kbd>${esc(k[0])}</kbd><span>${esc(k[1])}</span>`).join('') + '<span></span><span class="muted">Jump keys: ' + D.JUMPS.map(j => `${j.key} ${esc(D.V[j.v].short)}`).join(' · ') + '</span>'; }
renderKeys();
document.addEventListener('keydown', e => {
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return;
  if (e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') { A.closeModals(); if (S.tool) A.setTool(null); if (A.aqClose) A.aqClose(); return; }
  if (!$('#splash').hidden) { if (e.key === 'Enter') $('#splashGo').click(); return; }
  if (A.lectureKey && A.lectureKey(e)) return;
  const dm = /^Digit(\d)$/.exec(e.code);
  if (dm) { if (A.jumpsLocked && A.jumpsLocked()) { A.toast('Jump keys are off during the quiz.'); return; } const key = e.shiftKey ? '⇧' + dm[1] : dm[1]; const j = D.JUMPS.find(j => j.key === key); if (j) { e.preventDefault(); A.jumpTo(j.v, j.h); A.toast(j.key + ' · ' + D.V[j.v].name); } return; }
  const k = e.key;
  if (k === 'F' && e.shiftKey) { toggleFull(); return; }
  if (e.shiftKey && /^Arrow/.test(k)) { e.preventDefault(); A.nudge({ ArrowUp: 'h', ArrowDown: 'f', ArrowLeft: S.side === 'front' ? 'r' : 'l', ArrowRight: S.side === 'front' ? 'l' : 'r' }[k]); return; }
  switch (k.toLowerCase()) {
    case 'l': toggleLabels(); break;
    case 'f': A.setFrozen(!S.frozen); break;
    case 's': A.saveFrame(); break;
    case 'e': A.saveClip(); break;
    case '+': case '=': setDepth(S.depth + 1); break;
    case '-': case '_': setDepth(S.depth - 1); break;
    case 'arrowup': e.preventDefault(); setGain(S.gain + 5); break;
    case 'arrowdown': e.preventDefault(); setGain(S.gain - 5); break;
    case 'arrowleft': e.preventDefault(); A.rotate(e.altKey ? -5 : -15); break;
    case 'arrowright': e.preventDefault(); A.rotate(e.altKey ? 5 : 15); break;
    case 'm': A.rotate(180); break;
    case 'c': A.togglePress(); break;
    case 't': S.tilt = clamp(S.tilt + (e.shiftKey ? -5 : 5), -30, 30); A.drawProbe(); A.update(); A.modeEvent('tilt'); break;
    case 'r': S.rock = clamp(S.rock + (e.shiftKey ? -5 : 5), -30, 30); A.drawProbe(); A.update(); A.modeEvent('rock'); break;
    case 'h': toggleHarm(); break;
    case 'z': setZoomW(S.wz + (e.shiftKey ? -.25 : .25)); break;
    case 'g': A.setTool(S.tool === 'cal' ? null : 'cal'); break;
    case 'a': A.setTool(S.tool === 'annot' ? null : 'annot'); break;
    case 'y': A.dualToggle(); break;
    case 'x': setIMode(S.imode === 'M' ? 'B' : 'M'); break;
    case 'd': setIMode({ B: 'CD', M: 'CD', CD: 'PD', PD: 'PW', PW: 'B' }[S.imode]); break;
    case '[': if (S.frozen) { A.cine(S.cine - 1 / 30); A.update(); } break;
    case ']': if (S.frozen) { A.cine(S.cine + 1 / 30); A.update(); } break;
    case 'v': { const E = S.E; if (E && E.v && !S.override && S.mode !== 'quiz') { const n = D.V[E.v].variants.length; S.vIdx[E.v] = ((S.vIdx[E.v] || 0) + 1) % n; S.press = 0; A.update(); } break; }
    case 'b': A.setSide(S.side === 'front' ? 'back' : 'front'); break;
    case 'w': S.showWin = !S.showWin; A.update(); break;
    case 'p': toggleProj(); break;
    case '?': A.openModal('help'); break;
  }
});
A.buildKnobs = buildKnobs; A.renderKeys = renderKeys;
A.resetVarSig = () => { lastVarSig = ''; lastInfo = ''; };
})();
