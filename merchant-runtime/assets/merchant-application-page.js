(() => {
  const app = document.querySelector('#merchant-application-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  let state = params.get('state') || 'default';
  const storageKey = 'spary-merchant-application-draft';
  const specialtyOptions = [
    { value: 'korean', label: 'قطع كوري', copy: 'هيونداي، كيا وغيرها' },
    { value: 'japanese', label: 'قطع ياباني', copy: 'تويوتا، نيسان وغيرها' },
    { value: 'american', label: 'قطع أمريكي', copy: 'فورد، شيفروليه وغيرها' },
    { value: 'european', label: 'قطع أوروبي', copy: 'ألماني وأوروبي' },
    { value: 'hybrid', label: 'قطع هايبرد وكهرباء', copy: 'بطاريات وأنظمة كهربائية' }
  ];
  const seedDraft = {
    storeName: 'مركز النخبة لقطع السيارات',
    governorate: 'عمّان',
    area: 'ماركا الشمالية — شارع الجيش',
    specialties: ['korean', 'japanese'],
    agency: false,
    docs: { commercial: false, identity: false, storefront: false, agency: false },
    consent: false
  };
  let draft = (() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(storageKey) || 'null');
      return {
        ...seedDraft,
        ...(stored && typeof stored === 'object' ? stored : {}),
        docs: { ...seedDraft.docs, ...(stored?.docs || {}) }
      };
    } catch {
      return { ...seedDraft, docs: { ...seedDraft.docs } };
    }
  })();
  draft.specialties = Array.isArray(draft.specialties)
    ? draft.specialties.filter(value => specialtyOptions.some(option => option.value === value))
    : [...seedDraft.specialties];
  let agency = params.get('agency') === '1' || state === 'agency' || Boolean(draft.agency);
  if (state === 'agency') state = 'default';
  let noticeText = state === 'resubmit' ? 'يمكنك تعديل الطلب وإعادة إرساله بعد معالجة سبب الرفض.' : '';
  let noticeTone = state === 'resubmit' ? 'error' : 'good';
  let stateAnnouncement = '';
  let consent = Boolean(draft.consent);
  let resumeState = 'documents';
  const docs = draft.docs;
  const requiredDocumentKeys = () => agency ? ['commercial', 'identity', 'storefront', 'agency'] : ['commercial', 'identity', 'storefront'];
  const readyDocumentCount = () => requiredDocumentKeys().filter(key => docs[key]).length;
  const allRequiredDocumentsReady = () => requiredDocumentKeys().every(key => docs[key]);
  const selectedSpecialties = () => specialtyOptions.filter(option => draft.specialties.includes(option.value));
  const specialtySummary = () => selectedSpecialties().map(option => option.label).join(' و ') || 'لم يُحدّد بعد';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
  const icons = {
    back: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-back"></use></svg>',
    store: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-store"></use></svg>',
    shield: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-shield"></use></svg>',
    file: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-file"></use></svg>',
    check: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-check"></use></svg>',
    alert: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-alert"></use></svg>',
    upload: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-upload"></use></svg>',
    lock: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-lock"></use></svg>',
    clock: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-clock"></use></svg>',
    retry: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-retry"></use></svg>',
    wifi: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-wifi"></use></svg>',
    user: '<svg class="merchant-icon" aria-hidden="true"><use href="#merchant-i-user"></use></svg>'
  };
  const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <symbol id="merchant-i-back" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
    <symbol id="merchant-i-store" viewBox="0 0 24 24"><path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 20v-5h6v5"/></symbol>
    <symbol id="merchant-i-shield" viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/></symbol>
    <symbol id="merchant-i-file" viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6zM14 3v5h5M9 13h6M9 17h5"/></symbol>
    <symbol id="merchant-i-check" viewBox="0 0 24 24"><path d="m5 12 4.2 4.2L19 6.5"/></symbol>
    <symbol id="merchant-i-alert" viewBox="0 0 24 24"><path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/></symbol>
    <symbol id="merchant-i-upload" viewBox="0 0 24 24"><path d="M12 16V4M8 8l4-4 4 4M5 14v5h14v-5"/></symbol>
    <symbol id="merchant-i-lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></symbol>
    <symbol id="merchant-i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
    <symbol id="merchant-i-retry" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.2 4.9L20 16M20 20v-4h-4"/></symbol>
    <symbol id="merchant-i-wifi" viewBox="0 0 24 24"><path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/></symbol>
    <symbol id="merchant-i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></symbol>
  </svg>`;

  const topbar = () => `<header class="merchant-topbar">
    <button class="merchant-icon-button merchant-topbar__back" type="button" data-action="back" aria-label="رجوع">${icons.back}</button>
    <h2 class="merchant-topbar__title">طلب صفة تاجر</h2>
    <span class="merchant-topbar__spacer" aria-hidden="true"></span>
  </header>`;
  const primary = (label, action, disabled = false, icon = '') => `<button class="merchant-primary" type="button" data-action="${action}"${disabled ? ' disabled' : ''}>${icon ? icons[icon] : ''}${label}</button>`;
  const secondary = (label, action) => `<button class="merchant-secondary" type="button" data-action="${action}">${label}</button>`;
  const inlineNotice = (text = noticeText, tone = noticeTone) => text ? `<div class="merchant-inline-notice${tone === 'error' ? ' merchant-inline-notice--error' : ''}" role="status">${tone === 'error' ? icons.alert : icons.check}<span>${esc(text)}</span></div>` : '';

  const progress = step => `<ol class="merchant-progress" aria-label="تقدم طلب صفة التاجر">
    ${['بيانات المتجر', 'المستندات', 'المراجعة'].map((label, index) => `<li${index + 1 === step ? ' aria-current="step"' : ''}><span class="merchant-progress__bar${index + 1 < step ? ' merchant-progress__bar--complete' : index + 1 === step ? ' merchant-progress__bar--active' : ''}"></span><span class="merchant-progress__label${index + 1 === step ? ' merchant-progress__label--active' : ''}">${label}</span></li>`).join('')}
  </ol>`;
  const intro = (heading, copy, tag = 'متجر مستقل أو وكالة') => `<section class="merchant-intro"><span class="merchant-intro__eyebrow">مسار قبول التاجر</span><h1>${heading}</h1><p>${copy}</p><span class="merchant-intro__tag">${icons.store}${tag}</span></section>`;
  const choice = (value, label, copy) => `<button class="merchant-choice__option${agency === (value === 'agency') ? ' merchant-choice__option--selected' : ''}" type="button" role="radio" data-action="agency-choice" data-value="${value}" aria-checked="${agency === (value === 'agency')}"><strong>${label}</strong><span>${copy}</span></button>`;
  const specialtyChoice = option => {
    const selected = draft.specialties.includes(option.value);
    return `<button class="merchant-specialty-option${selected ? ' merchant-specialty-option--selected' : ''}" type="button" data-action="toggle-specialty" data-value="${option.value}" aria-pressed="${selected}"><span class="merchant-specialty-option__mark">${selected ? icons.check : ''}</span><span class="merchant-specialty-option__copy"><strong>${option.label}</strong><small>${option.copy}</small></span></button>`;
  };

  const defaultView = () => `${topbar()}<div class="merchant-content">
    ${inlineNotice()}
    ${intro(state === 'resubmit' ? 'حدّث بيانات متجرك وأعد الإرسال.' : 'ابدأ مساحة متجرك بثقة.', 'نراجع بيانات المتجر والوثائق قبل التفعيل. بعد القبول تفتح مساحة التاجر، وتُحتسب العمولة على القطع المباعة عبر Spary.')}
    ${progress(1)}
    <section class="merchant-panel" aria-labelledby="merchant-details-title">
      <div class="merchant-panel__head"><div><h2 id="merchant-details-title">بيانات المتجر</h2><p class="merchant-panel__helper">ابدأ بالمعلومات التي سيعرفك بها الزبون.</p></div><span class="merchant-panel__meta">1 من 3</span></div>
      <div class="merchant-field"><label for="merchant-store-name">اسم المتجر</label><input id="merchant-store-name" type="text" value="${esc(draft.storeName)}" autocomplete="organization"></div>
      <fieldset class="merchant-field merchant-choice" role="radiogroup" aria-label="نوع المتجر"><legend>نوع المتجر</legend>${choice('store', 'متجر قطع', 'متجر مستقل')}${choice('agency', 'وكالة معتمدة', 'إثبات إضافي')}</fieldset>
      <div class="merchant-agency-note">${icons.shield}<span><b>${agency ? 'شارة الوكالة قيد التحقق' : 'تمييز الوكالة واضح'}</b><br>${agency ? 'أرفق إثبات الاعتماد في الخطوة التالية؛ لا تظهر الشارة قبل قبول الإدارة.' : 'إذا كان متجرك وكالة معتمدة، اخترها ليظهر طلب إثبات الاعتماد.'}</span></div>
      <div class="merchant-field"><label for="merchant-governorate">المحافظة</label><select id="merchant-governorate"><option${draft.governorate === 'عمّان' ? ' selected' : ''}>عمّان</option><option${draft.governorate === 'الزرقاء' ? ' selected' : ''}>الزرقاء</option><option${draft.governorate === 'إربد' ? ' selected' : ''}>إربد</option><option${draft.governorate === 'العقبة' ? ' selected' : ''}>العقبة</option></select></div>
      <div class="merchant-field"><label for="merchant-area">المنطقة والعنوان المختصر</label><input id="merchant-area" type="text" value="${esc(draft.area)}" autocomplete="street-address"></div>
      <fieldset class="merchant-field merchant-specialties" aria-describedby="merchant-specialties-hint"><legend>الاختصاص</legend><p id="merchant-specialties-hint" class="merchant-field__hint">اختَر مجالًا واحدًا أو أكثر؛ يمكنك الجمع بين القطع الكورية واليابانية مثلًا.</p><div class="merchant-specialties__grid" role="group" aria-label="اختصاص التاجر">${specialtyOptions.map(specialtyChoice).join('')}</div></fieldset>
    </section>
    <p class="merchant-footnote">الخطوة التالية: أضف السجل التجاري والهوية وصورة المحل. يمكنك حفظ المسودة والعودة لاحقًا.</p>
    <div class="merchant-actions"><span class="merchant-panel__meta">مسودة محفوظة على هذا الجهاز</span>${primary('حفظ ومتابعة', 'next-documents')}</div>
  </div>`;

  const documentRow = (key, label, hint) => `<div class="merchant-document-row${docs[key] ? ' merchant-document-row--done' : ''}"><span class="merchant-document-row__icon">${docs[key] ? icons.check : icons.file}</span><span class="merchant-document-row__copy"><b>${label}</b><span>${docs[key] ? 'تمت الإضافة — يمكنك استبدالها' : hint}</span></span><button class="merchant-document-row__action" type="button" data-action="upload" data-document="${key}">${docs[key] ? 'تبديل' : 'إضافة'}</button></div>`;
  const documentsView = () => `${topbar()}<div class="merchant-content">
    ${inlineNotice()}
    ${intro('وثّق متجرك بخطوات بسيطة.', 'نحتاج مستندات واضحة لمراجعة الصفة. تبقى وثائق القبول في مساحة خاصة ولا تظهر للزبون.', agency ? 'وكالة — إثبات الاعتماد مطلوب' : 'متجر قطع — مستندات أساسية')}
    ${progress(2)}
    <section class="merchant-panel" aria-labelledby="merchant-documents-title"><div class="merchant-panel__head"><div><h2 id="merchant-documents-title">المستندات المطلوبة</h2><p class="merchant-panel__helper">صورة واضحة أو PDF لكل مستند.</p></div><span class="merchant-panel__meta">${readyDocumentCount()} / ${requiredDocumentKeys().length}</span></div><div class="merchant-document-list">${documentRow('commercial', 'السجل التجاري', 'إثبات تسجيل المتجر')}${documentRow('identity', 'هوية صاحب الحساب', 'الوجه الأمامي واضحًا')}${documentRow('storefront', 'صورة المحل', 'واجهة المتجر أو اللوحة')}${agency ? documentRow('agency', 'إثبات اعتماد الوكالة', 'كتاب أو شهادة الاعتماد') : ''}</div>${agency ? '<p class="merchant-agency-proof">لتمييز المتجر كوكالة، يجب أن يطابق إثبات الاعتماد اسم الوكالة والبيانات المقدمة. الشارة لا تُفعّل تلقائيًا من الواجهة.</p>' : ''}</section>
    <p class="merchant-footnote">يمكنك متابعة الطلب بعد إضافة كل المستندات المطلوبة. لا نعلن القبول قبل قرار الإدارة.</p>
    <div class="merchant-actions">${secondary('العودة للبيانات', 'back-details')}${primary('مراجعة الطلب', 'to-review', !allRequiredDocumentsReady())}</div>
  </div>`;

  const reviewView = () => `${topbar()}<div class="merchant-content">
    ${inlineNotice()}
    ${intro('راجع طلبك قبل الإرسال.', 'تأكد من أن الاسم والمستندات يعودان إلى المتجر نفسه. بعد الإرسال تنتقل الحالة إلى قيد المراجعة.', agency ? 'وكالة — بانتظار قرار الإدارة' : 'متجر قطع — جاهز للمراجعة')}
    ${progress(3)}
    <section class="merchant-panel" aria-labelledby="merchant-review-title"><div class="merchant-panel__head"><div><h2 id="merchant-review-title">ملخص الطلب</h2><p class="merchant-panel__helper">يمكنك الرجوع لتعديل أي قسم.</p></div><span class="merchant-panel__meta">جاهز</span></div><div class="merchant-summary"><div class="merchant-summary__row"><span>اسم المتجر</span><b>${esc(draft.storeName)}</b></div><div class="merchant-summary__row"><span>النوع</span><b>${agency ? 'وكالة معتمدة — إثبات مرفق' : 'متجر قطع مستقل'}</b></div><div class="merchant-summary__row"><span>الاختصاص</span><b>${esc(specialtySummary())}</b></div><div class="merchant-summary__row"><span>الموقع</span><b>${esc(draft.governorate)} — ${esc(draft.area)}</b></div><div class="merchant-summary__row"><span>المستندات</span><b>${readyDocumentCount()} مستندات جاهزة</b></div></div><label class="merchant-terms"><input id="merchant-terms" type="checkbox" data-action="consent"${consent ? ' checked' : ''}><span>أوافق على <a href="../SH-03-legal/index.html">شروط صاحب المشروع</a> وأؤكد أن البيانات والمستندات تخص هذا المتجر.</span></label></section>
    <p class="merchant-footnote">تراجع الإدارة الطلب يدويًا. إذا رُفض، سيظهر السبب ويمكنك إعادة التقديم.</p>
    <div class="merchant-actions">${secondary('تعديل البيانات', 'back-details')}${primary('إرسال للمراجعة', 'submit', !consent)}</div>
  </div>`;

  const stateData = {
    pending: { tone: 'info', icon: 'clock', title: 'طلبك قيد المراجعة', copy: 'وصل الطلب إلى الإدارة مع مستنداته. ستبقى صفة التاجر غير مفعّلة حتى يصدر القرار.', meta: 'يمكنك العودة إلى حسابك ومتابعة حالة الطلب من هناك.', primary: 'العودة إلى حسابي', action: 'account', secondary: 'عرض الملخص', secondaryAction: 'review' },
    approved: { tone: 'good', icon: 'check', title: 'تم قبول صفة التاجر', copy: 'أصبح متجرك جاهزًا لمساحة التاجر. ستظهر شارة «وكالة» فقط إذا تم قبول إثبات الاعتماد.', meta: 'قبل النشر، راجع أهلية المتجر ونموذج العمولة على كل قطعة مباعة عبر Spary.', primary: 'عرض أهلية النشر', action: 'eligibility', secondary: 'العودة إلى حسابي', secondaryAction: 'account' },
    eligibility: { tone: 'info', icon: 'shield', title: 'أهلية متجرك واضحة', copy: 'يمكنك متابعة تجهيز متجرك ونشر القطع بعد تثبيت الأهلية من الإدارة. لا يغيّر هذا السطح صلاحياتك وحده.', meta: 'التاجر والمورد يعملان بعمولة على كل قطعة مباعة؛ تفاصيل النسبة والتسوية يثبتها الخادم والعقد التشغيلي.', primary: 'فتح مساحة التاجر', action: 'merchant', secondary: 'العودة إلى حسابي', secondaryAction: 'account' },
    'eligibility-review': { tone: 'warm', icon: 'clock', title: 'أهلية متجرك قيد المراجعة', copy: 'تراجع الإدارة بيانات النشاط وقواعد النشر قبل إتاحة القطع للزبائن. تبقى المسودة وصفة التاجر محفوظتين.', meta: 'لا تظهر القطع للعامة ولا تتغير الصلاحيات قبل قرار الإدارة.', primary: 'العودة إلى حسابي', action: 'account', secondary: 'عرض الملخص', secondaryAction: 'review' },
    upgrade: { tone: 'info', icon: 'shield', title: 'اختر باقة متجرك', copy: 'بعد قبول صفة التاجر تبدأ بالباقة المجانية دون مدة انتهاء. الباقة المميّزة اختيارية عندما تحتاج سعة ومزايا إضافية.', meta: 'الترقية تتم بتحويل بنكي يدوي ثم إرسال المرجع أو الإيصال للمراجعة.', primary: 'ابدأ بالباقة المجانية', action: 'merchant', secondary: 'تابع إلى تعليمات التحويل', secondaryAction: 'upgrade-payment', planOffer: 'premium' },
    'upgrade-payment': { tone: 'info', icon: 'file', title: 'حوّل قيمة الترقية يدويًا', copy: 'استخدم بيانات التحويل التالية، ثم أرسل رقم العملية أو صورة الإيصال. لا تتغير الباقة قبل تأكيد الإدارة.', meta: 'بيانات الحساب في هذه المعاينة توضيحية؛ التطبيق يعرض بيانات الحساب المعتمدة من الإدارة.', primary: 'أرسلت التحويل، أرسل الطلب', action: 'upgrade-submit', secondary: 'رجوع للباقة', secondaryAction: 'upgrade', planOffer: 'transfer' },
    'upgrade-review': { tone: 'warm', icon: 'clock', title: 'طلب ترقية الباقة قيد المراجعة', copy: 'أرسلنا طلبك وبيانات التحويل للمراجعة. تبقى الباقة المجانية فعّالة إلى أن تطابق الإدارة التحويل وتؤكد التفعيل.', meta: 'يمكنك فتح المتجر الآن ومتابعة نشاطك ضمن حدود الباقة المجانية.', primary: 'فتح مساحة التاجر', action: 'merchant', secondary: 'العودة إلى حسابي', secondaryAction: 'account', planOffer: 'pending' },
    'upgrade-approved': { tone: 'good', icon: 'check', title: 'تم تفعيل الباقة المميّزة', copy: 'تمت الموافقة على الترقية. ستظهر لك الآن مساحة التاجر بمزايا الباقة المميّزة ومدة الاشتراك.', meta: 'التجديد يدوي، وستظهر تنبيهات قبل انتهاء المدة.', primary: 'فتح مساحة التاجر', action: 'merchant-premium', secondary: 'العودة إلى حسابي', secondaryAction: 'account', planOffer: 'premium-active' },
    rejected: { tone: 'error', icon: 'alert', title: 'نحتاج تعديلًا قبل القبول', copy: 'لم تُقبل الوثيقة الحالية لأن صورة السجل التجاري غير واضحة. صحّح السبب وأعد التقديم.', meta: 'لا تُحذف بيانات المسودة، ويمكنك استبدال المستند المطلوب فقط.', primary: 'تعديل وإعادة التقديم', action: 'resubmit', secondary: 'العودة إلى حسابي', secondaryAction: 'account' },
    guest: { tone: 'warm', icon: 'lock', title: 'سجّل الدخول لطلب صفة تاجر', copy: 'الطلب مرتبط بحسابك ومتجرك. سجّل الدخول أولًا ثم أكمل البيانات والمستندات.', meta: 'لا نعرض أو نحفظ بيانات الطلب للضيف.', primary: 'تسجيل الدخول', action: 'login', secondary: 'العودة', secondaryAction: 'back' },
    error: { tone: 'error', icon: 'alert', title: 'تعذّر حفظ الخطوة', copy: 'حدث خلل مؤقت أثناء حفظ الطلب. بقيت المسودة المحلية متاحة، ويمكنك المحاولة مرة أخرى.', meta: 'لا نعرض الطلب كمُرسل قبل تأكيد الحفظ.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة للبيانات', secondaryAction: 'back-details', cached: true },
    offline: { tone: 'warm', icon: 'wifi', title: 'أنت غير متصل الآن', copy: 'تحقق من الإنترنت. نحافظ على سياق المسودة بدل إفراغ النموذج أو ادعاء نجاح الإرسال.', meta: 'عند عودة الاتصال يمكنك متابعة الرفع والإرسال بأمان.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة للبيانات', secondaryAction: 'back-details', cached: true },
    'save-error': { tone: 'error', icon: 'alert', title: 'لم تُحفظ الوثيقة', copy: 'تعذر حفظ المستند الحالي. جرّب ملفًا أوضح، أو أعد المحاولة بعد عودة الاتصال.', meta: 'المستندات الأخرى تبقى ضمن المسودة ولا نعلن الطلب كمكتمل.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة للمستندات', secondaryAction: 'back-documents', cached: true }
  };
  const statePanel = key => {
    const item = stateData[key] || stateData.pending;
    const cached = item.cached ? `<div class="merchant-recovery-context"><b>المسودة محفوظة محليًا</b><span>تظهر البيانات المؤكدة عند استئناف الطلب، ولا تُرسل تلقائيًا دون موافقتك.</span></div>` : '';
    const badge = key === 'approved' && agency ? `<span class="merchant-badge-preview">${icons.shield} وكالة موثّقة</span>` : '';
    const planOffer = item.planOffer === 'free' ? `<div class="merchant-plan-callout"><div><span>البداية الافتراضية</span><b>الباقة المجانية</b><small>بدون مدة انتهاء · حتى ٢٠ قطعة</small></div><button type="button" data-action="upgrade-offer">شوف الباقة المميّزة${icons.back}</button></div>` : item.planOffer === 'premium' ? `<div class="merchant-plan-callout merchant-plan-callout--premium"><div><span>ترقية اختيارية</span><b>الباقة المميّزة</b><small>حتى ٢٠٠ قطعة · عروض · ظهور مستمر حسب الاشتراك</small></div><span class="merchant-plan-callout__badge">اختيارية</span></div>` : item.planOffer === 'transfer' ? `<div class="merchant-plan-callout merchant-plan-callout--transfer"><div><span>تحويل بنكي يدوي</span><b>Spary Subscriptions</b><small dir="ltr">IBAN: JO00 SPAR 0000 0000 0000 0000</small><small>بعد التحويل أرسل المرجع أو الإيصال للمراجعة.</small></div></div>` : item.planOffer === 'pending' ? `<div class="merchant-plan-callout merchant-plan-callout--pending"><div><span>الباقة الحالية</span><b>المجانية — قيد طلب الترقية</b><small>تبقى فعّالة حتى قرار الإدارة</small></div><span class="merchant-plan-callout__badge">قيد المراجعة</span></div>` : item.planOffer === 'premium-active' ? `<div class="merchant-plan-callout merchant-plan-callout--premium"><div><span>الباقة الحالية</span><b>الباقة المميّزة</b><small>مفعّلة · التجديد يدوي</small></div><span class="merchant-plan-callout__badge">مفعّلة</span></div>` : '';
    const secondaryAction = item.secondaryAction === 'account' ? 'account' : item.secondaryAction;
    return `${topbar()}<div class="merchant-content"><section class="merchant-state-panel merchant-state-panel--${item.tone}" role="${item.tone === 'error' ? 'alert' : 'status'}" aria-labelledby="merchant-state-title"><span class="merchant-state-icon">${icons[item.icon]}</span><h2 id="merchant-state-title">${item.title}</h2><p>${item.copy}</p><p class="merchant-state-panel__meta">${item.meta}</p>${badge}${planOffer}${cached}<div class="merchant-state-panel__actions">${primary(item.primary, item.action, false, item.action === 'retry' ? 'retry' : '')}${item.secondary ? secondary(item.secondary, secondaryAction) : ''}</div></section></div>`;
  };
  const loadingView = () => `${topbar()}<div class="merchant-content"><section class="merchant-skeleton" aria-label="جارٍ تحميل طلب التاجر" aria-busy="true"><span class="merchant-skeleton__icon"></span><span class="merchant-skeleton__line"></span><span class="merchant-skeleton__line merchant-skeleton__line--short"></span><span class="merchant-skeleton__line"></span></section></div>`;

  const persistDraft = () => {
    const name = app.querySelector('#merchant-store-name')?.value;
    const governorate = app.querySelector('#merchant-governorate')?.value;
    const area = app.querySelector('#merchant-area')?.value;
    if (name != null) draft.storeName = name;
    if (governorate != null) draft.governorate = governorate;
    if (area != null) draft.area = area;
    draft.agency = agency;
    draft.docs = { ...docs };
    draft.consent = consent;
    try { window.localStorage.setItem(storageKey, JSON.stringify(draft)); } catch {}
  };

  const initialAnnouncements = {
    default: 'الخطوة الأولى: بيانات المتجر',
    resubmit: 'الخطوة الأولى: تعديل الطلب',
    documents: 'الخطوة الثانية: المستندات',
    review: 'الخطوة الثالثة: مراجعة الطلب',
    loading: 'جارٍ تحميل طلب التاجر',
    pending: 'طلبك قيد المراجعة',
    approved: 'تم قبول صفة التاجر',
    eligibility: 'أهلية النشر وقواعد العمولة',
    'eligibility-review': 'أهلية المتجر قيد المراجعة',
    upgrade: 'اختيار باقة المتجر',
    'upgrade-payment': 'تعليمات التحويل البنكي اليدوي',
    'upgrade-review': 'طلب ترقية الباقة قيد المراجعة',
    'upgrade-approved': 'تم تفعيل الباقة المميّزة',
    rejected: 'الطلب مرفوض ويحتاج تعديلًا',
    offline: 'أنت غير متصل الآن',
    error: 'تعذّر حفظ الخطوة',
    'save-error': 'لم تُحفظ الوثيقة',
    guest: 'تسجيل الدخول مطلوب'
  };

  const render = () => {
    persistDraft();
    const scrollTop = app.scrollTop;
    const active = app.contains(document.activeElement) ? document.activeElement : null;
    const focusAction = active?.dataset?.action;
    const focusDocument = active?.dataset?.document;
    const announcement = stateAnnouncement || initialAnnouncements[state] || '';
    let surface;
    if (state === 'default' || state === 'resubmit') surface = defaultView();
    else if (state === 'documents') surface = documentsView();
    else if (state === 'review') surface = reviewView();
    else if (state === 'loading') surface = loadingView();
    else surface = statePanel(state);
    let liveRegion = app.querySelector('#merchant-live');
    if (!liveRegion) {
      app.insertAdjacentHTML('afterbegin', '<div id="merchant-live" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>');
      liveRegion = app.querySelector('#merchant-live');
    }
    if (!app.querySelector('svg[width="0"][height="0"]')) app.insertAdjacentHTML('afterbegin', sprite);
    app.querySelector('.merchant-shell')?.remove();
    app.insertAdjacentHTML('beforeend', `<div class="merchant-shell">${surface}</div>`);
    liveRegion.textContent = announcement;
    app.scrollTop = scrollTop;
    if (focusAction) {
      let candidate = [...app.querySelectorAll('[data-action]')].find(node => node.dataset.action === focusAction && node.dataset.document === focusDocument && !node.disabled);
      if (!candidate) candidate = app.querySelector('.merchant-primary:not([disabled]), .merchant-state-panel [data-action]:not([disabled]), .merchant-topbar__back');
      candidate?.focus({ preventScroll: true });
    }
    stateAnnouncement = '';
  };

  const navigate = (route, fallback, result = null) => {
    const target = window.parent !== window ? window.parent : window;
    target.dispatchEvent(new CustomEvent('spary:navigate', { detail: { route, result } }));
    if (target === window) window.location.assign(fallback);
  };

  app.addEventListener('change', event => {
    if (event.target.matches('[data-action="consent"]')) {
      consent = event.target.checked;
      stateAnnouncement = consent ? 'تمت الموافقة على الشروط' : 'أزلت الموافقة على الشروط';
      render();
    }
  });
  app.addEventListener('input', event => {
    if (event.target.matches('#merchant-store-name, #merchant-governorate, #merchant-area')) persistDraft();
  });
  app.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target || target.disabled) return;
    const action = target.dataset.action;
    if (action === 'toggle-specialty') {
      const value = target.dataset.value;
      const next = new Set(draft.specialties);
      if (next.has(value)) {
        if (next.size === 1) {
          noticeText = 'اختَر اختصاصًا واحدًا على الأقل.';
          noticeTone = 'error';
          stateAnnouncement = 'يجب اختيار اختصاص واحد على الأقل';
          render();
          return;
        }
        next.delete(value);
      } else {
        next.add(value);
      }
      draft.specialties = specialtyOptions.filter(option => next.has(option.value)).map(option => option.value);
      noticeText = '';
      noticeTone = 'good';
      stateAnnouncement = 'تم تحديث الاختصاص';
      render();
      return;
    }
    if (action === 'agency-choice') { agency = target.dataset.value === 'agency'; if (!agency) docs.agency = false; noticeText = agency ? 'سيظهر إثبات اعتماد الوكالة ضمن المستندات المطلوبة.' : 'سيبقى الطلب بصفة متجر قطع مستقل.'; noticeTone = 'good'; stateAnnouncement = agency ? 'تم اختيار وكالة معتمدة' : 'تم اختيار متجر قطع مستقل'; render(); return; }
    if (action === 'next-documents') { state = 'documents'; resumeState = 'documents'; noticeText = ''; stateAnnouncement = 'الخطوة الثانية: المستندات'; render(); return; }
    if (action === 'upload') { const key = target.dataset.document; docs[key] = true; noticeText = 'تمت إضافة المستند للمعاينة ويمكن استبداله.'; noticeTone = 'good'; stateAnnouncement = 'تمت إضافة المستند'; render(); return; }
    if (action === 'to-review') { state = 'review'; noticeText = ''; stateAnnouncement = 'الخطوة الثالثة: مراجعة الطلب'; render(); return; }
    if (action === 'back-details') { state = 'default'; noticeText = ''; stateAnnouncement = 'بيانات المتجر'; render(); return; }
    if (action === 'back-documents') { state = 'documents'; noticeText = ''; stateAnnouncement = 'المستندات'; render(); return; }
    if (action === 'consent') return;
    if (action === 'submit') { state = 'pending'; noticeText = ''; stateAnnouncement = 'تم إرسال الطلب للمراجعة'; render(); return; }
    if (action === 'eligibility') { state = 'eligibility'; noticeText = ''; stateAnnouncement = 'أهلية النشر وقواعد العمولة'; render(); return; }
    if (action === 'resubmit') { state = 'resubmit'; noticeText = 'يمكنك تعديل الطلب وإعادة إرساله بعد معالجة سبب الرفض.'; noticeTone = 'error'; stateAnnouncement = 'إعادة تقديم الطلب'; render(); return; }
    if (action === 'retry') { state = resumeState; noticeText = 'عاد الاتصال؛ يمكنك متابعة الطلب.'; noticeTone = 'good'; stateAnnouncement = 'يمكنك متابعة الطلب'; render(); return; }
    if (action === 'review') { state = 'review'; noticeText = ''; stateAnnouncement = 'ملخص الطلب'; render(); return; }
    if (action === 'upgrade-offer') { state = 'upgrade'; noticeText = ''; stateAnnouncement = 'عرض الباقة المميّزة'; render(); return; }
    if (action === 'upgrade') { state = 'upgrade'; noticeText = ''; stateAnnouncement = 'خيارات الباقة'; render(); return; }
    if (action === 'upgrade-payment') { state = 'upgrade-payment'; noticeText = ''; stateAnnouncement = 'تعليمات التحويل البنكي اليدوي'; render(); return; }
    if (action === 'upgrade-submit') { state = 'upgrade-review'; noticeText = ''; stateAnnouncement = 'تم إرسال طلب الترقية وبيانات التحويل للمراجعة'; render(); return; }
    if (action === 'upgrade-request') { state = 'upgrade-payment'; noticeText = ''; stateAnnouncement = 'تعليمات التحويل البنكي اليدوي'; render(); return; }
    if (action === 'login') { navigate('/auth/phone', '../SH-02-auth/index.html', { returnTo: '/merchant/apply' }); return; }
    if (action === 'account') { navigate('/account', '../SH-05-account/index.html?state=logged'); return; }
    if (action === 'merchant') { navigate('/merchant', `../../index.html?screen=merchant-space&frame=1&plan=free&agency=${agency ? '1' : '0'}&v=20261109d`); return; }
    if (action === 'merchant-premium') { navigate('/merchant', `../../index.html?screen=merchant-space&frame=1&plan=premium&agency=${agency ? '1' : '0'}&v=20261109d`); return; }
    if (action === 'back') { if (params.get('from')) { window.history.back(); return; } navigate('/', '../index.html'); }
  });

  if (state === 'offline' || state === 'error' || state === 'save-error') resumeState = 'documents';
  render();
})();
