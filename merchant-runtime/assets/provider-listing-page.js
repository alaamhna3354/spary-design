(() => {
  const app = document.querySelector('#provider-listing-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') === 'edit' ? 'edit' : 'new';
  const requestedState = params.get('state') || 'default';
  const validStates = ['default', 'preview', 'validation', 'saved', 'published', 'loading', 'offline', 'error', 'expired', 'unauthorized'];
  let state = validStates.includes(requestedState) ? requestedState : 'default';
  let toast = '';
  let announcement = '';
  let toastTimer;

  const icon = (name, className = 'provider-icon') => {
    const paths = {
      back: '<path d="M9 5l7 7-7 7"/>',
      check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
      image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.3"/><path d="m4 17 4.7-4.5 3.4 3 2.3-2.1L20 18"/>',
      pin: '<path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z"/><circle cx="12" cy="10" r="2"/>',
      service: '<path d="m14.8 6.2 3-3 3 3-3 3M13 8l-7.8 7.8a2.1 2.1 0 0 0 3 3L16 11"/><path d="M5 5h4M5 9h2M19 17h-4"/>',
      arrow: '<path d="M15 5l-7 7 7 7"/>',
      phone: '<path d="M6.5 3.5 9 3l2 4-2 1.6c1 2.1 2.3 3.4 4.4 4.4L15 11l4 2 .5 2.5c.2 1.1-.5 2.2-1.6 2.6-1.4.5-3.1-.1-4.7-1.1a16.2 16.2 0 0 1-6.2-6.2C6 9.2 5.4 7.5 5.9 6.1c.4-1.1 1.5-1.8 2.6-1.6"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
      alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
      wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/>',
      lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      draft: '<path d="m4 16 8.8-8.8 4 4L8 20H4v-4Z"/><path d="m14.5 6.5 1.4-1.4a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8l-1.1 1.1"/>',
      eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>',
      whatsapp: '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.3L3.5 20l1.2-4.1A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M8.2 8.7c.2-.4.4-.5.8-.5h.6c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.5.7c.6 1.1 1.4 1.8 2.6 2.4l.6-.6c.2-.2.4-.2.7-.1l1.5.7c.3.1.4.3.3.6-.2.8-.7 1.2-1.4 1.2-2.1 0-5.7-3.2-6.5-5.5-.2-.6-.2-1 .2-1.5Z"/>'
    };
    return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.info}</svg>`;
  };

  const topbar = () => `<header class="provider-topbar"><button class="provider-icon-button provider-topbar__back" type="button" data-action="back" aria-label="رجوع">${icon('back')}</button><h1 class="provider-topbar__title">${mode === 'edit' ? 'تعديل إعلان الخدمة' : 'إعلان خدمة جديد'}</h1><span class="provider-topbar__spacer" aria-hidden="true"></span></header>`;

  const preview = () => `<section class="provider-preview" aria-labelledby="provider-preview-title"><div class="provider-preview__heading"><h2 id="provider-preview-title">كيف سيظهر للزبون</h2><span>مطابقة لدليل الخدمات</span></div><article class="provider-customer-card"><button type="button" class="provider-customer-card__open" data-action="details" aria-label="معاينة إعلان ورشة الأمان لخدمات السيارات"><span class="provider-customer-card__image"><img src="../../assets/roadside-garage-bg.webp" alt="" loading="lazy"><i class="provider-customer-card__badge">${icon('service')}</i></span><span class="provider-customer-card__body"><span class="provider-customer-card__type" data-preview-type>كهربائي سيارات</span><b class="provider-customer-card__name">ورشة الأمان لخدمات السيارات</b><span class="provider-customer-card__copy" data-preview-copy>خدمة كهرباء سيارات وبطاريات داخل عمّان، مع إمكانية الوصول إلى موقع الزبون.</span><span class="provider-customer-card__meta">${icon('pin')} عمّان · شارع الجامعة</span></span></button><div class="provider-customer-card__actions"><button type="button" class="provider-customer-card__call" data-action="call">${icon('phone')} اتصال</button><button type="button" class="provider-customer-card__whatsapp" data-action="whatsapp">${icon('whatsapp')} واتساب</button><button type="button" class="provider-customer-card__location" data-action="location">${icon('pin')} الموقع</button></div></article><p class="provider-field__hint">التواصل يتم خارج التطبيق؛ لا يوجد حجز أو دفع للخدمة داخل Spary.</p></section>`;

  const form = () => `<main class="provider-content">
    <div class="provider-intro"><h2>${mode === 'edit' ? 'حدّث الإعلان بدون إعادة بناء صفحتك.' : 'عرّف الزبون بخدمتك خلال دقيقة.'}</h2><p>اختر النوع والموقع، أضف معلومات واضحة، ثم راجع البطاقة قبل النشر.</p></div>
    ${state === 'saved' ? `<aside class="provider-note"><span>${icon('check')}</span><span><b>المسودة محفوظة.</b><br>يمكنك متابعة التعديل أو الرجوع إلى مساحة المزود دون فقدان السياق.</span></aside>` : ''}
    <section class="provider-panel provider-panel--form" aria-labelledby="provider-editor-title">
      <div class="provider-panel__head"><div><h2 id="provider-editor-title">معلومات الإعلان</h2><p class="provider-panel__helper">الحقول التي يحتاجها دليل الخدمات لعرض مزودك.</p></div><span class="provider-panel__meta">${mode === 'edit' ? 'تعديل' : 'مسودة'}</span></div>
      <div class="provider-field"><label>صورة الإعلان</label><div class="provider-media"><span class="provider-media__image"><img src="../../assets/roadside-garage-bg.webp" alt="" loading="lazy"></span><span class="provider-media__copy"><b>صورة الورشة أو الخدمة</b><span>استخدم صورة واضحة بدل صورة عامة عند التنفيذ.</span></span><button class="provider-media__button" type="button" data-action="media">تبديل</button></div></div>
      <div class="provider-field${state === 'validation' ? ' provider-field--error' : ''}"><label for="listing-type">نوع الخدمة</label><select id="listing-type"><option>كهربائي سيارات</option><option>بطاريات وتشغيل على الطريق</option><option>كراج ميكانيك</option><option>ونش وسحب سيارات</option><option>بنشر وإطارات وبلانص</option><option>تكييف سيارات</option></select><span class="provider-field__hint">${state === 'validation' ? 'اختر نوع الخدمة قبل النشر.' : 'الأنواع تأتي من قائمة تديرها الإدارة.'}</span></div>
      <div class="provider-field"><label for="listing-area">المنطقة</label><select id="listing-area"><option>عمّان · شارع الجامعة</option><option>عمّان · الجبيهة</option><option>الزرقاء · وسط البلد</option><option>إربد · الحي الشرقي</option></select></div>
      <div class="provider-field"><label>الموقع على الخريطة</label><button class="provider-location" type="button" data-action="location"><span class="provider-location__icon">${icon('pin')}</span><span class="provider-location__copy"><b>موقع الورشة أو نقطة الخدمة</b><span>عمّان · شارع الجامعة · الموقع محفوظ للمعاينة</span></span><span class="provider-location__arrow">${icon('arrow')}</span></button></div>
      <div class="provider-field"><label for="listing-info">معلومات مختصرة</label><textarea id="listing-info">خدمة كهرباء سيارات وبطاريات داخل عمّان، مع إمكانية الوصول إلى موقع الزبون.</textarea></div>
      <div class="provider-field"><label for="listing-note">نص إضافي</label><textarea id="listing-note" placeholder="أوقات العمل أو تفاصيل تساعد الزبون…">نفحص العطل ونوضح الخطوة التالية قبل بدء العمل.</textarea><span class="provider-field__hint">لا تضع وعودًا أو أسعارًا غير معتمدة؛ هذا نص تعريفي فقط.</span></div>
      <aside class="provider-note"><span>${icon('info')}</span><span><b>الإعلان ليس طلب خدمة</b><br>سيظهر للزبون مع زر واتساب واتصال، والاتفاق يتم مباشرة مع المزود.</span></aside>
    </section>
    ${preview()}
    <div class="provider-actions"><button class="provider-secondary" type="button" data-action="save">حفظ كمسودة</button><button class="provider-primary" type="button" data-action="${state === 'preview' ? 'publish' : 'preview'}">${state === 'preview' ? 'نشر الإعلان' : 'معاينة الإعلان'} ${icon(state === 'preview' ? 'check' : 'eye')}</button></div>
  </main>`;

  const runtime = data => `<main class="provider-content"><section class="provider-state-panel provider-state-panel--${data.tone}"><span class="provider-state-icon">${icon(data.icon)}</span><h2>${data.title}</h2><p>${data.copy}</p><p class="provider-state-panel__meta">${data.meta}</p><div class="provider-state-panel__actions"><button class="provider-primary" type="button" data-action="${data.action}">${data.primary}</button><button class="provider-secondary" type="button" data-action="${data.secondaryAction}">${data.secondary}</button></div></section></main>`;

  const render = () => {
    if (state === 'loading') {
      app.innerHTML = `<div class="provider-shell provider-shell--child">${topbar()}<div class="provider-skeleton" aria-busy="true" aria-label="جارٍ تحميل محرر الإعلان"><span class="provider-skeleton__line provider-skeleton__line--short"></span><span class="provider-skeleton__line"></span><span class="provider-skeleton__row"></span><span class="provider-skeleton__row"></span></div></div>`;
      return;
    }
    const states = {
      offline: { tone: 'warm', icon: 'wifi', title: 'أنت غير متصل الآن', copy: 'لا نؤكد حفظ الإعلان أو نشره دون اتصال. بقيت البيانات في سياق المعاينة.', meta: 'أعد المحاولة عند عودة الشبكة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة للمزود', secondaryAction: 'space' },
      error: { tone: 'error', icon: 'alert', title: 'تعذّر حفظ الإعلان', copy: 'حدث خلل مؤقت. لم نغيّر الإعلان المنشور ولم نعلن نجاحًا زائفًا.', meta: 'جرّب مرة ثانية أو احفظ المسودة محليًا في التطبيق الفعلي.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة للمزود', secondaryAction: 'space' },
      published: { tone: 'good', icon: 'check', title: 'الإعلان جاهز للظهور', copy: 'حُفظ الإعلان بنجاح، وسيظهر للزبائن عندما يكون اشتراك الظهور فعّالًا.', meta: 'المعاينة لا تعني أن الاتصال الخارجي أو النشر في API اكتمل.', primary: 'العودة لمساحة المزود', action: 'space', secondary: 'معاينة الخدمات', secondaryAction: 'directory' },
      expired: { tone: 'warm', icon: 'lock', title: 'النشر متوقف مؤقتًا', copy: 'انتهت مهلة الاشتراك، لذلك لا يمكن نشر الإعلان الآن. الإعلان محفوظ حتى التجديد.', meta: 'يمكنك مراجعة البيانات، لكن إجراء النشر يبقى مقفلًا.', primary: 'مراجعة الاشتراك', action: 'subscription', secondary: 'العودة للمزود', secondaryAction: 'space' },
      unauthorized: { tone: 'error', icon: 'lock', title: 'لا تملك صلاحية تعديل الإعلان', copy: 'محرر الإعلان متاح لمزود الخدمة صاحب الإعلان فقط.', meta: 'الخادم هو مصدر قرار الوصول والملكية.', primary: 'العودة للمزود', action: 'space', secondary: 'فتح حسابي', secondaryAction: 'account' }
    };
    if (states[state]) {
      app.innerHTML = `<div class="provider-shell provider-shell--child">${topbar()}${runtime(states[state])}<p class="provider-sr-only" aria-live="polite">${announcement}</p>${toast ? `<div class="provider-toast" role="status">${icon('check')}<span>${toast}</span></div>` : ''}</div>`;
      return;
    }
    app.innerHTML = `<div class="provider-shell provider-shell--child">${topbar()}${form()}<p class="provider-sr-only" aria-live="polite">${announcement}</p>${toast ? `<div class="provider-toast" role="status">${icon('check')}<span>${toast}</span></div>` : ''}</div>`;
    const type = app.querySelector('#listing-type');
    const typePreview = app.querySelector('[data-preview-type]');
    type?.addEventListener('change', () => { if (typePreview) typePreview.textContent = type.value; });
  };

  const route = path => window.location.assign(new URL(path, location.href).toString());
  const say = message => { toast = message; announcement = message; clearTimeout(toastTimer); render(); toastTimer = window.setTimeout(() => { toast = ''; render(); }, 3600); };

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'preview') { state = 'preview'; announcement = 'معاينة الإعلان قبل النشر'; render(); return; }
    if (action === 'publish') { state = 'published'; render(); say('تم تجهيز الإعلان للنشر في هذه المعاينة.'); return; }
    if (action === 'save') { state = 'saved'; render(); say('حُفظ الإعلان كمسودة في هذه المعاينة.'); return; }
    if (action === 'retry') { state = 'loading'; render(); window.setTimeout(() => { state = 'default'; announcement = 'عاد الاتصال؛ يمكنك متابعة التعديل'; render(); }, 650); return; }
    if (action === 'media') { say('يمكن تبديل الصورة عند ربط رفع الملفات.'); return; }
    if (action === 'location') { say('سيُفتح اختيار الموقع على الخريطة عند التنفيذ.'); return; }
    if (action === 'call') { say('سيفتح الاتصال برقم المزود من دليل الخدمات.'); return; }
    if (action === 'whatsapp') { say('سيفتح واتساب برسالة جاهزة من دليل الخدمات.'); return; }
    if (action === 'details') { say('هذه معاينة لتفاصيل المزود من دليل الخدمات.'); return; }
    if (action === 'space') { route('../PRO-02-provider-space/index.html'); return; }
    if (action === 'directory') { route('../CUS-12-services/index.html'); return; }
    if (action === 'subscription') { route('../PRO-01-provider-application/index.html?state=active&from=listing'); return; }
    if (action === 'account') { route('../SH-05-account/index.html?state=logged&from=provider-listing'); return; }
    if (action === 'back') { if (params.get('from')) { window.history.back(); } else { route('../PRO-02-provider-space/index.html'); } }
  });

  render();
})();
