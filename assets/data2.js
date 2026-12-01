/* POCUS simulator v2 — data additions. Inline (no fetch). Facts restate the presenter handbook
   (../pocus-handbook-K7mR2q) or the cited source captions/guidelines. Nothing here is new clinical content. */
(function(){
const S = window.SIM;
const CM = 'https://commons.wikimedia.org/wiki/File:';
Object.assign(S.CR, {
 C13:{t:'RUQ free fluid — Gillman L, Ball C, Panebianco N, Al-Kadi A, Kirkpatrick A. Scand J Trauma Resusc Emerg Med 2009;17:34 — Additional file 1 (“Positive FAST of hepatorenal fossa… free intra-peritoneal fluid seen as a hypoechoic stripe between the liver and kidney”)',l:'CC BY 2.0',u:CM+'Clinician-performed-resuscitative-ultrasonography-for-the-initial-evaluation-and-resuscitation-of-1757-7241-17-34-S1.ogv'},
 C14:{t:'Ascites in Morison’s pouch — Heller T, Wallrauch C, Goblirsch S, Brunetti E. FASH. Crit Ultrasound J 2012;4:21 — Additional file 5',l:'CC BY 2.0',u:CM+'Focused-assessment-with-sonography-for-HIV-associated-tuberculosis-(FASH)-a-short-protocol-and-a-2036-7902-4-21-S5.ogv'},
 C15:{t:'IVC collapse with respiration — Gillman L et al. 2009 — Additional file 8 (“complete collapse of the IVC with respiration, suggestive of hypovolemia”)',l:'CC BY 2.0',u:CM+'Clinician-performed-resuscitative-ultrasonography-for-the-initial-evaluation-and-resuscitation-of-1757-7241-17-34-S8.ogv'},
 C16:{t:'Pericardial effusion PLAX · PSAX · A4CH · Subcostal — CardioNetworks ECHOpedia E00672–E00675 (“Courtesy of the AMC Echolab, AMC, The Netherlands”); single beats looped',l:'CC BY-SA 3.0',u:'https://commons.wikimedia.org/wiki/Category:Pericardial_effusion_(CardioNetworks_ECHOpedia)'},
 C17:{t:'Dilated cardiomyopathy PLAX · PSAX · A4CH (“dilated poor left ventricle”) — CardioNetworks ECHOpedia E00473, E00474, E00476; single beats looped',l:'CC BY-SA 3.0',u:'https://commons.wikimedia.org/wiki/Category:Dilated_cardiomyopathy_(CardioNetworks_ECHOpedia)'},
 C18:{t:'Popliteal venous valve — Nevit Dilmen. Venous valve 00013.gif (“Venous valve popliteal vein… open and close during blood flow”); looped',l:'CC BY-SA 3.0',u:CM+'Venous_valve_00013.gif'},
 I30:{t:'Ptrump16 (Wikimedia Commons). Abdominal Ultrasound Full Exam 05, 11, 27, 28, 35, 43, 45, 51, 52, 53, 55 — normal exam (structured report: liver normal, no gallstones, kidneys 11.5 / 12 cm without hydronephrosis, small left lower-pole cyst, no ascites, aorta 16 × 15 mm, “Normal abdominal ultrasound”). French on-screen labels (FOIE liver, REIN DROIT/GCHE right/left kidney, VES.BIL gallbladder, RATE spleen, AORTE aorta)',l:'CC BY-SA 4.0',u:'https://commons.wikimedia.org/wiki/Category:Abdominal_Ultrasound_Full_Exam'},
 I31:{t:'Cerevisae. Air curtain sign of a normal lung as shown on ultrasound in sagittal view',l:'CC BY-SA 4.0',u:CM+'Air_curtain_sign_of_a_normal_lung_as_shown_on_ultrasound_in_sagittal_view.png'},
 I32:{t:'Tinss. Sea shore sign on a lung ultrasound (source notes B-lines because that patient has lung fibrosis)',l:'CC BY-SA 4.0',u:CM+'Sea_shore_sign_on_a_lung_ultrasound.jpg'},
 I33:{t:'Barcode-Zeichen.jpg (“M-Mode bei Pneumothorax”)',l:'Public domain',u:CM+'Barcode-Zeichen.jpg'},
 I34:{t:'PLAX Mmode.jpg (M-mode, parasternal long axis)',l:'Public domain',u:CM+'PLAX_Mmode.jpg'},
 I35:{t:'Wolff-BI. Echokardiographie M-Mode 4KB TAPSE (apical 4-chamber M-mode)',l:'CC BY-SA 3.0',u:CM+'Echokardiographie_M-Mode_4KB_TAPSE.jpg'},
 I36:{t:'Cerevisae. Left common carotid artery without and with doppler box · Right common carotid artery without and with doppler flow · Right common carotid artery normal spectral doppler',l:'CC BY-SA 4.0',u:CM+'Left_common_carotid_artery_without_and_with_doppler_box.jpg'},
 I37:{t:'Hansen KL, Nielsen MB, Ewertsen C. Doppler of a normal adult kidney (Vs, Vd, AoAT, Ao Accel, RI; red/blue = toward/away)',l:'CC BY 4.0',u:CM+'Doppler_ultrasound_of_systolic_velocity_(Vs),_diastolic_velocity_(Vd),_acceleration_time_(AoAT),_systolic_acceleration_(Ao_Accel)_and_resistive_index_(RI)_of_normal_kidney.jpg'},
 I38:{t:'Cerevisae. Right kidney hydronephrosis with colour doppler (colour differentiates renal vascularity from dilated calyces)',l:'CC BY-SA 4.0',u:CM+'Ultrasound_image_of_right_kidney_hydronephrosis_with_colour_doppler.png'},
 I39:{t:'Mikael Häggström MD. Axial plane ultrasound at the navel (31-year-old man, normal anatomy, compression used) and Ultrasonographic measurement of aortic diameter at the navel (labelled SVG, rasterised)',l:'CC0 1.0',u:CM+'Ultrasonographic_measurement_of_aortic_diameter_at_the_navel.svg'},
 I40:{t:'Mikael Häggström MD. Ultrasonography of deep vein thrombosis of the femoral vein (absent flow in the superficial femoral vein; deep femoral vein and femoral artery with flow)',l:'CC0 1.0',u:CM+'Ultrasonography_of_deep_vein_thrombosis_of_the_femoral_vein.jpg'},
 I41:{t:'Drahreg01. Morison003.jpg (“Morison’s pouch with some fluid”)',l:'CC BY-SA 3.0',u:CM+'Morison003.jpg'},
 I42:{t:'Wolff-BI. Harnblasendivertikel transversal / sagittal (“Diverticulum of urinary bladder of a 59-year-old man”)',l:'CC BY-SA 3.0',u:CM+'Harnblasendivertikel-sagittal.jpg'},
 SIMU:{t:'SIMULATED layers drawn by this simulator (always tagged SIMULATED on screen): Doppler phantom and schematic waveforms, colour/power overlays on the labelled Häggström navel image, bowel-gas haze, rib shadows, speckle, TGC/focus/dynamic-range/harmonics effects, generated M-mode traces from the real B-mode clips, frame-rate text',l:'Original',u:''}
});
/* Measurement references */
S.REF = {
 bladder:[
  'Handbook ch.8.4: Volume (mL) ≈ L × W × H × 0.52 (prolate ellipsoid, π/6). Transverse = width; longitudinal = length + depth.',
  'Radiopaedia “Volume calculator”: ellipsoid ≈ 0.52 (π/6); notes a correction factor of 0.7 is closer to voided volumes.',
  'Bih LI, et al. Arch Phys Med Rehabil 1998;79:1553–6: shape-dependent coefficients (overall ≈ 0.72; cuboid 0.89, ellipsoid 0.81, triangular 0.66).',
  'Coefficients vary between studies, devices and bladder shapes. No single retention / PVR cut-off is given here: use local criteria.'],
 aaa:['Chaikof EL, et al. SVS practice guidelines on AAA. J Vasc Surg 2018;67(1):2–77 (doi:10.1016/j.jvs.2017.10.044): “An AAA is generally defined as an enlargement of the abdominal aorta to ≥3.0 cm in diameter.”',
  'Handbook ch.8.1: USPSTF and ACEP use 3.0 cm, measured outer wall → outer wall, including thrombus.'],
 ivc:['Handbook ch.7 (ASE): IVC ≤2.1 cm with >50% collapse on sniff vs >2.1 cm with <50% collapse; measure 1–2 cm from the RA junction (ASE) or 2–3 cm (ACEP). The IVC is a clue, not a fluid order.'],
 peri:['Handbook ch.7: a new pericardial effusion means formal echo; with haemodynamic compromise, emergency transfer. Depth here is practice only (cardiac clips are uncalibrated).']
};
const P = 'assets/img/', C = 'assets/clips/', PO = 'assets/clips/poster/';
const FE = {y:23.73,x:25.6,y0:104.5,src:'on-image depth scale (FE ABDO DIFF, 0/5/10/15 cm dots); horizontal from the image’s own caliper readouts'};
const FEG = {y:29.2,x:31.5,y0:110.5,src:'on-image cm ticks (FE ABDO GEN); checked against the image’s Dist B 14.7 mm'};
const M2 = {
 'ruq-normal':{type:'still',src:P+'ruq-normal.jpg',ar:[716,537],title:'RUQ / Morison’s pouch: normal — liver over right kidney (FE05, “FOIE”)',finding:'normal',cap:'Normal exam per the source report (“Ascites: none”). No black stripe between liver and kidney.',cr:'I30',cal:FE,grp:'Morison’s pouch'},
 'ruq-fluid':{type:'clip',src:C+'ruq-fluid.mp4',poster:PO+'ruq-fluid.jpg',ar:[720,480],title:'RUQ: free fluid in the hepatorenal space (clip)',finding:'abnormal',cap:'“Free intra-peritoneal fluid seen as a hypoechoic stripe between the liver and kidney” (source caption).',cr:'C13',grp:'Morison’s pouch'},
 'ruq-ascites':{type:'clip',src:C+'ruq-ascites.mp4',poster:PO+'ruq-ascites.jpg',ar:[352,240],title:'RUQ: ascites in Morison’s pouch (clip)',finding:'abnormal',cap:'“Anechoic area between liver and kidney” (source, FASH protocol).',cr:'C14',grp:'Morison’s pouch'},
 'ruq-fluid-still':{type:'still',src:P+'ruq-fluid-still.jpg',ar:[1113,827],title:'Morison’s pouch with some fluid (still)',finding:'abnormal',cap:'“Morison’s pouch with some fluid” (source title). Depth calibrated from the on-image 1-cm ticks (11 cm).',cr:'I41',cal:{y:48.86,x:48.86,y0:117.5,src:'on-image 1-cm ticks, 11.0 cm depth'},grp:'Morison’s pouch'},
 'rkid-normal':{type:'still',src:P+'rkid-normal.jpg',ar:[716,537],title:'Right kidney, normal (FE28, “REIN DROIT”)',finding:'normal',cap:'Normal exam per the source report: right kidney 11.5 cm, no hydronephrosis.',cr:'I30',cal:FE,grp:'Kidney',meas:{len:11.5}},
 'rkid-measured':{type:'still',src:P+'rkid-measured.jpg',ar:[716,537],title:'Right kidney with the source’s calipers (FE27: Dist A 114.5 mm)',finding:'normal',cap:'The calipers are the original image’s (114.5 mm).',cr:'I30',cal:FE,grp:'Kidney'},
 'lkid-normal':{type:'still',src:P+'lkid-normal.jpg',ar:[716,537],title:'Left kidney (FE51, “REIN GCHE”)',finding:'normal',cap:'Source report: left kidney 12 cm, no hydronephrosis; “small left lower pole kidney cyst”.',cr:'I30',cal:FE,grp:'Kidney',meas:{len:12}},
 'lkid-measured':{type:'still',src:P+'lkid-measured.jpg',ar:[716,537],title:'Left kidney with the source’s calipers (FE35: Dist A 120.5 mm)',finding:'normal',cap:'The calipers are the original image’s (120.5 mm).',cr:'I30',cal:FE,grp:'Kidney'},
 'luq-spleen':{type:'still',src:P+'luq-spleen.jpg',ar:[716,537],title:'LUQ: spleen, normal (FE53)',finding:'normal',cap:'Source report: spleen normal in size; no ascites.',cr:'I30',cal:FE,grp:'Splenorenal / LUQ'},
 'luq-spleen2':{type:'still',src:P+'luq-spleen2.jpg',ar:[716,537],title:'LUQ: spleen, normal (FE55)',finding:'normal',cap:'Source report: spleen normal in size; no ascites.',cr:'I30',cal:FE,grp:'Splenorenal / LUQ'},
 'spleen-measured':{type:'still',src:P+'spleen-measured.jpg',ar:[716,537],title:'Spleen with the source’s calipers (FE52)',finding:'normal',cap:'Calipers are the original image’s.',cr:'I30',cal:FE,grp:'Splenorenal / LUQ'},
 'gb-normal':{type:'still',src:P+'gb-normal.jpg',ar:[716,537],title:'Gallbladder, normal (FE11, “VES.BIL”)',finding:'normal',cap:'Source report: no stones, wall thickening or pericholecystic fluid.',cr:'I30',cal:FE},
 'aorta-trans':{type:'still',src:P+'aorta-trans.jpg',ar:[716,537],title:'Aorta, transverse, normal — the source’s calipers 16.1 × 14.7 mm (FE43)',finding:'normal',cap:'Source report: “Aorta: normal caliber, 16 x 15 mm”.',cr:'I30',cal:FEG},
 'aorta-long':{type:'still',src:P+'aorta-long.jpg',ar:[716,537],title:'Aorta, sagittal (longitudinal), normal (FE45)',finding:'normal',cap:'Source report: aorta normal calibre.',cr:'I30',cal:FEG},
 'aorta-navel':{type:'still',src:P+'aorta-navel.jpg',ar:[618,486],title:'Aorta at the navel, transverse, normal (Häggström)',finding:'normal',cap:'“Normal anatomy… compression used” (source). Aorta = round, IVC = flat oval on the patient’s right.',cr:'I39',cal:{y:69.8,x:69.8,y0:32.5,src:'on-image cm ticks (0/2/4/6)'},
   flow:[{k:'artery',name:'Aorta',sh:'c',cx:393,cy:327,rx:66,ry:72,dir:-1,v:1},{k:'vein',name:'IVC',sh:'e',cx:220,cy:333,rx:108,ry:28,dir:1,v:.35},{k:'artery',name:'SMA',sh:'c',cx:459,cy:233,rx:21,ry:21,dir:-1,v:.6},{k:'vein',name:'SMV',sh:'e',cx:395,cy:211,rx:34,ry:8,dir:1,v:.3}],
   flowSrc:'Vessel positions from the source’s own labels (Häggström SVG). Flow colour is SIMULATED.'},
 'aorta-navel-ann':{type:'still',src:P+'aorta-navel-ann.jpg',ar:[927,729],title:'Aortic diameter at the navel — labelled by the source (Häggström)',finding:'normal',cap:'Labels are printed by the source (IVC, SMA/SMV, aortic diameter, vertebra). Blue/red tints are the author’s labels, not Doppler.',cr:'I39',cal:{y:104.7,x:104.7,y0:48.75,src:'on-image cm ticks (0/2/4/6)'}},
 'pe-plax':{type:'clip',src:C+'pe-plax.mp4',poster:PO+'pe-plax.jpg',ar:[646,480],title:'PLAX: pericardial effusion (ECHOpedia)',finding:'abnormal',cap:'Source: pericardial effusion, parasternal long axis. Fluid anterior to the descending aorta = pericardial.',cr:'C16',grp:'Pericardial effusion'},
 'pe-psax':{type:'clip',src:C+'pe-psax.mp4',poster:PO+'pe-psax.jpg',ar:[646,480],title:'PSAX: pericardial effusion (ECHOpedia)',finding:'abnormal',cap:'Source: pericardial effusion, parasternal short axis.',cr:'C16',grp:'Pericardial effusion'},
 'pe-a4c':{type:'clip',src:C+'pe-a4c.mp4',poster:PO+'pe-a4c.jpg',ar:[646,480],title:'A4C: pericardial effusion (ECHOpedia)',finding:'abnormal',cap:'Source: pericardial effusion, apical 4-chamber.',cr:'C16',grp:'Pericardial effusion'},
 'pe-subx':{type:'clip',src:C+'pe-subx.mp4',poster:PO+'pe-subx.jpg',ar:[646,480],title:'Subcostal: pericardial effusion (ECHOpedia)',finding:'abnormal',cap:'Source: pericardial effusion, subcostal view. New effusion → formal echo; compromise → emergency transfer.',cr:'C16',grp:'Pericardial effusion'},
 'dcm-plax':{type:'clip',src:C+'dcm-plax.mp4',poster:PO+'dcm-plax.jpg',ar:[646,480],title:'PLAX: dilated, poorly contracting LV (ECHOpedia)',finding:'abnormal',cap:'“Dilated poor left ventricle in patient who receives chemotherapy” (source). Visual LV function: reduced.',cr:'C17',grp:'Reduced LV function'},
 'dcm-psax':{type:'clip',src:C+'dcm-psax.mp4',poster:PO+'dcm-psax.jpg',ar:[646,480],title:'PSAX: dilated, poorly contracting LV (ECHOpedia)',finding:'abnormal',cap:'“PSAX: dilated poor left ventricle” (source).',cr:'C17',grp:'Reduced LV function'},
 'dcm-a4c':{type:'clip',src:C+'dcm-a4c.mp4',poster:PO+'dcm-a4c.jpg',ar:[646,480],title:'A4C: dilated, poorly contracting LV (ECHOpedia)',finding:'abnormal',cap:'“A4CH: dilated poor left ventricle” (source).',cr:'C17',grp:'Reduced LV function'},
 'ivc-collapse':{type:'clip',src:C+'ivc-collapse.mp4',poster:PO+'ivc-collapse.jpg',ar:[720,480],title:'IVC: complete collapse with respiration',finding:'abnormal',cap:'“Complete collapse of the IVC with respiration, suggestive of hypovolemia” (source). A clue, not a fluid order.',cr:'C15'},
 'pop-valve':{type:'clip',src:C+'pop-valve.mp4',poster:PO+'pop-valve.jpg',ar:[560,416],title:'Popliteal vein, normal valve (no compression in the clip)',finding:'normal',cap:'“Venous valve popliteal vein… open and close during blood flow” (source). No compression is shown, so pressure does not change this clip.',cr:'C18',noCompress:true},
 'lungbase-curtain':{type:'still',src:P+'lungbase-curtain.jpg',ar:[1024,698],title:'Normal lung base: air “curtain” sign, sagittal (right side: liver)',finding:'normal',cap:'“Air curtain sign of a normal lung” (source). Aerated lung hides the structures above the diaphragm; labels printed by the source.',cr:'I31'},
 'bl-trans':{type:'still',src:P+'bl-trans.jpg',ar:[636,434],title:'Bladder, transverse (width) — source case has a diverticulum',finding:'abnormal',cap:'“Diverticulum of urinary bladder of a 59-year-old man, transverse plane” (source). For practice, measure the main bladder width.',cr:'I42',cal:{y:27,x:27,y0:24,src:'on-image depth labels (5 / 10 cm)'},plane:'T'},
 'bl-sag':{type:'still',src:P+'bl-sag.jpg',ar:[636,434],title:'Bladder, sagittal (length + depth) — same case',finding:'abnormal',cap:'“… sagittal plane” (source). For practice, measure the main bladder length and depth.',cr:'I42',cal:{y:27,x:27,y0:24,src:'on-image depth labels (5 / 10 cm)'},plane:'S'},
 /* real reference stills for knobology */
 'mm-seashore':{type:'still',src:P+'mm-seashore.jpg',ar:[1400,771],title:'REAL M-mode: seashore sign (sliding present)',finding:'normal',cap:'Source notes B-lines because that patient has lung fibrosis.',cr:'I32',ref:1},
 'mm-barcode':{type:'still',src:P+'mm-barcode.jpg',ar:[231,209],title:'REAL M-mode: barcode / stratosphere sign (pneumothorax)',finding:'abnormal',cap:'“M-Mode bei Pneumothorax” (source).',cr:'I33',ref:1},
 'mm-plax':{type:'still',src:P+'mm-plax.jpg',ar:[636,434],title:'REAL M-mode through PLAX',finding:'neutral',cap:'No finding stated by the source.',cr:'I34',ref:1},
 'mm-tapse':{type:'still',src:P+'mm-tapse.jpg',ar:[1016,708],title:'REAL M-mode: apical 4-chamber (TAPSE)',finding:'neutral',cap:'Apical 4-chamber M-mode (source).',cr:'I35',ref:1},
 'cd-carotid-box':{type:'still',src:P+'cd-carotid-box.jpg',ar:[1024,698],title:'REAL colour Doppler: carotid, without and with the colour box',finding:'normal',cap:'Shows the colour box placed over a vessel (source).',cr:'I36',ref:1},
 'cd-carotid-flow':{type:'still',src:P+'cd-carotid-flow.jpg',ar:[1024,698],title:'REAL colour Doppler: carotid flow',finding:'normal',cap:'Without and with Doppler flow (source).',cr:'I36',ref:1},
 'pw-carotid':{type:'still',src:P+'pw-carotid.jpg',ar:[1024,698],title:'REAL pulsed-wave spectral Doppler: normal carotid',finding:'normal',cap:'“Normal spectral doppler” (source).',cr:'I36',ref:1},
 'pw-kidney':{type:'still',src:P+'pw-kidney.jpg',ar:[1012,825],title:'REAL kidney colour + spectral Doppler (normal adult kidney)',finding:'normal',cap:'Red/blue = toward/away (source). Spectral measurements printed by the source.',cr:'I37',ref:1},
 'cd-kidney-hydro':{type:'still',src:P+'cd-kidney-hydro.jpg',ar:[1400,516],title:'REAL colour Doppler: right kidney hydronephrosis',finding:'abnormal',cap:'Colour separates renal vessels from dilated calyces (source) — the handbook names vessels as a hydronephrosis mimic.',cr:'I38',ref:1},
 'cfv-dvt-doppler':{type:'still',src:P+'cfv-dvt-doppler.jpg',ar:[1400,814],title:'REAL colour Doppler: left CFV thrombus — flow in the artery, none in the vein',finding:'abnormal',cap:'No colour flow in the thrombosed vein; colour flow in the artery; vein medial to the artery (source).',cr:'I13',ref:1},
 'sfv-dvt-doppler':{type:'still',src:P+'sfv-dvt-doppler.jpg',ar:[695,456],title:'REAL colour Doppler: femoral vein DVT — absent flow',finding:'abnormal',cap:'Absent flow in the thrombosed femoral vein; flow in the deep femoral vein and femoral artery (source).',cr:'I40',ref:1}
};
Object.assign(S.M, M2);
/* existing media: calibration + groups */
S.M['ivc-normal'].cal = {y:32.5,x:32.5,y0:1.5,src:'on-image depth labels (5 / 10 cm)'};
S.M['gallbladder'].sweep = true; S.M['kidney'].sweep = true;
['b-lines','lung-sliding','no-sliding','lung-point','a-lines-still','b-lines-still'].forEach(k=>S.M[k].grp='Anterior lung');
['kidney','kidney-still','hydro-still','kidney-long-still'].forEach(k=>S.M[k].grp='Kidney');
S.M['kidney'].title='Kidney sweep (side not stated by source)';
S.M['peri-effusion'].title='Pericardial effusion (FASH; window not stated by source)';

/* Nominal depths (cm) for uncalibrated media: an approximate scale only, flagged “≈” on screen. */
S.NOMCM = {lungAnt:6,lungLat:14,plax:16,psax:16,a4c:16,subx:16,ivc:16,aorta:14,gb:14,rkid:15,lkid:15,bladder:14,cfv:4,pop:4};

/* Views — updates */
const V = S.V;
V.lungLat.variants = ['lungbase-curtain','pleural-effusion','effusion-still','consolidation-still'];
V.lungLat.see = ['Liver or spleen and the bright diaphragm first','Normal: lung “curtain” moves over the base; mirror image; the spine stops at the diaphragm','Effusion: black above the diaphragm; spine continues up (spine sign)'];
delete V.lungLat.missing; V.lungLat.missingSome = 'Spine-sign still: no openly licensed image found yet.';
V.plax.variants = ['plax','pe-plax','dcm-plax','peri-plax-still'];
V.psax.variants = ['psax','pe-psax','dcm-psax'];
V.a4c.variants = ['a4c','pe-a4c','dcm-a4c'];
V.subx.variants = ['subcostal','pe-subx','peri-effusion'];
V.subx.offHint = 'For the IVC: keep the probe here and rotate the marker toward the head (long axis).';
V.ivc.variants = ['ivc-normal','ivc-plethoric','ivc-collapse'];
V.ivc.place = 'From the subxiphoid 4-chamber view, rotate the marker to the head (long axis), just right of midline.';
V.aorta.variants = ['aorta-navel','aorta-navel-ann','aorta-trans','aaa-still'];
delete V.aorta.missing;
V.aortaS = {name:'Abdominal aorta (sagittal)',short:'Aorta long',probes:{best:['curvilinear'],ok:['phased']},presets:['abdomen'],depth:7,
  place:'Same line as the transverse sweep; rotate the marker to the head for the longitudinal view.',marker:'→ head',
  see:['Tube in front of the spine','Measure outer → outer, perpendicular to the long axis'],img:'assets/place/ai-aorta.jpg',imgKind:'ai',variants:['aorta-long'],cat:'Abdomen'};
V.gb.variants = ['gb-normal','gallbladder','gallstone-still','cholecystitis-still'];
V.rkid.name = 'Right flank: kidney + Morison’s pouch (RUQ)'; V.rkid.short='R flank';
V.rkid.variants = ['rkid-normal','rkid-measured','ruq-normal','ruq-fluid','ruq-ascites','ruq-fluid-still','kidney','kidney-still','hydro-still','kidney-long-still'];
V.rkid.see = ['Bright sinus fat, darker cortex','Liver beside it; the hepatorenal space (Morison’s pouch) between them','Black stripe between liver and kidney = free fluid','Black urine ballooning the collecting system = hydronephrosis'];
V.rkid.note = 'Side-specific normal stills (FE “REIN DROIT”). The older kidney clip/stills do not state the side.';
V.lkid.name = 'Left flank: kidney + splenorenal (LUQ)'; V.lkid.short='L flank';
V.lkid.variants = ['lkid-normal','lkid-measured','luq-spleen','luq-spleen2','spleen-measured','kidney','kidney-still','hydro-still','kidney-long-still'];
V.lkid.see = ['The spleen is the window','Kidney: bright sinus, darker cortex','Splenorenal space: look for a black stripe (free fluid)'];
V.lkid.note = 'Side-specific normal stills (FE “REIN GCHE”, small lower-pole cyst per source report).';
V.lkid.missingSome = 'Real LUQ / splenorenal FREE FLUID: no openly licensed clip or still found yet (SIMULATED model example available).';
V.bladder.variants = ['bladder','bl-trans','bl-sag'];
V.cfv.variants = ['cfv-normal','cfv-thrombus','cfv-dvt-doppler','sfv-dvt-doppler'];
V.pop.variants = ['pop-valve','popliteal-dvt'];
delete V.pop.missing; V.pop.missingSome = 'Real normal popliteal COMPRESSION pair: no openly licensed image found yet (SIMULATED model example available).';
V.bladder.see = ['Black bladder with posterior enhancement','Transverse: width · Longitudinal: length + depth','Volume ≈ L × W × H × 0.52 (handbook)'];
/* tilt target and focus target (fraction of depth) per view; sweep views */
Object.assign(V.gb,{sweep:true}); Object.assign(V.rkid,{sweep:true}); Object.assign(V.lkid,{sweep:true});
Object.assign(V.aorta,{gas:true}); Object.assign(V.aortaS,{gas:true});
const FT = {lungAnt:.3,lungLat:.5,plax:.5,psax:.5,a4c:.5,subx:.5,ivc:.5,aorta:.55,aortaS:.55,gb:.45,rkid:.5,lkid:.5,bladder:.5,cfv:.45,pop:.45};
for (const k in FT) V[k].focusT = FT[k];
S.NOMCM.aortaS = 14;

/* Hotspots (v2). Crowding reduced: IVC merged into the subxiphoid spot (rotate), RUQ/LUQ merged into the flank windows. */
S.H = [
 {id:'lungAntR',side:'front',x:139,y:216,label:'Lung front (R)',orient:[{a:0,tol:30,v:'lungAnt'}],rib:true},
 {id:'lungAntL',side:'front',x:261,y:216,label:'Lung front (L)',orient:[{a:0,tol:30,v:'lungAnt'}],rib:true},
 {id:'parasternal',side:'front',x:216,y:236,label:'Parasternal',orient:[{a:315,tol:30,v:'plax'},{a:45,tol:30,v:'psax'}],rib:true},
 {id:'apical',side:'front',x:254,y:286,label:'Apical',orient:[{a:90,tol:45,v:'a4c'}],rib:true},
 {id:'subx',side:'front',x:206,y:318,label:'Subxiphoid',orient:[{a:90,tol:35,v:'subx'},{a:0,tol:30,v:'ivc'}]},
 {id:'gb',side:'front',x:152,y:330,label:'Gallbladder',orient:[{a:0,tol:35,v:'gb'}]},
 {id:'aorta',side:'front',x:200,y:356,x2:200,y2:402,label:'Aorta',orient:[{a:270,tol:30,v:'aorta'},{a:0,tol:30,v:'aortaS'}]},
 {id:'rkid',side:'front',x:122,y:372,label:'R flank',orient:[{a:0,tol:40,v:'rkid'}]},
 {id:'bladder',side:'front',x:200,y:494,label:'Bladder',orient:[{a:270,tol:30,v:'bladder',plane:'Transverse'},{a:0,tol:30,v:'bladder',plane:'Longitudinal'}]},
 {id:'cfvR',side:'front',x:160,y:542,label:'Femoral (R)',orient:[{a:270,tol:35,v:'cfv'}]},
 {id:'cfvL',side:'front',x:240,y:542,label:'Femoral (L)',orient:[{a:270,tol:35,v:'cfv'}]},
 {id:'plapsL',side:'back',x:112,y:300,label:'Lung base (L)',orient:[{a:0,tol:30,v:'lungLat'}],rib:true},
 {id:'plapsR',side:'back',x:288,y:300,label:'Lung base (R)',orient:[{a:0,tol:30,v:'lungLat'}],rib:true},
 {id:'lkid',side:'back',x:130,y:366,label:'L flank',orient:[{a:0,tol:40,v:'lkid'}]},
 {id:'popL',side:'back',x:158,y:748,label:'Popliteal (L)',orient:[{a:270,tol:35,v:'pop'}]},
 {id:'popR',side:'back',x:242,y:748,label:'Popliteal (R)',orient:[{a:270,tol:35,v:'pop'}]}
];
S.JUMPS = [
 {key:'1',h:'lungAntR',v:'lungAnt'},{key:'2',h:'plapsR',v:'lungLat'},{key:'3',h:'parasternal',v:'plax'},{key:'4',h:'parasternal',v:'psax'},
 {key:'5',h:'apical',v:'a4c'},{key:'6',h:'subx',v:'subx'},{key:'7',h:'subx',v:'ivc'},{key:'8',h:'aorta',v:'aorta'},{key:'9',h:'gb',v:'gb'},
 {key:'0',h:'rkid',v:'rkid'},{key:'⇧1',h:'lkid',v:'lkid'},{key:'⇧2',h:'bladder',v:'bladder'},{key:'⇧3',h:'cfvR',v:'cfv'},{key:'⇧4',h:'popR',v:'pop'},{key:'⇧5',h:'aorta',v:'aortaS'}
];
/* v4: findings drawn by the volumetric model where no openly licensed real clip was found. They are never shown as a real scan: tagged SIMULATED MODEL. */
Object.assign(S.M, {
 'luq-fluid-model': { type: 'model', finding: 'abnormal', grp: 'Simulated model', title: 'LUQ: free fluid (splenorenal + perisplenic) — SIMULATED model', cap: 'No openly licensed real LUQ free-fluid clip was found. The volumetric model draws anechoic fluid between the spleen and the left kidney and around the spleen. Not a patient image.' },
 'pelvic-fluid-model': { type: 'model', finding: 'abnormal', grp: 'Simulated model', title: 'Pelvis: free fluid behind the bladder — SIMULATED model', cap: 'The volumetric model draws anechoic fluid posterior to the bladder. No openly licensed real clip of this finding was found. Not a patient image.' },
 'pop-compress-model': { type: 'model', finding: 'normal', grp: 'Simulated model', title: 'Popliteal vein: normal compression — SIMULATED model', cap: 'Press: the vein collapses completely while the artery stays round. No openly licensed real normal popliteal compression clip was found. Not a patient image.' }
});
S.V.lkid.variants.push('luq-fluid-model'); S.V.bladder.variants.push('pelvic-fluid-model'); S.V.pop.variants.push('pop-compress-model');
/* Body landmarks (schematic) */
S.LANDMARKS = [
 {id:'sternum',t:'Sternum',x:200,y:250},{id:'xiph',t:'Xiphoid',x:200,y:306},{id:'nipR',t:'Nipple line',x:160,y:252},
 {id:'costal',t:'Costal margin',x:150,y:318},{id:'umb',t:'Umbilicus',x:200,y:402},{id:'iliac',t:'Iliac crest',x:128,y:440},
 {id:'ingL',t:'Inguinal ligament',x:166,y:520},{id:'pubis',t:'Pubic symphysis',x:200,y:516},{id:'popf',t:'Popliteal fossa',x:158,y:748,side:'back'},
 {id:'spine',t:'Spine',x:200,y:340,side:'back'},{id:'scap',t:'Scapula',x:140,y:236,side:'back'}
];
})();
