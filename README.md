# POCUS Simulator v5 — educational ultrasound simulator (by Dr. Zeyad Halawani)

**Educational simulation — not for clinical use. Simulation does not replace supervised real scanning.** Not a medical device; it does not assess competence and grants no clinical privileges.


## Run
Double-click `index.html` (works offline over file://, no network, no build). `?drill=plax` opens a drill, `?lang=ar` starts in Arabic.

## New in v5 (2026-12-01) — closer to real clinic scanning
- **Real compression clips (ThrombUS+ dataset, CC BY 4.0, doi:10.5281/zenodo.17659415):** common femoral, femoral (mid-thigh) and popliteal veins, normal and DVT. The probe pressure (C / slider) scrubs the real clip, so the vein collapses only as far as you press. Tag: "REAL CLIP · PRESSURE-DRIVEN".
- **3-point DVT protocol** (common femoral + femoral mid-thigh + popliteal) next to the 2-point one, with an isolated femoral clot that a 2-point study misses.
- **Dilated RV / acute PE example:** real PLAX, PSAX and A4C clips (Ultrasound of the Week 71, Ben Smith, CC BY-SA 4.0: dilated RV, D-sign, McConnell sign) plus a SIMULATED subxiphoid model; new FOCUS "PE" scenario.
- **New windows:** supine LUQ (posterior axillary line) and supine PLAPS right and left; femoral mid-thigh (Shift+6/7/8).
- **Clinic tab:** 10 fictional patients with history, vitals and exam (PE, heart failure, pneumonia, trauma, femoral DVT, hydronephrosis, dehydration, pneumothorax, tamponade, AAA), a random-patient option, a timed FAST challenge and 10 common learner-mistake demos with "explain + fix".
- **Facilitator blind mode** (N or `?blind`): hides image names, ABNORMAL tags and captions. **Probe coach** (O, idea from Insonate, MIT): suggests the move that improves the view. **Machine profiles** (U): cart, handheld, older machine.
- **Camera probe (optional):** steer the probe with a printed ArUco marker and a webcam (js-aruco2, MIT, vendored in `assets/vendor/js-aruco2`). Needs http(s) or localhost for the camera.
- **Phone:** body text at least 16 px; installable offline app (manifest + service worker) when served over http(s); "Save every clip for offline use" button; still opens from file:// as before.
- **iOS clips:** inline muted playback, unlock on first touch, blank-frame check with a createImageBitmap / poster fallback.
- **Licences:** all non-commercial (BY-NC) images removed or replaced (old I2, I12, I23, I24); kidney still now Hansen KL et al. 2016 (CC BY 4.0).

## New in v3.1 (2026-11-15)
**Realistic patient** — the cartoon body is replaced by whole-body photos of a supine (front) and prone (back) adult, modestly draped: `assets/img/body_front.jpg`, `body_back.jpg`, labelled on screen **"AI-generated illustration · not a real patient"** (also listed in Credits).
- Every window hotspot, the probe, the ghost probe, the touch loupe, landmark labels and drag-to-slide positions are mapped onto the photo (`A.bodyMap` in `core.js`): landmark tables for head, chin, sternal notch, nipple line, umbilicus, pubis, knee, ankle and sole (vertical) plus the torso and leg outline measured from the photo (horizontal). The scanning model keeps its own frame, so all movement physics are unchanged.
- **Landmarks** overlays the model's ribs, costal margin, sternum, xiphoid, iliac crest, inguinal ligament, patella / scapula, spine and popliteal fossa on the photo (QA overlay — see `showcase-v3/e01–e03`).
- Anterior lung windows moved to the mid-clavicular line of the photo. Suprapubic and groin windows lie under the drape (note on the drape: fold it back to scan).

**Ultrasound-machine console** (under the screen; `assets/console.js`)
- Probe select keys (L 12-5 / C 5-2 / P 4-1), preset keys, mode keys **B · M · Color · PW · Power**.
- Rotary knobs **Depth, Gain, Focus**, plus Zoom and Dynamic range: drag (turn around the centre or drag up/down), mouse wheel, or arrow keys when focused; Depth/Gain/Zoom also have −/+ keys.
- **TGC bank**: 8 stacked slide pots (top = near field, slide right = more gain).
- **Trackball** with **Set** and **Enter**: moves the caliper / annotation / zoom cursor (Set places a point; after the first caliper point the second follows the ball until Set), moves the colour box (Color/Power), PW gate or M-line, and scrolls the cine when frozen. Enter finishes the measurement.
- Function keys: **Measure** (calipers), **Calc** (bladder-volume package), **Annot**, **Labels**, **Body mark**, **Zoom ⌖**, THI, Dual, Real ref, Clear, **Clip**, **Store**, big **Freeze** key. LEDs show what is on. Mouse, pen and touch; bilingual; large fonts; on phones the console stacks under the body.

**Labels (anatomy / findings overlay)** — now on every view:
- On the volumetric model the labels are computed from the structure map of the rendered slice (one label per structure, at a point inside it), so they stay exact when you slide, fan, rock, rotate or press. Tag: `LABELS · SIMULATED MODEL (from the slice)`.
- On a real clip that has a verified overlay (deck annotations limited to structures named in the source caption), that overlay follows the real image. Real clips without a verified overlay pause the real-reference blend while Labels is on, so labels are never drawn on an image they were not made for.

**Tests**: `tests/run_e2e_tests.py` (+ `tests/e2e-tests.js`) — desktop 1920×1080 mouse and phone 390×844 touch, offline: photo present + AI label, photo↔model round trip, drag onto each of the 16 windows lands on it, every hotspot is on skin/drape in the photo (pixel check), knobs (drag, rotational turn, wheel, keys), TGC bank, probe/preset/mode keys, trackball (colour box, PW gate, cine), Measure + Set + Set + Enter, Store, Labels; labels on all 15 views (expected structures named, each label dot on its structure, fluid structures anechoic under the dot), deck overlay on a real clip; 0 console errors; 0 network requests. Last run: `tests/last-e2e-results.json`.

## New in v3
**Realistic probe handling (core)**
- `assets/volume.js`: a 3-D volumetric body model (heart with LV/RV/LA/RA, valves and pericardium; liver, gallbladder, kidneys, spleen, bladder, bowel gas; aorta, IVC, hepatic/portal veins; femoral and popliteal vessels; ribs, spine, pubis, femur; lungs and diaphragm). Each frame casts ~120 beams through it from the probe pose (position on the curved body surface, rotation, fan, rock, pressure) and builds a B-mode slice: speckle, depth attenuation, TGC/gain/depth/focus, rib and gas shadows, pleural line with sliding and A-lines, posterior enhancement, heart beat, breathing.
- Physical behaviour: sliding moves anatomy across the image; fanning sweeps through organs; rotation changes long ↔ short axis; rocking shifts the target within the plane; pressure collapses veins (not arteries) and pushes bowel gas away; the IVC varies with respiration; ribs cast shadows; leaving the window degrades the image.
- Real clips stay as the optimal-view reference: they blend in only near the ideal pose (on-screen tag shows `SIMULATED · VOLUMETRIC MODEL` or `REAL REF n%`). Toggle with **Real ref**.
- Pose-quality meter (position, rotation, fan/rock, overall, real-reference %), 3-D probe indicator with orientation marker (drag ↕ fan, ↔ rock, double-click to level).
- Controls: drag on the body to slide; mouse wheel = fan, Shift+wheel = rock, Alt/Ctrl+wheel = rotate; keys as before (arrows, T, R, C…); touch: one finger slides, two-finger twist rotates, pinch in = more pressure.
- **Drills** tab: find PLAX, PLAX→PSAX, A4C, subxiphoid, IVC, Morison’s pouch, splenorenal, pleural line, transverse/long aorta, compress CFV, compress popliteal vein, bladder, gallbladder. Scored on pose accuracy (60 %) and time (40 %); hold 1 s; “Show me” or jump keys cap the score at 40.
- `tests/movement-tests.js` + `tests/run_movement_tests.py`: 15 automated checks that each movement produces the expected anatomical change (structure positions from the rendered slice and displayed pixels). Last run: `tests/last-results.json`.


## Known limitations (v3)
- The patient photos are AI-generated illustrations, not a real person; the photo-to-model mapping is landmark based (accurate at the windows, approximate between landmarks). The model's internal frame is slightly longer than the photo torso, so vertical sliding covers a little more anatomy per screen pixel than horizontal sliding.
- The suprapubic and groin windows sit under the drape in the photo.
- The volumetric anatomy is simplified and hand-built; sizes and positions are approximate teaching geometry, not a patient. Doppler on the model is schematic.

---
# v2 notes (still valid)


**Educational simulation — not for clinical use.** This is not a medical device and it does not assess competence. The real clips and stills are openly licensed teaching material from different, unrelated patients (see the in-app Credits). Cases and protocol scenarios are fictional. Anything drawn by the simulator is tagged **SIMULATED** on screen.

## Run
- **Offline:** double-click `index.html`. It works over file:// with the network blocked: there is no build step and no fetch(), all data is inline JavaScript, and the fonts are local.
- **Downloads on file://:** some browsers block PNG/clip downloads from file://. The in-app gallery always works, and the viewer offers *Print / Save as PDF*. If you want normal downloads, serve the folder with `python3 -m http.server` and open http://localhost:8000.
- **URL options:**
  - `?nosplash` skips the disclaimer splash
  - `?proj` starts in projector mode
  - `?lecture` opens Lecture mode
  - `?lang=ar` starts in Arabic (RTL)

## What's in it
**Probe physics**
- Slide, fan/tilt, rock, rotate (dial, buttons, red handle, keys) and pressure.
- Planes blend as you rotate: PLAX→PSAX, subxiphoid→IVC, transverse→sagittal.
- Rib shadows when the footprint lands on a rib.
- Sector or rectangle shape matched to the probe; wrong-probe and mirrored-marker feedback.
- Pressure compresses veins and clears the SIMULATED bowel gas; sweep clips follow the fan.

**Machine**
- B-mode screen with depth in cm (calibrated where the source has a scale, otherwise ≈), focus marker, TGC, gain, dynamic range, harmonics, write zoom, and a frame-rate readout.
- Freeze plus 3-s cine scroll-back, frame save, clip save (with a flipbook fallback), and a gallery.
- Calipers, annotation, body-marker pictogram, and dual screen.

**Measurements**
- Calipers on calibrated real images: kidney length, aortic diameter, IVC diameter.
- Bladder volume = L × W × H × k:
  - W is measured on the transverse image; L and H on the sagittal image.
  - k = 0.52 (π/6, as in the handbook and Radiopaedia) or 0.72 (Bih LI et al., *Arch Phys Med Rehabil* 1998;79:1553–6).
  - Coefficients vary, and no single retention cut-off is claimed.
- AAA = ≥ 3.0 cm outer → outer (SVS, Chaikof 2018, *J Vasc Surg* 67:2–77). IVC: ASE 2.1 cm / 50 %.

**Doppler and M-mode (SIMULATED physics, alongside REAL reference images)**
- Colour Doppler: box, BART, steer, scale/PRF with aliasing, gain with bleed, invert.
- Power Doppler.
- PW Doppler: gate, angle correction, scale/aliasing, artery vs vein, phasicity, augmentation.
- The Doppler phantom is SIMULATED. On the real navel image (Häggström, CC0), through-plane colour is drawn over the vessels labelled by the source.
- M-mode traces come from the real B-mode clips (lung seashore/barcode, IVC, heart). Real M-mode and Doppler stills are included for reference.

**Learning**
- Learn: Beginner, Intermediate and Advanced self-checking lessons (23 lessons).
- Quiz: 3 levels mixing find-the-window, window ID, normal vs abnormal, fix-the-image (knobology), “what next?” decisions (handbook), and caliper measurement.
- 8 fictional cases.
- Protocols: eFAST (trauma), FOCUS (focused cardiac: PLAX, PSAX, A4C, subxiphoid, IVC), BLUE-style lung sequence, renal/bladder, 2-point DVT.
- Progress: skills checklist. Stored only in this browser's localStorage; nothing is sent anywhere.
- Lecture mode: big-screen layout, a 15-stop tour, audience quiz with reveal and timer, and blackout.
- English / العربية (RTL) toggle for the UI. Medical terms, the machine on-screen display (OSD) and the screen/body orientation stay in English and LTR.

## Keys
| Key | Action |
| --- | --- |
| 1–9, 0 · Shift+1–5 | Windows |
| Shift+arrows | Slide |
| ←/→ | Rotate |
| M | Turn 180° |
| T / R (Shift = reverse) | Fan / rock |
| C | Pressure |
| +/− | Depth |
| ↑/↓ | Gain |
| H | Harmonics |
| Z | Zoom |
| L | Labels |
| F | Freeze |
| [ ] | Cine |
| S | Save frame |
| E | Save clip |
| G | Calipers |
| A | Annotate |
| Y | Dual screen |
| X | M-mode |
| D | Doppler |
| V | Next image |
| B | Front / back |
| W | Windows |
| P | Projector |
| Shift+F | Fullscreen |
| PageDown/PageUp | Lecture stops |
| Q | Audience quiz |
| Space | Reveal |
| K | Blackout |
| ? | Help |

## Structure
- `index.html`
- `assets/sim2.css`
- `assets/data.js` + `data2.js`: views, hotspots, media, credits, references
- `ann.js`: deck label overlays
- `i18n.js`: EN/AR
- `core.js`: state, probe physics, body SVG
- `screen.js`: canvas screen, knobology, Doppler, M-mode, calipers
- `ui.js`: knobs, panels, keys
- `content.js`: lessons, quiz bank, cases, protocols, tour
- `modes.js`: mode runners, progress, credits, boot
- `drills.js`: probe-handling drills
- Media folders: `assets/clips`, `img`, `place`, `fonts`

## Known limitations
- Knob effects (gain, TGC, focus, DR, THI, speckle, rib shadows, gas) are visual approximations applied to recorded media, not beamforming.
- Doppler and PW are geometric physics demos on a phantom or on source-labelled vessels. There is no real spectral data.
- The cardiac clips are uncalibrated (≈ depth), so pericardial effusion depth and EPSS are observe-only.
- No openly licensed image was found for:
  - LUQ/splenorenal free fluid
  - a normal popliteal compression pair
  - a pleural-effusion spine sign
  - a real IVC M-mode
  - real normal femoral colour or PW spectra
- These are marked “no image yet”.
