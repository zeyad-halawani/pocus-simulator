/* POCUS simulator v2 — modes: free scan, learn (3 levels), quiz (3 levels), fictional cases, protocols, */
/*  lecture mode (presenter + audience quiz), progress tracker, credits. Then boot. */
(function(){
'use strict';
const A = window.APP, D = A.D, S = A.S, C = A.C;
const { $, $$, esc, clamp } = A;
const t = (k, f) => A.t(k, f);
const panel = $('#modePanel');
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const LV = { B: ['lvlB', 'Beginner'], I: ['lvlI', 'Intermediate'], A: ['lvlA', 'Advanced'] };
const lvName = l => t(LV[l][0], LV[l][1]);
const good = (E, v) => E.zone === 'on' && E.v === v && E.orient !== 'off' && !E.mirrored && E.probe !== 'wrong';

/* ---------- progress (localStorage only) ---------- */
const KEY = 'pocusSim.v2.progress';
const P = A.progress = {
  d: { views: {}, skills: {}, lessons: {}, quiz: {}, cases: {}, proto: {}, first: null, last: null },
  load() { try { const x = JSON.parse(localStorage.getItem(KEY) || 'null'); if (x) this.d = Object.assign(this.d, x); } catch (e) {} if (!this.d.first) this.d.first = new Date().toISOString(); },
  save() { this.d.last = new Date().toISOString(); try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) {} },
  mark(sec, k, v) { if (!k) return; if (this.d[sec][k] && v === undefined) return; this.d[sec][k] = v === undefined ? Date.now() : v; this.save(); if (S.mode === 'progress') renderProgress(); },
  view(v) { if (!this.d.views[v]) { this.mark('views', v); A.toast('✓ Skill logged: ' + D.V[v].short); } },
  skill(k) { if (k) this.mark('skills', k); }, has(k) { return !!this.d.skills[k]; },
  lesson(id) { this.mark('lessons', id); }, caseDone(id) { this.mark('cases', id); }, protoDone(id) { this.mark('proto', id); },
  quiz(l, sc, n) { const b = this.d.quiz[l]; if (!b || sc / n > b.s / b.n) { this.d.quiz[l] = { s: sc, n, at: Date.now() }; this.save(); } },
  reset() { this.d = { views: {}, skills: {}, lessons: {}, quiz: {}, cases: {}, proto: {}, first: new Date().toISOString(), last: null }; try { localStorage.removeItem(KEY); } catch (e) {} }
};
P.load();
const SKILLS = [['save', 'Save a frame'], ['clip', 'Save a clip'], ['cine', 'Cine scroll-back'], ['cal', 'Calipers'], ['bladderVol', 'Bladder volume (two planes)'], ['harm', 'Harmonics'], ['dr', 'Dynamic range'], ['zoom', 'Zoom'], ['dual', 'Dual screen'], ['annot', 'Annotate'], ['bmark', 'Body marker'], ['mmode', 'M-mode'], ['colour', 'Colour Doppler'], ['power', 'Power Doppler'], ['pw', 'PW Doppler'], ['augment', 'Venous augmentation'], ['realDoppler', 'Read a REAL Doppler / M-mode image']];

/* ---------- mode switching ---------- */
let L = null, Qz = { active: false }, CS = null, PR = null, LEC = { i: -1 };
A.jumpsLocked = () => S.mode === 'quiz' && Qz.active;
function resetScene() {
  S.override = null; S.quizShow = null; S.ghost = null; A.cardHTML = null;
  if (S.phantom) S.phantom = false; if (S.dual) S.dual = null; S.bladder = null; S.tool = null; S.imode = 'B'; S.meas = []; S.annots = [];
  if (S.frozen) A.setFrozen(false); A.resetStrips(); A.renderDCtl();
}
A.setMode = function (m, opts) {
  const keep = opts && opts.keep;
  $$('.tab').forEach(x => x.classList.toggle('on', x.dataset.mode === m));
  const page = m === 'credits' || m === 'progress';
  $('#credits').hidden = m !== 'credits'; $('#pagepane').hidden = m !== 'progress';
  $$('.app > .pane').forEach(p => p.hidden = page);
  $('#app').hidden = page;
  if (m === 'credits') { renderCredits(); S.pageMode = m; return; }
  if (m === 'progress') { renderProgress(); S.pageMode = m; return; }
  S.pageMode = null;
  if (!keep || S.mode !== m) { resetScene(); stopQuiz(); L = null; CS = null; PR = null; }
  const wasLec = S.lecture; S.lecture = m === 'lecture'; document.documentElement.classList.toggle('lecture', S.lecture);
  if (wasLec && !S.lecture) { $('#blackout').hidden = true; A.aqClose(); }
  S.mode = m; S.showWin = true;
  if (m === 'free') freePanel(); else if (m === 'learn') learnPanel(keep); else if (m === 'quiz') quizIntro(); else if (m === 'case') casePanel(); else if (m === 'proto') protoPanel(); else if (m === 'lecture') lecturePanel();
  A.resetVarSig(); A.drawProbe(); A.update();
};
A.currentTargetView = function () {
  if (S.mode === 'learn' && L && L.les.v) return { v: L.les.v, h: L.les.h };
  if (S.mode === 'quiz' && Qz.active && Qz.q && Qz.q.type === 'find') return { v: Qz.q.v, h: null };
  if (S.mode === 'case' && CS && CS.node && CS.node.scan) return { v: CS.node.scan.v, h: CS.node.scan.h[0] };
  if (S.mode === 'proto' && PR && PR.pt) return { v: PR.pt.v, h: PR.pt.h[0] };
  const E = S.E; if (E && E.v) return { v: E.v, h: E.h.id }; return null;
};

/* ---------- free scan ---------- */
function freePanel() {
  const cats = {}; D.JUMPS.forEach(j => { const c = D.V[j.v].cat; (cats[c] = cats[c] || []).push(j); });
  let h = `<h3>${esc(t('tabFree', 'Free scan'))}</h3><p class="muted">Drag the probe onto a window, or click below (keys 1–9, 0, Shift+1–5). Then slide, fan, rock and press. Try the wrong probe or marker on purpose.</p><div class="winlist">`;
  for (const c in cats) h += `<div class="cat">${esc(c)}</div>` + cats[c].map(j => `<button class="wl ${P.d.views[j.v] ? 'done' : ''}" data-v="${j.v}" data-h="${j.h}"><kbd>${j.key}</kbd>${esc(D.V[j.v].short)}</button>`).join('');
  h += `<div class="cat">No real image yet</div><button class="wl na" disabled><kbd>–</kbd>LUQ free fluid · SIMULATED model under L flank</button><button class="wl na" disabled><kbd>–</kbd>Dilated RV, subxiphoid · SIMULATED model under Subxiphoid</button><button class="wl na" disabled><kbd>–</kbd>Spine sign (effusion)</button></div>`;
  h += `<div class="btnrow"><button class="ab ghost" id="frPh">Doppler phantom</button><button class="ab ghost" id="frBl">Bladder volume</button></div>`;
  panel.innerHTML = h;
  panel.querySelectorAll('.wl[data-v]').forEach(b => b.onclick = () => { A.setPhantom(false); S.dual = null; A.jumpTo(b.dataset.v, b.dataset.h); });
  $('#frPh').onclick = () => A.setPhantom(!S.phantom); $('#frBl').onclick = () => A.bladderTool(!S.bladder);
}

/* ---------- learn ---------- */
let learnLvl = 'B';
function learnPanel(keep) {
  if (keep && L) { renderLesson(); return; }
  const tabs = ['B', 'I', 'A'].map(l => `<button class="${l === learnLvl ? 'on' : ''}" data-l="${l}">${esc(lvName(l))}</button>`).join('');
  const list = C.LESSONS.filter(x => x.lvl === learnLvl).map(x => `<button class="ab ghost lesson ${P.d.lessons[x.id] ? 'done' : ''}" data-t="${x.id}">${P.d.lessons[x.id] ? '✓ ' : ''}${esc(x.name)}</button>`).join('');
  panel.innerHTML = `<h3>${esc(t('tabLearn', 'Learn'))}</h3><div class="seg lvl" id="lvlSeg">${tabs}</div><p class="muted">${learnLvl === 'B' ? 'Core windows and the first knobs.' : learnLvl === 'I' ? 'Plane changes by rotation, sweeps, fine knobs, calipers, M-mode.' : 'Bladder volume, Doppler physics (SIMULATED phantom + REAL examples), PW, M-mode heart, fine control.'} Steps check themselves.</p><div class="lessons">${list}</div><div id="tutBody"></div>`;
  $$('#lvlSeg button').forEach(b => b.onclick = () => { learnLvl = b.dataset.l; learnPanel(); });
  panel.querySelectorAll('[data-t]').forEach(b => b.onclick = () => startLesson(b.dataset.t));
}
A.startLesson = id => { A.setMode('learn'); startLesson(id); };
function startLesson(id) {
  const les = C.LESSONS.find(x => x.id === id); resetScene();
  C.mark = S.saved; C.markClip = S.clips; C.refSeen = false;
  les.setup(); L = { les, steps: les.steps(), done: [] };
  renderLesson(); A.drawProbe(); A.update();
}
function renderLesson() {
  const les = L.les;
  $('#tutBody').innerHTML = `<div class="lesson-box"><p><span class="badge">${esc(lvName(les.lvl))}</span> <b>${esc(les.name)}.</b> ${esc(les.intro)}</p><ol class="steps" id="tutSteps"></ol>${les.real ? `<div class="refrow"><span class="muted">REAL examples:</span> ${les.real.map(r => `<button class="vchip ref" data-ref="${r}">${esc(D.M[r].title.replace('REAL ', ''))}</button>`).join('')}</div>` : ''}${les.refs ? `<details class="refs"><summary>Sources</summary><ul>${les.refs().map(r => `<li>${esc(r)}</li>`).join('')}</ul></details>` : ''}<div class="btnrow">${les.v ? '<button class="ab ghost" id="tutGhost">Show me</button>' : ''}<button class="ab ghost" id="tutReset">Restart</button><button class="ab ghost" id="tutBack">All lessons</button></div><div id="tutDone"></div></div>`;
  const g = $('#tutGhost'); if (g) g.onclick = () => A.showGhost(les.v, les.h);
  $('#tutReset').onclick = () => startLesson(les.id); $('#tutBack').onclick = () => { L = null; resetScene(); learnPanel(); A.update(); };
  $('#tutBody').querySelectorAll('[data-ref]').forEach(b => b.onclick = () => { C.refSeen = true; A.showRef(b.dataset.ref); });
  lessonTick(S.E || A.evaluate());
}
function lessonTick(E) {
  if (!L || !$('#tutSteps')) return;
  let cur = -1;
  const items = L.steps.map((s, i) => { let ok = false; try { ok = !!s.ok(E); } catch (e) { ok = false; } if (ok && (cur < 0 || !s.live)) L.done[i] = true; const d = s.live ? (L.done[i] && ok) || (L.done[i] && cur >= 0 && i < cur) : !!L.done[i]; if (!d && cur < 0) cur = i; return { s, d }; });
  const html = items.map((it, i) => `<li class="${it.d ? 'done' : ''} ${i === cur ? 'cur' : ''}"><span class="n">${it.d ? '✓' : i + 1}</span><span>${esc(it.s.t)}</span></li>`).join('');
  const box = $('#tutSteps'); if (box.innerHTML !== html) box.innerHTML = html;
  const fin = cur < 0; const dn = $('#tutDone');
  const want = fin ? `<div class="fb">Lesson complete ✓ — logged in Progress. Try breaking it on purpose (wrong probe, marker 180°), or pick the next lesson.</div>` : '';
  if (dn.innerHTML !== want) { dn.innerHTML = want; if (fin) P.lesson(L.les.id); }
}

/* ---------- quiz ---------- */
let qTimer = null, qLvl = 'B';
function quizIntro() {
  stopQuiz();
  panel.innerHTML = `<h3>${esc(t('tabQuiz', 'Quiz'))}</h3><div class="seg lvl" id="qLvl">${['B', 'I', 'A'].map(l => `<button class="${l === qLvl ? 'on' : ''}" data-l="${l}">${esc(lvName(l))}</button>`).join('')}</div>
   <p>10 questions mixing <b>find the window</b>, <b>window ID</b>, <b>normal vs abnormal</b> on real images, <b>fix-the-image</b> knobology challenges${qLvl !== 'B' ? ', <b>what would you do next?</b> (handbook-based)' : ''}${qLvl === 'A' ? ' and a <b>caliper measurement</b>' : ''}.</p>
   <p class="muted">${qLvl === 'B' ? 'Windows visible.' : qLvl === 'I' ? 'Windows hidden.' : 'Windows hidden; find tasks also need the right preset and depth.'} Best scores are saved locally.</p>
   <p class="muted">Bank: ${C.QUIZ.filter(q => q.lv.includes(qLvl)).length} questions at this level (${C.QUIZ.length} total).</p><div class="btnrow"><button class="ab big" id="qStart">${esc(t('startQuiz', 'Start quiz'))}</button></div>`;
  $$('#qLvl button').forEach(b => b.onclick = () => { qLvl = b.dataset.l; quizIntro(); });
  $('#qStart').onclick = quizStart;
}
function pick(type, n) { return shuffle(C.QUIZ.filter(q => q.type === type && q.lv.includes(qLvl))).slice(0, n); }
function quizStart() {
  const mix = qLvl === 'B' ? { find: 3, id: 2, mc: 3, fix: 2 } : qLvl === 'I' ? { find: 2, id: 2, mc: 2, fix: 2, next: 2 } : { find: 2, id: 1, mc: 2, fix: 2, next: 2, measure: 1 };
  let list = []; for (const k in mix) list = list.concat(pick(k, mix[k]));
  list = shuffle(list).slice(0, 10);
  Qz = { active: true, list, i: -1, score: 0, t0: Date.now(), log: [] };
  qTimer = setInterval(() => { const e = $('#qClock'); if (e && Qz.active) e.textContent = fmt(Date.now() - Qz.t0); if (Qz.active && Qz.q && (Qz.q.type === 'fix' || Qz.q.type === 'find')) A.update(); }, 500);
  quizNext();
}
function stopQuiz() { if (qTimer) clearInterval(qTimer); qTimer = null; Qz.active = false; A.cardHTML = null; }
const fmt = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function quizNext() {
  Qz.i++; resetScene(); S.labels = false; S.press = 0; S.tilt = 0; S.rock = 0;
  if (Qz.i >= Qz.list.length) return quizEnd();
  const q = Qz.q = Qz.list[Qz.i]; Qz.answered = false; Qz.hold = 0; Qz.qs = Date.now(); Qz.revealed = false;
  const head = `<div class="qhead"><span>${esc(lvName(qLvl))} · ${Qz.i + 1}/${Qz.list.length}</span><span class="score">Score ${Qz.score}</span><span class="timer" id="qClock">${fmt(Date.now() - Qz.t0)}</span></div><span class="qtype">${esc({ find: 'Find the window', id: 'Window ID', mc: q.knob ? 'Knobology' : 'Read the image', next: 'What would you do next?', fix: 'Fix the image', measure: 'Measure' }[q.type])}</span>`;
  if (q.type === 'find') {
    S.showWin = qLvl === 'B'; S.pos = null; S.depth = 6; S.gain = 50;
    panel.innerHTML = head + `<div class="qq">${esc(q.q)}</div><p class="muted">Choose the probe and preset, place it and set the marker${qLvl === 'A' ? ', preset and depth' : ''}.</p><div id="qFb"></div><div class="btnrow"><button class="ab ghost" id="qReveal">Show me (0 pts)</button><button class="ab ghost" id="qSkip">Skip</button></div>`;
    $('#qReveal').onclick = () => { A.showGhost(q.v); Qz.revealed = true; }; $('#qSkip').onclick = () => quizAnswer(false, 'Skipped. ' + q.fb);
  } else if (q.type === 'fix') {
    q.setup(); A.drawProbe();
    panel.innerHTML = head + `<div class="qq">${esc(q.q)}</div><p class="muted">Use the knobs / probe. It passes automatically when fixed.</p><div id="qFb"></div><div class="btnrow"><button class="ab ghost" id="qSkip">Give up</button></div>`;
    $('#qSkip').onclick = () => quizAnswer(false, 'Answer: ' + q.fb);
  } else if (q.type === 'measure') {
    S.quizShow = { m: q.m, v: q.v, hideWin: true }; S.depth = D.V[q.v].depth; A.setFrozen(true); S.tool = 'cal';
    panel.innerHTML = head + `<div class="qq">${esc(q.q)}</div><p class="muted">Calipers are on: click two points, adjust, then submit.</p><div id="qFb"></div><div class="btnrow"><button class="ab" id="qSub">Submit measurement</button></div>`;
    $('#qSub').onclick = () => { const m = S.meas.filter(x => x.b && x.cm).pop(); if (!m) { A.toast('Measure first: click two points.'); return; } const ok = m.cm >= q.min && m.cm <= q.max; quizAnswer(ok, (ok ? 'Within range: ' : 'Out of range: ') + m.cm.toFixed(2) + ' cm. ' + q.ans + ' ' + q.fb); };
  } else {
    let opts = q.o, ans = q.a;
    if (q.type === 'id') { const pool = shuffle(Object.keys(D.V).filter(v => v !== q.v && !(q.v === 'aorta' && v === 'aortaS') && !(q.v === 'aortaS' && v === 'aorta'))).slice(0, 3); opts = shuffle(pool.concat([q.v])); ans = opts.indexOf(q.v); opts = opts.map(v => D.V[v].name); }
    Qz.ans = ans;
    if (q.m) { const v = q.v; if (v) { S.preset = D.V[v].presets[0]; S.probe = D.V[v].probes.best[0]; } S.quizShow = { m: q.m, v, hideWin: q.type === 'id', noLabels: q.type === 'id' }; S.depth = v ? D.V[v].depth : 6; }
    else A.cardHTML = `<div class="cm qcard"><b>${esc(q.type === 'next' ? 'Decision' : 'Knobology')}</b>${esc(q.q)}</div>`;
    panel.innerHTML = head + `<div class="qq">${esc(q.q)}</div><div class="opts">${opts.map((o, i) => `<button class="opt" data-i="${i}"><b>${'ABCD'[i]}</b> ${esc(o)}</button>`).join('')}</div><div id="qFb"></div>`;
    panel.querySelectorAll('.opt').forEach(b => b.onclick = () => { if (Qz.answered) return; const i = +b.dataset.i, ok = i === ans; b.classList.add(ok ? 'right' : 'wrong'); panel.querySelectorAll('.opt')[ans].classList.add('right'); quizAnswer(ok, (ok ? 'Correct. ' : 'Not quite. ') + q.fb); });
    const m = q.m && D.M[q.m]; if (m && (m.type === 'pair' || m.type === 'split')) A.toast('Tip: press C (pressure).');
  }
  A.resetVarSig(); A.drawProbe(); A.update();
}
function quizAnswer(ok, text) {
  if (Qz.answered) return; Qz.answered = true; if (ok) Qz.score++;
  Qz.log.push({ q: Qz.q.q, ok, t: Date.now() - Qz.qs, type: Qz.q.type });
  $('#qFb').innerHTML = `<div class="fb ${ok ? '' : 'bad'}">${esc(text)}</div><div class="btnrow"><button class="ab" id="qNext">${Qz.i + 1 < Qz.list.length ? esc(t('next', 'Next')) + ' →' : esc(t('results', 'Results'))}</button></div>`;
  $('#qNext').onclick = quizNext; const sc = panel.querySelector('.score'); if (sc) sc.textContent = 'Score ' + Qz.score;
  if (S.quizShow && Qz.q.type !== 'id') S.labels = true; S.showWin = true; A.update();
}
function quizTick(E) {
  if (!Qz.active || !Qz.q || Qz.answered) return; const q = Qz.q;
  let pass = false;
  if (q.type === 'find') pass = good(E, q.v) && (qLvl !== 'A' || (E.depthOk && E.presetOk));
  else if (q.type === 'fix') { try { pass = !!q.ok(E); } catch (e) {} }
  else return;
  if (pass) { if (!Qz.hold) Qz.hold = Date.now(); else if (Date.now() - Qz.hold > 650) quizAnswer(!Qz.revealed, (q.type === 'fix' ? 'Fixed in ' : Qz.revealed ? 'Found with help (no point). ' : 'Found it in ') + (Qz.revealed ? '' : Math.round((Date.now() - Qz.qs) / 1000) + ' s! ') + q.fb); }
  else Qz.hold = 0;
}
function quizEnd() {
  stopQuiz(); resetScene(); P.quiz(qLvl, Qz.score, Qz.list.length);
  panel.innerHTML = `<h3>${esc(t('results', 'Results'))} · ${esc(lvName(qLvl))}</h3><div class="qq">${Qz.score} / ${Qz.list.length} · ${fmt(Date.now() - Qz.t0)}</div><ol class="steps">${Qz.log.map(l => `<li class="${l.ok ? 'done' : ''}"><span class="n">${l.ok ? '✓' : '✗'}</span><span>${esc(l.q)} <small class="muted">${esc(l.type)} · ${Math.round(l.t / 1000)} s</small></span></li>`).join('')}</ol><div class="btnrow"><button class="ab big" id="qAgain">${esc(t('again', 'Play again'))}</button><button class="ab ghost" id="qLv">Change level</button></div>`;
  $('#qAgain').onclick = quizStart; $('#qLv').onclick = quizIntro; A.update();
}

/* ---------- cases ---------- */
function casePanel() {
  panel.innerHTML = `<h3>${esc(t('tabCase', 'Cases'))} <span class="badge">${esc(t('fictional', 'Fictional'))}</span></h3><p class="muted">All cases are fictional teaching scenarios. Real images come from different, unrelated patients (see Credits). Assess acuity first; POCUS must not delay stabilisation.</p><div class="lessons">${C.CASES.map(c => `<button class="ab ghost lesson ${P.d.cases[c.id] ? 'done' : ''}" data-c="${c.id}">${P.d.cases[c.id] ? '✓ ' : ''}${esc(c.title)}</button>`).join('')}</div><div id="caseBody"></div>`;
  panel.querySelectorAll('[data-c]').forEach(b => b.onclick = () => caseStart(b.dataset.c));
}
function caseStart(id) {
  const c = C.CASES.find(x => x.id === id); let k = 0; c.nodes.forEach(n => { if (!n.id) n.id = 's' + (k++); });
  CS = { c, node: null }; resetScene(); S.pos = null; caseGo('s0');
}
function caseGo(target) {
  const id = typeof target === 'number' ? 's' + target : target; const n = CS.c.nodes.find(x => x.id === id); CS.node = n; CS.found = false; CS.ok = false;
  S.override = n.scan ? { v: n.scan.v, m: n.scan.m } : (n.measure ? CS.lastOverride : null);
  if (n.scan) CS.lastOverride = S.override;
  if (n.measure) { A.setFrozen(true); S.tool = 'cal'; S.meas = []; }
  if (n.bladder) A.bladderTool(true); else if (S.bladder && !n.bladder) A.bladderTool(false);
  if (!n.measure) S.press = 0; renderCase(); A.resetVarSig(); A.update();
  if (n.end) P.caseDone(CS.c.id);
}
function nextStep() { const idx = CS.c.nodes.filter(x => /^s\d+$/.test(x.id)).indexOf(CS.node); return 's' + (idx + 1); }
function renderCase() {
  const n = CS.node; const box = $('#caseBody') || panel;
  let h = `<div class="case"><span class="badge">${esc(t('fictional', 'Fictional case'))}</span><h3 style="margin-top:.5rem">${esc(CS.c.title)}</h3>`;
  h += n.out ? `<div class="out ${n.out}">${esc(n.say)}</div>` : `<div class="say">${esc(n.say)}</div>`;
  const ready = CS.ok;
  if (n.scan) h += `<div class="fb ${ready ? '' : 'bad'}">${ready ? 'Good view — read the real image.' : CS.found && n.scan.press ? 'Good view. Now press (C / slider ≥ 60).' : CS.found && n.scan.gasFree ? 'Good view. Clear the gas with pressure (≥ 50).' : 'Waiting for the probe on the right window… (Show me helps.)'}</div>`;
  if (n.measure) { const m = S.meas.filter(x => x.b && x.cm && x.id === n.measure.m).pop(); h += `<div class="fb ${ready ? '' : 'bad'}">${m ? 'Measured ' + m.cm.toFixed(2) + ' cm' + (ready ? ' ✓' : ' — outer wall → outer wall, perpendicular.') : 'Click two points on the frozen image.'}</div>`; }
  if (n.bladder) { const r = A.bladderResult(); h += `<div class="fb ${r ? '' : 'bad'}">${r ? 'Volume ≈ ' + Math.round(r.vol) + ' mL (coefficient ' + r.k + ').' : 'Measure W (transverse), then L and H (sagittal).'}</div>`; }
  h += `<div class="btnrow">` + (n.btn || []).map(b => `<button class="ab" data-go="${b[1]}">${esc(b[0])}</button>`).join('');
  if (n.scan) h += `<button class="ab ghost" id="caseGhost">Show me</button>`;
  if ((n.scan || n.measure || n.bladder) && ready) h += `<button class="ab" id="caseNext">Continue →</button>`;
  if (n.end) h += `<button class="ab" id="caseAgain">${esc(t('restart', 'Restart'))}</button><button class="ab ghost" id="caseList">All cases</button>`;
  h += `</div></div>`;
  box.innerHTML = h;
  box.querySelectorAll('[data-go]').forEach(b => b.onclick = () => caseGo(isNaN(+b.dataset.go) ? b.dataset.go : +b.dataset.go));
  const g = $('#caseGhost'); if (g) g.onclick = () => A.showGhost(n.scan.v, n.scan.h[0]);
  const nx = $('#caseNext'); if (nx) nx.onclick = () => caseGo(nextStep());
  const ag = $('#caseAgain'); if (ag) ag.onclick = () => caseStart(CS.c.id); const cl = $('#caseList'); if (cl) cl.onclick = () => { CS = null; resetScene(); casePanel(); A.update(); };
}
function caseTick(E) {
  if (!CS || !CS.node) return; const n = CS.node; let found = CS.found, ok = CS.ok;
  if (n.scan) { found = E.zone === 'on' && E.h && n.scan.h.includes(E.h.id) && E.v === n.scan.v && E.orient !== 'off' && !E.mirrored && E.probe !== 'wrong'; ok = found && (!n.scan.press || S.press >= .6) && (!n.scan.gasFree || E.gas < .1); if (CS.ok) ok = true; }
  if (n.measure) ok = S.meas.some(x => x.b && x.cm && x.id === n.measure.m && x.cm >= n.measure.min && x.cm <= n.measure.max);
  if (n.bladder) ok = !!A.bladderResult();
  if (found !== CS.found || ok !== CS.ok || n.measure || n.bladder) { const sig = found + ':' + ok + ':' + (S.meas.length); if (sig !== CS.sig) { CS.sig = sig; CS.found = found; CS.ok = ok; renderCase(); } }
}

/* ---------- protocols ---------- */
const TRUTH = { 'b-lines': { slide: 0, pat: 1 }, 'lung-sliding': { slide: 0, pat: 0 }, 'no-sliding': { slide: 1, pat: 0 }, 'lungbase-curtain': { plaps: 0 }, 'consolidation-still': { plaps: 1 }, 'cfv-normal': { dvt: 0, comp: 0 }, 'cfv-thrombus': { dvt: 1, comp: 1 }, 'rkid-normal': { hyd: 0 }, 'hydro-still': { hyd: 1 }, 'lkid-normal': { hyd: 0 }, 'bladder': { seen: 0, ff: 0 }, 'pop-valve': { comp: 2 }, 'popliteal-dvt': { comp: 1 }, 'pop-compress-model': { comp: 0 }, 'pop-thr-normal': { comp: 0 }, 'cfv-thr-dvt': { dvt: 1, comp: 1 }, 'fv-thr-normal': { comp: 0 }, 'fv-thr-dvt': { comp: 1 }, 'rv-plax': { peri: 0, lv: 0 }, 'rv-psax': { lv: 0 }, 'rv-a4c': { peri: 0, rv: 1 }, 'rvD-model': { peri: 0 },
  /* eFAST + FOCUS (only what the source captions state; '—' where the source is silent) */
  'ruq-normal': { ff: 0 }, 'ruq-fluid': { ff: 1 }, 'luq-spleen': { ff: 0 }, 'luq-fluid-model': { ff: 1 }, 'pelvic-fluid-model': { ff: 1 },
  'subcostal': { peri: 0 }, 'pe-subx': { peri: 1 }, 'plax': { peri: 0, lv: 0 }, 'psax': { lv: 0 }, 'a4c': { peri: 0, rv: 0 },
  'pe-plax': { peri: 1 }, 'pe-a4c': { peri: 1 }, 'dcm-plax': { lv: 1 }, 'dcm-psax': { lv: 1 }, 'dcm-a4c': {},
  'ivc-normal': { ivc: 1 }, 'ivc-plethoric': { ivc: 2 }, 'ivc-collapse': { ivc: 0 } };
function protoPanel() {
  panel.innerHTML = `<h3>${esc(t('tabProto', 'Protocols'))}</h3><p class="muted">Scan each point in order, record what you see, then compare your profile with the scenario. Scenarios are fictional.</p><div class="lessons">${Object.keys(C.PROTO).map(k => `<button class="ab ghost lesson ${P.d.proto[k] ? 'done' : ''}" data-p="${k}">${P.d.proto[k] ? '✓ ' : ''}${esc(C.PROTO[k].name)}</button>`).join('')}</div><div id="protoBody"></div>`;
  panel.querySelectorAll('[data-p]').forEach(b => b.onclick = () => protoChoose(b.dataset.p));
}
A.startProto = k => { A.setMode('proto'); protoChoose(k); };
function protoChoose(k) {
  const pr = C.PROTO[k];
  $('#protoBody').innerHTML = `<div class="lesson-box"><p><b>${esc(pr.name)}.</b> ${esc(pr.intro)}</p><div class="lessons">${Object.keys(pr.scen).map(s => `<button class="ab" data-s="${s}">${esc(pr.scen[s].name)}</button>`).join('')}<button class="ab ghost" data-s="__rand">Random (hidden)</button></div></div>`;
  $('#protoBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const ks = Object.keys(pr.scen); const s = b.dataset.s === '__rand' ? ks[Math.floor(Math.random() * ks.length)] : b.dataset.s; protoStart(k, s, b.dataset.s === '__rand'); });
}
function protoStart(k, s, hidden) { resetScene(); S.pos = null; PR = { k, pr: C.PROTO[k], s, sc: C.PROTO[k].scen[s], hidden, i: 0, f: {}, cur: {} }; protoPoint(); }
function protoPoint() {
  while (PR.pr.points[PR.i] && PR.sc.m[PR.pr.points[PR.i].id] === null) { PR.f[PR.pr.points[PR.i].id] = {}; PR.i++; } // no image for this point in this scenario
  const pt = PR.pt = PR.pr.points[PR.i]; PR.cur = {}; PR.found = false;
  if (!pt) return protoEnd();
  S.override = { v: pt.v, m: PR.sc.m[pt.id] }; S.press = 0; renderProto(); A.resetVarSig(); A.update();
}
function renderProto() {
  const pt = PR.pt; const box = $('#protoBody');
  let h = `<div class="lesson-box"><div class="qhead"><span>${esc(PR.pr.name)}</span><span>${PR.i + 1}/${PR.pr.points.length}</span></div><p class="muted">${esc(PR.hidden ? 'Hidden fictional scenario' : PR.sc.name)}</p><ol class="steps">${PR.pr.points.map((p, i) => `<li class="${i < PR.i ? 'done' : i === PR.i ? 'cur' : ''}"><span class="n">${PR.sc.m[p.id] === null ? '–' : i < PR.i ? '✓' : i + 1}</span><span>${esc(p.label)}${PR.sc.m[p.id] === null ? ' (no image in this scenario)' : ''}</span></li>`).join('')}</ol>`;
  const m = D.M[PR.sc.m[pt.id]]; const pressNeed = pt.press && m && /pair|split|model/.test(m.type);
  h += `<div class="fb ${PR.found ? '' : 'bad'}">${PR.found ? (pressNeed && S.press < .6 ? 'On the window: now press (C).' : 'Record what you see:') : 'Scan: ' + esc(pt.label) + ' (' + esc(D.V[pt.v].short) + ').'}${m && m.noCompress ? ' Note: this real popliteal clip has no compression (no image yet).' : ''}</div>`;
  if (PR.found && (!pressNeed || S.press >= .6)) h += pt.ask.map(([key, q, opts]) => `<div class="ask"><b>${esc(q)}</b> ${opts.map((o, i) => `<button class="chip ${PR.cur[key] === i ? 'on' : ''}" data-k="${key}" data-i="${i}">${esc(o)}</button>`).join('')}</div>`).join('');
  h += `<div class="btnrow"><button class="ab ghost" id="prGhost">Show me</button>${pt.ask.every(a => PR.cur[a[0]] != null) ? '<button class="ab" id="prNext">Next point →</button>' : ''}</div></div>`;
  box.innerHTML = h;
  box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { PR.cur[b.dataset.k] = +b.dataset.i; renderProto(); });
  $('#prGhost').onclick = () => A.showGhost(pt.v, pt.h[0]);
  const nx = $('#prNext'); if (nx) nx.onclick = () => { PR.f[pt.id] = PR.cur; PR.i++; protoPoint(); };
}
function protoTick(E) {
  if (!PR || !PR.pt) return; const pt = PR.pt;
  const f = E.zone === 'on' && E.h && pt.h.includes(E.h.id) && E.v === pt.v && E.orient !== 'off' && !E.mirrored && E.probe !== 'wrong';
  const sig = f + ':' + (S.press >= .6);
  if (f && !PR.found) { PR.found = true; renderProto(); } else if (PR.found && PR.sig !== sig) renderProto(); PR.sig = sig;
}
function protoEnd() {
  S.override = null; const pr = PR.pr; const truth = {};
  pr.points.forEach(p => { truth[p.id] = Object.assign({}, TRUTH[PR.sc.m[p.id]] || {}); });
  const mine = pr.result(PR.f), real = pr.result(truth);
  let rows = ''; pr.points.forEach(p => PR.sc.m[p.id] !== null && p.ask.forEach(([k, q, o]) => { const a = PR.f[p.id][k], tr = truth[p.id][k]; rows += `<tr><td>${esc(p.label)}</td><td>${esc(q)}</td><td class="${a === tr ? 'yes' : 'no'}">${esc(o[a])}</td><td>${tr != null ? esc(o[tr]) : '—'}</td></tr>`; }));
  $('#protoBody').innerHTML = `<div class="lesson-box"><h3>Result</h3><p class="muted">Scenario: ${esc(PR.sc.name)}${PR.sc.lungPoint ? ' (a lung point is present in this scenario — see the lung-point clip)' : ''}</p><table class="ptab"><tr><th>Point</th><th>Question</th><th>You</th><th>Scenario</th></tr>${rows}</table><div class="fb"><b>Your profile:</b> ${esc(mine)}</div>${mine !== real ? `<div class="fb bad"><b>Scenario profile:</b> ${esc(real)}</div>` : ''}<p class="muted">Teaching logic only (handbook). Not a diagnosis.</p><div class="btnrow"><button class="ab" id="prAgain">Another scenario</button></div></div>`;
  $('#prAgain').onclick = () => protoChoose(PR.k); P.protoDone(PR.k); A.update();
}

/* ---------- lecture mode ---------- */
function lecturePanel() {
  panel.innerHTML = `<h3>${esc(t('tabLecture', 'Lecture'))} · presenter</h3><p class="muted">Big-screen layout. PageDown / PageUp (or N / Shift+N) step through the tour; Q = audience quiz, Space = reveal, K = blackout. All other shortcuts still work.</p>
   <div class="btnrow"><button class="ab" id="lcPrev">← ${esc(t('lecPrev', 'Prev'))}</button><button class="ab big" id="lcNext">${esc(t('lecNext', 'Next'))} →</button></div>
   <div class="btnrow"><button class="ab ghost" id="lcQuiz">${esc(t('audQuiz', 'Audience quiz'))} (Q)</button><button class="ab ghost" id="lcBlack">${esc(t('blackout', 'Blackout'))} (K)</button><button class="ab ghost" id="lcProj">${esc(t('proj', 'Projector'))} (P)</button></div>
   <ol class="steps tour" id="lcList">${C.TOUR.map((s, i) => `<li data-i="${i}"><span class="n">${i + 1}</span><span>${esc(s.cap)}</span></li>`).join('')}</ol>`;
  $('#lcPrev').onclick = () => lecGo(LEC.i - 1); $('#lcNext').onclick = () => lecGo(LEC.i + 1);
  $('#lcQuiz').onclick = aqOpen; $('#lcBlack').onclick = blackout; $('#lcProj').onclick = A.toggleProj;
  $$('#lcList li').forEach(li => li.onclick = () => lecGo(+li.dataset.i));
  if (!document.documentElement.classList.contains('proj')) A.toggleProj();
  lecGo(Math.max(0, LEC.i));
}
function lecGo(i) {
  i = clamp(i, 0, C.TOUR.length - 1); LEC.i = i; const s = C.TOUR[i];
  resetScene();
  if (s.phantom) { A.setPhantom(true); if (s.imode) A.setIMode(s.imode); S.cd.steer = 20; A.renderDCtl(); }
  else { const vl = D.V[s.v].variants.indexOf(s.m); if (vl >= 0) S.vIdx[s.v] = vl; A.jumpTo(s.v, s.h); S.labels = !!s.labels; if (s.imode) A.setIMode(s.imode); if (s.press) setTimeout(() => { S.pressTarget = .85; }, 700); if (s.v === 'aorta') S.press = .6; }
  $$('#lcList li').forEach(li => li.classList.toggle('cur', +li.dataset.i === i));
  const cur = $('#lcList li.cur'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
  A.toast((i + 1) + '/' + C.TOUR.length + ' · ' + s.cap); A.update();
}
function blackout() { const b = $('#blackout'); b.hidden = !b.hidden; }
let AQ = null;
function aqOpen() {
  const pool = shuffle(C.QUIZ.filter(q => (q.type === 'mc' || q.type === 'next' || q.type === 'id') && q.m && D.M[q.m] && D.M[q.m].type !== 'pair' && D.M[q.m].type !== 'split'));
  AQ = { pool, i: 0 }; aqShow();
}
function aqShow() {
  const q = AQ.pool[AQ.i % AQ.pool.length], m = D.M[q.m]; let opts = q.o, ans = q.a;
  if (q.type === 'id') { const pl = shuffle(Object.keys(D.V).filter(v => v !== q.v)).slice(0, 3); opts = shuffle(pl.concat([q.v])); ans = opts.indexOf(q.v); opts = opts.map(v => D.V[v].name); }
  AQ.q = q; AQ.ans = ans; AQ.revealed = false; AQ.t0 = Date.now();
  const media = m.type === 'clip' ? `<video src="${m.src}" poster="${m.poster}" autoplay muted loop playsinline></video>` : `<img src="${m.src}" alt="${esc(m.title)}">`;
  const el = $('#aq'); el.hidden = false;
  el.innerHTML = `<div class="aqbox"><div class="aqm">${media}<span class="mtag">${m.type === 'clip' ? 'REAL CLIP' : 'REAL IMAGE'}</span></div><div class="aqq"><div class="aqh">${esc(t('audQuiz', 'Audience quiz'))} · ${AQ.i + 1}</div><h2>${esc(q.type === 'id' ? 'Which window / view is this?' : q.q)}</h2><ol class="aqo">${opts.map((o, i) => `<li data-i="${i}"><b>${'ABCD'[i]}</b>${esc(o)}</li>`).join('')}</ol><div class="aqbar"><i id="aqBar"></i></div><div class="aqfb" id="aqFb"></div><div class="aqk">Space = reveal · Enter / → = next · Esc = close</div></div></div>`;
  const v = el.querySelector('video'); if (v) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); }
  clearInterval(AQ.tm); AQ.tm = setInterval(() => { const k = clamp(1 - (Date.now() - AQ.t0) / 20000, 0, 1); const b = $('#aqBar'); if (b) b.style.width = (k * 100) + '%'; if (k <= 0) clearInterval(AQ.tm); }, 200);
  el.querySelectorAll('.aqo li').forEach(li => li.onclick = aqReveal);
}
function aqReveal() { if (!AQ || AQ.revealed) return; AQ.revealed = true; clearInterval(AQ.tm); $$('#aq .aqo li').forEach(li => li.classList.toggle('right', +li.dataset.i === AQ.ans)); $('#aqFb').textContent = AQ.q.fb; }
A.aqClose = function () { const el = $('#aq'); if (!el.hidden) { el.hidden = true; el.innerHTML = ''; if (AQ) clearInterval(AQ.tm); } };
A.lectureKey = function (e) {
  const aqOn = !$('#aq').hidden;
  if (aqOn) { if (e.key === ' ') { e.preventDefault(); aqReveal(); return true; } if (e.key === 'Enter' || e.key === 'ArrowRight') { AQ.i++; aqShow(); return true; } if (e.key === 'Escape') { A.aqClose(); return true; } return true; }
  if (!S.lecture) return false;
  if (e.key === 'PageDown' || (e.key.toLowerCase() === 'n' && !e.shiftKey)) { e.preventDefault(); lecGo(LEC.i + 1); return true; }
  if (e.key === 'PageUp' || (e.key === 'N' && e.shiftKey)) { e.preventDefault(); lecGo(LEC.i - 1); return true; }
  if (e.key.toLowerCase() === 'q') { aqOpen(); return true; }
  if (e.key.toLowerCase() === 'k') { blackout(); return true; }
  return false;
};

