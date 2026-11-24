(() => {
  const app = document.querySelector('#provider-space-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const requestedState = params.get('state');
  const validStates = ['default', 'empty', 'loading', 'error', 'offline', 'ending', 'expired', 'unauthorized'];
  let state = validStates.includes(requestedState) ? requestedState : 'default';
  const roleSet = params.get('roles') === 'multi' ? 'multi' : 'provider';
  const requestedPersona = params.get('persona');
  const persona = requestedPersona
    ? (window.SparyRoleContext?.normalizePersona(requestedPersona) || requestedPersona)
    : 'customer-provider';
  const isCustomerView = ['customer', 'shopper'].includes(params.get('as') || params.get('audience')) || params.get('mode') === 'customer';
  let toast = '';
  let announcement = '';
  let toastTimer;

  const icon = (name, className = 'provider-icon') => {
    const paths = {
      bell: '<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
      cart: '<path d="M3 4h2l2.3 11.5h10.9L21 7H6.1M9 20.5h.01M18 20.5h.01"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
      service: '<path d="m14.8 6.2 3-3 3 3-3 3M13 8l-7.8 7.8a2.1 2.1 0 0 0 3 3L16 11"/><path d="M5 5h4M5 9h2M19 17h-4"/>',
      pin: '<path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z"/><circle cx="12" cy="10" r="2"/>',
      image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.3"/><path d="m4 17 4.7-4.5 3.4 3 2.3-2.1L20 18"/>',
      edit: '<path d="m4 16 8.8-8.8 4 4L8 20H4v-4Z"/><path d="m14.5 6.5 1.4-1.4a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8l-1.1 1.1"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
      wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/>',
      lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      check: '<path d="m5 12 4.2 4.2L19 6.5"/>'
    };
    return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.service}</svg>`;
  };

  const lockup = typeof LOCKUP === 'string' ? LOCKUP : '<img src="../../assets/brand/spary-lockup.svg" alt="Spary — The connection">';

  const roles = () => roleSet === 'multi'
    ? [['customer', 'زبون', 'cart'], ['merchant', 'متجري', 'service'], ['provider', 'مزود الخدمة', 'service']]
    : [['customer', 'أتسوّق لنفسي', 'cart'], ['provider', 'مزود الخدمة', 'service']];

  const hero = () => {
    const plan = state === 'expired' ? 'expired' : state === 'ending' ? 'ending' : 'active';
    const planText = plan === 'expired' ? 'منتهٍ' : plan === 'ending' ? 'ينتهي قريبًا' : 'مفعّل';
    const planNote = plan === 'expired' ? 'الإعلانات محفوظة، لكن الظهور متوقف' : plan === 'ending' ? 'باقي 3 أيام على انتهاء الاشتراك' : 'باقي 21 يومًا على التجديد';
    return `<section class="provider-hero provider-hero--space">
      <img class="provider-hero__cover" src="../../assets/pages/services.webp" alt="" loading="lazy">
      <div class="provider-topline"><div class="provider-lockup" aria-label="Spary">${lockup}</div><button class="provider-icon-button" type="button" data-action="notifications" aria-label="الإشعارات، 2 جديدة">${icon('bell')}</button></div>
      <div class="provider-capacity capacity provider-capacity--${roleSet}" role="group" aria-label="بأي صفة عم تستخدم Spary" data-count="${roles().length}" data-mode="provider"><span class="capacity-ink" aria-hidden="true"></span>${roles().map(([id, label, symbol]) => `<button type="button" data-role="${id}" aria-pressed="${id === 'provider'}">${icon(symbol)}${label}</button>`).join('')}</div>
      <div class="provider-hero__identity"><span class="provider-hero__identity-mark">${icon('service')}</span><div class="provider-title"><h1>ورشة الأمان لخدمات السيارات</h1><p>مزود خدمة · عمّان · تواصل مباشر مع الزبون</p></div></div>
      <div class="provider-plan provider-plan--${plan}"><div class="provider-plan__copy"><span>اشتراك الظهور في دليل الخدمات</span><b>${planNote}</b></div><span class="provider-plan__status">${planText}</span><div class="provider-plan__bar" aria-label="نسبة مدة الاشتراك"><i></i></div><button class="provider-plan__action" type="button" data-action="subscription">إدارة الاشتراك</button></div>
    </section>`;
  };

  const listing = ({ title, type, area, status, image, hidden = false, locked = false }) => `<article class="provider-listing${locked ? ' provider-listing--locked' : ''}">
    <div class="provider-listing__main"><span class="provider-listing__image"><img src="${image}" alt="" loading="lazy"></span>
    <div class="provider-listing__body"><div class="provider-listing__top"><div class="provider-listing__title"><b>${title}</b><span>${type}</span></div><span class="provider-status provider-status--${locked ? 'locked' : hidden ? 'hidden' : 'active'}">${status}</span></div><p class="provider-listing__copy">خدمة كهرباء سيارات وبطاريات للسيارات داخل المنطقة، مع تواصل مباشر.</p><div class="provider-listing__meta"><span>${icon('pin')} ${area}</span><span>${icon('image')} صورة واحدة</span></div></div></div>
    <div class="provider-listing__actions"><button type="button" data-action="edit" data-listing="${title}" ${locked ? 'disabled' : ''}>${icon('edit')} تعديل</button><button type="button" data-action="toggle" ${locked ? 'disabled' : ''}>${hidden ? 'إعادة النشر' : 'إخفاء الإعلان'}</button></div>
  </article>`;

  const dashboard = () => `<main class="provider-main">
    ${state === 'ending' ? `<aside class="provider-notice">${icon('clock')}<span><b>اشتراكك يقترب من الانتهاء.</b> راجع التجديد حتى تبقى إعلاناتك ظاهرة للزبائن.</span></aside>` : ''}
    ${state === 'expired' ? `<aside class="provider-notice">${icon('alert')}<span><b>انتهت مهلة الاشتراك.</b> الإعلانات محفوظة، لكنها مخفية عن دليل الخدمات حتى التجديد.</span></aside>` : ''}
    <div class="provider-section-head"><div><h2>إعلاناتك</h2><p>المحتوى الذي يظهر داخل دليل الخدمات للزبون.</p></div><div class="provider-section-head__actions"><span class="provider-count"><b>2</b> إعلان</span><button class="provider-add" type="button" data-action="add">${icon('plus')}إعلان جديد</button></div></div>
    <div class="provider-list">
      ${listing({ title: 'كهربائي سيارات', type: 'كهرباء وتشخيص أعطال', area: 'عمّان · شارع الجامعة', status: state === 'expired' ? 'محفوظ' : 'ظاهر', image: '../../assets/roadside-garage-bg.webp', locked: state === 'expired' })}
      ${listing({ title: 'بطاريات وتشغيل على الطريق', type: 'بطاريات · خدمة متنقلة', area: 'عمّان · الجبيهة', status: state === 'expired' ? 'محفوظ' : 'مخفي', image: '../../assets/services.webp', hidden: true, locked: state === 'expired' })}
    </div>
    <aside class="provider-boundary"><span class="provider-boundary__icon">${icon('shield')}</span><span class="provider-boundary__copy"><b>إعلانات فقط، بدون حجز أو دفع</b><span>الزبون يكتشف خدمتك ثم يتواصل معك عبر واتساب أو الاتصال، والاتفاق يتم مباشرة بينكما.</span></span></aside>
  </main>`;

  const empty = () => `<main class="provider-main"><section class="provider-empty"><span class="provider-empty__icon">${icon('image')}</span><h2>ابدأ بأول إعلان خدمة.</h2><p>عرّف الزبون بنوع خدمتك ومنطقتك، ثم سيظهر الإعلان في دليل الخدمات عندما يكون اشتراك الظهور فعّالًا.</p><button class="provider-primary" type="button" data-action="add">${icon('plus')}إنشاء أول إعلان</button></section><aside class="provider-boundary"><span class="provider-boundary__icon">${icon('shield')}</span><span class="provider-boundary__copy"><b>ما في طلبات داخل هذه المساحة</b><span>الخدمات هنا إعلانات وتواصل مباشر فقط، وليست حجوزات أو طلبات مدفوعة.</span></span></aside></main>`;

  const runtime = data => `<main class="provider-main"><section class="provider-state-panel provider-state-panel--${data.tone}"><span class="provider-state-icon">${icon(data.icon)}</span><h2>${data.title}</h2><p>${data.copy}</p><p class="provider-state-panel__meta">${data.meta}</p><div class="provider-state-panel__actions"><button class="provider-primary" type="button" data-action="${data.action}">${data.primary}</button><button class="provider-secondary" type="button" data-action="${data.secondaryAction}">${data.secondary}</button></div></section></main>`;
  const customerGuard = () => runtime({ tone: 'info', icon: 'lock', title: 'مساحة المزود ليست للزبون', copy: 'أنت الآن في تجربة الزبون، لذلك لا نعرض أدوات إنشاء الإعلانات أو حالة الاشتراك هنا.', meta: 'افتح دليل الخدمات لمعاينة ما يراه الزبون.', primary: 'فتح دليل الخدمات', action: 'directory', secondary: 'العودة لحسابي', secondaryAction: 'account' });

  const render = () => {
    if (isCustomerView) {
      app.innerHTML = `<div class="provider-shell provider-shell--protected"><div class="provider-app__body">${customerGuard()}</div></div>`;
      return;
    }
    if (state === 'loading') {
      app.innerHTML = `<div class="provider-shell"><div class="provider-skeleton" aria-busy="true" aria-label="جارٍ تحميل مساحة مزود الخدمة"><span class="provider-skeleton__hero"></span><span class="provider-skeleton__line provider-skeleton__line--short"></span><span class="provider-skeleton__row"></span><span class="provider-skeleton__row"></span></div></div>`;
      return;
    }
    const states = {
      error: { tone: 'error', icon: 'alert', title: 'تعذّر تحميل إعلاناتك', copy: 'حدث خلل مؤقت أثناء جلب البيانات. لم نغيّر ظهور أي إعلان محليًا.', meta: 'جرّب إعادة المحاولة ليعود المصدر المعتمد ويحدّث الحالة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'معاينة الخدمات', secondaryAction: 'directory' },
      offline: { tone: 'warm', icon: 'wifi', title: 'أنت غير متصل الآن', copy: 'نعرض آخر سياق متاح، لكن لا نؤكد إخفاء إعلان أو نشره دون اتصال.', meta: 'أعد المحاولة عند عودة الشبكة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'فتح حسابي', secondaryAction: 'account' },
      unauthorized: { tone: 'error', icon: 'lock', title: 'مساحة المزود غير متاحة', copy: 'هذه الأدوات مرتبطة بصفة مزود خدمة مفعّلة على الحساب.', meta: 'الخادم هو مصدر قرار الصلاحية؛ الواجهة لا تمنح الصفة محليًا.', primary: 'العودة لحسابي', action: 'account', secondary: 'معاينة الخدمات', secondaryAction: 'directory' }
    };
    const body = states[state] ? runtime(states[state]) : state === 'empty' ? empty() : dashboard();
    app.innerHTML = `<div class="provider-shell">${hero()}${body}<p class="provider-sr-only" aria-live="polite">${announcement}</p>${toast ? `<div class="provider-toast" role="status">${icon('check')}<span>${toast}</span></div>` : ''}</div>`;
  };

  const route = path => window.location.assign(new URL(path, location.href).toString());
  const rootFor = mode => {
    const url = new URL('../../index.html', location.href);
    url.searchParams.set('persona', persona);
    url.searchParams.set('mode', mode);
    url.hash = `as=${persona}`;
    return url.toString();
  };
  const merchantFor = () => {
    const url = new URL('../MER-02-merchant-space/index.html', location.href);
    url.searchParams.set('from', 'provider-role-switch');
    url.searchParams.set('persona', window.SparyRoleContext?.has(persona, 'merchant') ? persona : 'customer-merchant');
    url.searchParams.set('mode', 'merchant');
    return url.toString();
  };
  const say = message => { toast = message; announcement = message; clearTimeout(toastTimer); render(); toastTimer = window.setTimeout(() => { toast = ''; render(); }, 3600); };

  app.addEventListener('click', event => {
    const roleButton = event.target.closest('[data-role]');
    if (roleButton) {
      const role = roleButton.dataset.role;
      if (role === 'provider') { say('أنت في مساحة مزود الخدمة الآن.'); return; }
      if (role === 'customer') { route(rootFor('customer')); return; }
      if (role === 'merchant') { route(merchantFor()); return; }
    }
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    if (action === 'retry') { state = 'loading'; render(); window.setTimeout(() => { state = 'default'; announcement = 'تم تحميل مساحة مزود الخدمة'; render(); }, 650); return; }
    if (action === 'add') { route('../PRO-03-provider-listing/index.html?mode=new'); return; }
    if (action === 'edit') { route(`../PRO-03-provider-listing/index.html?mode=edit&listing=${encodeURIComponent(button.dataset.listing || '')}`); return; }
    if (action === 'toggle') { say('تغيّر ظهور الإعلان على هذه المعاينة.'); return; }
    if (action === 'directory') { route('../CUS-12-services/index.html'); return; }
    if (action === 'account') { route('../SH-05-account/index.html?state=logged&from=provider'); return; }
    if (action === 'subscription') { route('../PRO-01-provider-application/index.html?state=active&from=provider'); return; }
    if (action === 'home') { app.querySelector('.provider-app')?.scrollTo?.({ top: 0, behavior: 'smooth' }); say('أنت في الصفحة الرئيسية للمزود.'); return; }
  });

  render();
})();
