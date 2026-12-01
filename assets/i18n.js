/* UI strings: English is the default text in the code; Arabic overrides here. Medical terms stay in English. */
(function(){
const A = window.APP = window.APP || {};
const AR = {
 brand:'محاكي الموجات فوق الصوتية', brandSub:'الموجات فوق الصوتية في الرعاية الأولية · الإصدار 5 · تعليمي',
 tabFree:'مسح حر', tabLearn:'تعلّم', tabQuiz:'اختبار', tabCase:'حالات', tabClinic:'العيادة', tabProto:'بروتوكولات', tabLecture:'محاضرة', tabProgress:'التقدّم', tabCredits:'المصادر',
 proj:'العرض', front:'أمام', back:'خلف', chest:'الصدر', abdo:'البطن', legs:'الساقان', whole:'كامل', windows:'النوافذ', landmarks:'المعالم',
 bodyTip:'اسحب المسبار إلى جسم المريض', slide:'انزلاق', tilt:'إمالة / مروحة', rock:'هزّ', pressure:'ضغط', showMe:'أرني',
 gallery:'المعرض', saved:'محفوظ', discB:'محاكاة تعليمية — ليست للتشخيص ولا للاستخدام السريري.', disc:'المقاطع والصور الحقيقية مرخّصة ترخيصاً مفتوحاً (انظر المصادر). الطبقات الموسومة SIMULATED من رسم المحاكي. الحالات خيالية. لا تتبّع، ولا تغادر أي بيانات هذا الجهاز.', byline:'إعداد د. زياد حلواني · الإصدار 5', splashWarn:'ليس جهازاً طبياً. للتعليم والتدريب فقط — لا تستخدمه أبداً لتشخيص مريض أو علاجه.',
 eduOnly:'تعليمي · ليس للاستخدام السريري', splashH:'امسح كأنك بجانب السرير', splashLead:'اسحب المسبار إلى المريض. حرّكه وأمِله وهزّه وأدِره، واضغط لاختبار انضغاط الأوردة. تستجيب الشاشة مثل جهاز حقيقي — بمقاطع حقيقية مرخّصة ترخيصاً مفتوحاً.',
 splash1:'اختر المسبار والإعداد المسبق ثم ضعه على نافذة مميّزة.', splash2:'المقابض: العمق، الكسب، TGC، البؤرة، النطاق الديناميكي، التوافقيات، التكبير، التجميد + الإعادة، المقاييس، Doppler الملوّن/القدرة/PW و M-mode.', 
 splashNote:'يعمل دون اتصال. لا حسابات ولا تتبّع: يُحفظ التقدّم في هذا المتصفح فقط (localStorage).', start:'ابدأ المسح', keys:'اختصارات لوحة المفاتيح', close:'إغلاق', download:'تنزيل', print:'طباعة / حفظ PDF', frozen:'مُجمَّد',
 dir0:'الرأس', dir45:'الكتف الأيسر', dir90:'يسار المريض', dir135:'الورك الأيسر', dir180:'القدمين', dir225:'الورك الأيمن', dir270:'يمين المريض', dir315:'الكتف الأيمن',
 hSlide:'اقترب: النافذة باتجاه ', ghost:'مسبار إرشادي', ptRight:'يمين المريض', ptLeftS:'يسار', ptLeft:'يسار المريض', ptRightS:'يمين', headUp:'الرأس ↑', frontFacing:'الأمام (مواجه لك)', backV:'الخلف',
 lmSternum:'القص', lmXiph:'الناتئ الرهابي', lmNipple:'خط الحلمة', lmCostal:'الحافة الضلعية', lmUmb:'السرة', lmIliac:'العرف الحرقفي', lmIng:'الرباط الإربي', lmPubis:'العانة', lmPatella:'الرضفة', lmSpine:'العمود الفقري', lmScap:'لوح الكتف', lmPop:'الحفرة المأبضية',
 depth:'العمق', gain:'الكسب', zoom:'تكبير', simS:'محاكاة', angle:'الزاوية', scale:'المقياس', peak:'الذروة', gateNo:'البوابة ليست داخل وعاء',
 savedT:'حُفظ في المعرض', clipSaved:'حُفظ المقطع في المعرض', recording:'تسجيل مقطع 3 ثوانٍ…', recordingFb:'تسجيل مقطع 3 ثوانٍ (تسلسل إطارات)…',
 noPress:'A · بدون ضغط', withPress:'B · مباشر (اضغط)', dualL:'A · مرجع', dualR:'B · مباشر',
 kImage:'الصورة', kTools:'القياس والأدوات', kDop:'Doppler', presets:'الإعداد', focus:'البؤرة', dr:'النطاق الديناميكي', harm:'توافقيات', freeze:'تجميد', unfreeze:'إلغاء التجميد', cineL:'إعادة', save:'حفظ', clip:'مقطع', labels:'التسميات', bmark:'علامة الجسم', dual:'شاشة مزدوجة', calipers:'مقياس', bladderV:'حجم المثانة', annot:'تعليق', clear:'مسح العلامات',
 colScale:'المقياس/PRF', colGain:'كسب اللون', steer:'التوجيه', invert:'عكس', augment:'تعزيز (ضغط الساق)', speed:'السرعة', phantom:'نموذج Doppler',
 probe101:'أساسيات المسبار', ready:'جاهز', readyT:'اختر مسباراً ثم اسحبه إلى المريض. الدوائر المميّزة هي نوافذ التعليم.', noWin:'لا توجد نافذة هنا', noWinT:'جل، مسبار… لا شيء مفيد هنا. اسحب نحو نافذة مميّزة.',
 lvlB:'مبتدئ', lvlI:'متوسط', lvlA:'متقدّم', startQuiz:'ابدأ الاختبار', next:'التالي', results:'النتائج', again:'مرة أخرى', fictional:'حالة خيالية', restart:'إعادة',
 reset:'إعادة تعيين التقدّم', 
 lecNext:'التالي', lecPrev:'السابق', blackout:'إظلام', audQuiz:'اختبار الجمهور', reveal:'إظهار الإجابة',
 langNote:'واجهة المستخدم بالعربية؛ المصطلحات الطبية والمحتوى التعليمي بالإنجليزية.'
};
A.LANG = 'en';
A.t = function (k, f) { if (A.LANG === 'ar' && AR[k]) return AR[k]; return f != null ? f : k; };
const EN = {};
A.applyLang = function (lang) {
  A.LANG = lang; const h = document.documentElement;
  h.lang = lang === 'ar' ? 'ar' : 'en'; h.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach(e => { const k = e.dataset.i; if (!(k in EN)) EN[k] = e.textContent; e.textContent = lang === 'ar' && AR[k] ? AR[k] : EN[k]; });
  const b = document.getElementById('btnLang'); if (b) { b.textContent = lang === 'ar' ? 'EN' : 'ع'; b.title = lang === 'ar' ? 'English' : 'العربية'; }
  try { localStorage.setItem('pocusSim.lang', lang); } catch (e) {}
};
A.AR = AR;
})();