/* ---------- progress page ---------- */
function renderProgress() {
  const d = P.d, views = Object.keys(D.V), les = C.LESSONS;
  const pct = (a, b) => Math.round(100 * a / b);
  const vN = views.filter(v => d.views[v]).length, sN = SKILLS.filter(s => d.skills[s[0]]).length, lN = les.filter(l => d.lessons[l.id]).length, cN = C.CASES.filter(c => d.cases[c.id]).length, pN = Object.keys(C.PROTO).filter(k => d.proto[k]).length;
  const bar = (lab, a, b) => `<div class="pbar"><span>${esc(lab)}</span><div><i style="width:${pct(a, b)}%"></i></div><b>${a}/${b}</b></div>`;
  const chk = (ok, lab) => `<li class="${ok ? 'done' : ''}"><span class="n">${ok ? '✓' : ''}</span><span>${esc(lab)}</span></li>`;
  $('#pagepane').innerHTML = `<div class="credits prog"><h2>${esc(t('tabProgress', 'Progress'))}</h2><p class="muted">Stored only in this browser (localStorage key “${KEY}”). Nothing is sent anywhere. A view counts as acquired when the image is clean (right window, probe, marker, preset, depth, gain, no rib shadow) for about a second.</p>
   ${bar('Windows acquired', vN, views.length)}${bar('Knobology skills', sN, SKILLS.length)}${bar('Lessons', lN, les.length)}${bar('Cases', cN, C.CASES.length)}${bar('Protocols', pN, Object.keys(C.PROTO).length)}
   <div class="pgrid"><div><h3>Windows</h3><ol class="steps">${views.map(v => chk(d.views[v], D.V[v].name)).join('')}</ol></div>
   <div><h3>Knobology skills</h3><ol class="steps">${SKILLS.map(s => chk(d.skills[s[0]], s[1])).join('')}</ol></div>
   <div><h3>Lessons</h3><ol class="steps">${les.map(l => chk(d.lessons[l.id], lvName(l.lvl) + ' · ' + l.name)).join('')}</ol>
   <h3>Quiz best</h3><ol class="steps">${['B', 'I', 'A'].map(l => chk(d.quiz[l], lvName(l) + (d.quiz[l] ? ': ' + d.quiz[l].s + '/' + d.quiz[l].n : ': —'))).join('')}</ol>
   <h3>Cases · protocols</h3><ol class="steps">${C.CASES.map(c => chk(d.cases[c.id], c.title)).join('')}${Object.keys(C.PROTO).map(k => chk(d.proto[k], C.PROTO[k].name)).join('')}</ol></div></div>
   <div class="btnrow">${certBtn()}<button class="ab ghost" id="pgBack">← Back to scanning</button><button class="ab warn" id="pgReset">${esc(t('reset', 'Reset progress'))}</button></div></div>`;
  $('#pgBack').onclick = () => A.setMode('free');
  $('#pgReset').onclick = () => { if (confirm('Reset all simulator progress on this device?')) { P.reset(); renderProgress(); } };
}
const certBtn = () => '';

