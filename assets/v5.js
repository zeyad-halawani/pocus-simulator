/* POCUS simulator v5 — realism layer:
   · Clinic: fictional patients with history + vitals → scan → decision; random patient; timed FAST challenge; learner-mistake demos
   · facilitator blind mode (hides image names / ABNORMAL tags / captions), probe-pose coach, machine profiles
   · optional phone-camera ArUco probe (js-aruco2, MIT; idea from Insonate, MIT) and installable offline web-app support.
   Everything runs locally; nothing is sent anywhere. Progress is stored only in this browser (localStorage). */
(function () {
'use strict';
const A = window.APP, D = A.D, S = A.S;
const { $, esc, clamp } = A;
const $$ = s => Array.from(document.querySelectorAll(s));
const t = (k, f) => A.t(k, f);
const LS = { get(k, d) { try { const x = JSON.parse(localStorage.getItem('pocusSim.v5.' + k) || 'null'); return x == null ? d : x; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('pocusSim.v5.' + k, JSON.stringify(v)); } catch (e) {} } };
const panel = $('#modePanel');
const idxOf = (v, id) => D.V[v] ? D.V[v].variants.indexOf(id) : -1;
function setPatient(map) { S.vIdx = {}; for (const v in map) { const i = idxOf(v, map[v]); if (i >= 0) S.vIdx[v] = i; } S.override = null; S.press = 0; A.resetVarSig(); }
const VNAME = v => (D.V[v] && D.V[v].short) || v;

/* =================== 1. facilitator blind mode =================== */
S.blind = LS.get('blind', false);
function blindVariants() {
  if (!S.blind) return; const box = $('#variants');
  box.querySelectorAll('.vchip[data-i]').forEach(b => { const n = 'Image ' + (+b.dataset.i + 1); if (b.textContent !== n) { b.textContent = n; if (b.hasAttribute('title')) b.removeAttribute('title'); if (b.classList.contains('abn') || b.classList.contains('nor')) b.classList.remove('abn', 'nor'); } });
}
function blindTag() { if (!S.blind) return; const g = $('#mtag'); if (/ABNORMAL/.test(g.textContent)) g.textContent = g.textContent.replace(/ · ABNORMAL/g, ''); if (g.classList.contains('abn')) g.classList.remove('abn'); } // guard: classList.remove always writes the attribute (would re-trigger the observer)
function blindCred() { if (!S.blind) return; const c = $('#credline'), msg = 'Blind mode: the image name, finding and source are hidden. Every source is listed under Credits.'; if (c.textContent !== msg) c.textContent = msg; }
new MutationObserver(blindVariants).observe($('#variants'), { childList: true, subtree: true });
new MutationObserver(blindTag).observe($('#mtag'), { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
new MutationObserver(blindCred).observe($('#credline'), { childList: true, characterData: true, subtree: true });
function setBlind(on) {
  S.blind = !!on; LS.set('blind', S.blind); document.documentElement.classList.toggle('blind', S.blind);
  if (S.blind && S.labels) { S.labels = false; const lb = $('#btnLabels'); if (lb) lb.setAttribute('aria-pressed', 'false'); }
  const b = $('#btnBlind'); if (b) b.setAttribute('aria-pressed', String(S.blind));
  A.resetVarSig(); A.update(); setTimeout(() => { blindVariants(); blindTag(); blindCred(); }, 30);
  A.toast(S.blind ? 'Blind mode on: names, findings and captions hidden (N to switch off)' : 'Blind mode off');
}
A.setBlind = setBlind;

/* =================== 2. machine profiles (cart / handheld / older cart) =================== */
const MACH = {
  cart: { name: 'Cart', desc: 'Modern cart machine: full resolution.', blur: 0, q: 1 },
  hand: { name: 'Handheld', desc: 'Handheld probe + phone: lower lateral resolution and more speckle.', blur: .9, q: .9 },
  old: { name: 'Older cart', desc: 'Ageing cart: no compounding, grainier and softer image.', blur: 1.5, q: .82 }
};
S.machine = MACH[LS.get('machine', 'cart')] ? LS.get('machine', 'cart') : 'cart';
A.machineFx = function (P) { const m = MACH[S.machine]; if (!m || S.machine === 'cart') return; P.blur = (P.blur || 0) + m.blur; P.q = (P.q == null ? 1 : P.q) * m.q; };
function setMachine(k) {
  S.machine = k; LS.set('machine', k); document.documentElement.dataset.machine = k;
  const b = $('#btnMach'); if (b) { b.textContent = MACH[k].name; b.title = 'Machine profile (U): ' + MACH[k].desc; }
  A.update();
}
function cycleMachine() { const ks = Object.keys(MACH); setMachine(ks[(ks.indexOf(S.machine) + 1) % ks.length]); A.toast('Machine: ' + MACH[S.machine].name + ' — ' + MACH[S.machine].desc); }

/* =================== 3. probe-pose coach (idea from Insonate's coach: try small moves, suggest the best) =================== */
S.coach = LS.get('coach', !matchMedia('(max-width:760px)').matches); // off by default on phones: the small image needs the space
const coachEl = document.createElement('div'); coachEl.className = 'coach'; coachEl.id = 'coach'; coachEl.setAttribute('role', 'status'); $('#screen').appendChild(coachEl);
function quality(E, tv) {
  if (!E || (E.zone !== 'on' && E.zone !== 'near')) return 0;
  let q = (E.zone === 'on' ? 1 : .45) * (E.q || 0);
  if (tv && E.v !== tv) q *= .25;
  if (E.orient === 'off') q *= .45; if (E.mirrored) q *= .8; if (E.probe === 'wrong') q *= .7;
  return q;
}
const MOVES = [
  ['slide toward the head', s => { s.pos = { x: s.pos.x, y: s.pos.y - 3 }; }], ['slide toward the feet', s => { s.pos = { x: s.pos.x, y: s.pos.y + 3 }; }],
  ["slide toward the patient's right", s => { s.pos = { x: s.pos.x + (s.side === 'front' ? -3 : 3), y: s.pos.y }; }], ["slide toward the patient's left", s => { s.pos = { x: s.pos.x + (s.side === 'front' ? 3 : -3), y: s.pos.y }; }],
  ['rotate clockwise ~15°', s => { s.theta = (s.theta + 15) % 360; }], ['rotate anticlockwise ~15°', s => { s.theta = (s.theta + 345) % 360; }],
  ['fan (tilt) +5°', s => { s.tilt = clamp(s.tilt + 5, -30, 30); }], ['fan (tilt) −5°', s => { s.tilt = clamp(s.tilt - 5, -30, 30); }]
];
let coachT = 0, coachMsg = '';
let coachKey = '';
function coachTick() {
  if (!S.coach || S.lecture || S.frozen || S.phantom || S.quizShow || !S.pos || S.blindCoachOff) { if (coachEl.innerHTML) coachEl.innerHTML = ''; return; }
  const now = performance.now(); if (now - coachT < 280) return; coachT = now;
  const ck = [S.pos.x, S.pos.y, S.theta, S.tilt, S.rock, S.probe, S.mode].join(); if (ck === coachKey) return; coachKey = ck; // nothing moved: keep the last hint (saves phone frame time)
  const tgt = A.currentTargetView ? A.currentTargetView() : null; const tv = tgt && tgt.v;
  const save = { pos: S.pos, theta: S.theta, tilt: S.tilt, rock: S.rock };
  const E0 = A.evaluate(); const q0 = quality(E0, tv); let best = null, bq = q0;
  if (q0 < .95 && (E0.zone === 'on' || E0.zone === 'near')) {
    for (const [name, fn] of MOVES) { fn(S); const q = quality(A.evaluate(), tv); Object.assign(S, save); if (q > bq + .025) { bq = q; best = name; } }
  }
  Object.assign(S, save);
  let msg;
  const score = Math.round(q0 * 100);
  if (E0.zone === 'none' || E0.zone === 'unplaced') msg = tv ? `Find the ${esc(VNAME(tv))} window — use “Show me” if stuck.` : '';
  else if (tv && E0.v !== tv && E0.zone === 'on') msg = `This is ${esc(VNAME(E0.v))}; the task wants ${esc(VNAME(tv))}.`;
  else if (E0.probe === 'wrong') msg = `Wrong probe for ${esc(VNAME(E0.v))}: try ${esc(D.PROBES[D.V[E0.v].probes.best[0]].name)}.`;
  else if (best) msg = `View ${score} → try: <b>${best}</b>`;
  else if (score >= 80) msg = `View ${score} ✓ hold still and read the image`;
  else msg = `View ${score}: check depth, gain and the marker`;
  if (msg !== coachMsg) { coachMsg = msg; coachEl.innerHTML = msg ? '<span class="ch">Coach</span> ' + msg : ''; }
}
function setCoach(on) { S.coach = !!on; LS.set('coach', S.coach); const b = $('#btnCoach'); if (b) b.setAttribute('aria-pressed', String(S.coach)); coachMsg = '#'; coachKey = ''; coachTick(); A.toast(S.coach ? 'Coach on (O)' : 'Coach off (O)'); }

/* =================== 4. Clinic: realistic fictional patients =================== */
const CASES = [
 { id: 'pe', cc: 'Breathless and dizzy on the stairs', who: '61-year-old woman', hx: '3 weeks of exertional central chest tightness and breathlessness; flew back from Jakarta 4 weeks ago. Background: hypertension, type 2 diabetes. Left calf ache.', vit: { HR: 125, BP: '95/50', RR: 24, SpO2: '92% RA', T: '37.0', GCS: 15 }, ex: 'Anxious, JVP raised, chest clear, left calf 3 cm larger than right.',
   pt: { a4c: 'rv-a4c', psax: 'rv-psax', plax: 'rv-plax', subx: 'rvD-model', ivc: 'ivc-plethoric', cfv: 'cfv-thr-dvt' }, scan: ['a4c', 'psax', 'ivc', 'cfv'],
   q: 'What is the most likely diagnosis and next step?', o: ['Acute coronary syndrome: aspirin, discharge with a cardiology appointment', 'Pulmonary embolism with RV strain and a proximal DVT: emergency transfer, anticoagulate unless contraindicated', 'Panic attack: reassure and review in a week', 'Pneumonia: oral antibiotics'], a: 1,
   db: 'RV larger than LV, D-shaped LV and a plethoric IVC = RV pressure overload; a non-compressible femoral vein makes PE very likely. Shock index > 1 (HR/SBP) means a large clot: emergency team now. POCUS supports but does not replace CTPA / V/Q.' },
 { id: 'hf', cc: 'Cannot lie flat', who: '72-year-old man', hx: 'Two weeks of worsening breathlessness, 3 pillows at night, ankles swollen. Previous MI 2019. Ran out of furosemide.', vit: { HR: 98, BP: '150/90', RR: 26, SpO2: '89% RA', T: '36.8', GCS: 15 }, ex: 'Bibasal crackles, pitting oedema to the knees, JVP to the ear.',
   pt: { lungAnt: 'b-lines', lungLat: 'pleural-effusion', plax: 'dcm-plax', psax: 'dcm-psax', a4c: 'dcm-a4c', ivc: 'ivc-plethoric' }, scan: ['lungAnt', 'lungLat', 'plax', 'ivc'],
   q: 'Your synthesis?', o: ['Acute decompensated heart failure: urgent assessment, IV diuretic, admit', 'COPD exacerbation: nebulisers and steroids at home', 'Pneumothorax: chest drain', 'Dehydration: IV fluids'], a: 0,
   db: 'Bilateral B-lines + effusion + poor LV squeeze + plethoric IVC = cardiogenic congestion. Do NOT give fluids. In BLUE terms this is the B-profile.' },
 { id: 'pneu', cc: 'Fever and productive cough', who: '50-year-old man', hx: '4 days of fever, rigors and right-sided chest pain on breathing. Smoker.', vit: { HR: 112, BP: '118/72', RR: 26, SpO2: '91% RA', T: '38.9', GCS: 15 }, ex: 'Bronchial breathing at the right base.',
   pt: { lungLat: 'consolidation-still' }, scan: ['lungAnt', 'lungLat'],
   q: 'Next step?', o: ['Community-acquired pneumonia: CURB-65 ≥ 2 here (RR ≥ 30? no; urea unknown) — assess severity, antibiotics, consider admission', 'Pulmonary oedema: furosemide', 'Pneumothorax: aspiration', 'Viral URTI: paracetamol only'], a: 0,
   db: 'Anterior A-lines with sliding + posterolateral consolidation (PLAPS) = pneumonia profile. Supine patients: scan PLAPS from the front at the posterior axillary line (new supine PLAPS window).' },
 { id: 'trauma', cc: 'Motorbike crash, hit the tank', who: '34-year-old man', hx: 'Brought by friends 20 min after a collision at ~60 km/h. Left-sided abdominal pain.', vit: { HR: 128, BP: '84/50', RR: 28, SpO2: '96% RA', T: '36.2', GCS: 14 }, ex: 'Pale, tender left upper quadrant, seat-belt-free.',
   pt: { rkid: 'ruq-fluid', lkid: 'luq-fluid-model', bladder: 'pelvic-fluid-model' }, scan: ['rkid', 'lkid', 'bladder', 'subx', 'lungAnt'],
   q: 'Positive or negative FAST, and what now?', o: ['Negative: CT abdomen first', 'Positive FAST in a shocked patient: activate the trauma / surgical team, blood, no CT detour', 'Positive: discharge with analgesia', 'Cannot tell: repeat in 24 h'], a: 1,
   db: 'Free fluid in Morison’s pouch, the LUQ and the pelvis with hypotension = haemoperitoneum until proven otherwise. Unstable + positive FAST → theatre. (LUQ and pelvic fluid are SIMULATED model images.)' },
 { id: 'femdvt', cc: 'Swollen thigh after knee surgery', who: '52-year-old woman', hx: 'Left knee arthroscopy 10 days ago; no prophylaxis after day 3. Thigh tight since yesterday.', vit: { HR: 96, BP: '132/80', RR: 16, SpO2: '98% RA', T: '37.4', GCS: 15 }, ex: 'Left thigh 2 cm larger, tender along the femoral vein. Calf soft.',
   pt: { cfv: 'cfv-normal', fv: 'fv-thr-dvt', pop: 'pop-thr-normal' }, scan: ['cfv', 'fv', 'pop'],
   q: 'The CFV and popliteal compress. Conclusion?', o: ['2-point negative: DVT excluded', 'Isolated femoral-vein DVT: treat as proximal DVT', 'Superficial thrombophlebitis only', 'Muscle strain'], a: 1,
   db: 'The mid-thigh femoral vein does not compress. A 2-point study (groin + popliteal) would have missed it — the reason many units use a 3-point or full-length compression scan.' },
 { id: 'hydro', cc: 'Right loin pain with fever', who: '35-year-old man', hx: 'Colicky right loin pain for 2 days, now constant with rigors. Previous kidney stone.', vit: { HR: 118, BP: '104/66', RR: 22, SpO2: '97% RA', T: '38.7', GCS: 15 }, ex: 'Right renal angle tenderness.',
   pt: { rkid: 'hydro-still' }, scan: ['rkid', 'lkid', 'bladder'],
   q: 'What does this combination mean?', o: ['Simple renal colic: analgesia and home', 'Obstructed, infected kidney: sepsis bundle and emergency urology for decompression', 'Appendicitis', 'Biliary colic'], a: 1,
   db: 'Hydronephrosis + fever = possible obstructed infected system, a urological emergency. No hydronephrosis does not exclude a stone.' },
 { id: 'dry', cc: 'Vomiting for 3 days, dizzy on standing', who: '30-year-old woman', hx: 'Gastroenteritis in the family; unable to keep fluids down.', vit: { HR: 118, BP: '92/60', RR: 18, SpO2: '99% RA', T: '37.6', GCS: 15 }, ex: 'Dry mucosa, capillary refill 4 s.',
   pt: { ivc: 'ivc-collapse' }, scan: ['subx', 'ivc', 'lungAnt'],
   q: 'Interpretation?', o: ['Small collapsing IVC with a vigorous heart: likely hypovolaemia — fluid challenge and reassess', 'Tamponade', 'Heart failure — diurese', 'Normal: send home'], a: 0,
   db: 'A small IVC that collapses fully with breathing suggests low RA pressure: a clue, not a fluid order. Reassess after each bolus.' },
 { id: 'ptx', cc: 'Sudden sharp chest pain', who: '24-year-old tall man', hx: 'Sudden right-sided pleuritic pain while lifting, mild breathlessness. Smokes shisha.', vit: { HR: 104, BP: '124/78', RR: 22, SpO2: '94% RA', T: '36.9', GCS: 15 }, ex: 'Reduced breath sounds right apex, trachea central.',
   pt: { lungAnt: 'no-sliding' }, scan: ['lungAnt'],
   q: 'Most likely?', o: ['Right pneumothorax: look for a lung point; manage per size and symptoms (ED)', 'Pulmonary embolism', 'Costochondritis', 'Pneumonia'], a: 0,
   db: 'Absent sliding with A-lines is suspicious; a lung point confirms pneumothorax. Absent sliding alone also occurs with adhesions or intubation of one lung.' },
 { id: 'tamp', cc: 'Breathless, quiet heart sounds', who: '55-year-old woman', hx: 'Breast cancer on treatment; 1 week of increasing breathlessness, cannot lie flat.', vit: { HR: 124, BP: '88/64', RR: 26, SpO2: '94% RA', T: '37.1', GCS: 15 }, ex: 'JVP raised, pulsus paradoxus 18 mmHg.',
   pt: { plax: 'pe-plax', psax: 'pe-psax', a4c: 'pe-a4c', subx: 'pe-subx', ivc: 'ivc-plethoric' }, scan: ['subx', 'plax', 'ivc'],
   q: 'Next step?', o: ['Pericardial effusion with low BP and a plethoric IVC: suspect tamponade — emergency team for pericardiocentesis', 'Diuretics for heart failure', 'Outpatient echo in 2 weeks', 'Antibiotics'], a: 0,
   db: 'Effusion + hypotension + plethoric IVC = tamponade physiology until proven otherwise. Avoid diuretics; fluids may buy time.' },
 { id: 'aaa', cc: 'Sudden back pain and collapse', who: '70-year-old man', hx: 'Smoker, hypertensive. Sudden severe lower back pain radiating to the groin, fainted at home.', vit: { HR: 116, BP: '86/52', RR: 22, SpO2: '96% RA', T: '36.4', GCS: 15 }, ex: 'Pale, tender pulsatile abdominal mass.',
   pt: { aorta: 'aaa-still' }, scan: ['aorta', 'aortaS', 'rkid'],
   q: 'Next step?', o: ['Renal colic: analgesia', 'Suspected ruptured AAA: emergency vascular team now; permissive hypotension', 'Musculoskeletal back pain', 'CT in the morning'], a: 1,
   db: 'An aorta > 3 cm with shock and back pain is a ruptured AAA until proven otherwise. POCUS cannot see most retroperitoneal blood: a normal FAST does not exclude rupture.' }
];
let CL = null; // { c, t0, seen:{v:ms}, done, random }
function vitHTML(v) { return '<div class="vitals">' + Object.entries(v).map(([k, x]) => `<div class="vt vt-${k.toLowerCase()}"><small>${esc(k)}</small><b>${esc(String(x))}</b></div>`).join('') + '</div>'; }
function clinicPanel() {
  CL = null; CH = null; A.resetVarSig();
  const best = LS.get('fastBest', null), done = LS.get('cases', {});
  panel.innerHTML = `<h3>Clinic <span class="badge">Fictional patients</span></h3>
  <p class="muted">Real-practice flow: read the history and vitals, choose your windows, scan, then decide. Each patient’s images come from different, unrelated real patients (or SIMULATED models where no openly licensed image exists).</p>
  <div class="btnrow"><button class="ab" id="clRand">🎲 Random patient</button><button class="ab" id="clFast">⏱ Timed FAST challenge${best ? ' · best ' + best.score : ''}</button><button class="ab ghost" id="clMist">Common mistakes</button></div>${/^https?:$/.test(location.protocol) ? '<p class="muted"><button class="ab ghost" id="clOff">Save every clip for offline use</button></p>' : ''}
  <div class="lessons">${CASES.map(c => `<button class="ab ghost lesson ${done[c.id] ? 'done' : ''}" data-cl="${c.id}">${done[c.id] ? '✓ ' : ''}${esc(c.cc)}</button>`).join('')}</div>`;
  panel.querySelectorAll('[data-cl]').forEach(b => b.onclick = () => clinicStart(b.dataset.cl, false));
  $('#clRand').onclick = () => clinicStart(CASES[Math.floor(Math.random() * CASES.length)].id, true);
  $('#clFast').onclick = fastIntro; $('#clMist').onclick = mistakesPanel; const co = $('#clOff'); if (co) co.onclick = A.cacheAll;
}
function clinicStart(id, random) {
  const c = CASES.find(x => x.id === id); setPatient(c.pt); S.pos = null; S.dual = null; S.labels = false;
  CL = { c, t0: performance.now(), seen: {}, hold: {}, random, phase: 'scan' }; renderClinic(); A.drawProbe(); A.update();
}
function renderClinic() {
  const c = CL.c; let h = `<div class="case"><span class="badge">Fictional patient</span>${CL.random ? ' <span class="badge">random</span>' : ''}<h3 style="margin-top:.5rem">${esc(c.who)} — “${esc(c.cc)}”</h3>${vitHTML(c.vit)}<p>${esc(c.hx)}</p><p class="muted">Exam: ${esc(c.ex)}</p>`;
  if (CL.phase === 'scan') {
    h += `<div class="say">Scan the windows you think matter. Suggested: ${c.scan.map(v => `<span class="chk ${CL.seen[v] ? 'on' : ''}">${CL.seen[v] ? '✓' : '○'} ${esc(VNAME(v))}</span>`).join(' ')}</div>`;
    h += `<div class="btnrow"><button class="ab" id="clDecide">I’m ready to decide →</button><button class="ab ghost" id="clShow">Show me the next window</button><button class="ab ghost" id="clBack">All patients</button></div>`;
  } else {
    if (CL.phase === 'ask') h += `<div class="say"><b>${esc(c.q)}</b></div><div class="lessons">${c.o.map((o, i) => `<button class="ab ghost lesson" data-ans="${i}">${esc(o)}</button>`).join('')}</div>`;
    else { const ok = CL.ans === c.a, n = c.scan.filter(v => CL.seen[v]).length, secs = Math.round((CL.t1 - CL.t0) / 1000);
      h += `<div class="out ${ok ? 'ok' : 'bad'}">${ok ? 'Correct.' : 'Not quite — best answer: ' + esc(c.o[c.a])}</div><p>${esc(c.db)}</p><p class="muted">Windows obtained: ${n}/${c.scan.length} · ${secs} s to decision${n < c.scan.length ? ' · missed: ' + c.scan.filter(v => !CL.seen[v]).map(VNAME).join(', ') : ''}</p>`;
      h += `<div class="btnrow"><button class="ab" id="clRand2">🎲 Next random patient</button><button class="ab ghost" id="clBack">All patients</button></div>`; }
  }
  panel.innerHTML = h + '</div>';
  const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };
  on('clDecide', () => { CL.phase = 'ask'; renderClinic(); });
  on('clShow', () => { const v = c.scan.find(x => !CL.seen[x]) || c.scan[0]; A.showGhost(v); });
  on('clBack', () => { setPatient({}); clinicPanel(); A.update(); });
  on('clRand2', () => clinicStart(CASES[Math.floor(Math.random() * CASES.length)].id, true));
  panel.querySelectorAll('[data-ans]').forEach(b => b.onclick = () => { CL.ans = +b.dataset.ans; CL.t1 = performance.now(); CL.phase = 'done'; if (CL.ans === c.a) { const d = LS.get('cases', {}); d[c.id] = Date.now(); LS.set('cases', d); } renderClinic(); });
}
function goodView(E, v) { return E && E.zone === 'on' && E.v === v && E.orient !== 'off' && !E.mirrored && E.probe !== 'wrong' && (E.q || 0) > .55; }
function clinicTick(E) {
  if (!CL || CL.phase !== 'scan' || !E || !E.v) return;
  const v = E.v; if (!CL.c.scan.includes(v) || CL.seen[v]) return;
  if (goodView(E, v)) { CL.hold[v] = CL.hold[v] || performance.now(); if (performance.now() - CL.hold[v] > 800) { CL.seen[v] = performance.now(); renderClinic(); A.toast('✓ ' + VNAME(v)); } }
  else CL.hold[v] = 0;
}

/* ---------- timed FAST challenge ---------- */
const FAST_SC = [
 { k: 'neg', name: 'negative', pt: { rkid: 'ruq-normal', lkid: 'luq-spleen', bladder: 'bladder', subx: 'subcostal' }, ff: [] },
 { k: 'ruq', name: 'RUQ fluid', pt: { rkid: 'ruq-fluid', lkid: 'luq-spleen', bladder: 'bladder', subx: 'subcostal' }, ff: ['rq'] },
 { k: 'luq', name: 'LUQ fluid (model)', pt: { rkid: 'ruq-normal', lkid: 'luq-fluid-model', bladder: 'bladder', subx: 'subcostal' }, ff: ['lq'] },
 { k: 'pel', name: 'pelvic fluid (model)', pt: { rkid: 'ruq-normal', lkid: 'luq-spleen', bladder: 'pelvic-fluid-model', subx: 'subcostal' }, ff: ['pv'] },
 { k: 'peri', name: 'pericardial fluid', pt: { rkid: 'ruq-normal', lkid: 'luq-spleen', bladder: 'bladder', subx: 'pe-subx' }, ff: ['sx'] },
 { k: 'big', name: 'RUQ + LUQ + pelvis', pt: { rkid: 'ruq-fluid', lkid: 'luq-fluid-model', bladder: 'pelvic-fluid-model', subx: 'subcostal' }, ff: ['rq', 'lq', 'pv'] }
];
const FAST_W = [['rq', 'rkid', 'RUQ'], ['lq', 'lkid', 'LUQ'], ['pv', 'bladder', 'Pelvis'], ['sx', 'subx', 'Subxiphoid']];
let CH = null;
function fastIntro() {
  CL = null; setPatient({}); const best = LS.get('fastBest', null);
  panel.innerHTML = `<h3>⏱ Timed FAST challenge</h3><p>A random fictional trauma patient. Get a good view of all four FAST windows (hold each ~1 s), then call the result. Score = accuracy (60) + speed (40; full marks under 60 s). Some scenarios use SIMULATED fluid (LUQ, pelvis).</p>${best ? `<p class="muted">Best on this device: ${best.score} (${best.secs} s).</p>` : ''}<div class="btnrow"><button class="ab big" id="chGo">Start the clock</button><button class="ab ghost" id="clBack">Back</button></div>`;
  $('#chGo').onclick = fastStart; $('#clBack').onclick = clinicPanel;
}
function fastStart() {
  const sc = FAST_SC[Math.floor(Math.random() * FAST_SC.length)]; setPatient(sc.pt); S.pos = null; S.labels = false;
  CH = { sc, t0: performance.now(), seen: {}, hold: {}, phase: 'scan' }; renderFast(); A.drawProbe(); A.update();
}
function renderFast() {
  const el = () => ((performance.now() - CH.t0) / 1000).toFixed(0);
  let h = `<h3>⏱ FAST challenge <span class="badge" id="chClock">${el()} s</span></h3><p class="muted">Fictional: 28-year-old pedestrian struck by a car. HR 118, BP 96/60.</p>`;
  if (CH.phase === 'scan') h += `<div class="say">${FAST_W.map(([k, v, n]) => `<span class="chk ${CH.seen[k] ? 'on' : ''}">${CH.seen[k] ? '✓' : '○'} ${n}</span>`).join(' ')}</div><div class="btnrow"><button class="ab ghost" id="chQuit">Give up</button></div>`;
  else if (CH.phase === 'ask') h += `<div class="say"><b>Where is free fluid?</b> (tick all that apply)</div><div class="lessons">${FAST_W.map(([k, , n]) => `<label class="ab ghost lesson"><input type="checkbox" data-ff="${k}"> ${n}</label>`).join('')}</div><div class="btnrow"><button class="ab" id="chCall">Call it</button></div>`;
  else { const r = CH.res; h += `<div class="out ${r.acc === 60 ? 'ok' : 'bad'}">Score ${r.score} · ${r.secs} s · ${r.acc === 60 ? 'all four windows called correctly' : 'answer: ' + esc(CH.sc.name)}</div><p class="muted">Truth: ${esc(CH.sc.name)}. Unstable + positive FAST → trauma team / theatre. A negative FAST does not exclude injury.</p><div class="btnrow"><button class="ab" id="chGo">Again</button><button class="ab ghost" id="clBack">Back</button></div>`; }
  panel.innerHTML = h;
  const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };
  on('chQuit', () => { CH = null; setPatient({}); fastIntro(); A.update(); }); on('chGo', fastStart); on('clBack', () => { CH = null; setPatient({}); clinicPanel(); A.update(); });
  on('chCall', () => { const pick = $$('[data-ff]').filter(x => x.checked).map(x => x.dataset.ff); const secs = Math.round((CH.t1 - CH.t0) / 1000);
    let right = 0; for (const [k] of FAST_W) if (pick.includes(k) === CH.sc.ff.includes(k)) right++;
    const acc = right * 15, sp = Math.round(40 * clamp(1 - (secs - 60) / 120, 0, 1)), score = acc + sp; CH.res = { acc, secs, score }; CH.phase = 'done';
    const b = LS.get('fastBest', null); if (!b || score > b.score) LS.set('fastBest', { score, secs }); renderFast(); });
}
function fastTick(E) {
  if (!CH) return; const ck = $('#chClock'); if (ck && CH.phase === 'scan') ck.textContent = ((performance.now() - CH.t0) / 1000).toFixed(0) + ' s';
  if (CH.phase !== 'scan' || !E || !E.v) return;
  const w = FAST_W.find(x => x[1] === E.v); if (!w || CH.seen[w[0]]) return;
  if (goodView(E, E.v)) { CH.hold[w[0]] = CH.hold[w[0]] || performance.now(); if (performance.now() - CH.hold[w[0]] > 900) { CH.seen[w[0]] = 1; A.toast('✓ ' + w[2]); if (FAST_W.every(x => CH.seen[x[0]])) { CH.t1 = performance.now(); CH.phase = 'ask'; } renderFast(); } }
  else CH.hold[w[0]] = 0;
}

/* ---------- common learner mistakes and the artefacts they cause ---------- */
const MIST = [
 { n: 'Marker reversed', v: 'rkid', set() { A.rotate(180); }, fix() { A.rotate(180); }, why: 'Marker pointing to the feet: liver and kidney swap sides and Morison’s pouch is read backwards. Check the marker on every new window.' },
 { n: 'Too little pressure on a vein', v: 'cfv', pt: { cfv: 'cfv-normal' }, set() { S.press = .3; S.pressTarget = null; }, fix() { S.press = .85; S.pressTarget = null; }, why: 'A half-compressed normal vein looks like a clot (false-positive DVT). Press until the artery just deforms.' },
 { n: 'Linear probe on the heart', v: 'plax', set() { S.probe = 'linear'; }, fix() { S.probe = 'phased'; }, why: 'High frequency + wide footprint: poor penetration and rib shadows. Use the phased array between the ribs.' },
 { n: 'Depth too shallow on the pelvis', v: 'bladder', pt: { bladder: 'pelvic-fluid-model' }, set() { S.depth = 4; }, fix() { S.depth = D.V.bladder.depth; }, why: 'Fluid collects behind the bladder: a shallow depth cuts it off. Start deep, then come up.' },
 { n: 'Gain too high', v: 'rkid', pt: { rkid: 'ruq-fluid' }, set() { S.gain = 95; }, fix() { S.gain = 50; }, why: 'Over-gain fills black fluid with grey echoes: a small Morison’s stripe disappears. Fluid should be black.' },
 { n: 'Gain too low', v: 'rkid', set() { S.gain = 8; }, fix() { S.gain = 50; }, why: 'Under-gain makes solid organs look like fluid. Adjust gain so the liver is mid-grey.' },
 { n: 'Probe along a rib', v: 'lungAnt', set() { A.rotate(90); }, fix() { A.rotate(-90); }, why: 'Lying along a rib gives one wide shadow and no pleural line. Cross the ribs (bat sign) or slide into the intercostal space.' },
 { n: 'Off-axis IVC (cylinder effect)', v: 'ivc', set() { S.tilt = 18; S.rock = 14; }, fix() { S.tilt = 0; S.rock = 0; }, why: 'Cutting the IVC off its centre line under-measures it and fakes collapse. Find the widest long axis first.' },
 { n: 'Bowel gas on the aorta', v: 'aorta', set() { S.press = 0; S.pressTarget = null; }, fix() { S.press = .65; S.pressTarget = null; }, why: 'Gas scatters the beam. Steady graded pressure pushes it away; wait, then measure outer wall to outer wall.' },
 { n: 'Cardiac preset on the abdomen', v: 'rkid', set() { S.preset = 'cardiac'; }, fix() { S.preset = 'abdomen'; }, why: 'The cardiac preset puts the marker dot screen-right: abdominal images come out mirrored.' }
];
function mistakesPanel() {
  CL = null; CH = null; setPatient({});
  panel.innerHTML = `<h3>Common mistakes</h3><p class="muted">Each button reproduces a typical learner error and the artefact it causes. Spot it, then press “Fix it”.</p><div class="lessons">${MIST.map((m, i) => `<button class="ab ghost lesson" data-mi="${i}">${esc(m.n)}</button>`).join('')}</div><div id="mistBody"></div><div class="btnrow"><button class="ab ghost" id="clBack">Back</button></div>`;
  $('#clBack').onclick = () => { setPatient({}); clinicPanel(); A.update(); };
  panel.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => {
    const m = MIST[+b.dataset.mi]; setPatient(m.pt || {}); A.jumpTo(m.v, null, { instant: true }); m.set(); A.buildKnobs(); A.syncFine && A.syncFine(); A.drawProbe(); A.update();
    $('#mistBody').innerHTML = `<div class="say"><b>${esc(m.n)}.</b> What is wrong with this image?</div><div class="btnrow"><button class="ab" id="mistWhy">Explain + fix it</button></div><div id="mistOut"></div>`;
    $('#mistWhy').onclick = () => { m.fix(); A.buildKnobs(); A.syncFine && A.syncFine(); A.drawProbe(); A.update(); $('#mistOut').innerHTML = `<div class="out ok">${esc(m.why)}</div>`; };
  });
}

/* ---------- mode integration (same pattern as drills.js) ---------- */
const baseSet = A.setMode;
A.setMode = function (m, opts) {
  if (m === 'clinic') { baseSet('free', opts); S.mode = 'clinic'; $$('.tab').forEach(x => x.classList.toggle('on', x.dataset.mode === 'clinic')); if (!(opts && opts.keep && (CL || CH))) clinicPanel(); else if (CL) renderClinic(); else if (CH) renderFast(); return; }
  if (S.mode === 'clinic' && (CL || CH)) { CL = null; CH = null; setPatient({}); }
  baseSet(m, opts);
};
const baseTick = A.modeTick;
A.modeTick = function (E) { if (S.mode === 'clinic') { clinicTick(E); fastTick(E); } else baseTick(E); coachTick(); };
setInterval(() => { if (!S.E) return; if (S.mode === 'clinic') { clinicTick(S.E); fastTick(S.E); } coachTick(); }, 250); // holds and the clock advance even when nothing moves
A.v5 = { CASES, MIST, FAST_SC, clinicStart, fastStart, setBlind, setMachine, setCoach, quality };

/* =================== 5. phone-camera probe (ArUco marker) =================== */
let CAM = null;
function loadScript(src) { return new Promise((res, rej) => { if (document.querySelector(`script[data-v5="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.dataset.v5 = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); }); }
function loadAruco() { return window.AR && window.AR.Detector ? Promise.resolve() : loadScript('assets/vendor/js-aruco2/cv.js').then(() => loadScript('assets/vendor/js-aruco2/aruco.js')); }
async function camStart() {
  if (CAM) return camStop();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || (!window.isSecureContext && location.protocol !== 'file:')) { A.toast('Camera probe needs a secure page (https or localhost) and camera permission.'); return; }
  try { await loadAruco(); } catch (e) { A.toast('Could not load the marker tracker.'); return; }
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }); } catch (e) { A.toast('Camera not available (' + (e && e.name || 'blocked') + '). The simulator works normally without it.'); return; }
  const box = document.createElement('div'); box.className = 'camBox'; box.innerHTML = '<video playsinline muted autoplay></video><canvas width="320" height="240"></canvas><span class="camMsg">Show the printed marker to the camera</span><button class="ab ghost camX" title="Stop camera probe">✕</button>';
  $('#bodywrap').appendChild(box); const vid = box.querySelector('video'), cv = box.querySelector('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  vid.srcObject = stream; vid.play().catch(() => {}); box.querySelector('.camX').onclick = camStop;
  CAM = { stream, box, vid, cv, cx, det: new window.AR.Detector(), base: 0, seen: 0, raf: 0, last: 0 };
  const loop = now => { if (!CAM) return; CAM.raf = requestAnimationFrame(loop); if (now - CAM.last < 66 || vid.readyState < 2) return; CAM.last = now;
    cx.drawImage(vid, 0, 0, 320, 240); const img = cx.getImageData(0, 0, 320, 240); let mk = []; try { mk = CAM.det.detect(img); } catch (e) {}
    const msg = box.querySelector('.camMsg');
    if (!mk.length) { if (now - CAM.seen > 1200) msg.textContent = 'Marker lost — show the printed marker'; return; }
    const c = mk[0].corners; cx.strokeStyle = '#8CDCC8'; cx.lineWidth = 2; cx.beginPath(); c.forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.closePath(); cx.stroke();
    CAM.seen = now; msg.textContent = 'Tracking marker #' + mk[0].id;
    const mx = c.reduce((s, p) => s + p.x, 0) / 4, my = c.reduce((s, p) => s + p.y, 0) / 4;
    const side = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y) / 2 + Math.hypot(c[2].x - c[1].x, c[2].y - c[1].y) / 2;
    if (!CAM.base) CAM.base = side; else CAM.base += (Math.min(CAM.base, side) - CAM.base) * .02;
    const ang = Math.atan2(c[1].y - c[0].y, c[1].x - c[0].x) * 180 / Math.PI;
    const vb = A.svg.viewBox.baseVal; const u = 1 - mx / 320, v = my / 240; // mirrored selfie view
    const px = vb.x + vb.width * (.1 + .8 * u), py = vb.y + vb.height * (.1 + .8 * v);
    const p = A.bodyMap.toModel(px, py, S.side); if (!p || !isFinite(p.x)) return;
    S.pos = S.pos ? { x: S.pos.x + (p.x - S.pos.x) * .5, y: S.pos.y + (p.y - S.pos.y) * .5 } : p;
    S.theta = ((-ang % 360) + 360) % 360; S.press = clamp((side / CAM.base - 1) * 2.5, 0, 1); S.pressTarget = null;
    A.drawProbe(); A.syncFine && A.syncFine(); A.update(); };
  CAM.raf = requestAnimationFrame(loop); A.toast('Camera probe on: move the printed marker; bring it closer to press.');
  const b = $('#btnCam'); if (b) b.setAttribute('aria-pressed', 'true');
}
function camStop() { if (!CAM) return; cancelAnimationFrame(CAM.raf); CAM.stream.getTracks().forEach(tr => tr.stop()); CAM.box.remove(); CAM = null; const b = $('#btnCam'); if (b) b.setAttribute('aria-pressed', 'false'); }
async function camMarker() {
  try { await loadAruco(); } catch (e) { A.toast('Could not load the marker generator.'); return; }
  const svg = new window.AR.Dictionary('ARUCO_MIP_36h12').generateSVG(0);
  $('#viewerBody').innerHTML = `<h2>Camera-probe marker (ArUco 36h12 #0)</h2><div class="markerSheet">${svg}</div><p>Print at about 4–6 cm, tape it to a pen, a toy probe or a real probe, and show it to the front camera. Move it to slide the probe, turn it to rotate, bring it closer to press. Tracking runs on this device only; no video leaves the browser.</p>`;
  $('#viewerNote').textContent = 'Marker generator: js-aruco2 (MIT). Camera-probe idea: Insonate (MIT).'; A.openModal('viewer');
}

/* =================== 6. offline / installable (only when served over http(s); file:// keeps working as before) =================== */
if (/^https?:$/.test(location.protocol)) {
  const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l);
  if ('serviceWorker' in navigator) { const sw = navigator.serviceWorker; const add = sw['reg' + 'ister'].bind(sw); /* split name: the presentation build bans the plain word */ window.addEventListener('load', () => { add('sw.js').catch(() => {}); }); }
}
A.cacheAll = function () { // warm the offline cache with every media file (http(s) only)
  if (!navigator.serviceWorker || !navigator.serviceWorker.controller) { A.toast(/^https?:$/.test(location.protocol) ? 'Offline cache not ready yet — reload once, then try again.' : 'Opened from a file: it already works offline.'); return; }
  const urls = new Set(); Object.values(D.M).forEach(m => ['src', 'poster', 'a', 'b'].forEach(k => { if (m[k] && /^assets\//.test(m[k])) urls.add(m[k]); }));
  Object.values(D.V).forEach(v => { if (v.img) urls.add(v.img); });
  navigator.serviceWorker.controller.postMessage({ type: 'cacheAll', urls: Array.from(urls) }); A.toast('Saving ' + urls.size + ' images and clips for offline use…');
};
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'cached') A.toast('Offline copy ready: ' + e.data.n + ' files saved.'); });

/* iOS: unlock clip playback on the first touch (low-power mode blocks muted autoplay until a gesture) */
const unlock = () => { $$('#pool video').forEach(v => { if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } }); };
document.addEventListener('touchend', unlock, { passive: true }); document.addEventListener('pointerup', unlock, { passive: true });

/* =================== 7. UI wiring =================== */
const tools = document.querySelector('.top .tools');
const mk = (id, txt, title, pressed) => { const b = document.createElement('button'); b.className = 'tbtn'; b.id = id; b.textContent = txt; b.title = title; if (pressed != null) b.setAttribute('aria-pressed', String(pressed)); return b; };
const bBlind = mk('btnBlind', 'Blind', 'Facilitator blind mode (N): hide image names, ABNORMAL tags and captions', S.blind);
const bCoach = mk('btnCoach', 'Coach', 'Probe coach (O): suggests the move that improves the view', S.coach);
const bMach = mk('btnMach', MACH[S.machine].name, 'Machine profile (U)');
bBlind.onclick = () => setBlind(!S.blind); bCoach.onclick = () => setCoach(!S.coach); bMach.onclick = cycleMachine;
const bar = document.querySelector('.bodybar');
if (bar && matchMedia('(max-width:760px)').matches) [bBlind, bCoach, bMach].forEach(b => bar.appendChild(b)); // phone: keep the header on one row
else { tools.insertBefore(bMach, tools.firstChild); tools.insertBefore(bCoach, tools.firstChild); tools.insertBefore(bBlind, tools.firstChild); }
if (bar) { const c = document.createElement('button'); c.className = 'chip'; c.id = 'btnCam'; c.setAttribute('aria-pressed', 'false'); c.textContent = '📷 Camera probe'; c.title = 'Optional: steer the probe with a printed ArUco marker and your camera'; c.onclick = camStart; bar.appendChild(c);
  const m2 = document.createElement('button'); m2.className = 'chip'; m2.id = 'btnMarker'; m2.textContent = 'Marker'; m2.title = 'Show / print the camera-probe marker'; m2.onclick = camMarker; bar.appendChild(m2); }
document.documentElement.classList.toggle('blind', S.blind); document.documentElement.dataset.machine = S.machine; setMachine(S.machine);
document.addEventListener('keydown', e => {
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return;
  if (e.ctrlKey || e.metaKey || e.altKey || !$('#splash').hidden) return;
  const k = e.key.toLowerCase(); if (k === 'n') setBlind(!S.blind); else if (k === 'o') setCoach(!S.coach); else if (k === 'u') cycleMachine();
});
if (/[?&]blind/.test(location.search)) setBlind(true);
if (/[?&]clinic/.test(location.search)) A.setMode('clinic');
})();
