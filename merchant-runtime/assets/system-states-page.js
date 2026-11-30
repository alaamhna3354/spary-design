(() => {
  const app = document.querySelector('#system-states-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const system = app.dataset.system === 'runtime' ? 'runtime' : 'permissions';
  let state = params.get('state') || 'default';
  let noticeText = '';
  let stateAnnouncement = '';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
  const icons = {
    back: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-back"></use></svg>',
    pin: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-pin"></use></svg>',
    bell: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-bell"></use></svg>',
    image: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-image"></use></svg>',
    shield: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-shield"></use></svg>',
    user: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-user"></use></svg>',
    lock: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-lock"></use></svg>',
    check: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-check"></use></svg>',
    alert: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-alert"></use></svg>',
    retry: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-retry"></use></svg>',
    wifi: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-wifi"></use></svg>',
    wrench: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-wrench"></use></svg>',
    inbox: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-inbox"></use></svg>',
    info: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-info"></use></svg>',
    chev: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-chev"></use></svg>'
  };
  const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <symbol id="system-i-back" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
    <symbol id="system-i-pin" viewBox="0 0 24 24"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></symbol>
    <symbol id="system-i-bell" viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></symbol>
    <symbol id="system-i-image" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 17 4.5-4 3.2 3 2.3-2 6 5"/></symbol>
    <symbol id="system-i-shield" viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/></symbol>
    <symbol id="system-i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></symbol>
    <symbol id="system-i-lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></symbol>
    <symbol id="system-i-check" viewBox="0 0 24 24"><path d="m5 12 4.2 4.2L19 6.5"/></symbol>
    <symbol id="system-i-alert" viewBox="0 0 24 24"><path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/></symbol>
    <symbol id="system-i-retry" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.2 4.9L20 16M20 20v-4h-4"/></symbol>
    <symbol id="system-i-wifi" viewBox="0 0 24 24"><path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/></symbol>
    <symbol id="system-i-wrench" viewBox="0 0 24 24"><path d="M14.5 6.5a4.5 4.5 0 0 0-5.8 5.8L4 17a2.1 2.1 0 1 0 3 3l4.7-4.7a4.5 4.5 0 0 0 5.8-5.8l-2.8 2.8-2.9-2.9z"/></symbol>
    <symbol id="system-i-inbox" viewBox="0 0 24 24"><path d="M4 5h16l2 10v4H2v-4z"/><path d="M3 15h5l1.5 2h5L16 15h5"/></symbol>
    <symbol id="system-i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 10v6M12 7h.01"/></symbol>
    <symbol id="system-i-chev" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></symbol>
  </svg>`;

  const title = system === 'runtime' ? 'حالات التشغيل' : 'الصلاحيات والخصوصية';
  const topbar = () => `<header class="system-topbar">
    <button class="system-icon-button system-topbar__back" type="button" data-action="back" aria-label="رجوع">${icons.back}</button>
    <h2 class="system-topbar__title">${title}</h2>
    <span class="system-topbar__spacer" aria-hidden="true"></span>
  </header>`;
  const primary = (label, action, disabled = false, icon = '') => `<button class="system-primary" type="button" data-action="${action}" ${disabled ? 'disabled' : ''}>${icon ? icons[icon] : ''}${label}</button>`;
  const secondary = (label, action) => `<button class="system-secondary" type="button" data-action="${action}">${label}</button>`;
  const inlineNotice = text => noticeText ? `<div class="system-inline-notice" role="status">${icons.check}<span>${esc(text)}</span></div>` : '';

  const permissionRows = [
    { state: 'location-denied', icon: 'pin', title: 'الموقع', copy: 'لترتيب الخدمات والعناوين القريبة.', status: 'اختياري' },
    { state: 'notifications-denied', icon: 'bell', title: 'الإشعارات', copy: 'لتحديثات الطلب والتنبيهات التي تفعّلها.', status: 'قابل للتغيير' },
    { state: 'media-denied', icon: 'image', title: 'الصور والكاميرا', copy: 'لرفع صور القطع أو مستندات القبول.', status: 'عند الحاجة' }
  ];
  const permissionState = {
    'location-denied': { tone: 'warm', icon: 'pin', title: 'الموقع غير مسموح', copy: 'لا تحتاج مشاركة موقعك حتى تكمل. اختر المحافظة والمنطقة يدويًا، ونستخدمهما بدل GPS.', meta: 'رفض الإذن لا يمنع حفظ العنوان أو متابعة التصفح.', primary: 'اختيار المنطقة يدويًا', action: 'resolve', secondary: 'إبقاء الموقع متوقفًا' },
    'notifications-denied': { tone: 'info', icon: 'bell', title: 'الإشعارات متوقفة', copy: 'يمكنك تفعيلها لاحقًا من إعدادات الجهاز. ستبقى الوظائف الأساسية متاحة دون إشعارات فورية.', meta: 'لا نعرض إذنًا مقبولًا قبل أن يوافق المستخدم فعليًا.', primary: 'المتابعة بدون إشعارات', action: 'resolve', secondary: 'العودة إلى الأذونات' },
    'media-denied': { tone: 'warm', icon: 'image', title: 'الوصول للصور غير مسموح', copy: 'يمكنك تعديل بياناتك أو متابعة الحقول النصية الآن، ثم السماح بالصور عند الحاجة الفعلية.', meta: 'لا نطلب الكاميرا أو الصور قبل إجراء يحتاجهما.', primary: 'المتابعة بدون صور', action: 'resolve', secondary: 'العودة إلى الأذونات' },
    unauthorized: { tone: 'error', icon: 'lock', title: 'هذه البيانات ليست ضمن صلاحيتك', copy: 'لن نعرض أي محتوى محمي. سجّل الدخول أو استخدم الصفة المصرّح لها للوصول.', meta: 'التحقق الحقيقي يتم على الخادم في كل طلب، وليس بإخفاء الواجهة فقط.', primary: 'تسجيل الدخول', action: 'login', secondary: 'العودة إلى الأذونات' },
    'role-unavailable': { tone: 'warm', icon: 'user', title: 'هذه المساحة تحتاج صفة مقبولة', copy: 'ابدأ كزبون، أو راجع حالة طلب صفة التاجر/المورّد من حسابك قبل محاولة فتح هذه المساحة.', meta: 'لا تتغير الصفة من الواجهة وحدها قبل قبول الإدارة.', primary: 'فتح حسابي', action: 'account', secondary: 'العودة إلى الأذونات' },
    'account-rejected': { tone: 'error', icon: 'alert', title: 'لم تُقبل الصفة بعد', copy: 'راجع سبب الرفض الذي أرسلته الإدارة، ثم أعد التقديم عندما تكتمل المستندات المطلوبة.', meta: 'تبقى بيانات الحساب محفوظة ضمن حدود الاحتفاظ المعتمدة، ولا تظهر الصفة كمفعّلة.', primary: 'العودة إلى حسابي', action: 'account', secondary: 'العودة إلى الأذونات' }
  };
  const permissionPanel = key => {
    const item = permissionState[key];
    return `${topbar()}<div class="system-content">
      ${inlineNotice(noticeText)}
      <section class="system-state-panel system-state-panel--${item.tone}" role="${item.tone === 'error' ? 'alert' : 'status'}" aria-labelledby="system-state-title">
        <span class="system-state-icon">${icons[item.icon]}</span>
        <h2 id="system-state-title">${item.title}</h2>
        <p>${item.copy}</p>
        <p class="system-state-panel__meta">${item.meta}</p>
        <div class="system-state-panel__actions">${primary(item.primary, item.action, false, item.action === 'login' ? 'user' : '')}${secondary(item.secondary, 'back-default')}</div>
      </section>
    </div>`;
  };
  const permissionsDefault = () => `${topbar()}<div class="system-content">
    ${inlineNotice(noticeText)}
    <section class="system-intro" aria-labelledby="permission-title"><h2 id="permission-title">أذونات واضحة، وبياناتك بحدود دورك.</h2><p>التصفح الأساسي لا يحتاج إذنًا. نطلب الوصول فقط عندما تضيفه لقيمة واضحة، ونترك لك البديل إذا رفضته.</p></section>
    <section class="system-permission-list" aria-label="أذونات Spary">${permissionRows.map(item => `<button class="system-permission-row" type="button" data-action="permission" data-state="${item.state}"><span class="system-permission-row__icon">${icons[item.icon]}</span><span class="system-permission-row__copy"><b>${item.title}</b><span>${item.copy}</span></span><span class="system-permission-row__status">${item.status}</span><span class="system-permission-row__chevron">${icons.chev}</span></button>`).join('')}</section>
    <aside class="system-privacy-note">${icons.shield}<span><b>الخصوصية افتراضية.</b> الزبون لا يرى بيانات المورّد، والتاجر لا يرى رقم الزبون أو عنوانه التفصيلي خارج تدفق التوصيل المصرّح.</span></aside>
  </div>`;

  const runtimeStates = {
    default: { tone: 'good', icon: 'check', title: 'كل شيء يعمل كما يجب', copy: 'المحتوى جاهز، ولا يوجد إجراء معلّق يحتاج انتباهك الآن.', meta: 'هذه هي الحالة الأساسية عندما تكتمل الاستجابة وتبقى البيانات قابلة للاستخدام.', primary: 'متابعة', action: 'back-home', secondary: '' },
    empty: { tone: 'quiet', icon: 'inbox', title: 'لا يوجد شيء هنا بعد', copy: 'لم تصل بيانات لهذا السياق حتى الآن. جرّب تغيير الفلتر أو عد إلى المكان الذي بدأت منه.', meta: 'الفراغ ليس خطأ؛ يجب أن يشرح السبب ويقترح الخطوة التالية.', primary: 'العودة للرئيسية', action: 'back-home', secondary: '' },
    error: { tone: 'error', icon: 'alert', title: 'صار خلل مؤقت', copy: 'لم نتمكن من إكمال العملية. حاول مرة ثانية، أو عد إلى الصفحة السابقة إذا استمر الخلل.', meta: 'لا نعرض نجاحًا قبل استجابة موثوقة، ولا نمسح مدخلاتك بسبب الخطأ.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة للرئيسية' },
    offline: { tone: 'warm', icon: 'wifi', title: 'أنت غير متصل الآن', copy: 'تحقق من الإنترنت وحاول مرة ثانية. نحافظ على السياق المحلي بدل عرض صفحة فارغة.', meta: 'عند توفر نسخة موثوقة، تبقى ظاهرة مع تنبيه الانقطاع.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة للرئيسية', cached: true },
    retrying: { tone: 'info', icon: 'retry', title: 'نحاول مرة ثانية', copy: 'لا تضغط الزر مرة أخرى. ننتظر نتيجة المحاولة الحالية ثم نحدّث الحالة بوضوح.', meta: 'التكرار الآمن يمنع إنشاء عمليات مكررة أو رسائل نجاح زائفة.', primary: 'جارٍ المحاولة…', action: 'retry', disabled: true, secondary: '' },
    maintenance: { tone: 'warm', icon: 'wrench', title: 'نرجع قريبًا', copy: 'الخدمة تحت صيانة مجدولة. بياناتك محفوظة، ويمكنك العودة لاحقًا دون تكرار الإجراء.', meta: 'يجب أن تكون الصيانة معلنة، مع إبقاء طريق رجوع واضح.', primary: 'العودة للرئيسية', action: 'back-home', secondary: '' },
    success: { tone: 'good', icon: 'check', title: 'تم الحفظ بنجاح', copy: 'اكتملت العملية، وهذه هي الخطوة التالية المقترحة بدل تركك أمام رسالة مؤقتة فقط.', meta: 'النجاح يؤكد النتيجة ويقود إلى الإجراء المفيد التالي.', primary: 'متابعة', action: 'back-home', secondary: '' },
    notice: { tone: 'info', icon: 'info', title: 'في تحديث جديد', copy: 'وصلت معلومة مهمة ويمكنك مراجعتها الآن، دون تعطيل بقية استخدامك للتطبيق.', meta: 'الإشعار المؤقت لا يحمل وحده خطأً أمنيًا أو نتيجة حرجة.', primary: 'فهمت', action: 'dismiss', secondary: '' },
    integration: { tone: 'error', icon: 'alert', title: 'الخدمة الخارجية لا تستجيب', copy: 'تعطّل مزوّد خارجي مؤقتًا. نحتفظ بالسياق ولا نغيّر حالة طلبك قبل تأكيد المصدر.', meta: 'الحالة غير المعروفة تُسجّل وتُرفع للجهة المسؤولة بدل تخمين نتيجة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة للرئيسية' }
  };
  const runtimePanel = key => {
    const item = runtimeStates[key] || runtimeStates.default;
    const cachedSlot = item.cached ? `<div class="system-cached-slot" aria-label="نسخة محفوظة أثناء الانقطاع"><span class="system-cached-slot__label">آخر نسخة موثوقة</span><span class="system-cached-slot__copy"><b>السياق المحلي محفوظ</b><span>تظهر البيانات المؤكدة هنا حتى يعود الاتصال.</span></span></div>` : '';
    return `${topbar()}<div class="system-content">
      ${inlineNotice(noticeText)}
      <section class="system-state-panel system-state-panel--${item.tone}" role="${item.tone === 'error' ? 'alert' : 'status'}" aria-labelledby="system-state-title" ${item.disabled ? 'aria-busy="true"' : ''}>
        <span class="system-state-icon">${icons[item.icon]}</span>
        <h2 id="system-state-title">${item.title}</h2>
        <p>${item.copy}</p>
        <p class="system-state-panel__meta">${item.meta}</p>
        ${cachedSlot}
        <div class="system-state-panel__actions">${primary(item.primary, item.action, item.disabled, item.action === 'retry' ? 'retry' : '')}${item.secondary ? secondary(item.secondary, item.secondary === 'العودة للرئيسية' ? 'back-home' : 'dismiss') : ''}</div>
      </section>
    </div>`;
  };
  const loadingView = () => `${topbar()}<div class="system-content"><section class="system-skeleton" aria-label="جارٍ التحميل" aria-busy="true"><span class="system-skeleton__icon"></span><span class="system-skeleton__line"></span><span class="system-skeleton__line system-skeleton__line--short"></span></section></div>`;
  const noticeView = () => `${topbar()}<div class="system-content">
    <div class="system-inline-notice system-inline-notice--info" role="status" aria-live="polite">
      ${icons.info}<span class="system-inline-notice__copy"><b>${runtimeStates.notice.title}</b><span>${runtimeStates.notice.copy}</span></span><button class="system-notice-dismiss" type="button" data-action="dismiss">فهمت</button>
    </div>
    <section class="system-notice-context" aria-labelledby="system-notice-context-title"><h2 id="system-notice-context-title">يمكنك المتابعة</h2><p>الإشعار لا يوقف بقية الاستخدام، ويمكنك إخفاؤه الآن أو مراجعته لاحقًا.</p></section>
  </div>`;

  const render = () => {
    const scrollTop = app.scrollTop;
    const active = app.contains(document.activeElement) ? document.activeElement : null;
    const focusAction = active?.dataset?.action;
    const focusState = active?.dataset?.state;
    const announcement = stateAnnouncement || (state === 'loading' ? 'جارٍ التحميل' : '');
    let surface;
    if (system === 'permissions') surface = state === 'default' || !permissionState[state] ? permissionsDefault() : permissionPanel(state);
    else if (state === 'loading') surface = loadingView();
    else if (state === 'notice') surface = noticeView();
    else surface = runtimePanel(state);
    let liveRegion = app.querySelector('#system-live');
    if (!liveRegion) {
      app.insertAdjacentHTML('afterbegin', '<div id="system-live" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>');
      liveRegion = app.querySelector('#system-live');
    }
    if (!app.querySelector('svg[width="0"][height="0"]')) app.insertAdjacentHTML('afterbegin', sprite);
    app.querySelector('.system-shell')?.remove();
    app.insertAdjacentHTML('beforeend', `<div class="system-shell">${surface}</div>`);
    liveRegion.textContent = announcement;
    app.scrollTop = scrollTop;
    if (focusAction) {
      let candidate = [...app.querySelectorAll('[data-action]')].find(node => node.dataset.action === focusAction && node.dataset.state === focusState && !node.disabled);
      if (!candidate) candidate = app.querySelector('.system-state-panel [data-action]:not([disabled]), .system-notice-context [data-action], .system-topbar__back');
      candidate?.focus({ preventScroll: true });
    }
    stateAnnouncement = '';
  };

  const navigate = (route, fallback, result = null) => {
    const target = window.parent !== window ? window.parent : window;
    target.dispatchEvent(new CustomEvent('spary:navigate', { detail: { route, result } }));
    if (target === window) window.location.assign(fallback);
  };

  app.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'permission') { state = target.dataset.state || 'default'; stateAnnouncement = permissionState[state]?.title || 'حالة الإذن'; noticeText = ''; render(); }
    if (action === 'back-default') { state = 'default'; stateAnnouncement = 'قائمة الأذونات'; noticeText = ''; render(); }
    if (action === 'resolve') { state = 'default'; stateAnnouncement = 'سنكمل بالطريقة اليدوية دون طلب هذا الإذن الآن.'; noticeText = 'سنكمل بالطريقة اليدوية دون طلب هذا الإذن الآن.'; render(); }
    if (action === 'login') navigate('/auth/phone', '../SH-02-auth/index.html', { returnTo: '/system/permissions' });
    if (action === 'account') navigate('/account', '../SH-05-account/index.html?state=logged');
    if (action === 'retry') { state = 'retrying'; stateAnnouncement = 'جارٍ إعادة المحاولة'; noticeText = ''; render(); window.setTimeout(() => { state = 'default'; stateAnnouncement = 'اكتملت إعادة المحاولة'; noticeText = 'رجعت الحالة الأساسية للمعاينة بعد نجاح إعادة المحاولة.'; render(); }, 650); }
    if (action === 'dismiss') { state = 'default'; stateAnnouncement = 'تم إخفاء الإشعار المؤقت.'; noticeText = ''; render(); }
    if (action === 'back-home') { if (params.get('from')) { window.history.back(); return; } navigate('/', '../../index.html'); }
    if (action === 'back') { if (params.get('from')) { window.history.back(); return; } navigate('/', '../index.html'); }
  });

  render();
})();
