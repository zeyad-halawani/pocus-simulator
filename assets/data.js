/* POCUS simulator — all teaching data inline (no fetch(), works on file://).
   Facts restate the beginner deck (../pocus-simple-HiEJqz) and the presenter handbook
   (../pocus-handbook-K7mR2q, ch.3–5, 6–8). Nothing here is new clinical content. */
(function(){
const CR = {
 C1:{t:'Normal lung sliding — Gargani L. Lung ultrasound: a new tool for the cardiologist. Cardiovasc Ultrasound 2011;9:6 — Additional file 1',l:'CC BY 2.0',u:'https://commons.wikimedia.org/wiki/File:Lung-ultrasound-a-new-tool-for-the-cardiologist-1476-7120-9-6-S1.ogv'},
 C2:{t:'B-lines — Gargani L 2011 — Additional file 2',l:'CC BY 2.0',u:'https://commons.wikimedia.org/wiki/File:Lung-ultrasound-a-new-tool-for-the-cardiologist-1476-7120-9-6-S2.ogv'},
 C3:{t:'Absent lung sliding — Gillman L, Ball C, Panebianco N, Al-Kadi A, Kirkpatrick A. Clinician performed resuscitative ultrasonography… Scand J Trauma Resusc Emerg Med 2009;17:34 — Additional file 4',l:'CC BY 2.0',u:'https://commons.wikimedia.org/wiki/File:Clinician-performed-resuscitative-ultrasonography-for-the-initial-evaluation-and-resuscitation-of-1757-7241-17-34-S4.ogv'},
 C4:{t:'Lung point — Gillman L et al. 2009 — Additional file 7',l:'CC BY 2.0',u:'https://commons.wikimedia.org/wiki/File:Clinician-performed-resuscitative-ultrasonography-for-the-initial-evaluation-and-resuscitation-of-1757-7241-17-34-S7.ogv'},
 C5:{t:'Pleural effusion — Gillman L, Kirkpatrick A. Portable bedside ultrasound: the visual stethoscope of the 21st century. Scand J Trauma Resusc Emerg Med 2012;20:18 — Additional file 7',l:'CC BY 2.0',u:'https://commons.wikimedia.org/wiki/File:Portable-bedside-ultrasound-the-visual-stethoscope-of-the-21st-century-1757-7241-20-18-S7.ogv'},
 C6:{t:'Pericardial effusion — Heller T, Wallrauch C, Goblirsch S, Brunetti E. Focused assessment with sonography for HIV-associated tuberculosis (FASH). Crit Ultrasound J 2012;4:21 — Additional file 1',l:'CC BY 2.0',u:'https://commons.wikimedia.org/wiki/File:Focused-assessment-with-sonography-for-HIV-associated-tuberculosis-(FASH)-a-short-protocol-and-a-2036-7902-4-21-S1.ogv'},
 C7:{t:'PLAX · PSAX · A4C · Subcostal (normal) — CardioNetworks ECHOpedia (Dept. of Echocardiography AMC, L.A.C. van der Bilt): PLAXnormal, SAXPAP normal, A4C normal, Subcostal normal',l:'CC BY-SA 3.0',u:'https://commons.wikimedia.org/wiki/File:PLAXnormal_(CardioNetworks_ECHOpedia).webm'},
 C8:{t:'Normal IVC — Tinss. Inferior vena cava ultrasound.gif',l:'CC BY-SA 4.0',u:'https://commons.wikimedia.org/wiki/File:Inferior_vena_cava_ultrasound.gif'},
 C9:{t:'Plethoric IVC (tamponade) — Ben Smith. UltrasoundCardiacTamponade.webm',l:'CC BY 4.0',u:'https://commons.wikimedia.org/wiki/File:UltrasoundCardiacTamponade.webm'},
 C10:{t:'Kidney — Ahmed. Human Kidney Ultrasound Scan.webm',l:'CC BY 4.0',u:'https://commons.wikimedia.org/wiki/File:Human_Kidney_Ultrasound_Scan.webm'},
 C11:{t:'Gallbladder — AhmedAlElg. Gallbladder Ultrasound.webm',l:'CC BY-SA 4.0',u:'https://commons.wikimedia.org/wiki/File:Gallbladder_Ultrasound.webm'},
 C12:{t:'Bladder — Nevit Dilmen. Ultrasound demonstration of ureteral jet effect (GIF)',l:'CC BY-SA 3.0',u:'https://commons.wikimedia.org/wiki/File:Ultrasound_demonstration_of_ureteral_jet_effect_0301105703_1105300.gif'},
 I1:{t:'Boccatonda A, et al. Infectious pneumonia and lung ultrasound: a review. J Clin Med 2023;12:1402 — Figs 2, 3, 10',l:'CC BY 4.0',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9964129/'},
 I3:{t:'Veitla V, Bhasin B. POCUS J 2022 — Fig 4A (crop), courtesy Dr. Koratala',l:'CC BY 4.0',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9994304/'},
 I6:{t:'Mikael Häggström MD (2019). Ultrasonography of abdominal aortic aneurysm with mural thrombus',l:'CC0 1.0',u:'https://commons.wikimedia.org/wiki/File:Ultrasonography_of_abdominal_aortic_aneurysm_with_mural_thrombus.jpg'},
 I8:{t:'James Heilman MD. Gallstones.PNG (PNG→JPEG; no crop)',l:'CC BY-SA 3.0',u:'https://commons.wikimedia.org/wiki/File:Gallstones.PNG'},
 I9:{t:'Cerevisae (2023). Acute cholecystitis as seen on ultrasound, axial view',l:'CC BY-SA 4.0',u:'https://commons.wikimedia.org/wiki/File:Acute_cholecystitis_as_seen_on_ultrasound_axial_view.jpg'},
 I10:{t:'Taus PJ, et al. POCUS J 2022;7(Kidney):94–104 — Figs 1 & 4',l:'CC BY 4.0',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9994308/'},
 I19:{t:'Didaskalou S, et al. ThrombUS+ Dataset #1 (training set): lower-limb compression ultrasound videos with DVT labels. Zenodo 2025, doi:10.5281/zenodo.17659415 — 6 DICOM loops (CFV / femoral / popliteal; normal and thrombosed), cropped, grey-scale MP4, trimmed to one compression',l:'CC BY 4.0',u:'https://doi.org/10.5281/zenodo.17659415'},
 I13:{t:'Cerevisae. USG scan of thrombus in the left common femoral vein (format change / crops)',l:'CC BY-SA 4.0',u:'https://commons.wikimedia.org/wiki/File:USG_scan_of_thrombus_in_the_left_common_femoral_vein.png'},
 I23:{t:'Hansen KL, Nielsen MB, Ewertsen C. Ultrasonography of the Kidney: A Pictorial Review. Diagnostics 2016;6(1):2 — “Normal adult kidney” (via Wikimedia Commons; crop)',l:'CC BY 4.0',u:'https://commons.wikimedia.org/wiki/File:Normal_adult_kidney.jpg'},
 I25:{t:'Ben Smith (Core Ultrasound, Ultrasound of the Week #71): 61-year-old with pulmonary embolism — PLAX, PSAX, A4C (via Wikimedia Commons). Cropped to the sector, grey-scale, first 3 s looped; on-screen icons removed',l:'CC BY-SA 4.0',u:'https://commons.wikimedia.org/wiki/File:UOTW_71_-_Ultrasound_of_the_Week_1.webm'},
 AI:{t:'AI-generated probe-placement illustrations (lung front, lung side, PSAX, A4C, IVC, aorta, gallbladder, right kidney, left kidney, bladder): not real patients; generated Nov 2026 with an image generator for the beginner deck and checked there for site, probe type, hand anatomy and text',l:'Illustrations for teaching',u:''},
 SVG:{t:'Body schematic, probe drawings and screen chrome: original SVG/CSS drawn for this simulator (not anatomy-accurate; landmarks approximate)',l:'Original',u:''},
 F:{t:'Fonts: Lexend and DM Sans (local copies from the deck, SIL Open Font License)',l:'OFL 1.1',u:'https://fonts.google.com/'}
};

/* Media. ar = intrinsic aspect; ann key -> window.ANN (deck overlay) */
const M = {
 'lung-sliding':{type:'clip',src:'assets/clips/lung-sliding.mp4',poster:'assets/clips/poster/lung-sliding.jpg',ar:[564,630],ann:'clips/lung-sliding.mp4',title:'Normal lung sliding',finding:'normal',cap:'“The horizontal hyperechoic line moving synchronously with respiration is the pleura” (source caption)',cr:'C1'},
 'no-sliding':{type:'clip',src:'assets/clips/no-sliding.mp4',poster:'assets/clips/poster/no-sliding.jpg',ar:[440,366],title:'Absent lung sliding',finding:'abnormal',cap:'“Absence of lung sliding suggestive of a pneumothorax” (source caption). Absent sliding alone is not diagnostic.',cr:'C3'},
 'lung-point':{type:'clip',src:'assets/clips/lung-point.mp4',poster:'assets/clips/poster/lung-point.jpg',ar:[232,410],ann:'clips/lung-point.mp4',title:'Lung point',finding:'abnormal',cap:'“Lung point… sliding in from the right” (source caption). Arrow marks direction only.',cr:'C4'},
 'b-lines':{type:'clip',src:'assets/clips/b-lines.mp4',poster:'assets/clips/poster/b-lines.jpg',ar:[564,630],title:'B-lines',finding:'abnormal',cap:'“Multiple B-lines originate from the pleural line” (source caption). ≥3 in one space = abnormal; not specific for heart failure.',cr:'C2'},
 'a-lines-still':{type:'still',src:'assets/img/s12-cb5c2ae5.jpg',ar:[779,553],title:'Aerated lung: pleural line + A-lines (still)',finding:'normal',cap:'Labels are printed on the source figure. A-lines alone do not prove normal — check sliding.',cr:'I1'},
 'b-lines-still':{type:'still',src:'assets/img/s12-4325bc2d.jpg',ar:[726,500],ann:'img/s12-4325bc2d.jpg',title:'B-lines (still)',finding:'abnormal',cap:'Vertical bright lines from the pleura to the screen bottom.',cr:'I1'},
 'pleural-effusion':{type:'clip',src:'assets/clips/pleural-effusion.mp4',poster:'assets/clips/poster/pleural-effusion.jpg',ar:[494,410],title:'Pleural effusion',finding:'abnormal',cap:'“Hypo-echoic pleural effusion seen above the diaphragm” (source caption). Black above the diaphragm = fluid.',cr:'C5'},
 'consolidation-still':{type:'still',src:'assets/img/s15-11fa5292.jpg',ar:[725,528],title:'Consolidation + air bronchograms (still, appendix)',finding:'abnormal',cap:'Airless lung looks like tissue; compare with aerated lung (A-lines).',cr:'I1'},
 'plax':{type:'clip',src:'assets/clips/plax.mp4',poster:'assets/clips/poster/plax.jpg',ar:[600,440],title:'Parasternal long axis (normal heart)',finding:'normal',cap:'Normal heart per source. Watch several beats.',cr:'C7'},
 'peri-plax-still':{type:'still',src:'assets/img/s21-7dde3ea2.jpg',ar:[336,260],ann:'img/s21-7dde3ea2.jpg',title:'PLAX: pericardial effusion (still)',finding:'abnormal',cap:'✱ = anechoic fluid anterior to the descending aorta (per caption). Pleural fluid lies posterior to it.',cr:'I3'},
 'psax':{type:'clip',src:'assets/clips/saxpap.mp4',poster:'assets/clips/poster/saxpap.jpg',ar:[600,440],title:'Parasternal short axis, papillary level (normal)',finding:'normal',cap:'Normal heart per source (“SAXPAP normal”).',cr:'C7'},
 'a4c':{type:'clip',src:'assets/clips/a4c.mp4',poster:'assets/clips/poster/a4c.jpg',ar:[600,440],title:'Apical 4-chamber (normal)',finding:'normal',cap:'Normal heart per source.',cr:'C7'},
 'subcostal':{type:'clip',src:'assets/clips/subcostal.mp4',poster:'assets/clips/poster/subcostal.jpg',ar:[600,440],title:'Subxiphoid (subcostal) 4-chamber (normal)',finding:'normal',cap:'Normal heart per source.',cr:'C7'},
 'peri-effusion':{type:'clip',src:'assets/clips/peri-effusion.mp4',poster:'assets/clips/poster/peri-effusion.jpg',ar:[584,372],title:'Pericardial effusion (window not stated by source)',finding:'abnormal',cap:'“Pericardial effusion” (source caption). The source does not name the window.',cr:'C6'},
 'ivc-normal':{type:'clip',src:'assets/clips/ivc-normal.mp4',poster:'assets/clips/poster/ivc-normal.jpg',ar:[684,468],title:'IVC: normal variability',finding:'normal',cap:'“Good variability through the respiratory cycle” (source). The IVC is a clue, not a fluid order.',cr:'C8'},
 'ivc-plethoric':{type:'clip',src:'assets/clips/ivc-plethoric.mp4',poster:'assets/clips/poster/ivc-plethoric.jpg',ar:[792,470],title:'IVC: plethoric',finding:'abnormal',cap:'“Large and changes minimally with breathing” (source: tamponade).',cr:'C9'},
 'aaa-still':{type:'still',src:'assets/img/s25-cd089bd8.jpg',ar:[500,370],ann:'img/s25-cd089bd8.jpg',title:'AAA with mural thrombus (transverse still)',finding:'abnormal',cap:'≥3.0 cm outer → outer = AAA; include thrombus. Calipers are the original image’s; no value given by source.',cr:'I6'},
 'gallbladder':{type:'clip',src:'assets/clips/gallbladder.mp4',poster:'assets/clips/poster/gallbladder.jpg',ar:[880,784],title:'Gallbladder scan (unlabeled source)',finding:'neutral',cap:'A real gallbladder scan; the source gives no finding. Fan through the whole sac.',cr:'C11'},
 'gallstone-still':{type:'still',src:'assets/img/s12-1e419c07.jpg',ar:[420,364],ann:'img/s12-1e419c07.jpg',title:'Gallstone with shadow (still)',finding:'abnormal',cap:'Bright + shadow = stone.',cr:'I8'},
 'cholecystitis-still':{type:'still',src:'assets/img/s28-cbda38f3.jpg',ar:[500,341],title:'Acute cholecystitis, axial view (still, appendix)',finding:'abnormal',cap:'Thick wall + stone + shadow (labels printed on the source). Findings → urgent referral.',cr:'I9'},
 'kidney':{type:'clip',src:'assets/clips/kidney.mp4',poster:'assets/clips/poster/kidney.jpg',ar:[768,800],title:'Kidney scan (side not stated by source)',finding:'neutral',cap:'A real kidney clip; the source does not state the side or a finding.',cr:'C10'},
 'kidney-still':{type:'still',src:'assets/img/taus-fig1-kidney.jpg',ar:[638,434],ann:'img/taus-fig1-kidney.jpg',title:'Normal kidney: read the greys (still)',finding:'normal',cap:'Darker = pyramid; brighter = sinus fat (structures named per the figure caption).',cr:'I10'},
 'hydro-still':{type:'still',src:'assets/img/s29-f0f2b0aa.jpg',ar:[636,456],ann:'img/s29-f0f2b0aa.jpg',title:'Hydronephrosis, moderate–severe (still)',finding:'abnormal',cap:'Black urine dilating the collecting system. No hydronephrosis ≠ no stone.',cr:'I10'},
 'kidney-long-still':{type:'still',src:'assets/img/hansen-kidney-long.jpg',ar:[880,605],title:'Normal adult kidney, longitudinal, length measured (still)',finding:'normal',cap:'* column of Bertin · ** pyramid · *** cortex · **** sinus; + … + = kidney length 13.4 cm (source caption). Normal adult length ≈ 10–12 cm; compare sides.',cr:'I23'},
 'bladder':{type:'clip',src:'assets/clips/bladder-jet.mp4',poster:'assets/clips/poster/bladder-jet.jpg',ar:[480,360],title:'Bladder (ureteral jet demonstration)',finding:'neutral',cap:'A real bladder; the source does not state the plane. Volume ≈ L × W × H × 0.52.',cr:'C12'},
 'cfv-normal':{type:'clip',src:'assets/clips/cfv-thr-normal.mp4',poster:'assets/clips/poster/cfv-thr-normal.jpg',ar:[272,516],press:1,title:'Common femoral vein: normal compression (real clip)',finding:'normal',cap:'Real compression loop (ThrombUS+, label: fully compressible, no thrombus). The Pressure slider drives the clip: press until the vein walls touch while the artery stays round.',cr:'I19'},
 'cfv-thrombus':{type:'pair',a:'assets/img/s32-5be27e49.jpg',b:'assets/img/s32-7767783e.jpg',ar:[424,480],title:'Left common femoral vein thrombus (stills)',finding:'abnormal',cap:'Press “Compress”: a persistent lumen under compression suggests thrombus. Labels printed on the source.',cr:'I13'},
 'popliteal-dvt':{type:'clip',src:'assets/clips/pop-thr-dvt.mp4',poster:'assets/clips/poster/pop-thr-dvt.jpg',ar:[272,516],press:1,title:'Popliteal DVT: vein will not compress (real clip)',finding:'abnormal',cap:'Real loop (ThrombUS+, label: thrombosis, non-compressible). Press: the tissue deforms but the vein lumen stays open — DVT concern. If uncertain: formal duplex.',cr:'I19'}
};

/* Probes & presets (handbook ch.3–4). dotRight = orientation indicator on screen-right. */
const PROBES = {
 linear:{name:'Linear',short:'LIN',desc:'High frequency · shallow · sharp. Veins, pleura, soft tissue.'},
 curvilinear:{name:'Curvilinear',short:'CURV',desc:'Low frequency · deep. Aorta, gallbladder, kidney, bladder, bases.'},
 phased:{name:'Phased array',short:'PA',desc:'Small footprint · low frequency. Heart (between ribs), IVC.'}
};
const PRESETS = {
 lung:{name:'Lung',dotRight:false,depth:4},
 cardiac:{name:'Cardiac',dotRight:true,depth:7},
 abdomen:{name:'Abdomen',dotRight:false,depth:7},
 vascular:{name:'Vascular',dotRight:false,depth:3}
};

/* Anatomical marker angle: 0 = head, 90 = patient's left, 180 = feet, 270 = patient's right. */
const DIRS = {0:'the head',45:'the left shoulder',90:"the patient's left",135:"the patient's left hip",180:'the feet',225:"the patient's right hip",270:"the patient's right",315:'the right shoulder'};

/* Views (one per real image set). Placement text: handbook ch.5 atlas. */
const V = {
 lungAnt:{name:'Lung · anterior',short:'Lung front',probes:{best:['linear'],ok:['curvilinear']},presets:['lung'],depth:4,
   place:'Mid-clavicular line, 3rd–4th intercostal space, supine. Check more than one space.',marker:'→ head (longitudinal)',
   see:['Two ribs with shadows (“bat sign”)','Bright pleural line between them — it should slide','A-lines below (reverberations)'],
   img:'assets/place/ai-lung-anterior.jpg',imgKind:'ai',variants:['lung-sliding','no-sliding','lung-point','b-lines','a-lines-still','b-lines-still'],cat:'Lung'},
 lungLat:{name:'Lung · lateral base (PLAPS)',short:'Lung base',probes:{best:['curvilinear'],ok:['phased']},presets:['lung','abdomen'],depth:7,
   place:'Posterior axillary line, just above the diaphragm, both sides. Sitting up helps for effusion.',marker:'→ head',
   see:['Liver or spleen and the bright diaphragm first','Above it: lung (mirror image) or black fluid'],
   img:'assets/place/ai-lung-lateral.jpg',imgKind:'ai',variants:['pleural-effusion','consolidation-still'],cat:'Lung',
   missing:'No normal lung-base clip in the asset set: every image here is abnormal.'},
 plax:{name:'Heart · parasternal long axis (PLAX)',short:'PLAX',probes:{best:['phased'],ok:[]},presets:['cardiac'],depth:7,cardiac:true,
   place:'Left of the sternum, usually the 3rd–4th intercostal space. Left lateral decubitus helps.',marker:'→ right shoulder (cardiology, dot screen-right). EM screen-left convention: → left hip.',
   see:['RV at the top, then septum, LV cavity, posterior wall','Mitral and aortic valves, LA','Descending aorta: round black circle behind the LA'],
   img:null,imgKind:'ghost',imgNote:'Deck used a schematic here (AI images failed review): press “Show me” to see the probe on the body.',variants:['plax','peri-plax-still'],cat:'Heart'},
 psax:{name:'Heart · parasternal short axis (PSAX)',short:'PSAX',probes:{best:['phased'],ok:[]},presets:['cardiac'],depth:7,cardiac:true,
   place:'Same spot as PLAX. Rotate 90° clockwise from the long axis.',marker:'→ left shoulder (cardiology). EM: → right hip.',
   see:['Round LV (“donut”) with two papillary muscles','RV crescent beside it'],
   img:'assets/place/ai-psax.jpg',imgKind:'ai',variants:['psax'],cat:'Heart'},
 a4c:{name:'Heart · apical 4-chamber (A4C)',short:'A4C',probes:{best:['phased'],ok:[]},presets:['cardiac'],depth:8,cardiac:true,
   place:'Point of maximal impulse, at or under the inframammary fold (about the 5th space, below the left nipple). Aim at the right shoulder.',marker:"→ patient's left (cardiology; handbook: about 4–5 o'clock). EM: → patient's right.",
   see:['All four chambers, apex at the top','Septum vertical at about 12 o’clock','RV normally smaller than the LV'],
   img:'assets/place/ai-a4c.jpg',imgKind:'ai',variants:['a4c'],cat:'Heart'},
 subx:{name:'Heart · subxiphoid 4-chamber',short:'Subxiphoid',probes:{best:['phased'],ok:['curvilinear']},presets:['cardiac'],depth:7,cardiac:true,
   place:'Just below the xiphoid, probe almost flat, hand on top, aiming at the left shoulder; the liver is the window.',marker:"→ patient's left (3 o'clock, cardiology). EM: → patient's right.",
   see:['Liver at the top','RV next to the liver, then all four chambers'],
   img:null,imgKind:'ghost',imgNote:'Deck used a schematic here (AI images failed review): press “Show me”.',variants:['subcostal'],cat:'Heart',
   offHint:'For the IVC: slide slightly to the patient’s right and point the marker to the head.'},
 ivc:{name:'IVC · long axis',short:'IVC',probes:{best:['phased','curvilinear'],ok:[]},presets:['cardiac','abdomen'],depth:7,presetNeutral:true,
   place:'From the subxiphoid view, fan down to the IVC, then rotate to the long axis, just right of midline.',marker:'→ head',
   see:['IVC entering the right atrium','Hepatic veins draining into it','Size + change with breathing'],
   img:'assets/place/ai-ivc.jpg',imgKind:'ai',variants:['ivc-normal','ivc-plethoric'],cat:'Heart'},
 aorta:{name:'Abdominal aorta (transverse)',short:'Aorta',probes:{best:['curvilinear'],ok:['phased']},presets:['abdomen'],depth:7,
   place:'High epigastrium, transverse. Sweep continuously down to the bifurcation (about the umbilicus).',marker:"→ patient's right (transverse); head for sagittal",
   see:['Vertebral body: bright arc with a shadow','Aorta on the patient’s left (screen right), in front of the spine; IVC on the patient’s right','≥3.0 cm outer → outer = AAA'],
   img:'assets/place/ai-aorta.jpg',imgKind:'ai',variants:['aaa-still'],cat:'Abdomen',
   missing:'No normal-aorta image in the asset set; the only image is an AAA.'},
 gb:{name:'Gallbladder',short:'Gallbladder',probes:{best:['curvilinear'],ok:['phased']},presets:['abdomen'],depth:6,
   place:'Right subcostal margin, deep breath, sweep along the margin; or “X-minus-7”: 7 cm right of the xiphoid, between the ribs.',marker:'→ head (sagittal), then rotate 90° for the short axis',
   see:['Black pear-shaped sac under the liver','Fan through the whole sac, especially the neck','Bright focus + black shadow = stone'],
   img:'assets/place/ai-gallbladder.jpg',imgKind:'ai',variants:['gallbladder','gallstone-still','cholecystitis-still'],cat:'Abdomen'},
 rkid:{name:'Right kidney',short:'R kidney',probes:{best:['curvilinear'],ok:['phased']},presets:['abdomen'],depth:7,
   place:'Mid-axillary line (or more anterior), lower ribs, through the liver.',marker:'→ head, then rotate 15–30° to follow the oblique long axis',
   see:['Bright sinus fat, darker cortex','Liver beside it','Black urine ballooning the collecting system = hydronephrosis'],
   img:'assets/place/ai-kidney-right.jpg',imgKind:'ai',variants:['kidney','kidney-still','hydro-still','kidney-long-still'],cat:'Abdomen',
   note:'Kidney images: the sources do not state the side; the same real images are used for both kidneys.'},
 lkid:{name:'Left kidney',short:'L kidney',probes:{best:['curvilinear'],ok:['phased']},presets:['abdomen'],depth:7,
   place:'More posterior and about one vertebral level higher than the right, through the spleen (knuckles toward the bed).',marker:'→ head, then rotate 15–30° to follow the oblique long axis',
   see:['As for the right; the spleen is the window'],
   img:'assets/place/ai-kidney-left.jpg',imgKind:'ai',variants:['kidney','kidney-still','hydro-still','kidney-long-still'],cat:'Abdomen',
   note:'Kidney images: the sources do not state the side; the same real images are used for both kidneys.'},
 bladder:{name:'Bladder',short:'Bladder',probes:{best:['curvilinear'],ok:[]},presets:['abdomen'],depth:6,
   place:'Just above the pubic symphysis, angled into the pelvis. Transverse first, then rotate 90° to longitudinal.',marker:"→ patient's right (transverse: width), then → head (longitudinal: length + depth)",
   see:['Black bladder with posterior enhancement','Volume ≈ L × W × H × 0.52'],
   img:'assets/place/ai-bladder.jpg',imgKind:'ai',variants:['bladder'],cat:'Abdomen'},
 cfv:{name:'Common femoral vein (DVT)',short:'Femoral',probes:{best:['linear'],ok:[]},presets:['vascular'],depth:3,compress:true,
   place:'Inguinal crease, then slide down 1–2 cm (great saphenous junction) and 3–4 cm (deep femoral junction). Frog-leg position.',marker:"→ patient's right (transverse)",
   see:['Vein medial to the artery','Press: full collapse = no clot at that site'],
   imgNote:'Groin crease, frog-leg position, linear probe transverse, marker to the patient’s right. Compress at the CFV, the saphenofemoral junction and the femoral bifurcation.',variants:['cfv-normal','cfv-thrombus'],cat:'Veins'},
 pop:{name:'Popliteal vein (DVT)',short:'Popliteal',probes:{best:['linear'],ok:[]},presets:['vascular'],depth:3,compress:true,
   place:'Popliteal fossa, knee slightly flexed; follow down to the trifurcation.',marker:"→ patient's right (transverse)",
   see:['Vein superficial to the artery (closer to the probe)','A vein that won’t collapse = DVT concern'],
   imgNote:'Popliteal fossa, knee slightly flexed (or patient prone / leg dangling), linear probe transverse. The vein lies closer to the probe than the artery.',variants:['popliteal-dvt'],cat:'Veins',
   missing:'No normal popliteal image in the asset set; the only image shows a DVT.'}
};

/* Hotspots on the SVG body (viewBox 0 0 400 1000). side: front/back.
   Front view: screen-left = patient's right. Back view: screen-left = patient's left.
   orient: accepted anatomical marker angles -> view. Landmarks approximate (schematic). */
const H = [
 {id:'lungAntR',side:'front',x:158,y:212,label:'Lung front (R)',orient:[{a:0,tol:30,v:'lungAnt'}]},
 {id:'lungAntL',side:'front',x:248,y:212,label:'Lung front (L)',orient:[{a:0,tol:30,v:'lungAnt'}]},
 {id:'parasternal',side:'front',x:216,y:230,label:'Parasternal',orient:[{a:315,tol:30,v:'plax'},{a:45,tol:30,v:'psax'}]},
 {id:'apical',side:'front',x:254,y:274,label:'Apical',orient:[{a:90,tol:45,v:'a4c'}]},
 {id:'subx',side:'front',x:208,y:313,label:'Subxiphoid',orient:[{a:90,tol:35,v:'subx'}]},
 {id:'ivc',side:'front',x:187,y:332,label:'IVC',orient:[{a:0,tol:30,v:'ivc'}]},
 {id:'gb',side:'front',x:157,y:322,label:'Gallbladder',orient:[{a:0,tol:35,v:'gb'}]},
 {id:'aorta',side:'front',x:200,y:356,x2:200,y2:402,label:'Aorta',orient:[{a:270,tol:30,v:'aorta'},{a:0,tol:30,v:null,msg:'Sagittal plane accepted, but the asset set has only a transverse aorta image. Rotate back to transverse (marker → patient’s right).'}]},
 {id:'ruq',side:'front',x:116,y:338,label:'RUQ (Morison)',noimg:'RUQ / Morison’s pouch (free fluid): no openly licensed clip or still in the asset set yet.'},
 {id:'rkid',side:'front',x:124,y:378,label:'R kidney',orient:[{a:0,tol:40,v:'rkid'}]},
 {id:'bladder',side:'front',x:200,y:494,label:'Bladder',orient:[{a:270,tol:30,v:'bladder',plane:'Transverse'},{a:0,tol:30,v:'bladder',plane:'Longitudinal'}]},
 {id:'cfvR',side:'front',x:160,y:542,label:'Femoral (R)',orient:[{a:270,tol:35,v:'cfv'}]},
 {id:'cfvL',side:'front',x:240,y:542,label:'Femoral (L)',orient:[{a:270,tol:35,v:'cfv'}]},
 {id:'plapsL',side:'back',x:112,y:300,label:'Lung base (L)',orient:[{a:0,tol:30,v:'lungLat'}]},
 {id:'plapsR',side:'back',x:288,y:300,label:'Lung base (R)',orient:[{a:0,tol:30,v:'lungLat'}]},
 {id:'luq',side:'back',x:118,y:340,label:'LUQ',noimg:'LUQ / splenorenal (free fluid): no openly licensed clip or still in the asset set yet.'},
 {id:'lkid',side:'back',x:138,y:378,label:'L kidney',orient:[{a:0,tol:40,v:'lkid'}]},
 {id:'popL',side:'back',x:158,y:748,label:'Popliteal (L)',orient:[{a:270,tol:35,v:'pop'}]},
 {id:'popR',side:'back',x:242,y:748,label:'Popliteal (R)',orient:[{a:270,tol:35,v:'pop'}]}
];

/* Keyboard jumps: digits 1–9,0 then Shift+1..4 */
const JUMPS = [
 {key:'1',h:'lungAntR',v:'lungAnt'},{key:'2',h:'plapsR',v:'lungLat'},{key:'3',h:'parasternal',v:'plax'},{key:'4',h:'parasternal',v:'psax'},
 {key:'5',h:'apical',v:'a4c'},{key:'6',h:'subx',v:'subx'},{key:'7',h:'ivc',v:'ivc'},{key:'8',h:'aorta',v:'aorta'},{key:'9',h:'gb',v:'gb'},
 {key:'0',h:'rkid',v:'rkid'},{key:'⇧1',h:'lkid',v:'lkid'},{key:'⇧2',h:'bladder',v:'bladder'},{key:'⇧3',h:'cfvR',v:'cfv'},{key:'⇧4',h:'popR',v:'pop'}
];

/* Tutorials: steps are checked automatically. */
const TUT = [
 {id:'lung',name:'Lung sliding',v:'lungAnt',h:'lungAntR',probe:'linear',preset:'lung',intro:'Find the pleural line on the front of the chest and check that it slides.'},
 {id:'plax',name:'Parasternal long axis',v:'plax',h:'parasternal',probe:'phased',preset:'cardiac',intro:'Get a parasternal long-axis view in the cardiology convention (dot screen-right).'},
 {id:'ivc',name:'IVC long axis',v:'ivc',h:'ivc',probe:'phased',preset:'cardiac',intro:'From below the xiphoid, find the IVC entering the right atrium.'},
 {id:'bladder',name:'Bladder',v:'bladder',h:'bladder',probe:'curvilinear',preset:'abdomen',intro:'Find the black bladder just above the pubis, transverse first.'},
 {id:'dvt',name:'Femoral compression',v:'cfv',h:'cfvR',probe:'linear',preset:'vascular',intro:'Compress the common femoral vein at the groin.'}
];

/* Quiz pool. find: place the probe correctly. mc: interpret the real clip/still. */
const QUIZ = [
 {type:'find',v:'ivc',q:'Find the IVC (long axis).',fb:'Below the xiphoid, just right of midline, marker → head. The IVC enters the right atrium.'},
 {type:'find',v:'plax',q:'Get a parasternal long-axis view (cardiac preset).',fb:'Left of the sternum, 3rd–4th space, marker → right shoulder (cardiology convention).'},
 {type:'find',v:'lungAnt',q:'Show the pleural line on the front of the chest.',fb:'Linear probe, mid-clavicular line, 3rd–4th space, marker → head.'},
 {type:'find',v:'bladder',q:'Find the bladder.',fb:'Curvilinear, just above the pubis, transverse first (marker → patient’s right).'},
 {type:'find',v:'rkid',q:'Find the right kidney.',fb:'Curvilinear, mid-axillary line through the liver, marker → head.'},
 {type:'find',v:'a4c',q:'Get an apical 4-chamber view.',fb:'Phased array at the point of maximal impulse (under the inframammary fold), marker → patient’s left.'},
 {type:'find',v:'cfv',q:'Set up for a femoral-vein compression.',fb:'Linear, vascular preset, inguinal crease, transverse, marker → patient’s right.'},
 {type:'find',v:'aorta',q:'Find the abdominal aorta (transverse).',fb:'Curvilinear, high epigastrium, transverse, marker → patient’s right; sweep to the bifurcation.'},
 {type:'mc',m:'lung-sliding',v:'lungAnt',q:'Is lung sliding present?',o:['Yes','No'],a:0,fb:'Yes — the pleural line moves with breathing. Sliding present rules out pneumothorax at that spot.'},
 {type:'mc',m:'no-sliding',v:'lungAnt',q:'Is lung sliding present?',o:['Yes','No'],a:1,fb:'No — “absence of lung sliding suggestive of a pneumothorax”. Absent sliding alone is not diagnostic: look for a lung point.'},
 {type:'mc',m:'lung-point',v:'lungAnt',q:'What does this clip show?',o:['Lung point','Normal sliding everywhere','B-lines'],a:0,fb:'Lung point: where sliding lung meets non-sliding lung. Highly specific for pneumothorax.'},
 {type:'mc',m:'b-lines',v:'lungAnt',q:'The vertical bright lines from the pleura to the screen bottom are…',o:['A-lines','B-lines','Rib shadows'],a:1,fb:'B-lines. ≥3 in one space = abnormal — but B-lines are not specific for heart failure.'},
 {type:'mc',m:'pleural-effusion',v:'lungLat',q:'Black above the diaphragm is most likely…',o:['Fluid (pleural effusion)','Bone','Aerated lung'],a:0,fb:'Black (anechoic) above the diaphragm = fluid.'},
 {type:'mc',m:'peri-plax-still',v:'plax',q:'In PLAX, the black fluid (✱) sits anterior to the descending aorta. It is…',o:['Pericardial','Pleural'],a:0,fb:'Pericardial fluid lies anterior to the descending aorta; pleural fluid lies posterior.'},
 {type:'mc',m:'peri-effusion',v:null,q:'What is the black stripe around the heart?',o:['Pericardial effusion','Normal finding','Gallstone'],a:0,fb:'Source caption: “pericardial effusion”. A new effusion means formal echo; with haemodynamic compromise, emergency transfer.'},
 {type:'mc',m:'ivc-plethoric',v:'ivc',q:'This IVC is large and changes minimally with breathing. Best description?',o:['Plethoric','Normal variability','Collapsed'],a:0,fb:'Plethoric (source: tamponade). The IVC is a clue, not a fluid order.'},
 {type:'mc',m:'ivc-normal',v:'ivc',q:'Describe this IVC.',o:['Good variability with breathing','Plethoric, no change'],a:0,fb:'“Good variability through the respiratory cycle” (source).'},
 {type:'mc',m:'gallstone-still',v:'gb',q:'Bright focus with a black shadow behind it in the gallbladder =',o:['Stone','Normal wall','Bowel gas'],a:0,fb:'Bright + shadow = stone. Scan the whole sac in long + short axis.'},
 {type:'mc',m:'hydro-still',v:'rkid',q:'Is hydronephrosis present?',o:['Yes','No'],a:0,fb:'Yes — black urine dilates the collecting system (moderate–severe per source). Remember: no hydronephrosis ≠ no stone.'},
 {type:'mc',m:'kidney-still',v:'rkid',q:'In this normal kidney, the bright centre is…',o:['Sinus fat','Urine','A pyramid'],a:0,fb:'Brighter = sinus fat; darker = pyramid (per the figure caption).'},
 {type:'mc',m:'cfv-thrombus',v:'cfv',q:'Press “Compress” (or C). Does the vein fully collapse?',o:['Yes — no clot at that site','No — thrombus concern'],a:1,fb:'A persistent lumen under compression suggests thrombus. Negative + high risk? Formal / repeat US.'},
 {type:'mc',m:'cfv-normal',v:'cfv',q:'Press “Compress” (or C). Does the vein fully collapse?',o:['Yes — no clot at that site','No — thrombus concern'],a:0,fb:'Full collapse = no clot at that site (that site only).'},
 {type:'mc',m:'aaa-still',v:'aorta',q:'AAA is diagnosed when the aortic diameter is…',o:['≥3.0 cm, lumen only','≥3.0 cm, outer wall → outer wall','≥5.0 cm, outer wall → outer wall'],a:1,fb:'≥3.0 cm outer → outer; thrombus counts. Measuring only the lumen under-calls it.'},
 {type:'mc',m:'popliteal-dvt',v:'pop',q:'Press (C). The popliteal vein lumen stays open under pressure. This means…',o:['DVT concern','Normal vein'],a:0,fb:'A vein that won’t collapse = DVT concern. If uncertain: formal duplex.'}
];

/* Fictional case — restates deck slide 5 + 54 (fictional; teaching findings illustrative). */
const CASE = [
 {id:'a',say:'68-year-old man. Dyspnea + bilateral leg swelling at a clinic visit. Before any probe touches the patient…',btn:[['Start scanning now','a2'],['Assess acuity first','b']]},
 {id:'a2',out:'warn',say:'Assess first. POCUS must not delay stabilization.',btn:[['→ Assess, then continue','b']]},
 {id:'b',say:'Stable. Question 1: the lungs. Place the probe on the anterior chest (lung window).',scan:{h:['lungAntR','lungAntL','plapsL','plapsR'],m:'b-lines',v:'lungAnt'},btn:[]},
 {id:'c',out:'ok',say:'Teaching finding: bilateral B-lines. Not specific for heart failure.',btn:[['→ Heart + IVC','d']]},
 {id:'d',say:'Now the IVC: below the xiphoid, just right of midline, long axis.',scan:{h:['ivc'],m:'ivc-plethoric',v:'ivc'},btn:[]},
 {id:'d2',out:'ok',say:'Teaching finding: reduced LV + plethoric IVC. Pattern supports HF — not proof. (The asset set has no reduced-LV clip; the cardiac clips are all normal hearts. The IVC clip is a real plethoric IVC from a tamponade case, used only to show the look.)',btn:[['→ The legs are swollen too…','e']]},
 {id:'e',out:'warn',say:'DVT concern? Compression ultrasound. Place a linear probe on the groin and press Compress.',scan:{h:['cfvR','cfvL'],m:'cfv-normal',v:'cfv',needCompress:true},btn:[]},
 {id:'e2',say:'You practised the technique. (The case does not state a leg-vein result; the stills are a technique demonstration, not this patient.)',btn:[['→ Disposition?','f']]},
 {id:'f',say:'Disposition?',btn:[['Routine delayed scan','f2'],['Urgent: ECG · labs · echo','g']]},
 {id:'f2',out:'bad',say:'Not for a newly concerning presentation.',btn:[['→ Urgent assessment','g']]},
 {id:'g',out:'ok',say:'A better question and a safer disposition — not a POCUS-only diagnosis.',btn:[['Restart case','a']]}
];

window.SIM = {CR,M,PROBES,PRESETS,DIRS,V,H,JUMPS,TUT,QUIZ,CASE};
})();
