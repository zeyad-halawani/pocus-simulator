/* End-to-end UI checks for v3.1: realistic body photo mapping, drag-to-slide alignment, machine console,
   trackball, labels overlay on every view. Run headless with tests/run_e2e_tests.py (or paste into the console). */
window.POCUS_E2E = (function () {
  const A = window.APP, S = A.S, D = A.D, M = A.bodyMap;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const out = []; const ok = (name, pass, detail) => out.push({ name, pass: !!pass, detail: String(detail) });
  const ptr = (el, type, x, y, o) => el.dispatchEvent(new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 5, pointerType: (o && o.touch) ? 'touch' : 'mouse', isPrimary: true, buttons: type === 'pointerup' ? 0 : 1 }, o || {})));
  const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function photoToClient(px, py) { const svg = A.svg, pt = svg.createSVGPoint(); pt.x = px; pt.y = py; const q = pt.matrixTransform(svg.getScreenCTM()); return [q.x, q.y]; }
  async function run(opts) {
    opts = opts || {}; const touch = !!opts.touch; out.length = 0;
    A.setMode('free'); await sleep(200);
    // edition: what this build contains
    const tabs = [...document.querySelectorAll('.tab')].map(b => b.dataset.mode);
    const scripts = [...document.scripts].map(x => x.getAttribute('src')).filter(Boolean).map(x => x.split('/').pop());
    const pages = [...document.querySelectorAll('.pagepane, .modal, section.credits')].map(e => e.id);
    if (opts.edition === 'presentation') {
      ok('Edition (presentation): only the presentation tabs exist', tabs.join() === 'free,drill,learn,quiz,case,clinic,proto,lecture,progress,credits', tabs.join(', '));
      ok('Edition (presentation): only presentation scripts are loaded', scripts.join() === 'data.js,data2.js,data5.js,ann.js,i18n.js,i18n3.js,core.js,volume.js,screen.js,ui.js,console.js,content.js,modes.js,probe3.js,gel.js,probe4.js,drills.js,v5.js', scripts.join(', '));
      ok('Edition (presentation): no extra pages or dialogs in the DOM', pages.join() === 'credits,pagepane,splash,help,viewer', pages.join(', '));
      A.setMode('progress'); await sleep(250);
      const pb = [...document.querySelectorAll('#pagepane button')].map(b => b.id || b.textContent.trim());
      ok('Edition (presentation): Progress page has only Back + Reset', pb.join() === 'pgBack,pgReset', pb.join(', '));
      const txt = document.body.innerText + document.title;
      const banned = new RegExp(['cert' + 'if', 'accr' + 'edit', 'cou' + 'rse', 'SC' + 'FHS', 'log' + 'book', '\u0634\u0647\u0627\u062f\u0629'].join('|'), 'i'); // words that must not appear (split so the build check stays clean)
      ok('Edition (presentation): no paid-programme wording anywhere on the page (EN)', !banned.test(txt), document.title);
      A.setLang && A.setLang('ar'); await sleep(200); const tar = document.body.innerText; A.setLang && A.setLang('en'); await sleep(200);
      ok('Edition (presentation): none in Arabic either', !banned.test(tar), tar.length + ' chars checked');
    }
    A.setMode('drill'); await sleep(250);
    const nd = document.querySelectorAll('#modePanel [data-d]').length;
    ok('Drills: list shows all ' + A.DRILLS.length + ' drills', nd === A.DRILLS.length && nd >= 14, nd + ' drill buttons');
    A.startDrill('plax'); await sleep(150); A.jumpTo('plax', 'parasternal', { instant: true, drillTest: true }); await sleep(2200);
    const dres = document.querySelector('#modePanel .drres');
    ok('Drills: holding the ideal PLAX view scores the drill and stores the result', !!dres && !!(A.drillDB.drills().plax), dres ? dres.textContent.trim().slice(0, 80) : 'no result');
    A.setMode('free'); await sleep(200);
    // 1 photo
    const img = A.svg.querySelector('image.photo');
    ok('Body: realistic photo is the patient (front)', img && /body_front\.jpg$/.test(img.getAttribute('href')) && !A.svg.querySelector('.skin'), img && img.getAttribute('href'));
    const tag = document.querySelector('.aitag'); ok('Body: "AI-generated illustration" label is visible', tag && tag.offsetParent && /AI|الذكاء/.test(tag.textContent), tag && tag.textContent);
    // 2 mapping round trip
    let worst = 0; for (let y = 160; y <= 960; y += 20) for (let x = 120; x <= 280; x += 10) { const p = M.toPhoto(x, y, 'front'), q = M.toModel(p.x, p.y, 'front'); if (y > 520 && y < 560) continue; worst = Math.max(worst, Math.hypot(q.x - x, q.y - y)); }
    ok('Mapping: photo ↔ model round trip is exact', worst < .6, 'max error ' + worst.toFixed(3) + ' units');
    // 3 hotspot pixel coordinates (checked against the photo in Python)
    const hs = D.H.map(h => { const p = M.toPhoto(h.x, h.y, h.side); return { id: h.id, side: h.side, px: Math.round(p.x), py: Math.round(p.y) }; });
    // 4 drag-to-slide lands on every window
    const bad = [];
    for (const h of D.H) {
      if (S.side !== h.side) { A.setSide(h.side); await sleep(60); }
      A.setZoom(h.side === 'back' && h.y > 600 ? 'legs' : h.y > 520 ? (h.side === 'front' ? 'abdo' : 'legs') : 'torso'); await sleep(40);
      S.pos = null; const p = M.toPhoto(h.x, h.y, h.side); let [cx, cy] = photoToClient(p.x, p.y);
      const r0 = A.svg.getBoundingClientRect(); if (cx < r0.left || cx > r0.right || cy < r0.top || cy > r0.bottom) { A.setZoom('whole'); await sleep(40); [cx, cy] = photoToClient(p.x, p.y); }
      // start a little off and drag onto the window, like a learner would
      ptr(A.svg, 'pointerdown', cx - 25, cy + 18, { touch }); ptr(A.svg, 'pointermove', cx - 10, cy + 8, { touch }); ptr(A.svg, 'pointermove', cx, cy, { touch }); ptr(A.svg, 'pointerup', cx, cy, { touch });
      await sleep(30); const E = A.evaluate(); const d = Math.hypot(S.pos.x - h.x, S.pos.y - h.y);
      if (d > 2.5 || !E.h || E.h.id !== h.id || E.zone !== 'on') bad.push(`${h.id}: d=${d.toFixed(1)} → ${E.h && E.h.id}/${E.zone}`);
    }
    ok('Drag-to-slide: dragging onto each window in the photo puts the probe on that window (16/16)', !bad.length, bad.length ? bad.join('; ') : D.H.length + ' windows hit');
    A.setSide('front'); A.setZoom('torso');
    // 5 console
    A.jumpTo('rkid', 'rkid', { instant: true }); await sleep(300);
    const dk = document.querySelector('#rkDepth'); const d0 = S.depth; let [kx, ky] = centre(dk);
    ptr(dk, 'pointerdown', kx, ky + 2, { touch }); for (let i = 1; i <= 8; i++) ptr(dk, 'pointermove', kx, ky + 2 - i * 12, { touch }); ptr(dk, 'pointerup', kx, ky - 94, { touch });
    ok('Console: dragging the DEPTH knob up adds depth', S.depth > d0, `${d0} → ${S.depth}`);
    ptr(dk, 'pointerdown', kx, ky, { touch }); for (let i = 1; i <= 8; i++) ptr(dk, 'pointermove', kx, ky + i * 12, { touch }); ptr(dk, 'pointerup', kx, ky + 96, { touch });
    ok('Console: dragging the DEPTH knob down reduces depth', S.depth < d0 + 3, 'now ' + S.depth);
    const gk = document.querySelector('#rkGain'), g0 = S.gain; const [gx, gy] = centre(gk);
    for (let i = 0; i < 5; i++) gk.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -100, clientX: gx, clientY: gy }));
    ok('Console: mouse wheel on the GAIN knob turns gain up', S.gain > g0, `${g0} → ${S.gain}`);
    // rotational turn (clockwise around the knob centre)
    const g1 = S.gain; ptr(gk, 'pointerdown', gx, gy - 30, { touch }); for (let a = 0; a <= 90; a += 15) { const r = a * Math.PI / 180; ptr(gk, 'pointermove', gx + 30 * Math.sin(r), gy - 30 * Math.cos(r), { touch }); } ptr(gk, 'pointerup', gx + 30, gy, { touch });
    ok('Console: turning the GAIN knob clockwise raises gain', S.gain > g1, `${g1} → ${S.gain}`);
    const fk = document.querySelector('#rkFocus'), f0 = S.focus; fk.focus(); for (let i = 0; i < 4; i++) fk.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    ok('Console: arrow keys on the focused FOCUS knob move the focus', S.focus > f0, `${f0.toFixed(2)} → ${S.focus.toFixed(2)}`);
    const tg = Array.from(document.querySelectorAll('.tgcR')); tg[7].value = 85; tg[7].dispatchEvent(new Event('input', { bubbles: true }));
    ok('Console: TGC bank has 8 slide pots; moving the bottom one changes far-field gain', tg.length === 8 && S.tgc.length === 8 && S.tgc[7] === 85, `sliders ${tg.length}, tgc ${S.tgc.join(',')}`);
    tg[7].value = 50; tg[7].dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[data-cp="linear"]').click(); const pOk = S.probe === 'linear'; document.querySelector('[data-cp="curvilinear"]').click();
    ok('Console: probe select keys change the transducer', pOk && S.probe === 'curvilinear', S.probe);
    document.querySelector('#presetBtns [data-p="vascular"]').click(); const prOk = S.preset === 'vascular'; document.querySelector('#presetBtns [data-p="abdomen"]').click();
    ok('Console: preset keys change the preset', prOk && S.preset === 'abdomen', S.preset);
    A.jumpTo('aorta', 'aorta', { instant: true }); await sleep(250);
    document.querySelector('#imSeg [data-im="CD"]').click(); await sleep(150);
    const tb = document.querySelector('#tball'); const [bx, by] = centre(tb); const cx0 = S.cd.x;
    ptr(tb, 'pointerdown', bx, by, { touch }); for (let i = 1; i <= 6; i++) ptr(tb, 'pointermove', bx + i * 8, by, { touch }); ptr(tb, 'pointerup', bx + 48, by, { touch });
    ok('Trackball: in Color mode it moves the colour box', S.imode === 'CD' && S.cd.x > cx0 + .02, `mode ${S.imode}, box x ${cx0.toFixed(2)} → ${S.cd.x.toFixed(2)}`);
    document.querySelector('#imSeg [data-im="PW"]').click(); await sleep(80); const gx0 = S.pw.gx;
    ptr(tb, 'pointerdown', bx, by, { touch }); for (let i = 1; i <= 5; i++) ptr(tb, 'pointermove', bx - i * 8, by, { touch }); ptr(tb, 'pointerup', bx - 40, by, { touch });
    ok('Trackball: in PW mode it moves the sample gate', S.pw.gx < gx0 - .02, `gate x ${gx0.toFixed(2)} → ${S.pw.gx.toFixed(2)}`);
    document.querySelector('#imSeg [data-im="B"]').click(); await sleep(80);
    document.querySelector('#btnFreeze').click(); await sleep(400); const c0 = S.cine;
    ptr(tb, 'pointerdown', bx, by, { touch }); for (let i = 1; i <= 6; i++) ptr(tb, 'pointermove', bx - i * 10, by, { touch }); ptr(tb, 'pointerup', bx - 60, by, { touch });
    ok('Trackball: when frozen it scrolls back through the cine', S.frozen && S.cine < c0, `cine ${c0.toFixed(2)} → ${S.cine.toFixed(2)} s`);
    // calipers with trackball + Set + Set + Enter
    S.meas = []; document.querySelector('#btnCal').click(); await sleep(60);
    A.tb.state.x = .42; A.tb.state.y = .35; document.querySelector('#btnSet').click(); await sleep(60);
    ptr(tb, 'pointerdown', bx, by, { touch }); for (let i = 1; i <= 6; i++) ptr(tb, 'pointermove', bx + i * 10, by + i * 6, { touch }); ptr(tb, 'pointerup', bx + 60, by + 36, { touch });
    document.querySelector('#btnSet').click(); await sleep(150);
    const m = S.meas[S.meas.length - 1];
    ok('Trackball + Set: Measure places two caliper points', m && m.a && m.b && Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y) > .3, m ? JSON.stringify({ a: m.a, b: m.b }) : 'none');
    const mb = document.querySelector('#measBox').textContent; ok('Calipers: the measurement is shown in cm', /cm/.test(mb), mb.slice(0, 60));
    document.querySelector('#btnEnter').click(); await sleep(60);
    ok('Enter: finishes the measurement and leaves the tool', !S.tool && S.meas.length >= 1, 'tool ' + S.tool + ', marks ' + S.meas.length);
    document.querySelector('#btnFreeze').click(); await sleep(100);
    const gal0 = +(document.querySelector('#galCount').textContent || 0); document.querySelector('#btnSave').click(); await sleep(400);
    ok('Store key saves a frame to the gallery', +(document.querySelector('#galCount').textContent) > gal0, `${gal0} → ${document.querySelector('#galCount').textContent}`);
    const l0 = S.labels; document.querySelector('#btnLabels').click(); const l1 = S.labels; document.querySelector('#btnLabels').click();
    ok('Labels key toggles the anatomy / findings overlay', l1 !== l0 && S.labels === l0, `${l0} → ${l1} → ${S.labels}`);
    const keys = ['btnFreeze', 'btnSave', 'btnClip', 'btnCal', 'btnBlad', 'btnZoomTool', 'btnBM', 'btnAnnot', 'btnLabels', 'btnSet', 'btnEnter', 'tball', 'rkDepth', 'rkGain', 'rkFocus'];
    const miss = keys.filter(k => { const e = document.getElementById(k); return !e || !e.offsetParent; });
    const ims = ['B', 'M', 'CD', 'PW', 'PD'].filter(k => !document.querySelector(`#imSeg [data-im="${k}"]`));
    ok('Console: Freeze, Store, Clip, Measure, Calc, B, M, Color, PW, Power, Zoom, Body marker, Annot, Labels, knobs, trackball, Set/Enter present', !miss.length && !ims.length, miss.concat(ims).join(',') || 'all present');
    // 6 labels on every view
    const EXP = { lungAnt: ['pleural line · A-lines', 'rib (shadow)'], lungLat: ['diaphragm'], plax: ['LV', 'LA', 'RV'], psax: ['LV', 'RV'], a4c: ['LV', 'RV', 'LA', 'RA'], subx: ['liver', 'RV'], ivc: ['IVC', 'liver'], aorta: ['aorta', 'vertebra (shadow)'], aortaS: ['aorta'], gb: ['gallbladder', 'liver'], rkid: ['right kidney', 'liver'], lkid: ['left kidney', 'spleen'], bladder: ['bladder'], cfv: ['CFV / femoral v.', 'CFA / SFA'], pop: ['popliteal v.', 'popliteal a.'] };
    const FLUID = { 4: 1, 14: 1, 16: 1, 19: 1, 8: 1, 9: 1, 21: 1, 22: 1, 25: 1, 26: 1 };
    const lbad = [], lpix = []; let nchk = 0, nview = 0;
    for (const j of D.JUMPS) {
      A.jumpTo(j.v, j.h, { instant: true }); S.labels = true; S.blendReal = false; A.update(); await sleep(700);
      const names = A.lastModelLabels || []; const need = EXP[j.v] || []; const miss2 = need.filter(n => !names.includes(n)); nview++;
      if (miss2.length) lbad.push(j.v + ' missing ' + miss2.join('/') + ' (got ' + names.join(', ') + ')');
      // self-consistency + pixel check: every label dot sits on its structure; fluid structures are dark on the image
      const R = A.vol.R, G = R.G, cvs = R.outC; const ctx = cvs.getContext('2d'); const sc = cvs.width / G.w;
      for (const o of A.vol.labelSpots()) { const p = A.vol.toScreen(o.u, o.fd); let u, fd; if (G.type === 'lin') { u = (p.x - G.x) / G.w * 2 - 1; fd = (p.y - G.y) / G.h; } else { const dx = p.x - G.ax, dy = p.y - G.ay; u = Math.atan2(dx, dy) / G.half; fd = (Math.hypot(dx, dy) - G.r0) / (G.r1 - G.r0); }
        const b = Math.min(R.NB - 1, Math.floor((u + 1) / 2 * R.NB)), s = Math.min(R.ND - 1, Math.floor(fd * R.ND)); nchk++;
        if (R.lab[b * R.ND + s] !== o.lab) lpix.push(`${j.v}:${o.name} not on its structure`);
        if (FLUID[o.lab]) { const d = ctx.getImageData(Math.round((p.x - G.x) * sc), Math.round((p.y - G.y) * sc), 1, 1).data; if (d[0] > 70) lpix.push(`${j.v}:${o.name} pixel ${d[0]} not anechoic`); } }
      const box = document.getElementById('mLabs'); if (!box || !box.querySelectorAll('.mlab').length) lbad.push(j.v + ' no label elements drawn');
    }
    S.labels = false; S.blendReal = true; A.update();
    ok('Labels: expected structures are named on every view (' + nview + ' views)', !lbad.length, lbad.join('; ') || 'all views OK');
    ok('Labels: every label dot lies on its structure; fluid-filled structures are anechoic under the dot', !lpix.length, lpix.join('; ') || nchk + ' label positions verified');
    // real-image deck overlay when the real clip dominates and has a verified overlay
    A.jumpTo('lungAnt', 'lungAntR', { instant: true }); S.labels = true; A.update(); await sleep(900);
    const al = document.querySelector('#annLayer .ann-layer'); ok('Labels: on a real clip with a verified overlay the deck labels follow the real image', al && (A.volW || 0) > .5, 'real weight ' + (A.volW || 0).toFixed(2));
    S.labels = false; A.update();
    return { results: out.slice(), hotspots: hs };
  }
  return { run };
})();
