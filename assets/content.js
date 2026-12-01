/* POCUS simulator v2 — teaching content. Facts restate the presenter handbook (pocus-handbook-K7mR2q)
   or the cited source captions/guidelines. All cases are FICTIONAL. */
(function(){
'use strict';
const A = window.APP, D = A.D, S = A.S;
const V = v => D.V[v];
const good = (E, v) => E.zone === 'on' && E.v === v && E.orient !== 'off' && !E.mirrored && E.probe !== 'wrong';
const setV = (v, m) => { const i = D.V[v].variants.indexOf(m); if (i >= 0) S.vIdx[v] = i; };
const varIs = (v, m) => (D.V[v].variants[S.vIdx[v] || 0]) === m;
const C = A.C = {};

/* ---------- lessons ---------- */
function scanSteps(v, opt) {
  const VV = V(v); opt = opt || {};
  const st = [
    { t: `Pick the ${VV.probes.best.map(p => D.PROBES[p].name).join(' or ')} probe.`, ok: () => VV.probes.best.includes(S.probe) },
    { t: `Choose the ${VV.presets.map(p => D.PRESETS[p].name).join(' or ')} preset.`, ok: () => VV.presets.includes(S.preset) },
    { t: `Place the probe: ${VV.place}`, ok: E => E.zone === 'on' && A.hotspotsFor(v).includes(E.h), live: true },
    { t: `Point the marker ${VV.marker.split('.')[0]}. Rotate with ⟲ ⟳, the dial, or the red handle.`, ok: E => good(E, v), live: true },
    { t: 'Depth: put the target in the middle (− / +).', ok: E => E.v === v && E.depthOk, live: true },
    { t: 'Gain: fluid black, picture not washed out.', ok: () => S.gain >= 35 && S.gain <= 65, live: true }
  ];
  return st;
}
function poorStart(v, hid) {
  const VV = V(v);
  S.pos = null; S.ghost = null; S.labels = false; S.press = 0; S.tilt = 0; S.rock = 0; if (S.frozen) A.setFrozen(false);
  S.probe = Object.keys(D.PROBES).find(p => !VV.probes.best.includes(p) && !VV.probes.ok.includes(p)) || 'linear';
  S.preset = Object.keys(D.PRESETS).find(p => !VV.presets.includes(p));
  S.depth = A.clamp(VV.depth + 4, 1, 12); S.gain = 85; S.tgc = [50, 50, 50, 50, 50, 50, 50, 50];
  const tg = A.targetFor(v, hid); if (S.side !== tg.side) A.setSide(tg.side); A.setZoom(tg.y > 600 ? 'legs' : 'torso', true);
}
const save = () => S.saved > (C.mark || 0);
C.LESSONS = [
 /* Beginner */
 { id: 'lung', lvl: 'B', name: 'Lung sliding', v: 'lungAnt', h: 'lungAntR', intro: 'Find the pleural line on the front of the chest and check that it slides.', setup() { poorStart('lungAnt', 'lungAntR'); },
   steps: () => scanSteps('lungAnt').concat([{ t: 'Turn on Labels (L): bat sign — two ribs, pleural line between them.', ok: () => S.labels }, { t: 'Freeze (F), then Save (S).', ok: () => S.frozen && save() }]) },
 { id: 'bladder', lvl: 'B', name: 'Bladder: two planes', v: 'bladder', h: 'bladder', intro: 'Find the black bladder just above the pubis, transverse first, then longitudinal.', setup() { poorStart('bladder', 'bladder'); S.vIdx.bladder = 1; },
   steps: () => scanSteps('bladder').concat([{ t: 'Rotate 90° to the longitudinal plane (marker → head). The view switches to the sagittal image.', ok: E => E.v === 'bladder' && E.o && E.o.plane === 'Longitudinal' && E.orient !== 'off' }, { t: 'Save (S).', ok: save }]) },
 { id: 'dvt', lvl: 'B', name: 'Femoral compression', v: 'cfv', h: 'cfvR', intro: 'Compress the common femoral vein at the groin: press until the artery just deforms.', setup() { poorStart('cfv', 'cfvR'); setV('cfv', 'cfv-normal'); },
   steps: () => scanSteps('cfv').concat([{ t: 'Pressure: drag the Pressure slider (or press C) until the vein collapses — ≥ 60.', ok: () => S.press >= .6 }, { t: 'Dual screen (Y): compare no pressure vs pressure side by side.', ok: () => !!S.dual }]) },
 { id: 'knob1', lvl: 'B', name: 'Knobology 1: depth & gain (fix the image)', v: 'rkid', h: 'rkid', intro: 'The image is badly set. Fix it in the handbook order: depth, then gain, then TGC.', setup() { setV('rkid', 'rkid-normal'); A.jumpTo('rkid', 'rkid', { instant: true }); S.gain = 92; S.depth = 12; S.tgc = [50, 50, 50, 50, 50, 50, 50, 50]; },
   steps: () => [{ t: 'Depth: bring the kidney into the middle (− / +).', ok: E => E.depthOk, live: true }, { t: 'Gain: lower it until fluid looks black.', ok: E => E.gainOk, live: true }, { t: 'TGC: keep the three sliders in a gentle line.', ok: E => E.tgcOk, live: true }, { t: 'Save (S).', ok: save }] },
 { id: 'cine', lvl: 'B', name: 'Freeze, cine & save', v: 'plax', h: 'parasternal', intro: 'Freeze a beating heart, scroll back through the last frames, and save a frame and a clip.', setup() { setV('plax', 'plax'); A.jumpTo('plax', 'parasternal', { instant: true }); },
   steps: () => [{ t: 'Freeze (F).', ok: () => S.frozen }, { t: 'Cine: drag the cine slider back ≥ 1 s (or press [ repeatedly).', ok: () => S.cine <= -1 }, { t: 'Save the frame (S).', ok: save }, { t: 'Unfreeze, then save a 3-s clip (E).', ok: () => S.clips > (C.markClip || 0) }] },
 { id: 'ruq', lvl: 'B', name: 'Right flank & Morison’s pouch', v: 'rkid', h: 'rkid', intro: 'Through the liver, find the kidney and the hepatorenal space. Compare normal with free fluid.', setup() { poorStart('rkid', 'rkid'); setV('rkid', 'ruq-normal'); },
   steps: () => scanSteps('rkid').concat([{ t: 'Choose “RUQ / Morison’s pouch: normal” — no black stripe.', ok: () => varIs('rkid', 'ruq-normal') }, { t: 'Now a free-fluid image: “hypoechoic stripe between the liver and kidney”.', ok: () => ['ruq-fluid', 'ruq-ascites', 'ruq-fluid-still'].some(m => varIs('rkid', m)) }]) },
 /* Intermediate */
 { id: 'psax', lvl: 'I', name: 'PLAX → PSAX by rotation', v: 'psax', h: 'parasternal', intro: 'Same spot, rotate 90° clockwise. Watch one plane fade into the other.', setup() { setV('plax', 'plax'); A.jumpTo('plax', 'parasternal', { instant: true }); },
   steps: () => [{ t: 'Confirm PLAX (marker → right shoulder, Cardiac preset).', ok: E => good(E, 'plax') }, { t: 'Rotate clockwise in 15° steps (→) and watch the image blend.', ok: E => E.blend.length > 1 }, { t: 'Arrive at PSAX: round LV “donut” (marker → left shoulder).', ok: E => good(E, 'psax'), live: true }, { t: 'Labels on (L).', ok: () => S.labels }] },
 { id: 'ivc', lvl: 'I', name: 'Subxiphoid → IVC + M-mode', v: 'ivc', h: 'subx', intro: 'From the subxiphoid 4-chamber, rotate the marker to the head for the IVC long axis, then use M-mode.', setup() { setV('subx', 'subcostal'); setV('ivc', 'ivc-normal'); A.jumpTo('subx', 'subx', { instant: true }); },
   steps: () => [{ t: 'Subxiphoid 4-chamber in view.', ok: E => good(E, 'subx') }, { t: 'Rotate the marker toward the head: IVC long axis.', ok: E => good(E, 'ivc'), live: true }, { t: 'M-mode (X): drag the M-line across the IVC.', ok: () => S.imode === 'M' }, { t: 'Try the “complete collapse” clip: the trace changes with breathing.', ok: () => varIs('ivc', 'ivc-collapse') }] },
 { id: 'a4c', lvl: 'I', name: 'Apical 4-chamber', v: 'a4c', h: 'apical', intro: 'Point of maximal impulse, aim at the right shoulder.', setup() { poorStart('a4c', 'apical'); },
   steps: () => scanSteps('a4c').concat([{ t: 'Compare normal with the “dilated poor LV” clip (visual LV function).', ok: () => varIs('a4c', 'dcm-a4c') }]) },
 { id: 'aorta', lvl: 'I', name: 'Aorta: bowel gas, sweep, two planes', v: 'aorta', h: 'aorta', intro: 'Gas hides the aorta. Use steady, graded pressure, sweep to the bifurcation, then rotate to sagittal.', setup() { setV('aorta', 'aorta-navel'); A.jumpTo('aorta', 'aorta', { instant: true }); S.press = 0; },
   steps: () => [{ t: 'Pressure ≥ 50 to clear the (SIMULATED) gas haze.', ok: E => E.gas < .1, live: true }, { t: 'Sweep down toward the umbilicus (Shift+↓ or drag).', ok: () => S.pos && S.pos.y >= 385 }, { t: 'Rotate the marker to the head: sagittal aorta.', ok: E => good(E, 'aortaS') }, { t: 'Save (S).', ok: save }] },
 { id: 'gb', lvl: 'I', name: 'Gallbladder: fan through the sac', v: 'gb', h: 'gb', intro: 'A stone hides in the neck. Fan through the whole gallbladder: the real sweep clip follows your hand.', setup() { setV('gb', 'gallbladder'); A.jumpTo('gb', 'gb', { instant: true }); C.fan = {}; },
   steps: () => [{ t: 'Fan one way (tilt ≤ −20°).', ok: () => (S.tilt <= -20 && (C.fan.a = 1)) || C.fan.a }, { t: 'Fan the other way (tilt ≥ +20°).', ok: () => (S.tilt >= 20 && (C.fan.b = 1)) || C.fan.b }, { t: 'Now the normal still (no stones, per source report).', ok: () => varIs('gb', 'gb-normal') }, { t: 'And a stone with a shadow.', ok: () => varIs('gb', 'gallstone-still') }] },
 { id: 'knob2', lvl: 'I', name: 'Knobology 2: TGC, focus, dynamic range, harmonics', v: 'rkid', h: 'rkid', intro: 'Fine-tune image quality after depth and gain.', setup() { setV('rkid', 'rkid-normal'); A.jumpTo('rkid', 'rkid', { instant: true }); S.tgc = [50, 50, 5]; S.focus = .1; S.dr = 60; S.harm = false; C.dr = {}; },
   steps: () => [{ t: 'TGC: the far field is dark — bring the far slider back in line.', ok: E => E.tgcOk, live: true }, { t: 'Focus: move the focus marker (◄) to the kidney depth.', ok: E => E.focusOk, live: true }, { t: 'Dynamic range: try ≤ 40 (contrasty) and ≥ 80 (smooth grey).', ok: () => { if (S.dr <= 40) C.dr.lo = 1; if (S.dr >= 80) C.dr.hi = 1; return C.dr.lo && C.dr.hi; } }, { t: 'Harmonics (THI) on: more contrast, less speckle, less far-field penetration (SIMULATED).', ok: () => S.harm }] },
 { id: 'cal1', lvl: 'I', name: 'Calipers: kidney length & aortic diameter', v: 'rkid', h: 'rkid', intro: 'Measure on frozen, calibrated real images. The source report gives the kidney 11.5 cm.', setup() { setV('rkid', 'rkid-normal'); setV('aorta', 'aorta-navel'); A.jumpTo('rkid', 'rkid', { instant: true }); S.meas = []; },
   steps: () => [{ t: 'Calipers (G), then click pole to pole on the right kidney (9–14 cm).', ok: () => S.meas.some(m => m.id === 'rkid-normal' && m.cm >= 9 && m.cm <= 14) }, { t: 'Jump to the aorta (8), press ≥ 50 for gas.', ok: E => good(E, 'aorta') && E.gas < .1 }, { t: 'Measure the aortic diameter outer wall → outer wall (≈ 1.6–2.7 cm here).', ok: () => S.meas.some(m => m.id === 'aorta-navel' && m.cm >= 1.6 && m.cm <= 2.7) }, { t: 'AAA = ≥ 3.0 cm outer → outer (SVS 2018; USPSTF/ACEP per handbook). Is this an AAA? Save (S) your measured frame.', ok: save }] },
 { id: 'mm1', lvl: 'I', name: 'M-mode lung: seashore vs barcode', v: 'lungAnt', h: 'lungAntR', intro: 'M-mode shows motion along one line over time. Sliding lung gives a granular “seashore”; no sliding gives lines (“barcode”).', real: ['mm-seashore', 'mm-barcode'], setup() { setV('lungAnt', 'lung-sliding'); A.jumpTo('lungAnt', 'lungAntR', { instant: true }); },
   steps: () => [{ t: 'M-mode on (X). Drag the M-line through the pleural line.', ok: () => S.imode === 'M' }, { t: 'Watch the trace: static lines above the pleura, granular below (sliding).', ok: () => true }, { t: 'Switch to “Absent lung sliding”: the granular part turns into lines.', ok: () => varIs('lungAnt', 'no-sliding') }, { t: 'Open a REAL M-mode reference (buttons above).', ok: () => A.progress.has('realDoppler') || C.refSeen } ] },
 /* Advanced */
 { id: 'bvol', lvl: 'A', name: 'Bladder volume (two planes)', intro: 'Volume ≈ L × W × H × coefficient. Width on the transverse image; length and depth (height) on the sagittal image (handbook ch.8.4).', setup() { A.bladderTool(true); },
   steps: () => [{ t: 'Measure W (max width) on the TRANSVERSE image.', ok: () => S.meas.some(m => m.tag === 'W' && m.cm) }, { t: 'Measure L (cranio-caudal length) on the SAGITTAL image.', ok: () => S.meas.some(m => m.tag === 'L' && m.cm) }, { t: 'Measure H (antero-posterior depth) on the SAGITTAL image.', ok: () => !!A.bladderResult() }, { t: 'Switch the coefficient to 0.72 and compare. Coefficients vary; no single retention cut-off.', ok: () => S.bladder && S.bladder.k === .72 }],
   refs: () => D.REF.bladder },
 { id: 'cd', lvl: 'A', name: 'Colour Doppler: box, BART, angle, scale, gain', intro: 'On the SIMULATED phantom: artery above, vein below, both 10° off horizontal.', real: ['cd-carotid-box', 'cd-carotid-flow', 'cfv-dvt-doppler', 'sfv-dvt-doppler'], setup() { A.setPhantom(true); A.setIMode('CD'); S.cd = { x: .5, y: .85, w: .4, h: .25, scale: 40, gain: 55, steer: 0, inv: false }; A.renderDCtl(); C.cd = {}; },
   steps: () => [{ t: 'Drag the colour box over both vessels (box placement).', ok: () => { const h = A.boxHits(); return h.artery && h.vein; } }, { t: 'Beam ≈ 90° to flow gives weak colour. Steer +20° or −20°.', ok: () => S.cd.steer !== 0 }, { t: 'BART: Blue Away, Red Toward. The artery and vein show opposite colours — colour is direction, not artery vs vein.', ok: () => true }, { t: 'Lower the scale to ≤ 20: aliasing (abrupt red↔blue wrap in fast flow).', ok: () => (S.cd.scale <= 20 && (C.cd.al = 1)) || C.cd.al }, { t: 'Fix aliasing: raise the scale (≥ 55).', ok: () => C.cd.al && S.cd.scale >= 55 }, { t: 'Colour gain ≥ 85: colour bleeds outside the lumen. Then bring it back to 40–70.', ok: () => { if (S.cd.gain >= 85) C.cd.g = 1; return C.cd.g && S.cd.gain >= 40 && S.cd.gain <= 70; } }, { t: 'Open a REAL colour Doppler image (buttons above the knobs).', ok: () => A.progress.has('realDoppler') }] },
 { id: 'cd2', lvl: 'A', name: 'Colour on a real transverse aorta (through-plane flow)', intro: 'In transverse, flow runs through the image plane: fan the probe toward the head or feet to get a Doppler angle. The colour layer is SIMULATED on the real labelled image.', setup() { setV('aorta', 'aorta-navel'); A.setPhantom(false); A.jumpTo('aorta', 'aorta', { instant: true }); S.press = .6; A.setIMode('CD'); S.cd = { x: .55, y: .6, w: .75, h: .6, scale: 30, gain: 60, steer: 0, inv: false }; A.renderDCtl(); },
   steps: () => [{ t: 'Probe perpendicular (tilt 0): almost no colour.', ok: () => Math.abs(S.tilt) < 3 }, { t: 'Fan toward the head (tilt ≥ +12°): aortic flow (to the feet) now comes toward the beam → red; IVC → blue.', ok: () => S.tilt >= 12 }, { t: 'Fan toward the feet (tilt ≤ −12°): the colours swap.', ok: () => S.tilt <= -12 }] },
 { id: 'pd', lvl: 'A', name: 'Power Doppler vs colour', intro: 'Power Doppler displays amplitude only: no direction, more sensitive to slow flow (handbook).', setup() { A.setPhantom(true); A.setIMode('CD'); S.cd = { x: .5, y: .5, w: .7, h: .8, scale: 90, gain: 55, steer: 20, inv: false }; A.renderDCtl(); },
   steps: () => [{ t: 'Colour at a high scale (≥ 80): slow venous flow is filtered out.', ok: () => S.imode === 'CD' && S.cd.scale >= 80 }, { t: 'Switch to Power (D): the vein fills in, single hue, no direction.', ok: () => S.imode === 'PD' }, { t: 'Steer to 0°: power still shows flow; colour direction is lost by design.', ok: () => S.imode === 'PD' && S.cd.steer === 0 }] },
 { id: 'pw', lvl: 'A', name: 'Pulsed-wave Doppler: gate, angle, scale', intro: 'Spectral Doppler is beyond beginner level (handbook) — this is a SIMULATED physics demo with schematic waveforms.', real: ['pw-carotid', 'pw-kidney'], setup() { A.setPhantom(true); A.setIMode('PW'); S.pw.gx = .5; S.pw.gy = .85; S.pw.ang = 0; S.pw.scale = 40; S.cd.steer = 0; A.renderDCtl(); },
   steps: () => [{ t: 'Place the gate inside the artery (click/drag on the image).', ok: () => A.gateVessel() === 'artery' }, { t: 'Steer +20°: beam-to-flow angle becomes about 60°.', ok: () => S.cd.steer === 20 }, { t: 'Angle correction: align the green line with the vessel wall (55–65°).', ok: () => S.pw.ang >= 55 && S.pw.ang <= 65 }, { t: 'Scale: the waveform wraps (aliasing) — raise the scale until it fits (≥ 100).', ok: () => S.pw.scale >= 100 }, { t: 'Move the gate into the vein: low, phasic flow with breathing (respiratory phasicity).', ok: () => A.gateVessel() === 'vein' }, { t: 'Press Augment (calf squeeze): venous flow rises briefly.', ok: () => S.pw.augT > 0 && A.gateVessel() === 'vein' }] },
 { id: 'mm2', lvl: 'A', name: 'M-mode heart (EPSS concept)', intro: 'In PLAX, an M-line through the anterior mitral leaflet tip shows E-point septal separation; EPSS > 7 mm suggests reduced LV function (handbook). These clips are uncalibrated: observe, don’t measure.', real: ['mm-plax', 'mm-tapse'], setup() { setV('plax', 'plax'); A.jumpTo('plax', 'parasternal', { instant: true }); A.setIMode('M'); S.mm.x = .55; },
   steps: () => [{ t: 'M-line through the mitral leaflet tips (drag).', ok: () => S.imode === 'M' }, { t: 'Switch to “dilated poorly contracting LV”: leaflet opening falls further from the septum.', ok: () => varIs('plax', 'dcm-plax') }, { t: 'Open the REAL PLAX M-mode reference.', ok: () => C.refSeen } ] },
 { id: 'fine', lvl: 'A', name: 'Fine probe control: ribs, rock, fan', intro: 'Rib shadows, centring and plane quality respond to small hand movements.', setup() { A.jumpTo('plax', 'parasternal', { instant: true }); S.pos = { x: 216, y: 227 }; A.drawProbe(); },
   steps: () => [{ t: 'Rib shadow: slide into the rib space (Shift+↑/↓).', ok: E => E.zone === 'on' && !E.rib && E.h && E.h.id === 'parasternal' }, { t: 'Rock ≥ 15° and see the image tilt off centre.', ok: () => (Math.abs(S.rock) >= 15 && (C.rk = 1)) || C.rk }, { t: 'Rock back to within ±5°.', ok: () => C.rk && Math.abs(S.rock) <= 5 }, { t: 'Plane quality ≥ 90% (Info panel).', ok: E => E.q >= .9 && good(E, 'plax'), live: true }] },
 { id: 'ivcm', lvl: 'A', name: 'IVC diameter (calipers)', intro: 'ASE: IVC ≤ 2.1 cm with > 50% collapse vs > 2.1 cm with < 50%; measure 1–2 cm from the RA junction (handbook). The IVC is a clue, not a fluid order.', setup() { setV('ivc', 'ivc-normal'); A.jumpTo('ivc', 'subx', { instant: true }); S.meas = []; },
   steps: () => [{ t: 'Freeze (F) at the widest point (use cine).', ok: () => S.frozen }, { t: 'Calipers (G): measure the IVC diameter perpendicular to its walls.', ok: () => S.meas.some(m => m.id === 'ivc-normal' && m.cm > .5 && m.cm < 3.5) }, { t: 'Save (S).', ok: save }], refs: () => D.REF.ivc },
 { id: 'dual', lvl: 'A', name: 'Dual screen, annotate, body marker', intro: 'Document a compression study the way you would save it.', setup() { setV('cfv', 'cfv-normal'); A.jumpTo('cfv', 'cfvR', { instant: true }); S.annots = []; },
   steps: () => [{ t: 'Dual (Y).', ok: () => !!S.dual }, { t: 'Press (C or slider ≥ 60): the right half compresses.', ok: () => S.press >= .6 }, { t: 'Annotate (A): click the vein and type “CFV”.', ok: () => S.annots.length > 0 }, { t: 'Body marker on.', ok: () => S.bmark }, { t: 'Save (S).', ok: save }] }
];

/* ---------- quiz bank ---------- */
const Q = [];
const find = (v, lv, q, fb) => Q.push({ type: 'find', v, lv, q, fb });
find('ivc', 'BIA', 'Find the IVC (long axis).', 'Below the xiphoid, rotate the marker to the head. The IVC enters the right atrium.');
find('plax', 'BIA', 'Get a parasternal long-axis view (cardiac preset).', 'Left of the sternum, 3rd–4th space, marker → right shoulder (cardiology convention).');
find('psax', 'IA', 'Get a parasternal short-axis view.', 'Same spot as PLAX, rotate 90° clockwise (marker → left shoulder).');
find('lungAnt', 'BIA', 'Show the pleural line on the front of the chest.', 'Linear probe, mid-clavicular line, 3rd–4th space, marker → head.');
find('lungLat', 'IA', 'Check a lung base for effusion (PLAPS).', 'Curvilinear, posterior axillary line above the diaphragm, marker → head.');
find('bladder', 'BIA', 'Find the bladder.', 'Curvilinear, just above the pubis, transverse first (marker → patient’s right).');
find('rkid', 'BIA', 'Find the right kidney / Morison’s pouch.', 'Curvilinear, mid-axillary line through the liver, marker → head.');
find('lkid', 'IA', 'Find the left kidney.', 'More posterior and higher, through the spleen, marker → head.');
find('a4c', 'BIA', 'Get an apical 4-chamber view.', 'Phased array at the point of maximal impulse, marker → patient’s left (cardiology).');
find('cfv', 'BIA', 'Set up for a femoral-vein compression.', 'Linear, vascular preset, inguinal crease, transverse, marker → patient’s right.');
find('pop', 'IA', 'Set up for a popliteal-vein compression.', 'Back view, popliteal fossa, linear, transverse.');
find('aorta', 'BIA', 'Find the abdominal aorta (transverse).', 'Curvilinear, high epigastrium, marker → patient’s right; sweep to the bifurcation.');
find('aortaS', 'A', 'Show the aorta in the sagittal plane.', 'Same line, marker → head.');
find('gb', 'IA', 'Find the gallbladder.', 'Right subcostal margin (or X-minus-7), marker → head.');
find('subx', 'IA', 'Get a subxiphoid 4-chamber view.', 'Below the xiphoid, almost flat, marker → patient’s left.');
const ID = [['plax', 'plax', 'B'], ['psax', 'psax', 'B'], ['a4c', 'a4c', 'B'], ['subcostal', 'subx', 'I'], ['ivc-normal', 'ivc', 'B'], ['lung-sliding', 'lungAnt', 'B'], ['pleural-effusion', 'lungLat', 'I'], ['aorta-navel', 'aorta', 'I'], ['aorta-long', 'aortaS', 'A'], ['gb-normal', 'gb', 'I'], ['bl-trans', 'bladder', 'B'], ['cfv-normal', 'cfv', 'I'], ['pe-a4c', 'a4c', 'A'], ['dcm-psax', 'psax', 'A'], ['lungbase-curtain', 'lungLat', 'A'], ['ruq-normal', 'rkid', 'I']];
ID.forEach(([m, v, lv]) => Q.push({ type: 'id', m, v, lv: lv === 'B' ? 'BI' : lv === 'I' ? 'IA' : 'A', q: 'Which window / view is this?', fb: 'This is: ' + D.V[v].name + '. ' + D.V[v].see[0] + '.' }));
const mc = (m, v, lv, q, o, a, fb, extra) => Q.push(Object.assign({ type: 'mc', m, v, lv, q, o, a, fb }, extra || {}));
mc('lung-sliding', 'lungAnt', 'B', 'Is lung sliding present?', ['Yes', 'No'], 0, 'Yes — the pleural line moves with breathing. Sliding present rules out pneumothorax at that spot.');
mc('no-sliding', 'lungAnt', 'BI', 'Is lung sliding present?', ['Yes', 'No'], 1, 'No — “absence of lung sliding suggestive of a pneumothorax”. Absent sliding alone is not diagnostic: look for a lung point.');
mc('lung-point', 'lungAnt', 'I', 'What does this clip show?', ['Lung point', 'Normal sliding everywhere', 'B-lines'], 0, 'Lung point: where sliding lung meets non-sliding lung. Highly specific for pneumothorax.');
mc('b-lines', 'lungAnt', 'B', 'The vertical bright lines from the pleura to the screen bottom are…', ['A-lines', 'B-lines', 'Rib shadows'], 1, 'B-lines. ≥3 in one space = abnormal — but not specific for heart failure.');
mc('pleural-effusion', 'lungLat', 'B', 'Black above the diaphragm is most likely…', ['Fluid (pleural effusion)', 'Bone', 'Aerated lung'], 0, 'Black (anechoic) above the diaphragm = fluid.');
mc('lungbase-curtain', 'lungLat', 'I', 'At this normal lung base, aerated lung moving over the base hides the structures above the diaphragm. This is the…', ['Air curtain sign', 'Spine sign', 'Barcode sign'], 0, '“Air curtain sign of a normal lung” (source). With an effusion the spine continues above the diaphragm (spine sign).');
mc('peri-plax-still', 'plax', 'I', 'In PLAX, the black fluid (✱) sits anterior to the descending aorta. It is…', ['Pericardial', 'Pleural'], 0, 'Pericardial fluid lies anterior to the descending aorta; pleural fluid lies posterior.');
mc('pe-plax', 'plax', 'I', 'Black fluid around the heart in PLAX, anterior to the descending aorta. Most likely…', ['Pericardial effusion', 'Pleural effusion', 'Normal finding'], 0, 'Source: pericardial effusion (ECHOpedia). New effusion → formal echo; compromise → emergency transfer.');
mc('dcm-plax', 'plax', 'I', 'Visual LV function in this clip?', ['Normal', 'Reduced (dilated, poorly contracting)'], 1, 'Source: “dilated poor left ventricle”. Visual estimate: reduced.');
mc('a4c', 'a4c', 'B', 'Visual LV function in this clip?', ['Normal', 'Severely reduced'], 0, 'Normal heart per source.');
mc('dcm-a4c', 'a4c', 'I', 'Visual LV function in this A4C clip?', ['Normal', 'Reduced (dilated, poorly contracting)'], 1, 'Source: “A4CH: dilated poor left ventricle”.');
mc('peri-effusion', null, 'B', 'What is the black stripe around the heart?', ['Pericardial effusion', 'Normal finding', 'Gallstone'], 0, 'Source caption: “pericardial effusion”.');
mc('ivc-plethoric', 'ivc', 'I', 'This IVC is large and changes minimally with breathing. Best description?', ['Plethoric', 'Normal variability', 'Collapsed'], 0, 'Plethoric (source: tamponade). The IVC is a clue, not a fluid order.');
mc('ivc-collapse', 'ivc', 'I', 'Describe this IVC.', ['Complete collapse with respiration', 'Plethoric, no change'], 0, '“Complete collapse of the IVC with respiration, suggestive of hypovolemia” (source). A clue, not a fluid order.');
mc('ivc-normal', 'ivc', 'B', 'Describe this IVC.', ['Good variability with breathing', 'Plethoric, no change'], 0, '“Good variability through the respiratory cycle” (source).');
mc('ruq-fluid', 'rkid', 'B', 'The black stripe between liver and kidney is…', ['Free fluid', 'Normal fat', 'Rib shadow'], 0, '“Free intra-peritoneal fluid seen as a hypoechoic stripe between the liver and kidney” (source).');
mc('ruq-normal', 'rkid', 'B', 'Free fluid in Morison’s pouch?', ['Yes', 'No'], 1, 'No — normal exam per the source report (“Ascites: none”).');
mc('gallstone-still', 'gb', 'B', 'Bright focus with a black shadow behind it in the gallbladder =', ['Stone', 'Normal wall', 'Bowel gas'], 0, 'Bright + shadow = stone. Scan the whole sac in long + short axis.');
mc('gb-normal', 'gb', 'B', 'Stones in this gallbladder?', ['Yes', 'No'], 1, 'No — source report: no stones, wall thickening or pericholecystic fluid.');
mc('hydro-still', 'rkid', 'B', 'Is hydronephrosis present?', ['Yes', 'No'], 0, 'Yes — black urine dilates the collecting system (moderate–severe per source).');
mc('rkid-normal', 'rkid', 'B', 'Is hydronephrosis present?', ['Yes', 'No'], 1, 'No — source report: right kidney 11.5 cm, no hydronephrosis.');
mc('kidney-still', 'rkid', 'I', 'In this normal kidney, the bright centre is…', ['Sinus fat', 'Urine', 'A pyramid'], 0, 'Brighter = sinus fat; darker = pyramid.');
mc('cfv-thrombus', 'cfv', 'B', 'Press C (pressure). Does the vein fully collapse?', ['Yes — no clot at that site', 'No — thrombus concern'], 1, 'A persistent lumen under compression suggests thrombus.');
mc('cfv-normal', 'cfv', 'B', 'Press C (pressure). Does the vein fully collapse?', ['Yes — no clot at that site', 'No — thrombus concern'], 0, 'Full collapse = no clot at that site (that site only).');
mc('popliteal-dvt', 'pop', 'I', 'Press (C). The popliteal vein lumen stays open under pressure. This means…', ['DVT concern', 'Normal vein'], 0, 'A vein that won’t collapse = DVT concern. The artery is the pressure reference: if it deforms and the vein does not, that is significant.');
mc('pop-valve', 'pop', 'I', 'The thin moving echoes inside this popliteal vein are…', ['A venous valve', 'Thrombus', 'Artery wall'], 0, '“Venous valve popliteal vein… open and close during blood flow” (source).');
mc('aaa-still', 'aorta', 'B', 'AAA is diagnosed when the aortic diameter is…', ['≥3.0 cm, lumen only', '≥3.0 cm, outer wall → outer wall', '≥5.0 cm, outer wall → outer wall'], 1, '≥3.0 cm outer → outer, including thrombus (SVS 2018; handbook).');
mc('aorta-trans', 'aorta', 'I', 'The source calipers read 16.1 × 14.7 mm. AAA?', ['Yes', 'No'], 1, 'No: AAA is ≥3.0 cm (SVS 2018). Source report: “normal caliber”.');
mc('mm-seashore', null, 'I', 'This M-mode pattern (granular below the pleural line) is…', ['Seashore sign: sliding present', 'Barcode sign: no sliding'], 0, 'Seashore = sliding at that spot.');
mc('mm-barcode', null, 'I', 'This M-mode pattern (lines all the way down) is…', ['Seashore sign', 'Barcode / stratosphere sign'], 1, 'Barcode = no sliding at that spot (pneumothorax concern; source: pneumothorax).');
mc('cfv-dvt-doppler', null, 'A', 'Colour fills the artery but not the adjacent vein. Most likely…', ['Thrombus in the vein', 'Normal: veins never show colour', 'Aliasing'], 0, 'Source: no colour flow in the thrombosed vein; flow in the artery.');
mc('cd-kidney-hydro', null, 'A', 'Why add colour Doppler when you see a dark renal sinus?', ['To tell renal vessels from dilated calyces', 'To measure the stone', 'To grade AKI'], 0, 'Renal vessels mimic hydronephrosis (handbook); colour separates them (source).');
mc('pw-kidney', null, 'A', 'In this real image, red and blue mean flow…', ['Toward / away from the probe', 'In the artery / in the vein'], 0, 'Colour = direction relative to the probe (BART), not artery vs vein (handbook; source caption).');
const k = (lv, q, o, a, fb) => Q.push({ type: 'mc', m: null, v: null, lv, q, o, a, fb, knob: true });
k('B', 'Colour Doppler: red means…', ['Flow toward the probe', 'Artery', 'Hot tissue'], 0, 'BART: Blue Away, Red Toward. Colour does not mean artery or vein.');
k('I', 'Power Doppler shows…', ['Direction and velocity', 'Amplitude only, no direction; more sensitive to slow flow'], 1, 'Power = amplitude only (handbook).');
k('I', 'A fast vessel shows abrupt red ↔ blue wrap-around. First fix?', ['Increase the colour scale (PRF)', 'Increase the colour gain', 'Reduce the depth to zero'], 0, 'That is aliasing: raise the scale (PRF).');
k('I', 'The beam is at 90° to the flow. You expect…', ['Maximal Doppler signal', 'Little or no Doppler signal'], 1, 'Doppler depends on the beam-to-flow angle: steer or angle the probe.');
k('B', 'Bladder volume (handbook formula):', ['L × W × H × 0.52', 'L × W × 3.14', 'L + W + H'], 0, 'Prolate ellipsoid, π/6 ≈ 0.52. Other coefficients exist (e.g. 0.72, Bih 1998); no single PVR cut-off.');
k('B', 'Bladder: width is measured on the…', ['Transverse image', 'Longitudinal image'], 0, 'Transverse = width; longitudinal = length + depth (handbook).');
k('B', 'Where should the focus marker be?', ['At the depth of the target', 'Always at the top', 'Always at the bottom'], 0, 'Focus at the target depth sharpens it.');
k('B', 'After freezing, cine scroll-back lets you…', ['Review the last frames and pick the best', 'Change the probe frequency'], 0, 'Freeze, scroll, then measure/save.');
k('A', 'EPSS (M-mode, PLAX) > 7 mm suggests…', ['Reduced LV function', 'Pericardial effusion', 'Normal LV'], 0, 'Handbook: EPSS > 7 mm suggests reduced LV function.');
k('A', 'ASE: where is the IVC measured?', ['1–2 cm from the RA junction', 'At the iliac bifurcation'], 0, 'Handbook: 1–2 cm from the RA junction (ASE) or 2–3 cm (ACEP).');
k('I', 'Rib shadow across your heart window. Fix?', ['Slide into the rib space or rotate parallel to the ribs', 'Turn the gain up'], 0, 'Handbook troubleshooting.');
k('I', 'Bowel gas hides the aorta. Fix?', ['Steady graded pressure, scan from the side, or turn the patient', 'More gain'], 0, 'Handbook ch.8.1 — it may take 1–2 minutes. Document segments you could not see.');
const nx = (m, v, lv, q, o, a, fb) => Q.push({ type: 'next', m, v, lv, q, o, a, fb });
nx('b-lines', 'lungAnt', 'I', 'Fictional: breathless 70-year-old, bilateral B-lines. What next?', ['Diagnose heart failure on POCUS alone', 'Add heart + IVC, ECG and labs; arrange urgent assessment', 'Reassure and review in a month'], 1, 'Handbook: a bilateral B-pattern moves you toward congestion/HF — add heart, IVC, ECG, labs and arrange urgent assessment.');
nx('lung-sliding', 'lungAnt', 'A', 'Fictional: acute dyspnoea, A-lines with sliding on both sides (A-profile). Next?', ['Think airways or PE: check the legs and the PE pathway', 'Start diuretics'], 0, 'Handbook: an A-profile moves you toward airways disease or PE.');
nx('cfv-thrombus', 'cfv', 'I', 'Fictional: the proximal vein will not compress. Next?', ['Manage as DVT per the local pathway and confirm as required', 'Discharge: POCUS is never enough'], 0, 'Handbook ch.8.5.');
nx('cfv-normal', 'cfv', 'A', 'Fictional: two-region scan negative, high pre-test probability. Next?', ['DVT excluded', 'Formal duplex and/or repeat scan (ACEP: about one week)'], 1, 'A two-region study does not examine the calf; negative + high pre-test → formal duplex / repeat.');
nx('aaa-still', 'aorta', 'A', 'Fictional: known AAA, now abdominal pain and hypotension. Next?', ['Emergency transfer', 'POCUS to exclude rupture first'], 0, 'POCUS cannot exclude rupture; pain, syncope or hypotension with a known/suspected AAA = emergency transfer (handbook).');
nx('cholecystitis-still', 'gb', 'I', 'Fictional: RUQ pain, stones + thick wall. Next?', ['Urgent surgical referral or formal imaging', 'Planned routine referral'], 0, 'Stones + inflammatory signs → urgent (handbook).');
nx('gallstone-still', 'gb', 'I', 'Fictional: typical biliary colic, stones without inflammation. Next?', ['Planned referral', 'Emergency transfer'], 0, 'Stones without inflammation in typical biliary colic → planned referral (handbook).');
nx('hydro-still', 'rkid', 'I', 'Fictional: renal colic with fever and hydronephrosis. Next?', ['Urgent referral', 'Analgesia and routine follow-up'], 0, 'Colic with fever + hydronephrosis, single kidney or AKI → urgent referral (handbook).');
nx('rkid-normal', 'rkid', 'A', 'Fictional: renal colic, no hydronephrosis. This means…', ['No stone', 'A stone is not excluded; manage on the clinical picture'], 1, 'No hydronephrosis does not exclude a stone (handbook).');
nx('pe-subx', 'subx', 'A', 'Fictional: new pericardial effusion, patient stable. Next?', ['Formal echo (emergency transfer if compromised)', 'Repeat POCUS next year'], 0, 'Handbook ch.7.');
nx('lung-point', 'lungAnt', 'A', 'Fictional: suspected tension pneumothorax, hypotensive. Next?', ['Treat / transfer — don’t delay to scan', 'Complete the full lung protocol first'], 0, 'Tension pneumothorax is a clinical diagnosis: do not delay treatment or transfer to scan (handbook).');
nx('bladder', 'bladder', 'B', 'Fictional: retention by local criteria. Next?', ['Catheterisation or referral; review medications', 'Nothing: the volume formula is inaccurate'], 0, 'Handbook ch.8.4.');
nx('no-sliding', 'lungAnt', 'B', 'Absent sliding at one spot. Next on the scan?', ['Look for a lung point', 'Diagnose pneumothorax'], 0, 'Absent sliding alone is not diagnostic; a lung point is highly specific (handbook).');
/* fix-the-image challenges */
const fx = (id, lv, q, setup, ok, fb) => Q.push({ type: 'fix', id, lv, q, setup, ok, fb });
fx('gainHi', 'BIA', 'Fix the image: it is washed out.', () => { setV('rkid', 'rkid-normal'); A.jumpTo('rkid', 'rkid', { instant: true }); S.gain = 95; }, E => E.gainOk && E.good, 'Gain down until fluid is black.');
fx('gainLo', 'BI', 'Fix the image: it is too dark.', () => { setV('bladder', 'bladder'); A.jumpTo('bladder', 'bladder', { instant: true }); S.gain = 8; }, E => E.gainOk && E.good, 'Gain up.');
fx('deep', 'BIA', 'Fix the image: the target is tiny at the top.', () => { setV('aorta', 'aorta-navel'); A.jumpTo('aorta', 'aorta', { instant: true }); S.press = .6; S.depth = 12; }, E => E.depthOk && E.good, 'Reduce depth: target in the middle.');
fx('shallow', 'BI', 'Fix the image: the bottom is cut off.', () => { setV('a4c', 'a4c'); A.jumpTo('a4c', 'apical', { instant: true }); S.depth = 3; }, E => E.depthOk && E.good, 'Increase depth.');
fx('tgc', 'IA', 'Fix the image: the far field is black.', () => { setV('rkid', 'rkid-normal'); A.jumpTo('rkid', 'rkid', { instant: true }); S.tgc = [50, 50, 0]; }, E => E.tgcOk && E.good, 'TGC: bring the far slider back in line.');
fx('mirror', 'BIA', 'Fix the image: left and right are swapped.', () => { setV('cfv', 'cfv-normal'); A.jumpTo('cfv', 'cfvR', { instant: true }); A.rotate(180); }, E => E.good, 'Turn the probe 180°: marker → patient’s right.');
fx('preset', 'IA', 'Fix the image: the heart is mirrored (preset).', () => { setV('plax', 'plax'); A.jumpTo('plax', 'parasternal', { instant: true }); S.preset = 'abdomen'; }, E => E.good && E.presetOk, 'Cardiac preset puts the dot screen-right (or EM: turn 180°).');
fx('probe', 'BIA', 'Fix the image: ribs block the beam.', () => { setV('a4c', 'a4c'); A.jumpTo('a4c', 'apical', { instant: true }); S.probe = 'curvilinear'; }, E => E.good && E.probe === 'best', 'Phased array: small footprint between the ribs.');
fx('focus', 'IA', 'Fix the image: the target looks soft (focus).', () => { setV('gb', 'gb-normal'); A.jumpTo('gb', 'gb', { instant: true }); S.focus = .92; }, E => E.focusOk && E.good, 'Move the focus marker to the target depth.');
fx('rib', 'IA', 'Fix the image: a rib shadow covers the heart.', () => { setV('plax', 'plax'); A.jumpTo('plax', 'parasternal', { instant: true }); S.pos = { x: 216, y: 227 }; A.drawProbe(); }, E => E.good && !E.rib, 'Slide into the rib space.');
fx('gas', 'IA', 'Fix the image: bowel gas hides the aorta.', () => { setV('aorta', 'aorta-navel'); A.jumpTo('aorta', 'aorta', { instant: true }); S.press = 0; }, E => E.good && E.gas < .1, 'Steady graded pressure (≥ 50).');
fx('plane', 'A', 'Fix the image: you slid off the plane.', () => { setV('ivc', 'ivc-normal'); A.jumpTo('ivc', 'subx', { instant: true }); S.pos = { x: 222, y: 318 }; A.drawProbe(); }, E => E.good && E.q > .85, 'Slide back perpendicular to the probe.');
fx('press', 'BI', 'Finish the exam: is the vein compressible?', () => { setV('cfv', 'cfv-normal'); A.jumpTo('cfv', 'cfvL', { instant: true }); S.press = .15; }, E => E.good && S.press >= .6, 'Press until the artery just deforms (≥ 60).');
fx('alias', 'A', 'Doppler: fix the aliasing.', () => { A.setPhantom(true); A.setIMode('CD'); S.cd = { x: .5, y: .5, w: .8, h: .8, scale: 10, gain: 55, steer: 20, inv: false }; A.renderDCtl(); }, () => S.cd.scale >= 55, 'Raise the colour scale (PRF).');
fx('cgain', 'A', 'Doppler: colour bleeds everywhere. Fix it.', () => { A.setPhantom(true); A.setIMode('CD'); S.cd = { x: .5, y: .5, w: .8, h: .8, scale: 50, gain: 96, steer: 20, inv: false }; A.renderDCtl(); }, () => S.cd.gain >= 40 && S.cd.gain <= 72, 'Colour gain down until colour stays inside the lumen.');
fx('box', 'A', 'Doppler: no colour — the box is in the wrong place.', () => { A.setPhantom(true); A.setIMode('CD'); S.cd = { x: .5, y: .1, w: .3, h: .12, scale: 40, gain: 55, steer: 20, inv: false }; A.renderDCtl(); }, () => { const h = A.boxHits(); return !!(h.artery || h.vein); }, 'Drag the box over the vessel.');
fx('angle', 'A', 'Doppler: barely any colour in a vessel at 90°.', () => { A.setPhantom(true); A.setIMode('CD'); S.cd = { x: .5, y: .5, w: .8, h: .8, scale: 40, gain: 55, steer: 0, inv: false }; A.renderDCtl(); }, () => S.cd.steer !== 0, 'Steer the beam (±20°) to get a Doppler angle.');
fx('pwang', 'A', 'PW: the velocity reads far too high. Fix the angle correction (steer +20°).', () => { A.setPhantom(true); A.setIMode('PW'); S.cd.steer = 20; S.pw.gx = .5; S.pw.gy = .35; S.pw.ang = 80; S.pw.scale = 160; A.renderDCtl(); }, () => S.pw.ang >= 55 && S.pw.ang <= 65, 'Align the angle-correct line with the wall (≈ 60°).');
/* measure challenges (calibrated real images) */
Q.push({ type: 'measure', lv: 'A', m: 'aorta-navel', v: 'aorta', q: 'Measure the aortic AP diameter (outer wall → outer wall).', min: 1.8, max: 2.5, ans: 'About 2.1 cm on this image (normal; AAA = ≥ 3.0 cm).', fb: 'Measure outer → outer, perpendicular to the long axis.' });
Q.push({ type: 'measure', lv: 'IA', m: 'rkid-normal', v: 'rkid', q: 'Measure the right kidney length (pole to pole).', min: 10.3, max: 12.7, ans: 'Source report: 11.5 cm.', fb: 'Measure the longest pole-to-pole length.' });
C.QUIZ = Q;

/* ---------- fictional cases ---------- */
C.CASES = [
 { id: 'hf', title: '68 y · breathless + leg swelling', nodes: [
  { say: '68-year-old man, breathless with bilateral leg swelling at a clinic visit. Before any probe touches the patient…', btn: [['Start scanning now', 'x1'], ['Assess acuity first', 1]] },
  { id: 'x1', out: 'warn', say: 'Assess first. POCUS must not delay stabilisation.', btn: [['→ Assess, then continue', 1]] },
  { say: 'Stable. The lungs: anterior chest.', scan: { h: ['lungAntR', 'lungAntL'], v: 'lungAnt', m: 'b-lines' } },
  { out: 'ok', say: 'Teaching finding: bilateral B-lines. Not specific for heart failure.', btn: [['→ Heart', 3]] },
  { say: 'Parasternal long axis.', scan: { h: ['parasternal'], v: 'plax', m: 'dcm-plax' } },
  { out: 'ok', say: 'Teaching finding: dilated, poorly contracting LV (real ECHOpedia clip from a different patient).', btn: [['→ IVC', 5]] },
  { say: 'IVC: subxiphoid, marker → head.', scan: { h: ['subx'], v: 'ivc', m: 'ivc-plethoric' } },
  { out: 'ok', say: 'Plethoric IVC (real clip from a tamponade case, shown only for the look).', btn: [['→ Disposition', 7]] },
  { say: 'Disposition?', btn: [['Routine delayed scan', 'x2'], ['Urgent: ECG · labs · formal echo', 8]] },
  { id: 'x2', out: 'bad', say: 'Not for a newly concerning presentation.', btn: [['→ Urgent assessment', 8]] },
  { out: 'ok', say: 'HF pattern → urgent ECG, labs, formal echo (handbook). A better question and a safer disposition — not a POCUS-only diagnosis.', end: true } ] },
 { id: 'ptx', title: '24 y · sudden pleuritic pain', nodes: [
  { say: 'Tall 24-year-old, sudden right pleuritic chest pain. Observations stable. Check the anterior chest.', scan: { h: ['lungAntR'], v: 'lungAnt', m: 'no-sliding' } },
  { say: 'Sliding is absent here. Alone, that is not diagnostic. What next?', btn: [['Look for a lung point', 2], ['Diagnose pneumothorax now', 'x1']] },
  { id: 'x1', out: 'warn', say: 'Absent sliding has mimics (bullae, adhesions, consolidation…). Look for a lung point.', btn: [['→ Lung point', 2]] },
  { say: 'Slide laterally along the chest: find where sliding returns.', scan: { h: ['lungAntR'], v: 'lungAnt', m: 'lung-point' } },
  { out: 'ok', say: 'Lung point: highly specific for pneumothorax. M-mode would show barcode where sliding is absent.', btn: [['→ If he became hypotensive?', 4]] },
  { say: 'If tension were suspected…', btn: [['Scan more first', 'x2'], ['Treat / transfer without delay', 5]] },
  { id: 'x2', out: 'bad', say: 'Tension pneumothorax is a clinical diagnosis: do not delay treatment or transfer to scan.', btn: [['→ OK', 5]] },
  { out: 'ok', say: 'Escalate per your local pathway. POCUS answered a focused question; it does not replace clinical judgement.', end: true } ] },
 { id: 'gb', title: '45 y · RUQ pain after meals', nodes: [
  { say: '45-year-old woman with RUQ pain, fever and RUQ tenderness. Scan the gallbladder.', scan: { h: ['gb'], v: 'gb', m: 'cholecystitis-still' } },
  { say: 'Thick wall + stone + shadow (labels on the source). Disposition?', btn: [['Planned routine referral', 'x1'], ['Urgent surgical referral or formal imaging', 2]] },
  { id: 'x1', out: 'bad', say: 'Stones + inflammatory signs need urgent review.', btn: [['→ Urgent', 2]] },
  { out: 'ok', say: 'Correct (handbook). A stones-only scan in typical biliary colic would mean a planned referral; a negative scan with ongoing concern still needs formal imaging.', end: true } ] },
 { id: 'renal', title: '38 y · loin-to-groin pain + fever', nodes: [
  { say: '38-year-old man with right loin-to-groin colic and a fever. Scan the right flank.', scan: { h: ['rkid'], v: 'rkid', m: 'hydro-still' } },
  { say: 'Hydronephrosis. Next?', btn: [['Analgesia, routine follow-up', 'x1'], ['Urgent referral', 2]] },
  { id: 'x1', out: 'bad', say: 'Colic with fever and hydronephrosis means urgent referral (handbook).', btn: [['→ OK', 2]] },
  { out: 'ok', say: 'Also compare the left side; remember no hydronephrosis does not exclude a stone.', scan: { h: ['lkid'], v: 'lkid', m: 'lkid-normal' } },
  { out: 'ok', say: 'Left kidney without hydronephrosis (real normal image, different patient).', end: true } ] },
 { id: 'dvt', title: '59 y · swollen left calf', nodes: [
  { say: '59-year-old with a swollen left leg; Wells pathway in progress. Groin first: left CFV.', scan: { h: ['cfvL'], v: 'cfv', m: 'cfv-normal', press: true } },
  { out: 'ok', say: 'Fully compressible at the CFV (that site only). Region 2: popliteal fossa (back view).', btn: [['→ Popliteal', 2]] },
  { say: 'Left popliteal vein: compress.', scan: { h: ['popL'], v: 'pop', m: 'popliteal-dvt', press: true } },
  { say: 'One lumen of a duplicated popliteal vein stays open. Next?', btn: [['Manage as DVT per the local pathway', 4], ['Reassure: the CFV was normal', 'x1']] },
  { id: 'x1', out: 'bad', say: 'A non-compressible proximal vein means DVT management per the local pathway.', btn: [['→ OK', 4]] },
  { out: 'ok', say: 'Correct. A negative leg scan would not exclude PE; suspected PE or instability = emergency evaluation (handbook).', end: true } ] },
 { id: 'aaa', title: '70 y · ex-smoker · AAA screening', nodes: [
  { say: '70-year-old man who has smoked (USPSTF grade B for one-time screening — US guidance; apply local policy). Find the aorta.', scan: { h: ['aorta'], v: 'aorta', m: 'aorta-navel', gasFree: true } },
  { say: 'Freeze and measure the aortic diameter outer → outer (Calipers, G).', measure: { m: 'aorta-navel', min: 1.5, max: 2.8 } },
  { say: 'Your measurement is below 3.0 cm. Interpretation?', btn: [['AAA', 'x1'], ['Not an AAA by the ≥3.0 cm definition', 3]] },
  { id: 'x1', out: 'bad', say: 'AAA = ≥3.0 cm (SVS 2018).', btn: [['→ OK', 3]] },
  { out: 'ok', say: 'Document all segments; a partial view is not a negative study. (Image: a real normal aorta from a different, younger person.)', end: true } ] },
 { id: 'peri', title: '55 y · breathless, quiet heart sounds', nodes: [
  { say: '55-year-old, increasing breathlessness. BP normal. Parasternal long axis.', scan: { h: ['parasternal'], v: 'plax', m: 'pe-plax' } },
  { say: 'Black space around the heart, anterior to the descending aorta. Pericardial or pleural?', btn: [['Pericardial', 2], ['Pleural', 'x1']] },
  { id: 'x1', out: 'bad', say: 'Pericardial fluid lies anterior to the descending aorta; pleural fluid posterior.', btn: [['→ OK', 2]] },
  { say: 'Confirm from the subxiphoid window.', scan: { h: ['subx'], v: 'subx', m: 'pe-subx' } },
  { say: 'Stable. Next?', btn: [['Formal echo (emergency transfer if compromised)', 4], ['Routine follow-up', 'x2']] },
  { id: 'x2', out: 'bad', say: 'A new effusion needs formal echo.', btn: [['→ OK', 4]] },
  { out: 'ok', say: 'Correct (handbook). Clips: real ECHOpedia effusion cases.', end: true } ] },
 { id: 'ret', title: '78 y · unable to pass urine', nodes: [
  { say: '78-year-old man with suprapubic discomfort and difficulty voiding. Estimate the bladder volume (two planes).', bladder: true },
  { say: 'Volume calculated. Coefficients vary; there is no single cut-off. Next?', btn: [['Interpret by local criteria: catheterisation or referral; review medications', 2], ['Use 300 mL as a universal threshold', 'x1']] },
  { id: 'x1', out: 'bad', say: 'The deck and handbook deliberately give no universal cut-off — use local criteria.', btn: [['→ OK', 2]] },
  { out: 'ok', say: 'Correct. Also think about obstruction or neurological causes (handbook). (Practice images: a real bladder-diverticulum case, not this patient.)', end: true } ] }
];

/* ---------- protocols ---------- */
C.PROTO = {
 blue: { name: 'BLUE-style lung sequence', intro: 'Lichtenstein & Mezière 2008 (ICU, 260 adults): anterior sliding, A vs B pattern, PLAPS, leg veins → profiles. It shows the logic; it does not promise clinic-level performance (handbook).',
  points: [
   { id: 'antR', label: 'Right anterior chest', h: ['lungAntR'], v: 'lungAnt', ask: [['slide', 'Sliding?', ['Yes', 'No']], ['pat', 'Pattern?', ['A-lines', 'B-lines (≥3)']]] },
   { id: 'antL', label: 'Left anterior chest', h: ['lungAntL'], v: 'lungAnt', ask: [['slide', 'Sliding?', ['Yes', 'No']], ['pat', 'Pattern?', ['A-lines', 'B-lines (≥3)']]] },
   { id: 'plR', label: 'Right PLAPS point', h: ['plapsR'], v: 'lungLat', ask: [['plaps', 'Consolidation / effusion?', ['No', 'Yes']]] },
   { id: 'plL', label: 'Left PLAPS point', h: ['plapsL'], v: 'lungLat', ask: [['plaps', 'Consolidation / effusion?', ['No', 'Yes']]] },
   { id: 'leg', label: 'Leg veins (femoral)', h: ['cfvR', 'cfvL'], v: 'cfv', press: true, ask: [['dvt', 'Fully compressible?', ['Yes', 'No']]] } ],
  scen: {
   oedema: { name: 'Fictional A: 72 y, orthopnoea', m: { antR: 'b-lines', antL: 'b-lines', plR: 'lungbase-curtain', plL: 'lungbase-curtain', leg: 'cfv-normal' } },
   pe: { name: 'Fictional B: 60 y, sudden dyspnoea after surgery', m: { antR: 'lung-sliding', antL: 'lung-sliding', plR: 'lungbase-curtain', plL: 'lungbase-curtain', leg: 'cfv-thrombus' } },
   ptx: { name: 'Fictional C: 30 y, sudden pleuritic pain', m: { antR: 'no-sliding', antL: 'lung-sliding', plR: 'lungbase-curtain', plL: 'lungbase-curtain', leg: 'cfv-normal' }, lungPoint: true },
   copd: { name: 'Fictional D: 66 y smoker, wheeze', m: { antR: 'lung-sliding', antL: 'lung-sliding', plR: 'lungbase-curtain', plL: 'lungbase-curtain', leg: 'cfv-normal' } },
   pneu: { name: 'Fictional E: 50 y, fever and cough', m: { antR: 'lung-sliding', antL: 'lung-sliding', plR: 'consolidation-still', plL: 'lungbase-curtain', leg: 'cfv-normal' } } },
  result(f) {
   const noSlide = f.antR.slide === 1 || f.antL.slide === 1, B = f.antR.pat === 1 && f.antL.pat === 1, plaps = f.plR.plaps === 1 || f.plL.plaps === 1, dvt = f.leg.dvt === 1;
   if (B && !noSlide) return 'Diffuse anterior B-lines with sliding → pulmonary-oedema profile (BLUE: sensitivity 97%, specificity 95%). Primary care: add heart, IVC, ECG, labs; urgent assessment.';
   if (noSlide && !B) return 'No sliding + A-lines → look for a lung point: pneumothorax profile if present (81% / 100%).';
   if (!B && dvt) return 'A-profile + DVT → PE profile (81% / 99%). Suspected PE = emergency evaluation.';
   if (!B && plaps) return 'A-profile + PLAPS → pneumonia profile (pneumonia profiles together 89% / 94%).';
   if (!B && !dvt && !plaps) return 'A-profile without DVT or PLAPS → COPD/asthma profile (89% / 97%).';
   return 'Mixed pattern: outside the simple profiles (rare, uncertain or multiple diagnoses were excluded from the study). Use clinical judgement.';
  } },
 renal: { name: 'Quick renal / bladder check', intro: 'Both kidneys in long axis, compare sides; then the bladder (handbook ch.8.3–8.4).',
  points: [
   { id: 'rk', label: 'Right kidney', h: ['rkid'], v: 'rkid', ask: [['hyd', 'Hydronephrosis?', ['No', 'Yes']]] },
   { id: 'lk', label: 'Left kidney', h: ['lkid'], v: 'lkid', ask: [['hyd', 'Hydronephrosis?', ['No', 'Yes']]] },
   { id: 'bl', label: 'Bladder', h: ['bladder'], v: 'bladder', ask: [['seen', 'Bladder seen?', ['Yes', 'No']]] } ],
  scen: { normal: { name: 'Fictional A: 40 y, flank ache', m: { rk: 'rkid-normal', lk: 'lkid-normal', bl: 'bladder' } }, hydro: { name: 'Fictional B: 35 y, right colic + fever', m: { rk: 'hydro-still', lk: 'lkid-normal', bl: 'bladder' } } },
  result(f) { const r = f.rk.hyd === 1, l = f.lk.hyd === 1; return (r || l ? 'Hydronephrosis (' + (r && l ? 'bilateral' : r ? 'right' : 'left') + '). With fever, a single kidney or AKI → urgent referral (handbook).' : 'No hydronephrosis — this does not exclude a stone; manage on the clinical picture.') + ' Bladder: estimate the volume with the Bladder vol. tool if retention is a question.'; } },
 dvt: { name: '2-point DVT compression', intro: 'Region 1 groin (CFV) and region 2 popliteal fossa, each compressed (handbook ch.8.5). Linear, vascular preset, transverse.',
  points: [
   { id: 'cr', label: 'Right CFV', h: ['cfvR'], v: 'cfv', press: true, ask: [['comp', 'Fully compressible?', ['Yes', 'No']]] },
   { id: 'cl', label: 'Left CFV', h: ['cfvL'], v: 'cfv', press: true, ask: [['comp', 'Fully compressible?', ['Yes', 'No']]] },
   { id: 'pr', label: 'Right popliteal', h: ['popR'], v: 'pop', press: true, ask: [['comp', 'Fully compressible?', ['Yes', 'No']]] },
   { id: 'pl', label: 'Left popliteal', h: ['popL'], v: 'pop', press: true, ask: [['comp', 'Fully compressible?', ['Yes', 'No']]] } ],
  scen: { left: { name: 'Fictional A: 59 y, swollen left calf', m: { cr: 'cfv-normal', cl: 'cfv-normal', pr: 'pop-thr-normal', pl: 'popliteal-dvt' } }, cfv: { name: 'Fictional B: 64 y, swollen left thigh', m: { cr: 'cfv-normal', cl: 'cfv-thr-dvt', pr: 'pop-thr-normal', pl: 'pop-thr-normal' } }, neg: { name: 'Fictional C: 45 y, calf ache after a long drive', m: { cr: 'cfv-normal', cl: 'cfv-normal', pr: 'pop-thr-normal', pl: 'pop-thr-normal' } } },
  result(f) { const pos = Object.values(f).some(x => x.comp === 1); const unk = Object.values(f).some(x => x.comp === 2); return (pos ? 'Non-compressible proximal vein → manage as DVT per the local pathway and confirm as required.' : 'No non-compressible segment seen. Negative + high pre-test probability → formal duplex and/or repeat (ACEP ≈ 1 week).') + ' A 2-point study skips the mid-thigh femoral vein and the calf: the 3-point protocol adds the femoral vein. Use inside a Wells + D-dimer pathway.'; } },
 dvt3: { name: '3-point DVT compression (symptomatic leg)', intro: 'Common femoral vein at the groin, femoral vein at mid-thigh (adductor canal), then the popliteal vein. Linear probe, vascular preset, transverse; compress every 1–2 cm between the points in real practice. About 1 in 20 proximal DVTs is isolated to the femoral vein, which a 2-point study misses. All compression loops are REAL (ThrombUS+, CC BY 4.0). Scenarios are fictional.',
  points: [
   { id: 'c', label: 'Left CFV (groin)', h: ['cfvL'], v: 'cfv', press: true, ask: [['comp', 'Fully compressible?', ['Yes', 'No']]] },
   { id: 'f', label: 'Left femoral vein (mid-thigh)', h: ['fvL'], v: 'fv', press: true, ask: [['comp', 'Fully compressible?', ['Yes', 'No']]] },
   { id: 'p', label: 'Left popliteal vein', h: ['popL'], v: 'pop', press: true, ask: [['comp', 'Fully compressible?', ['Yes', 'No']]] } ],
  scen: {
   neg: { name: 'Fictional A: 38 y, calf cramp after football, Wells 0', m: { c: 'cfv-normal', f: 'fv-thr-normal', p: 'pop-thr-normal' } },
   fem: { name: 'Fictional B: 52 y, swollen thigh after knee surgery, Wells 3', m: { c: 'cfv-normal', f: 'fv-thr-dvt', p: 'pop-thr-normal' } },
   pop: { name: 'Fictional C: 67 y, on chemotherapy, swollen calf', m: { c: 'cfv-normal', f: 'fv-thr-normal', p: 'popliteal-dvt' } },
   prox: { name: 'Fictional D: 70 y, bed-bound, whole-leg swelling', m: { c: 'cfv-thr-dvt', f: 'fv-thr-dvt', p: 'pop-thr-normal' } } },
  result(f) { const pos = ['c', 'f', 'p'].filter(k => f[k] && f[k].comp === 1).map(k => ({ c: 'common femoral', f: 'femoral (mid-thigh)', p: 'popliteal' })[k]); return pos.length ? 'Non-compressible ' + pos.join(' + ') + ' vein → proximal DVT: start treatment per the local pathway (check bleeding risk); no need to wait for a formal scan to anticoagulate.' + (pos.length === 1 && pos[0].startsWith('femoral') ? ' This isolated femoral-vein clot would have been MISSED by a 2-point study.' : '') : 'All three segments fully compressible: proximal DVT unlikely. Low pre-test probability → stop; high pre-test probability or positive D-dimer → repeat in about 1 week or formal whole-leg duplex (calf veins were not examined).'; } },
 efast: { name: 'eFAST (trauma)', intro: 'Extended FAST (ACEP / ATLS logic): RUQ (Morison’s pouch, include the liver tip and the diaphragm), LUQ (splenorenal + above the spleen), pelvis (behind the bladder, two planes), subxiphoid heart, then both anterior chests for sliding. The order varies between teaching programmes. LUQ and pelvic free fluid are SIMULATED model images (no openly licensed real clip). Scenarios are fictional.',
  points: [
   { id: 'rq', label: 'RUQ: Morison’s pouch', h: ['rkid'], v: 'rkid', ask: [['ff', 'Free fluid?', ['No', 'Yes']]] },
   { id: 'lq', label: 'LUQ: splenorenal', h: ['lkid'], v: 'lkid', ask: [['ff', 'Free fluid?', ['No', 'Yes']]] },
   { id: 'pv', label: 'Pelvis: behind the bladder', h: ['bladder'], v: 'bladder', ask: [['ff', 'Free fluid?', ['No', 'Yes']]] },
   { id: 'sx', label: 'Subxiphoid heart', h: ['subx'], v: 'subx', ask: [['peri', 'Pericardial effusion?', ['No', 'Yes']]] },
   { id: 'lr', label: 'Right anterior chest', h: ['lungAntR'], v: 'lungAnt', ask: [['slide', 'Sliding?', ['Yes', 'No']]] },
   { id: 'll', label: 'Left anterior chest', h: ['lungAntL'], v: 'lungAnt', ask: [['slide', 'Sliding?', ['Yes', 'No']]] } ],
  scen: {
   neg: { name: 'Fictional A: 25 y, low-speed fall, stable', m: { rq: 'ruq-normal', lq: 'luq-spleen', pv: 'bladder', sx: 'subcostal', lr: 'lung-sliding', ll: 'lung-sliding' } },
   ffR: { name: 'Fictional B: 34 y, motorbike crash, hypotensive', m: { rq: 'ruq-fluid', lq: 'luq-fluid-model', pv: 'pelvic-fluid-model', sx: 'subcostal', lr: 'lung-sliding', ll: 'lung-sliding' } },
   ptx: { name: 'Fictional C: 41 y, right chest wall injury', m: { rq: 'ruq-normal', lq: 'luq-spleen', pv: 'bladder', sx: 'subcostal', lr: 'no-sliding', ll: 'lung-sliding' }, lungPoint: true },
   peri: { name: 'Fictional D: 29 y, stab wound left parasternal', m: { rq: 'ruq-normal', lq: 'luq-spleen', pv: 'bladder', sx: 'pe-subx', lr: 'lung-sliding', ll: 'lung-sliding' } } },
  result(f) {
   const ff = ['rq', 'lq', 'pv'].filter(k => f[k] && f[k].ff === 1).map(k => ({ rq: 'RUQ', lq: 'LUQ', pv: 'pelvis' })[k]), peri = f.sx && f.sx.peri === 1, ptx = [['lr', 'right'], ['ll', 'left']].filter(([k]) => f[k] && f[k].slide === 1).map(x => x[1]);
   const o = [];
   if (ff.length) o.push('Positive FAST: free fluid in the ' + ff.join(', ') + '. Unstable → emergency / surgical team now; stable → CT per the local trauma pathway.');
   if (peri) o.push('Pericardial fluid after trauma: think haemopericardium / tamponade → emergency team now.');
   if (ptx.length) o.push('Absent sliding (' + ptx.join(' and ') + '): look for a lung point. Pneumothorax concern; tension pneumothorax is a clinical diagnosis — treat, do not scan first.');
   if (!o.length) o.push('Negative eFAST at this time. It does not exclude injury (retroperitoneum, bowel, solid organ, small volumes): repeat if the patient changes.');
   return o.join(' ');
  } },
 focus: { name: 'FOCUS (focused cardiac ultrasound)', intro: 'Focused cardiac ultrasound (ASE 2013 / WINFOCUS 2014 core questions): pericardial effusion, gross LV function, RV size relative to the LV, and IVC size/variation. Views: PLAX, PSAX, A4C, subxiphoid, IVC (cardiology convention, dot screen-right). The clips come from different, unrelated patients. The dilated-RV scenario uses REAL PLAX / PSAX / A4C loops from a confirmed pulmonary embolism (Ultrasound of the Week #71, CC BY-SA 4.0); its subxiphoid view is a SIMULATED model. FOCUS is not a full echo. Scenarios are fictional.',
  points: [
   { id: 'pl', label: 'Parasternal long axis', h: ['parasternal'], v: 'plax', ask: [['peri', 'Pericardial effusion?', ['No', 'Yes']], ['lv', 'LV squeeze (gross)?', ['Normal', 'Reduced']]] },
   { id: 'ps', label: 'Parasternal short axis', h: ['parasternal'], v: 'psax', ask: [['lv', 'LV squeeze (gross)?', ['Normal', 'Reduced']]] },
   { id: 'a4', label: 'Apical 4-chamber', h: ['apical'], v: 'a4c', ask: [['peri', 'Pericardial effusion?', ['No', 'Yes']], ['rv', 'RV size vs LV?', ['RV smaller than LV', 'RV ≥ LV (dilated)']]] },
   { id: 'sx', label: 'Subxiphoid 4-chamber', h: ['subx'], v: 'subx', ask: [['peri', 'Pericardial effusion?', ['No', 'Yes']]] },
   { id: 'iv', label: 'IVC long axis', h: ['subx', 'ivc'], v: 'ivc', ask: [['ivc', 'IVC with breathing?', ['Collapses (small / flat)', 'Normal variation', 'Plethoric (large, little change)']]] } ],
  scen: {
   norm: { name: 'Fictional A: 45 y, palpitations, stable', m: { pl: 'plax', ps: 'psax', a4: 'a4c', sx: 'subcostal', iv: 'ivc-normal' } },
   peri: { name: 'Fictional B: 55 y, breathless, quiet heart sounds, low BP', m: { pl: 'pe-plax', ps: 'pe-psax', a4: 'pe-a4c', sx: 'pe-subx', iv: 'ivc-plethoric' } },
   lv: { name: 'Fictional C: 62 y, orthopnoea and leg swelling', m: { pl: 'dcm-plax', ps: 'dcm-psax', a4: 'dcm-a4c', sx: null, iv: 'ivc-plethoric' } },
   dry: { name: 'Fictional D: 30 y, 3 days of vomiting, dizzy', m: { pl: 'plax', ps: 'psax', a4: 'a4c', sx: 'subcostal', iv: 'ivc-collapse' } },
   pe: { name: 'Fictional E: 61 y, exertional chest pain, BP 95/50, HR 125', m: { pl: 'rv-plax', ps: 'rv-psax', a4: 'rv-a4c', sx: 'rvD-model', iv: 'ivc-plethoric' } } },
  result(f) {
   const g = (k, q) => Object.values(f).some(x => x && x[q] === k);
   const peri = g(1, 'peri'), lv = g(1, 'lv'), rv = g(1, 'rv'), pl = g(2, 'ivc'), col = g(0, 'ivc'); const o = [];
   if (peri) o.push('Pericardial effusion' + (pl ? ' with a plethoric IVC: with low BP think tamponade → emergency transfer.' : ': formal echo; with haemodynamic compromise, emergency transfer.'));
   if (lv) o.push('Grossly reduced LV function: supports a cardiac cause, not a diagnosis → urgent formal echo / cardiology.');
   if (rv) o.push('RV ≥ LV: think acute PE or chronic RV strain in context → urgent assessment.');
   if (pl && !peri) o.push('Plethoric IVC (ASE: > 2.1 cm, < 50 % collapse): high RA pressure likely.');
   if (col) o.push('Small, collapsing IVC: low RA pressure / possible hypovolaemia — a clue, not a fluid order.');
   if (!o.length) o.push('No effusion, grossly normal LV squeeze and RV size, normal IVC variation. FOCUS does not exclude valve, regional wall-motion or other disease.');
   return o.join(' ');
  } }
};

/* ---------- lecture tour ---------- */
C.TOUR = [
 { v: 'lungAnt', h: 'lungAntR', m: 'lung-sliding', labels: true, cap: 'Lung sliding: the pleural line moves with breathing.' },
 { v: 'lungAnt', h: 'lungAntR', m: 'b-lines', cap: 'B-lines: ≥3 per space is abnormal — not specific for heart failure.' },
 { v: 'lungAnt', h: 'lungAntR', m: 'lung-sliding', imode: 'M', cap: 'M-mode: seashore (sliding present).' },
 { v: 'lungLat', h: 'plapsR', m: 'lungbase-curtain', cap: 'Normal base: the air curtain.' },
 { v: 'lungLat', h: 'plapsR', m: 'pleural-effusion', cap: 'Effusion: black above the diaphragm.' },
 { v: 'plax', h: 'parasternal', m: 'plax', labels: true, cap: 'PLAX: normal heart.' },
 { v: 'plax', h: 'parasternal', m: 'dcm-plax', cap: 'PLAX: dilated, poorly contracting LV.' },
 { v: 'plax', h: 'parasternal', m: 'pe-plax', cap: 'Pericardial effusion: anterior to the descending aorta.' },
 { v: 'ivc', h: 'subx', m: 'ivc-normal', cap: 'IVC: normal variability (a clue, not a fluid order).' },
 { v: 'rkid', h: 'rkid', m: 'ruq-fluid', cap: 'Morison’s pouch: free fluid stripe.' },
 { v: 'aorta', h: 'aorta', m: 'aorta-navel-ann', cap: 'Aorta at the navel: measure outer → outer; AAA ≥ 3.0 cm.' },
 { v: 'gb', h: 'gb', m: 'gallstone-still', labels: true, cap: 'Gallstone: bright + shadow.' },
 { v: 'rkid', h: 'rkid', m: 'hydro-still', labels: true, cap: 'Hydronephrosis.' },
 { v: 'cfv', h: 'cfvR', m: 'cfv-thrombus', press: true, cap: 'Non-compressible vein = DVT concern.' },
 { phantom: true, imode: 'CD', cap: 'Doppler phantom (SIMULATED): BART, angle and aliasing.' }
];
})();