/* ---------- credits ---------- */
function renderCredits() {
  const used = {}; for (const id in D.M) { const c = D.M[id].cr; if (c) (used[c] = used[c] || []).push(D.M[id].title); }
  const DEED = l => { const m = /^CC (BY(?:-NC)?(?:-SA)?(?:-ND)?) (\d\.\d)$/.exec(l); return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : l === 'CC0 1.0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : /^OFL/.test(l) ? 'https://openfontlicense.org/' : ''; };
  const li = k => { const c = D.CR[k]; const dl = DEED(c.l); return `<li><em>${k}</em> ${esc(c.t)} · <b>${dl ? `<a href="${dl}" target="_blank" rel="noopener">${esc(c.l)}</a>` : esc(c.l)}</b>${c.u ? ` · <a href="${c.u}" target="_blank" rel="noopener">source</a>` : ''}${used[k] ? `<br><small class="muted">Used for: ${esc(used[k].join('; '))}</small>` : ''}</li>`; };
  const clips = Object.keys(D.CR).filter(k => /^C\d/.test(k)), imgs = Object.keys(D.CR).filter(k => /^I\d/.test(k));
  let tbl = '<table><tr><th>Window</th><th>Real clips</th><th>Real stills</th><th>Notes / still missing</th></tr>'; const seen = new Set();
  for (const h of D.H) for (const o of h.orient) { if (!o.v || seen.has(o.v)) continue; seen.add(o.v); const V = D.V[o.v]; const cl = V.variants.filter(x => D.M[x].type === 'clip').map(x => D.M[x].title), st = V.variants.filter(x => D.M[x].type !== 'clip' && D.M[x].type !== 'model').map(x => D.M[x].title), sm = V.variants.filter(x => D.M[x].type === 'model').map(x => D.M[x].title);
    tbl += `<tr><td>${esc(V.name)}</td><td class="${cl.length ? 'yes' : 'no'}">${cl.length ? esc(cl.join('; ')) : 'none'}</td><td>${st.length ? esc(st.join('; ')) : '—'}</td><td>${esc([V.missingSome, V.note].filter(Boolean).join(' '))}${sm.length ? '<br><small>SIMULATED model only: ' + esc(sm.join('; ')) + '</small>' : ''}</td></tr>`; }
  tbl += '</table>';
  const refs = Object.keys(D.M).filter(k => D.M[k].ref).map(k => `<li>${esc(D.M[k].title)} — ${esc(D.CR[D.M[k].cr].t)} (${esc(D.CR[D.M[k].cr].l)})</li>`).join('');
  $('#credits').innerHTML = `<h2>${esc(t('tabCredits', 'Credits, licences and sources'))}</h2>
  <div class="about"><h3>About</h3><p><b>POCUS Simulator v5</b> (build 2026-12-01) · an offline teaching simulator for point-of-care ultrasound in primary care. Created by <b>Dr. Zeyad Halawani</b>. Free to use for education.</p>
  <p><b>Educational use only.</b> Not a medical device, not for diagnosis, patient management or assessment of competence. Images are teaching examples from unrelated patients or SIMULATED drawings; real scanning skills need supervised practice on real patients.</p>
  <p><b>Privacy.</b> No accounts, no analytics, no cookies, no tracking and no network requests: the simulator runs entirely in this browser. Progress, drill scores and the language choice are kept only in this browser’s local storage; clear them from the Progress tab or your browser settings.</p>
  <p class="muted">Licences: each item below names its licence (linked to the licence deed) and its source. Changes made: format conversion (MP4 / JPEG), muting, looping, cropping and on-image labels where stated. Adapted CC BY-SA items are shared under the same licence as the original. Since v5 no item carries a non-commercial (NC) term; the four NC images used up to v4 were replaced or removed. The simulator’s own code, drawings and simulated layers: © 2026 Dr. Zeyad Halawani.</p></div>
  <p>Real clips and stills are openly licensed (Wikimedia Commons, PMC open-access, CardioNetworks ECHOpedia). Edits: format change to MP4/JPEG, muting, looping of single-beat clips, crops of on-screen headers in the beginner-deck set; v2 additions are uncropped except thumbnails. Overlays mark only structures named in the source captions. <b>Noncommercial teaching: honour NC, ND and ShareAlike terms; there is no blanket licence for this simulator.</b></p>
  <h3>Patient body images (v3.1)</h3><ul><li><em>AI1</em> Front (supine) and back (prone) whole-body patient photos — <b>AI-generated illustration</b> made for this simulator with Grok Bot image generation (2026-11-15). Not a real person or patient; shown modestly draped. Window hotspots and drag positions are mapped to this image with landmark tables (head, chin, sternal notch, nipple line, umbilicus, pubis, knee, ankle) and the torso/leg outline; the Landmarks overlay draws the model's ribs, costal margin, sternum and other surface anatomy on the photo. Files: assets/img/body_front.jpg, body_back.jpg.</li></ul>
  <h3>Real ultrasound clips</h3><ul>${clips.map(li).join('')}</ul>
  <h3>Real ultrasound stills and photo</h3><ul>${imgs.map(li).join('')}</ul>
  <h3>Real Doppler / M-mode reference images (knobology)</h3><ul>${refs}</ul>
  <h3>Illustrations, simulated layers, fonts</h3><ul>${['AI', 'SVG', 'SIMU', 'F'].map(li).join('')}</ul>
  <h3>Measurement references</h3><ul>${D.REF.bladder.concat(D.REF.aaa, D.REF.ivc, D.REF.peri).map(r => `<li>${esc(r)}</li>`).join('')}</ul>
  <h3>Window coverage</h3>${tbl}
  <h3>Open-source code and ideas (v5)</h3><ul><li><b>js-aruco2</b> 2.0.0 — Juan Mellado (2011), Damiano Falcioni (2020). ArUco marker detection for the optional camera probe. <a href="https://opensource.org/license/mit" target="_blank" rel="noopener">MIT licence</a>; files and licence text in assets/vendor/js-aruco2/. Loaded only when the camera probe is used.</li><li><b>Insonate</b> — kenshln47 (2026), <a href="https://github.com/kenshln47/insonate" target="_blank" rel="noopener">github.com/kenshln47/insonate</a>, MIT licence. Ideas re-implemented here (no code copied): the probe-pose coach that tests small moves and suggests the best one, and the phone-camera ArUco probe.</li><li>Real compression loops: ThrombUS+ Dataset #1 (CC BY 4.0). Real pulmonary-embolism loops: Ultrasound of the Week #71 (CC BY-SA 4.0). Both listed with the clips above.</li></ul>
  <h3>Simulated model findings (v5)</h3><p>Where no openly licensed real clip was found, the finding is drawn by the volumetric model and tagged <b>SIMULATED MODEL</b>: LUQ / splenorenal free fluid, pelvic free fluid behind the bladder, a dilated RV in the subxiphoid view, and (optional) normal popliteal compression. When you pick an abnormal real example (for example a pneumothorax, B-lines, pericardial effusion, AAA, gallstones, hydronephrosis or DVT), the model also draws the same finding so it stays visible as you slide, fan and sweep away from the recorded clip. The geometry and physics are simplified teaching approximations (attenuation in dB/cm/MHz, Rayleigh speckle, specular reflection, edge shadows, mirror image, A- and B-lines, beam width and focus, time-gain and log compression). They are not patient data.</p>
  <h3>Still missing (no openly licensed real image found)</h3><ul><li>Real LUQ / splenorenal free fluid (model only)</li><li>Real dilated-RV subxiphoid view (model only; real PLAX / PSAX / A4C are included)</li><li>Pleural effusion “spine sign” (no openly licensed image found; the model’s lung-base plane does not reach the spine)</li><li>Real IVC M-mode; real normal femoral colour / PW (spectral) images — the phantom is SIMULATED</li><li>Calibrated depth scales for the cardiac clips (effusion depth shows ≈)</li></ul>
  <h3>Teaching content</h3><p>Probe positions, marker directions, troubleshooting and management restate the presenter handbook (ACEP Sonoguide, ASE, Lichtenstein 2008, USPSTF 2019, Taus 2022, Lee DK 2017 and others named there). Cases and protocol scenarios are fictional.</p>
  <p class="muted">Simulated layers (always tagged SIMULATED on screen): the v3 3-D volumetric anatomy model and every B-mode slice rendered from it (geometry simplified and hand-built from the body drawing and handbook landmarks — not patient data), depth/gain/TGC/focus/dynamic range/harmonics effects applied to recorded images, rib shadows, bowel-gas haze, speckle, frame-rate text, Doppler phantom and schematic waveforms, colour/power overlays on the labelled Häggström navel image, and M-mode traces generated from the real B-mode clips. They are visual approximations, not machine physics.</p>
  <h3>Disclaimer</h3><p><b>Educational simulation — not for clinical use.</b> Not a medical device; does not assess competence. AI-generated illustrations are not real patients.</p>`;
}

/* ---------- mode tick ---------- */
A.modeTick = function (E) { if (S.mode === 'learn') lessonTick(E); else if (S.mode === 'quiz') quizTick(E); else if (S.mode === 'case') caseTick(E); else if (S.mode === 'proto') protoTick(E); if (S.bladder && A.bladderResult()) P.skill('bladderVol'); };
A.modeEvent = function () { A.update(); };

/* ---------- boot ---------- */
let lang = 'en'; try { lang = localStorage.getItem('pocusSim.lang') || 'en'; } catch (e) {}
if (/[?&]lang=ar/.test(location.search)) lang = 'ar'; if (/[?&]lang=en/.test(location.search)) lang = 'en';
A.applyLang(lang); S.lang = lang;
A.buildKnobs(); A.drawBody(); A.renderGallery(); A.setMode('free');
let seen = false; try { seen = sessionStorage.getItem('pocusSimSplash2') === '1'; } catch (e) {}
if (!seen && !/[?&]nosplash/.test(location.search)) A.openModal('splash');
$('#splashGo').onclick = () => { A.closeModals(); try { sessionStorage.setItem('pocusSimSplash2', '1'); } catch (e) {} };
$('#splashKeys').onclick = () => { A.closeModals(); A.openModal('help'); };
$('#splashLang').onclick = () => A.setLang(A.LANG === 'ar' ? 'en' : 'ar');
if (/[?&]proj/.test(location.search)) A.toggleProj();
if (/[?&]lecture/.test(location.search)) A.setMode('lecture');
window.__sim = A;
setInterval(() => { if (!document.hidden && /learn|quiz|case|proto/.test(S.mode)) A.update(); }, 400);
})();
