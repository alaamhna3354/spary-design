'use strict';

(() => {
  const app = document.querySelector('#merchant-commercial-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const screen = app.dataset.screen || 'MER-08';
  const requestedState = params.get('state') || 'default';
  const runtimeStates = ['loading', 'error', 'offline', 'permission', 'unauthorized'];
  let state = runtimeStates.includes(requestedState) ? requestedState : requestedState;
  let toast = params.get('created') === '1' ? 'تم تجهيز طلب التوريد للمعاينة.' : '';
  let freeDeliveryEnabled = params.get('enabled') !== '0';
  let freeDeliveryThreshold = Number(params.get('threshold')) || 100;
  let offerEditorOpen = screen === 'MER-10' && (params.get('mode') === 'new' || requestedState === 'new');
  let offerEditingId = null;
  let offerSaved = false;
  let supplierFilter = params.get('filter') || 'all';
  let supplierQuery = '';
  let supplierOrderProduct = null;
  let orderFilter = 'all';
  let selectedOrderId = null;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const latinize = value => String(value ?? '')
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0));
  const digits = value => latinize(value);
  const money = value => Number(value).toFixed(2).replace(/\.00$/, '');
  const image = name => `../../assets/${name}`;
  const iconPaths = {
    back: '<path d="M9 5l7 7-7 7"/>',
    chevron: '<path d="m15 5-7 7 7 7"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    tag: '<path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/>',
    eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeOff: '<path d="M3 3l18 18M10.7 6.2A10.6 10.6 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-3.1 3.8M6.1 6.8C3.7 8.5 2.5 12 2.5 12s3.5 6 9.5 6c.8 0 1.5-.1 2.2-.3"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.3 4.3"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
    supply: '<path d="M3 7h13v10H3zM16 10h3l2 3v4h-5"/><path d="M7 11h5"/>',
    store: '<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    list: '<path d="M7 5h13M7 12h13M7 19h13"/><path d="M3 5h.01M3 12h.01M3 19h.01"/>',
    wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/>',
    alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    map: '<path d="m9 18-6 3V6l6-3 6 3 6-3v15l-6 3-6-3Z"/><path d="M9 3v15M15 6v15"/>',
    sort: '<path d="M7 5v14M4 8l3-3 3 3M17 19V5M14 16l3 3 3-3"/>',
    send: '<path d="m3 11 18-8-8 18-2-8-8-2Z"/><path d="M11 13 21 3"/>',
    cart: '<path d="M3 4h2l2.3 11.5h10.9L21 7H6.1M9 20.5h.01M18 20.5h.01"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
    cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9h.01M18 15h.01"/>',
    retry: '<path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 1 14.2 4.9L20 16M20 20v-4h-4"/>'
  };
  const icon = (name, size = 18, className = '') => `<svg class="merchant-commercial-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;

  const go = path => { window.location.assign(new URL(path, location.href).toString()); };
  const goHome = () => go('../MER-02-merchant-space/index.html?from=merchant-commercial');
  const goMarket = () => go('../MER-11-supplier-market/index.html?from=merchant-commercial');
  const goOrders = () => go('../MER-07-merchant-orders/index.html?from=merchant-commercial');
  const goSupplierOrders = () => go('../MER-12-supplier-orders/index.html?state=default&from=merchant-commercial');
  const goOffers = () => go('../MER-10-offers/index.html?from=merchant-commercial');
  const goAccount = () => go('../SH-05-account/index.html?state=logged&from=merchant-commercial');

  const header = title => `<header class="merchant-surface-header merchant-commercial-header">
    <button class="merchant-surface-header__back" type="button" data-action="back" aria-label="العودة إلى مساحة التاجر">${icon('back', 21)}</button>
    <div class="merchant-surface-header__brand merchant-commercial-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span>Spary</span>'}</div>
    <div class="merchant-surface-header__actions merchant-commercial-header__actions"><button class="surface-top-action surface-top-action--notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${icon('bell', 19)}<span class="notification-badge">3</span></button></div>
  </header>`;

  const dock = active => {
    const current = active || (screen === 'MER-12' ? 'orders' : ['MER-08', 'MER-11'].includes(screen) ? 'home' : '');
    return `<nav class="dock" aria-label="التنقل الرئيسي">
    <button class="nav-item" type="button" data-action="parts" ${current === 'parts' ? 'aria-current="page"' : ''}>${icon('box', 22)}<span class="nav-label">قطع المتجر</span></button>
    <button class="nav-item" type="button" data-action="orders" ${current === 'orders' ? 'aria-current="page"' : ''}>${icon('box', 22)}<span class="nav-label">الطلبات</span></button>
    <button class="nav-item nav-home" type="button" data-action="home" ${current === 'home' ? 'aria-current="page"' : ''}><span class="home-disc">${icon('store', 28)}</span><span class="nav-label">متجري</span></button>
    <button class="nav-item" type="button" data-action="offers" ${current === 'offers' ? 'aria-current="page"' : ''}>${icon('tag', 22)}<span class="nav-label">العروض</span></button>
    <button class="nav-item" type="button" data-action="account">${icon('user', 22)}<span class="nav-label">حسابي</span></button>
  </nav>`;
  };

  const hero = (title, emphasis, copy, iconName, badge, note) => `<section class="merchant-commercial-hero"><div class="merchant-commercial-hero__copy"><h1>${title} <em>${emphasis}</em></h1><p>${copy}</p></div><span class="merchant-commercial-hero__mark">${icon(iconName, 24)}<b>${badge}</b><small>${note}</small></span></section>`;
  const feedback = () => toast ? `<div class="merchant-commercial-feedback" role="status">${icon('check', 16)}<span>${esc(toast)}</span></div>` : '';
  const privacy = text => `<p class="merchant-commercial-privacy">${icon('shield', 15)}<span>${text}</span></p>`;

  const runtimeCopy = {
    permission: ['lock', 'هذه الميزة للتاجر المقبول فقط', 'تأكد من صفة الحساب؛ الخادم يقرر الصلاحية قبل عرض أي بيانات تجارية.', 'راجع حسابي'],
    unauthorized: ['lock', 'الوصول مقيّد', 'لا نستطيع عرض بيانات هذه المساحة ضمن الحساب الحالي.', 'العودة إلى حسابي'],
    error: ['alert', 'ما قدرنا نفتح الصفحة', 'صار عطل مؤقت ولم نغيّر أي إعداد أو طلب. جرّب مرة ثانية.', 'إعادة المحاولة'],
    offline: ['wifi', 'أنت دون اتصال', 'نعرض آخر حالة محفوظة للقراءة فقط. لا نحفظ تغييرًا قبل عودة الشبكة.', 'حاول مرة ثانية']
  };
  const runtime = kind => {
    const copy = runtimeCopy[kind] || runtimeCopy.error;
    const action = kind === 'permission' || kind === 'unauthorized' ? 'account' : kind === 'offline' ? 'retry' : 'retry';
    return `<main class="merchant-commercial-main"><section class="merchant-commercial-state merchant-commercial-state--${kind}" role="${kind === 'error' ? 'alert' : 'status'}"><span class="merchant-commercial-state__icon">${icon(copy[0], 31)}</span><h2>${copy[1]}</h2><p>${copy[2]}</p><button class="merchant-commercial-primary" type="button" data-action="${action}">${copy[3]}${icon(action === 'retry' ? 'retry' : 'chevron', 16)}</button></section></main>`;
  };
  const loading = () => `<main class="merchant-commercial-skeleton" aria-label="جارٍ تحميل مساحة التاجر" aria-busy="true"><i class="merchant-commercial-skeleton__line"></i><i class="merchant-commercial-skeleton__line--wide"></i><i class="merchant-commercial-skeleton__hero"></i><i class="merchant-commercial-skeleton__line"></i><i class="merchant-commercial-skeleton__card"></i><i class="merchant-commercial-skeleton__card"></i></main>`;

  const freePreview = () => {
    const subtotal = 120;
    const reached = freeDeliveryEnabled && subtotal >= freeDeliveryThreshold;
    return `<section class="merchant-commercial-preview" aria-label="معاينة أثر التوصيل المجاني"><div class="merchant-commercial-preview__head"><span>${icon('store', 15)}معاينة على متجر النخبة</span><b>${freeDeliveryEnabled ? 'مفعّل' : 'متوقف'}</b></div><div class="merchant-commercial-preview__line"><span>مجموع قطع متجرك</span><strong dir="ltr">${money(subtotal)} <small>د.أ</small></strong></div><div class="merchant-commercial-preview__result${reached ? ' is-good' : ''}">${icon(reached ? 'check' : 'info', 14)}<span>${freeDeliveryEnabled ? (reached ? `بلغ الطلب حد ${digits(freeDeliveryThreshold)} د.أ؛ يظهر للزبون أن حصة متجرك من التوصيل مجانية.` : `يحتاج الزبون إلى ${digits(Math.max(freeDeliveryThreshold - subtotal, 0))} د.أ إضافية من متجرك.`) : 'يبقى التوصيل محسوبًا حسب المنطقة وجدول الشحن المعتمد.'}</span></div></section>`;
  };
  const freeDeliveryPage = () => {
    if (state === 'loading') return header('التوصيل المجاني') + loading();
    if (runtimeStates.includes(state)) return header('التوصيل المجاني') + runtime(state);
    return `${header('التوصيل المجاني')}<main class="merchant-commercial-main">${hero('خلّي شحنك', 'أوضح.', 'فعّل العرض لطلبات متجرك وحدد من أي قيمة شراء يتحمل المتجر حصته من أجرة التوصيل.', 'truck', freeDeliveryEnabled ? 'مفعّل' : 'متوقف', 'على قطع متجرك فقط')}${feedback()}<section class="merchant-commercial-panel" aria-labelledby="free-delivery-title"><div class="merchant-commercial-panel__head"><div><span class="merchant-commercial-eyebrow">إعداد المتجر</span><h2 id="free-delivery-title">توصيل مجاني من متجرك</h2></div><span class="merchant-commercial-status ${freeDeliveryEnabled ? '' : 'merchant-commercial-status--off'}">${icon(freeDeliveryEnabled ? 'check' : 'x', 13)}${freeDeliveryEnabled ? 'مفعّل' : 'متوقف'}</span></div><p>يظهر العرض للزبون عندما يبلغ مجموع قطعك الحد الذي تختاره. الطلب متعدد التجار يحسب حصة كل متجر وحده.</p><div class="merchant-commercial-control"><span class="merchant-commercial-control__copy"><b>إظهار التوصيل المجاني</b><small>${freeDeliveryEnabled ? 'العرض ظاهر على متجرك وقطعك.' : 'لا يظهر أي وعد بالتوصيل المجاني.'}</small></span><button class="merchant-commercial-switch" type="button" data-action="toggle-free" aria-pressed="${freeDeliveryEnabled}" aria-label="تفعيل التوصيل المجاني"></button></div><label class="merchant-commercial-field"><span>الحد الأدنى للشراء من متجرك</span><span class="merchant-commercial-input-row"><input id="free-delivery-threshold" type="number" min="0" step="1" value="${digits(freeDeliveryThreshold)}" inputmode="decimal" dir="ltr" aria-describedby="free-delivery-hint"><b class="merchant-commercial-input-unit">د.أ</b></span><small id="free-delivery-hint">قيمة توضيحية للمعاينة؛ يحدد صاحب المشروع جدول الأجور وقواعد الطلب متعدد التجار قبل التشغيل.</small></label>${freePreview()}<div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="button" data-action="save-free">حفظ إعداد المتجر${icon('check', 16)}</button><button class="merchant-commercial-secondary" type="button" data-action="home">رجوع</button></div></section>${privacy('التوصيل المجاني لا يغيّر سعر القطع ولا يلغي شرط تأكيد التاجر لتوفّرها.')}</main>${dock('')}`;
  };

  const offerProducts = [
    { id: 'headlight', name: 'مصباح أمامي يمين', fit: 'Hyundai Elantra 2011–2015', image: 'offer-headlight.webp', original: 95, price: 79, ends: '30 تشرين الثاني', status: 'active' },
    { id: 'shock', name: 'مساعدات أمامية', fit: 'Kia Sportage 2016–2019', image: 'offer-shock.webp', original: 338, price: 309, ends: '15 كانون الأول', status: 'active' }
  ];
  let offers = offerProducts.map(item => ({ ...item }));
  const offerCard = offer => `<article class="merchant-commercial-card merchant-commercial-offer-card"><div class="merchant-commercial-card__main"><span class="merchant-commercial-card__media"><img src="${image(offer.image)}" alt="" loading="lazy">${offer.status === 'active' ? '<span>عرض</span>' : ''}</span><div class="merchant-commercial-card__copy"><div class="merchant-commercial-card__topline"><span>${offer.status === 'active' ? 'ساري الآن' : 'انتهى العرض'}</span><span class="merchant-commercial-status ${offer.status === 'active' ? '' : 'merchant-commercial-status--warm'}">${icon(offer.status === 'active' ? 'tag' : 'clock', 11)}${offer.status === 'active' ? 'خصم' : 'منتهي'}</span></div><h3>${esc(offer.name)}</h3><p>${esc(offer.fit)}</p><div class="merchant-commercial-offer-price"><strong dir="ltr">${money(offer.price)}</strong><small>د.أ</small><s dir="ltr">${money(offer.original)} د.أ</s></div><span class="merchant-commercial-offer-expiry">${icon('clock', 12)}${offer.status === 'active' ? 'ساري حتى ' + offer.ends : 'عاد السعر الأصلي'}</span></div></div><div class="merchant-commercial-offer-actions"><button class="merchant-commercial-secondary" type="button" data-action="edit-offer" data-id="${offer.id}" ${offer.status !== 'active' ? 'disabled' : ''}>${icon('edit', 14)}تعديل</button><button class="${offer.status === 'active' ? 'merchant-commercial-danger' : 'merchant-commercial-secondary'}" type="button" data-action="${offer.status === 'active' ? 'stop-offer' : 'restore-offer'}" data-id="${offer.id}">${icon(offer.status === 'active' ? 'x' : 'retry', 14)}${offer.status === 'active' ? 'إيقاف العرض' : 'معاينة الإعادة'}</button></div></article>`;
  const offerEditor = () => {
    if (!offerEditorOpen) return '';
    const current = offers.find(item => item.id === offerEditingId) || offers[0];
    return `<div class="merchant-commercial-modal-backdrop" data-action="close-offer-editor"></div><section class="merchant-commercial-sheet" role="dialog" aria-modal="true" aria-labelledby="offer-editor-title"><div class="merchant-commercial-sheet__handle"></div><div class="merchant-commercial-sheet__head"><div><small>ميزة العروض</small><h2 id="offer-editor-title">${offerEditingId ? 'عدّل العرض' : 'أنشئ عرضًا واضحًا.'}</h2></div><button class="merchant-commercial-sheet__close" type="button" data-action="close-offer-editor" aria-label="إغلاق">${icon('x', 19)}</button></div><p class="merchant-commercial-sheet__copy">يظهر سعر العرض مع السعر الأصلي وتاريخ النهاية. إذا انتهت المدة يعود السعر الأصلي تلقائيًا.</p><form id="merchant-offer-form"><label class="merchant-commercial-field"><span>القطعة</span><select name="product">${offers.map(item => `<option value="${item.id}" ${item.id === current.id ? 'selected' : ''}>${esc(item.name)} · ${money(item.original)} د.أ</option>`).join('')}</select></label><label class="merchant-commercial-field"><span>سعر العرض</span><span class="merchant-commercial-input-row"><input name="price" type="number" min="0.01" step="0.01" value="${digits(current.price)}" dir="ltr" required><b class="merchant-commercial-input-unit">د.أ</b></span></label><label class="merchant-commercial-field"><span>تاريخ انتهاء العرض</span><input name="ends" value="${esc(current.ends)}" placeholder="مثال: 30 تشرين الثاني" required></label><p class="merchant-commercial-notice merchant-commercial-notice--warm">${icon('shield', 15)}<span>العروض متاحة حسب الباقة. السعر النهائي يُحفظ في الطلب إذا أكّد الزبون قبل انتهاء العرض.</span></p><p id="offer-form-error" class="merchant-commercial-notice merchant-commercial-notice--error" hidden>${icon('alert', 15)}<span></span></p><div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="submit">حفظ العرض${icon('check', 16)}</button><button class="merchant-commercial-secondary" type="button" data-action="close-offer-editor">إلغاء</button></div></form></section>`;
  };
  const offersPage = () => {
    if (params.get('plan') === 'free' || requestedState === 'locked') return `${header('إدارة العروض')}<main class="merchant-commercial-main">${hero('العروض تحتاج', 'باقة تدعمها.', 'قارن الباقات من مساحة التاجر واطلب الترقية يدويًا. لا نفتح إنشاء عرض قبل تأكيد الميزة.', 'tag', 'مقفلة', 'حسب الباقة')}${runtime('permission')}</main>${dock('offers')}`;
    if (state === 'loading') return header('إدارة العروض') + loading();
    if (runtimeStates.includes(state)) return header('إدارة العروض') + runtime(state);
    const list = state === 'empty' ? [] : (state === 'expired' ? offers.map(item => ({ ...item, status: 'expired' })) : offers);
    return `${header('إدارة العروض')}<main class="merchant-commercial-main">${hero('خلّي السعر', 'يتحرّك بذكاء.', 'أنشئ عرضًا على قطعة من متجرك، اترك السعر الأصلي ظاهرًا، وأوقف العرض عندما تحتاج.', 'tag', `${list.filter(item => item.status === 'active').length} سارية`, 'العروض على قطعك')}${feedback()}<section class="merchant-commercial-summary" aria-label="ملخص العروض"><span><b>${digits(list.filter(item => item.status === 'active').length)}</b><small>سارية الآن</small></span><i></i><span><b>${digits(list.filter(item => item.status !== 'active').length)}</b><small>منتهية</small></span><i></i><span><b>${digits(offers.length)}</b><small>كل العروض</small></span></section><div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="button" data-action="new-offer">${icon('plus', 16)}أنشئ عرضًا</button><button class="merchant-commercial-secondary" type="button" data-action="customer-offers">كيف يظهر؟</button></div><section class="merchant-commercial-toolbar" aria-labelledby="merchant-offers-list-title"><div class="merchant-commercial-toolbar__head"><div><span class="merchant-commercial-eyebrow">إدارة الأسعار</span><h2 id="merchant-offers-list-title">عروضك <em>واضحة.</em></h2></div><strong>${digits(list.length)} عروض</strong></div></section>${list.length ? `<div class="merchant-commercial-list" aria-live="polite">${list.map(offerCard).join('')}</div>` : `<section class="merchant-commercial-empty"><span>${icon('tag', 29)}</span><h2>ما عندك عروض سارية</h2><p>أنشئ أول عرض إذا كانت باقتك تدعم الميزة، وسيظهر للزبون مع السعر الأصلي وتاريخ الانتهاء.</p><button class="merchant-commercial-primary" type="button" data-action="new-offer">${icon('plus', 16)}أنشئ أول عرض</button></section>`}${privacy('انتهاء العرض يعيد السعر الأصلي تلقائيًا؛ لا نحذف القطعة ولا نغيّر توفرها.')}</main>${dock('offers')}${offerEditor()}`;
  };

  const supplierProducts = [
    { id: 'sup-1', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'فحمات فرامل أمامية', fit: 'Toyota Corolla 2015–2018', oem: '04465-0D180', image: 'offer-placeholder.webp', min: 10, tiers: [[10, 18.2], [50, 16.8], [100, 15.5]], discount: 'خصم 8%', expiry: 'حتى 30 تشرين الثاني' },
    { id: 'sup-2', supplier: 'مستودع العجل', area: 'الزرقاء · المنطقة الحرة', item: 'مساعدات أمامية', fit: 'Kia Sportage 2016–2019', oem: '54650-D9000', image: 'offer-shock.webp', min: 6, tiers: [[6, 26], [24, 24.5], [60, 22.8]], discount: '', expiry: '' },
    { id: 'sup-3', supplier: 'الشام للتوريد', area: 'إربد · الحي الشرقي', item: 'مصباح أمامي يمين', fit: 'Hyundai Elantra 2011–2015', oem: '92102-3X000', image: 'offer-headlight.webp', min: 2, tiers: [[2, 338], [6, 325], [12, 309]], discount: 'خصم 5%', expiry: 'حتى 15 كانون الأول' }
  ];
  const supplierProductMatches = item => !supplierQuery.trim() || [item.supplier, item.item, item.fit, item.oem].join(' ').toLowerCase().includes(supplierQuery.trim().toLowerCase());
  const supplierFiltered = () => supplierProducts.filter(item => supplierProductMatches(item) && (supplierFilter === 'all' || (supplierFilter === 'discounted' && item.discount) || (supplierFilter === 'low-min' && item.min <= 6)));
  const supplierCard = item => {
    const discount = item.discount ? item.discount.replace(/^خصم\s*/, '−').replace('%', '٪') : '';
    const expiry = item.expiry ? item.expiry.replace(/^حتى\s*/, 'الخصم لـ ') : '';
    return `<article class="sup-card merchant-commercial-supplier-card"><span class="sup-photo"><img src="${image(item.image)}" alt="" loading="lazy">${discount ? `<span class="sup-pct">${esc(discount)}</span>` : ''}</span><b class="sup-name">${esc(item.item)}</b><span class="sup-from">${icon('supply', 13)}${esc(item.supplier)}</span><span class="sup-fit">${esc(item.fit)} · OEM <b dir="ltr">${esc(item.oem)}</b></span><ul class="sup-tiers" aria-label="شرائح سعر ${esc(item.item)}">${item.tiers.map(tier => `<li><span>من ${digits(tier[0])} قطع</span><b><span class="num" dir="ltr">${money(tier[1])}</span> <small>د.أ / قطعة</small></b></li>`).join('')}</ul>${expiry ? `<span class="sup-ends">${icon('clock', 12)}${esc(expiry)}</span>` : ''}<button type="button" class="sup-go" data-action="supplier-order" data-id="${item.id}"><span>اطلب من المورد</span><span class="supplier-cta-mark">${icon('chevron', 14)}</span></button></article>`;
  };
  const supplierOrderSheet = () => {
    const item = supplierProducts.find(product => product.id === supplierOrderProduct);
    if (!item) return '';
    return `<div class="merchant-commercial-modal-backdrop" data-action="close-supplier-order"></div><section class="merchant-commercial-sheet" role="dialog" aria-modal="true" aria-labelledby="supplier-order-title"><div class="merchant-commercial-sheet__handle"></div><div class="merchant-commercial-sheet__head"><div><small>طلب توريد من مورد</small><h2 id="supplier-order-title">${esc(item.item)}</h2></div><button class="merchant-commercial-sheet__close" type="button" data-action="close-supplier-order" aria-label="إغلاق">${icon('x', 19)}</button></div><p class="merchant-commercial-sheet__copy">${esc(item.supplier)} · ${esc(item.area)}. السعر يتحدد حسب الكمية، والحد الأدنى لكل صنف مستقل.</p><div class="merchant-commercial-sheet__summary"><span>الحد الأدنى</span><b dir="ltr">${digits(item.min)} قطع</b><span>يبدأ السعر من</span><b dir="ltr">${money(item.tiers[0][1])} د.أ / قطعة</b></div><form id="supplier-order-form"><label class="merchant-commercial-field"><span>الكمية المطلوبة</span><input name="quantity" type="number" min="${item.min}" step="1" value="${item.min}" dir="ltr" required><small>أدخل كمية تحقق الحد الأدنى لهذا الصنف.</small></label><p class="merchant-commercial-notice merchant-commercial-notice--warm">${icon('info', 15)}<span>الدفع، التسليم، والنقص أو التالف يتم الاتفاق عليها بينك وبين المورد خارج Spary.</span></p><div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="submit">أضف إلى سلة التوريد${icon('send', 16)}</button><button class="merchant-commercial-secondary" type="button" data-action="close-supplier-order">إلغاء</button></div></form></section>`;
  };
  const suppliersPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('سوق الموردين')}${runtime('permission')}`;
    if (state === 'loading') return header('سوق الموردين') + loading();
    if (state === 'error' || state === 'offline') return header('سوق الموردين') + runtime(state);
    const list = state === 'empty' ? [] : supplierFiltered();
    return `${header('سوق الموردين')}<main class="merchant-commercial-main">${hero('اشترِ بالجملة', 'بوضوح.', 'تصفح بضاعة الموردين المقبولين، شوف الحد الأدنى وشرائح السعر، ثم ابدأ طلب توريد واضح.', 'box', 'للتاجر المقبول', 'السوق خاص بالتوريد')}${feedback()}<div class="merchant-commercial-notice">${icon('shield', 15)}<span><b>بيانات الموردين محمية</b><br>هذه الأسعار لا تظهر للزبون، والوصول الحقيقي يقرره الخادم.</span></div><div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="button" data-action="supplier-orders">طلبات التوريد${icon('chevron', 15)}</button><button class="merchant-commercial-secondary" type="button" data-action="home">متجري</button></div><section class="merchant-commercial-toolbar" aria-labelledby="supplier-market-title"><div class="merchant-commercial-toolbar__head"><div><span class="merchant-commercial-eyebrow">توريد متجرك</span><h2 id="supplier-market-title">منتجات <em>الموردين.</em></h2></div><strong>${digits(list.length)} أصناف</strong></div><div class="merchant-commercial-search-row"><label class="merchant-commercial-search">${icon('search', 17)}<input id="supplier-market-search" type="search" value="${esc(supplierQuery)}" placeholder="اسم القطعة أو OEM" aria-label="ابحث في سوق الموردين"></label><select id="supplier-market-sort" aria-label="ترتيب السوق"><option value="recent">الأحدث</option><option value="min">الحد الأدنى</option></select></div><div class="merchant-commercial-tabs" role="tablist" aria-label="فلاتر سوق الموردين">${[['all', 'الكل', supplierProducts.length], ['discounted', 'عليه خصم', supplierProducts.filter(item => item.discount).length], ['low-min', 'حد أدنى أقل', supplierProducts.filter(item => item.min <= 6).length]].map(([value, label, count]) => `<button type="button" role="tab" aria-selected="${supplierFilter === value}" data-action="supplier-filter" data-value="${value}">${label}<small>${digits(count)}</small></button>`).join('')}</div></section><section class="merchant-commercial-list" aria-label="منتجات الموردين" aria-live="polite">${list.length ? list.map(supplierCard).join('') : `<section class="merchant-commercial-empty"><span>${icon('box', 29)}</span><h2>${supplierQuery ? 'ما لقينا صنف مطابق' : 'سوق الموردين هادئ'}</h2><p>${supplierQuery ? 'جرّب اسم القطعة أو رقم OEM مختلف.' : 'سيظهر هنا كتالوج الموردين المقبولين عندما يكون متاحًا لحسابك.'}</p>${supplierQuery ? '<button class="merchant-commercial-secondary" type="button" data-action="clear-supplier-search">مسح البحث</button>' : ''}</section>`}</section>${privacy('لا يوجد دفع أو إثبات استلام داخل المنصة؛ الطلب يربطك بالمورد، وتكملان الاتفاق خارج Spary.')}</main>${dock('')}${supplierOrderSheet()}`;
  };

  const supplierOrders = [
    { id: '2048', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'فحمات فرامل أمامية', qty: 20, total: 336, status: 'pending', image: 'offer-placeholder.webp', when: 'منذ 18 دقيقة' },
    { id: '2039', supplier: 'مستودع العجل', area: 'الزرقاء · المنطقة الحرة', item: 'مساعدات أمامية', qty: 24, total: 588, status: 'accepted', image: 'offer-shock.webp', when: 'أمس' },
    { id: '2022', supplier: 'الشام للتوريد', area: 'إربد · الحي الشرقي', item: 'مصباح أمامي يمين', qty: 6, total: 1950, status: 'delivered', image: 'offer-headlight.webp', when: 'قبل 4 أيام' }
  ];
  const orderMeta = {
    pending: { label: 'بانتظار رد المورد', tone: 'warm', icon: 'clock' },
    accepted: { label: 'قبله المورد', tone: 'good', icon: 'check' },
    delivering: { label: 'قيد التسليم', tone: 'neutral', icon: 'truck' },
    delivered: { label: 'تم التسليم', tone: 'good', icon: 'check' },
    declined: { label: 'اعتذر المورد', tone: 'error', icon: 'x' }
  };
  if (screen === 'MER-12' && params.get('created') === '1') {
    const groups = window.SparyShopping?.read('supplyOrder', []);
    if (Array.isArray(groups)) supplierOrders.splice(0, supplierOrders.length, ...groups.flatMap((group, groupIndex) => group.items.map((entry, index) => ({
      id: `P-${groupIndex + 1}-${index + 1}`, supplier: group.name, area: group.area,
      item: entry.product?.title || entry.title || 'صنف توريد', qty: entry.qty,
      total: entry.qty * entry.tiers.reduce((price, tier) => entry.qty >= tier[0] ? tier[1] : price, entry.tiers[0][1]),
      status: 'pending', image: entry.product?.pic || 'hero-pads.webp', when: 'الآن · معاينة محلية'
    }))));
  }
  const orderVisible = () => {
    const list = state === 'empty' ? [] : state === 'accepted' ? supplierOrders.filter(order => ['accepted', 'delivering'].includes(order.status)) : state === 'delivered' ? supplierOrders.filter(order => order.status === 'delivered') : state === 'declined' ? supplierOrders.filter(order => order.status === 'declined') : supplierOrders;
    if (orderFilter === 'pending') return list.filter(order => order.status === 'pending');
    if (orderFilter === 'active') return list.filter(order => ['accepted', 'delivering'].includes(order.status));
    if (orderFilter === 'closed') return list.filter(order => ['delivered', 'declined'].includes(order.status));
    return list;
  };
  const supplierOrderCard = order => {
    const meta = orderMeta[order.status] || orderMeta.pending;
    return `<article class="merchant-commercial-card"><div class="merchant-commercial-card__main"><span class="merchant-commercial-card__media"><img src="${image(order.image)}" alt="" loading="lazy"></span><div class="merchant-commercial-card__copy"><div class="merchant-commercial-card__topline"><span>طلب <b dir="ltr">${digits(order.id)}</b> · ${esc(order.when)}</span><span class="merchant-commercial-status merchant-commercial-status--${meta.tone === 'good' ? '' : meta.tone === 'warm' ? 'warm' : meta.tone === 'error' ? 'error' : 'neutral'}">${icon(meta.icon, 11)}${meta.label}</span></div><h3>${esc(order.item)}</h3><p>${esc(order.supplier)} · ${esc(order.area)}</p><span class="merchant-commercial-card__meta"><b dir="ltr">${digits(order.qty)} قطع</b><span dir="ltr">${money(order.total)} د.أ تقديري</span></span></div></div><div class="merchant-commercial-card__divider"></div><div class="merchant-commercial-card__footer"><span>${icon('shield', 13)}الدفع والتسليم خارج المنصة</span><button class="merchant-commercial-${order.status === 'pending' ? 'primary' : 'secondary'}" type="button" data-action="open-supplier-order" data-id="${order.id}">${order.status === 'pending' ? 'راجع الطلب' : 'عرض التفاصيل'}${icon('chevron', 14)}</button></div></article>`;
  };
  const supplierOrderDetail = () => {
    const order = supplierOrders.find(item => item.id === selectedOrderId);
    if (!order) return '';
    const meta = orderMeta[order.status] || orderMeta.pending;
    return `<div class="merchant-commercial-modal-backdrop" data-action="close-supplier-order-detail"></div><section class="merchant-commercial-sheet" role="dialog" aria-modal="true" aria-labelledby="supplier-order-detail-title"><div class="merchant-commercial-sheet__handle"></div><div class="merchant-commercial-sheet__head"><div><small>طلب توريد</small><h2 id="supplier-order-detail-title">طلب <span dir="ltr">${digits(order.id)}</span></h2></div><button class="merchant-commercial-sheet__close" type="button" data-action="close-supplier-order-detail" aria-label="إغلاق">${icon('x', 19)}</button></div><div class="merchant-commercial-status merchant-commercial-status--${meta.tone === 'good' ? '' : meta.tone === 'warm' ? 'warm' : meta.tone === 'error' ? 'error' : 'neutral'}">${icon(meta.icon, 13)}${meta.label}</div><p class="merchant-commercial-sheet__copy"><b>${esc(order.item)}</b> · ${esc(order.supplier)} · ${esc(order.area)}</p><div class="merchant-commercial-sheet__summary"><span>الكمية</span><b dir="ltr">${digits(order.qty)} قطع</b><span>الإجمالي التقديري</span><b dir="ltr">${money(order.total)} د.أ</b></div><p class="merchant-commercial-notice ${order.status === 'pending' ? 'merchant-commercial-notice--warm' : ''}">${icon(order.status === 'pending' ? 'clock' : 'info', 15)}<span>${order.status === 'pending' ? 'بانتظار قرار المورد. لا نعتبر الطلب مؤكدًا قبل قبوله.' : 'التواصل، الدفع، التسليم، والنقص أو التالف يتم الاتفاق عليها بينك وبين المورد خارج Spary.'}</span></p><div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="button" data-action="go-market">اطلب صنفًا آخر${icon('chevron', 15)}</button><button class="merchant-commercial-secondary" type="button" data-action="close-supplier-order-detail">إغلاق</button></div>${privacy('لا يوجد إجراء لإثبات الاستلام أو تقييم المورد في الإصدار الأول.')}</section>`;
  };
  const supplierOrdersPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('طلبات الموردين')}${runtime('permission')}`;
    if (state === 'loading') return header('طلبات الموردين') + loading();
    if (state === 'error' || state === 'offline') return header('طلبات الموردين') + runtime(state);
    const list = orderVisible();
    return `${header('طلبات الموردين')}<main class="merchant-commercial-main">${hero('طلبات التوريد،', 'تحت السيطرة.', 'تابع طلباتك من الموردين المقبولين: القرار، الكمية، والحالة حتى التسليم خارج المنصة.', 'list', `${digits(supplierOrders.filter(order => order.status === 'pending').length)} بانتظار الرد`, 'من الموردين')}<nav class="merchant-orders-route-switcher" aria-label="مساحة الطلبات" role="tablist"><button type="button" role="tab" aria-selected="false" data-action="go-customer-orders"><span>طلبات الزبائن</span><small>الرد على طلبات قطع متجرك</small></button><button type="button" role="tab" aria-selected="true" class="is-active"><span>طلبات الموردين</span><small>متابعة طلبات التوريد</small></button></nav>${feedback()}<section class="merchant-commercial-summary" aria-label="ملخص طلبات الموردين"><span><b>${digits(supplierOrders.filter(order => order.status === 'pending').length)}</b><small>بانتظار الرد</small></span><i></i><span><b>${digits(supplierOrders.filter(order => ['accepted', 'delivering'].includes(order.status)).length)}</b><small>قيد التوريد</small></span><i></i><span><b>${digits(supplierOrders.filter(order => ['delivered', 'declined'].includes(order.status)).length)}</b><small>مغلقة</small></span></section><div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="button" data-action="go-market">${icon('plus', 16)}اطلب من مورد</button><button class="merchant-commercial-secondary" type="button" data-action="filter-info">كيف يعمل؟</button></div><section class="merchant-commercial-toolbar" aria-labelledby="supplier-orders-title"><div class="merchant-commercial-toolbar__head"><div><span class="merchant-commercial-eyebrow">سجل التوريد</span><h2 id="supplier-orders-title">طلباتك <em>واضحة.</em></h2></div><strong>${digits(list.length)} طلب</strong></div><div class="merchant-commercial-tabs" role="tablist" aria-label="فلترة طلبات الموردين">${[['all', 'كل الطلبات', supplierOrders.length], ['pending', 'بانتظار الرد', supplierOrders.filter(order => order.status === 'pending').length], ['active', 'قيد التوريد', supplierOrders.filter(order => ['accepted', 'delivering'].includes(order.status)).length], ['closed', 'مغلقة', supplierOrders.filter(order => ['delivered', 'declined'].includes(order.status)).length]].map(([value, label, count]) => `<button type="button" role="tab" aria-selected="${orderFilter === value}" data-action="order-filter" data-value="${value}">${label}<small>${digits(count)}</small></button>`).join('')}</div></section><section class="merchant-commercial-list" aria-label="طلبات التاجر من الموردين" aria-live="polite">${list.length ? list.map(supplierOrderCard).join('') : `<section class="merchant-commercial-empty"><span>${icon('list', 29)}</span><h2>${orderFilter === 'all' ? 'ما عندك طلبات توريد' : 'ما في طلبات بهالحالة'}</h2><p>${orderFilter === 'all' ? 'لما تختار صنفًا من سوق الموردين، يظهر طلبك هنا حتى يردّ المورد.' : 'بدّل الفلتر حتى تشوف الطلبات المسجلة.'}</p><button class="merchant-commercial-primary" type="button" data-action="go-market">${icon('box', 16)}افتح سوق الموردين</button></section>`}</section>${privacy('المورد وأسعاره لا يظهران للزبون. الدفع، التسليم، النقص والتالف خارج المنصة.')}</main>${dock('')}${supplierOrderDetail()}`;
  };

  const page = () => {
    if (screen === 'MER-08') return freeDeliveryPage();
    if (screen === 'MER-10') return offersPage();
    if (screen === 'MER-11') return suppliersPage();
    return supplierOrdersPage();
  };

  const render = () => { app.innerHTML = `<div class="merchant-commercial-shell${runtimeStates.includes(state) || state === 'loading' ? ' is-runtime' : ''}">${page()}</div>`; };
  const showToast = message => { toast = message; render(); window.setTimeout(() => { toast = ''; render(); }, 3600); };

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const id = button.dataset.id;
    if (action === 'back' || action === 'home') return goHome();
    if (action === 'parts') return go('../MER-04-merchant-parts/index.html?from=merchant-commercial');
    if (action === 'orders') return goOrders();
    if (action === 'go-customer-orders') return go('../MER-07-merchant-orders/index.html?from=merchant-orders');
    if (action === 'supplier-orders') return goSupplierOrders();
    if (action === 'offers') return goOffers();
    if (action === 'account') return goAccount();
    if (action === 'notifications') return go('../SH-07-notifications/index.html?from=merchant-commercial&role=merchant');
    if (action === 'retry') { state = 'loading'; render(); return window.setTimeout(() => { state = 'default'; showToast('رجعت آخر حالة محفوظة.'); }, 650); }
    if (action === 'toggle-free') { freeDeliveryEnabled = !freeDeliveryEnabled; render(); return; }
    if (action === 'save-free') return showToast(freeDeliveryEnabled ? `تم حفظ التوصيل المجاني من ${digits(freeDeliveryThreshold)} د.أ.` : 'تم إيقاف التوصيل المجاني من متجرك.');
    if (action === 'new-offer' && params.get('plan') !== 'free') { offerEditorOpen = true; offerEditingId = null; return render(); }
    if (action === 'edit-offer') { offerEditorOpen = true; offerEditingId = id; return render(); }
    if (action === 'close-offer-editor') { offerEditorOpen = false; offerEditingId = null; return render(); }
    if (action === 'stop-offer') { const item = offers.find(offer => offer.id === id); if (item) item.status = 'expired'; return showToast('أوقفنا العرض؛ سيعود السعر الأصلي للزبون.'); }
    if (action === 'restore-offer') return showToast('يمكن إنشاء عرض جديد من القطعة بعد مراجعة الباقة.');
    if (action === 'customer-offers') return go('../CUS-04-offers/index.html?from=merchant-offers');
    if (action === 'supplier-filter') { supplierFilter = button.dataset.value || 'all'; return render(); }
    if (action === 'clear-supplier-search') { supplierQuery = ''; return render(); }
    if (action === 'supplier-order') { supplierOrderProduct = id; return render(); }
    if (action === 'close-supplier-order') { supplierOrderProduct = null; return render(); }
    if (action === 'order-filter') { orderFilter = button.dataset.value || 'all'; return render(); }
    if (action === 'open-supplier-order') { selectedOrderId = id; return render(); }
    if (action === 'close-supplier-order-detail') { selectedOrderId = null; return render(); }
    if (action === 'go-market') return goMarket();
    if (action === 'filter-info') return showToast('الفلاتر تفصل طلبات بانتظار الرد عن الطلبات النشطة والمغلقة.');
  });

  app.addEventListener('input', event => {
    if (event.target.id === 'free-delivery-threshold') { freeDeliveryThreshold = Math.max(0, Number(event.target.value) || 0); const preview = app.querySelector('.merchant-commercial-preview'); if (preview) { const temp = freePreview(); preview.replaceWith(new DOMParser().parseFromString(temp, 'text/html').body.firstElementChild); } }
    if (event.target.id === 'supplier-market-search') { supplierQuery = event.target.value; const list = app.querySelector('.merchant-commercial-list'); if (list) { const filtered = supplierFiltered(); list.innerHTML = filtered.length ? filtered.map(supplierCard).join('') : `<section class="merchant-commercial-empty"><span>${icon('search', 29)}</span><h2>ما لقينا صنف مطابق</h2><p>جرّب اسم القطعة أو رقم OEM مختلف.</p><button class="merchant-commercial-secondary" type="button" data-action="clear-supplier-search">مسح البحث</button></section>`; } }
  });

  app.addEventListener('submit', event => {
    if (event.target.id === 'merchant-offer-form') {
      event.preventDefault();
      const data = new FormData(event.target);
      const product = offers.find(item => item.id === data.get('product')) || offers[0];
      const price = Number(data.get('price'));
      const error = app.querySelector('#offer-form-error');
      if (!price || price >= product.original) { if (error) { error.hidden = false; error.querySelector('span').textContent = `سعر العرض يجب أن يكون أقل من ${money(product.original)} د.أ.`; } return; }
      product.price = price; product.ends = data.get('ends') || product.ends; product.status = 'active';
      offerEditorOpen = false; offerEditingId = null; offerSaved = true; showToast('تم حفظ العرض للمعاينة؛ سيظهر للزبون حتى تاريخ النهاية.');
    }
    if (event.target.id === 'supplier-order-form') {
      event.preventDefault();
      const item = supplierProducts.find(product => product.id === supplierOrderProduct);
      const quantity = Number(new FormData(event.target).get('quantity'));
      if (!item || quantity < item.min) return;
      const groups = window.SparyShopping.read('supply', []);
      let group = groups.find(group => group.id === item.id);
      const id = 1000 + Number(item.id.replace('sup-', ''));
      if (!group) { group = {id:item.id,name:item.supplier,area:item.area,items:[]}; groups.push(group); }
      const existing = group.items.find(entry => entry.id === id);
      if (existing) existing.qty += quantity;
      else group.items.push({id,qty:quantity,min:item.min,tiers:item.tiers,product:{id,title:item.item,cars:item.fit,brand:'جملة',pic:item.image === 'offer-placeholder.webp' ? 'hero-pads.webp' : item.image}});
      window.SparyShopping.save('supply', groups);
      supplierOrderProduct = null;
      window.SparyShopping.go('pages/CUS-05-cart/index.html', {account:'dual',role:'merchant',mode:'merchant',state:'default'});
    }
  });

  render();
})();
