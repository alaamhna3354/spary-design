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
  let toast = screen!=='MER-12' && params.get('created') === '1' ? 'تم تجهيز طلب التوريد للمعاينة.' : '';
  let freeDeliveryEnabled = params.get('enabled') !== '0';
  let freeDeliveryThreshold = 100;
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
  let supplierDirectoryQuery = '';
  const directorySearch = params.get('from') === 'supplier-directory' ? params.get('q') || '' : '';
  let supplierMarketQuery = screen === 'MER-11' ? directorySearch : '';
  let supplierMarketFilter = ['all', 'offers', 'discounted', 'bonus'].includes(params.get('filter')) ? params.get('filter') : 'all';
  let supplierMarketDraft = null;
  const supplierMarketFilterFields = [
    { key: 'category', label: 'الفئات', all: 'كل الفئات' },
    { key: 'brand', label: 'الماركة', all: 'كل الماركات' },
    { key: 'model', label: 'الموديل', all: 'كل الموديلات' },
    { key: 'years', label: 'سنوات الصنع', all: 'كل السنوات' },
    { key: 'manufacturer', label: 'الشركة المصنعة', all: 'كل الشركات' },
    { key: 'authenticity', label: 'الأصالة', all: 'كل الخيارات' },
    { key: 'condition', label: 'حالة القطعة', all: 'كل الحالات' },
    { key: 'origin', label: 'بلد المنشأ', all: 'كل البلدان' }
  ];
  const supplierMarketFilterDefaults = { ...Object.fromEntries(supplierMarketFilterFields.map(field => [field.key, 'all'])), sort: 'all' };
  let supplierMarketAdvanced = { ...supplierMarketFilterDefaults };
  let supplierDetailQuery = screen === 'MER-13' ? directorySearch : '';

  let orderFilter = 'all';
  let orderTrigger = null;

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
  const goHome = () => go(browse || screen==='MER-12'?
    browseContext(new URL('../MER-02-merchant-space/index.html?from=merchant-commercial',location.href)):
    '../MER-02-merchant-space/index.html?from=merchant-commercial');
  const goMarket = () => go(browseContext(new URL('../MER-11-supplier-market/index.html?from=merchant-commercial',location.href)));
  const goSupplierMarket = () => go(browseContext(new URL('../MER-11-supplier-market/index.html?view=market&from=merchant-commercial',location.href)));
  const goOrders = () => go('../MER-07-merchant-orders/index.html?from=merchant-commercial');
  const goSupplierOrders = () => go(browseContext(new URL('../MER-12-supplier-orders/index.html?state=default&from=merchant-commercial',location.href)));
  const goOffers = () => go('../MER-10-offers/index.html?from=merchant-commercial');
  const goAccount = () => go('../SH-05-account/index.html?state=logged&from=merchant-commercial');
  // Keep searches and scroll offsets on their own history entry. A one-use
  // marker distinguishes an in-preview transition from a pasted deep link.
  const browse = ['MER-11', 'MER-13', 'MER-14'].includes(screen);
  const previous = browse && history.state?.supplierBrowse;
  const navigationKey = 'spary-supplier-next';
  let hasSource = browse && history.state?.supplierSource === true;
  if (browse) {
    try {
      if (sessionStorage.getItem(navigationKey) === location.href) {
        hasSource = true;
        sessionStorage.removeItem(navigationKey);
        history.replaceState({ ...history.state, supplierSource: true }, '');
      }
    } catch { /* Storage may be blocked in a local preview. */ }
  }
  if (previous) {
    supplierMarketQuery = previous.market;
    supplierDirectoryQuery = previous.directory;
    supplierDetailQuery = previous.detail;
    supplierMarketFilter = previous.tab;
    supplierMarketAdvanced = previous.filters;
  }
  const fromMarket = params.get('from') === 'supplier-market';
  const fromPart = hasSource && params.get('from') === 'supplier-part';
  const tracks = () => [...app.querySelectorAll('.merchant-supplier-category-rail__track')];
  const browseContext=target=>{
    for (const key of ['embedded','persona','account','mode','role','scenario','as','merchant','specialty']) {
      if (params.getAll(key).length===1) target.searchParams.set(key,params.get(key));
    }
    if(params.get('state')==='no-specialty')target.searchParams.set('specialty','none');
    return target.href;
  };
  function rememberBrowse() {
    const active=document.activeElement?.closest('[data-action]');
    const supplierBrowse = {
      market:supplierMarketQuery,directory:supplierDirectoryQuery,detail:supplierDetailQuery,
      tab:supplierMarketFilter,filters:supplierMarketAdvanced,top:app.firstElementChild.scrollTop,
      left:tracks().map(track=>track.scrollLeft),quantities:[...paidById],
      opened:[...app.querySelectorAll('.sm-tiers[open]')].map(node=>node.closest('[data-supply]').dataset.supply),
      focus:active?{action:active.dataset.action,id:active.dataset.id}:null
    };
    history.replaceState({...history.state,supplierBrowse},'');
  }
  const openBrowse = path => {
    const target=new URL(path,location.href);
    browseContext(target);
    rememberBrowse();
    try { sessionStorage.setItem(navigationKey,target.href); } catch {}
    go(target.href);
  };
  const openPart=id=>{
    const product=supplierProducts.find(item=>item.id===id);
    if (!product) return;
    const search=new URLSearchParams({part:id,supplier:product.supplierId,from:screen==='MER-11'?'supplier-market':'merchant-suppliers'});
    const qty=quantityFor(product);
    if (listingPricing.count(qty)) search.set('quantity',latinize(qty));
    openBrowse('../MER-14-merchant-supplier-part/index.html?'+search);
  };
  const fromDirectory = screen === 'MER-11' && params.get('view') === 'market' && params.get('from') === 'supplier-directory';
  const goBack = () => {
    if(SparyBell.backToInbox())return;
    if (fromDirectory && state === 'default' && params.get('as') !== 'customer') {
      if (hasSource && history.length > 1) return history.back();
      return goMarket();
    }
    if (['MER-13', 'MER-14'].includes(screen)) {
      if (params.get('as') === 'customer' || ['permission', 'unauthorized'].includes(state)) return goHome();
      if (hasSource && history.length > 1) return history.back();
    }
    if (screen === 'MER-13') return goMarket();
    if (screen === 'MER-14') {
      const sourceItem = supplierProducts.find(item => item.id === params.get('part'));
      if (!sourceItem || fromMarket) return goSupplierMarket();
      return go(browseContext(new URL(`../MER-13-merchant-supplier/index.html?supplier=${encodeURIComponent(sourceItem.supplierId)}&from=merchant-supplier-part`,location.href)));
    }
    return goHome();
  };

  const header = (title, backLabel = 'العودة إلى مساحة التاجر') => `<header class="merchant-surface-header merchant-commercial-header">
    <button class="merchant-surface-header__back" type="button" data-action="back" aria-label="${backLabel}">${icon('back', 21)}</button>
    <div class="merchant-surface-header__brand merchant-commercial-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span>Spary</span>'}</div>
    <div class="merchant-surface-header__actions merchant-commercial-header__actions">${SparyBell.button('merchant',icon('bell', 19),'surface-top-action surface-top-action--notification')}</div>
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
  const feedback = () => browse && params.get('scenario')==='tiers' ? '<p class="merchant-commercial-feedback">مثال مستقل · 20 شريحة سعر و20 شريحة بونص</p>' : browse && params.get('scenario')==='active' ? '<p class="merchant-commercial-feedback">مثال مستقل · عروض سارية</p>' : toast ? `<div class="merchant-commercial-feedback" role="status">${icon(screen==='MER-12' && toast==='هذا الطلب غير موجود في سجلّك.'?'info':'check',16)}<span>${esc(toast)}</span></div>` : '';
  const privacy = text => `<p class="merchant-commercial-privacy">${icon('shield', 15)}<span>${text}</span></p>`;

  const runtimeCopy = {
    permission: ['lock', 'هذه الميزة للتاجر المقبول فقط', 'افتح مساحة التاجر من حساب متجر مقبول لعرض بيانات التوريد.', 'راجع حسابي'],
    specialty: ['lock','لا يوجد اختصاص معتمد لمتجرك','تظهر قطع الجملة وأسعارها عند اعتماد اختصاص مطابق. يمكنك الآن طلب إضافة اختصاص أو مراجعة طلباتك السابقة.','إدارة الاختصاصات'],
    unmatched: ['box','لا توجد قطع تطابق اختصاصاتك','تظهر هنا القطع المرتبطة باختصاص معتمد لمتجرك. يمكنك طلب إضافة اختصاص آخر.','إدارة الاختصاصات'],
    unauthorized: ['lock', 'الوصول مقيّد', 'لا نستطيع عرض بيانات هذه المساحة ضمن الحساب الحالي.', 'العودة إلى حسابي'],
    error: ['alert', 'ما قدرنا نفتح الصفحة', 'صار عطل مؤقت ولم نغيّر أي إعداد أو طلب. جرّب مرة ثانية.', 'إعادة المحاولة'],
    offline: ['wifi', 'أنت دون اتصال', 'نعرض آخر حالة محفوظة للقراءة فقط. لا نحفظ تغييرًا قبل عودة الشبكة.', 'حاول مرة ثانية']
  };
  const runtime = kind => {
    const copy = screen==='MER-12' && kind==='offline' ?
      ['wifi','أنت دون اتصال','عند عودة الاتصال حاول مجددًا لعرض الطلبات.','إعادة المحاولة'] :
      screen==='MER-12' && kind==='permission' ?
      ['lock','طلبات التوريد للتاجر المقبول فقط','افتح حساب التاجر صاحب الطلب لعرض سجلّ التوريد.','راجع حسابي'] :
      runtimeCopy[kind] || runtimeCopy.error;
    const action = ['specialty','unmatched'].includes(kind)?'specialties':kind === 'permission' || kind === 'unauthorized' ? 'account' : 'retry';
    if(action==='specialties')return `<main class="merchant-commercial-main"><section class="merchant-commercial-state" role="status">
      <span class="merchant-commercial-state__icon">${icon(copy[0],31)}</span>
      <h2>${copy[1]}</h2><p>${copy[2]}</p>
      <button class="merchant-commercial-primary" type="button" data-action="specialties">${copy[3]}${icon('chevron',16)}</button>
      <button class="merchant-commercial-secondary" type="button" data-action="supplier-orders">طلبات التوريد السابقة</button>
    </section></main>`;
    return `<main class="merchant-commercial-main"><section class="merchant-commercial-state merchant-commercial-state--${kind}" role="${kind === 'error' ? 'alert' : 'status'}"><span class="merchant-commercial-state__icon">${icon(copy[0], 31)}</span><h2>${copy[1]}</h2><p>${copy[2]}</p><button class="merchant-commercial-primary" type="button" data-action="${action}">${copy[3]}${icon(action === 'retry' ? 'retry' : 'chevron', 16)}</button></section></main>`;
  };
  const loading = () => `<main class="merchant-commercial-skeleton" aria-label="جارٍ تحميل مساحة التاجر" aria-busy="true"><i class="merchant-commercial-skeleton__line"></i><i class="merchant-commercial-skeleton__line--wide"></i><i class="merchant-commercial-skeleton__hero"></i><i class="merchant-commercial-skeleton__line"></i><i class="merchant-commercial-skeleton__card"></i><i class="merchant-commercial-skeleton__card"></i></main>`;

  const delivery=window.retailDelivery;
  const deliveryAmount=value=>`<bdi dir="ltr">${delivery.money(value)}</bdi> د.أ`;
  let thresholdText='',deliveryMessage='',deliveryError='',confirmZero=false;
  function loadDelivery() {
    if (!delivery.eligible()) return;
    try {
      const saved=delivery.read('nash',true);
      freeDeliveryEnabled=params.has('enabled')?params.get('enabled')!=='0':saved.enabled;
      thresholdText=params.get('threshold') ?? String(saved.threshold);
      confirmZero=freeDeliveryEnabled && saved.enabled && saved.threshold===0 && !params.has('threshold');
    } catch(error) { deliveryError=error.message; }
  }
  const freePreview=()=>{
    const threshold=delivery.parse(thresholdText);
    const part=retailCatalog.find(1);
    const subtotal=part?.tr==='nash' ? Math.round((part.offer?.price ?? part.price)*1000)*5/1000:null;
    const invalid=freeDeliveryEnabled && threshold===null;
    const q=delivery.quote('nash',subtotal,0,{enabled:freeDeliveryEnabled && !invalid,threshold});
    const result=!freeDeliveryEnabled?'لا يتحمّل متجرك أجرة التوصيل.':
      invalid?'أدخل حدّ الشراء لمعاينة الأثر.':
      threshold===0?'تتحمّل حصّة متجرك من التوصيل مهما بلغت قيمة مشتريات الزبون.':
      subtotal===null?'يتحمّل متجرك حصّته من التوصيل عند بلوغ '+deliveryAmount(threshold)+'.':
      q.free?'بلغت القطع الحدّ. حصّة متجرك من التوصيل مجانية للزبون.':
      'باقي '+deliveryAmount(q.remaining)+' من هذا المتجر للتوصيل المجاني.';
    return `<section class="merchant-commercial-preview" aria-label="معاينة أثر التوصيل المجاني">
      <div class="merchant-commercial-preview__head"><span>${icon('store',15)}مثال من متجر النشامى</span></div>
      ${subtotal!==null?`<div class="merchant-commercial-preview__line"><span><bdi dir="ltr">5 × ${delivery.money(subtotal/5)}</bdi> د.أ</span><strong>${deliveryAmount(subtotal)}</strong></div>`:''}
      <div class="merchant-commercial-preview__result${q.free && !invalid?' is-good':''}">${icon(q.free?'check':'info',14)}<span>${result}</span></div>
    </section>`;
  };
  function deliveryFeedback() {
    return `<div class="rd-feedback" tabindex="-1" role="${deliveryError?'alert':'status'}">${esc(deliveryError || deliveryMessage)}</div>`;
  }
  function updateDelivery() {
    const error=freeDeliveryEnabled && delivery.parse(thresholdText)===null;
    const field=app.querySelector('#free-delivery-threshold');
    field.setAttribute('aria-invalid',String(error));
    const zero=app.querySelector('[name=confirm-zero]');
    zero.checked=confirmZero;
    zero.closest('label').hidden=!freeDeliveryEnabled || delivery.parse(thresholdText)!==0;
    app.querySelector('.merchant-commercial-preview').outerHTML=freePreview();
    app.querySelector('.rd-feedback').outerHTML=deliveryFeedback();
  }
  function saveDelivery() {
    if (!delivery.eligible()) return render();
    try {
      const saved=delivery.save(freeDeliveryEnabled,thresholdText,confirmZero);
      thresholdText=String(saved.threshold);
      deliveryError='';
      deliveryMessage=!saved.enabled?'تم إيقاف التوصيل المجاني من متجرك.':
        saved.threshold===0?'تم الحفظ. متجرك يتحمّل حصته في كل طلب.':'حُفظ الحدّ عند '+delivery.money(saved.threshold)+' د.أ.';
      app.querySelector('#free-delivery-threshold').value=thresholdText;
    } catch (error) { deliveryError=error.message;deliveryMessage=''; }
    updateDelivery();
    const target=app.querySelector(deliveryError && delivery.parse(thresholdText)===null?'#free-delivery-threshold':'.rd-feedback');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'center'});
  }
  const freeDeliveryPage=()=>{
    if (!delivery.eligible()) return header('التوصيل المجاني')+runtime('permission');
    if (state==='loading') return header('التوصيل المجاني')+loading();
    if (runtimeStates.includes(state)) return header('التوصيل المجاني')+runtime(state);
    const parsed=delivery.parse(thresholdText);
    return `${header('التوصيل المجاني')}<main class="merchant-commercial-main">
      ${hero('التوصيل','المجاني','حدّد متى يتحمّل متجرك حصّته من أجرة التوصيل.','truck','النشامى','متجرك')}
      <section class="merchant-commercial-panel">
        <div class="merchant-commercial-control"><span class="merchant-commercial-control__copy">
          <b>توصيل مجاني من متجري</b><small>${freeDeliveryEnabled?'تُحسب قطعك وحدها بعد الخصم.':'لا يظهر العرض للزبون عند الإيقاف.'}</small></span>
          <button class="merchant-commercial-switch" type="button" data-action="toggle-free" aria-pressed="${freeDeliveryEnabled}" aria-label="تفعيل التوصيل المجاني"></button>
        </div>
        <label class="merchant-commercial-field"><span>الحد الأدنى للشراء من متجرك</span>
          <span class="merchant-commercial-input-row"><input id="free-delivery-threshold" type="text" inputmode="decimal" value="${esc(thresholdText)}" ${freeDeliveryEnabled?'':'disabled'} dir="ltr" aria-describedby="free-delivery-hint" aria-invalid="${freeDeliveryEnabled && parsed===null}"><b class="merchant-commercial-input-unit">د.أ</b></span>
          <small id="free-delivery-hint">أدخل المبلغ بالدينار حتى ثلاث منازل عشرية.</small>
        </label>
        <label class="rd-zero" ${freeDeliveryEnabled && parsed===0?'':'hidden'}><input type="checkbox" name="confirm-zero" ${confirmZero?'checked':''}>أوافق على تحمّل حصة متجري لكل طلب، مهما كانت قيمته.</label>
        ${freePreview()}${deliveryFeedback()}
        <div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="button" data-action="save-free">حفظ الإعداد${icon('check',16)}</button>
          <button class="merchant-commercial-secondary" type="button" data-action="home">رجوع</button></div>
      </section>
      ${privacy('ينطبق التغيير على الطلبات الجديدة فقط. لكل متجر حصته من أجرة التوصيل.')}
    </main>${dock('')}`;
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

  const retail=window.retailOffers;
  let editor=null, stopping=null, returnFocus=null, listTop=0, notice='', deepLink=true;
  let products=[], pickQuery='', listQuery='';
  const amount=value=>Number(value).toFixed(3);
  const valueOf=row=>row.mode==='percent'?row.percent:row.price;
  const expiryText=end=>end?'ساري حتى <bdi dir="ltr">'+esc(end)+'</bdi>':'لا ينتهي';
  const identify=id=>products.find(row=>String(row.id)===String(id));
  const normalizeOffer=text=>latinize(text).toLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\s\-ـ]/g,'').replace(/ة/g,'ه');
  const matchesOffer=(p,query)=>[p.name,p.oem,p.brand,p.fit].some(v=>normalizeOffer(v).includes(normalizeOffer(query)));
  const offerInfo=p=>`<strong>${esc(p.name)}</strong><small dir="auto">${esc(p.fit).replace(/\d{4}–\d{4}/g,'<bdi dir="ltr">$&</bdi>')}</small>
      ${p.oem?`<bdi dir="ltr">${esc(p.oem)}</bdi>`:''}`;
  const offerPhoto=p=>{
    const src=p.image?image(p.image):p.drawing?img(p.drawing,p.bg || 'tile',Number(p.id)||16):'';
    return src || p.illustration ? catalogMedia({illustration:p.illustration,src},p.name) : '<small>بلا صورة</small>';
  };
  function offerCard(p) {
    const active=p.status==='active';
    return `<article class="merchant-commercial-card merchant-commercial-offer-card" data-offer-id="${p.id}" tabindex="-1">
      <div class="merchant-commercial-card__main">
        <span class="merchant-commercial-card__media">${offerPhoto(p)}${active?'<span>عرض</span>':''}</span>
        <div class="merchant-commercial-card__copy">
          <div class="merchant-commercial-card__topline"><span class="merchant-commercial-status ${active?'':'merchant-commercial-status--warm'}">${icon(active?'tag':'clock',12)}${active?'ساري الآن':p.status==='stopped'?'متوقّف':'منتهٍ'}</span></div>
          <div class="retail-identity">${offerInfo(p)}</div>
          <div class="merchant-commercial-offer-price"><strong dir="ltr">${amount(active?p.price:p.original)}</strong><small>د.أ</small>
            ${active?`<s dir="ltr">${amount(p.original)} د.أ</s>`:''}</div>
          <span class="merchant-commercial-offer-expiry">${icon('clock',12)}${active?expiryText(p.ends):'عاد السعر الأصلي'}</span>
        </div>
      </div>
      <div class="merchant-commercial-offer-actions">
        ${active ? `<button class="merchant-commercial-secondary" type="button" data-action="edit-offer" data-id="${p.id}">${icon('edit',14)}تعديل المدة</button>
          <button class="merchant-commercial-danger" type="button" data-action="stop-offer" data-id="${p.id}">${icon('x',14)}إيقاف الخصم</button>` :
          `<button class="merchant-commercial-secondary" type="button" data-action="restore-offer" data-id="${p.id}">${icon('retry',14)}مراجعة وإعادة العرض</button>`}
      </div>
    </article>`;
  }
  const offerResults=()=>{
    const rows=products.filter(p=>p.status!=='available' && matchesOffer(p,listQuery));
    return rows.length?rows.map(offerCard).join(''):'<p class="merchant-commercial-notice">لا توجد عروض مطابقة.</p>';
  };
  const offerChoices=()=> {
    const rows=products.filter(p=>p.status!=='active' && matchesOffer(p,pickQuery));
    return rows.length?rows.map(p=>`<button type="button" data-action="pick-offer" data-id="${p.id}">
      <span class="retail-identity">${offerInfo(p)}</span><b><bdi dir="ltr">${amount(p.original)}</bdi> د.أ</b></button>`).join('') :
      '<p class="merchant-commercial-notice">لا توجد قطعة مطابقة دون عرض سارٍ.</p>';
  };
  function offerPreview() {
    const p=editor.product;
    const next=retail.calculate(p,editor.mode,editor.value);
    return `<section class="merchant-offer-preview${next?' is-ready':''}" aria-live="polite" aria-label="معاينة العرض">
      <div class="merchant-offer-preview__head"><span>${icon('eye',14)}معاينة السعر</span>
        ${next?`<b>توفير <bdi dir="ltr">${amount(p.original-next.price)}</bdi> د.أ</b>`:''}</div>
      <div class="merchant-offer-preview__prices"><div><small>سعر العرض</small><strong dir="ltr">${next?amount(next.price):'—'} <em>د.أ</em></strong></div>
      <div><small>السعر الأصلي</small><s dir="ltr">${amount(p.original)} د.أ</s></div></div>
      <p>${editor.dated&&(!editor.ends || !listingPricing.active(editor.ends))?'اختر اليوم أو تاريخًا لاحقًا.':expiryText(editor.dated ? editor.ends : '')}</p></section>`;
  }
  const offerSearch=(name,value)=>`<label class="retail-search">${icon('search',17)}<input type="search" autocomplete="off" name="${name}" value="${esc(value)}" placeholder="اسم القطعة أو رقمها" aria-label="اسم القطعة أو رقمها"></label>`;
  const offerError=()=>`<p id="offer-form-error" class="merchant-commercial-notice merchant-commercial-notice--error" role="alert" tabindex="-1" hidden></p>`;
  const closeOffer=`<button class="merchant-commercial-sheet__close" type="button" data-action="close-offer-editor" aria-label="إغلاق">${icon('x',19)}</button>`;
  function offerEditor() {
    if (!editor && !stopping) return '';
    const p=stopping || editor.product;
    const active=p?.status==='active', percent=editor?.mode==='percent';
    const title=stopping?'إيقاف الخصم':active?'تعديل مدة العرض':editor.restore?'مراجعة العرض':'إنشاء عرض';
    const dialog=body=>`<div class="merchant-commercial-modal-backdrop" data-action="close-offer-editor"></div>
      <section class="merchant-commercial-sheet merchant-commercial-sheet--offer" role="dialog" aria-modal="true" aria-labelledby="offer-editor-title">
      <div class="merchant-commercial-sheet__handle"></div><div class="merchant-commercial-sheet__head"><h2 id="offer-editor-title">${title}</h2>${closeOffer}</div>${body}</section>`;
    if (stopping) return dialog(`<div class="retail-identity">${offerInfo(p)}</div>
      <p class="merchant-commercial-sheet__copy">تبقى القطعة منشورة ويعود السعر من <bdi dir="ltr">${amount(p.price)}</bdi> إلى <bdi dir="ltr">${amount(p.original)}</bdi> د.أ. تحتفظ الطلبات المؤكدة بسعرها.</p>
      ${offerError()}<div class="merchant-commercial-actions">
        <button class="merchant-commercial-danger" type="button" data-action="confirm-stop">تأكيد الإيقاف</button>
        <button class="merchant-commercial-secondary" type="button" data-action="close-offer-editor">إبقاء العرض</button></div>`);
    if (!p) return dialog(`<nav class="merchant-offer-mode-switch" aria-label="طريقة إنشاء العرض">
      <button type="button" class="is-active" aria-current="page" disabled><b>قطعة موجودة</b><small>من متجرك</small></button>
      <a href="../MER-05-merchant-part/index.html?from=merchant-offers&intent=offer&persona=${retail.persona}"><b>قطعة جديدة</b><small>أضف القطعة أولًا</small></a></nav>
      <p class="merchant-commercial-sheet__copy">اختر قطعة منشورة ليس عليها عرض سارٍ.</p>
      ${offerSearch('pickQuery',pickQuery)}<div class="retail-choices">${offerChoices()}</div>`);
    const option=(action,key,label,on)=>`<button type="button" data-action="${action}" data-value="${key}" aria-pressed="${on}">${label}</button>`;
    return dialog(`<form id="merchant-offer-form" novalidate>
      <div class="retail-picked"><div class="retail-identity">${offerInfo(p)}</div>
        ${active||editor.restore?'':`<button type="button" data-action="reselect-offer">تغيير</button>`}</div>
      <input type="hidden" name="product" value="${p.id}">
      ${active?'':`<div class="retail-switch" role="group" aria-label="نوع العرض">${option('price-mode','price','سعر خاص',!percent)}${option('price-mode','percent','خصم نسبة',percent)}</div>`}
      <label class="merchant-commercial-field"><span>${percent?'نسبة الخصم':'سعر العرض'}</span><span class="merchant-commercial-input-row">
        <input name="${percent?'percent':'price'}" type="text" inputmode="decimal" maxlength="15" value="${esc(editor.value)}" dir="ltr" placeholder="${percent?'10':'0.000'}" ${active?'readonly':''}>
        <b class="merchant-commercial-input-unit">${percent?'%':'د.أ'}</b></span>
        <small>${active?'أوقف العرض قبل تغيير السعر.':percent?'أدخل نسبة أكبر من صفر وأقل من 100.':`سعر أقل من ${amount(p.original)} د.أ.`}</small></label>
      <div class="retail-switch" role="group" aria-label="مدة العرض">${option('expiry-mode','open','لا ينتهي',!editor.dated)}${option('expiry-mode','date','تاريخ محدد',editor.dated)}</div>
      ${editor.dated?`<label class="merchant-commercial-field"><span>آخر يوم للعرض</span><input name="ends" type="date" dir="ltr" min="${listingPricing.today()}" value="${esc(editor.ends)}" required></label>`:''}
      ${offerPreview()}${offerError()}
      <p class="merchant-commercial-sheet__copy">${p.shared?'':'معاينة هذا العرض متاحة في حساب التاجر هنا. '}${active?'الإيقاف أو انتهاء المدة يعيد السعر الأصلي.':'يُقفل السعر أثناء سريان العرض.'}</p>
      <div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="submit">${active?'حفظ المدة':editor.restore?'إعادة العرض':'حفظ العرض'}${icon('check',16)}</button>
      <button class="merchant-commercial-secondary" type="button" data-action="close-offer-editor">إلغاء</button></div></form>`);
  }
  function beginOffer(p,restore=false) {
    const reuse=p && (restore || p.status==='active');
    editor={product:p,restore,mode:reuse?p.mode:'price',value:reuse?String(valueOf(p)):'',
      dated:!!(reuse && p.ends),ends:reuse && listingPricing.active(p.ends)?p.ends:''};
  }
  function offersPage() {
    const top=header('إدارة العروض');
    if (!retail.eligible) return top+`<main class="merchant-commercial-main">${hero('إدارة العروض','غير متاحة.','تحتاج إدارة العروض إلى صلاحية سارية من الإدارة.','tag','غير مفعّلة','تحتاج مراجعة')}${runtime('permission')}</main>`;
    if (state==='loading') return top+loading();
    if (runtimeStates.includes(state)) return top+runtime(state);
    try { products=retail.list(); }
    catch (error) { return top+`<main class="merchant-commercial-main"><p class="merchant-commercial-notice" role="alert">${esc(error.message)}</p></main>`; }
    if (deepLink) {
      deepLink=false;
      if (params.has('listing')) {
        const p=params.getAll('listing').length===1 && identify(params.get('listing'));
        if (p) beginOffer(p);
        else notice='هذه القطعة غير متاحة لإدارة العرض.';
      } else if (params.get('mode')==='new' || requestedState==='new') beginOffer();
    }
    const list=products.filter(p=>p.status!=='available'), active=list.filter(p=>p.status==='active').length;
    const empty=state==='empty' || !list.length;
    return top+`<main class="merchant-commercial-main">
      ${hero('عروض','متجرك.','حدّد سعرًا خاصًا أو نسبة خصم، وراجع السعر قبل حفظ العرض.','tag',digits(empty?0:active)+' سارية','عروضك')}
      <section class="merchant-commercial-summary" aria-label="ملخص العروض">
        <span><b>${empty?0:active}</b><small>سارية الآن</small></span><i></i>
        <span><b>${empty?0:list.length-active}</b><small>غير سارية</small></span><i></i>
        <span><b>${empty?0:list.length}</b><small>كل العروض</small></span>
      </section>
      <div class="merchant-commercial-actions"><button class="merchant-commercial-primary" type="button" data-action="new-offer">${icon('plus',16)}أنشئ عرضًا جديدًا</button></div>
      ${notice?`<p role="status" class="merchant-commercial-notice">${esc(notice)}</p>`:''}
      ${empty?`<p class="merchant-commercial-notice">لا توجد عروض بعد. اختر قطعة منشورة لإنشاء أول عرض.</p>`:
        `${offerSearch('listQuery',listQuery)}<div class="merchant-commercial-list" aria-live="polite">${offerResults()}</div>`}
      ${privacy('إيقاف العرض أو انتهاؤه يعيد السعر الأصلي دون حذف القطعة.')}
      </main>${dock('offers')}${offerEditor()}`;
  }

  const supplyMarket=window.supplyMarket;
  let revoked=false, supplierProducts=[], supplierDirectory=[], supplierMarketAttributes={};
  const eligible=()=>browse && !revoked && supplyMarket?.eligible();
  function readSupply() {
    if (!eligible()) {
      supplierProducts=[];supplierDirectory=[];supplierMarketAttributes={};
      return;
    }
    try {
      ({supplierProducts,supplierDirectory,supplierMarketAttributes}=supplyMarket.catalog());
    } catch {
      supplierProducts=[];supplierDirectory=[];supplierMarketAttributes={};
      state='error';
    }
  }
  if (browse) readSupply();
  const supplierById=id=>supplierDirectory.find(row=>row.id===id);
  const supplierProductsFor=id=>supplierProducts.filter(item=>item.supplierId===id);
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
    category: { ...(browse ? listingIdentity.categories : {}), brakes: 'فرامل', oils: 'زيوت وفلاتر', suspension: 'تعليق وتوجيه', lighting: 'إنارة وهيكل' },
    authenticity: { 'أصلي': 'أصلي', 'تجاري': 'تجاري', 'نخب أول': 'نخب أول', 'بلدي': 'بلدي' },
    condition: { new: 'جديدة', used: 'مستعملة' }
  };
  const supplierMarketFilterValues = field => [...new Set(catalogProducts().flatMap(item => field==='category' ? item.categories || [item.category] : supplierMarketMeta(item)[field]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'ar'));
  const supplierMarketFilterLabel = (field, value) => field === 'years' && /\d/.test(value)
    ? `\u2066${value}\u2069` : supplierMarketLabelMaps[field]?.[value] || value;
  const supplierMarketAdvancedCount = () => Object.values(supplierMarketAdvanced).filter(value => value !== 'all').length;
  const supplierMarketAdvancedActive = () => supplierMarketAdvancedCount() > 0;
  const supplierMarketAdvancedMatches = (item, filters) => {
    const meta = supplierMarketMeta(item);
    return supplierMarketFilterFields.every(({ key }) => filters[key] === 'all' || meta[key] === filters[key] || key==='category' && item.categories?.includes(filters[key]));
  };
  const bonusTiers = item => {
    const value = item?.bonusActive ? item.bonus : [];
    const rows = Array.isArray(value) ? value : value && value.buy && value.get ? [[value.buy, value.get]] : [];
    return rows.map(row => Array.isArray(row) ? [Number(row[0]), Number(row[1])] : [Number(row?.buy), Number(row?.get)])
      .filter(([buy, get]) => buy > 0 && get > 0)
      .sort((a, b) => a[0] - b[0]);
  };
  const currentSupplier = () => params.getAll('supplier').length===1 ? supplierById(params.get('supplier')) : null;
  const isSupplierCatalog = screen === 'MER-13';
  const catalogQuery = () => isSupplierCatalog ? supplierDetailQuery : supplierMarketQuery;
  const catalogProducts = () => {
    if (state === 'empty') return [];
    if (!isSupplierCatalog) return supplierProducts;
    const supplier = currentSupplier();
    return supplier ? supplierProductsFor(supplier.id) : [];
  };
  const supplierCategoryMeta = [
    { id: 'brakes', title: 'فرامل', copy: 'فحمات وقطع توقف أساسية لمتجرك.' },
    { id: 'oils', title: 'زيوت وفلاتر', copy: 'قطع الصيانة الدورية المتوفرة بالجملة.' },
    { id: 'suspension', title: 'تعليق وتوجيه', copy: 'مساعدات ويايات لطلبات الورش والمتاجر.' },
    { id: 'lighting', title: 'إنارة وهيكل', copy: 'مصابيح وقطع خارجية جاهزة للتوريد.' }
  ];
  const catalogAsset = item => item.image ? {pic:item.image} : {illustration:item.illustration || item.id};
  const catalogPhoto = (item, detail = false) => {
    const {pic,illustration} = catalogAsset(item);
    return catalogMedia({src:item.imageSrc || (pic && image(pic)),illustration},item.item,detail);
  };

  const matchesFor=item=>supplyMarket.compare(item,item.min).map(row=>row.item);
  const marketQuote=(item,value)=>{
    const q=supplyMarket.quote(item,latinize(value));
    return q.paid>9999?{...q,ok:false}:q;
  };
  const paidById=new Map(previous?.quantities || []);
  if (screen==='MER-14' && !previous && params.getAll('quantity').length===1 && listingPricing.count(params.get('quantity'))) {
    paidById.set(params.get('part'),params.get('quantity'));
  }
  const quantityFor=item=>paidById.get(item.id) ?? String(item.min);
  const number=value=>`<bdi dir="ltr">${esc(value)}</bdi>`;
  const jod=value=>`<span class="sm-money">${number(Number(value).toFixed(3))} د.أ</span>`;
  const fitText=item=>esc(item.fit).replace(/\d{4}(?:–|-)\d{4}/g,'<bdi dir="ltr">$&</bdi>');
  const oemText=item=>item.oem?`<span class="sup-oem" dir="ltr"><span class="sup-oem__label">OEM</span><b>${esc(item.oem)}</b></span>`:'';
  const offerBadge=item=>item.pricingActive || bonusTiers(item).length?`<span class="sup-pct ${item.pricingActive?'sup-pct--discount':'sup-pct--bonus'}">${item.pricingActive?'خصم':'بونص'}</span>`:'';
  const quantityField=(item,value,compare=false)=>`<label class="sm-quantity"><span>الكمية المدفوعة
      <small>${compare?'نفس الكمية لكل مورّد':'الحد الأدنى '+number(item.min)}</small></span>
      <input inputmode="numeric" maxlength="6" name="quantity" dir="ltr" autocomplete="off" value="${esc(value)}" aria-label="الكمية المدفوعة ${esc(item.item)}">
    </label>`;
  const validity=end=>end?'حتى '+number(end):'لا ينتهي';
  const offerText=item=>[
    item.pricingActive?`${item.discount?'خصم '+number(item.discount+'%'):'عرض سعر'} · ${validity(item.pricingExpiry)}`:'',
    item.bonusActive?`بونص · ${validity(item.bonusExpiry)}`:''
  ].filter(Boolean).map(text=>`<div class="sm-date">${icon('clock',14)}<span>${text}</span></div>`).join('');
  function quoteText(item,q) {
    if (!q.ok) {
      const message=q.paid>9999?'لا يمكن إضافة أكثر من 9999 قطعة في السلة.':q.paid && q.paid<item.min ? `الحد الأدنى ${number(item.min)}. أضف ${number(item.min-q.paid)} لتبلغ الحد.` :
        'أدخل كمية صحيحة أكبر من صفر.';
      return `<p class="sm-error">${message}</p>`;
    }
    return `<div class="sm-counts"><span>سعر القطعة</span><b>${jod(q.unit)}</b>
        ${q.saving>0?`<span>إجمالي التوفير</span><b>${jod(q.saving)}</b>`:''}
        <span>تدفع مقابل ${number(q.paid)}</span><b class="sm-total">${jod(q.total)}</b></div>
      <div class="sm-receive ${q.free?'has-gift':''}">${icon(q.free?'gift':'box',15)}
        <span>تستلم <b>${number(q.received)}</b> قطعة${q.free?' منها <b>'+number(q.free)+'</b> مجانًا':bonusTiers(item).length?' · لم تبلغ البونص':''}</span></div>
      ${q.next?`<p class="sm-next">عند ${number(q.next.min)} قطعة · ${jod(q.next.unit)} للقطعة${q.next.free?' + '+number(q.next.free)+' مجانًا':''}</p>`:''}`;
  }
  function allTiers(item) {
    const gifts=bonusTiers(item);
    const prices=item.tiers;
    if (prices.length<2 && !gifts.length) return '';
    return `<details class="sm-tiers"><summary>${icon('list',16)}<span>${prices.length>1?'شرائح السعر ('+prices.length+')':''}${gifts.length?(prices.length>1?' · ':'')+'البونص ('+gifts.length+')':''}</span>${icon('chevron',13)}</summary>
      ${prices.length>1?`<ul aria-label="سعر الوحدة حسب الكمية">${prices.map(([min])=>`<li><span>من ${number(min)} قطعة</span><b>${jod(marketQuote(item,min).unit)}</b></li>`).join('')}</ul>`:''}
      ${gifts.length?`<p>يُحسب أعلى بونص مستحق مرة واحدة على المدفوع.</p><ul aria-label="شرائح البونص">${gifts.map(([min,gift])=>`<li><span>اشترِ ${number(min)}</span><b>${number(gift)} مجانًا</b></li>`).join('')}</ul>`:''}
    </details>`;
  }
  const orderButton=(item,ready)=>`<button type="button" class="sm-order" data-action="supplier-order" data-id="${esc(item.id)}" ${ready?'':'disabled'}>${icon('cart',17)}أضف للسلة</button>`;
  function offerPanel(item) {
    const value=quantityFor(item), quote=marketQuote(item,value);
    const count=matchesFor(item).length;
    return `<section class="sm-panel" data-supply="${esc(item.id)}" aria-label="سعر التوريد لدى ${esc(item.supplier)}">
      ${offerText(item)}
      ${quantityField(item,value)}
      <div data-quote aria-live="polite">${quoteText(item,quote)}</div>
      ${allTiers(item)}
      ${count>1?`<button type="button" data-action="supplier-compare" data-id="${esc(item.id)}" class="sm-compare" aria-haspopup="dialog">${icon('sort',16)}قارن المورّدين (${count})</button>`:''}
      <p role="alert" data-supply-error hidden></p>
      ${orderButton(item,quote.ok)}
    </section>`;
  }
  const supplierCard = item => `<article class="sup-card merchant-commercial-supplier-card merchant-supplier-detail-product" data-id="${esc(item.id)}">
    <button type="button" class="sm-open" data-action="supplier-open-part" data-id="${esc(item.id)}" aria-label="تفاصيل ${esc(item.item)} لدى ${esc(item.supplier)}">
      <span class="sup-photo">${catalogPhoto(item)}${offerBadge(item)}</span>
      <span class="sm-title"><b class="sup-name">${esc(item.item)}</b>${icon('chevron',17)}</span>
      <span class="sup-from">${icon('supply', 13)}${esc(item.supplier)}</span>
      <span class="merchant-commercial-supplier-tags">${supplierMarketTags(item)}</span>
      <span class="sup-fit"><span class="sup-fit__vehicle">${fitText(item)}</span>${oemText(item)}</span>
      <span class="sm-more">تفاصيل القطعة</span>
    </button>
    ${offerPanel(item)}
  </article>`;

  function compare(item,trigger) {
    const choices=matchesFor(item);
    if (choices.length<2) return;
    const dialog=document.createElement('dialog');
    dialog.className='sm-dialog';
    dialog.dir='rtl';
    dialog.dataset.compare=item.id;
    dialog.setAttribute('aria-labelledby','compare-title');
    const qty=quantityFor(item);
    dialog.innerHTML=`<div class="sm-compare-head"><div><small>مقارنة المورّدين</small><h2 id="compare-title">${esc(item.item)}</h2>${oemText(item)}</div>
        <button type="button" aria-label="إغلاق المقارنة" data-action="close-compare">${icon('x',18)}</button></div>
      ${quantityField(item,qty,true)}
      <div class="sm-options">${choices.map(product=>{
        const q=marketQuote(product,qty);
        return `<section class="sm-option" data-supply="${esc(product.id)}">
          <h3>${esc(product.supplier)}</h3>
          <small>الحد الأدنى ${number(product.min)}${supplierMarketMeta(product).brand?' · '+esc(supplierMarketMeta(product).brand):''}</small>
          ${offerText(product)}
          <div data-quote aria-live="polite">${quoteText(product,q)}</div>
          <p role="alert" data-supply-error hidden></p>
          ${orderButton(product,q.ok)}
        </section>`;
      }).join('')}</div>`;
    app.append(dialog);
    dialog.addEventListener('close',()=>{
      dialog.remove();
      trigger.focus({preventScroll:true});
    },{once:true});
    dialog.showModal();
  }

  function updateQuantity(input) {
    const dialog=input.closest('[data-compare]');
    const id=dialog?.dataset.compare || input.closest('[data-supply]').dataset.supply;
    paidById.set(id,input.value);
    for(const panel of app.querySelectorAll('[data-supply]')) {
      if(panel.dataset.supply!==id && (!dialog || !dialog.contains(panel)))continue;
      const item=supplierProducts.find(row=>row.id===panel.dataset.supply);
      if (!item) continue;
      const quantity=panel.querySelector('input[name=quantity]');
      if(quantity && quantity!==input)quantity.value=input.value;
      const q=marketQuote(item,input.value);
      panel.querySelector('[data-quote]').innerHTML=quoteText(item,q);
      panel.querySelector('[data-action=supplier-order]').disabled=!q.ok;
      panel.querySelector('[data-supply-error]').hidden=true;
    }
  }
  const catalogEmpty = () => {
    const restricted = supplierMarketAdvancedActive() || supplierMarketFilter !== 'all';
    const clear = isSupplierCatalog ? 'supplier-detail-clear' : 'supplier-market-clear';
    const empty = !catalogProducts().length;
    return `<section class="merchant-commercial-empty"><span>${icon(empty ? 'box' : 'search', 29)}</span>
      <h2>${empty ? 'ما في قطع متاحة الآن' : 'ما لقينا قطعة مطابقة'}</h2>
      <p>${empty ? 'ستظهر القطع هنا عند توفرها.' : 'جرّب اسمًا أو رقمًا آخر، أو وسّع نطاق البحث.'}</p>
      ${restricted ? '<button class="merchant-commercial-secondary" type="button" data-action="supplier-market-filter-reset">مسح الفلاتر</button>' : ''}
      ${catalogQuery() ? `<button class="merchant-commercial-secondary" type="button" data-action="${clear}">مسح البحث</button>` : ''}
    </section>`;
  };
  const supplierDetailRails = list => {
    if (!list.length) return catalogEmpty();
    const groups=[...supplierCategoryMeta];
    for (const item of list) {
      if (!groups.some(group=>group.id===item.category)) groups.push({id:item.category,title:supplierMarketFilterLabel('category',item.category) || 'قطع أخرى',copy:''});
    }
    return groups.map(category => {
      const items = list.filter(item => item.category === category.id);
      if (!items.length) return '';
      return `<section class="merchant-supplier-category-rail" aria-labelledby="supplier-category-${esc(category.id)}"><header class="merchant-supplier-category-rail__head"><div><span class="merchant-supplier-category-rail__eyebrow">فئة المورد</span><h2 id="supplier-category-${esc(category.id)}">${esc(category.title)}</h2><p>${category.copy}</p></div><span class="merchant-supplier-category-rail__count"><b>${supplierMarketCount(items.length)}</b>${items.length > 1 ? '<small>اسحب للمزيد</small>' : ''}</span></header><div class="merchant-supplier-category-rail__track" aria-label="قطع فئة ${esc(category.title)}">${items.map(supplierCard).join('')}</div></section>`;
    }).join('');
  };
  const cover=(supplier,eager=false)=>supplier.image?
    `<img src="${esc(image(supplier.image))}" alt="" loading="${eager?'eager':'lazy'}">` : icon('supply',36);
  app.addEventListener('error',event=>{
    if (event.target.matches?.('.merchant-supplier-directory-card__visual img,.merchant-supplier-detail-hero__media img'))
      event.target.outerHTML=icon('supply',36);
  },true);
  const supplierDirectoryCard = (supplier, matched = []) => {
    const matchedCount = matched.length;
    const count = matchedCount || supplierProductsFor(supplier.id).length;
    const action = matchedCount ? 'عرض المطابق' : 'عرض القطع';
    return `<article class="merchant-supplier-directory-card"><button type="button" class="merchant-supplier-directory-card__button" data-action="supplier-open" data-id="${supplier.id}" data-matched="${Boolean(matchedCount)}" aria-label="${action} لدى ${esc(supplier.name)}"><span class="merchant-supplier-directory-card__visual">${matchedCount === 1 ? catalogPhoto(matched[0]) : cover(supplier)}<span>مورد للتجار</span></span><span class="merchant-supplier-directory-card__body"><span class="merchant-supplier-directory-card__eyebrow">${esc(supplier.focus)}</span><strong>${esc(supplier.name)}</strong><span class="merchant-supplier-directory-card__meta">${esc(supplier.meta)}</span><span class="merchant-supplier-directory-card__meta">${icon('map', 12)}${esc(supplier.area)}</span><span class="merchant-supplier-directory-card__footer"><span>${supplierMarketCount(count)}</span><b>${action} ${icon('chevron', 13)}</b></span></span></button></article>`;
  };
  const supplierMarketFiltered = (filters = supplierMarketAdvanced, tab = supplierMarketFilter, query = catalogQuery()) => {
    const matches = partSearch.matcher(query);
    const list = catalogProducts().filter(item => {
      if (!supplierMarketAdvancedMatches(item, filters)) return false;
      if (tab === 'offers' && !item.pricingActive && !item.bonusActive) return false;
      if (tab === 'discounted' && !item.pricingActive) return false;
      if (tab === 'bonus' && !bonusTiers(item).length) return false;
      const meta = supplierMarketMeta(item);
      // Keep cross-field phrases such as a part name followed by the vehicle make.
      const phrase = [item.supplier, item.item, item.fit, item.oem, meta.brand, meta.model, meta.years, meta.manufacturer,meta.maker,meta.variant].join(' ');
      return matches(item.oem, [phrase]);
    });
    return filters.sort === 'minimum' ? list.sort((a, b) => a.min - b.min) : list;
  };
  const catalogCounts = () => {
    const market = supplierMarketFiltered(supplierMarketAdvanced, 'all');
    return { all: market.length, offers:market.filter(item=>item.pricingActive || item.bonusActive).length, discounted:market.filter(item=>item.pricingActive).length, bonus: market.filter(item => bonusTiers(item).length).length };
  };
  const catalogToolbar = (list, supplier) => {
    const counts = catalogCounts();
    const titleId = supplier ? 'supplier-products-title' : 'supplier-market-title';
    return `<section class="merchant-commercial-toolbar merchant-commercial-supplier-toolbar merchant-commercial-supplier-toolbar--filterable" aria-labelledby="${titleId}"><div class="merchant-commercial-toolbar__head"><div><span class="merchant-commercial-eyebrow">${supplier ? 'قطع المورد' : 'سوق الموردين'}</span><h2 id="${titleId}">${supplier ? `تسوّق من <em>${esc(supplier.name)}</em>` : 'اختار القطعة <em>المناسبة.</em>'}</h2></div><strong>${supplierMarketCount(list.length)}</strong></div><div class="merchant-commercial-search-row">${partSearch.field(isSupplierCatalog ? 'supplier-detail-search' : 'supplier-market-search', catalogQuery(), icon('search', 17), 'merchant-commercial-search')}<button class="merchant-commercial-filter-button" type="button" data-action="supplier-market-filter-toggle" aria-haspopup="dialog" aria-expanded="${Boolean(supplierMarketDraft)}">${icon('filter', 16)}<span>الفلاتر</span>${supplierMarketAdvancedCount() ? `<small>${digits(supplierMarketAdvancedCount())}</small>` : ''}</button></div><div class="merchant-commercial-tabs" role="tablist" aria-label="فلترة القطع">${[['all', 'الكل'], ['offers', 'العروض فقط'], ['discounted', 'خصم'], ['bonus', 'البونص']].map(([value, label]) => `<button type="button" role="tab" aria-selected="${supplierMarketFilter === value}" data-action="supplier-market-filter" data-value="${value}">${label}<small>${digits(counts[value])}</small></button>`).join('')}</div></section>`;
  };
  const filterPreview = () => {
    const count = supplierMarketFiltered(supplierMarketDraft).length;
    return count ? `عرض النتائج (${digits(count)})` : 'تطبيق بلا نتائج';
  };
  const supplierMarketFilterOptions = field => supplierMarketFilterValues(field).map(value => `<option value="${esc(value)}"${supplierMarketDraft[field] === value ? ' selected' : ''}>${esc(supplierMarketFilterLabel(field, value))}</option>`).join('');
  const supplierMarketFilterMarkup = () => supplierMarketFilterFields.map(field => `<label class="merchant-commercial-field"><span>${field.label}</span><select data-market-filter="${field.key}" aria-label="${field.label}"><option value="all">${field.all}</option>${supplierMarketFilterOptions(field.key)}</select></label>`).join('');
  const supplierMarketFilterSheet = () => {
    if (!supplierMarketDraft) return '';
    return `<div class="merchant-commercial-modal-backdrop" data-action="supplier-market-filter-close"></div><section class="merchant-commercial-sheet merchant-commercial-sheet--filters" role="dialog" aria-modal="true" aria-labelledby="supplier-market-filter-title"><div class="merchant-commercial-sheet__handle"></div><div class="merchant-commercial-sheet__head"><div><small>${isSupplierCatalog ? 'كتالوج المورّد' : 'سوق التوريد'}</small><h2 id="supplier-market-filter-title">فلاتر القطع</h2></div><button class="merchant-commercial-sheet__close" type="button" data-action="supplier-market-filter-close" aria-label="إغلاق الفلاتر">${icon('x', 19)}</button></div><div class="merchant-commercial-filter-grid">${supplierMarketFilterMarkup()}<label class="merchant-commercial-field catalog-sort"><span>${isSupplierCatalog ? 'الترتيب داخل كل فئة' : 'ترتيب القطع'}</span><select data-market-filter="sort"><option value="all">الترتيب الافتراضي</option><option value="minimum"${supplierMarketDraft.sort === 'minimum' ? ' selected' : ''}>الأقل في حد الطلب أولًا</option></select></label></div><div class="merchant-commercial-actions merchant-commercial-filter-actions"><button class="merchant-commercial-secondary" type="button" data-action="supplier-filter-clear-draft">مسح الفلاتر</button><button class="merchant-commercial-primary" type="button" data-action="supplier-market-filter-apply"><span role="status">${filterPreview()}</span></button></div></section>`;
  };
  const supplierMarketCount = count => {
    if (count === 0) return '0 صنف';
    if (count === 1) return 'صنف واحد';
    if (count === 2) return 'صنفان';
    return `${digits(count)} ${count <= 10 ? 'أصناف' : 'صنفًا'}`;
  };
  const supplierMarketPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('سوق التوريد')}${runtime('permission')}`;
    if (state === 'loading') return header('سوق التوريد') + loading();
    if (state === 'error' || state === 'offline') return header('سوق التوريد') + runtime(state);
    const list = supplierMarketFiltered();
     return `${header('سوق التوريد', fromDirectory ? 'العودة إلى دليل المورّدين' : 'العودة إلى مساحة التاجر')}<main class="merchant-commercial-main">${hero('قطع الموردين', 'لمتجرك.', 'تصفّح قطع الموردين المقبولين، قارن الحد الأدنى وشرائح السعر، ثم أضف القطعة إلى سلة التوريد قبل مراجعة الطلب.', 'supply', supplierMarketCount(list.length), 'سوق خاص بالتجار')}${feedback()}<div class="merchant-commercial-notice">${icon('shield', 15)}<span><b>سوق خاص بالتاجر المقبول</b><br>المورد يحدد شرائح السعر وعروض البونص، وأنت تختار الكمية التي تحتاجها عند الطلب.</span></div>${catalogToolbar(list)}<section class="merchant-commercial-list merchant-supplier-market-list" aria-label="قطع الموردين" aria-live="polite">${list.length ? list.map(supplierCard).join('') : catalogEmpty()}</section>${privacy('تظهر أسعار الموردين للتاجر المقبول فقط. يحدد المورد شرائح السعر وعروض البونص، ويحدد التاجر الكمية المطلوبة، ويبقى التوصيل والتواصل داخل مسار Spary.')}</main>${dock('supply-market')}${supplierMarketFilterSheet()}`;
  };
  const directoryResults = () => {
    if (state === 'empty') return '<section class="merchant-commercial-empty"><h2>ما في مورّدين متاحين الآن</h2></section>';
    const query = supplierDirectoryQuery.trim();
    const matches = partSearch.matcher(query);
    const parts = supplierMarketFiltered(supplierMarketFilterDefaults, 'all', query);
    const bySupplier = new Map();
    parts.forEach(item => {
      if (!bySupplier.has(item.supplierId)) bySupplier.set(item.supplierId, []);
      bySupplier.get(item.supplierId).push(item);
    });
    const cards = [];
    let direct = 0;
    supplierDirectory.forEach(supplier => {
      if (matches('', [[supplier.name, supplier.area, supplier.meta, supplier.focus].join(' ')])) {
        direct++;
        cards.push(supplierDirectoryCard(supplier));
      } else if (bySupplier.has(supplier.id)) {
        cards.push(supplierDirectoryCard(supplier, bySupplier.get(supplier.id)));
      }
    });
    if (!cards.length) return `<section class="merchant-commercial-empty merchant-supplier-directory-empty">
      <span>${icon('search', 26)}</span><h2>ما لقينا مورّد أو قطعة مطابقة</h2>
      <button class="merchant-commercial-secondary" type="button" data-action="supplier-directory-clear">مسح البحث</button>
    </section>`;
    const title = !query ? 'كل المورّدين' : direct ? 'المورّدون المطابقون' : 'مورّدو القطع المطابقة';
    return `${parts.length ? `<button class="directory-parts" type="button" data-action="supplier-directory-parts">
        ${icon('box', 19)}<b>${query ? 'عرض القطع المطابقة' : 'قطع كل المورّدين'}</b>
        <span>${supplierMarketCount(parts.length)}</span>${icon('chevron', 15)}
      </button>` : ''}
      <div class="directory-heading"><h2>${title}</h2><b>${digits(cards.length)}</b></div>
      <section class="merchant-supplier-directory-list" aria-label="${title}">${cards.join('')}</section>`;
  };
  const supplierDirectoryPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('الموردون')}${runtime('permission')}`;
    if (state === 'loading') return header('الموردون') + loading();
    if (state === 'error' || state === 'offline') return header('الموردون') + runtime(state);
    return `${header('الموردون')}<main class="merchant-commercial-main supplier-directory">
      <section class="merchant-commercial-hero" aria-labelledby="supplier-directory-title">
        <div class="directory-heading"><h1 id="supplier-directory-title">دليل <em>المورّدين</em></h1><span>${icon('shield', 14)} للتجّار فقط</span></div>
        ${partSearch.field('supplier-directory-search', supplierDirectoryQuery, icon('search', 18), 'merchant-commercial-search',
          'مورّد، منطقة، اسم القطعة أو رقمها', 'البحث باسم المورّد أو اختصاصه أو منطقته أو باسم القطعة أو رقمها')}
      </section>${feedback()}
      <div id="directory-results" aria-live="polite">${directoryResults()}</div>
      ${privacy('تظهر أسعار الموردين للتاجر المقبول فقط. عند اختيار قطعة، يطّلع التاجر على عروض الكمية التي يحددها المورد ثم يحدد الكمية التي يحتاجها عند الطلب.')}
    </main>${dock('market')}`;
  };
  const supplierDetailPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('المورد')}${runtime('permission')}`;
    if (state === 'loading') return header('المورد') + loading();
    if (state === 'error' || state === 'offline') return header('المورد') + runtime(state);
    const supplier = currentSupplier();
    if (!supplier) return `${header('المورد', 'العودة إلى الموردين')}<main class="merchant-commercial-main"><section class="merchant-commercial-empty"><span>${icon('supply', 29)}</span><h2>المورّد غير متاح</h2><p>ارجع إلى دليل الموردين لاختيار مورّد آخر.</p><button class="merchant-commercial-primary" type="button" data-action="market">دليل الموردين${icon('chevron', 15)}</button></section></main>${dock('market')}`;
    const allProducts = catalogProducts();
    const list = supplierMarketFiltered();
    return `${header('المورد', fromPart ? 'العودة إلى تفاصيل القطعة' : 'العودة إلى الموردين')}<main class="merchant-commercial-main"><section class="merchant-supplier-detail-hero"><span class="merchant-supplier-detail-hero__media">${cover(supplier,true)}<span>مورد للتجار</span></span><div class="merchant-supplier-detail-hero__body"><span class="merchant-supplier-detail-hero__eyebrow">${esc(supplier.focus)}</span><h1>${esc(supplier.name)}</h1><p>${esc(supplier.meta)}</p><span class="merchant-supplier-detail-hero__area">${icon('map', 13)}${esc(supplier.area)}</span><div class="merchant-supplier-detail-hero__facts"><b>${supplierMarketCount(allProducts.length)}</b><span>شرائح كمية واضحة</span></div></div></section>${feedback()}<p class="merchant-supplier-detail-note">${icon('shield', 15)}<span>هذه الصفحة خاصة بالتاجر. اختر قطعة وراجع الحد الأدنى وشرائح السعر التي يحددها المورد، ثم حدد الكمية التي تحتاجها قبل إضافتها إلى السلة.</span></p>${catalogToolbar(list, supplier)}<section id="supplier-detail-results" class="merchant-supplier-detail-results" aria-label="قطع المورد حسب الفئة" aria-live="polite">${supplierDetailRails(list)}</section>${privacy('أنت تطّلع على عروض الكمية التي يحددها المورد، ثم تضيف الكمية المطلوبة إلى السلة قبل تأكيد الطلب. لا توجد وسيلة تواصل مباشرة.')}</main>${dock('market')}${supplierMarketFilterSheet()}`;
  };

  const supplierPartDetailPage = () => {
    if (params.get('as') === 'customer' || state === 'permission' || state === 'unauthorized') return `${header('تفاصيل القطعة')}${runtime('permission')}`;
    if (state === 'loading') return header('تفاصيل القطعة') + loading();
    if (state === 'error' || state === 'offline') return header('تفاصيل القطعة') + runtime(state);
    const item = params.getAll('part').length===1 && params.getAll('supplier').length<=1 &&
      supplierProducts.find(row=>row.id===params.get('part') && (!params.has('supplier') || row.supplierId===params.get('supplier')) && supplierById(row.supplierId));
    if (!item) return `${header('تفاصيل القطعة', 'العودة إلى سوق التوريد')}<main class="merchant-commercial-main"><section class="merchant-commercial-empty merchant-supplier-part-detail-empty"><span>${icon('box', 29)}</span><h2>ما لقينا القطعة</h2><p>ربما لم تعد القطعة منشورة أو أن الرابط لم يعد صالحًا. ارجع إلى سوق الموردين لاختيار قطعة أخرى.</p><button class="merchant-commercial-primary" type="button" data-action="supply-market">افتح سوق الموردين${icon('chevron', 15)}</button></section></main>${dock('supply-market')}`;
    const meta = supplierMarketMeta(item);
    const supplier = supplierById(item.supplierId);
    const category = supplierMarketFilterLabel('category',item.category) || 'قطع المورد';
    const facts = [...(meta.variant?[['النسخة',meta.variant]]:[]),['ماركة القطعة',meta.brand || 'غير محددة'],...(meta.maker?[['صانع السيارة',meta.maker]]:[]), ['الموديل', meta.model || 'غير محدد'], ['سنوات الصنع', meta.years || 'غير محددة'], ['صانع القطعة', meta.manufacturer || 'غير محدد'], ['بلد المنشأ', meta.origin || 'غير محدد'], ['الأصالة', meta.authenticity || 'غير محددة'], ['حالة القطعة', meta.condition === 'used' ? 'مستعملة' : 'جديدة'], ['الكفالة', meta.warranty || 'غير محددة']];
    return `${header('تفاصيل القطعة', fromMarket ? 'العودة إلى سوق التوريد' : 'العودة إلى صفحة المورد')}<main class="merchant-commercial-main merchant-supplier-part-detail-main">${feedback()}<section class="merchant-supplier-part-detail-hero" aria-labelledby="supplier-part-title"><div class="merchant-supplier-part-detail-hero__media">${catalogPhoto(item, true)}${offerBadge(item)}</div><div class="merchant-supplier-part-detail-hero__body"><span class="merchant-supplier-part-detail-hero__category">${esc(category)}</span><h1 id="supplier-part-title">${esc(item.item)}</h1><p>${icon('supply', 13)}${esc(supplier.name)}</p><span class="merchant-supplier-part-detail-hero__area">${icon('map', 13)}${esc(supplier.area)}</span>${fromMarket ? `<button type="button" class="merchant-commercial-secondary" data-action="supplier-open" data-id="${item.supplierId}">${icon('supply', 16)}زيارة صفحة المورّد${icon('chevron', 14)}</button>` : ''}<div class="merchant-commercial-supplier-tags" aria-label="حالات القطعة">${supplierMarketTags(item)}</div>${oemText(item)}</div></section>
      <section class="merchant-supplier-part-detail-section" aria-labelledby="supplier-part-pricing-title">
        <h2 id="supplier-part-pricing-title">سعر التوريد</h2>
        ${offerPanel(item)}
      </section><section class="merchant-supplier-part-detail-section" aria-labelledby="supplier-part-fit-title"><div class="merchant-supplier-part-detail-section__head"><div><h2 id="supplier-part-fit-title">بيانات القطعة والتوافق</h2><p>المعلومات المنشورة من المورد قبل إضافتها إلى سلة التوريد.</p></div><strong>${meta.model === 'عام' ? 'قطعة عامة' : 'توافق محدد'}</strong></div><div class="merchant-supplier-part-detail-facts">${facts.map(([label, value]) => `<div><small>${label}</small><b dir="${value === meta.years && /\d/.test(value) ? 'ltr' : 'auto'}">${esc(value)}</b></div>`).join('')}</div><div class="merchant-supplier-part-detail-fit">${icon('car', 17)}<div><small>التوافق</small><b>${fitText(item)}</b></div></div></section>${privacy('لا توجد وسيلة تواصل مباشرة مع المورد. بعد مراجعة السلة يتم تأكيد طلب التوريد، ويُنسّق التوصيل عبر Spary وشركات التوصيل المرتبطة بالتطبيق.')}</main>${dock(params.get('from') === 'merchant-suppliers' ? 'market' : 'supply-market')}`;
  };

  const orderExamples = [
    { id: '2048', token:'sample-2048', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'فحمات فرامل أمامية', qty: 20, total: 336, status: 'pending', image: 'offer-placeholder.webp', when: 'منذ 18 دقيقة' },
    { id: '2039', token:'sample-2039', supplier: 'مستودع العجل', area: 'الزرقاء · المنطقة الحرة', item: 'مساعدات أمامية', qty: 24, total: 588, status: 'accepted', image: 'offer-shock.webp', when: 'أمس' },
    { id: '2022', token:'sample-2022', supplier: 'الشام للتوريد', area: 'إربد · الحي الشرقي', item: 'مصباح أمامي يمين', qty: 6, total: 1950, status: 'delivered', image: 'offer-headlight.webp', when: 'قبل 4 أيام' }
  ];
  const orderMeta = {
    pending: { label: 'بانتظار رد المورد', tone: 'warm', icon: 'clock' },
    proposed: {label:'بانتظار موافقتك',tone:'warm',icon:'clock'},
    cancelled: {label:'ملغى',tone:'error',icon:'x'},
    expired: {label:'انتهت المهلة',tone:'error',icon:'clock'},
    completed: {label:'مكتمل',tone:'good',icon:'check'},
    accepted: {label:'مؤكد',tone:'good',icon:'check'},
    delivering: { label: 'مع الناقل', tone: 'neutral', icon: 'truck' },
    delivered: { label: 'بانتظار التحصيل', tone: 'good', icon: 'check' },
    declined: { label: 'اعتذر المورد', tone: 'error', icon: 'x' }
  };
  const orderAmount=n=>Number(n).toFixed(3);
  const orderTime=iso=>{
    const d=new Date(iso);
    const two=n=>String(n).padStart(2,'0');
    return [d.getFullYear(),two(d.getMonth()+1),two(d.getDate())].join('/')+' · '+two(d.getHours())+':'+two(d.getMinutes());
  };
  const orderAccess=()=>!!window.SparyShopping?.canReadSupplyOrders() && !!window.supplyOrders;
  let supplierOrders=[];
  let remainingCart=false;
  const matchingOrder=order=>{
    if (params.getAll('order').length>1 || params.getAll('ref').length>1) return false;
    if (params.has('order') && params.get('order')!==order.id) return false;
    return params.has('ref') ? params.get('ref')===order.token : params.has('order') && !order.lines;
  };
  const waiting=order=>['pending','proposed'].includes(order.status);
  const closedOrder=order=>['delivered','completed','declined','expired','cancelled'].includes(order.status);
  function orderNotice(order,short=false) {
    const c=order.clock;
    let note=order.reason?esc(order.reason):'';
    if (c) {
      note=(c.buyer?(c.reminder?'تذكير · بانتظار قرارك':'بانتظار قرارك'):'بانتظار المورّد')+
        ' · تبقّى '+c.remaining+' من '+c.minutes+' دقيقة عمل'+(c.closed?' · يتوقف العدّ حتى بدء الدوام':'');
      if (!short) note+='<br>تنتهي المهلة <bdi dir="ltr">'+orderTime(c.dueAt)+'</bdi>'+
        (c.buyer?'<br>يلتزم المورّد بالمتاح حتى نهاية المهلة. يُلغى الطلب تلقائيًا إذا لم تردّ.':'');
    } else if (order.status==='pending') note='مهلة المورّد '+SUPPLIER_RESPONSE_WINDOW_MINUTES+' دقيقة عمل.';
    else if (order.status==='accepted' && order.original) note='تم تأكيد الكميات المعدّلة من الطرفين.';
    else if (order.status==='delivering') note='استلم الناقل الطلب وهو في الطريق إليك.';
    else if (order.status==='delivered') note='تم التسليم للتاجر بانتظار تسجيل التحصيل.';
    else if (order.status==='completed') note='اكتمل التسليم والتحصيل.';
    if (!note) return '';
    return `<p class="receipt-note${waiting(order)?' receipt-note--wait':''}">${note}</p>`;
  }
  const amountText=n=>`<bdi dir="ltr">${orderAmount(n)}</bdi> د.أ`;
  const lineCost=line=>line.paid?`<bdi dir="ltr">${line.paid} × ${orderAmount(line.unit)} = ${orderAmount(line.total)}</bdi> د.أ`:'غير متوفر';
  function proposalDetails(order) {
    const from=order.original || order, to=order.proposal;
    if (!to) return '';
    const difference=Number((to.total-from.total).toFixed(3));
    return `<div class="receipt-change">
      ${to.reason?`<p>سبب الاقتراح · ${esc(to.reason)}</p>`:''}
      ${from.lines.map(line=>{
        const next=to.lines.find(l=>l.listingId===line.listingId);
        if (next.paid===line.paid) return `<section data-order-line="${esc(line.listingId)}"><b>${esc(line.product.title)} ${line.oem?`<bdi dir="ltr">${esc(line.oem)}</bdi>`:''} · دون تغيير</b><span>${lineCost(line)}</span>
            <small>هدية ${line.free} · تستلم ${line.received}</small></section>`;
        const tier=l=>l.tiers.findLast(([n])=>l.paid>=n)?.[0];
        return `<section data-order-line="${esc(line.listingId)}">
          <b>${esc(line.product.title)} ${line.oem?`<bdi dir="ltr">${esc(line.oem)}</bdi>`:''}</b>
          <span>طلبت · ${lineCost(line)}</span>
          <small>شريحة السعر من ${tier(line)} · هدية ${line.free} · تستلم ${line.received}</small>
          <strong>المتاح · ${lineCost(next)}</strong>
          <small>${next.paid?'شريحة السعر من '+tier(next)+' · ':''}هدية ${next.free} · تستلم ${next.received}</small>
        </section>`;
      }).join('')}
      <section class="receipt-change-total"><span>الإجمالي السابق · ${amountText(from.total)}</span>
        <strong>إجمالي التعديل · ${amountText(to.total)}</strong>
        <span>${difference?(difference>0?'زيادة المبلغ بمقدار ':'توفير بمقدار ')+amountText(Math.abs(difference)):'لم يتغيّر المبلغ'} · التوصيل على المورّد</span>
        <small>تدفع ثمن ${to.paid} · هدية ${to.free} · تستلم ${to.received} قطعة</small>
      </section>
    </div>`;
  }
  function reportSection(order) {
    if (!['delivered','completed'].includes(order.status)) return '';
    const lines=order.lines || [{listingId:'sample-2022-1',product:{title:order.item}}];
    let reports;
    try { reports=supplyOrders.reports().filter(r=>r.token===order.token); }
    catch { return '<p role="alert">تعذّر فتح البلاغات. حاول مرة أخرى.</p>'; }
    return `<section class="receipt-help">
      ${reports.map(r=>`<p><bdi dir="ltr">${esc(r.id)}</bdi> · ${r.kind==='missing'?'نقص':'تلف'} · ${esc(r.item)}<br>مسجّل للدعم ضمن الطلب رقم ${order.id}</p>`).join('')}
      <details><summary>إبلاغ الدعم عن نقص أو تلف</summary>
        <label>الصنف<select name="report-line">${lines.map(l=>`<option value="${esc(l.listingId)}">${esc(l.product.title)} ${esc(l.oem)}</option>`).join('')}</select></label>
        <label>نوع البلاغ<select name="report-kind"><option value="">اختر نوع البلاغ</option><option value="missing">نقص في الكمية</option><option value="damaged">تلف في الصنف</option></select></label>
        <button type="button" class="merchant-commercial-primary" data-action="report-issue">تسجيل البلاغ لدى الدعم</button>
      </details>
    </section>`;
  }
  function proposalActions() {
    return `<div class="receipt-decide">
      <button type="button" class="merchant-commercial-primary" data-action="accept-proposal">أوافق وأؤكد التعديل</button>
      <button type="button" class="merchant-commercial-secondary" data-action="reject-proposal">رفض وإلغاء الطلب</button>
    </div>`;
  }
  function reopenOrder(token,notice='') {
    orderTrigger=null;
    orderFilter='all';
    render();
    const button=[...app.querySelectorAll('[data-action=open-supplier-order]')].find(b=>b.dataset.token===token);
    if (!button) return;
    button.scrollIntoView({block:'center',behavior:'instant'});
    button.click();
    const feedback=app.querySelector('.receipt-feedback');
    if (notice && feedback) {
      feedback.textContent=notice;
      feedback.focus();
    }
  }
  function actOnOrder(action) {
    const order=supplierOrders.find(o=>o.token===orderTrigger?.dataset.token);
    const sheet=app.querySelector('.receipt-sheet');
    if (!order || !sheet || !orderAccess()) return;
    try {
      if (action==='reject-proposal' || action==='cancel-rejection') {
        const group=sheet.querySelector('.receipt-decide');
        group.outerHTML=action==='reject-proposal'?`<div class="receipt-decide">
          <strong>سيُلغى طلب هذا المورّد كاملًا.</strong>
          <button type="button" class="merchant-commercial-secondary" data-action="confirm-rejection">تأكيد الإلغاء</button>
          <button type="button" class="merchant-commercial-primary" data-action="cancel-rejection">العودة للمراجعة</button>
        </div>`:proposalActions();
        sheet.querySelector('.receipt-decide .merchant-commercial-primary').focus();
        return;
      }
      if (action==='report-issue') {
        const line=sheet.querySelector('[name=report-line]').value;
        const kind=sheet.querySelector('[name=report-kind]').value;
        if (!kind) throw Error('حدّد نوع البلاغ أولًا.');
        const issue=supplyOrders.report(order.token,line,kind);
        return reopenOrder(order.token,'رقم البلاغ المرتبط بهذا الطلب '+issue.id);
      }
      supplyOrders.decide(order.token,order.revision,action==='accept-proposal');
      reopenOrder(order.token);
    } catch (error) {
      const feedback=sheet.querySelector('.receipt-feedback');
      feedback.textContent=error.message;
      feedback.focus();
    }
  }
  function loadOrders() {
    const saved=supplyOrders.list().map(order=>({...order,supplier:order.name,when:orderTime(order.createdAt),
      item:order.lines.map(l=>l.product.title).join('، '),qty:order.paid}));
    remainingCart=!!SparyShopping.read('supply',[]).length;
    if(params.get('from')==='notification'){
      supplierOrders=saved.filter(o=>params.has('order') && params.has('ref') && matchingOrder(o));
      toast=supplierOrders.length?'':'هذا الطلب غير موجود في سجلّك.';
      return;
    }
    supplierOrders=[...saved,...orderExamples];
    if (!params.has('order') && !params.has('ref')) return;
    const found=supplierOrders.find(matchingOrder);
    if(!found && params.has('order') && !params.has('ref')){
      toast='رابط الطلب غير مكتمل. اختر الطلب من سجلّك.';
      return;
    }
    toast=!found?'هذا الطلب غير موجود في سجلّك.':params.get('created')==='1' && found.lines && found.status==='pending'?
      'طلب التوريد رقم '+found.id+' محفوظ بانتظار رد المورّد.':'';
  }
  const facts=order=>`<div class="merchant-supplier-order-card__facts" aria-label="تفاصيل طلب التوريد">
    <div><small>${order.lines?'المدفوع + الهدية':'الكمية'}</small><b dir="ltr">${digits(order.qty)}${order.lines?' + '+digits(order.free):' <em>قطعة</em>'}</b></div>
    <div><small>إجمالي الطلب</small><b dir="ltr">${orderAmount(order.total)} <em>د.أ</em></b></div></div>`;
  const orderItems=order=>order.lines?order.lines.map(l=>`
    <div class="merchant-supplier-order-card__item" data-order-line="${esc(l.listingId)}">
      <span class="merchant-supplier-order-card__media">${catalogMedia({src:l.product.pic && image(l.product.pic),illustration:l.product.illustration,listing:l.product},l.product.title)}</span>
      <div><h3>${esc(l.product.title)}</h3>${l.oem?`<small dir="ltr">${esc(l.oem)}</small>`:''}
      <p><bdi dir="ltr">${l.paid} × ${orderAmount(l.unit)} = ${orderAmount(l.total)}</bdi> د.أ</p>
      <p>هدية ${l.free} · ${closedOrder(order)?'المجموع':'تستلم'} ${l.received} قطعة</p></div>
    </div>`).join(''):`
    <div class="merchant-supplier-order-card__item"><span class="merchant-supplier-order-card__media">${catalogMedia({src:image(order.image)},order.item)}</span>
      <div><small>القطعة المطلوبة</small><h3>${esc(order.item)}</h3><p>الكمية ${order.qty} قطعة</p></div></div>`;
  const orderVisible = () => {
    const list = state === 'empty' ? [] : state === 'accepted' ? supplierOrders.filter(order => ['accepted', 'delivering'].includes(order.status)) : state === 'delivered' ? supplierOrders.filter(order => order.status === 'delivered') : state === 'declined' ? supplierOrders.filter(order => order.status === 'declined') : supplierOrders;
    if (orderFilter === 'pending') return list.filter(waiting);
    if (orderFilter === 'active') return list.filter(order => ['accepted', 'delivering'].includes(order.status));
    if (orderFilter === 'closed') return list.filter(closedOrder);
    return list;
  };
  const supplierOrderCard = order => {
    const meta = orderMeta[order.status] || orderMeta.pending;
    const statusTone = meta.tone === 'warm' ? 'pending' : meta.tone === 'error' ? 'declined' : meta.tone === 'neutral' ? 'active' : 'closed';
    const actionLabel=order.status==='proposed'?'راجع التعديل':waiting(order)?'راجع الطلب':'تفاصيل الطلب';
    return `<article class="merchant-supplier-order-card merchant-supplier-order-card--${statusTone}">
      <header class="merchant-supplier-order-card__head">
        <div class="merchant-supplier-order-card__ref"><span>${order.lines?'طلب توريد':'مثال مستقل'}</span><b dir="ltr">#${digits(order.id)}</b><small dir="${order.createdAt?'ltr':'rtl'}">${esc(order.when)}</small></div>
        <span class="merchant-supplier-order-card__status">${icon(meta.icon, 13)}<b>${meta.label}</b></span>
      </header>
      <div class="merchant-supplier-order-card__supplier"><span class="merchant-supplier-order-card__supplier-icon">${icon('supply', 17)}</span><div><b>${esc(order.supplier)}</b><small>${esc(order.area)}</small></div></div>
      ${orderItems(order)}${facts(order)}${orderNotice(order,true)}
      <footer class="merchant-supplier-order-card__footer"><span>${icon('shield', 13)}<small>الدفع والتسليم عبر مسار Spary</small></span><button class="merchant-commercial-${waiting(order) ? 'primary' : 'secondary'}" type="button" data-action="open-supplier-order" data-id="${order.id}" data-token="${esc(order.token)}">${actionLabel}${icon('chevron', 14)}</button></footer>
    </article>`;
  };
  const activeOrderFilter = '[data-action="order-filter"][aria-selected="true"]';
  const revealOrderFilter = () => {
    const tab = app.querySelector(activeOrderFilter);
    if (!tab) return;
    const strip = tab.parentElement;
    const bounds = strip.getBoundingClientRect();
    const item = tab.getBoundingClientRect();
    // Only move the horizontal strip, even when the list is scrolled past it.
    strip.scrollLeft += Math.min(0, item.left - bounds.left - 4) + Math.max(0, item.right - bounds.right + 4);
  };
  const closeSupplierOrderDetail = () => {
    if (!orderTrigger) return;
    app.querySelector(':scope > .merchant-commercial-sheet')?.remove();
    app.querySelector(':scope > .merchant-commercial-modal-backdrop')?.remove();
    app.firstElementChild.inert = false;
    revealOrderFilter();
    orderTrigger.focus({ preventScroll: true });
    orderTrigger = null;
  };
  const supplierOrderDetail = order => {
    const meta = orderMeta[order.status] || orderMeta.pending;
    return `<div class="merchant-commercial-modal-backdrop" data-action="close-supplier-order-detail"></div>
    <section class="merchant-commercial-sheet receipt-sheet" role="dialog" aria-modal="true" aria-labelledby="supplier-order-detail-title">
      <div class="merchant-commercial-sheet__handle"></div>
      <div class="merchant-commercial-sheet__head"><div><small>${order.lines?'طلب توريد':'مثال مستقل'} · <bdi dir="${order.createdAt?'ltr':'rtl'}">${esc(order.when)}</bdi></small>
        <h2 id="supplier-order-detail-title">طلب <span dir="ltr">#${order.id}</span></h2></div>
        <button class="merchant-commercial-sheet__close" type="button" data-action="close-supplier-order-detail" aria-label="إغلاق">${icon('x',19)}</button>
      </div>
      <div class="merchant-commercial-status merchant-commercial-status--${meta.tone}">${icon(meta.icon,13)}${meta.label}</div>
      <p class="merchant-commercial-sheet__copy"><b>${esc(order.supplier)}</b> · ${esc(order.area)}</p>
      ${orderNotice(order)}
      ${order.status==='proposed'?proposalDetails(order):orderItems(order)+facts(order)}
      ${order.original?`<details class="receipt-past"><summary>التعديل الذي وافقت عليه</summary>${proposalDetails(order)}</details>`:''}
      ${reportSection(order)}
      <p class="receipt-feedback" role="status" tabindex="-1"></p>
      ${order.status==='proposed'?proposalActions():`${privacy('التوصيل على المورّد. الدفع والتسليم عبر Spary.')}
      <div class="merchant-commercial-actions">${remainingCart?`<button class="merchant-commercial-primary" type="button" data-action="remaining-cart">بقية السلة${icon('cart',16)}</button>`:`<button class="merchant-commercial-primary" type="button" data-action="go-market">سوق التوريد${icon('chevron',15)}</button>`}
        <button class="merchant-commercial-secondary" type="button" data-action="close-supplier-order-detail">سجل الطلبات</button></div>`}
    </section>`;
  };
  const supplierOrdersPage = () => {
    if (!orderAccess()) return header('طلبات الموردين')+runtime('permission');
    if (state === 'loading') return header('طلبات الموردين') + loading();
    if (state === 'error' || state === 'offline') return header('طلبات الموردين') + runtime(state);
    try { loadOrders(); } catch { return header('طلبات الموردين')+runtime('error'); }
    const list = orderVisible();
    const summaryOrders = state === 'empty' ? [] : supplierOrders;
    const pendingCount=summaryOrders.filter(waiting).length;
    const activeCount = summaryOrders.filter(order => ['accepted', 'delivering'].includes(order.status)).length;
    const closedCount=summaryOrders.filter(closedOrder).length;
    return `${header('طلبات الموردين')}<main class="merchant-commercial-main merchant-supplier-orders-main">${hero('طلبات', 'التوريد', 'راجع الكميات والهدايا وحالة كل طلب. أجرة التوصيل على المورّد.', 'list', `${SparyCount.text(summaryOrders.length, 'order')}`, 'سجل التوريد')}<nav class="merchant-orders-route-switcher" aria-label="مساحة الطلبات" role="tablist"><button type="button" role="tab" aria-selected="false" data-action="go-customer-orders"><span>طلبات الزبائن</span><small>الرد على طلبات قطع متجرك</small></button><button type="button" role="tab" aria-selected="true" class="is-active"><span>طلبات الموردين</span><small>متابعة طلبات التوريد</small></button></nav>${feedback()}<section class="merchant-commercial-summary merchant-supplier-orders-summary" aria-label="ملخص طلبات الموردين"><span data-tone="pending"><b>${digits(pendingCount)}</b><small>بانتظار الرد</small></span><i></i><span data-tone="active"><b>${digits(activeCount)}</b><small>قيد التوريد</small></span><i></i><span data-tone="closed"><b>${digits(closedCount)}</b><small>مغلقة</small></span></section><section class="merchant-commercial-toolbar merchant-supplier-orders-toolbar" aria-labelledby="supplier-orders-title"><div class="merchant-commercial-toolbar__head"><div><span class="merchant-commercial-eyebrow">سجل التوريد</span><h2 id="supplier-orders-title">طلباتك من الموردين</h2></div><strong>${SparyCount.text(list.length, 'order')}</strong></div><div class="merchant-commercial-tabs" role="tablist" aria-label="فلترة طلبات الموردين">${[['all', 'كل الطلبات', summaryOrders.length], ['pending', 'بانتظار الرد', pendingCount], ['active', 'قيد التوريد', activeCount], ['closed', 'مغلقة', closedCount]].map(([value, label, count]) => `<button type="button" role="tab" aria-selected="${orderFilter === value}" data-action="order-filter" data-value="${value}">${label}<small>${digits(count)}</small></button>`).join('')}</div></section><section class="merchant-commercial-list merchant-supplier-orders-list" aria-label="طلبات التاجر من الموردين" aria-live="polite">${list.length ? list.map(supplierOrderCard).join('') : `<section class="merchant-commercial-empty"><span>${icon('list', 29)}</span><h2>${orderFilter === 'all' ? 'ما عندك طلبات توريد' : 'ما في طلبات بهالحالة'}</h2><p>${orderFilter === 'all' ? 'لما تختار صنفًا من سوق الموردين، يظهر طلبك هنا حتى يردّ المورد.' : 'بدّل الفلتر حتى تشوف الطلبات المسجلة.'}</p><button class="merchant-commercial-primary" type="button" data-action="go-market">${icon('box', 16)}افتح سوق الموردين</button></section>`}</section>${privacy('التوصيل على المورّد. الدفع والتسليم عبر Spary.')}</main>${dock('')}`;
  };

  const page = () => {
    if (browse && !eligible()) {
      const access=!revoked && window.SparyShopping?.specialtyAccess();
      return header('سوق التوريد')+runtime(!access?'permission':access.error?'error':'specialty');
    }
    if(browse && !runtimeStates.includes(state) && !supplierProducts.length)
      return header('سوق التوريد')+runtime('unmatched');
    if (screen === 'MER-08') return freeDeliveryPage();
    if (screen === 'MER-10') return offersPage();
    if (browse) {
      const content=screen==='MER-11'?(params.get('view')==='market'?supplierMarketPage():supplierDirectoryPage()):
        screen==='MER-13'?supplierDetailPage():supplierPartDetailPage();
      return params.has('persona') || runtimeStates.includes(state) ? content :
        content.replace('</header>','</header><small class="sm-preview">معاينة مستقلة · تاجر مقبول</small>');
    }
    const orders=supplierOrdersPage();
    return params.has('persona') || !orderAccess() || runtimeStates.includes(state) ? orders :
      orders.replace('</header>','</header><small class="sm-preview">معاينة مستقلة · تاجر مقبول</small>');
  };

  const render = () => { app.innerHTML = `<div class="merchant-commercial-shell${runtimeStates.includes(state) || state === 'loading' ? ' is-runtime' : ''}">${page()}</div>`; if (screen === 'MER-10') offerDialogFocus(); };
  const drawCatalog = focus => {
    const top = app.firstElementChild.scrollTop;
    const left=app.querySelector('.merchant-commercial-tabs')?.scrollLeft || 0;
    render();
    app.firstElementChild.scrollTop = top;
    const strip=app.querySelector('.merchant-commercial-tabs');
    if (strip) strip.scrollLeft=left;
    const dialog = app.querySelector('.merchant-commercial-sheet--filters');
    if (dialog) {
      [...app.firstElementChild.children].forEach(node => {
        if (node !== dialog && !node.classList.contains('merchant-commercial-modal-backdrop')) node.inert = true;
      });
    }
    app.querySelector(focus)?.focus({ preventScroll: true });
  };
  const closeFilters = () => {
    supplierMarketDraft = null;
    drawCatalog('[data-action="supplier-market-filter-toggle"]');
  };
  const showToast = message => { toast = message; render(); window.setTimeout(() => { toast = ''; render(); }, 3600); };
  function offerDialogFocus() {
    const modal=app.querySelector('[role=dialog]');
    if (!modal) return;
    const shell=app.firstElementChild;
    shell.style.overflow='hidden';
    for (const el of shell.children) if (el!==modal && !el.matches('.merchant-commercial-modal-backdrop')) el.inert=true;
    modal.querySelector('.merchant-commercial-sheet__close').focus({preventScroll:true});
  }
  function redrawOffer(target) {
    render();
    const el=target && app.querySelector(target);
    if (el) {
      el.focus({preventScroll:true});
      el.scrollIntoView({block:'nearest'});
    }
  }
  function closeOfferEditor(saved,stopped=false) {
    const previous=returnFocus;
    editor=stopping=null;
    returnFocus=null;
    if (saved) {
      listQuery='';
      state='default';
      notice=stopped?'أُوقف خصم '+saved.name+' وعاد السعر إلى '+amount(saved.original)+' د.أ.':'حُفظ عرض '+saved.name+' في هذا التبويب.';
    }
    const url=new URL(location.href);
    if (url.searchParams.has('listing') || params.get('mode')==='new' || state==='default' && requestedState!=='default') {
      url.searchParams.delete('listing');
      if (params.get('mode')==='new') url.searchParams.delete('mode');
      if (saved || requestedState==='new') url.searchParams.delete('state');
      try { history.replaceState(history.state,'',url); } catch {}
    }
    render();
    const card=saved && app.querySelector('[data-offer-id="'+saved.id+'"]');
    const el=card || (previous && app.querySelector(previous)) || app.querySelector('[data-action=new-offer]');
    app.firstElementChild.scrollTop=saved?0:listTop;
    el?.focus({preventScroll:true});
    el?.scrollIntoView({block:saved?'center':'nearest'});
  }
  function reportOffer(message) {
    const error=app.querySelector('#offer-form-error');
    error.hidden=false;
    error.textContent=message;
    error.focus({preventScroll:true});
    error.scrollIntoView({block:'center'});
  }
  function writeOffer(stop=false) {
    const p=stop?stopping:editor?.product;
    if (!p) return;
    if (!stop && !retail.calculate(p,editor.mode,editor.value))
      return reportOffer(editor.mode==='percent'?'راجع النسبة. يجب أن ينخفض السعر ويبقى موجبًا بعد التقريب.':
        'أدخل سعرًا موجبًا أقل من '+amount(p.original)+' د.أ حتى ثلاث منازل عشرية.');
    if (!stop && editor.dated && (!editor.ends || !listingPricing.active(editor.ends)))
      return reportOffer('اختر تاريخ اليوم أو تاريخًا لاحقًا، أو اختر «لا ينتهي».');
    try {
      const saved=retail.save(p,stop?{stop:true}:{...editor,ends:editor.dated?editor.ends:''});
      closeOfferEditor(saved,stop);
    } catch (error) { reportOffer(error.message); }
  }
  function handleOffer(action,button) {
    if (!retail.eligible || runtimeStates.includes(state)) return;
    const {id,value}=button.dataset;
    const p=identify(id);
    if (['new-offer','stop-offer','edit-offer','restore-offer'].includes(action)) {
      if (action!=='new-offer' && !p) return;
      returnFocus='[data-action="'+action+'"]'+(id?'[data-id="'+id+'"]':'');
      listTop=app.firstElementChild.scrollTop;
      pickQuery=notice='';
      if (action==='stop-offer') stopping=p;
      else beginOffer(p,action==='restore-offer');
      return redrawOffer();
    }
    if (action==='close-offer-editor') return closeOfferEditor();
    if (action==='confirm-stop') return writeOffer(true);
    if (!editor) return;
    if (action==='pick-offer' && p && p.status!=='active') {
      beginOffer(p);
      return redrawOffer('[name=price]');
    }
    if (action==='reselect-offer') {
      beginOffer();
      return redrawOffer('[name=pickQuery]');
    }
    if (action==='price-mode' && value!==editor.mode && editor.product.status!=='active') {
      editor.mode=value;
      editor.value='';
      return redrawOffer('[name='+value+']');
    }
    if (action==='expiry-mode') {
      editor.dated=value==='date';
      return redrawOffer(editor.dated?'[name=ends]':'[data-action=expiry-mode][data-value=open]');
    }
  }
  function offerInput(el) {
    if (el.name==='listQuery') {
      listQuery=el.value;
      app.querySelector('.merchant-commercial-list').innerHTML=offerResults();
    } else if (el.name==='pickQuery') {
      pickQuery=el.value;
      app.querySelector('.retail-choices').innerHTML=offerChoices();
    } else if (editor?.product && ['price','percent','ends'].includes(el.name)) {
      if (el.name==='ends') editor.ends=el.value;
      else editor.value=el.value;
      app.querySelector('#offer-form-error').hidden=true;
      app.querySelector('.merchant-offer-preview').outerHTML=offerPreview();
    }
  }
  if (screen==='MER-10') app.addEventListener('keydown',event=>{
    const modal=app.querySelector('[role=dialog]');
    if (!modal) return;
    if (event.key==='Escape') { event.preventDefault(); return closeOfferEditor(); }
    if (event.key==='Enter' && event.target.name==='pickQuery') {
      event.preventDefault();
      const results=modal.querySelectorAll('[data-action=pick-offer]');
      if (results.length===1) results[0].click();
      else results[0]?.focus();
    }
    if (event.key==='Tab') {
      const nodes=modal.querySelectorAll('button:not([disabled]),a[href],input:not([type=hidden])');
      const first=nodes[0], last=nodes[nodes.length-1];
      if (event.shiftKey && event.target===first || !event.shiftKey && event.target===last) {
        event.preventDefault();
        (event.shiftKey?last:first).focus();
      }
    }
  });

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
    if (action === 'specialties' && SparyShopping.canReadSupplyOrders()) {
      const target=new URL('../MER-01-merchant-application/index.html?state=specialties&role=merchant&mode=merchant',location.href);
      target.searchParams.set('persona',SparyShopping.buyerScope());
      return go(browseContext(target));
    }
    if (action === 'offers') return goOffers();
    if (action === 'account') return goAccount();
    if (action === 'select-ad-image') { announcementImage = button.dataset.image || announcementImage; return render(); }
    if (action === 'retry') { state = 'loading'; render(); return window.setTimeout(() => { state = 'default'; if (browse) readSupply(); showToast('رجعت آخر حالة محفوظة.'); }, 650); }
    if (screen==='MER-08' && action==='toggle-free') {
      freeDeliveryEnabled=!freeDeliveryEnabled;
      confirmZero=false;
      deliveryMessage=deliveryError='';
      const top=app.firstElementChild.scrollTop;
      render();
      app.firstElementChild.scrollTop=top;
      app.querySelector('[data-action=toggle-free]')?.focus({preventScroll:true});
      return;
    }
    if (screen==='MER-08' && action==='save-free') return saveDelivery();
    if (screen==='MER-10' && ['new-offer','edit-offer','close-offer-editor','stop-offer','restore-offer',
        'confirm-stop','reselect-offer','pick-offer','price-mode','expiry-mode'].includes(action)) return handleOffer(action,button);
    if (action === 'supplier-directory-parts') {
      return openBrowse(`../MER-11-supplier-market/index.html?view=market&from=supplier-directory&q=${encodeURIComponent(supplierDirectoryQuery)}`);
    }
    if (action === 'supplier-open') {
      const source = screen === 'MER-14' ? 'supplier-part' : 'merchant-suppliers';
      const from = button.dataset.matched === 'true' ? `supplier-directory&q=${encodeURIComponent(supplierDirectoryQuery)}` : source;
      return openBrowse(`../MER-13-merchant-supplier/index.html?supplier=${encodeURIComponent(id)}&from=${from}`);
    }
    if (action === 'supplier-open-part') return openPart(id);
    if (action === 'supplier-directory-clear') {
      supplierDirectoryQuery = '';
      render();
      return app.querySelector('#supplier-directory-search')?.focus();
    }
    if (action === 'supplier-market-clear' || action === 'supplier-detail-clear') {
      if (isSupplierCatalog) supplierDetailQuery = '';
      else supplierMarketQuery = '';
      return drawCatalog('[data-part-search]');
    }
    if (action === 'supplier-market-filter-toggle') {
      supplierMarketDraft = { ...supplierMarketAdvanced };
      return drawCatalog('.merchant-commercial-sheet__close');
    }
    if (action === 'supplier-market-filter-close') return closeFilters();
    if (action === 'supplier-market-filter-apply') {
      supplierMarketAdvanced = { ...supplierMarketDraft };
      return closeFilters();
    }
    if (action === 'supplier-filter-clear-draft') {
      supplierMarketDraft = { ...supplierMarketFilterDefaults };
      const sheet = button.closest('.merchant-commercial-sheet');
      sheet.querySelectorAll('select').forEach(select => { select.value = 'all'; });
      sheet.querySelector('[role="status"]').textContent = filterPreview();
      return;
    }
    if (action === 'supplier-market-filter-reset') {
      supplierMarketAdvanced = { ...supplierMarketFilterDefaults };
      supplierMarketFilter = 'all';
      return closeFilters();
    }
    if (action === 'supplier-market-filter') {
      supplierMarketFilter = button.dataset.value;
      return drawCatalog('.merchant-commercial-tabs [aria-selected="true"]');
    }
    if (action === 'supplier-order') return placeInCart(button);
    if (action === 'supplier-compare') {
      const item=supplierProducts.find(row=>row.id===id);
      if(item && eligible())compare(item,button);
      return;
    }
    if (action === 'close-compare') return button.closest('dialog').close();
    if (action === 'order-filter') {
      orderFilter = button.dataset.value || 'all';
      drawCatalog(activeOrderFilter);
      return revealOrderFilter();
    }
    if (action==='remaining-cart' && orderAccess()) return SparyShopping.go('pages/CUS-05-cart/index.html',{account:'dual',role:'merchant',mode:'merchant'});
    if (screen==='MER-12' && ['accept-proposal','reject-proposal','confirm-rejection','cancel-rejection','report-issue'].includes(action)) return actOnOrder(action);
    if (action === 'open-supplier-order' && orderAccess()) {
      const order=supplierOrders.find(item=>item.token===button.dataset.token && item.id===id);
      if (!order || orderTrigger) return;
      orderTrigger = button;
      app.firstElementChild.inert = true;
      app.insertAdjacentHTML('beforeend', supplierOrderDetail(order));
      app.querySelector('button[data-action="close-supplier-order-detail"]').focus({ preventScroll: true });
      return;
    }
    if (action === 'close-supplier-order-detail') return closeSupplierOrderDetail();
    if (action === 'go-market') return goSupplierMarket();
    if (action === 'filter-info') return showToast('الفلاتر تفصل طلبات بانتظار الرد عن الطلبات النشطة والمغلقة.');
  });

  app.addEventListener('keydown', event => {
    if (screen==='MER-08' && event.target.id==='free-delivery-threshold' && event.key==='Enter') { event.preventDefault();return saveDelivery(); }
    if (orderTrigger && event.key === 'Escape') return closeSupplierOrderDetail();
    if (orderTrigger && event.key==='Tab') {
      const buttons=[...app.querySelectorAll('.receipt-sheet button,.receipt-sheet select,.receipt-sheet summary')].filter(b=>b.getClientRects().length);
      if (event.shiftKey && event.target===buttons[0] || !event.shiftKey && event.target===buttons[buttons.length-1]) {
        event.preventDefault();
        buttons[event.shiftKey?buttons.length-1:0].focus();
      }
    }
    if (supplierMarketDraft && event.key === 'Escape') return closeFilters();
    if (event.target.matches('[name=quantity]') && event.key==='Enter') {
      event.preventDefault();
      const panel=event.target.closest('[data-supply]');
      const target=panel?.querySelector('[data-action=supplier-order]:enabled') ||
        event.target.closest('dialog')?.querySelector('[data-action=supplier-order]:enabled');
      target?.focus();
    }
  });

  app.addEventListener('input', event => {
    if (screen==='MER-08' && (event.target.id==='free-delivery-threshold' || event.target.name==='confirm-zero')) {
      if (event.target.name==='confirm-zero') confirmZero=event.target.checked;
      else { thresholdText=event.target.value;confirmZero=false; }
      deliveryMessage=deliveryError='';
      updateDelivery();
      return;
    }
    if (event.target.closest('#merchant-announcement-form') && event.target.name === 'title') { announcementDraft.title = event.target.value; const preview = app.querySelector('.merchant-ad-preview'); if (preview) preview.outerHTML = announcementPreview(); }
    if (event.target.closest('#merchant-announcement-form') && event.target.name === 'description') { announcementDraft.description = event.target.value; const preview = app.querySelector('.merchant-ad-preview'); if (preview) preview.outerHTML = announcementPreview(); }
    if (screen==='MER-10') return offerInput(event.target);
    if (event.target.matches('[name=quantity]') && event.target.closest('[data-supply],[data-compare]')) return updateQuantity(event.target);
    if (event.target.id === 'supplier-directory-search') {
      supplierDirectoryQuery = event.target.value;
      app.querySelector('#directory-results').innerHTML = directoryResults();
    }
    if (event.target.id === 'supplier-market-search' || event.target.id === 'supplier-detail-search') {
      if (isSupplierCatalog) supplierDetailQuery = event.target.value;
      else supplierMarketQuery = event.target.value;
      const results = app.querySelector(isSupplierCatalog ? '#supplier-detail-results' : '.merchant-supplier-market-list');
      if (!results) return;
      const list = supplierMarketFiltered();
      const counts = catalogCounts();
      app.querySelectorAll('[data-action="supplier-market-filter"]').forEach(tab => {
        tab.querySelector('small').textContent = digits(counts[tab.dataset.value]);
      });
      results.innerHTML = isSupplierCatalog ? supplierDetailRails(list) : list.length ? list.map(supplierCard).join('') : catalogEmpty();
      app.querySelectorAll('.merchant-commercial-hero__mark b, .merchant-commercial-supplier-toolbar .merchant-commercial-toolbar__head > strong').forEach(count => {
        count.textContent = supplierMarketCount(list.length);
      });
    }
  });

  app.addEventListener('change', event => {
    if (screen==='MER-10') return;
    if (event.target.id === 'merchant-ad-image-file' && event.target.files?.[0]) { const reader = new FileReader(); reader.onload = () => { announcementImage = String(reader.result || ''); render(); }; reader.readAsDataURL(event.target.files[0]); }
    if (supplierMarketDraft && event.target.dataset.marketFilter) {
      supplierMarketDraft[event.target.dataset.marketFilter] = event.target.value || 'all';
      app.querySelector('.merchant-commercial-sheet--filters [role="status"]').textContent = filterPreview();
    }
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
    if (event.target.id==='merchant-offer-form') {
      event.preventDefault();
      return writeOffer();
    }
  });

  if (screen==='MER-08') {
    loadDelivery();
    document.addEventListener('spary:rolechange',()=>{ if (!delivery.eligible()) render(); });
  }
  render();
  if (screen==='MER-12') {
    const tools=document.querySelector('#order-simulation');
    const outcome=tools.querySelector('output');
    const minutes=tools.querySelector('[name=buyer-minutes]');
    function syncTools() {
      tools.hidden=!orderAccess() || params.get('embedded')==='1' || runtimeStates.includes(state);
      if (!tools.hidden) try { minutes.value=supplyOrders.duration(); } catch { tools.hidden=true; }
    }
    function refreshOrders() {
      orderTrigger=null;
      supplierOrders=[];
      toast='';
      render();
      syncTools();
    }
    function syncClock() {
      if (document.hidden || !supplierOrders.length || !orderAccess()) return;
      let active;
      try { active=supplyOrders.list(); } catch { return; }
      const changed=active.some(order=>{
        const saved=supplierOrders.find(o=>o.token===order.token);
        return !saved || order.status!==saved.status || order.revision!==saved.revision ||
          order.clock?.remaining!==saved.clock?.remaining || order.clock?.closed!==saved.clock?.closed;
      });
      if (!changed) return;
      const token=orderTrigger?.dataset.token;
      if (token) {
        const order=active.find(o=>o.token===token);
        if (!order) return;
        const shown=supplierOrders.find(o=>o.token===token);
        if (shown.status!==order.status || shown.revision!==order.revision) return reopenOrder(token);
        shown.clock=order.clock;
        const note=app.querySelector('.receipt-sheet .receipt-note--wait');
        if (note) note.outerHTML=orderNotice(shown);
        return;
      }
      const top=app.firstElementChild.scrollTop;
      const focus=document.activeElement;
      const selector=focus.dataset.action==='open-supplier-order'?'[data-id="'+focus.dataset.id+'"]':activeOrderFilter;
      render();
      app.firstElementChild.scrollTop=top;
      if (focus.dataset.action) app.querySelector(selector)?.focus({preventScroll:true});
    }
    tools.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if (!button || tools.hidden) return;
      try {
        if (button.dataset.action==='set-duration') {
          supplyOrders.setDuration(Number(minutes.value));
          outcome.textContent='تطبّق المهلة على الاقتراح التالي فقط وما بعده.';
        } else {
          const token=orderTrigger?.dataset.token;
          if (!token || token.startsWith('sample-')) throw Error('افتح طلبًا من السلة أولًا.');
          supplyOrders.simulate(token,button.dataset.sim);
          outcome.textContent='حُدّثت حالة المعاينة.';
          reopenOrder(token);
        }
      } catch(error) { outcome.textContent=error.message; }
    });
    document.addEventListener('spary:rolechange',refreshOrders);
    window.addEventListener('pageshow',event=>{ if (event.persisted) refreshOrders(); });
    window.addEventListener('focus',syncClock);
    window.addEventListener('online',()=>{
      syncClock();
      const feedback=app.querySelector('.receipt-feedback');
      if (feedback && feedback.textContent.includes('لا اتصال'))
        feedback.textContent='عاد الاتصال. راجع التفاصيل ثم حاول مجددًا.';
    });
    document.addEventListener('visibilitychange',syncClock);
    window.setInterval(syncClock,1000);
    syncTools();
    const target=supplierOrders.find(matchingOrder);
    if (target) {
      const trigger=[...app.querySelectorAll('[data-action=open-supplier-order]')].find(b=>b.dataset.token===target.token);
      trigger?.scrollIntoView({block:'center'});
      trigger?.click();
    }
  }
  if (screen==='MER-10' && retail.eligible) {
    let midnight;
    function syncOffers() {
      clearTimeout(midnight);
      const tomorrow=new Date();
      tomorrow.setHours(24,0,0,0);
      midnight=setTimeout(syncOffers,Math.max(1,tomorrow.getTime()-Date.now()+10));
      if (runtimeStates.includes(state)) return;
      const date=app.querySelector('input[name=ends]');
      if (date) date.min=listingPricing.today();
      let latest;
      try { latest=retail.list(); } catch { return; }
      const selected=stopping || editor?.product;
      const current=selected && latest.find(p=>p.id===selected.id);
      if (selected && (!current || current.revision!==selected.revision || current.status!==selected.status || current.original!==selected.original)) {
        notice=current?.status==='expired'?'انتهى عرض '+current.name+' وعاد السعر الأصلي.':'تغيّرت حالة العرض. راجع القطعة قبل المتابعة.';
        closeOfferEditor();
        app.querySelector('[role=status]')?.scrollIntoView({block:'center'});
      } else if (JSON.stringify(latest)!==JSON.stringify(products)) {
        const top=app.firstElementChild.scrollTop;
        render();
        app.firstElementChild.scrollTop=top;
      } else if (date && !listingPricing.active(date.value)) {
        app.querySelector('.merchant-offer-preview').outerHTML=offerPreview();
      }
    }
    window.addEventListener('focus',syncOffers);
    window.addEventListener('storage',syncOffers);
    window.addEventListener('pageshow',syncOffers);
    document.addEventListener('visibilitychange',()=>{ if (!document.hidden) syncOffers(); });
    syncOffers();
  }
  let adding=false;
  function placeInCart(button) {
    if (adding || !eligible()) return;
    const box=button.closest('[data-supply]');
    const source=button.closest('dialog') || box;
    const value=source.querySelector('input[name=quantity]').value;
    const item=supplierProducts.find(row=>row.id===button.dataset.id);
    if (!item || !marketQuote(item,value).ok) return;
    adding=true;
    try {
      const outcome=supplyMarket.add(item,latinize(value));
      if (!outcome?.ok) throw Error('لم تُضف القطعة إلى السلة.');
      paidById.set(item.id,value);
      rememberBrowse();
      window.SparyShopping.go('pages/CUS-05-cart/index.html',{account:'dual',role:'merchant',mode:'merchant',state:'default'});
    } catch (failure) {
      adding=false;
      const boxError=box.querySelector('[data-supply-error]');
      boxError.textContent=failure.message;
      boxError.hidden=false;
      boxError.tabIndex=-1;
      boxError.focus();
    }
  }

  function restoreBrowse(saved) {
    if (!saved || !eligible()) return;
    app.querySelectorAll('[data-supply] .sm-tiers').forEach(node=>{
      node.open=saved.opened?.includes(node.closest('[data-supply]').dataset.supply) || false;
    });
    app.firstElementChild.scrollTop=saved.top;
    tracks().forEach((track,index)=>{track.scrollLeft=saved.left[index] || 0;});
    if (saved.focus) {
      const button=[...app.querySelectorAll('[data-action]')].find(b=>
        b.dataset.action===saved.focus.action && b.dataset.id===saved.focus.id);
      button?.focus({preventScroll:true});
    }
  }

  if (browse) {
    let scheduled;
    function syncSupply() {
      clearTimeout(scheduled);
      const tomorrow=new Date();
      tomorrow.setHours(24,0,0,0);
      scheduled=setTimeout(syncSupply,Math.max(1,tomorrow.getTime()-Date.now()+10));
      const prior=JSON.stringify([supplierProducts,supplierDirectory,state]);
      readSupply();
      if (prior===JSON.stringify([supplierProducts,supplierDirectory,state]) && eligible()) return;
      rememberBrowse();
      const old=app.querySelector('[data-compare]');
      old?.close();
      supplierMarketDraft=null;
      render();
      restoreBrowse(history.state?.supplierBrowse);
    }
    document.addEventListener('spary:rolechange',event=>{
      if (!['customer-merchant','customer-merchant-supplier','customer-merchant-provider','customer-merchant-supplier-provider'].includes(event.detail?.role) || !event.detail.capabilities?.includes('merchant')) {
        revoked=true;
        syncSupply();
      }
    });
    window.addEventListener('pageshow',()=>{adding=false;syncSupply();});
    window.addEventListener('focus',syncSupply);
    document.addEventListener('spary:specialties',syncSupply);
    window.addEventListener('storage',e=>{if(e.key?.startsWith('spary-specialties:'))syncSupply();});
    document.addEventListener('visibilitychange',()=>{if (!document.hidden)syncSupply();});
    syncSupply();
  }
  if (previous) {
    restoreBrowse(previous);
    document.fonts.ready.then(()=>restoreBrowse(previous));
  }
})();
