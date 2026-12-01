/* POCUS simulator v4 — realistic transducers drawn in 3-D on the patient and in the orientation inset.
   Linear (flat wide footprint), curvilinear (convex footprint), phased array (small square footprint):
   lofted housings with lens, head, grip, tail, strain relief and cable, and a raised orientation ridge + light on the
   marker side (the same side as the on-screen dot). The probe pivots on its face: fan / rock / rotate / press, and a
   flat face that is rocked lifts one edge instead of cutting into the skin. Everything here is SIMULATED. */
(function(){
'use strict';
const A = window.APP, S = A.S;
const { sv, clamp } = A;
const CMU = A.CM_PER_UNIT || .2;
// rings: [s (cm from the face up the handle), half-length along the marker axis, half-thickness, superellipse exponent, part]
const MESH = {
  linear: { name: 'L12-5', R: 0, rings: [[0, 1.92, .5, 5, 'lens'], [.22, 1.98, .56, 5, 'lens'], [.26, 2.12, .7, 4.5, 'head'], [1.7, 2.14, .76, 4, 'head'], [3.1, 1.5, .88, 3, 'head'], [4.1, 1.24, .94, 2.4, 'grip'], [7.4, 1.18, 1.0, 2.2, 'grip'], [10.4, 1.14, .97, 2.2, 'grip'], [11.7, .86, .8, 2, 'tail'], [12.2, .55, .55, 2, 'relief'], [14.8, .32, .32, 2, 'relief']] },
  curvilinear: { name: 'C5-2', R: 5.0, rings: [[0, 2.95, .92, 5, 'lens'], [.25, 3.02, .98, 5, 'lens'], [.3, 3.14, 1.16, 4.5, 'head'], [2.2, 3.12, 1.24, 4, 'head'], [3.8, 1.9, 1.28, 3, 'head'], [5.0, 1.46, 1.28, 2.4, 'grip'], [9.4, 1.4, 1.28, 2.2, 'grip'], [12.4, 1.34, 1.2, 2.2, 'grip'], [13.7, .95, .9, 2, 'tail'], [14.2, .6, .6, 2, 'relief'], [17.0, .34, .34, 2, 'relief']] },
  phased: { name: 'P4-1', R: 0, rings: [[0, 1.0, .8, 6, 'lens'], [.22, 1.04, .86, 6, 'lens'], [.26, 1.18, .98, 4.5, 'head'], [1.3, 1.24, 1.04, 4, 'head'], [2.5, 1.55, 1.14, 3, 'head'], [3.4, 1.5, 1.17, 2.4, 'grip'], [8.3, 1.42, 1.14, 2.2, 'grip'], [10.0, .95, .9, 2, 'tail'], [10.5, .6, .6, 2, 'relief'], [13.2, .34, .34, 2, 'relief']] }
};
const COL = { lens: ['#2c3a45', '#5d7180', '#22303a'], head: ['#a9b2b9', '#f4f6f7', '#c9d0d5'], grip: ['#2b3136', '#5b646b', '#30373c'], tail: ['#a9b2b9', '#eef1f3', '#c3cacf'], relief: ['#16191c', '#3d4449', '#1b1f22'] };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function seN(c, n) { return Math.sign(c) * Math.pow(Math.abs(c), 2 / n); }
/* world-space rings (cm, relative to the skin contact point) */
function buildRings(type, P, nSeg) {
  const M = MESH[type] || MESH.curvilinear; const d = mul(P.w, -1), m = P.m, k = P.k, n = mul(P.n, -1); // P.n points into the body; n = outward skin normal
  const indent = .1 + .8 * (S.press || 0);
  const rings = M.rings.map(r => { const pts = []; for (let i = 0; i < nSeg; i++) { const a = i / nSeg * Math.PI * 2; const x = seN(Math.cos(a), r[3]) * r[1], y = seN(Math.sin(a), r[3]) * r[2];
      let s = r[0]; if (M.R && r[0] < 2.3) { const xx = Math.min(Math.abs(x), M.R * .98); s += (M.R - Math.sqrt(M.R * M.R - xx * xx)) * (1 - r[0] / 2.3 * .0); } // convex face: edges sit higher
      pts.push(add(add(mul(d, s), mul(m, x)), mul(k, y))); }
    return { s: r[0], part: r[4], pts, a: r[1], b: r[2] }; });
  // no clipping: the lowest point of the face rests on (or is pressed slightly into) the skin
  let lo = 1e9; for (const r of rings) for (const p of r.pts) lo = Math.min(lo, dot(p, n)); // whatever touches first (face, or the head edge when rocked hard)
  const up = Math.max(0, -lo - indent) + (S.lift || 0);
  if (up) for (const r of rings) r.pts = r.pts.map(p => add(p, mul(n, up)));
  return { rings, up, M, d, m, k, n };
}
function hull(P) { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = []; for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up); }
const poly = h => 'M' + h.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
let gid = 0;
/* ---------- on the patient photo ---------- */
function probeArt(g, dragging) {
  if (!A.vol || !A.vol.computePose || !S.pos) return false;
  const P = A.vol.computePose(); if (!P || P.off) return false;
  const side = S.side, sgn = side === 'back' ? -1 : 1;
  const pp = A.toPhoto(S.pos.x, S.pos.y), kk = A.kAt(S.pos.x, S.pos.y);
  const F = .3; // oblique view from the foot end of the bed: height above the skin shows as an upward offset
  const view = [0, 0, side === 'back' ? 1 : -1];
  const prj = v => { const h = dot(v, view); return [pp.x + sgn * v[0] / CMU * kk[0], pp.y + v[1] / CMU * kk[1] - h / CMU * kk[1] * F, h]; };
  const nSeg = A.isPhone && A.isPhone() ? 16 : 24;
  const B = buildRings(S.probe, P, nSeg);
  const id = 'pg' + (++gid % 2);
  // axis on screen for shading
  const a0 = prj(mul(B.d, 1)), a1 = prj(mul(B.d, 10)); let ax = [a1[0] - a0[0], a1[1] - a0[1]]; const al = Math.hypot(ax[0], ax[1]) || 1; ax = [ax[0] / al, ax[1] / al]; const pr = [-ax[1], ax[0]];
  const wpx = 3.2 / CMU * kk[0];
  let defs = '<defs>';
  for (const part in COL) { const c = COL[part]; defs += `<linearGradient id="${id}${part}" gradientUnits="userSpaceOnUse" x1="${(pp.x - pr[0] * wpx).toFixed(1)}" y1="${(pp.y - pr[1] * wpx).toFixed(1)}" x2="${(pp.x + pr[0] * wpx).toFixed(1)}" y2="${(pp.y + pr[1] * wpx).toFixed(1)}"><stop offset=".18" stop-color="${c[0]}"/><stop offset=".42" stop-color="${c[1]}"/><stop offset=".62" stop-color="${c[2]}"/><stop offset=".86" stop-color="${c[0]}"/></linearGradient>`; }
  defs += `<radialGradient id="${id}sh"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>`;
  let h = defs;
  // contact shadow + pressure indentation on the skin
  const fpL = B.M.rings[0][1] / CMU, fpW = B.M.rings[0][2] / CMU, rot = A.dispAngle(S.theta, S.pos.x, S.pos.y);
  const shOff = 3 + B.up / CMU * .6;
  h += `<ellipse cx="${(pp.x + shOff).toFixed(1)}" cy="${(pp.y + shOff * .7).toFixed(1)}" rx="${(fpW * kk[0] * 2.4 + 4).toFixed(1)}" ry="${(fpL * kk[1] * 1.25 + 4).toFixed(1)}" transform="rotate(${rot.toFixed(1)} ${(pp.x + shOff).toFixed(1)} ${(pp.y + shOff * .7).toFixed(1)})" fill="url(#${id}sh)"/>`;
  if (S.press > .05 && B.up < .05) h += `<ellipse cx="${pp.x.toFixed(1)}" cy="${pp.y.toFixed(1)}" rx="${(fpW * kk[0] + 2.5).toFixed(1)}" ry="${(fpL * kk[1] + 2.5).toFixed(1)}" transform="rotate(${rot.toFixed(1)} ${pp.x.toFixed(1)} ${pp.y.toFixed(1)})" fill="none" stroke="rgba(120,60,40,${(S.press * .5).toFixed(2)})" stroke-width="${(1 + S.press * 2.5).toFixed(1)}"/>`;
  // cable (from the strain relief toward the scanner, off the bed to the patient's right / bottom)
  const top = B.rings[B.rings.length - 1], tc = prj(top.pts.reduce((s, p) => add(s, p), [0, 0, 0]).map(v => v / top.pts.length));
  const tdir = ax; const c1 = [tc[0] + tdir[0] * 22, tc[1] + tdir[1] * 22], c2 = [tc[0] + 60, tc[1] + 140], c3 = [tc[0] + 95, tc[1] + 320];
  const cable = `M${tc[0].toFixed(1)} ${tc[1].toFixed(1)} C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${c3[0].toFixed(1)} ${c3[1].toFixed(1)}`;
  const cw = .62 / CMU * kk[0];
  h += `<path d="${cable}" fill="none" stroke="#0e1114" stroke-width="${(cw + 1.2).toFixed(1)}" stroke-linecap="round" opacity=".9"/><path d="${cable}" fill="none" stroke="#3a4148" stroke-width="${(cw * .55).toFixed(1)}" stroke-linecap="round" opacity=".8" transform="translate(-.6 -.6)"/>`;
  // housing segments: painter's order (low → high, the viewer looks down)
  const R2 = B.rings.map(r => r.pts.map(prj));
  for (let i = 0; i < R2.length - 1; i++) {
    const part = B.rings[i + 1].part === 'lens' ? 'lens' : B.rings[i].part === 'relief' ? 'relief' : B.rings[i + 1].part;
    const hp = hull(R2[i].concat(R2[i + 1]).map(p => [p[0], p[1]]));
    h += `<path d="${poly(hp)}" fill="url(#${id}${part})" stroke="${part === 'grip' || part === 'relief' ? '#0d1013' : '#5e6a72'}" stroke-width=".55" stroke-linejoin="round"/>`;
    if (part === 'grip' && i % 1 === 0) { // ribbed rubber grip
      const r = R2[i + 1]; const half = Math.floor(r.length / 2); const q = (B.rings[i + 1].s + B.rings[i].s) / 2;
      for (let f = .25; f < 1; f += .25) { const pts = R2[i].map((p, j) => [p[0] + (r[j][0] - p[0]) * f, p[1] + (r[j][1] - p[1]) * f]);
        const vis = pts.filter((p, j) => j > half * .1 && j < half * .95); if (vis.length > 2) h += `<path d="M${vis.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}" fill="none" stroke="rgba(255,255,255,.13)" stroke-width=".5"/>`; } }
  }
  // lens face outline (the acoustic window) and the top cap
  h += `<path d="${poly(hull(R2[0].map(p => [p[0], p[1]])))}" fill="rgba(20,30,38,.25)" stroke="#1a242c" stroke-width=".5"/>`;
  // orientation ridge + light on the marker side of the head
  const ridge = B.rings[2], s0 = ridge.s, aM = B.M.rings[2][1];
  const mkA = prj(add(add(mul(B.d, s0 + .45 + (B.M.R ? 1.0 : 0)), mul(B.m, aM + .12)), [0, 0, 0])), mkB = prj(add(mul(B.d, s0 + 1.35 + (B.M.R ? 1.0 : 0)), mul(B.m, aM + .12)));
  const vis = dot(B.m, view) > -.35;
  h += `<path d="M${mkA[0].toFixed(1)} ${mkA[1].toFixed(1)}L${mkB[0].toFixed(1)} ${mkB[1].toFixed(1)}" stroke="${vis ? '#e9eef1' : '#9aa3a9'}" stroke-width="${(.34 / CMU * kk[0]).toFixed(1)}" stroke-linecap="round"/>`;
  const led = prj(add(mul(B.d, s0 + .9 + (B.M.R ? 1.0 : 0)), mul(B.m, aM + .2)));
  h += `<circle class="pmk" cx="${led[0].toFixed(1)}" cy="${led[1].toFixed(1)}" r="${(vis ? 2.2 : 1.5).toFixed(1)}" fill="#8CDCC8" stroke="#0b3b33" stroke-width=".5"${vis ? ' filter="drop-shadow(0 0 1.5px #8CDCC8)"' : ''}/>`;
  // model name printed on the head
  const lab = prj(mul(B.d, (B.M.rings[3][0] + B.M.rings[2][0]) / 2 + (B.M.R ? .9 : 0))); const ang = Math.atan2(ax[1], ax[0]) * 180 / Math.PI + 90;
  h += `<text x="${lab[0].toFixed(1)}" y="${lab[1].toFixed(1)}" font-size="2.6" font-weight="700" fill="#3c464e" text-anchor="middle" transform="rotate(${(ang > 90 && ang < 270 ? ang - 180 : ang).toFixed(1)} ${lab[0].toFixed(1)} ${lab[1].toFixed(1)})" opacity=".8">${B.M.name}</text>`;
  const grp = sv('g', { class: 'probe probe4' + (dragging ? ' drag' : '') + (S.lift > .05 ? ' lifted' : '') }); grp.innerHTML = h;
  // rotation handle beyond the marker end of the footprint (same place as before)
  const hm = prj(mul(B.m, B.M.rings[0][1] + 2.4)); const rh = sv('circle', { class: 'rh', cx: hm[0].toFixed(1), cy: hm[1].toFixed(1), r: 6 }); rh.dataset.handle = '1'; grp.appendChild(rh);
  g.appendChild(grp);
  return true;
}
/* ---------- orientation inset (probe3.js canvas) ---------- */
function draw3d(px, P, pt, depthKey) {
  const B = buildRings(S.probe, P, 20);
  const segs = [];
  for (let i = 0; i < B.rings.length - 1; i++) { const part = B.rings[i + 1].part === 'lens' ? 'lens' : B.rings[i].part === 'relief' ? 'relief' : B.rings[i + 1].part;
    const pts = B.rings[i].pts.concat(B.rings[i + 1].pts); const z = pts.reduce((s, p) => s + depthKey(p), 0) / pts.length; segs.push({ part, pts, z }); }
  // cable
  const tp = B.rings[B.rings.length - 1].pts.reduce((s, p) => add(s, p), [0, 0, 0]).map(v => v / B.rings[B.rings.length - 1].pts.length);
  const c0 = pt(tp), c1 = pt(add(tp, mul(B.d, 2.5))); px.strokeStyle = '#101418'; px.lineWidth = 5; px.lineCap = 'round'; px.beginPath(); px.moveTo(c0[0], c0[1]); px.quadraticCurveTo(c1[0], c1[1], c1[0] + 30, px.canvas.height); px.stroke();
  segs.sort((a, b) => b.z - a.z);
  for (const s of segs) { const h = hull(s.pts.map(pt)); const c = COL[s.part];
    const xs = h.map(p => p[0]); const gx = px.createLinearGradient(Math.min.apply(null, xs), 0, Math.max.apply(null, xs), 0); gx.addColorStop(.1, c[0]); gx.addColorStop(.45, c[1]); gx.addColorStop(.9, c[2]);
    px.fillStyle = gx; px.strokeStyle = s.part === 'grip' || s.part === 'relief' ? '#0a0c0e' : '#56616a'; px.lineWidth = 1; px.beginPath(); h.forEach((q, j) => j ? px.lineTo(q[0], q[1]) : px.moveTo(q[0], q[1])); px.closePath(); px.fill(); px.stroke(); }
  // marker light
  const r2 = B.M.rings[2]; const mk = pt(add(mul(B.d, r2[0] + .9 + (B.M.R ? 1 : 0)), mul(B.m, r2[1] + .2)));
  px.fillStyle = '#8CDCC8'; px.shadowColor = '#8CDCC8'; px.shadowBlur = 8; px.beginPath(); px.arc(mk[0], mk[1], 5, 0, 7); px.fill(); px.shadowBlur = 0;
  return B;
}
A.probeArt = probeArt; A.probe4 = { MESH, buildRings, draw3d };
A.drawProbe && A.drawProbe();
})();
