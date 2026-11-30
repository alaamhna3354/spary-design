(() => {
  const app = document.querySelector('#provider-application-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const requestedState = params.get('state') || 'default';
  const validStates = ['default', 'submitted', 'active', 'loading', 'offline', 'error', 'guest'];
  let state = validStates.includes(requestedState) ? requestedState : 'default';
  let step = Math.min(3, Math.max(1, Number(params.get('step') || (params.get('service') ? 2 : params.get('review') ? 3 : 1))));
  let toast = '';
  let announcement = '';
  let toastTimer;

  const icon = (name, className = 'provider-icon') => {
    const paths = {
      back: '<path d="M9 5l7 7-7 7"/>',
      check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
      image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.3"/><path d="m4 17 4.7-4.5 3.4 3 2.3-2.1L20 18"/>',
      pin: '<path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z"/><circle cx="12" cy="10" r="2"/>',
      shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
      alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
      wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/>',
      lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      arrow: '<path d="M15 5l-7 7 7 7"/>',
      draft: '<path d="m4 16 8.8-8.8 4 4L8 20H4v-4Z"/><path d="m14.5 6.5 1.4-1.4a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8l-1.1 1.1"/>',
      phone: '<path d="M6.5 3.5 9 3l2 4-2 1.6c1 2.1 2.3 3.4 4.4 4.4L15 11l4 2 .5 2.5c.2 1.1-.5 2.2-1.6 2.6-1.4.5-3.1-.1-4.7-1.1a16.2 16.2 0 0 1-6.2-6.2C6 9.2 5.4 7.5 5.9 6.1c.4-1.1 1.5-1.8 2.6-1.6"/>'
    };
    return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.info}</svg>`;
  };

  const lockup = typeof LOCKUP === 'string' ? LOCKUP : '<img src="../../assets/brand/spary-lockup.svg" alt="Spary — The connection">';

  const topbar = () => `<header class="provider-topbar">
    <button class="provider-icon-button provider-topbar__back" type="button" data-action="back" aria-label="رجوع">${icon('back')}</button>
    <h1 class="provider-topbar__title">طلب صفة مزوّد خدمة</h1>
    <span class="provider-topbar__spacer" aria-hidden="true"></span>
  </header>`;

  const progress = () => {
    const labels = ['بيانات النشاط', 'الخدمة والموقع', 'المراجعة'];
    return `<ol class="provider-progress" aria-label="خطوات طلب صفة مزود خدمة">
      ${labels.map((label, index) => {
        const n = index + 1;
        const complete = n < step;
        const active = n === step;
        return `<li><button type="button" data-step="${n}" aria-current="${active ? 'step' : 'false'}"><span class="provider-progress__bar provider-progress__bar--${complete ? 'complete' : active ? 'active' : 'idle'}"></span><span class="provider-progress__label${active ? ' provider-progress__label--active' : ''}">${label}</span></button></li>`;
      }).join('')}
    </ol>`;
  };

  const formStep = () => {
    if (step === 2) return `<section class="provider-panel" aria-labelledby="provider-service-title">
      <div class="provider-panel__head"><div><h2 id="provider-service-title">حدد الخدمة التي تقدمها</h2><p class="provider-panel__helper">سيستخدم الزبون هذه المعلومات ليجدك ضمن دليل الخدمات.</p></div><span class="provider-panel__meta">2 من 3</span></div>
      <div class="provider-field"><label for="provider-service">نوع الخدمة</label><select id="provider-service"><option>كهربائي سيارات</option><option>بطاريات وتشغيل على الطريق</option><option>كراج ميكانيك</option><option>ونش وسحب سيارات</option><option>بنشر وإطارات وبلانص</option><option>تكييف سيارات</option></select><span class="provider-field__hint">القائمة تُدار من الإدارة ويمكن أن تتوسع لاحقًا.</span></div>
      <div class="provider-field"><label for="provider-governorate">المحافظة</label><select id="provider-governorate"><option>عمّان</option><option>الزرقاء</option><option>إربد</option><option>البلقاء</option><option>العقبة</option></select></div>
      <div class="provider-field"><label>الموقع</label><button class="provider-location" type="button" data-action="location"><span class="provider-location__icon">${icon('pin')}</span><span class="provider-location__copy"><b>موقع الورشة أو نقطة الخدمة</b><span>لم يتم تحديد موقع دقيق بعد</span></span><span class="provider-location__arrow">${icon('arrow')}</span></button></div>
      <aside class="provider-note"><span>${icon('info')}</span><span><b>ليش الموقع مهم؟</b><br>يساعدنا نرتّب الخدمات حسب المحافظة والقرب عندما يشارك الزبون موقعه.</span></aside>
      <div class="provider-actions"><button class="provider-secondary" type="button" data-action="previous">السابق</button><button class="provider-primary" type="button" data-action="next">متابعة ${icon('arrow')}</button></div>
    </section>`;

    if (step === 3) return `<section class="provider-panel" aria-labelledby="provider-review-title">
      <div class="provider-panel__head"><div><h2 id="provider-review-title">راجع معلوماتك قبل الحفظ</h2><p class="provider-panel__helper">هذه البيانات ستظهر في بطاقة مزود الخدمة بعد تفعيل الظهور.</p></div><span class="provider-panel__meta">3 من 3</span></div>
      <div class="provider-summary"><div class="provider-summary__row"><span>اسم المزود</span><b>ورشة الأمان لخدمات السيارات</b></div><div class="provider-summary__row"><span>الخدمة</span><b>كهربائي سيارات</b></div><div class="provider-summary__row"><span>الموقع</span><b>عمّان · شارع الجامعة</b></div><div class="provider-summary__row"><span>التواصل</span><b>واتساب حسابك</b></div></div>
      <aside class="provider-note provider-note--warm"><span>${icon('shield')}</span><span><b>الظهور مرتبط بالاشتراك</b><br>الإعلان يبقى محفوظًا، ويظهر للزبائن أثناء الاشتراك الفعّال والمهلة المعتمدة بعد الانتهاء.</span></aside>
      <div class="provider-actions"><button class="provider-secondary" type="button" data-action="previous">تعديل</button><button class="provider-primary" type="button" data-action="submit">حفظ صفة المزود ${icon('check')}</button></div>
    </section>`;

    return `<section class="provider-panel provider-panel--form" aria-labelledby="provider-details-title">
      <div class="provider-panel__head"><div><h2 id="provider-details-title">عرّف نشاطك</h2><p class="provider-panel__helper">ما منحتاج أوراق. نحتاج صورة واضحة ومعلومات تساعد الزبون يثق بالخدمة.</p></div><span class="provider-panel__meta">1 / 3</span></div>
      <div class="provider-field"><label for="provider-name">اسم المزود أو الورشة</label><input id="provider-name" type="text" value="ورشة الأمان لخدمات السيارات" autocomplete="organization"></div>
      <div class="provider-field"><label>صورة المحل أو الخدمة</label><div class="provider-media"><span class="provider-media__image"><img src="../../assets/roadside-garage-bg.webp" alt="" loading="lazy"></span><span class="provider-media__copy"><b>صورة جاهزة للمعاينة</b><span>يمكن استبدالها بصورة حقيقية عند التنفيذ.</span></span><button class="provider-media__button" type="button" data-action="media">تبديل</button></div></div>
      <div class="provider-field"><label for="provider-about">معلومات عنك</label><textarea id="provider-about" placeholder="مثال: صيانة كهرباء سيارات وخدمة بطاريات على الطريق">خدمة كهرباء سيارات وبطاريات داخل عمّان، مع إمكانية الوصول إلى موقع الزبون.</textarea><span class="provider-field__hint">اكتبها بلغة بسيطة؛ هذا النص يظهر في بطاقة المزود.</span></div>
      <aside class="provider-note"><span>${icon('info')}</span><span><b>صفة واحدة، حساب واحد</b><br>ستبقى صفة الزبون موجودة، ويمكنك التبديل بينها وبين مساحة مزود الخدمة لاحقًا.</span></aside>
      <div class="provider-actions"><button class="provider-secondary" type="button" data-action="save">حفظ مسودة</button><button class="provider-primary" type="button" data-action="next">متابعة ${icon('arrow')}</button></div>
    </section>`;
  };

  const runtimePanel = data => `<main class="provider-content"><section class="provider-state-panel provider-state-panel--${data.tone}" role="${data.tone === 'error' ? 'alert' : 'status'}" aria-labelledby="provider-state-title"><span class="provider-state-icon">${icon(data.icon)}</span><h2 id="provider-state-title">${data.title}</h2><p>${data.copy}</p><p class="provider-state-panel__meta">${data.meta}</p><div class="provider-state-panel__actions"><button class="provider-primary" type="button" data-action="${data.action}">${data.primary}</button><button class="provider-secondary" type="button" data-action="${data.secondaryAction}">${data.secondary}</button></div></section></main>`;

  const content = () => `<main class="provider-content">
    <div class="provider-intro"><h2>ابدأ حضورك كمزوّد خدمة.</h2><p>عرّف نشاطك، اختر خدمتك وموقعك، ثم احفظ الصفة. بعد ذلك يمكنك إنشاء إعلان وظهوره للزبائن ضمن الاشتراك الفعّال.</p><span class="provider-intro__tag">${icon('shield')} بلا أوراق مطلوبة</span></div>
    ${progress()}
    ${formStep()}
  </main>`;

  const render = () => {
    const stateData = {
      submitted: { tone: 'good', icon: 'check', title: 'تم حفظ صفة مزوّد الخدمة', copy: 'أصبح ملفك جاهزًا لإضافة أول إعلان. يبقى الإعلان محفوظًا ولا يظهر للزبائن قبل تفعيل الاشتراك.', meta: 'الصفة تضاف إلى حسابك نفسه؛ لا تحتاج إلى حساب جديد.', primary: 'إنشاء أول إعلان', action: 'listing', secondary: 'العودة لحسابي', secondaryAction: 'account' },
      active: { tone: 'good', icon: 'check', title: 'مساحة مزوّد الخدمة جاهزة', copy: 'يمكنك الآن إدارة إعلاناتك واختيار ما تريد أن يظهر للزبائن ضمن اشتراكك الفعّال.', meta: 'تستطيع العودة إلى تجربة الزبون من دون إنشاء حساب ثانٍ.', primary: 'فتح مساحة المزود', action: 'space', secondary: 'معاينة الخدمات', secondaryAction: 'directory' },
      offline: { tone: 'warm', icon: 'wifi', title: 'أنت غير متصل الآن', copy: 'لم نرسل الطلب. بقيت المسودة على هذه المعاينة ويمكنك المحاولة بعد عودة الاتصال.', meta: 'لا نعرض نجاحًا قبل تأكيد الحفظ من المصدر.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'حفظ المسودة', secondaryAction: 'save' },
      error: { tone: 'error', icon: 'alert', title: 'تعذّر حفظ بياناتك', copy: 'حدث خلل مؤقت ولم نرسل الطلب. راجع الاتصال وحاول مرة ثانية.', meta: 'المسودة الحالية لا تُحذف بسبب الخطأ.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة لحسابي', secondaryAction: 'account' },
      guest: { tone: 'info', icon: 'lock', title: 'سجّل دخولك أولًا', copy: 'طلب صفة مزود خدمة يضاف إلى حسابك الحالي، لذلك نحتاج رقم هاتفك قبل حفظ البيانات.', meta: 'لن نطلب أوراقًا؛ تسجيل الدخول هو بوابة الحساب فقط.', primary: 'تسجيل الدخول', action: 'login', secondary: 'العودة للرئيسية', secondaryAction: 'home' }
    };

    if (state === 'loading') {
      app.innerHTML = `<div class="provider-shell"><header class="provider-topbar"><span></span><h1 class="provider-topbar__title">طلب صفة مزوّد خدمة</h1><span></span></header><main class="provider-skeleton" aria-busy="true" aria-label="جارٍ تحميل الطلب"><span class="provider-skeleton__line provider-skeleton__line--short"></span><span class="provider-skeleton__line"></span><span class="provider-skeleton__hero"></span><span class="provider-skeleton__row"></span><span class="provider-skeleton__row"></span></main></div>`;
      return;
    }
    if (stateData[state]) {
      app.innerHTML = `<div class="provider-shell provider-shell--child">${topbar()}${runtimePanel(stateData[state])}<p class="provider-sr-only" aria-live="polite">${announcement}</p>${toast ? `<div class="provider-toast" role="status">${icon('check')}<span>${toast}</span></div>` : ''}</div>`;
      return;
    }
    app.innerHTML = `<div class="provider-shell provider-shell--child">${topbar()}${content()}<p class="provider-sr-only" aria-live="polite">${announcement}</p>${toast ? `<div class="provider-toast" role="status">${icon('check')}<span>${toast}</span></div>` : ''}</div>`;
  };

  const route = path => window.location.assign(new URL(path, location.href).toString());
  const say = message => { toast = message; announcement = message; clearTimeout(toastTimer); render(); toastTimer = window.setTimeout(() => { toast = ''; render(); }, 3600); };

  app.addEventListener('click', event => {
    const stepButton = event.target.closest('[data-step]');
    if (stepButton) { step = Number(stepButton.dataset.step); state = 'default'; render(); return; }
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'next') { step = Math.min(3, step + 1); announcement = `الخطوة ${step} من 3`; render(); return; }
    if (action === 'previous') { step = Math.max(1, step - 1); render(); return; }
    if (action === 'submit') { state = 'submitted'; announcement = 'تم حفظ بيانات مزود الخدمة'; render(); return; }
    if (action === 'save') { say('حُفظت المسودة على هذه المعاينة.'); return; }
    if (action === 'media') { say('يمكن تبديل الصورة عند ربط رفع الملفات.'); return; }
    if (action === 'location') { say('اختيار الموقع سيحفظ موقع الورشة على الخريطة.'); return; }
    if (action === 'retry') { state = 'loading'; render(); window.setTimeout(() => { state = 'default'; announcement = 'عاد الاتصال؛ يمكنك متابعة الطلب'; render(); }, 650); return; }
    if (action === 'listing') { route('../PRO-03-provider-listing/index.html?mode=new'); return; }
    if (action === 'space') { route('../PRO-02-provider-space/index.html'); return; }
    if (action === 'directory') { route('../CUS-12-services/index.html'); return; }
    if (action === 'login') { route('../SH-02-auth/index.html'); return; }
    if (action === 'account') { route('../SH-05-account/index.html?state=logged'); return; }
    if (action === 'home') { route('../../index.html'); return; }
    if (action === 'back') { if (params.get('from')) { window.history.back(); } else { route('../SH-05-account/index.html?state=logged'); } }
  });

  render();
})();
