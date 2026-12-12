'use strict';

(() => {
  const app = document.querySelector('#merchant-commercial-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const screen = app.dataset.screen || 'MER-08';
  const SUPPLIER_RESPONSE_WINDOW_MINUTES = 60;
  const requestedState = params.get('state') || 'default';
  const runtimeStates = ['loading', 'error', 'offline', 'permission', 'unauthorized'];
  let state = runtimeStates.includes(requestedState) ? requestedState : requestedState;
  let toast = params.get('created') === '1' ? 'تم تجهيز طلب التوريد للمعاينة.' : '';
  let freeDeliveryEnabled = params.get('enabled') !== '0';
  let freeDeliveryThreshold = Number(params.get('threshold')) || 100;
  const merchantId = params.get('merchant') || 'nash';
  const merchantAdsStorageKey = 'spary-merchant-ads-v1';
  const defaultMerchantAds = {
    nash: [
      { id: 'nash-demo-1', title: 'اشترِ 5 قطع واحصل على خصم 2%', description: 'عرض خاص على طلباتك من متجر النشامى.', image: 'offers/offer-2.webp', status: 'active' }
    ]
  };
  const readMerchantAds = () => {
    try {
      const stored = JSON.parse(localStorage.getItem(merchantAdsStorageKey) || 'null');
      return stored && typeof stored === 'object' ? stored : JSON.parse(JSON.stringify(defaultMerchantAds));
    } catch { return JSON.parse(JSON.stringify(defaultMerchantAds)); }
  };
  const saveMerchantAds = value => {
    try { localStorage.setItem(merchantAdsStorageKey, JSON.stringify(value)); } catch {}
  };
  let merchantAds = readMerchantAds();
  let announcementImage = 'offers/offer-2.webp';
  let announcementDraft = { title: '', description: '' };
  let announcementJustSaved = false;
  let offerEditorOpen = screen === 'MER-10' && (params.get('mode') === 'new' || requestedState === 'new');
  let offerEditingId = null;
  let offerSaved = false;
  let supplierDirectoryQuery = '';
  let supplierMarketQuery = '';
  let supplierMarketFilter = ['all', 'discounted', 'bonus'].includes(params.get('filter')) ? params.get('filter') : 'all';
  let supplierMarketFilterOpen = false;
  const supplierMarketFilterFields = [
    { key: 'category', label: 'الفئات', all: 'كل الفئات' },
    { key: 'brand', label: 'الماركة', all: 'كل الماركات' },
    { key: 'model', label: 'الموديل', all: 'كل الموديلات' },
    { key: 'years', label: 'سنوات الصنع', all: 'كل السنوات' },
    { key: 'manufacturer', label: 'الشركة المصنعة', all: 'كل الشركات' },
    { key: 'authenticity', label: 'الأصالة', all: 'كل الخيارات' },
    { key: 'condition', label: 'حالة القطعة', all: 'جديدة ومستعملة' },
    { key: 'origin', label: 'بلد المنشأ', all: 'كل البلدان' }
  ];
  const supplierMarketFilterDefaults = Object.fromEntries(supplierMarketFilterFields.map(field => [field.key, 'all']));
  let supplierMarketAdvanced = { ...supplierMarketFilterDefaults };
  let supplierDetailQuery = '';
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
  const adImage = value => String(value || '').startsWith('data:') ? value : image(value || 'offers/offer-2.webp');
  const currentMerchantAds = () => Array.isArray(merchantAds[merchantId]) ? merchantAds[merchantId] : [];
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
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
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
    gift: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M12 10v10M3 7h18v3H3zM12 7H8.5a2.5 2.5 0 1 1 2.5-2.5V7ZM12 7h3.5A2.5 2.5 0 1 0 13 4.5V7Z"/>',
    cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9h.01M18 15h.01"/>',
    retry: '<path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 1 14.2 4.9L20 16M20 20v-4h-4"/>'
  };
  const icon = (name, size = 18, className = '') => `<svg class="merchant-commercial-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;

  const go = path => { window.location.assign(new URL(path, location.href).toString()); };
  const goHome = () => go('../MER-02-merchant-space/index.html?from=merchant-commercial');
  const goMarket = () => go('../MER-11-supplier-market/index.html?from=merchant-commercial');
  const goSupplierMarket = () => go('../MER-11-supplier-market/index.html?view=market&from=merchant-commercial');
  const goOrders = () => go('../MER-07-merchant-orders/index.html?from=merchant-commercial');
  const goSupplierOrders = () => go('../MER-12-supplier-orders/index.html?state=default&from=merchant-commercial');
  const goOffers = () => go('../MER-10-offers/index.html?from=merchant-commercial');
  const goAccount = () => go('../SH-05-account/index.html?state=logged&from=merchant-commercial');
  const goBack = () => {
    if (screen === 'MER-13') return goMarket();
    if (screen === 'MER-14') {
      const sourceItem = supplierProducts.find(item => item.id === params.get('part'));
      return go(`../MER-13-merchant-supplier/index.html?supplier=${encodeURIComponent(sourceItem?.supplierId || 'elite')}&from=merchant-supplier-part`);
    }
    return goHome();
  };

  const header = (title, backLabel = 'العودة إلى مساحة التاجر') => `<header class="merchant-surface-header merchant-commercial-header">
    <button class="merchant-surface-header__back" type="button" data-action="back" aria-label="${backLabel}">${icon('back', 21)}</button>
    <div class="merchant-surface-header__brand merchant-commercial-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span>Spary</span>'}</div>
    <div class="merchant-surface-header__actions merchant-commercial-header__actions"><button class="surface-top-action surface-top-action--notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${icon('bell', 19)}<span class="notification-badge">3</span></button></div>
  </header>`;

  const dock = active => {
    const current = active || (screen === 'MER-12' ? 'supplier-orders' : screen === 'MER-11' ? (params.get('view') === 'market' ? 'supply-market' : 'market') : screen === 'MER-13' ? 'market' : screen === 'MER-08' ? 'home' : '');
    return `<nav class="dock" aria-label="التنقل الرئيسي">
    <button class="nav-item" type="button" data-action="market" ${current === 'market' ? 'aria-current="page"' : ''}>${icon('supply', 22)}<span class="nav-label">الموردون</span></button>
    <button class="nav-item" type="button" data-action="supply-market" ${current === 'supply-market' ? 'aria-current="page"' : ''}>${icon('truck', 22)}<span class="nav-label">التوريد</span></button>
    <button class="nav-item nav-home" type="button" data-action="home" ${current === 'home' ? 'aria-current="page"' : ''}><span class="home-disc">${icon('store', 28)}</span><span class="nav-label">متجري</span></button>
    <button class="nav-item" type="button" data-action="orders" ${current === 'orders' ? 'aria-current="page"' : ''}>${icon('box', 22)}<span class="nav-label">الطلبات</span></button>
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

  const announcementPreview = () => {
    const title = announcementDraft.title.trim() || 'اشترِ أكثر، ووفر أكثر.';
    const description = announcementDraft.description.trim() || 'اكتب رسالة قصيرة توضّح فائدة العرض للزبون.';
    return `<section class="merchant-ad-preview" aria-label="كيف سيظهر إعلانك؟"><div class="merchant-ad-preview__head"><span>${icon('eye', 14)}كيف سيظهر إعلانك؟</span><b>معاينة</b></div><div class="store-ads merchant-ad-preview__store"><div class="store-ads__head"><div><span class="store-ads__eyebrow">من المتجر</span><h2>رسائل <em>لإلك.</em></h2></div><span class="store-ads__count">1 / 1</span></div><div class="store-ads__stage"><article class="store-ad-slide"><button type="button" class="store-ad-slide__button" aria-label="معاينة ${esc(title)}"><div class="store-ad-slide__copy"><span>إعلان من مركز النشامى لقطع الكوري</span><h3>${esc(title)}</h3><p>${esc(description)}</p><b>تسوّق من المتجر${icon('chevron', 14)}</b></div><div class="store-ad-slide__media"><img src="${esc(adImage(announcementImage))}" alt="" onerror="this.closest('.store-ad-slide__media').classList.add('is-missing')"></div></button></article></div><div class="store-ads__controls merchant-ad-preview__controls"><span>بانر واحد في المعاينة</span><span>نفس الشكل داخل صفحة المتجر</span></div></div></section>`;
  };
  const announcementImagePicker = () => {
    const choices = ['offers/offer-1.webp', 'offers/offer-2.webp', 'offers/offer-3.webp'];
    return `<div class="merchant-ad-image-picker" role="group" aria-label="اختيار صورة الإعلان"><div class="merchant-ad-image-picker__head"><span>صورة الإعلان</span><small>اختر صورة أو أضف صورة من جهازك</small></div><div class="merchant-ad-image-picker__choices">${choices.map((choice, index) => `<button type="button" class="merchant-ad-image-choice ${announcementImage === choice ? 'is-selected' : ''}" data-action="select-ad-image" data-image="${choice}" aria-label="اختيار الصورة ${index + 1}" aria-pressed="${announcementImage === choice}"><img src="${esc(adImage(choice))}" alt=""></button>`).join('')}<label class="merchant-ad-image-upload"><input id="merchant-ad-image-file" type="file" accept="image/*"><span>${icon('plus', 17)}<b>أضف صورة</b><small>من جهازك</small></span></label></div><small class="merchant-ad-image-picker__hint">الصورة العريضة أوضح داخل البانر، ويمكن تغييرها قبل الحفظ.</small></div>`;
  };
  const announcementCard = ad => `<article class="merchant-ad-card"><div class="merchant-ad-card__media"><img src="${esc(adImage(ad.image))}" alt="" onerror="this.closest('.merchant-ad-card__media').classList.add('is-missing')"><span>${ad.status === 'active' ? 'ظاهر للزبون' : 'متوقف'}</span></div><div class="merchant-ad-card__copy"><div class="merchant-ad-card__topline"><span>${icon('tag', 12)}بانر متجرك</span><b>${ad.status === 'active' ? 'فعّال' : 'متوقف'}</b></div><h3>${esc(ad.title)}</h3><p>${esc(ad.description)}</p><small>${icon('shield', 12)}لا يظهر أي تواصل مباشر؛ الطلب عبر Spary.</small></div></article>`;
  const freeDeliverySettings = () => `<section class="merchant-commercial-panel merchant-commercial-panel--secondary" aria-labelledby="free-delivery-title"><div class="merchant-commercial-panel__head"><div><span class="merchant-commercial-eyebrow">إعداد إضافي</span><h2 id="free-delivery-title">التوصيل المجاني</h2></div><span class="merchant-commercial-status ${freeDeliveryEnabled ? '' : 'merchant-commercial-status--off'}">${icon(freeDeliveryEnabled ? 'check' : 'x', 13)}${freeDeliveryEnabled ? 'مفعّل' : 'متوقف'}</span></div><p>يبقى هذا الإعداد منفصلًا عن الإعلان؛ يظهر للزبون فقط عند تحقق الحد الذي تحدده.</p><div class="merchant-commercial-control"><span class="merchant-commercial-control__copy"><b>إظهار التوصيل المجاني</b><small>${freeDeliveryEnabled ? 'العرض ظاهر على متجرك وقطعك.' : 'لا يظهر وعد بالتوصيل المجاني.'}</small></span><button class="merchant-commercial-switch" type="button" data-action="toggle-free" aria-pressed="${freeDeliveryEnabled}" aria-label="تفعيل التوصيل المجاني"></button></div><label class="merchant-commercial-field"><span>الحد الأدنى للشراء من متجرك</span><span class="merchant-commercial-input-row"><input id="free-delivery-threshold" type="number" min="0" step="1" value="${digits(freeDeliveryThreshold)}" inputmode="decimal" dir="ltr" aria-describedby="free-delivery-hint"><b class="merchant-commercial-input-unit">د.أ</b></span><small id="free-delivery-hint">قيمة توضيحية للمعاينة؛ يحدد صاحب المشروع جدول الأجور قبل التشغيل.</small></label>${freePreview()}<button class="merchant-commercial-secondary merchant-commercial-secondary--full" type="button" data-action="save-free">حفظ إعداد التوصيل</button></section>`;
  const announcementPage = () => {
    if (state === 'loading') return header('إنشاء إعلان') + loading();
    if (runtimeStates.includes(state)) return header('إنشاء إعلان') + runtime(state);
    const ads = requestedState === 'empty' && !announcementJustSaved ? [] : currentMerchantAds();
    return `${header('إنشاء إعلان')}<main class="merchant-commercial-main">${hero('خلّي متجرك', 'ينشاف.', 'أنشئ بانرًا قصيرًا بصورة ورسالة واضحة، ليظهر للزبون داخل صفحة متجرك.', 'tag', `${digits(ads.filter(ad => ad.status === 'active').length)} فعّال`, 'يظهر للزبون')}${feedback()}<section class="merchant-commercial-panel merchant-commercial-panel--ad" aria-labelledby="merchant-ad-title"><div class="merchant-commercial-panel__head"><div><span class="merchant-commercial-eyebrow">إعلان متجرك</span><h2 id="merchant-ad-title">أضف رسالة <em>تُرى.</em></h2></div><span class="merchant-commercial-status">${icon('eye', 13)}معاينة مباشرة</span></div><p>اكتب فائدة واحدة يفهمها الزبون بسرعة. الإعلان لا يغيّر أسعار القطع ولا يفتح قناة تواصل خارج Spary.</p><form id="merchant-announcement-form" novalidate>${announcementImagePicker()}<label class="merchant-commercial-field"><span>عنوان الإعلان</span><input id="merchant-ad-title-input" name="title" type="text" maxlength="58" value="${esc(announcementDraft.title)}" placeholder="مثال: اشترِ 5 قطع واحصل على خصم 2%" required><small>عنوان قصير وواضح، بحد أقصى 58 حرفًا.</small></label><label class="merchant-commercial-field"><span>وصف قصير</span><textarea id="merchant-ad-description" name="description" maxlength="120" rows="3" placeholder="مثال: خصم خاص على طلباتك من متجرنا." required>${esc(announcementDraft.description)}</textarea><small>سطر واحد يشرح العرض أو الفائدة للزبون.</small></label>${announcementPreview()}<p id="merchant-ad-form-error" class="merchant-commercial-notice merchant-commercial-notice--error" hidden role="alert">${icon('alert', 15)}<span></span></p><button class="merchant-commercial-primary merchant-commercial-primary--full" type="submit">حفظ الإعلان${icon('check', 16)}</button></form></section><section class="merchant-commercial-section-head merchant-ad-list-head" aria-labelledby="merchant-ad-list-title"><div><span class="merchant-commercial-eyebrow">إعلانات محفوظة</span><h2 id="merchant-ad-list-title">بانراتك <em>للزبائن.</em></h2></div><strong>${digits(ads.length)} إعلانات</strong></section>${ads.length ? `<div class="merchant-ad-list" aria-live="polite">${ads.map(announcementCard).join('')}</div>` : `<section class="merchant-commercial-empty merchant-commercial-empty--ad"><span>${icon('tag', 29)}</span><h2>ما في إعلانات بعد</h2><p>أضف أول بانر، وسيظهر مباشرة في واجهة متجرك للزبون.</p></section>`}${freeDeliverySettings()}${privacy('الإعلان يظهر داخل صفحة متجرك للزبون، ويظل التوصيل والطلب والتواصل التشغيلي داخل Spary وشركات التوصيل المعتمدة.')}</main>${dock('')}`;
  };

  const offerProducts = [
    { id: 'headlight', name: 'مصباح أمامي يمين', fit: 'Hyundai Elantra 2011–2015', image: 'offer-headlight.webp', original: 95, price: 79, ends: '30 تشرين الثاني', status: 'active' },
    { id: 'shock', name: 'مساعدات أمامية', fit: 'Kia Sportage 2016–2019', image: 'offer-shock.webp', original: 338, price: 309, ends: '15 كانون الأول', status: 'active' }
  ];
  const offerCatalogCandidates = [
    { id: 'oil-filter', name: 'فلتر زيت المحرك', fit: 'Toyota Corolla 2015–2018', image: 'offer-placeholder.webp', original: 14, price: 10, ends: '31 كانون الأول', status: 'available' },
    { id: 'mirror-left', name: 'مرآة جانبية يسار', fit: 'Kia Rio 2011–2015', image: 'offer-placeholder.webp', original: 68, price: 49, ends: '31 كانون الأول', status: 'available' },
    { id: 'car-camera', name: 'كاميرا سيارة', fit: 'قطعة عامة — تناسب معظم السيارات', image: 'offer-placeholder.webp', original: 45, price: 35, ends: '31 كانون الأول', status: 'available' }
  ];
  let offers = offerProducts.map(item => ({ ...item }));
  const availableOfferProducts = () => offerCatalogCandidates.filter(item => !offers.some(offer => offer.id === item.id && offer.status === 'active'));
  const offerEditorProducts = () => {
    const current = offers.find(item => item.id === offerEditingId);
    const candidates = availableOfferProducts();
    return current && !candidates.some(item => item.id === current.id) ? [current, ...candidates] : candidates;
  };
  const offerCard = offer => `<article class="merchant-commercial-card merchant-commercial-offer-card"><div class="merchant-commercial-card__main"><span class="merchant-commercial-card__media"><img src="${image(offer.image)}" alt="" loading="lazy">${offer.status === 'active' ? '<span>عرض</span>' : ''}</span><div class="merchant-commercial-card__copy"><div class="merchant-commercial-card__topline"><span>${offer.status === 'active' ? 'ساري الآن' : 'انتهى العرض'}</span><span class="merchant-commercial-status ${offer.status === 'active' ? '' : 'merchant-commercial-status--warm'}">${icon(offer.status === 'active' ? 'tag' : 'clock', 11)}${offer.status === 'active' ? 'خصم' : 'منتهي'}</span></div><h3>${esc(offer.name)}</h3><p>${esc(offer.fit)}</p><div class="merchant-commercial-offer-price"><strong dir="ltr">${money(offer.price)}</strong><small>د.أ</small><s dir="ltr">${money(offer.original)} د.أ</s></div><span class="merchant-commercial-offer-expiry">${icon('clock', 12)}${offer.status === 'active' ? 'ساري حتى ' + offer.ends : 'عاد السعر الأصلي'}</span></div></div><div class="merchant-commercial-offer-actions"><button class="merchant-commercial-secondary" type="button" data-action="edit-offer" data-id="${offer.id}" ${offer.status !== 'active' ? 'disabled' : ''}>${icon('edit', 14)}تعديل</button><button class="${offer.status === 'active' ? 'merchant-commercial-danger' : 'merchant-commercial-secondary'}" type="button" data-action="${offer.status === 'active' ? 'stop-offer' : 'restore-offer'}" data-id="${offer.id}">${icon(offer.status === 'active' ? 'x' : 'retry', 14)}${offer.status === 'active' ? 'إيقاف العرض' : 'معاينة الإعادة'}</button></div></article>`;
  const offerPreview = (product, value) => {
    const original = Number(product?.original);
    const price = Number(value);
    const valid = Number.isFinite(original) && original > 0 && Number.isFinite(price) && price > 0 && price < original;
    const saving = valid ? Math.round((1 - price / original) * 100) : 0;
    const originalLabel = Number.isFinite(original) && original > 0 ? `${money(original)} د.أ` : '—';
    const message = valid ? 'يعود السعر الأصلي تلقائيًا بعد انتهاء العرض.' : (original > 0 ? `السعر يجب أن يكون أقل من ${money(original)} د.أ.` : 'أدخل السعر الأصلي وسعر العرض لرؤية المعاينة.');
    return `<section class="merchant-offer-preview${valid ? ' is-ready' : ''}" aria-live="polite" aria-label="معاينة العرض"><div class="merchant-offer-preview__head"><span>${icon('eye', 14)}سيظهر للزبون</span>${valid ? `<b>خصم ${digits(saving)}%</b>` : '<small>أكمل الأسعار لرؤية الخصم</small>'}</div><div class="merchant-offer-preview__prices"><div><small>سعر العرض</small><strong dir="ltr">${valid ? money(price) : '—'} <em>د.أ</em></strong></div><div><small>السعر الأصلي</small><s dir="ltr">${originalLabel}</s></div></div><p>${message}</p></section>`;
  };
  const offerEditor = () => {
    if (!offerEditorOpen) return '';
    const current = offers.find(item => item.id === offerEditingId) || offerEditorProducts()[0] || { id: '', name: '', fit: '', original: 0, price: '', ends: '' };
    const options = offerEditorProducts();
    const optionMarkup = options.length ? options.map(item => `<option value="${item.id}" ${item.id === current.id ? 'selected' : ''}>${esc(item.name)} · ${money(item.original)} د.أ</option>`).join('') : '<option value="" selected disabled>لا توجد قطع متاحة لإضافة عرض</option>';
    const modeSwitch = `<nav class="merchant-offer-mode-switch" aria-label="طريقة إنشاء العرض"><button type="button" class="is-active" aria-current="page" disabled><b>قطعة موجودة</b><small>أضف عليها عرضًا</small></button><a href="../MER-05-merchant-part/index.html?from=merchant-offers&intent=offer"><b>قطعة جديدة</b><small>أضف القطعة أولًا</small></a></nav>`;
    const existingFields = `<label class="merchant-commercial-field"><span>القطعة من متجرك</span><select name="product" aria-label="اختيار قطعة من متجرك">${optionMarkup}</select><small>تظهر هنا القطع التي أضفتها سابقًا ولا يوجد عليها عرض حالي. السعر الأصلي محفوظ من بيانات القطعة.</small></label><label class="merchant-commercial-field"><span>سعر العرض</span><span class="merchant-commercial-input-row"><input name="price" type="number" min="0.01" step="0.01" value="${digits(current.price)}" dir="ltr" inputmode="decimal" placeholder="0.00" aria-label="سعر العرض بالدينار الأردني" required><b class="merchant-commercial-input-unit">د.أ</b></span><small class="merchant-offer-existing-hint">${current.original ? `يجب أن يكون أقل من ${money(current.original)} د.أ.` : 'اختَر قطعة مضافة سابقًا أولًا.'}</small></label><label class="merchant-commercial-field"><span>تاريخ انتهاء العرض</span><input name="ends" type="text" value="${esc(current.ends)}" placeholder="مثال: 30 تشرين الثاني" aria-label="تاريخ انتهاء العرض" required><small>بعد هذا التاريخ يعود السعر الأصلي تلقائيًا.</small></label>${offerPreview(current, current.price)}`;
    return `<div class="merchant-commercial-modal-backdrop" data-action="close-offer-editor"></div><section class="merchant-commercial-sheet merchant-commercial-sheet--offer" role="dialog" aria-modal="true" aria-labelledby="offer-editor-title" aria-describedby="offer-editor-copy"><div class="merchant-commercial-sheet__handle"></div><div class="merchant-commercial-sheet__head"><h2 id="offer-editor-title">${offerEditingId ? 'عدّل عرض القطعة' : 'أنشئ عرضًا جديدًا'}</h2><button class="merchant-commercial-sheet__close" type="button" data-action="close-offer-editor" aria-label="إغلاق">${icon('x', 19)}</button></div><p id="offer-editor-copy" class="merchant-commercial-sheet__copy">اختَر قطعة أضفتها سابقًا من متجرك، ثم حدّد سعر العرض وتاريخ انتهائه.</p>${modeSwitch}<form id="merchant-offer-form" novalidate>${existingFields}<p class="merchant-commercial-notice merchant-commercial-notice--warm">${icon('shield', 15)}<span>السعر الأصلي مأخوذ من بيانات القطعة، ولا يتغير من هنا.</span></p><p id="offer-form-error" class="merchant-commercial-notice merchant-commercial-notice--error" hidden role="alert">${icon('alert', 15)}<span></span></p><div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="submit">حفظ العرض${icon('check', 16)}</button><button class="merchant-commercial-secondary" type="button" data-action="close-offer-editor">إلغاء</button></div></form></section>`;
  };
  const offersPage = () => {
    if (params.get('plan') === 'free' || requestedState === 'locked') return `${header('إدارة العروض')}<main class="merchant-commercial-main">${hero('العروض تحتاج', 'تفعيلًا أولًا.', 'تحتاج ميزة العروض إلى اعتماد من الإدارة قبل إنشاء أي عرض أو تعديله.', 'tag', 'غير مفعّلة', 'تحتاج مراجعة')}${runtime('permission')}</main>${dock('offers')}`;
    if (state === 'loading') return header('إدارة العروض') + loading();
    if (runtimeStates.includes(state)) return header('إدارة العروض') + runtime(state);
    const list = state === 'empty' ? [] : (state === 'expired' ? offers.map(item => ({ ...item, status: 'expired' })) : offers);
    return `${header('إدارة العروض')}<main class="merchant-commercial-main">${hero('خلّي السعر', 'يتحرّك بذكاء.', 'اختَر قطعة أضفتها سابقًا من متجرك، ثم حدّد سعر العرض وتاريخ انتهائه، وراجع كيف يراه الزبون.', 'tag', `${list.filter(item => item.status === 'active').length} سارية`, 'العروض على قطعك')}${feedback()}<section class="merchant-commercial-summary" aria-label="ملخص العروض"><span><b>${digits(list.filter(item => item.status === 'active').length)}</b><small>سارية الآن</small></span><i></i><span><b>${digits(list.filter(item => item.status !== 'active').length)}</b><small>منتهية</small></span><i></i><span><b>${digits(offers.length)}</b><small>كل العروض</small></span></section><div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="button" data-action="new-offer">${icon('plus', 16)}أنشئ عرضًا</button><button class="merchant-commercial-secondary" type="button" data-action="customer-offers">كيف يظهر؟</button></div><section class="merchant-commercial-toolbar" aria-labelledby="merchant-offers-list-title"><div class="merchant-commercial-toolbar__head"><div><span class="merchant-commercial-eyebrow">إدارة الأسعار</span><h2 id="merchant-offers-list-title">عروضك <em>واضحة.</em></h2></div><strong>${digits(list.length)} عروض</strong></div></section>${list.length ? `<div class="merchant-commercial-list" aria-live="polite">${list.map(offerCard).join('')}</div>` : `<section class="merchant-commercial-empty"><span>${icon('tag', 29)}</span><h2>ما عندك عروض سارية</h2><p>أضف عرضًا إلى قطعة موجودة في متجرك، وسيظهر السعر الأصلي وتاريخ الانتهاء للزبون.</p><button class="merchant-commercial-primary" type="button" data-action="new-offer">${icon('plus', 16)}أنشئ أول عرض</button></section>`}${privacy('انتهاء العرض يعيد السعر الأصلي تلقائيًا؛ لا نحذف القطعة ولا نغيّر توفرها.')}</main>${dock('offers')}${offerEditor()}`;
  };

  const supplierProducts = [
    { id: 'sup-1', supplierId: 'elite', category: 'brakes', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'فحمات فرامل أمامية', fit: 'Toyota Corolla 2015–2018', oem: '04465-0D180', image: 'offer-placeholder.webp', min: 10, tiers: [[10, 18.2], [50, 16.8], [100, 15.5]], discount: 'خصم 8%', expiry: 'حتى 30 تشرين الثاني', bonus: [[10, 2], [50, 6]] },
    { id: 'sup-2', supplierId: 'wheel-depot', category: 'suspension', supplier: 'مستودع العجل', area: 'الزرقاء · المنطقة الحرة', item: 'مساعدات أمامية', fit: 'Kia Sportage 2016–2019', oem: '54650-D9000', image: 'offer-shock.webp', min: 6, tiers: [[6, 26]], pricing: 'single', discount: '', expiry: '' },
    { id: 'sup-3', supplierId: 'sham', category: 'lighting', supplier: 'الشام للتوريد', area: 'إربد · الحي الشرقي', item: 'مصباح أمامي يمين', fit: 'Hyundai Elantra 2011–2015', oem: '92102-3X000', image: 'offer-headlight.webp', min: 2, tiers: [[2, 338], [6, 325], [12, 309]], discount: 'خصم 5%', expiry: 'حتى 15 كانون الأول' },
    { id: 'sup-4', supplierId: 'elite', category: 'oils', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'فلتر هواء المحرك', fit: 'Toyota Corolla 2015–2018', oem: '17801-0T020', image: 'offer-placeholder.webp', min: 10, tiers: [[10, 9.8], [50, 9.1]], discount: '', expiry: '' },
    { id: 'sup-5', supplierId: 'wheel-depot', category: 'suspension', supplier: 'مستودع العجل', area: 'الزرقاء · المنطقة الحرة', item: 'يايات خلفية', fit: 'Kia Sportage 2016–2019', oem: '55350-D9000', image: 'offer-shock.webp', min: 4, tiers: [[4, 31], [12, 28]], discount: 'خصم 4%', expiry: 'حتى 20 كانون الأول', bonus: [[8, 1], [20, 3]] },
    { id: 'sup-6', supplierId: 'sham', category: 'lighting', supplier: 'الشام للتوريد', area: 'إربد · الحي الشرقي', item: 'فانوس خلفي يسار', fit: 'Hyundai Elantra 2011–2015', oem: '92401-3X000', image: 'offer-headlight.webp', min: 2, tiers: [[2, 290], [6, 278]], discount: '', expiry: '' },
    { id: 'sup-7', supplierId: 'elite', category: 'suspension', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'مقصات أمامية', fit: 'Toyota Corolla 2015–2018', oem: '48068-0D100', image: 'offer-shock.webp', min: 5, tiers: [[5, 42], [20, 38.5]], discount: '', expiry: '' },
    { id: 'sup-8', supplierId: 'elite', category: 'lighting', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'لمبة إشارة أمامية', fit: 'Toyota Corolla 2015–2018', oem: '81510-0D050', image: 'offer-headlight.webp', min: 5, tiers: [[5, 12.5], [25, 10.9]], discount: '', expiry: '' },
    { id: 'sup-9', supplierId: 'elite', category: 'brakes', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'هوبات فرامل أمامية', fit: 'Toyota Corolla 2015–2018', oem: '43512-0D070', image: 'offer-placeholder.webp', min: 5, tiers: [[5, 34], [20, 30.5]], discount: '', expiry: '' },
    { id: 'sup-10', supplierId: 'elite', category: 'oils', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'فلتر زيت المحرك', fit: 'Toyota Corolla 2015–2018', oem: '90915-YZZD1', image: 'offer-placeholder.webp', min: 10, tiers: [[10, 4.8], [50, 4.2]], discount: '', expiry: '', bonus: [[10, 2], [50, 5]] },
    { id: 'sup-11', supplierId: 'elite', category: 'suspension', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'كراسي مساعدات', fit: 'Toyota Corolla 2015–2018', oem: '48609-02140', image: 'offer-shock.webp', min: 5, tiers: [[5, 18], [20, 15.8]], discount: '', expiry: '' },
    { id: 'sup-12', supplierId: 'elite', category: 'lighting', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'كشاف ضباب أمامي', fit: 'Toyota Corolla 2015–2018', oem: '81210-0D050', image: 'offer-headlight.webp', min: 5, tiers: [[5, 22], [25, 19.5]], discount: '', expiry: '' }
  ];
  const supplierDirectory = [
    { id: 'elite', name: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', meta: 'قطع يابانية وكورية · توريد بالجملة', focus: 'فرامل وتعليق', image: 'offer-placeholder.webp' },
    { id: 'wheel-depot', name: 'مستودع العجل', area: 'الزرقاء · المنطقة الحرة', meta: 'تعليق وقطع كورية · توريد بالجملة', focus: 'مساعدات وتعليق', image: 'offer-shock.webp' },
    { id: 'sham', name: 'الشام للتوريد', area: 'إربد · الحي الشرقي', meta: 'إنارة وقطع خارجية · توريد بالجملة', focus: 'إنارة وهيكل', image: 'offer-headlight.webp' }
  ];
  const supplierById = id => supplierDirectory.find(supplier => supplier.id === id);
  const supplierProductsFor = supplierId => supplierProducts.filter(item => item.supplierId === supplierId);
  const supplierMarketAttributes = {
    'sup-1': { brand: 'Toyota', model: 'Corolla', years: '2015–2018', manufacturer: 'Toyota Motor Corporation', authenticity: 'أصلي', condition: 'new', origin: 'اليابان', warranty: 'أسبوعين' },
    'sup-2': { brand: 'KYB', model: 'Sportage', years: '2016–2019', manufacturer: 'KYB Corporation', authenticity: 'تجاري', condition: 'new', origin: 'اليابان' },
    'sup-3': { brand: 'Mando', model: 'Elantra', years: '2011–2015', manufacturer: 'HL Mando', authenticity: 'نخب أول', condition: 'new', origin: 'كوريا', warranty: 'أسبوع' },
    'sup-4': { brand: 'Hyundai Mobis', model: 'Corolla', years: '2015–2018', manufacturer: 'Hyundai Mobis', authenticity: 'أصلي', condition: 'new', origin: 'كوريا' },
    'sup-5': { brand: 'KYB', model: 'Sportage', years: '2016–2019', manufacturer: 'مستودع العجل', authenticity: 'بلدي', condition: 'used', origin: 'الأردن', warranty: '3 أيام' },
    'sup-6': { brand: 'Depo', model: 'Elantra', years: '2011–2015', manufacturer: 'Depo Auto Parts', authenticity: 'تجاري', condition: 'new', origin: 'تايوان' },
    'sup-7': { brand: 'Mando', model: 'Corolla', years: '2015–2018', manufacturer: 'HL Mando', authenticity: 'نخب أول', condition: 'new', origin: 'كوريا' },
    'sup-8': { brand: 'TYC', model: 'Corolla', years: '2015–2018', manufacturer: 'TYC Brother', authenticity: 'تجاري', condition: 'new', origin: 'تايوان' },
    'sup-9': { brand: 'Toyota', model: 'Corolla', years: '2015–2018', manufacturer: 'Toyota Motor Corporation', authenticity: 'أصلي', condition: 'new', origin: 'اليابان' },
    'sup-10': { brand: 'Liqui Moly', model: 'عام', years: 'عام', manufacturer: 'Liqui Moly GmbH', authenticity: 'تجاري', condition: 'new', origin: 'ألمانيا' },
    'sup-11': { brand: 'Mando', model: 'Corolla', years: '2015–2018', manufacturer: 'HL Mando', authenticity: 'نخب أول', condition: 'new', origin: 'كوريا' },
    'sup-12': { brand: 'TYC', model: 'Corolla', years: '2015–2018', manufacturer: 'TYC Brother', authenticity: 'تجاري', condition: 'new', origin: 'تايوان' }
  };
  const supplierMarketMeta = item => ({ category: item.category, ...(supplierMarketAttributes[item.id] || {}) });
  const supplierMarketTagInfo = item => {
    const meta = supplierMarketMeta(item);
    const condition = meta.condition === 'used' ? 'used' : 'new';
    const auth = meta.authenticity === 'أصلي' ? ['agency', 'أصلي', 'shield'] : meta.authenticity === 'وكالة' ? ['agency', 'وكالة', 'shield'] : meta.authenticity === 'تجاري' ? ['trader', 'تجاري', 'store'] : meta.authenticity === 'بلدي' ? ['baladi', 'بلدي', 'store'] : meta.authenticity === 'نخب أول' ? (condition === 'used' ? ['baladi', 'بلدي', 'store'] : ['first', 'نخب أول', 'store']) : null;
    const tags = [{ kind: condition, label: condition === 'new' ? 'جديدة' : 'مستعملة', icon: condition === 'new' ? 'tag' : 'clock' }];
    if (auth) tags.push({ kind: auth[0], label: auth[1], icon: auth[2] });
    const warranty = meta.warranty || item.warranty || '';
    if (warranty && warranty !== 'بلا كفالة') tags.push({ kind: 'warranty', label: `كفالة ${warranty}`, icon: 'shield' });
    if (meta.model === 'عام' || /قطعة عامة|كل السيارات|معظم السيارات|\bعام\b/.test(String(item.fit || ''))) tags.push({ kind: 'universal', label: 'قطعة عامة', icon: 'car' });
    return tags;
  };
  const supplierMarketTags = item => supplierMarketTagInfo(item).map(tag => `<span class="merchant-commercial-supplier-tag merchant-commercial-supplier-tag--${tag.kind}">${icon(tag.icon, 11)}<span>${esc(tag.label)}</span></span>`).join('');
  const supplierMarketLabelMaps = {
    category: { brakes: 'فرامل', oils: 'زيوت وفلاتر', suspension: 'تعليق وتوجيه', lighting: 'إنارة وهيكل' },
    authenticity: { 'أصلي': 'أصلي', 'تجاري': 'تجاري', 'نخب أول': 'نخب أول', 'بلدي': 'بلدي' },
    condition: { new: 'جديدة', used: 'مستعملة' }
  };
  const supplierMarketFixedFilterValues = { authenticity: ['أصلي', 'تجاري', 'نخب أول', 'بلدي'], condition: ['new', 'used'] };
  const supplierMarketFilterValues = field => supplierMarketFixedFilterValues[field] || [...new Set(supplierProducts.map(item => supplierMarketMeta(item)[field]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'ar'));
  const supplierMarketFilterLabel = (field, value) => supplierMarketLabelMaps[field]?.[value] || value;
  const supplierMarketAdvancedCount = () => Object.values(supplierMarketAdvanced).filter(value => value !== 'all').length;
  const supplierMarketAdvancedActive = () => supplierMarketAdvancedCount() > 0;
  const supplierMarketAdvancedMatches = item => {
    const meta = supplierMarketMeta(item);
    return Object.entries(supplierMarketAdvanced).every(([field, value]) => value === 'all' || meta[field] === value);
  };
  const bonusTiers = item => {
    const value = item?.bonus;
    const rows = Array.isArray(value) ? value : value && value.buy && value.get ? [[value.buy, value.get]] : [];
    return rows.map(row => Array.isArray(row) ? [Number(row[0]), Number(row[1])] : [Number(row?.buy), Number(row?.get)])
      .filter(([buy, get]) => buy > 0 && get > 0)
      .sort((a, b) => a[0] - b[0]);
  };
  const supplierProductMatches = item => !supplierDetailQuery.trim() || [item.supplier, item.item, item.fit, item.oem].join(' ').toLowerCase().includes(supplierDetailQuery.trim().toLowerCase());
  const supplierCategoryMeta = [
    { id: 'brakes', title: 'فرامل', copy: 'فحمات وقطع توقف أساسية لمتجرك.' },
    { id: 'oils', title: 'زيوت وفلاتر', copy: 'قطع الصيانة الدورية المتوفرة بالجملة.' },
    { id: 'suspension', title: 'تعليق وتوجيه', copy: 'مساعدات ويايات لطلبات الورش والمتاجر.' },
    { id: 'lighting', title: 'إنارة وهيكل', copy: 'مصابيح وقطع خارجية جاهزة للتوريد.' }
  ];
  const supplierCard = item => {
    const discount = item.discount ? 'خصم' : '';
    const expiry = item.expiry ? item.expiry.replace(/^حتى\s*/, supplierMarketFilter === 'bonus' ? 'ينتهي في ' : 'الخصم لـ ') : '';
    const bonus = bonusTiers(item);
    const hasBonus = bonus.length > 0;
    const isBonusBadge = supplierMarketFilter === 'bonus' && hasBonus;
    const badge = isBonusBadge ? 'بونص' : discount;
    const badgeClass = isBonusBadge ? ' sup-pct--bonus' : (item.discount ? ' sup-pct--discount' : '');
    const showPricing = supplierMarketFilter !== 'bonus';
    const pricing = item.pricing === 'single'
      ? `<div class="sup-single-price"><span>سعر موحّد للقطعة</span><b><span class="num" dir="ltr">${money(item.tiers[0][1])}</span> <small>د.أ / قطعة</small></b></div>`
      : `<span class="sup-pricing-label">السعر حسب الكمية</span><ul class="sup-tiers" aria-label="شرائح سعر ${esc(item.item)}">${item.tiers.map(tier => `<li><span>من ${digits(tier[0])} قطع</span><b><span class="num" dir="ltr">${money(tier[1])}</span> <small>د.أ / قطعة</small></b></li>`).join('')}</ul>`;
    const bonusMarkup = hasBonus ? `<span class="sup-pricing-label">شرائح البونص</span><ul class="sup-tiers sup-bonus-tiers" aria-label="شرائح بونص ${esc(item.item)}">${bonus.map(([buy, get]) => `<li><span>اشترِ ${digits(buy)} قطع</span><b><span class="num" dir="ltr">${digits(get)}</span> <small>مجانًا</small></b></li>`).join('')}</ul>` : '';
    return `<article class="sup-card merchant-commercial-supplier-card merchant-supplier-detail-product${isBonusBadge ? ' merchant-commercial-supplier-card--bonus' : ''}" data-action="supplier-open-part" data-id="${item.id}" tabindex="0" role="group" aria-label="عرض تفاصيل ${esc(item.item)}"><span class="sup-photo"><img src="${image(item.image)}" alt="" loading="lazy">${badge ? `<span class="sup-pct${badgeClass}" aria-label="${esc(badge)}">${esc(badge)}</span>` : ''}</span><b class="sup-name">${esc(item.item)}</b><span class="sup-from">${icon('supply', 13)}${esc(item.supplier)}</span><span class="merchant-commercial-supplier-tags" aria-label="حالات القطعة">${supplierMarketTags(item)}</span><button type="button" class="merchant-commercial-part-detail-link" data-action="supplier-open-part" data-id="${item.id}">تفاصيل القطعة${icon('chevron', 13)}</button><span class="sup-fit"><span class="sup-fit__vehicle">${esc(item.fit)}</span><span class="sup-oem" dir="ltr" aria-label="رقم OEM ${esc(item.oem)}"><span class="sup-oem__label">OEM</span><b>${esc(item.oem)}</b></span></span>${supplierMarketFilter === 'bonus' ? bonusMarkup : `${bonusMarkup}${showPricing ? pricing : ''}`}${expiry ? `<span class="sup-ends">${icon('clock', 12)}${esc(expiry)}</span>` : ''}<button type="button" class="sup-go" data-action="supplier-order" data-id="${item.id}"><span>أضف للسلة</span><span class="supplier-cta-mark">${icon('chevron', 14)}</span></button></article>`;
  };
  const supplierDetailEmpty = () => `<section class="merchant-commercial-empty"><span>${icon('box', 29)}</span><h2>${supplierDetailQuery ? 'ما لقينا قطعة مطابقة' : 'ما في قطع متاحة الآن'}</h2><p>${supplierDetailQuery ? 'جرّب اسم القطعة أو رقم OEM مختلف.' : 'لا توجد قطع منشورة من هذا المورد حاليًا.'}</p>${supplierDetailQuery ? '<button class="merchant-commercial-secondary" type="button" data-action="supplier-detail-clear">مسح البحث</button>' : ''}</section>`;
  const supplierDetailRails = list => {
    if (!list.length) return supplierDetailEmpty();
    return supplierCategoryMeta.map(category => {
      const items = list.filter(item => item.category === category.id);
      if (!items.length) return '';
      return `<section class="merchant-supplier-category-rail" aria-labelledby="supplier-category-${category.id}"><header class="merchant-supplier-category-rail__head"><div><span class="merchant-supplier-category-rail__eyebrow">فئة المورد</span><h2 id="supplier-category-${category.id}">${category.title}</h2><p>${category.copy}</p></div><span class="merchant-supplier-category-rail__count"><b>${digits(items.length)} قطع</b><small>اسحب للمزيد</small></span></header><div class="merchant-supplier-category-rail__track" aria-label="قطع فئة ${category.title}">${items.map(supplierCard).join('')}</div></section>`;
    }).join('');
  };
  const supplierOrderSheet = () => {
    const item = supplierProducts.find(product => product.id === supplierOrderProduct);
    if (!item) return '';
    const priceLabel = item.pricing === 'single' ? 'السعر الموحّد' : 'أول شريحة سعرية';
    let pricingSummary = item.pricing === 'single'
      ? `<div class="merchant-commercial-sheet__tier"><span>سعر موحّد للقطعة</span><b dir="ltr">${money(item.tiers[0][1])} د.أ / قطعة</b></div>`
      : `<div class="merchant-commercial-sheet__tier-list" aria-label="شرائح سعر ${esc(item.item)}">${item.tiers.map(tier => `<span><small>من ${digits(tier[0])} قطع</small><b dir="ltr">${money(tier[1])} د.أ / قطعة</b></span>`).join('')}</div>`;
    if (bonusTiers(item).length) pricingSummary += `<div class="merchant-commercial-sheet__bonus"><span>${icon('gift', 15)}شرائح البونص</span><div>${bonusTiers(item).map(([buy, get]) => `<span>اشترِ ${digits(buy)} قطع واحصل على ${digits(get)} مجانًا</span>`).join('')}</div></div>`;
    return `<div class="merchant-commercial-modal-backdrop" data-action="close-supplier-order"></div><section class="merchant-commercial-sheet" role="dialog" aria-modal="true" aria-labelledby="supplier-order-title"><div class="merchant-commercial-sheet__handle"></div><div class="merchant-commercial-sheet__head"><div><small>إضافة إلى سلة التوريد</small><h2 id="supplier-order-title">${esc(item.item)}</h2></div><button class="merchant-commercial-sheet__close" type="button" data-action="close-supplier-order" aria-label="إغلاق">${icon('x', 19)}</button></div><p class="merchant-commercial-sheet__copy">${esc(item.supplier)} · ${esc(item.area)}. حدد الكمية التي تحتاجها، وسيطبّق المورد شريحة السعر المناسبة عند بلوغها.</p><div class="merchant-commercial-sheet__summary"><span>الحد الأدنى المنشور</span><b dir="ltr">${digits(item.min)} قطع</b><span>${priceLabel}</span><b dir="ltr">${money(item.tiers[0][1])} د.أ / قطعة</b></div>${pricingSummary}<form id="supplier-order-form"><label class="merchant-commercial-field"><span>الكمية المطلوبة</span><input name="quantity" type="number" min="${item.min}" step="1" value="${item.min}" dir="ltr" required><small>تحدد الكمية بنفسك؛ تتغير قيمة القطعة حسب شريحة المورد المنشورة.</small></label><p class="merchant-commercial-notice merchant-commercial-notice--warm">${icon('info', 15)}<span>ستُضاف القطعة إلى سلة التوريد أولًا. بعد مراجعة السلة يمكنك تعديل الكميات ثم تأكيد طلب التوريد. لا تظهر وسيلة تواصل مباشرة.</span></p><div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="submit">أضف للسلة${icon('cart', 16)}</button><button class="merchant-commercial-secondary" type="button" data-action="close-supplier-order">إلغاء</button></div></form></section>`;
  };
  const supplierDirectoryMatches = supplier => !supplierDirectoryQuery.trim() || [supplier.name, supplier.area, supplier.meta, supplier.focus].join(' ').toLowerCase().includes(supplierDirectoryQuery.trim().toLowerCase());
  const supplierDirectoryCard = supplier => {
    const count = supplierProductsFor(supplier.id).length;
    return `<article class="merchant-supplier-directory-card"><button type="button" class="merchant-supplier-directory-card__button" data-action="supplier-open" data-id="${supplier.id}" aria-label="عرض قطع ${esc(supplier.name)}"><span class="merchant-supplier-directory-card__visual"><img src="${image(supplier.image)}" alt="" loading="lazy"><span>مورد للتجار</span></span><span class="merchant-supplier-directory-card__body"><span class="merchant-supplier-directory-card__eyebrow">${esc(supplier.focus)}</span><strong>${esc(supplier.name)}</strong><span class="merchant-supplier-directory-card__meta">${esc(supplier.meta)}</span><span class="merchant-supplier-directory-card__meta">${icon('map', 12)}${esc(supplier.area)}</span><span class="merchant-supplier-directory-card__footer"><span>${digits(count)} أصناف متاحة</span><b>عرض القطع ${icon('chevron', 13)}</b></span></span></button></article>`;
  };
  const supplierMarketMatches = item => {
    const meta = supplierMarketMeta(item);
    return supplierMarketAdvancedMatches(item) && (!supplierMarketQuery.trim() || [item.supplier, item.item, item.fit, item.oem, meta.brand, meta.model, meta.years, meta.manufacturer].join(' ').toLowerCase().includes(supplierMarketQuery.trim().toLowerCase()));
  };
  const supplierMarketFiltered = () => supplierProducts.filter(item => supplierMarketMatches(item) && (supplierMarketFilter === 'all' || (supplierMarketFilter === 'discounted' && item.discount) || (supplierMarketFilter === 'bonus' && bonusTiers(item).length)));
  const supplierMarketFilterOptions = field => supplierMarketFilterValues(field).map(value => `<option value="${esc(value)}"${supplierMarketAdvanced[field] === value ? ' selected' : ''}>${esc(supplierMarketFilterLabel(field, value))}</option>`).join('');
  const supplierMarketFilterMarkup = () => supplierMarketFilterFields.map(field => `<label class="merchant-commercial-field"><span>${field.label}</span><select data-market-filter="${field.key}" aria-label="${field.label}"><option value="all">${field.all}</option>${supplierMarketFilterOptions(field.key)}</select></label>`).join('');
  const supplierMarketFilterSheet = () => {
    if (!supplierMarketFilterOpen) return '';
    return `<div class="merchant-commercial-modal-backdrop" data-action="supplier-market-filter-close"></div><section class="merchant-commercial-sheet merchant-commercial-sheet--filters" role="dialog" aria-modal="true" aria-labelledby="supplier-market-filter-title"><div class="merchant-commercial-sheet__handle"></div><div class="merchant-commercial-sheet__head"><div><small>تضييق سوق الموردين</small><h2 id="supplier-market-filter-title">فلاتر القطع</h2></div><button class="merchant-commercial-sheet__close" type="button" data-action="supplier-market-filter-close" aria-label="إغلاق الفلاتر">${icon('x', 19)}</button></div><p class="merchant-commercial-sheet__copy">اختَر الحقول نفسها المتاحة في بيانات القطعة، وسيبقى البحث بالاسم أو رقم OEM متاحًا خارج هذه النافذة.</p><div class="merchant-commercial-filter-grid">${supplierMarketFilterMarkup()}</div><div class="merchant-commercial-filter-summary" role="status">${supplierMarketAdvancedActive() ? `مفعّل ${digits(supplierMarketAdvancedCount())} فلاتر` : 'ما في فلاتر إضافية مفعّلة'}</div><div class="merchant-commercial-actions merchant-commercial-filter-actions"><button class="merchant-commercial-secondary" type="button" data-action="supplier-market-filter-reset">مسح الكل</button><button class="merchant-commercial-primary" type="button" data-action="supplier-market-filter-apply">عرض النتائج${icon('check', 16)}</button></div></section>`;
  };
  const supplierMarketPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('سوق التوريد')}${runtime('permission')}`;
    if (state === 'loading') return header('سوق التوريد') + loading();
    if (state === 'error' || state === 'offline') return header('سوق التوريد') + runtime(state);
    const list = state === 'empty' ? [] : supplierMarketFiltered();
    const counts = { all: supplierProducts.length, discounted: supplierProducts.filter(item => item.discount).length, bonus: supplierProducts.filter(item => bonusTiers(item).length).length };
     const hasMarketFilter = Boolean(supplierMarketQuery || supplierMarketAdvancedActive() || supplierMarketFilter !== 'all');
     const empty = `<section class="merchant-commercial-empty"><span>${icon('box', 29)}</span><h2>${hasMarketFilter ? 'ما لقينا قطعة مطابقة' : 'ما في قطع متاحة الآن'}</h2><p>${hasMarketFilter ? 'وسّع البحث أو امسح بعض الفلاتر حتى تشوف قطعًا أكثر.' : 'سيظهر سوق الموردين هنا عندما تتوفر قطع منشورة لحسابك.'}</p>${hasMarketFilter ? '<button class="merchant-commercial-secondary" type="button" data-action="supplier-market-filter-reset">مسح الفلاتر والبحث</button>' : ''}</section>`;
     return `${header('سوق التوريد')}<main class="merchant-commercial-main">${hero('قطع الموردين', 'لمتجرك.', 'تصفّح قطع الموردين المقبولين، قارن الحد الأدنى وشرائح السعر، ثم أضف القطعة إلى سلة التوريد قبل مراجعة الطلب.', 'supply', `${digits(list.length)} أصناف`, 'سوق خاص بالتجار')}${feedback()}<div class="merchant-commercial-notice">${icon('shield', 15)}<span><b>سوق خاص بالتاجر المقبول</b><br>المورد يحدد شرائح السعر وعروض البونص، وأنت تختار الكمية التي تحتاجها عند الطلب.</span></div><section class="merchant-commercial-toolbar merchant-commercial-supplier-toolbar merchant-commercial-supplier-toolbar--filterable" aria-labelledby="supplier-market-title"><div class="merchant-commercial-toolbar__head"><div><span class="merchant-commercial-eyebrow">سوق الموردين</span><h2 id="supplier-market-title">اختار القطعة <em>المناسبة.</em></h2></div><strong>${digits(list.length)} أصناف</strong></div><div class="merchant-commercial-search-row"><label class="merchant-commercial-search">${icon('search', 17)}<input id="supplier-market-search" type="search" value="${esc(supplierMarketQuery)}" placeholder="اسم القطعة أو رقم OEM" aria-label="ابحث في قطع الموردين"></label><button class="merchant-commercial-filter-button" type="button" data-action="supplier-market-filter-toggle" aria-haspopup="dialog" aria-expanded="${supplierMarketFilterOpen}">${icon('filter', 16)}<span>الفلاتر</span>${supplierMarketAdvancedCount() ? `<small>${digits(supplierMarketAdvancedCount())}</small>` : ''}</button></div><div class="merchant-commercial-tabs" role="tablist" aria-label="فلترة سوق الموردين">${[['all', 'كل القطع'], ['discounted', 'عليها خصم'], ['bonus', 'البونص']].map(([value, label]) => `<button type="button" role="tab" aria-selected="${supplierMarketFilter === value}" data-action="supplier-market-filter" data-value="${value}">${label}<small>${digits(counts[value])}</small></button>`).join('')}</div></section><section class="merchant-commercial-list merchant-supplier-market-list" aria-label="قطع الموردين" aria-live="polite">${list.length ? list.map(supplierCard).join('') : empty}</section>${privacy('تظهر أسعار الموردين للتاجر المقبول فقط. يحدد المورد شرائح السعر وعروض البونص، ويحدد التاجر الكمية المطلوبة، ويبقى التوصيل والتواصل داخل مسار Spary.')}</main>${dock('supply-market')}${supplierOrderSheet()}${supplierMarketFilterSheet()}`;
  };
  const supplierDirectoryPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('الموردون')}${runtime('permission')}`;
    if (state === 'loading') return header('الموردون') + loading();
    if (state === 'error' || state === 'offline') return header('الموردون') + runtime(state);
    const list = state === 'empty' ? [] : supplierDirectory.filter(supplierDirectoryMatches);
    return `${header('الموردون')}<main class="merchant-commercial-main">${hero('اختار موردًا', 'لمتجرك.', 'تصفّح الموردين المقبولين، ثم افتح صفحة المورد لترى قطعه وشرائح السعر قبل بدء طلب التوريد.', 'supply', `${digits(list.length)} مورد`, 'دليل خاص بالتجار')}${feedback()}<div class="merchant-commercial-notice">${icon('shield', 15)}<span><b>دليل خاص بالتاجر المقبول</b><br>بيانات الموردين وقطعهم لا تظهر للزبون، وطلب التوريد يبقى داخل مسار التاجر.</span></div><section class="merchant-commercial-toolbar merchant-commercial-supplier-toolbar" aria-labelledby="supplier-directory-title"><div class="merchant-commercial-toolbar__head"><div><span class="merchant-commercial-eyebrow">الموردون</span><h2 id="supplier-directory-title">مين يناسب <em>متجرك؟</em></h2></div><strong>${digits(list.length)} مورد</strong></div><div class="merchant-commercial-search-row"><label class="merchant-commercial-search">${icon('search', 17)}<input id="supplier-directory-search" type="search" value="${esc(supplierDirectoryQuery)}" placeholder="اسم المورد أو نوع القطع" aria-label="ابحث عن مورد"></label></div></section><section class="merchant-supplier-directory-list" aria-label="الموردون المقبولون" aria-live="polite">${list.length ? list.map(supplierDirectoryCard).join('') : `<section class="merchant-commercial-empty merchant-supplier-directory-empty"><span>${icon('supply', 29)}</span><h2>${supplierDirectoryQuery ? 'ما لقينا مورد مطابق' : 'ما في موردين متاحين الآن'}</h2><p>${supplierDirectoryQuery ? 'جرّب اسم المورد أو نوع القطع بشكل مختلف.' : 'سيظهر هنا الموردون المقبولون عندما يتوفرون لحسابك.'}</p>${supplierDirectoryQuery ? '<button class="merchant-commercial-secondary" type="button" data-action="supplier-directory-clear">مسح البحث</button>' : ''}</section>`}</section>${privacy('تظهر أسعار الموردين للتاجر المقبول فقط. عند اختيار قطعة، يطّلع التاجر على عروض الكمية التي يحددها المورد ثم يحدد الكمية التي يحتاجها عند الطلب.')}</main>${dock('market')}`;
  };
  const supplierDetailPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('المورد')}${runtime('permission')}`;
    if (state === 'loading') return header('المورد') + loading();
    if (state === 'error' || state === 'offline') return header('المورد') + runtime(state);
    const supplier = supplierById(params.get('supplier')) || supplierDirectory[0];
    const allProducts = supplierProductsFor(supplier.id);
    const list = state === 'empty' ? [] : allProducts.filter(supplierProductMatches);
    return `${header('المورد', 'العودة إلى الموردين')}<main class="merchant-commercial-main"><section class="merchant-supplier-detail-hero"><span class="merchant-supplier-detail-hero__media"><img src="${image(supplier.image)}" alt="" loading="eager"><span>مورد للتجار</span></span><div class="merchant-supplier-detail-hero__body"><span class="merchant-supplier-detail-hero__eyebrow">${esc(supplier.focus)}</span><h1>${esc(supplier.name)}</h1><p>${esc(supplier.meta)}</p><span class="merchant-supplier-detail-hero__area">${icon('map', 13)}${esc(supplier.area)}</span><div class="merchant-supplier-detail-hero__facts"><b>${digits(allProducts.length)} أصناف</b><span>شرائح كمية واضحة</span></div></div></section>${feedback()}<p class="merchant-supplier-detail-note">${icon('shield', 15)}<span>هذه الصفحة خاصة بالتاجر. اختر قطعة وراجع الحد الأدنى وشرائح السعر التي يحددها المورد، ثم حدد الكمية التي تحتاجها قبل إضافتها إلى السلة.</span></p><section class="merchant-commercial-toolbar merchant-commercial-supplier-toolbar" aria-labelledby="supplier-products-title"><div class="merchant-commercial-toolbar__head"><div><span class="merchant-commercial-eyebrow">قطع المورد</span><h2 id="supplier-products-title">تسوّق من <em>${esc(supplier.name)}</em></h2></div><strong>${digits(list.length)} أصناف</strong></div><div class="merchant-commercial-search-row"><label class="merchant-commercial-search">${icon('search', 17)}<input id="supplier-detail-search" type="search" value="${esc(supplierDetailQuery)}" placeholder="اسم القطعة أو رقم OEM" aria-label="ابحث في قطع المورد"></label></div></section><section id="supplier-detail-results" class="merchant-supplier-detail-results" aria-label="قطع المورد حسب الفئة" aria-live="polite">${supplierDetailRails(list)}</section>${privacy('أنت تطّلع على عروض الكمية التي يحددها المورد، ثم تضيف الكمية المطلوبة إلى السلة قبل تأكيد الطلب. لا توجد وسيلة تواصل مباشرة.')}</main>${dock('market')}${supplierOrderSheet()}`;
  };

  const supplierPartDetailPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('تفاصيل القطعة')}${runtime('permission')}`;
    if (state === 'loading') return header('تفاصيل القطعة') + loading();
    if (state === 'error' || state === 'offline') return header('تفاصيل القطعة') + runtime(state);
    const item = supplierProducts.find(product => product.id === params.get('part'));
    if (!item) return `${header('تفاصيل القطعة', 'العودة إلى سوق التوريد')}<main class="merchant-commercial-main"><section class="merchant-commercial-empty merchant-supplier-part-detail-empty"><span>${icon('box', 29)}</span><h2>ما لقينا القطعة</h2><p>ربما لم تعد القطعة منشورة أو أن الرابط لم يعد صالحًا. ارجع إلى سوق الموردين لاختيار قطعة أخرى.</p><button class="merchant-commercial-primary" type="button" data-action="supply-market">افتح سوق الموردين${icon('chevron', 15)}</button></section></main>${dock('supply-market')}`;
    const meta = supplierMarketMeta(item);
    const supplier = supplierById(item.supplierId) || { name: item.supplier, area: item.area, focus: 'مورد للتجار' };
    const bonus = bonusTiers(item);
    const category = supplierCategoryMeta.find(entry => entry.id === item.category)?.title || 'قطع المورد';
    const pricing = item.pricing === 'single'
      ? `<div class="merchant-supplier-part-detail-single-price"><span>سعر موحّد للقطعة</span><b dir="ltr">${money(item.tiers[0][1])}<small> د.أ / قطعة</small></b></div>`
      : `<ul class="sup-tiers merchant-supplier-part-detail-tiers" aria-label="شرائح سعر ${esc(item.item)}">${item.tiers.map(tier => `<li><span>من ${digits(tier[0])} قطع</span><b dir="ltr">${money(tier[1])}<small> د.أ / قطعة</small></b></li>`).join('')}</ul>`;
    const bonusMarkup = bonus.length ? `<div class="merchant-supplier-part-detail-bonus"><div>${icon('gift', 16)}<b>بونص على الكمية</b></div><p>عند بلوغ إحدى الشرائح التالية تُضاف القطع المجانية حسب العرض المنشور.</p><ul class="sup-tiers merchant-supplier-part-detail-tiers">${bonus.map(([buy, get]) => `<li><span>اشترِ ${digits(buy)} قطع</span><b dir="ltr">${digits(get)}<small> مجانًا</small></b></li>`).join('')}</ul></div>` : '';
    const facts = [['الماركة', meta.brand || 'غير محددة'], ['الموديل', meta.model || 'غير محدد'], ['سنوات الصنع', meta.years || 'غير محددة'], ['الشركة المصنعة', meta.manufacturer || 'غير محددة'], ['بلد المنشأ', meta.origin || 'غير محدد'], ['الأصالة', meta.authenticity || 'غير محددة'], ['حالة القطعة', meta.condition === 'used' ? 'مستعملة' : 'جديدة'], ['الكفالة', meta.warranty || 'غير محددة']];
    return `${header('تفاصيل القطعة', 'العودة إلى صفحة المورد')}<main class="merchant-commercial-main merchant-supplier-part-detail-main">${feedback()}<section class="merchant-supplier-part-detail-hero" aria-labelledby="supplier-part-title"><div class="merchant-supplier-part-detail-hero__media"><img src="${image(item.image)}" alt="${esc(item.item)}" loading="eager">${item.discount ? '<span class="sup-pct sup-pct--discount">خصم</span>' : bonus.length ? '<span class="sup-pct sup-pct--bonus">بونص</span>' : ''}</div><div class="merchant-supplier-part-detail-hero__body"><span class="merchant-supplier-part-detail-hero__category">${esc(category)}</span><h1 id="supplier-part-title">${esc(item.item)}</h1><p>${icon('supply', 13)}${esc(supplier.name)}</p><span class="merchant-supplier-part-detail-hero__area">${icon('map', 13)}${esc(supplier.area)}</span><div class="merchant-commercial-supplier-tags" aria-label="حالات القطعة">${supplierMarketTags(item)}</div><span class="sup-oem merchant-supplier-part-detail-oem" dir="ltr" aria-label="رقم OEM ${esc(item.oem)}"><span class="sup-oem__label">OEM</span><b>${esc(item.oem)}</b></span></div></section><p class="merchant-supplier-part-detail-note">${icon('shield', 15)}<span>هذه القطعة متاحة للتاجر المقبول فقط. أنت تحدد الكمية المطلوبة، بينما يحدد المورد الحد الأدنى وشرائح السعر.</span></p><section class="merchant-supplier-part-detail-section" aria-labelledby="supplier-part-fit-title"><div class="merchant-supplier-part-detail-section__head"><div><h2 id="supplier-part-fit-title">بيانات القطعة والتوافق</h2><p>المعلومات المنشورة من المورد قبل إضافتها إلى سلة التوريد.</p></div><strong>${meta.model === 'عام' ? 'قطعة عامة' : 'توافق محدد'}</strong></div><div class="merchant-supplier-part-detail-facts">${facts.map(([label, value]) => `<div><small>${label}</small><b>${esc(value)}</b></div>`).join('')}</div><div class="merchant-supplier-part-detail-fit">${icon('car', 17)}<div><small>التوافق</small><b>${esc(item.fit)}</b></div></div></section><section class="merchant-supplier-part-detail-section" aria-labelledby="supplier-part-pricing-title"><div class="merchant-supplier-part-detail-section__head"><div><h2 id="supplier-part-pricing-title">سعر التوريد</h2><p>السعر يتغير حسب الكمية التي تختارها عند الإضافة إلى السلة.</p></div><strong>حد أدنى ${digits(item.min)} قطع</strong></div>${pricing}${item.expiry ? `<span class="merchant-supplier-part-detail-expiry">${icon('clock', 12)}${esc(item.expiry)}</span>` : ''}${bonusMarkup}</section><section class="merchant-supplier-part-detail-cta" aria-labelledby="supplier-part-cart-title"><div><h2 id="supplier-part-cart-title">جاهز لإضافتها إلى السلة؟</h2><p>حدد الكمية المطلوبة في الخطوة التالية. لن يُرسل طلب التوريد قبل مراجعة السلة وتأكيده.</p></div><button class="merchant-commercial-primary merchant-commercial-primary--full" type="button" data-action="supplier-order" data-id="${item.id}">${icon('cart', 17)}أضف للسلة</button></section>${privacy('لا توجد وسيلة تواصل مباشرة مع المورد. بعد مراجعة السلة يتم تأكيد طلب التوريد، ويُنسّق التوصيل عبر Spary وشركات التوصيل المرتبطة بالتطبيق.')}</main>${dock('supply-market')}${supplierOrderSheet()}`;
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
    const statusTone = meta.tone === 'warm' ? 'pending' : meta.tone === 'error' ? 'declined' : meta.tone === 'neutral' ? 'active' : 'closed';
    const actionLabel = order.status === 'pending' ? 'راجع الطلب' : 'تفاصيل الطلب';
    const helper = order.status === 'pending' ? `بانتظار قرار المورد · أمامه ${SUPPLIER_RESPONSE_WINDOW_MINUTES} دقيقة للرد` : 'السعر النهائي يثبت بعد تأكيد المورد';
    return `<article class="merchant-supplier-order-card merchant-supplier-order-card--${statusTone}">
      <header class="merchant-supplier-order-card__head">
        <div class="merchant-supplier-order-card__ref"><span>طلب توريد</span><b dir="ltr">#${digits(order.id)}</b><small>· ${esc(order.when)}</small></div>
        <span class="merchant-supplier-order-card__status">${icon(meta.icon, 13)}<b>${meta.label}</b></span>
      </header>
      <div class="merchant-supplier-order-card__supplier"><span class="merchant-supplier-order-card__supplier-icon">${icon('supply', 17)}</span><div><b>${esc(order.supplier)}</b><small>${esc(order.area)}</small></div></div>
      <div class="merchant-supplier-order-card__item"><span class="merchant-supplier-order-card__media"><img src="${image(order.image)}" alt="${esc(order.item)}" loading="lazy"></span><div><small>القطعة المطلوبة</small><h3>${esc(order.item)}</h3><p>${helper}</p></div></div>
      <div class="merchant-supplier-order-card__facts" aria-label="تفاصيل طلب التوريد"><div><small>الكمية</small><b dir="ltr">${digits(order.qty)} <em>قطعة</em></b></div><div><small>الإجمالي التقديري</small><b dir="ltr">${money(order.total)} <em>د.أ</em></b></div></div>
      <footer class="merchant-supplier-order-card__footer"><span>${icon('shield', 13)}<small>الدفع والتسليم عبر مسار Spary</small></span><button class="merchant-commercial-${order.status === 'pending' ? 'primary' : 'secondary'}" type="button" data-action="open-supplier-order" data-id="${order.id}">${actionLabel}${icon('chevron', 14)}</button></footer>
    </article>`;
  };
  const supplierOrderDetail = () => {
    const order = supplierOrders.find(item => item.id === selectedOrderId);
    if (!order) return '';
    const meta = orderMeta[order.status] || orderMeta.pending;
    return `<div class="merchant-commercial-modal-backdrop" data-action="close-supplier-order-detail"></div><section class="merchant-commercial-sheet" role="dialog" aria-modal="true" aria-labelledby="supplier-order-detail-title"><div class="merchant-commercial-sheet__handle"></div><div class="merchant-commercial-sheet__head"><div><small>طلب توريد</small><h2 id="supplier-order-detail-title">طلب <span dir="ltr">${digits(order.id)}</span></h2></div><button class="merchant-commercial-sheet__close" type="button" data-action="close-supplier-order-detail" aria-label="إغلاق">${icon('x', 19)}</button></div><div class="merchant-commercial-status merchant-commercial-status--${meta.tone === 'good' ? '' : meta.tone === 'warm' ? 'warm' : meta.tone === 'error' ? 'error' : 'neutral'}">${icon(meta.icon, 13)}${meta.label}</div><p class="merchant-commercial-sheet__copy"><b>${esc(order.item)}</b> · ${esc(order.supplier)} · ${esc(order.area)}</p><div class="merchant-commercial-sheet__summary"><span>الكمية</span><b dir="ltr">${digits(order.qty)} قطع</b><span>الإجمالي التقديري</span><b dir="ltr">${money(order.total)} د.أ</b></div><p class="merchant-commercial-notice ${order.status === 'pending' ? 'merchant-commercial-notice--warm' : ''}">${icon(order.status === 'pending' ? 'clock' : 'info', 15)}<span>${order.status === 'pending' ? `بانتظار قرار المورد. أمامه ${SUPPLIER_RESPONSE_WINDOW_MINUTES} دقيقة للرد، ولا نعتبر الطلب مؤكدًا قبل قبوله.` : 'لا يوجد تواصل مباشر؛ الدفع والتسليم والنقص أو التالف تتم متابعتها عبر مسار Spary وشركات التوصيل المرتبطة به.'}</span></p><div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="button" data-action="go-market">اطلب صنفًا آخر${icon('chevron', 15)}</button><button class="merchant-commercial-secondary" type="button" data-action="close-supplier-order-detail">إغلاق</button></div>${privacy('لا يوجد إجراء لإثبات الاستلام أو تقييم المورد في الإصدار الأول.')}</section>`;
  };
  const supplierOrdersPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('طلبات الموردين')}${runtime('permission')}`;
    if (state === 'loading') return header('طلبات الموردين') + loading();
    if (state === 'error' || state === 'offline') return header('طلبات الموردين') + runtime(state);
    const list = orderVisible();
    const summaryOrders = state === 'empty' ? [] : supplierOrders;
    const pendingCount = summaryOrders.filter(order => order.status === 'pending').length;
    const activeCount = summaryOrders.filter(order => ['accepted', 'delivering'].includes(order.status)).length;
    const closedCount = summaryOrders.filter(order => ['delivered', 'declined'].includes(order.status)).length;
    return `${header('طلبات الموردين')}<main class="merchant-commercial-main merchant-supplier-orders-main">${hero('طلبات التوريد،', 'تحت السيطرة.', 'تابع الكمية وحالة كل طلب من الموردين المقبولين، واعرف الخطوة التالية قبل متابعة التوريد.', 'list', `${digits(summaryOrders.length)} طلبات`, 'سجل التوريد')}<nav class="merchant-orders-route-switcher" aria-label="مساحة الطلبات" role="tablist"><button type="button" role="tab" aria-selected="false" data-action="go-customer-orders"><span>طلبات الزبائن</span><small>الرد على طلبات قطع متجرك</small></button><button type="button" role="tab" aria-selected="true" class="is-active"><span>طلبات الموردين</span><small>متابعة طلبات التوريد</small></button></nav>${feedback()}<section class="merchant-commercial-summary merchant-supplier-orders-summary" aria-label="ملخص طلبات الموردين"><span data-tone="pending"><b>${digits(pendingCount)}</b><small>بانتظار الرد</small></span><i></i><span data-tone="active"><b>${digits(activeCount)}</b><small>قيد التوريد</small></span><i></i><span data-tone="closed"><b>${digits(closedCount)}</b><small>مغلقة</small></span></section><section class="merchant-commercial-toolbar merchant-supplier-orders-toolbar" aria-labelledby="supplier-orders-title"><div class="merchant-commercial-toolbar__head"><div><span class="merchant-commercial-eyebrow">سجل التوريد</span><h2 id="supplier-orders-title">طلباتك من الموردين</h2></div><strong>${digits(list.length)} طلبات</strong></div><div class="merchant-commercial-tabs" role="tablist" aria-label="فلترة طلبات الموردين">${[['all', 'كل الطلبات', summaryOrders.length], ['pending', 'بانتظار الرد', pendingCount], ['active', 'قيد التوريد', activeCount], ['closed', 'مغلقة', closedCount]].map(([value, label, count]) => `<button type="button" role="tab" aria-selected="${orderFilter === value}" data-action="order-filter" data-value="${value}">${label}<small>${digits(count)}</small></button>`).join('')}</div></section><section class="merchant-commercial-list merchant-supplier-orders-list" aria-label="طلبات التاجر من الموردين" aria-live="polite">${list.length ? list.map(supplierOrderCard).join('') : `<section class="merchant-commercial-empty"><span>${icon('list', 29)}</span><h2>${orderFilter === 'all' ? 'ما عندك طلبات توريد' : 'ما في طلبات بهالحالة'}</h2><p>${orderFilter === 'all' ? 'لما تختار صنفًا من سوق الموردين، يظهر طلبك هنا حتى يردّ المورد.' : 'بدّل الفلتر حتى تشوف الطلبات المسجلة.'}</p><button class="merchant-commercial-primary" type="button" data-action="go-market">${icon('box', 16)}افتح سوق الموردين</button></section>`}</section>${privacy('المورد وأسعاره لا يظهران للزبون. الدفع، التسليم، النقص والتالف خارج المنصة.')}</main>${dock('')}${supplierOrderDetail()}`;
  };

  const page = () => {
    if (screen === 'MER-08') return freeDeliveryPage();
    if (screen === 'MER-10') return offersPage();
    if (screen === 'MER-11') return params.get('view') === 'market' ? supplierMarketPage() : supplierDirectoryPage();
    if (screen === 'MER-13') return supplierDetailPage();
    if (screen === 'MER-14') return supplierPartDetailPage();
    return supplierOrdersPage();
  };

  const render = () => { app.innerHTML = `<div class="merchant-commercial-shell${runtimeStates.includes(state) || state === 'loading' ? ' is-runtime' : ''}">${page()}</div>`; if (screen === 'MER-10') { app.querySelector('[data-action="customer-offers"]')?.remove(); app.querySelectorAll('[data-action="new-offer"]').forEach(button => { button.innerHTML = button.innerHTML.replace('أنشئ عرضًا', 'أنشئ عرضًا جديدًا'); }); app.querySelectorAll('[data-action="restore-offer"]').forEach(button => { button.innerHTML = button.innerHTML.replace('معاينة الإعادة', 'إعادة العرض'); }); } };
  const showToast = message => { toast = message; render(); window.setTimeout(() => { toast = ''; render(); }, 3600); };
  const syncOfferPreview = form => {
    const product = offers.find(item => item.id === form.elements.product?.value) || offerEditorProducts()[0] || { original: 0 };
    const preview = app.querySelector('.merchant-offer-preview');
    if (preview) preview.outerHTML = offerPreview(product, form.elements.price?.value || '');
    const hint = form.querySelector('.merchant-offer-existing-hint');
    if (hint && product.original) hint.textContent = `يجب أن يكون أقل من ${money(product.original)} د.أ.`;
  };

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const id = button.dataset.id;
    if (action === 'back') return goBack();
    if (action === 'home') return goHome();
    if (action === 'market') return goMarket();
    if (action === 'supply-market') return goSupplierMarket();
    if (action === 'parts') return go('../MER-04-merchant-parts/index.html?from=merchant-commercial');
    if (action === 'orders') return goOrders();
    if (action === 'go-customer-orders') return go('../MER-07-merchant-orders/index.html?from=merchant-orders');
    if (action === 'supplier-orders') return goSupplierOrders();
    if (action === 'offers') return goOffers();
    if (action === 'account') return goAccount();
    if (action === 'notifications') return go('../SH-07-notifications/index.html?from=merchant-commercial&role=merchant');
    if (action === 'select-ad-image') { announcementImage = button.dataset.image || announcementImage; return render(); }
    if (action === 'retry') { state = 'loading'; render(); return window.setTimeout(() => { state = 'default'; showToast('رجعت آخر حالة محفوظة.'); }, 650); }
    if (action === 'toggle-free') { freeDeliveryEnabled = !freeDeliveryEnabled; render(); return; }
    if (action === 'save-free') return showToast(freeDeliveryEnabled ? `تم حفظ التوصيل المجاني من ${digits(freeDeliveryThreshold)} د.أ.` : 'تم إيقاف التوصيل المجاني من متجرك.');
    if (action === 'new-offer' && params.get('plan') !== 'free') { offerEditorOpen = true; offerEditingId = null; return render(); }
    if (action === 'edit-offer') { offerEditorOpen = true; offerEditingId = id; return render(); }
    if (action === 'close-offer-editor') { offerEditorOpen = false; offerEditingId = null; return render(); }
    if (action === 'stop-offer') { const item = offers.find(offer => offer.id === id); if (item) item.status = 'expired'; return showToast('أوقفنا العرض؛ سيعود السعر الأصلي للزبون.'); }
    if (action === 'restore-offer') { offerEditorOpen = true; offerEditingId = id; return render(); }
    if (action === 'supplier-open') return go(`../MER-13-merchant-supplier/index.html?supplier=${encodeURIComponent(id)}&from=merchant-suppliers`);
    if (action === 'supplier-open-part') return go(`../MER-14-merchant-supplier-part/index.html?part=${encodeURIComponent(id)}&from=merchant-suppliers`);
    if (action === 'supplier-directory-clear') { supplierDirectoryQuery = ''; return render(); }
    if (action === 'supplier-market-clear') { supplierMarketQuery = ''; return render(); }
    if (action === 'supplier-market-filter-toggle') { supplierMarketFilterOpen = !supplierMarketFilterOpen; return render(); }
    if (action === 'supplier-market-filter-close' || action === 'supplier-market-filter-apply') { supplierMarketFilterOpen = false; return render(); }
    if (action === 'supplier-market-filter-reset') { supplierMarketAdvanced = { ...supplierMarketFilterDefaults }; supplierMarketFilter = 'all'; supplierMarketQuery = ''; supplierMarketFilterOpen = false; return render(); }
    if (action === 'supplier-market-filter') { supplierMarketFilter = button.dataset.value || 'all'; return render(); }
    if (action === 'supplier-detail-clear') { supplierDetailQuery = ''; return render(); }
    if (action === 'supplier-order') { supplierOrderProduct = id; return render(); }
    if (action === 'close-supplier-order') { supplierOrderProduct = null; return render(); }
    if (action === 'order-filter') { orderFilter = button.dataset.value || 'all'; return render(); }
    if (action === 'open-supplier-order') { selectedOrderId = id; return render(); }
    if (action === 'close-supplier-order-detail') { selectedOrderId = null; return render(); }
    if (action === 'go-market') return goSupplierMarket();
    if (action === 'filter-info') return showToast('الفلاتر تفصل طلبات بانتظار الرد عن الطلبات النشطة والمغلقة.');
  });

  app.addEventListener('keydown', event => {
    const card = event.target.closest('.merchant-commercial-supplier-card[data-action="supplier-open-part"]');
    if (!card || (event.key !== 'Enter' && event.key !== ' ')) return;
    if (event.target !== card) return;
    event.preventDefault();
    go(`../MER-14-merchant-supplier-part/index.html?part=${encodeURIComponent(card.dataset.id)}&from=merchant-suppliers`);
  });

  app.addEventListener('input', event => {
    if (event.target.id === 'free-delivery-threshold') { freeDeliveryThreshold = Math.max(0, Number(event.target.value) || 0); const preview = app.querySelector('.merchant-commercial-preview'); if (preview) { const temp = freePreview(); preview.replaceWith(new DOMParser().parseFromString(temp, 'text/html').body.firstElementChild); } }
    if (event.target.closest('#merchant-announcement-form') && event.target.name === 'title') { announcementDraft.title = event.target.value; const preview = app.querySelector('.merchant-ad-preview'); if (preview) preview.outerHTML = announcementPreview(); }
    if (event.target.closest('#merchant-announcement-form') && event.target.name === 'description') { announcementDraft.description = event.target.value; const preview = app.querySelector('.merchant-ad-preview'); if (preview) preview.outerHTML = announcementPreview(); }
    if (event.target.closest('#merchant-offer-form') && ['product', 'price', 'ends'].includes(event.target.name)) syncOfferPreview(event.target.form);
    if (event.target.id === 'supplier-directory-search') { supplierDirectoryQuery = event.target.value; const list = app.querySelector('.merchant-supplier-directory-list'); if (list) { const filtered = supplierDirectory.filter(supplierDirectoryMatches); list.innerHTML = filtered.length ? filtered.map(supplierDirectoryCard).join('') : `<section class="merchant-commercial-empty merchant-supplier-directory-empty"><span>${icon('search', 29)}</span><h2>ما لقينا مورد مطابق</h2><p>جرّب اسم المورد أو نوع القطع بشكل مختلف.</p><button class="merchant-commercial-secondary" type="button" data-action="supplier-directory-clear">مسح البحث</button></section>`; } }
    if (event.target.id === 'supplier-market-search') { supplierMarketQuery = event.target.value; const list = app.querySelector('.merchant-supplier-market-list'); if (list) { const filtered = supplierMarketFiltered(); list.innerHTML = filtered.length ? filtered.map(supplierCard).join('') : `<section class="merchant-commercial-empty"><span>${icon('search', 29)}</span><h2>ما لقينا قطعة مطابقة</h2><p>جرّب اسم القطعة أو رقم OEM مختلف.</p><button class="merchant-commercial-secondary" type="button" data-action="supplier-market-clear">مسح البحث</button></section>`; const count = app.querySelector('.merchant-commercial-supplier-toolbar .merchant-commercial-toolbar__head > strong'); if (count) count.textContent = `${digits(filtered.length)} أصناف`; } }
    if (event.target.id === 'supplier-detail-search') { supplierDetailQuery = event.target.value; const supplier = supplierById(params.get('supplier')) || supplierDirectory[0]; const results = app.querySelector('#supplier-detail-results'); if (results) { const filtered = supplierProductsFor(supplier.id).filter(supplierProductMatches); results.innerHTML = supplierDetailRails(filtered); } }
  });

  app.addEventListener('change', event => {
    if (event.target.closest('#merchant-offer-form') && event.target.name === 'product') {
      const product = offers.find(item => item.id === event.target.value) || offerEditorProducts()[0];
      if (product) {
        if (event.target.form.elements.price) event.target.form.elements.price.value = product.price || '';
        if (event.target.form.elements.ends) event.target.form.elements.ends.value = product.ends || '';
      }
      syncOfferPreview(event.target.form);
    }
    if (event.target.closest('#merchant-offer-form') && ['price', 'ends'].includes(event.target.name)) syncOfferPreview(event.target.form);
    if (event.target.id === 'merchant-ad-image-file' && event.target.files?.[0]) { const reader = new FileReader(); reader.onload = () => { announcementImage = String(reader.result || ''); render(); }; reader.readAsDataURL(event.target.files[0]); }
    if (event.target.dataset.marketFilter) { supplierMarketAdvanced[event.target.dataset.marketFilter] = event.target.value || 'all'; render(); }
  });

  app.addEventListener('submit', event => {
    if (event.target.id === 'merchant-announcement-form') {
      event.preventDefault();
      const data = new FormData(event.target);
      const title = String(data.get('title') || '').trim();
      const description = String(data.get('description') || '').trim();
      const error = app.querySelector('#merchant-ad-form-error');
      if (!title || !description || !announcementImage) { if (error) { error.hidden = false; error.querySelector('span').textContent = 'أكمل عنوان الإعلان والوصف واختر صورة قبل الحفظ.'; } return; }
      const next = { id: `ad-${Date.now()}`, title, description, image: announcementImage, status: 'active' };
      merchantAds[merchantId] = [next, ...currentMerchantAds()];
      saveMerchantAds(merchantAds);
      announcementDraft = { title: '', description: '' };
      announcementImage = 'offers/offer-2.webp';
      announcementJustSaved = true;
      showToast('تم حفظ الإعلان؛ سيظهر الآن في صفحة متجرك للزبون.');
    }
    if (event.target.id === 'merchant-offer-form') {
      event.preventDefault();
      const data = new FormData(event.target);
      const error = app.querySelector('#offer-form-error');
      const product = offers.find(item => item.id === data.get('product')) || offerEditorProducts()[0];
      const price = Number(data.get('price'));
      if (!product) { if (error) { error.hidden = false; error.querySelector('span').textContent = 'أضف قطعة إلى متجرك أولًا حتى تتمكن من إنشاء عرض عليها.'; } return; }
      if (!price || price <= 0 || price >= product.original) { if (error) { error.hidden = false; error.querySelector('span').textContent = `سعر العرض يجب أن يكون أقل من ${money(product.original)} د.أ.`; } return; }
      product.price = price; product.ends = data.get('ends') || product.ends; product.status = 'active';
      offerEditorOpen = false; offerEditingId = null; offerSaved = true; showToast('تم حفظ العرض للمعاينة؛ سيظهر للزبون حتى تاريخ النهاية.');
    }
    if (event.target.id === 'supplier-order-form') {
      event.preventDefault();
      const item = supplierProducts.find(product => product.id === supplierOrderProduct);
      const quantity = Number(new FormData(event.target).get('quantity'));
      if (!item || quantity < item.min) return;
      const groups = window.SparyShopping.read('supply', []);
      let group = groups.find(group => group.id === item.supplierId);
      const id = 1000 + Number(item.id.replace('sup-', ''));
      if (!group) { group = {id:item.supplierId,name:item.supplier,area:item.area,items:[]}; groups.push(group); }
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
