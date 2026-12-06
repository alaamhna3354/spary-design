(() => {
  const app = document.querySelector('#supplier-application-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  let state = params.get('state') || 'default';
  const storageKey = 'spary-supplier-application-draft';
  const specialtyOptions = [
    { value: 'korean', label: 'قطع كوري', copy: 'هيونداي، كيا وغيرها' },
    { value: 'japanese', label: 'قطع ياباني', copy: 'تويوتا، نيسان وغيرها' },
    { value: 'american', label: 'قطع أمريكي', copy: 'فورد، شيفروليه وغيرها' },
    { value: 'european', label: 'قطع أوروبي', copy: 'ألماني وأوروبي' },
    { value: 'hybrid', label: 'قطع هايبرد وكهرباء', copy: 'بطاريات وأنظمة كهربائية' }
  ];
  const seedDraft = {
    businessName: 'شركة الوصلة لقطع الغيار بالجملة',
    governorate: 'عمّان',
    area: 'ماركا الشمالية — شارع الجيش',
    specialties: ['korean', 'japanese'],
    docs: { commercial: false, identity: false, premises: false },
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
  let consent = Boolean(draft.consent) || state === 'review';
  let noticeText = state === 'resubmit' ? 'يمكنك تعديل الوثيقة المطلوبة ثم إعادة إرسال الطلب.' : '';
  let noticeTone = state === 'resubmit' ? 'error' : 'good';
  let announcement = '';
  const documentKeys = ['commercial', 'identity', 'premises'];
  const previewReady = state === 'review';
  const isReady = key => Boolean(draft.docs[key]) || previewReady;
  const readyCount = () => documentKeys.filter(isReady).length;
  const documentsReady = () => documentKeys.every(isReady);
  const selectedSpecialties = () => specialtyOptions.filter(option => draft.specialties.includes(option.value));
  const specialtySummary = () => selectedSpecialties().map(option => option.label).join(' و ') || 'لم يُحدّد بعد';
  const save = () => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ ...draft, consent }));
    } catch {}
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));

  const icons = {
    back: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-back"></use></svg>',
    box: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-box"></use></svg>',
    shield: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-shield"></use></svg>',
    file: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-file"></use></svg>',
    check: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-check"></use></svg>',
    alert: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-alert"></use></svg>',
    upload: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-upload"></use></svg>',
    lock: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-lock"></use></svg>',
    clock: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-clock"></use></svg>',
    retry: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-retry"></use></svg>',
    wifi: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-wifi"></use></svg>',
    user: '<svg class="merchant-icon" aria-hidden="true"><use href="#supplier-i-user"></use></svg>'
  };
  const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <symbol id="supplier-i-back" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
    <symbol id="supplier-i-box" viewBox="0 0 24 24"><path d="M4 8.5 12 4l8 4.5v8L12 21l-8-4.5v-8Z"/><path d="M4.5 8.7 12 13l7.5-4.3M12 13v8"/></symbol>
    <symbol id="supplier-i-shield" viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/></symbol>
    <symbol id="supplier-i-file" viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6zM14 3v5h5M9 13h6M9 17h5"/></symbol>
    <symbol id="supplier-i-check" viewBox="0 0 24 24"><path d="m5 12 4.2 4.2L19 6.5"/></symbol>
    <symbol id="supplier-i-alert" viewBox="0 0 24 24"><path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/></symbol>
    <symbol id="supplier-i-upload" viewBox="0 0 24 24"><path d="M12 16V4M8 8l4-4 4 4M5 14v5h14v-5"/></symbol>
    <symbol id="supplier-i-lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></symbol>
    <symbol id="supplier-i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
    <symbol id="supplier-i-retry" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 1 14.2 4.9L20 16M20 20v-4h-4"/></symbol>
    <symbol id="supplier-i-wifi" viewBox="0 0 24 24"><path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/></symbol>
    <symbol id="supplier-i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></symbol>
  </svg>`;

  const topbar = () => `<header class="merchant-topbar">
    <button class="merchant-icon-button merchant-topbar__back" type="button" data-action="back" aria-label="رجوع">${icons.back}</button>
    <h2 class="merchant-topbar__title">طلب صفة مورّد</h2>
    <span class="merchant-topbar__spacer" aria-hidden="true"></span>
  </header>`;
  const primary = (label, action, disabled = false, icon = '') => `<button class="merchant-primary" type="button" data-action="${action}"${disabled ? ' disabled' : ''}>${icon ? icons[icon] : ''}${label}</button>`;
  const secondary = (label, action) => `<button class="merchant-secondary" type="button" data-action="${action}">${label}</button>`;
  const notice = () => noticeText ? `<div class="merchant-inline-notice${noticeTone === 'error' ? ' merchant-inline-notice--error' : ''}" role="status">${noticeTone === 'error' ? icons.alert : icons.check}<span>${esc(noticeText)}</span></div>` : '';
  const intro = (heading, copy, tag) => `<section class="merchant-intro"><h1>${heading}</h1><p>${copy}</p><span class="merchant-intro__tag">${icons.box}${tag}</span></section>`;
  const progress = step => `<ol class="merchant-progress" aria-label="تقدم طلب صفة مورّد">
    ${['بيانات النشاط', 'المستندات', 'المراجعة'].map((label, index) => `<li${index + 1 === step ? ' aria-current="step"' : ''}><span class="merchant-progress__bar${index + 1 < step ? ' merchant-progress__bar--complete' : index + 1 === step ? ' merchant-progress__bar--active' : ''}"></span><span class="merchant-progress__label${index + 1 === step ? ' merchant-progress__label--active' : ''}">${label}</span></li>`).join('')}
  </ol>`;
  const wholesaleBoundary = () => `<aside class="merchant-agency-note supplier-wholesale-boundary" aria-label="حدود وصول المورد">
    ${icons.shield}<span><b>مخصّص للبيع للتجّار المقبولين فقط</b><br>لا تظهر بيانات المورد أو أسعاره للزبائن. التحقق من الوصول يتم من الخادم.</span>
  </aside>`;
  const specialtyChoice = option => {
    const selected = draft.specialties.includes(option.value);
    return `<button class="merchant-specialty-option${selected ? ' merchant-specialty-option--selected' : ''}" type="button" data-action="toggle-specialty" data-value="${option.value}" aria-pressed="${selected}"><span class="merchant-specialty-option__mark">${selected ? icons.check : ''}</span><span class="merchant-specialty-option__copy"><strong>${option.label}</strong><small>${option.copy}</small></span></button>`;
  };

  const defaultView = () => `${topbar()}<div class="merchant-content">
    ${notice()}
    ${intro(state === 'resubmit' ? 'صحّح الطلب وأعد إرساله.' : 'جهّز نشاط التوريد للتجّار.', 'نراجع بيانات المنشأة ووثائقها قبل تفعيل صفة المورد على حسابك، وتبقى معلوماتك مخصّصة للتجّار المقبولين فقط.', 'توريد جملة للتجّار')}
    ${wholesaleBoundary()}
    ${progress(1)}
    <section class="merchant-panel" aria-labelledby="supplier-details-title">
      <div class="merchant-panel__head"><div><h2 id="supplier-details-title">بيانات منشأة التوريد</h2><p class="merchant-panel__helper">هذه المعلومات تساعد الإدارة على مراجعة الطلب.</p></div><span class="merchant-panel__meta">1 من 3</span></div>
      <div class="merchant-field"><label for="supplier-business-name">اسم المنشأة أو المورد</label><input id="supplier-business-name" type="text" value="${esc(draft.businessName)}" autocomplete="organization"></div>
      <div class="merchant-field"><label for="supplier-governorate">المحافظة</label><select id="supplier-governorate"><option${draft.governorate === 'عمّان' ? ' selected' : ''}>عمّان</option><option${draft.governorate === 'الزرقاء' ? ' selected' : ''}>الزرقاء</option><option${draft.governorate === 'إربد' ? ' selected' : ''}>إربد</option><option${draft.governorate === 'العقبة' ? ' selected' : ''}>العقبة</option></select></div>
      <div class="merchant-field"><label for="supplier-area">منطقة وعنوان المقر المختصر</label><input id="supplier-area" type="text" value="${esc(draft.area)}" autocomplete="street-address"><span class="merchant-field__hint">لا يظهر عنوانك التفصيلي للزبائن.</span></div>
      <fieldset class="merchant-field merchant-specialties" aria-describedby="supplier-specialties-hint"><legend>الاختصاص</legend><p id="supplier-specialties-hint" class="merchant-field__hint">اختَر مجالًا واحدًا أو أكثر؛ يمكنك الجمع بين القطع الكورية واليابانية مثلًا.</p><div class="merchant-specialties__grid" role="group" aria-label="اختصاص المورد">${specialtyOptions.map(specialtyChoice).join('')}</div></fieldset>
    </section>
    <p class="merchant-footnote">يرتبط الطلب بحسابك الحالي. الخطوة التالية: أضف السجل التجاري والهوية وصورة المقر، ويمكنك العودة للمسودة لاحقًا.</p>
    <div class="merchant-actions"><span class="merchant-panel__meta supplier-draft-badge">مسودة محفوظة على هذا الجهاز</span>${primary('حفظ ومتابعة', 'next-documents')}</div>
  </div>`;

  const documentRow = (key, label, hint) => `<div class="merchant-document-row${isReady(key) ? ' merchant-document-row--done' : ''}"><span class="merchant-document-row__icon">${isReady(key) ? icons.check : icons.file}</span><span class="merchant-document-row__copy"><b>${label}</b><span>${isReady(key) ? 'تمت الإضافة — يمكنك استبدالها' : hint}</span></span><button class="merchant-document-row__action" type="button" data-action="upload" data-document="${key}">${isReady(key) ? 'تبديل' : 'إضافة'}</button></div>`;
  const documentsView = () => `${topbar()}<div class="merchant-content">
    ${notice()}
    ${intro('وثّق نشاط التوريد بخطوات واضحة.', 'نحتاج مستندات واضحة لمراجعة الصفة. تبقى الوثائق في مساحة خاصة ولا تظهر للتجّار أو الزبائن.', 'وثائق خاصة للمراجعة')}
    ${progress(2)}
    <section class="merchant-panel" aria-labelledby="supplier-documents-title"><div class="merchant-panel__head"><div><h2 id="supplier-documents-title">المستندات المطلوبة</h2><p class="merchant-panel__helper">صورة واضحة أو PDF لكل مستند.</p></div><span class="merchant-panel__meta">${readyCount()} / ${documentKeys.length}</span></div><div class="merchant-document-list">${documentRow('commercial', 'السجل التجاري', 'إثبات تسجيل المنشأة')}${documentRow('identity', 'هوية صاحب الحساب', 'الوجه الأمامي واضحًا')}${documentRow('premises', 'صورة المقر أو المحل', 'واجهة المقر أو المستودع')}</div></section>
    <p class="merchant-footnote">لا نفعّل الصفة قبل اكتمال الوثائق وقرار الإدارة. يمكنك استبدال أي مستند قبل الإرسال.</p>
    <div class="merchant-actions">${secondary('العودة للبيانات', 'back-details')}${primary('مراجعة الطلب', 'to-review', !documentsReady())}</div>
  </div>`;

  const reviewView = () => `${topbar()}<div class="merchant-content">
    ${notice()}
    ${intro('راجع طلبك قبل الإرسال.', 'بعد الإرسال تنتقل الحالة إلى قيد المراجعة؛ لا تتفعّل صفة المورد من هذه الواجهة.', 'جاهز للمراجعة')}
    ${progress(3)}
    <section class="merchant-panel" aria-labelledby="supplier-review-title"><div class="merchant-panel__head"><div><h2 id="supplier-review-title">ملخص الطلب</h2><p class="merchant-panel__helper">يمكنك الرجوع لتعديل أي قسم.</p></div><span class="merchant-panel__meta">جاهز</span></div><div class="merchant-summary"><div class="merchant-summary__row"><span>منشأة التوريد</span><b>${esc(draft.businessName)}</b></div><div class="merchant-summary__row"><span>الاختصاص</span><b>${esc(specialtySummary())}</b></div><div class="merchant-summary__row"><span>الموقع</span><b>${esc(draft.governorate)} — ${esc(draft.area)}</b></div><div class="merchant-summary__row"><span>المستندات</span><b>${readyCount()} مستندات جاهزة</b></div><div class="merchant-summary__row"><span>الوصول بعد القبول</span><b>للتجّار المقبولين فقط</b></div></div><label class="merchant-terms"><input id="supplier-terms" type="checkbox" data-action="consent"${consent ? ' checked' : ''}><span>أوافق على <a href="../SH-03-legal/index.html?from=supplier-application">شروط صاحب المشروع</a> وأؤكد أن البيانات والمستندات تخص نشاط التوريد.</span></label></section>
    <p class="merchant-footnote">تراجع الإدارة الطلب يدويًا. إذا رُفض، يظهر السبب وتبقى المسودة لتعديلها وإعادة التقديم.</p>
    <div class="merchant-actions">${secondary('تعديل البيانات', 'back-details')}${primary('إرسال للمراجعة', 'submit', !consent)}</div>
  </div>`;

  const statusData = {
    pending: { tone: 'warm', icon: 'clock', title: 'طلب المورد قيد المراجعة', copy: 'وصل الطلب إلى الإدارة مع وثائقه. تبقى صفة المورد غير مفعّلة حتى يصدر القرار.', meta: 'يمكنك العودة إلى حسابك، وسنظهر القرار ضمن الإشعارات والحساب.', primary: 'العودة إلى حسابي', action: 'account', secondary: 'عرض الملخص', secondaryAction: 'review' },
    approved: { tone: 'good', icon: 'check', title: 'تم قبول صفة مورّد', copy: 'أضيفت صفة المورد إلى حسابك. بياناتك وأسعارك ستكون متاحة للتجّار المقبولين فقط داخل مساحة المورد.', meta: 'إذا أردت البيع للزبائن، قدّم طلب صفة تاجر منفصلًا على الحساب نفسه.', primary: 'فتح مساحة المورد', action: 'supplier-space', secondary: 'العودة إلى حسابي', secondaryAction: 'account' },
    rejected: { tone: 'error', icon: 'alert', title: 'نحتاج تعديلًا قبل القبول', copy: 'تحتاج صورة المقر أو المحل إلى وضوح أكبر حتى يمكن مراجعة النشاط.', meta: 'لم نحذف مسودتك؛ استبدل المستند المطلوب ثم أعد تقديم الطلب.', primary: 'تعديل وإعادة التقديم', action: 'resubmit', secondary: 'العودة إلى حسابي', secondaryAction: 'account' },
    guest: { tone: 'warm', icon: 'lock', title: 'سجّل الدخول لطلب صفة مورّد', copy: 'يرتبط الطلب بحسابك وبيانات نشاطك. سجّل الدخول أولًا ثم أكمل التقديم.', meta: 'لا نعرض أو نحفظ بيانات طلب المورد للضيف.', primary: 'تسجيل الدخول', action: 'login', secondary: 'العودة', secondaryAction: 'back' },
    unauthorized: { tone: 'error', icon: 'lock', title: 'لا تملك صلاحية لعرض هذا الطلب', copy: 'بيانات المورد والوثائق محمية. افتح الحساب الذي بدأ منه الطلب أو ارجع إلى حسابك.', meta: 'الخادم هو مصدر قرار الوصول؛ إخفاء الواجهة وحده لا يكفي للحماية.', primary: 'العودة إلى حسابي', action: 'account', secondary: 'رجوع', secondaryAction: 'back' },
    error: { tone: 'error', icon: 'alert', title: 'تعذّر حفظ الخطوة', copy: 'حدث خلل مؤقت أثناء حفظ الطلب. بقيت المسودة المحلية متاحة ويمكنك المحاولة مرة أخرى.', meta: 'لا نعرض الطلب كمرسل قبل تأكيد الحفظ.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة للبيانات', secondaryAction: 'back-details', cached: true },
    offline: { tone: 'warm', icon: 'wifi', title: 'أنت غير متصل الآن', copy: 'تحقق من الإنترنت. نحافظ على سياق المسودة بدل إفراغ النموذج أو ادعاء نجاح الإرسال.', meta: 'عند عودة الاتصال يمكنك متابعة رفع المستندات والإرسال بأمان.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة للبيانات', secondaryAction: 'back-details', cached: true }
  };
  const stateView = data => `${topbar()}<div class="merchant-content"><section class="merchant-state-panel merchant-state-panel--${data.tone}" role="${data.tone === 'error' ? 'alert' : 'status'}" aria-labelledby="supplier-state-title"><span class="merchant-state-icon">${icons[data.icon]}</span><h2 id="supplier-state-title">${data.title}</h2><p>${data.copy}</p><p class="merchant-state-panel__meta">${data.meta}</p>${data.cached ? `<div class="merchant-recovery-context"><b>مسودة محفوظة</b><span>بيانات منشأة التوريد والمستندات تبقى في سياقك حتى تعود الخدمة.</span></div>` : ''}<div class="merchant-state-panel__actions">${primary(data.primary, data.action, false, data.icon)}${secondary(data.secondary, data.secondaryAction)}</div></section></div>`;
  const loadingView = () => `${topbar()}<div class="merchant-content"><div class="merchant-skeleton" aria-label="جارٍ تحميل طلب المورد" aria-busy="true"><span class="merchant-skeleton__icon"></span><span class="merchant-skeleton__line merchant-skeleton__line--short"></span><span class="merchant-skeleton__line"></span><span class="merchant-skeleton__line"></span><span class="merchant-skeleton__line merchant-skeleton__line--short"></span></div></div>`;

  function render() {
    let view = defaultView();
    if (state === 'documents') view = documentsView();
    else if (state === 'review') view = reviewView();
    else if (state === 'loading') view = loadingView();
    else if (statusData[state]) view = stateView(statusData[state]);
    app.innerHTML = `<div class="merchant-shell">${sprite}<p class="sr-only" aria-live="polite">${announcement}</p>${view}</div>`;
  }
  const navigate = (path, previewTarget, query = {}) => {
    const url = new URL(previewTarget, location.href);
    Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, value));
    if (window.parent !== window && params.get('from')) {
      window.parent.location.assign(new URL(previewTarget, window.parent.location.href));
      return;
    }
    window.location.assign(url.toString());
  };

  app.addEventListener('input', event => {
    if (event.target.id === 'supplier-business-name') draft.businessName = event.target.value;
    if (event.target.id === 'supplier-area') draft.area = event.target.value;
    if (event.target.id === 'supplier-terms') {
      consent = event.target.checked;
      save();
      render();
      return;
    }
    save();
  });
  app.addEventListener('change', event => {
    if (event.target.id === 'supplier-governorate') {
      draft.governorate = event.target.value;
      save();
    }
  });
  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    if (action === 'next-documents') {
      if (!draft.specialties.length) {
        noticeText = 'اختَر اختصاصًا واحدًا على الأقل قبل المتابعة.';
        noticeTone = 'error';
        announcement = 'يجب اختيار اختصاص واحد على الأقل';
        render();
        return;
      }
      save();
      state = 'documents';
      noticeText = '';
      announcement = 'خطوة المستندات';
      render();
      return;
    }
    if (action === 'back-details') {
      state = 'default';
      announcement = 'بيانات منشأة التوريد';
      render();
      return;
    }
    if (action === 'toggle-specialty') {
      const value = button.dataset.value;
      const next = new Set(draft.specialties);
      if (next.has(value)) {
        if (next.size === 1) {
          noticeText = 'اختَر اختصاصًا واحدًا على الأقل.';
          noticeTone = 'error';
          announcement = 'يجب اختيار اختصاص واحد على الأقل';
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
      save();
      announcement = 'تم تحديث الاختصاص';
      render();
      return;
    }
    if (action === 'upload') {
      draft.docs[button.dataset.document] = true;
      save();
      announcement = 'تمت إضافة المستند للمعاينة';
      render();
      return;
    }
    if (action === 'to-review') {
      state = 'review';
      announcement = 'راجع طلبك قبل الإرسال';
      render();
      return;
    }
    if (action === 'submit') {
      save();
      state = 'pending';
      announcement = 'تم إرسال طلب المورد للمراجعة';
      render();
      return;
    }
    if (action === 'resubmit') {
      state = 'resubmit';
      noticeText = 'يمكنك تعديل الوثيقة المطلوبة ثم إعادة إرسال الطلب.';
      noticeTone = 'error';
      announcement = 'إعادة تقديم طلب المورد';
      render();
      return;
    }
    if (action === 'retry') {
      state = 'documents';
      noticeText = 'عاد الاتصال؛ يمكنك متابعة الطلب.';
      noticeTone = 'good';
      announcement = 'يمكنك متابعة طلب المورد';
      render();
      return;
    }
    if (action === 'review') {
      state = 'review';
      announcement = 'ملخص طلب المورد';
      render();
      return;
    }
    if (action === 'login') {
      navigate('/auth/phone', '../SH-02-auth/index.html', { returnTo: '/supplier/apply' });
      return;
    }
    if (action === 'account') {
      navigate('/account', '../SH-05-account/index.html', { state: 'logged' });
      return;
    }
    if (action === 'merchant-application') {
      navigate('/merchant/apply', '../MER-01-merchant-application/index.html', { from: 'supplier-approved' });
      return;
    }
    if (action === 'supplier-space') {
      navigate('/supplier', '../SUP-02-supplier-space/index.html', { from: 'supplier-approved' });
      return;
    }
    if (action === 'back') {
      if (params.get('from')) {
        window.history.back();
        return;
      }
      navigate('/account', '../SH-05-account/index.html', { state: 'logged' });
    }
  });
  render();
})();
