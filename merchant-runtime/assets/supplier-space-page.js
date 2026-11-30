(() => {
  const app = document.querySelector('#supplier-space-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const requestedState = params.get('state');
  let state = ['loading', 'empty', 'error', 'offline', 'ending', 'expired', 'unauthorized', 'permission'].includes(requestedState) ? (requestedState === 'permission' ? 'unauthorized' : requestedState) : 'default';
  const ordersView = ['active', 'empty'].includes(params.get('orders')) ? params.get('orders') : 'active';
  const roleSet = params.get('roles') === 'multi' ? 'multi' : 'supplier';
  const requestedPersona = params.get('persona');
  const persona = requestedPersona
    ? (window.SparyRoleContext?.normalizePersona(requestedPersona) || requestedPersona)
    : (roleSet === 'multi' ? 'customer-merchant-supplier' : 'customer-supplier');
  const isCustomerView = ['customer', 'shopper'].includes(params.get('as') || params.get('audience')) || params.get('mode') === 'customer';
  let toast = '';
  let announcement = '';
  let toastTimer;

  const icons = {
    bell: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-bell"></use></svg>',
    user: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-user"></use></svg>',
    cart: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-cart"></use></svg>',
    store: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-store"></use></svg>',
    box: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-box"></use></svg>',
    clipboard: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-clipboard"></use></svg>',
    tag: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-tag"></use></svg>',
    shield: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-shield"></use></svg>',
    clock: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-clock"></use></svg>',
    chevron: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-chevron"></use></svg>',
    alert: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-alert"></use></svg>',
    wifi: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-wifi"></use></svg>',
    retry: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-retry"></use></svg>',
    lock: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-lock"></use></svg>',
    check: '<svg class="supplier-icon" aria-hidden="true"><use href="#supplier-space-check"></use></svg>'
  };
  const lockup = typeof LOCKUP === 'string' ? LOCKUP : '<img src="../../assets/brand/spary-lockup.svg" alt="Spary — The connection">';

  const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <symbol id="supplier-space-bell" viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></symbol>
    <symbol id="supplier-space-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></symbol>
    <symbol id="supplier-space-cart" viewBox="0 0 24 24"><path d="M3 4h2l2.3 11.5h10.9L21 7H6.1M9 20.5h.01M18 20.5h.01"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></symbol>
    <symbol id="supplier-space-store" viewBox="0 0 24 24"><path d="M4 10v10h16V10M3 5h18l-1 5H4L3 5ZM9 20v-6h6v6"/><path d="M4 10c0 1.3 1 2 2.2 2 1.2 0 2.1-.7 2.4-1.6.4.9 1.3 1.6 2.5 1.6s2.1-.7 2.5-1.6c.3.9 1.2 1.6 2.4 1.6 1.2 0 2.2-.7 2.2-2"/></symbol>
    <symbol id="supplier-space-box" viewBox="0 0 24 24"><path d="m4 8.5 8-4.5 8 4.5v8L12 21l-8-4.5v-8Z"/><path d="m4.5 8.7 7.5 4.3 7.5-4.3M12 13v8"/></symbol>
    <symbol id="supplier-space-clipboard" viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4"/></symbol>
    <symbol id="supplier-space-tag" viewBox="0 0 24 24"><path d="M20 13.5 13.5 20 4 10.5V4h6.5L20 13.5Z"/><circle cx="8" cy="8" r="1"/></symbol>
    <symbol id="supplier-space-shield" viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/></symbol>
    <symbol id="supplier-space-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
    <symbol id="supplier-space-chevron" viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></symbol>
    <symbol id="supplier-space-alert" viewBox="0 0 24 24"><path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/></symbol>
    <symbol id="supplier-space-wifi" viewBox="0 0 24 24"><path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/></symbol>
    <symbol id="supplier-space-retry" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 1 14.2 4.9L20 16M20 20v-4h-4"/></symbol>
    <symbol id="supplier-space-lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></symbol>
    <symbol id="supplier-space-check" viewBox="0 0 24 24"><path d="m5 12 4.2 4.2L19 6.5"/></symbol>
  </svg>`;

  const header = () => {
    const roles = roleSet === 'multi'
      ? [['customer', 'زبون', icons.cart], ['merchant', 'متجري', icons.store], ['supplier', 'مورّد', icons.box]]
      : [['customer', 'أتسوّق لنفسي', icons.cart], ['supplier', 'المورّد', icons.box]];
    const planExpired = state === 'expired';
    const planClass = planExpired ? ' supplier-plan--expired' : '';
    const planStatus = planExpired ? 'منتهٍ' : 'مفعّل';
    const planNote = planExpired ? 'جدّد الاشتراك لاستقبال طلبات جديدة' : 'باقي ٢١ يومًا على التجديد';
    return `<section class="st-hero supplier-hero">
      <img class="st-cover" src="../../assets/supplier-cover.webp" alt="">
      <header class="app-header">
        <div class="app-logo" aria-label="Spary">${lockup}</div>
        <div class="header-actions">
          <button class="icon-btn" type="button" data-action="notifications" aria-label="الإشعارات، ٢ جديدة">${icons.bell}<span class="cart-badge">٢</span></button>
        </div>
      </header>
      <div class="capacity supplier-capacity" role="group" aria-label="بأي صفة عم تستخدم Spary" data-mode="supplier" data-count="${roles.length}">
        <span class="capacity-ink" aria-hidden="true"></span>
        ${roles.map(([id, label, icon]) => `<button type="button" data-role="${id}" aria-pressed="${id === 'supplier'}">${icon}${label}</button>`).join('')}
      </div>
      <div class="st-id supplier-identity">
        <span class="st-profile"><span class="my-seal supplier-identity__mark" aria-hidden="true"><b>أ</b><span class="supplier-identity__icon">${icons.box}</span></span></span>
        <div><span class="st-kicker">مساحة المورّد على Spary</span><h1>شركة الوصلة لقطع الغيار بالجملة</h1><p>توريد للتجّار المقبولين · عمّان</p></div>
      </div>
      <div class="st-plan supplier-plan${planClass}"><span>${icons.shield}اشتراك المورد</span><b>${planStatus}</b><i class="${planExpired ? 'is-static' : ''}" style="--w:${planExpired ? 0 : .72}" aria-hidden="true"></i><small class="st-plan-note">${planNote}</small><button class="st-plan-go" type="button" data-action="subscription">إدارة الاشتراك${icons.chevron}</button></div>
    </section>`;
  };

  const toastView = () => toast ? `<div class="supplier-toast" role="status">${icons.check}<span>${toast}</span></div>` : '';
  const primary = (label, action, icon = '') => `<button class="supplier-primary" type="button" data-action="${action}">${icon ? icons[icon] : ''}${label}</button>`;
  const secondary = (label, action) => `<button class="supplier-secondary" type="button" data-action="${action}">${label}</button>`;

  const notice = () => state === 'ending' ? `<aside class="supplier-notice">${icons.clock}<span><strong>تنبيه اشتراك:</strong> باقة المورد تقترب من انتهاء مدتها. راجع التجديد قبل أن تتأثر الطلبات الجديدة أو العروض.</span></aside>` : '';
  const priority = () => ordersView === 'empty' ? `<section class="section st-orders supplier-orders supplier-orders--empty" aria-labelledby="supplier-focus-title">
    <div class="st-head"><div><span class="st-label">${icons.clipboard}طلبات التجّار</span><h2 id="supplier-focus-title">طابورك <em>هادئ.</em></h2></div><span class="st-count supplier-order-count supplier-order-count--quiet"><b>٠</b>طلب</span></div>
    <p class="st-sub">ما في طلبات بانتظار ردّك الآن. سننبهك عند وصول طلب جديد من تاجر مقبول.</p>
    <button type="button" class="st-first-run__body supplier-order-empty-card" data-action="orders" aria-label="فتح طلبات التجّار"><span class="st-first-run__icon">${icons.bell}</span><span class="st-first-run__copy"><b>لا توجد طلبات بعد</b><p>كتالوجك جاهز لاستقبال الطلبات. سيظهر أول طلب هنا عند إرساله من تاجر مقبول.</p></span><span class="st-first-run__arrow">${icons.chevron}</span></button>
  </section>` : `<section class="section st-orders supplier-orders" aria-labelledby="supplier-focus-title">
    <div class="st-head"><div><span class="st-label">${icons.clipboard}طلبات التجّار</span><h2 id="supplier-focus-title">هناك <em>طلب يحتاج ردّك</em></h2></div><span class="st-count supplier-order-count"><b>١</b>طلب</span></div>
    <p class="st-sub">راجع التوفّر خلال 15 دقيقة من أوقات العمل، ثم أكّد أو اعتذر قبل ما ينتقل القرار للتاجر.</p>
    <article class="so-card supplier-order-card">
      <div class="so-top"><span class="so-ring supplier-order-ring" style="--p:1"><b>١</b><small>جديد</small></span><div class="so-copy"><span class="so-no">طلب <span class="num">٢٠٤٨</span> · متجر المدى</span><b>طلب قطع غيار بالجملة</b><small>عمّان · ٦ أصناف · ٤٦ قطعة</small></div><span class="so-photo supplier-order-photo"><img src="../../assets/offer-shock.webp" alt="" loading="lazy"></span></div>
      <div class="so-foot"><span class="supplier-order-note">${icons.clock}<span>بانتظار ردّك</span></span><div class="so-acts"><button class="so-yes supplier-order-go" type="button" data-action="orders">راجع الطلب${icons.chevron}</button></div></div>
    </article>
  </section>`;
  const overview = () => `<section class="section st-pulse supplier-pulse" aria-labelledby="supplier-pulse-title">
    <span class="st-pulse-watermark supplier-pulse-watermark" aria-hidden="true">${icons.box}</span>
    <div class="st-pulse-head"><h2 id="supplier-pulse-title">نشاط <em>التوريد</em></h2></div>
    <div class="st-stats"><div class="st-stat"><span>${icons.clipboard}طلب جديد</span><b class="num">${ordersView === 'empty' ? '٠' : '١'}</b></div><div class="st-stat"><span>${icons.box}أصناف منشورة</span><b class="num">٢٤</b></div><div class="st-stat"><span>${icons.tag}خصومات سارية</span><b class="num">٣</b></div><div class="st-stat st-free supplier-plan-stat"><span>${icons.shield}اشتراك المورد</span><b>مفعّل</b><em>باقي ٢١ يومًا</em></div></div>
    <div class="st-quick supplier-quick" aria-label="اختصارات نشاط المورد"><button type="button" data-action="catalog"><span>${icons.box}</span>الكتالوج والأسعار</button><button type="button" data-action="orders"><span>${icons.clipboard}</span>طلبات التجّار</button><button type="button" data-action="discounts"><span>${icons.tag}</span>خصومات التجّار</button><button type="button" data-action="subscription"><span>${icons.shield}</span>الاشتراك</button></div>
  </section>`;
  const dashboard = () => `<main class="supplier-main">
    ${notice()}
    ${priority()}
    ${overview()}
    <aside class="supplier-boundary"><span class="supplier-boundary__mark">${icons.shield}</span><span class="supplier-boundary__copy"><b>خصوصية التوريد محفوظة</b><small>الكتالوج والأسعار يظهران للتجّار المقبولين فقط، ويؤكّد الخادم كل طلب وصول قبل عرض البيانات.</small></span><em>للتجّار المقبولين</em></aside>
  </main>`;
  const empty = () => `<main class="supplier-state supplier-state--good"><span class="supplier-state__icon">${icons.box}</span><h2>ابدأ بكتالوج يراه التجّار.</h2><p>لم تنشر أصنافًا بعد. أضف أول صنف وحده الأدنى وشرائح الكمية، ثم يصبح جاهزًا للتجّار المقبولين فقط.</p><p class="supplier-state__meta">لا يظهر أي صنف أو سعر في تجربة الزبون.</p><div class="supplier-state__actions">${primary('فتح الكتالوج', 'catalog', 'box')}${secondary('العودة إلى حسابي', 'account')}</div></main>`;
  const runtime = data => `<main class="supplier-state supplier-state--${data.tone}"><span class="supplier-state__icon">${icons[data.icon]}</span><h2>${data.title}</h2><p>${data.copy}</p><p class="supplier-state__meta">${data.meta}</p><div class="supplier-state__actions">${primary(data.primary, data.action, data.action === 'shop' ? 'cart' : data.icon)}${secondary(data.secondary, data.secondaryAction)}</div></main>`;
  const customerGuard = () => runtime({ tone: 'permission', icon: 'shield', title: 'مساحة المورد غير متاحة للزبون', copy: 'أنت الآن في تجربة الزبون، لذلك لا نعرض كتالوج المورد أو أسعاره أو طلبات التجار هنا.', meta: 'بدّل إلى دور المورد المقبول من مفتاح الأدوار عندما تريد إدارة التوريد.', primary: 'أتسوّق لنفسي', action: 'shop', secondary: 'العودة إلى حسابي', secondaryAction: 'account' });
  const loading = () => `<main class="supplier-skeleton" aria-label="جارٍ تحميل مساحة المورد" aria-busy="true"><span class="supplier-skeleton__line supplier-skeleton__line--short"></span><span class="supplier-skeleton__line"></span><span class="supplier-skeleton__hero"></span><span class="supplier-skeleton__line supplier-skeleton__line--short"></span><span class="supplier-skeleton__row"></span><span class="supplier-skeleton__row"></span></main>`;
  const dock = () => `<nav class="dock supplier-dock" aria-label="تنقل المورد"><button class="nav-item" type="button" data-action="catalog">${icons.box}<span class="nav-label">الكتالوج</span></button><button class="nav-item" type="button" data-action="orders">${icons.clipboard}<span class="nav-label">الطلبات</span></button><button class="nav-item nav-home" type="button" data-action="home" aria-current="page"><span class="home-disc">${icons.store}</span><span class="nav-label">المورّد</span></button><button class="nav-item" type="button" data-action="subscription">${icons.shield}<span class="nav-label">الباقة</span></button><button class="nav-item" type="button" data-action="account">${icons.user}<span class="nav-label">حسابي</span></button></nav>`;

  function render() {
    const runtimeData = {
      error: { tone: 'error', icon: 'alert', title: 'تعذّر تحميل مساحة المورد', copy: 'حدث خلل مؤقت أثناء جلب النشاط. لم نغيّر حالة الطلبات أو الكتالوج محليًا.', meta: 'جرّب مرة ثانية، وسيعود المصدر المعتمد لتحديث الحالة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة إلى حسابي', secondaryAction: 'account' },
      offline: { tone: 'warm', icon: 'wifi', title: 'أنت غير متصل الآن', copy: 'نعرض سياقك الأخير عندما يتوفر، لكن لا نؤكد طلبًا أو نحدّث سعرًا دون اتصال.', meta: 'تحقق من الشبكة ثم أعد المحاولة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة إلى حسابي', secondaryAction: 'account' },
      expired: { tone: 'warm', icon: 'clock', title: 'انتهت مهلة اشتراك المورد', copy: 'توقفت الطلبات الجديدة واختفت عروض المورد حتى التجديد. كتالوجك وطلباتك السابقة محفوظة.', meta: 'لا نغلق الطلبات السابقة بسبب انتهاء الاشتراك.', primary: 'مراجعة الاشتراك', action: 'subscription', secondary: 'العودة إلى حسابي', secondaryAction: 'account' },
      unauthorized: { tone: 'error', icon: 'lock', title: 'لا تملك صلاحية مساحة المورد', copy: 'هذه المساحة مرتبطة بحساب مورد مقبول. لا نعتمد على إخفاء الواجهة لحماية البيانات.', meta: 'تحقق من الحساب الحالي؛ الخادم هو مصدر قرار الوصول.', primary: 'العودة إلى حسابي', action: 'account', secondary: 'العودة للتسوّق', secondaryAction: 'shop' }
    };
    const isProtected = isCustomerView || state === 'unauthorized';
    const body = isCustomerView ? customerGuard() : state === 'loading' ? loading() : state === 'empty' ? empty() : runtimeData[state] ? runtime(runtimeData[state]) : dashboard();
    app.innerHTML = `<div class="supplier-shell${isProtected ? ' supplier-shell--protected' : ''}">${sprite}<p class="supplier-sr-only" aria-live="polite">${announcement}</p><div class="screen supplier-screen${isProtected ? ' supplier-screen--protected' : ''}">${isProtected ? body : `${header()}${body}`}</div>${isProtected ? '' : dock()}${toastView()}</div>`;
  }

  function say(message) {
    toast = message;
    announcement = message;
    clearTimeout(toastTimer);
    render();
    toastTimer = window.setTimeout(() => { toast = ''; render(); }, 4200);
  }

  function route(path) { window.location.assign(new URL(path, location.href).toString()); }
  function rootFor(mode) {
    const url = new URL('../../index.html', location.href);
    url.searchParams.set('persona', persona);
    url.searchParams.set('mode', mode);
    url.hash = `as=${persona}`;
    return url.toString();
  }
  function merchantFor() {
    const url = new URL('../MER-02-merchant-space/index.html', location.href);
    url.searchParams.set('from', 'supplier-role-switch');
    url.searchParams.set('persona', persona);
    url.searchParams.set('mode', 'merchant');
    return url.toString();
  }

  app.addEventListener('click', event => {
    const roleButton = event.target.closest('[data-role]');
    if (roleButton) {
      const role = roleButton.dataset.role;
      if (role === 'supplier') { say('أنت في مساحة المورد الآن.'); return; }
      if (role === 'customer') { route(rootFor('customer')); return; }
      if (role === 'merchant') { route(merchantFor()); }
      return;
    }
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'retry') { state = 'loading'; announcement = 'جارٍ إعادة تحميل مساحة المورد'; render(); window.setTimeout(() => { state = 'default'; announcement = 'تم تحميل مساحة المورد'; render(); }, 650); return; }
    if (action === 'home') { app.querySelector('.supplier-screen')?.scrollTo?.({ top: 0, behavior: 'smooth' }); say('أنت في الصفحة الرئيسية للمورد.'); return; }
    if (action === 'account') { route('../SH-05-account/index.html?state=logged&from=supplier'); return; }
    if (action === 'shop') { route(rootFor('customer')); return; }
    if (action === 'catalog') { route(`../SUP-03-supplier-catalog/index.html?from=supplier-space${state === 'empty' ? '&state=empty' : ''}`); return; }
    if (action === 'orders') { route(`../SUP-04-supplier-orders/index.html?from=supplier-space${ordersView === 'empty' ? '&state=empty' : ''}`); return; }
    if (action === 'subscription') { route(`../SUP-05-supplier-subscription/index.html?from=supplier-space${state === 'ending' || state === 'expired' ? `&state=${state}` : ''}`); return; }
    if (action === 'discounts') { route(`../SUP-03-supplier-catalog/index.html?from=supplier-space&filter=discounted${state === 'expired' ? '&state=expired' : ''}`); return; }
    const labels = { orders: 'طلبات التجّار', catalog: 'كتالوج المورد وأسعاره', discounts: 'خصومات التجّار', subscription: 'اشتراك المورد', notifications: 'إشعارات المورد' };
    if (labels[action]) say(`${labels[action]} هي الواجهة التالية ضمن المسار، وتحفظ هذه الصفحة سياق المورد.`);
  });

  render();
})();
