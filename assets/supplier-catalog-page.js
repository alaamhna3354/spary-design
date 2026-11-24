'use strict';

(() => {
  const app = document.querySelector('#supplier-catalog-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const requestedState = params.get('state');
  let state = ['loading', 'empty', 'error', 'offline', 'expired', 'unauthorized', 'permission'].includes(requestedState) ? (requestedState === 'permission' ? 'unauthorized' : requestedState) : 'default';
  const isCustomerView = ['customer', 'shopper'].includes(params.get('as') || params.get('audience'));
  let query = params.get('q') || '';
  let filter = params.get('filter') || 'all';
  let sort = 'recent';
  let editorId = null;
  let editorTrigger = null;
  let toast = '';
  let announcement = '';
  let toastTimer;

  const latinizeDigits = value => String(value ?? '').replace(/[\u0660-\u0669]/g, digit => String(digit.charCodeAt(0) - 0x0660)).replace(/[\u06f0-\u06f9]/g, digit => String(digit.charCodeAt(0) - 0x06f0));
  const escText = value => latinizeDigits(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const digits = value => latinizeDigits(value);
  const money = value => Number(value).toFixed(2).replace(/\.00$/, '');
  const isLocked = () => state === 'expired';

  const iconPaths = {
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    box: '<path d="m4 8.5 8-4.5 8 4.5v8L12 21l-8-4.5v-8Z"/><path d="m4.5 8.7 7.5 4.3 7.5-4.3M12 13v8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.3 4.3"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    chevron: '<path d="m15 5-7 7 7 7"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/>',
    eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeOff: '<path d="M3 3l18 18M10.7 6.2A10.6 10.6 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-3.1 3.8M6.1 6.8C3.7 8.5 2.5 12 2.5 12s3.5 6 9.5 6c.8 0 1.5-.1 2.2-.3"/><path d="M9.7 9.7a3.2 3.2 0 0 0 4.6 4.6"/>',
    tag: '<path d="M20 13.5 13.5 20 4 10.5V4h6.5L20 13.5Z"/><circle cx="8" cy="8" r="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/>',
    alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
    check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
    cart: '<path d="M3 4h2l2.3 11.5h10.9L21 7H6.1M9 20.5h.01M18 20.5h.01"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
    store: '<path d="M4 10v10h16V10M3 5h18l-1 5H4L3 5ZM9 20v-6h6v6"/><path d="M4 10c0 1.3 1 2 2.2 2 1.2 0 2.1-.7 2.4-1.6.4.9 1.3 1.6 2.5 1.6s2.1-.7 2.5-1.6c.3.9 1.2 1.6 2.4 1.6 1.2 0 2.2-.7 2.2-2"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>'
  };
  const ico = (name, size = 20, className = '') => `<svg class="supplier-catalog-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;

  const sourceProducts = [
    { id: 1, status: 'published', category: 'فرامل', min: 10, tiers: [[10, 18.2], [50, 16.8], [100, 15.5]], discount: 'خصم 8%', expiry: 'ينتهي 30 تشرين الثاني', stock: 'متوفر', updated: 'اليوم، 09:42' },
    { id: 4, status: 'published', category: 'فرامل', min: 6, tiers: [[6, 26], [24, 24.5], [60, 22.8]], discount: '', expiry: '', stock: 'متوفر', updated: 'أمس، 16:20' },
    { id: 6, status: 'published', category: 'هايبرد', min: 2, tiers: [[2, 338], [6, 325], [12, 309]], discount: 'خصم 5%', expiry: 'ينتهي 15 كانون الأول', stock: 'كمية محدودة', updated: 'قبل يومين' },
    { id: 11, status: 'hidden', category: 'تبريد', min: 4, tiers: [[4, 42], [20, 39], [50, 36.5]], discount: '', expiry: '', stock: 'مخفي عن التجار', updated: 'قبل 3 أيام' },
    { id: 14, status: 'published', category: 'فلاتر', min: 25, tiers: [[25, 2.7], [100, 2.35], [250, 2.1]], discount: '', expiry: '', stock: 'متوفر', updated: 'قبل 5 أيام' },
    { id: 19, status: 'published', category: 'زيوت', min: 12, tiers: [[12, 15.4], [48, 14.1], [120, 12.9]], discount: 'خصم 10%', expiry: 'ينتهي 25 تشرين الثاني', stock: 'متوفر', updated: 'قبل أسبوع' }
  ];
  const products = sourceProducts.map(item => ({ ...item }));
  const findProduct = id => products.find(product => product.id === Number(id));
  const sourcePart = product => (typeof L !== 'undefined' ? L.find(part => part.id === product.id) : null);
  const partName = product => {
    if (product.customName) return product.customName;
    const part = sourcePart(product), name = part && typeof nm === 'function' ? nm(part.n) : null;
    return name ? name.name : 'قطعة غيار';
  };
  const partInfo = product => {
    const part = sourcePart(product) || { brand: 'Spary', oem: '', cars: 'توافق محفوظ في الملف', origin: '—', n: 'box', bg: 'tile' };
    return { ...part, brand: product.customBrand || part.brand, oem: product.customOem || part.oem };
  };
  const partImage = product => {
    const part = partInfo(product);
    if (part.pic) return `../../assets/${part.pic}`;
    if (typeof img === 'function' && typeof nm === 'function') {
      const name = nm(part.n);
      return img(name ? name.img : 'box', part.bg, part.id);
    }
    return '';
  };
  const productStatus = product => product.status === 'hidden' ? { label: 'مخفية', tone: 'neutral' } : { label: 'منشورة', tone: 'good' };
  const isDiscounted = product => Boolean(product.discount);

  const header = () => `<header class="supplier-catalog-topbar supplier-surface-header">
    <button type="button" class="supplier-catalog-back supplier-surface-header__back" data-action="back" aria-label="العودة إلى مساحة المورد">${ico('arrowRight', 21)}</button>
    <div class="supplier-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span class="supplier-surface-header__brand--word">Spary</span>'}</div>
    <div class="supplier-surface-header__actions"><button type="button" class="surface-top-action surface-top-action--accent surface-top-action--notification" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${ico('bell', 19)}<span class="cart-badge notification-badge">3</span></button></div>
  </header>`;

  const plan = () => `<section class="supplier-catalog-plan" aria-label="حالة اشتراك المورد">
    <div class="supplier-catalog-plan__top"><span>${ico('shield', 16)} الباقة المميّزة</span><b>${state === 'expired' ? 'منتهية' : 'مفعّلة'}</b></div>
    <div class="supplier-catalog-plan__body"><span><strong>24</strong> صنف منشور</span><span>الحد <strong>200</strong></span><i class="${state === 'expired' ? 'is-expired' : ''}" style="--progress:${state === 'expired' ? 0 : .12}" aria-hidden="true"></i></div>
    <button type="button" class="supplier-catalog-plan__link" data-action="subscription">إدارة الباقة ${ico('chevron', 14)}</button>
  </section>`;

  const catalogIntro = () => `<section class="supplier-catalog-intro">
    <div><h2>أصنافك، <em>جاهزة للتجّار.</em></h2><p>حدّد الحد الأدنى وشرائح الجملة، وخلي التاجر المقبول يلاقي السعر المناسب بسرعة.</p></div><span class="supplier-catalog-intro__watermark" aria-hidden="true">${ico('box', 116)}</span>
    <button type="button" class="supplier-catalog-add" data-action="add" ${isLocked() ? 'disabled' : ''}>${ico('plus', 18)}أضف صنف</button>
  </section>`;

  const privacyCallout = () => `<section class="supplier-catalog-privacy"><span class="supplier-catalog-privacy__icon">${ico('shield', 19)}</span><div><b>أسعارك للتجّار المقبولين فقط</b><small>أصنافك وأسعار الجملة لا تظهر للزبائن.</small></div></section>`;

  const toolbar = () => {
    const count = filteredProducts().length;
    return `<section class="supplier-catalog-toolbar" aria-labelledby="catalog-list-title">
      <div class="supplier-catalog-toolbar__head"><h2 id="catalog-list-title">كل الأصناف <em>واضحة.</em></h2><span class="supplier-catalog-total"><b>${digits(count)}</b><span>من ${digits(products.length)}</span></span></div>
      <div class="supplier-catalog-controls"><label class="supplier-catalog-search">${ico('search', 18)}<input id="supplier-catalog-search" type="search" value="${escText(query)}" placeholder="ابحث باسم القطعة أو رقم OEM" autocomplete="off" aria-label="ابحث في كتالوج المورد"></label><select id="supplier-catalog-sort" aria-label="ترتيب الكتالوج"><option value="recent" ${sort === 'recent' ? 'selected' : ''}>الأحدث</option><option value="price" ${sort === 'price' ? 'selected' : ''}>السعر الأقل</option><option value="discount" ${sort === 'discount' ? 'selected' : ''}>الخصم أولًا</option></select></div>
      <div class="supplier-catalog-filters" role="tablist" aria-label="فلترة الكتالوج">${[['all', 'الكل'], ['published', 'منشورة'], ['hidden', 'مخفية'], ['discounted', 'عليها خصم']].map(([value, label]) => `<button type="button" role="tab" data-action="filter" data-value="${value}" aria-selected="${filter === value}">${label}<small>${digits(filterCount(value))}</small></button>`).join('')}</div>
    </section>`;
  };

  const filteredProducts = () => {
    const needle = query.trim().toLowerCase();
    let list = products.filter(product => {
      if (filter === 'published' && product.status !== 'published') return false;
      if (filter === 'hidden' && product.status !== 'hidden') return false;
      if (filter === 'discounted' && !isDiscounted(product)) return false;
      if (!needle) return true;
      const part = partInfo(product);
      return [partName(product), part.brand, part.oem, part.cars, product.category].filter(Boolean).some(value => String(value).toLowerCase().includes(needle));
    });
    if (sort === 'price') list = list.slice().sort((a, b) => a.tiers[0][1] - b.tiers[0][1]);
    if (sort === 'discount') list = list.slice().sort((a, b) => Number(isDiscounted(b)) - Number(isDiscounted(a)));
    return list;
  };
  const filterCount = value => value === 'all' ? products.length : value === 'discounted' ? products.filter(isDiscounted).length : products.filter(product => product.status === value).length;

  const tierMarkup = product => `<div class="supplier-price-ladder" aria-label="شرائح سعر ${escText(partName(product))}"><span class="supplier-price-ladder__label">شرائح الجملة</span>${product.tiers.map(([quantity, price], index) => `<span class="supplier-price-step${index === 1 ? ' is-highlighted' : ''}"><small>من <b dir="ltr">${digits(quantity)}</b></small><strong dir="ltr">${money(price)} <em>د.أ</em></strong></span>`).join('')}</div>`;
  const productCard = product => {
    const part = partInfo(product), status = productStatus(product), locked = isLocked();
    return `<article class="supplier-product-card${product.status === 'hidden' ? ' is-hidden' : ''}" data-product-id="${product.id}">
      <div class="supplier-product-main"><div class="supplier-product-media"><img src="${partImage(product)}" alt="" loading="lazy">${product.discount ? `<span class="supplier-product-discount">${escText(product.discount)}</span>` : ''}</div><div class="supplier-product-copy"><div class="supplier-product-topline"><span class="supplier-product-status supplier-product-status--${status.tone}">${ico(product.status === 'hidden' ? 'eyeOff' : 'check', 12)}${status.label}</span><span class="supplier-product-category">${escText(product.category)}</span></div><h3>${escText(partName(product))}</h3><p>${escText(part.cars || 'توافق السيارة محفوظ')}</p><span class="supplier-product-meta"><span>${escText(part.brand || 'بدون ماركة')}</span>${part.oem ? `<b dir="ltr">OEM ${escText(part.oem)}</b>` : ''}</span></div></div>
      <div class="supplier-product-specs"><span>${ico('box', 14)} الحد الأدنى <b>${digits(product.min)} قطع</b></span><span class="supplier-product-stock ${product.stock === 'كمية محدودة' ? 'is-low' : ''}">${ico(product.stock === 'كمية محدودة' ? 'clock' : 'check', 14)}${escText(product.stock)}</span>${product.expiry ? `<span class="supplier-product-expiry">${ico('clock', 13)}${escText(product.expiry)}</span>` : ''}</div>
      ${tierMarkup(product)}
      <div class="supplier-product-footer"><span class="supplier-product-updated">${ico('clock', 13)} تحدّث ${escText(product.updated)}</span><div class="supplier-product-footer-actions"><button type="button" class="supplier-product-action supplier-product-action--edit" data-action="edit" data-id="${product.id}" aria-label="تعديل ${escText(partName(product))}" ${locked ? 'disabled' : ''}>${ico('edit', 14)}تعديل</button><button type="button" class="supplier-product-action ${product.status === 'hidden' ? 'is-quiet' : ''}" data-action="toggle" data-id="${product.id}" ${locked ? 'disabled' : ''}>${ico(product.status === 'hidden' ? 'eye' : 'eyeOff', 14)}${product.status === 'hidden' ? 'إعادة النشر' : 'إخفاء الصنف'}</button></div></div>
    </article>`;
  };

  const catalogList = () => {
    const list = filteredProducts();
    if (!list.length && !query && products.length && filter !== 'all') return `<section class="supplier-catalog-empty" role="status"><span>${ico('filter', 30)}</span><h2>ما في أصناف ضمن هذا الفلتر</h2><p>أصنافك الأخرى موجودة. ارجع للكل لتشوف الكتالوج كامل.</p><button type="button" class="supplier-catalog-secondary" data-action="reset-filters">عرض كل الأصناف</button></section>`;
    if (!list.length) return `<section class="supplier-catalog-empty" role="status"><span>${ico('search', 30)}</span><h2>${query ? 'ما لقينا صنف مطابق' : 'لسّه ما نشرت أصناف'}</h2><p>${query ? 'جرّب اسم القطعة أو رقم OEM مختلف، أو وسّع الفلتر.' : 'أضف أول صنف وحدّه الأدنى وشرائح الكمية حتى يبدأ التجّار المقبولون بالطلب.'}</p>${query ? `<button type="button" class="supplier-catalog-secondary" data-action="clear-search">مسح البحث</button>` : `<button type="button" class="supplier-catalog-primary" data-action="add" ${isLocked() ? 'disabled' : ''}>${ico('plus', 17)} أضف أول صنف</button>`}</section>`;
    return `<div class="supplier-product-list" aria-live="polite">${list.map(productCard).join('')}</div>`;
  };

  const editor = () => {
    if (editorId === null) return '';
    const product = editorId === 'new' ? { id: 'new', min: 10, tiers: [[10, 0], [50, 0], [100, 0]], category: 'فرامل' } : findProduct(editorId);
    if (!product) return '';
    const part = editorId === 'new' ? { brand: '', oem: '' } : partInfo(product);
    const name = editorId === 'new' ? '' : partName(product);
    return `<div class="supplier-editor-backdrop" data-action="close-editor"></div><section class="supplier-editor" role="dialog" aria-modal="true" aria-labelledby="supplier-editor-title"><div class="supplier-editor__handle" aria-hidden="true"></div><div class="supplier-editor__head"><div><span>بيانات المورد</span><h2 id="supplier-editor-title">${editorId === 'new' ? 'أضف صنفًا جديدًا' : 'تعديل الصنف'}</h2></div><button type="button" data-action="close-editor" aria-label="إغلاق">${ico('plus', 20, 'is-close')}</button></div><form id="supplier-product-form"><label>اسم الصنف<input name="name" value="${escText(name)}" placeholder="مثال: فحمات الفرامل الأمامية" required></label><label>الماركة<input name="brand" value="${escText(part.brand || '')}" placeholder="مثال: Hyundai Mobis"></label><div class="supplier-editor__grid"><label>الحد الأدنى<input name="min" type="number" min="1" value="${product.min}" required><small>قطع لكل صنف</small></label><label>رقم OEM<input name="oem" value="${escText(part.oem || '')}" placeholder="اختياري" dir="ltr"></label></div><div class="supplier-editor__section"><div><b>شرائح سعر الجملة</b><small>السعر يطبّق على كل قطعة عند بلوغ الكمية</small></div>${product.tiers.map(([quantity, price], index) => `<div class="supplier-editor-tier"><label>من <input name="tierQty${index}" type="number" min="1" value="${quantity}"></label><span>د.أ / قطعة</span><label><input name="tierPrice${index}" type="number" min="0" step="0.01" value="${price || ''}" placeholder="0.00" dir="ltr"></label></div>`).join('')}</div><label>مدة الخصم<input name="discountUntil" value="${escText(product.expiry || '')}" placeholder="مثال: 30 تشرين الثاني"><small>تظهر للتاجر مع الخصم الساري فقط</small></label><label class="supplier-editor-check"><input name="discount" type="checkbox" ${product.discount ? 'checked' : ''}><span><b>أظهره ضمن الخصومات</b><small>فعّلها بعد تحديد مدة انتهاء واضحة</small></span></label><p class="supplier-editor-error" id="supplier-editor-error" role="alert" hidden></p><div class="supplier-editor__actions"><button type="button" class="supplier-catalog-secondary" data-action="close-editor">إلغاء</button><button type="submit" class="supplier-catalog-primary" data-action="save">حفظ التغييرات</button></div></form></section>`;
  };

  const runtime = data => `<main class="supplier-catalog-runtime supplier-catalog-runtime--${data.tone}" role="${data.tone === 'error' ? 'alert' : 'status'}"><span class="supplier-catalog-runtime__icon">${ico(data.icon, 30)}</span><h2>${data.title}</h2><p>${data.copy}</p><small>${data.meta}</small><div class="supplier-catalog-runtime__actions"><button type="button" class="supplier-catalog-primary" data-action="${data.action}">${ico(data.action === 'back' ? 'arrowRight' : data.action === 'shop' ? 'cart' : 'check', 17)}${data.primary}</button>${data.secondary === false ? '' : `<button type="button" class="supplier-catalog-secondary" data-action="${data.secondaryAction || 'back'}">${data.secondary || 'العودة لمساحة المورد'}</button>`}</div></main>`;
  const customerGuard = () => runtime({ tone: 'permission', icon: 'shield', title: 'كتالوج المورد للتجّار المقبولين فقط', copy: 'أنت في تجربة الزبون، لذلك لا نعرض أصناف المورد أو أسعار الجملة هنا.', meta: 'بدّل إلى دور المورد المقبول لإدارة الكتالوج والأسعار.', primary: 'أتسوّق لنفسي', action: 'shop', secondary: 'العودة إلى حسابي', secondaryAction: 'account' });
  const loading = () => `<main class="supplier-catalog-skeleton" aria-label="جارٍ تحميل كتالوج المورد" aria-busy="true"><div class="supplier-catalog-skeleton__top"><i></i><i></i></div><i class="supplier-catalog-skeleton__search"></i><div class="supplier-catalog-skeleton__chips"><i></i><i></i><i></i></div>${[1, 2, 3].map(() => `<div class="supplier-catalog-skeleton__card"><i></i><span><b></b><small></small><em></em></span></div>`).join('')}<p>عم نحمّل آخر حالة للأصناف والأسعار…</p></main>`;
  const empty = () => `<section class="supplier-catalog-runtime supplier-catalog-runtime--empty"><span class="supplier-catalog-runtime__icon">${ico('box', 30)}</span><h2>ابدأ كتالوجك من أول صنف.</h2><p>حدّد الحد الأدنى وسلّم السعر، وبعدها يراه التجّار المقبولون فقط داخل سوق الموردين.</p><small>القيم الحالية في المعاينة تجريبية.</small><div class="supplier-catalog-runtime__actions"><button type="button" class="supplier-catalog-primary" data-action="add" ${isLocked() ? 'disabled' : ''}>${ico('plus', 17)}أضف أول صنف</button><button type="button" class="supplier-catalog-secondary" data-action="back">العودة لمساحة المورد</button></div></section>`;
  const topActions = () => `<div class="supplier-catalog-top-actions"><button type="button" class="supplier-catalog-add" data-action="add" ${isLocked() ? 'disabled' : ''}>${ico('plus', 17)} أضف صنف</button><span class="supplier-catalog-data-note">بيانات تجريبية</span></div>`;
  const dockIcon = (name, size = 22, className = '') => ico(name, size, `supplier-icon ${className}`.trim());
  const dock = () => `<nav class="dock supplier-dock" aria-label="تنقل المورد"><button class="nav-item" type="button" data-action="catalog" aria-current="page">${dockIcon('box')}<span class="nav-label">الكتالوج</span></button><button class="nav-item" type="button" data-action="orders">${dockIcon('clipboard')}<span class="nav-label">الطلبات</span></button><button class="nav-item nav-home" type="button" data-action="home"><span class="home-disc">${dockIcon('store', 40)}</span><span class="nav-label">المورّد</span></button><button class="nav-item" type="button" data-action="subscription">${dockIcon('shield')}<span class="nav-label">الباقة</span></button><button class="nav-item" type="button" data-action="account">${dockIcon('user')}<span class="nav-label">حسابي</span></button></nav>`;

  function render() {
    const scrollTop = app.querySelector('.supplier-catalog-scroll')?.scrollTop || 0;
    const active = document.activeElement;
    const focusId = app.contains(active) ? active.id : '';
    const focusAction = app.contains(active) ? active.dataset?.action : '';
    const focusProduct = active?.dataset?.id;
    const focusValue = active?.dataset?.value;
    const selection = active?.id === 'supplier-catalog-search' ? [active.selectionStart, active.selectionEnd] : null;
    const editorWasOpen = Boolean(app.querySelector('.supplier-editor'));
    const filterScroll = app.querySelector('.supplier-catalog-filters')?.scrollLeft || 0;
    const protectedView = isCustomerView || state === 'unauthorized';
    const runtimeData = {
      error: { tone: 'error', icon: 'alert', title: 'تعذّر تحميل الكتالوج', copy: 'صار عطل مؤقت أثناء جلب أصنافك. ما غيّرنا أي سعر أو حالة محليًا.', meta: 'جرّب مرة ثانية وسيعود المصدر المعتمد لتحديث البيانات.', primary: 'إعادة المحاولة', action: 'retry' },
      offline: { tone: 'warm', icon: 'wifi', title: 'أنت دون اتصال', copy: 'نعرض آخر نسخة محفوظة للقراءة فقط؛ لا نؤكد تعديلًا أو سعرًا دون اتصال.', meta: 'تحقق من الشبكة ثم أعد المحاولة.', primary: 'إعادة المحاولة', action: 'retry' },
      expired: { tone: 'warm', icon: 'clock', title: 'كتالوجك محفوظ، والنشر متوقف', copy: 'انتهت مهلة اشتراك المورد. تبقى الأصناف والأسعار السابقة قابلة للمراجعة، لكن الإضافة والتعديل والإخفاء مقفلة حتى التجديد.', meta: 'الطلبات الجديدة والعروض لا تُستقبل خلال الانتهاء.', primary: 'راجع الاشتراك', action: 'subscription' },
      unauthorized: { tone: 'error', icon: 'shield', title: 'كتالوج المورد للتاجر المقبول فقط', copy: 'لا يمكن عرض الأصناف أو أسعار الجملة لهذا الحساب. الوصول الحقيقي يُحسم على الخادم.', meta: 'ارجع لحسابك أو بدّل إلى دور مقبول.', primary: 'العودة لحسابي', action: 'account' }
    };
    let body = '';
    if (isCustomerView) body = customerGuard();
    else if (state === 'loading') body = loading();
    else if (state === 'empty') body = `<main class="supplier-catalog-main">${catalogIntro()}${plan()}${privacyCallout()}${empty()}</main>`;
    else if (runtimeData[state] && state !== 'expired') body = runtime(runtimeData[state]);
    else body = `<main class="supplier-catalog-main">${state === 'expired' ? `<aside class="supplier-catalog-notice">${ico('clock', 17)}<span><b>الاشتراك منتهٍ:</b> الكتالوج محفوظ للمراجعة، وتجديد الباقة يعيد التعديل والنشر.</span></aside>` : ''}${catalogIntro()}${plan()}${privacyCallout()}${toolbar()}<div class="supplier-catalog-results">${catalogList()}</div></main>`;
    app.innerHTML = `<div class="supplier-catalog-shell${protectedView ? ' is-protected' : ''}"><div class="supplier-catalog-scroll" ${editorId !== null ? 'inert' : ''}>${protectedView ? body : `${header()}${body}`}</div>${protectedView ? '' : dock()}${editor()}${toast ? `<div class="supplier-catalog-toast" role="status">${ico('check', 16)}${escText(toast)}</div>` : ''}<p class="supplier-catalog-sr-only" aria-live="polite">${escText(announcement)}</p></div>`;
    app.querySelector('.supplier-catalog-scroll').scrollTop = scrollTop;
    const filterStrip = app.querySelector('.supplier-catalog-filters');
    if (filterStrip) filterStrip.scrollLeft = filterScroll;
    const navigation = app.querySelector('.supplier-dock');
    if (navigation) navigation.inert = editorId !== null;
    if (editorId !== null && !editorWasOpen) {
      clearTimeout(toastTimer);
      app.querySelector('.supplier-editor [data-action="close-editor"]')?.focus({ preventScroll: true });
    } else if (editorWasOpen && editorId === null) {
      const trigger = [...app.querySelectorAll('[data-action]')].find(node => node.dataset.action === editorTrigger?.action && node.dataset.id === editorTrigger?.id);
      (trigger || app.querySelector('[data-action="add"]'))?.focus({ preventScroll: true });
    } else {
      const previousControl = focusId ? app.querySelector(`#${CSS.escape(focusId)}`) : [...app.querySelectorAll('[data-action]')].find(node => node.dataset.action === focusAction && node.dataset.id === focusProduct && node.dataset.value === focusValue);
      previousControl?.focus({ preventScroll: true });
      if (selection && previousControl) previousControl.setSelectionRange(...selection);
    }
  }

  const say = message => {
    toast = message; announcement = message; clearTimeout(toastTimer); render(); toastTimer = window.setTimeout(() => { toast = ''; render(); }, 3600);
  };
  const route = path => window.location.assign(new URL(path, location.href).toString());
  const refreshList = () => {
    // Keep the search field and filter controls mounted while results change.
    const results = app.querySelector('.supplier-catalog-results');
    if (!results) { render(); return; }
    results.innerHTML = catalogList();
    app.querySelector('.supplier-catalog-total b').textContent = digits(filteredProducts().length);
    app.querySelector('#supplier-catalog-search').value = query;
    app.querySelector('#supplier-catalog-sort').value = sort;
    app.querySelectorAll('[data-action="filter"]').forEach(button => {
      button.setAttribute('aria-selected', String(button.dataset.value === filter));
      button.querySelector('small').textContent = digits(filterCount(button.dataset.value));
    });
  };

  app.addEventListener('keydown', event => {
    if (editorId === null) return;
    if (event.key === 'Escape') { editorId = null; render(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...app.querySelectorAll('.supplier-editor button, .supplier-editor input')].filter(node => !node.disabled);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  app.addEventListener('input', event => {
    if (event.target.id !== 'supplier-catalog-search') return;
    query = event.target.value; refreshList();
  });
  app.addEventListener('change', event => {
    if (event.target.id !== 'supplier-catalog-sort') return;
    sort = event.target.value; refreshList();
  });
  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'filter') { filter = button.dataset.value; refreshList(); return; }
    if (action === 'reset-filters') { filter = 'all'; query = ''; refreshList(); app.querySelector('[data-action="filter"][data-value="all"]')?.focus({ preventScroll: true }); return; }
    if (action === 'clear-search') { query = ''; refreshList(); return; }
    if (action === 'filter-toggle') { document.querySelector('.supplier-catalog-filters')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
    if (action === 'back' || action === 'home') { route('../SUP-02-supplier-space/index.html'); return; }
    if (action === 'notifications') { route('../SH-07-notifications/index.html?from=header&role=supplier'); return; }
    if (action === 'account') { route('../SH-05-account/index.html?state=logged&from=supplier-catalog'); return; }
    if (action === 'shop') { route('../../index.html#as=customer'); return; }
    if (action === 'retry') { state = 'loading'; announcement = 'جارٍ إعادة تحميل الكتالوج'; render(); window.setTimeout(() => { state = 'default'; announcement = 'تم تحديث الكتالوج'; render(); }, 700); return; }
    if (action === 'subscription') { route(`../SUP-05-supplier-subscription/index.html?from=supplier-catalog${state === 'expired' ? '&state=expired' : ''}`); return; }
    if (action === 'orders') { route('../SUP-04-supplier-orders/index.html?from=supplier-catalog'); return; }
    if (action === 'discounts') { filter = 'discounted'; sort = 'discount'; query = ''; refreshList(); say('عرضنا الأصناف التي عليها خصم.'); app.querySelector('.supplier-catalog-toolbar')?.scrollIntoView({ block: 'start' }); return; }
    if (action === 'catalog') { say('أنت في كتالوج المورد الآن.'); return; }
    if (action === 'close-editor') { editorId = null; render(); return; }
    if (action === 'add') { if (isLocked()) { say('جدّد الاشتراك حتى تتمكن من تعديل الكتالوج.'); return; } editorTrigger = { action }; toast = ''; editorId = 'new'; render(); return; }
    if (action === 'edit') { if (isLocked()) { say('التعديل مقفل حتى تجديد الاشتراك.'); return; } editorTrigger = { action, id: button.dataset.id }; toast = ''; editorId = Number(button.dataset.id); render(); return; }
    if (action === 'toggle') {
      if (isLocked()) { say('النشر والإخفاء مقفلان حتى تجديد الاشتراك.'); return; }
      const product = findProduct(button.dataset.id); if (!product) return;
      product.status = product.status === 'hidden' ? 'published' : 'hidden';
      say(product.status === 'hidden' ? 'تم إخفاء الصنف من سوق التجار.' : 'عاد الصنف للظهور أمام التجار المقبولين.'); render(); return;
    }
  });
  app.addEventListener('submit', event => {
    if (event.target.id !== 'supplier-product-form') return;
    event.preventDefault();
    if (isLocked()) { say('التعديل مقفل حتى تجديد الاشتراك.'); return; }
    const data = new FormData(event.target);
    const tiers = [0, 1, 2].map(index => [Number(data.get(`tierQty${index}`)) || 1, Number(data.get(`tierPrice${index}`)) || 0]);
    const name = String(data.get('name') || '').trim();
    const minimum = Number(data.get('min')) || 0;
    const discountEnabled = Boolean(data.get('discount'));
    const discountUntil = String(data.get('discountUntil') || '').trim();
    let validation = '';
    if (name.length < 2) validation = 'اكتب اسمًا واضحًا للصنف حتى يستطيع التاجر تمييزه.';
    else if (minimum < 1) validation = 'الحد الأدنى يجب أن يكون قطعة واحدة على الأقل.';
    else if (tiers.some(([, price]) => price <= 0)) validation = 'أدخل سعرًا أكبر من صفر لكل شريحة.';
    else if (tiers[0][0] < minimum) validation = 'أول شريحة سعر يجب أن تبدأ من الحد الأدنى أو أكثر.';
    else if (!(tiers[0][0] < tiers[1][0] && tiers[1][0] < tiers[2][0])) validation = 'رتّب كميات الشرائح تصاعديًا، بدون تكرار.';
    else if (discountEnabled && !discountUntil) validation = 'حدّد مدة انتهاء للخصم قبل نشره ضمن الخصومات.';
    if (validation) {
      const error = event.target.querySelector('#supplier-editor-error');
      if (error) { error.textContent = validation; error.hidden = false; }
      event.target.querySelector('input[name="name"]')?.focus();
      return;
    }
    if (editorId === 'new') {
      const id = Math.max(...products.map(product => product.id)) + 1;
      products.unshift({ id, status: 'published', category: 'جديد', min: Number(data.get('min')) || tiers[0][0], tiers, discount: data.get('discount') ? 'خصم جديد' : '', expiry: String(data.get('discountUntil') || ''), stock: 'متوفر', updated: 'الآن', customName: String(data.get('name') || 'صنف جديد'), customBrand: String(data.get('brand') || ''), customOem: String(data.get('oem') || '') });
    } else {
      const product = findProduct(editorId); if (product) { product.customName = name; product.min = minimum || product.min; product.tiers = tiers; product.discount = data.get('discount') ? (product.discount || 'خصم جديد') : ''; product.expiry = discountUntil; product.customBrand = String(data.get('brand') || ''); product.customOem = String(data.get('oem') || ''); product.updated = 'الآن'; }
    }
    editorId = null; say('تم حفظ بيانات الصنف كمسودة معاينة.'); render();
  });

  render();
})();
