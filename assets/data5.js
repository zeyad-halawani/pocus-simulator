/* POCUS simulator v5 — data additions (loaded after data2.js). Real media are openly licensed; see Credits. */
(function () {
const S = window.SIM, C = 'assets/clips/', PO = 'assets/clips/poster/';
const TH = 'Real compression loop (ThrombUS+, CC BY 4.0). The Pressure slider drives the clip: ';
Object.assign(S.M, {
 'cfv-thr-dvt': { type: 'clip', src: C + 'cfv-thr-dvt.mp4', poster: PO + 'cfv-thr-dvt.jpg', ar: [272, 516], press: 1, title: 'Common femoral vein thrombus: will not compress (real clip)', finding: 'abnormal', cap: TH + 'the tissue flattens but the echogenic vein lumen stays open (label: thrombosis, non-compressible).', cr: 'I19' },
 'fv-thr-normal': { type: 'clip', src: C + 'fv-thr-normal.mp4', poster: PO + 'fv-thr-normal.jpg', ar: [372, 420], press: 1, title: 'Femoral vein, mid-thigh: normal compression (real clip)', finding: 'normal', cap: TH + 'the vein (under the artery) collapses completely (label: fully compressible, no thrombus).', cr: 'I19' },
 'fv-thr-dvt': { type: 'clip', src: C + 'fv-thr-dvt.mp4', poster: PO + 'fv-thr-dvt.jpg', ar: [272, 444], press: 1, title: 'Femoral vein thrombus, mid-thigh (real clip)', finding: 'abnormal', cap: TH + 'the vein keeps its shape under pressure (label: thrombosis, non-compressible).', cr: 'I19' },
 'pop-thr-normal': { type: 'clip', src: C + 'pop-thr-normal.mp4', poster: PO + 'pop-thr-normal.jpg', ar: [278, 450], press: 1, title: 'Popliteal vein: normal compression (real clip)', finding: 'normal', cap: TH + 'the popliteal vein disappears while the artery stays round (label: fully compressible, no thrombus).', cr: 'I19' },
 'rv-plax': { type: 'clip', src: C + 'rv-plax.mp4', poster: PO + 'rv-plax.jpg', ar: [600, 416], title: 'Pulmonary embolism: PLAX (real clip)', finding: 'abnormal', cap: 'Confirmed PE (source): large RV at the top of the screen; LV squeeze preserved. The diagnosis is made in the A4C / PSAX views.', cr: 'I25', grp: 'Pulmonary embolism' },
 'rv-psax': { type: 'clip', src: C + 'rv-psax.mp4', poster: PO + 'rv-psax.jpg', ar: [600, 416], title: 'Pulmonary embolism: PSAX “D sign” (real clip)', finding: 'abnormal', cap: 'D-shaped LV: the septum is pushed flat by a pressure-loaded RV (source).', cr: 'I25', grp: 'Pulmonary embolism' },
 'rv-a4c': { type: 'clip', src: C + 'rv-a4c.mp4', poster: PO + 'rv-a4c.jpg', ar: [600, 416], title: 'Pulmonary embolism: A4C, RV larger than LV (real clip)', finding: 'abnormal', cap: 'RV:LV ratio > 1, septum bowing into the LV, McConnell sign (RV free wall hypokinetic, apex spared) per the source.', cr: 'I25', grp: 'Pulmonary embolism' },
 'rvD-model': { type: 'model', finding: 'abnormal', grp: 'Simulated model', title: 'Dilated RV (RV ≥ LV) — SIMULATED model', cap: 'The volumetric model enlarges the RV and flattens the septum (D-shaped LV). Real PE loops exist for PLAX, PSAX and A4C; this view is drawn by the simulator. Not a patient image.' }
});
const V = S.V;
V.cfv.variants = ['cfv-normal', 'cfv-thr-dvt', 'cfv-thrombus', 'cfv-dvt-doppler', 'sfv-dvt-doppler'];
V.cfv.see = ['Vein medial to the artery', 'Press until the artery just deforms: the vein must close completely', 'Echogenic material or a vein that keeps its shape = thrombus'];
V.pop.variants = ['pop-thr-normal', 'popliteal-dvt', 'pop-valve', 'pop-compress-model'];
delete V.pop.missingSome; delete V.pop.missing;
V.fv = { name: 'Femoral vein, mid-thigh (DVT)', short: 'Femoral mid', probes: { best: ['linear'], ok: [] }, presets: ['vascular'], depth: 4, compress: true, focusT: .5,
  place: 'Antero-medial mid-thigh (adductor canal), transverse; follow the vein down from the groin. It lies deep to the artery here.', marker: "→ patient's right (transverse)",
  see: ['Vein deep to the artery at mid-thigh', 'Press harder than at the groin (deeper vessel)', 'A vein that will not close = DVT concern'],
  imgNote: 'Mid-thigh, antero-medial, linear probe transverse. Part of the 3-point protocol (CFV → femoral → popliteal).', variants: ['fv-thr-normal', 'fv-thr-dvt'], cat: 'Veins' };
V.plax.variants.push('rv-plax'); V.psax.variants.push('rv-psax'); V.a4c.variants.push('rv-a4c'); V.subx.variants.push('rvD-model');
S.NOMCM.fv = 5;
/* v5 windows: mid-thigh femoral vein; supine LUQ and supine PLAPS from the front (the patient does not need to be rolled). */
S.H.push(
 { id: 'fvR', side: 'front', x: 162, y: 626, label: 'Femoral mid-thigh (R)', orient: [{ a: 270, tol: 35, v: 'fv' }] },
 { id: 'fvL', side: 'front', x: 238, y: 626, label: 'Femoral mid-thigh (L)', orient: [{ a: 270, tol: 35, v: 'fv' }] },
 { id: 'luqF', side: 'front', x: 272, y: 352, label: 'LUQ supine', orient: [{ a: 0, tol: 40, v: 'lkid' }] },
 { id: 'plapsRF', side: 'front', x: 118, y: 318, label: 'PLAPS R', orient: [{ a: 0, tol: 30, v: 'lungLat' }], rib: true },
 { id: 'plapsLF', side: 'front', x: 282, y: 318, label: 'PLAPS L', orient: [{ a: 0, tol: 30, v: 'lungLat' }], rib: true }
);
S.JUMPS.push({ key: '⇧6', h: 'fvL', v: 'fv' }, { key: '⇧7', h: 'luqF', v: 'lkid' }, { key: '⇧8', h: 'plapsRF', v: 'lungLat' });
})();
