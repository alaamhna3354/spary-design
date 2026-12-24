'use strict';

(() => {
  const app = document.querySelector('#supplier-catalog-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const requestedState = params.get('state');
  const normalizedState = requestedState === 'expired' ? 'review' : requestedState;
  let state = ['loading', 'empty', 'error', 'offline', 'review', 'unauthorized', 'permission'].includes(normalizedState) ? (normalizedState === 'permission' ? 'unauthorized' : normalizedState) : 'default';
  const isCustomerView = ['customer', 'shopper'].includes(params.get('as') || params.get('audience'));
  let query = params.get('q') || '';
  let filter = params.get('filter') || 'all';
  let sort = 'recent';
  let editorId = null;
  let editorTrigger = null;
  let editorNameOpen = false;
  let editorNameQuery = '';
  let editorNameId = '';
  let editorCondition = 'new';
  let editorOriginality = 'commercial';
  let catalogFilterOpen = false;
  const catalogFilterFields = [
    { key: 'category', label: 'الفئات', all: 'كل الفئات' },
    { key: 'brand', label: 'الماركة', all: 'كل الماركات' },
    { key: 'model', label: 'الموديل', all: 'كل الموديلات' },
    { key: 'years', label: 'سنوات الصنع', all: 'كل السنوات' },
    { key: 'manufacturer', label: 'الشركة المصنعة', all: 'كل الشركات' },
    { key: 'authenticity', label: 'الأصالة', all: 'كل الخيارات' },
    { key: 'condition', label: 'حالة القطعة', all: 'جديدة ومستعملة' },
    { key: 'origin', label: 'بلد المنشأ', all: 'كل البلدان' }
  ];
  const catalogFilterDefaults = Object.fromEntries(catalogFilterFields.map(field => [field.key, 'all']));
  let catalogAdvancedFilters = { ...catalogFilterDefaults };
  const catalogToastKey = 'spary-supplier-catalog-toast';
  const takeCatalogToast = () => {
    try {
      const message = sessionStorage.getItem(catalogToastKey) || '';
      if (message) sessionStorage.removeItem(catalogToastKey);
      return message;
    } catch { return ''; }
  };
  let toast = isCustomerView || state === 'unauthorized' ? '' : takeCatalogToast();
  let announcement = '';
  let toastTimer;
  if (toast) toastTimer = window.setTimeout(() => { toast = ''; app.querySelector('.supplier-catalog-toast')?.remove(); }, 3300);

  const latinizeDigits = value => String(value ?? '').replace(/[\u0660-\u0669]/g, digit => String(digit.charCodeAt(0) - 0x0660)).replace(/[\u06f0-\u06f9]/g, digit => String(digit.charCodeAt(0) - 0x06f0));
  const escText = value => latinizeDigits(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const digits = value => latinizeDigits(value);
  const money = value => Number(Number(value).toFixed(3)).toString();
  const previewQuery = params.get('scenario')==='active' ? '&scenario=active' : '';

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
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    cart: '<path d="M3 4h2l2.3 11.5h10.9L21 7H6.1M9 20.5h.01M18 20.5h.01"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
    store: '<path d="M4 10v10h16V10M3 5h18l-1 5H4L3 5ZM9 20v-6h6v6"/><path d="M4 10c0 1.3 1 2 2.2 2 1.2 0 2.1-.7 2.4-1.6.4.9 1.3 1.6 2.5 1.6s2.1-.7 2.5-1.6c.3.9 1.2 1.6 2.4 1.6 1.2 0 2.2-.7 2.2-2"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>'
    ,car: '<path d="m5 17 1.5-6h11L19 17M4 17h16v3H4zM7 20v1M17 20v1M7.5 14h.01M16.5 14h.01"/><path d="M8 11 9.5 7h5L16 11"/>'
  };
  const ico = (name, size = 20, className = '') => `<svg class="supplier-catalog-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;

  let products = supplierListings.catalog();
  const notice = supplierListings.notice();
  const findProduct = id => products.find(product => product.id === Number(id));
  const partName = product => product.name;
  const partInfo = product => ({
    id:product.id, n:product.nameId, brand:product.brand, oem:product.oem, cars:product.fit,
    mk:product.mk, md:product.md, manufacturer:product.manufacturer, origin:product.origin,
    cond:product.condition, auth:product.originality, war:product.warranty
  });
  const supplierPartTagInfo = product => {
    if (!product.nameId) return [];
    const part = partInfo(product);
    const rawCondition = String(product.condition || part.cond || '').toLowerCase();
    const condition = (rawCondition === 'used' || rawCondition === 'مستعملة') ? 'used' : 'new';
    const rawAuth = String(product.originality || (part.auth === 'agency' ? 'original' : part.auth) || '').toLowerCase();
    const auth = (rawAuth === 'agency' || rawAuth === 'وكالة') ? ['agency', 'وكالة', 'shield'] : (rawAuth === 'original' || rawAuth === 'أصلي') ? ['agency', 'أصلي', 'shield'] : ['commercial', 'trader', 'تجاري'].includes(rawAuth) ? ['trader', 'تجاري', 'store'] : (rawAuth === 'baladi' || rawAuth === 'local' || rawAuth === 'بلدي') ? ['baladi', 'بلدي', 'store'] : (rawAuth === 'aftermarket' || rawAuth === 'first' || rawAuth === 'nakhb' || rawAuth === 'نخب أول') ? (condition === 'used' ? ['baladi', 'بلدي', 'store'] : ['first', 'نخب أول', 'store']) : null;
    const tags = [{ kind: condition, label: condition === 'new' ? 'جديدة' : 'مستعملة', icon: condition === 'new' ? 'tag' : 'clock' }];
    if (auth) tags.push({ kind: auth[0], label: auth[1], icon: auth[2] });
    const warranty = product.warranty || product.war || part.war || '';
    if (warranty && warranty !== 'W_NONE' && warranty !== 'بلا كفالة' && warranty !== '—') tags.push({ kind: 'warranty', label: `كفالة ${warranty}`, icon: 'shield' });
    if (product.universal || /قطعة عامة|كل السيارات|معظم السيارات|\bعام\b/.test(String(part.cars || ''))) tags.push({ kind: 'universal', label: 'قطعة عامة', icon: 'car' });
    return tags;
  };
  const supplierPartTags = product => supplierPartTagInfo(product).map(tag => `<span class="supplier-catalog-product-tag supplier-catalog-product-tag--${tag.kind}">${ico(tag.icon, 11)}<span>${escText(tag.label)}</span></span>`).join('');
  const catalogManufacturerByBrand = {
    'Hyundai Mobis': 'Hyundai Mobis',
    Sangsin: 'Sangsin Brake',
    'Hi-Q': 'Hi-Q Products',
    Toyota: 'Toyota Motor Corporation',
    Depo: 'Depo Auto Parts',
    Mando: 'HL Mando',
    Koyorad: 'Koyorad',
    'Liqui Moly': 'Liqui Moly GmbH',
    'Bamboo Seat': 'Bamboo Seat',
    Hyundai: 'Hyundai Mobis',
    TYG: 'TYC Brother',
    KYB: 'KYB Corporation'
  };
  const catalogPartYears = part => String(part.cars || '').match(/\d{4}[–-]\d{4}/)?.[0] || (String(part.cars || '').includes('عام') ? 'عام' : '');
  const catalogPartModel = part => part.md || String(part.cars || '').match(/(?:هيونداي|تويوتا|كيا)\s+([^·\d]+)/)?.[1]?.trim() || (String(part.cars || '').includes('عام') ? 'عام' : '');
  const catalogPartManufacturer = (product, part) => product.customManufacturer || part.manufacturer || catalogManufacturerByBrand[part.brand] || part.brand || '';
  const catalogFixedFilterValues = { authenticity: ['أصلي', 'تجاري', 'نخب أول', 'بلدي'], condition: ['جديدة', 'مستعملة'] };
  const catalogFieldValue = (product, field) => {
    const part = partInfo(product);
    if (field === 'category') return product.category;
    if (field === 'brand') return part.brand;
    if (field === 'model') return catalogPartModel(part);
    if (field === 'years') return catalogPartYears(part);
    if (field === 'manufacturer') return catalogPartManufacturer(product, part);
    if (field === 'authenticity') return supplierPartTagInfo(product).find(tag => ['agency','trader','baladi','first'].includes(tag.kind))?.label || '';
    if (field === 'condition') return part.cond === 'used' ? 'مستعملة' : part.cond === 'new' ? 'جديدة' : part.cond || '';
    if (field === 'origin') return part.origin;
    return '';
  };
  const catalogVehicleRows = product => {
    const cars = !product.universal && product.editor?.fitments;
    if (cars?.length) return cars.map(car => ({model:car.md, years:car.years}));
    return [{model:catalogFieldValue(product,'model'), years:catalogFieldValue(product,'years')}];
  };
  const catalogValues = (product, field) => {
    if (field === 'model' || field === 'years') return catalogVehicleRows(product).map(car=>car[field]);
    if (field === 'category') return [product.category, ...(product.editor?.extraCategories || []).map(key=>listingIdentity.categories[key])];
    return [catalogFieldValue(product,field)];
  };
  const catalogFilterValues = field => catalogFixedFilterValues[field] || [...new Set(products.flatMap(product => catalogValues(product, field)).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'ar'));
  const catalogAdvancedCount = () => Object.values(catalogAdvancedFilters).filter(value => value !== 'all').length;
  const catalogAdvancedActive = () => catalogAdvancedCount() > 0;
  const catalogAdvancedMatches = product => {
    const {model,years,...rest} = catalogAdvancedFilters;
    // A model and a year must belong to the same fitment.
    return catalogVehicleRows(product).some(car => (model === 'all' || car.model === model) && (years === 'all' || car.years === years)) &&
      Object.entries(rest).every(([field,value]) => value === 'all' || catalogValues(product,field).includes(value));
  };
  const productStatus = product => product.status === 'draft' ? { label:product.sourceId ? 'مسودة تعديل' : 'مسودة', tone:'neutral' } : product.status === 'hidden' ? { label: 'مخفية', tone: 'neutral' } : { label: 'منشورة', tone: 'good' };
  const productEntryPrice = product => listingPricing.quote(product,product.min || 1).unit || Number(product.basePrice || 0);
  const isDiscounted = product => product.status !== 'draft' && product.priceLocked;
  const productNameId = product => product.nameId || '';
  const nameOem = nameId => {
    const oems = L.filter(part => part.n === nameId && part.oem).map(part => String(part.oem).trim()).filter(Boolean);
    return [...new Set(oems)][0] || '';
  };
  const nameIsUniversal = nameId => {
    const matches = L.filter(part => part.n === nameId);
    return Boolean(matches.length && matches.every(part => !part.mk));
  };
  const nameFitment = nameId => {
    const match = L.find(part => part.n === nameId && part.mk && part.md);
    return match ? { make: match.mk, model: match.md, years: match.cars?.match(/\d{4}–\d{4}/)?.[0] || '' } : null;
  };
  const nameMatches = (item, value) => {
    const oem = nameOem(item.id);
    return !value || norm([item.name, ...(item.alt || []), oem].join(' ')).includes(norm(value));
  };

  const header = () => `<header class="supplier-catalog-topbar supplier-surface-header">
    <button type="button" class="supplier-catalog-back supplier-surface-header__back" data-action="back" aria-label="العودة إلى مساحة المورد">${ico('arrowRight', 21)}</button>
    <div class="supplier-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span class="supplier-surface-header__brand--word">Spary</span>'}</div>
    <div class="supplier-surface-header__actions">${SparyBell.button('supplier',ico('bell', 19),'surface-top-action surface-top-action--accent surface-top-action--notification')}</div>
  </header>`;

  const catalogIntro = () => `<section class="supplier-catalog-intro">
    <div><h2>قطعك، <em>جاهزة للتجّار.</em></h2><p>أضف بيانات القطعة وسعرها الأساسي وحدّها الأدنى، ثم جهّز عروضها من صفحة العروض.</p></div><span class="supplier-catalog-intro__watermark" aria-hidden="true">${ico('box', 116)}</span>
    <button type="button" class="supplier-catalog-add" data-action="add">${ico('plus', 18)}أضف قطعة</button>
  </section>`;

  const privacyCallout = () => `<section class="supplier-catalog-privacy"><span class="supplier-catalog-privacy__icon">${ico('shield', 19)}</span><div><b>أسعارك للتجّار المقبولين فقط</b><small>قطعك وأسعار الجملة لا تظهر للزبائن.</small></div></section>`;

  const toolbar = () => {
    const count = filteredProducts().length;
    return `<section class="supplier-catalog-toolbar" aria-labelledby="catalog-list-title">
      <div class="supplier-catalog-toolbar__head"><h2 id="catalog-list-title">القطع <span class="supplier-catalog-total"><b>${digits(count)}</b><span>من ${digits(products.length)}</span></span></h2>${['default','review'].includes(state)?listingBulkUI.trigger('supplier'):''}</div>
      <div class="supplier-catalog-controls">${partSearch.field('supplier-catalog-search', query, ico('search', 18))}<button type="button" class="supplier-catalog-filter-button" data-action="filter-toggle" aria-haspopup="dialog" aria-expanded="${catalogFilterOpen}">${ico('filter', 17)}<span>الفلاتر</span>${catalogAdvancedCount() || filter !== 'all' ? `<small>${digits(catalogAdvancedCount() + (filter !== 'all' ? 1 : 0))}</small>` : ''}</button></div>
      <div class="supplier-catalog-filters" role="tablist" aria-label="فلترة الكتالوج">${[['all', 'الكل'], ['published', 'منشورة'], ['hidden', 'مخفية'], ['draft', 'المسودات'], ['discounted', 'عليها عرض']].map(([value, label]) => `<button type="button" role="tab" data-action="filter" data-value="${value}" aria-selected="${filter === value}">${label}<small>${digits(filterCount(value))}</small></button>`).join('')}</div>
    </section>`;
  };

  const filteredProducts = () => {
    const matches = partSearch.matcher(query);
    let list = products.filter(product => {
      if (filter === 'published' && product.status !== 'published') return false;
      if (filter === 'hidden' && product.status !== 'hidden') return false;
      if (filter === 'draft' && product.status !== 'draft') return false;
      if (filter === 'discounted' && !isDiscounted(product)) return false;
      if (!catalogAdvancedMatches(product)) return false;
      const part = partInfo(product);
      const fields = [partName(product), part.brand, part.cars, product.category, product.variant,
        ...(listingIdentity.byId(product.nameId)?.alt || [])];
      return [part.oem, product.sellerCode, product.supplierCode].some(code=>matches(code, fields));
    });
    if (sort === 'price') list = list.slice().sort((a, b) => productEntryPrice(a) - productEntryPrice(b));
    if (sort === 'discount') list = list.slice().sort((a, b) => Number(isDiscounted(b)) - Number(isDiscounted(a)));
    return list;
  };
  const filterCount = value => value === 'all' ? products.length : value === 'discounted' ? products.filter(isDiscounted).length : products.filter(product => product.status === value).length;

  const catalogFilterOptions = field => catalogFilterValues(field).map(value => `<option value="${escText(value)}"${catalogAdvancedFilters[field] === value ? ' selected' : ''}>${escText(value)}</option>`).join('');
  const catalogFilterMarkup = () => catalogFilterFields.map(field => `<label><span>${field.label}</span><select id="supplier-catalog-filter-${field.key}" data-catalog-filter="${field.key}" aria-label="${field.label}"><option value="all">${field.all}</option>${catalogFilterOptions(field.key)}</select></label>`).join('');
  const catalogFilterSheet = () => {
    if (!catalogFilterOpen) return '';
    return `<div class="supplier-catalog-filter-backdrop" data-action="filter-close"></div><section class="supplier-catalog-filter-sheet" role="dialog" aria-modal="true" aria-labelledby="supplier-catalog-filter-title"><div class="supplier-catalog-filter-sheet__handle"></div><header class="supplier-catalog-filter-sheet__head"><div><small>تضييق الكتالوج</small><h2 id="supplier-catalog-filter-title">فلاتر القطع</h2></div><button type="button" data-action="filter-close" aria-label="إغلاق الفلاتر">${ico('x', 19)}</button></header><p class="supplier-catalog-filter-sheet__copy">اختَر الحقول نفسها المتاحة في بيانات القطعة، واترك أي حقل على «الكل» حتى لا يؤثر على النتائج.</p><div class="supplier-catalog-filter-sheet__grid">${catalogFilterMarkup()}</div><div class="supplier-catalog-filter-sheet__summary" role="status">${catalogAdvancedCount() ? `مفعّل ${digits(catalogAdvancedCount())} فلاتر` : 'ما في فلاتر إضافية مفعّلة'}</div><div class="supplier-catalog-filter-sheet__actions"><button type="button" data-action="filter-reset">مسح الكل</button><button type="button" data-action="filter-apply">عرض النتائج${ico('check', 16)}</button></div></section>`;
  };

  function quantityRows(product,rows,bonus=false) {
    const heading = bonus ? 'البونص' : 'السعر';
    const list = data => `<ul class="sup-tiers" aria-label="${heading} حسب الكمية">${data.map(tier=>
      `<li><span>من ${digits(tier.min)} قطع</span>${bonus ? `<b>${digits(tier.qty)} مجانًا</b>` :
        `<b dir="ltr">${money(listingPricing.quote(product,tier.min).unit)} <small>د.أ / قطعة</small></b>`}</li>`).join('')}</ul>`;
    if (rows.length<=3) return `<span class="sup-pricing-label">${heading} حسب الكمية</span>${list(rows)}`;
    return `<details class="catalog-ladder">
      <summary><span>${heading} · ${digits(rows.length)} شريحة</span>
        <span class="catalog-ladder-action"><span>عرض الكل</span><span>طيّ الشرائح</span></span>
        <span class="catalog-first-tier">من ${digits(rows[0].min)} قطع <b>${bonus ? digits(rows[0].qty)+' مجانًا' :
          '<bdi dir="ltr">'+money(listingPricing.quote(product,rows[0].min).unit)+'</bdi> د.أ / قطعة'}</b></span>
      </summary>
      ${list(rows.slice(1))}
      <button type="button" data-action="fold-tiers">طيّ شرائح ${heading}</button>
    </details>`;
  }

  const productCard = product => {
    const duration = end => end ? 'ينتهي ' + end : 'لا ينتهي';
    const expiryLabel = product.pricingActive && product.bonusActive ?
      'عرض السعر ' + duration(product.pricingExpiry) + ' · البونص ' + duration(product.bonusExpiry) : duration(product.expiry);
    const part = partInfo(product), status = productStatus(product);
    const draft = product.status === 'draft';
    const action = draft ? 'متابعة المسودة' : 'تعديل';
    const sku = product.oem || product.sellerCode;
    const codeLabel = product.oem ? 'OEM' : 'رقم القطعة';
    const fitment = part.cars || 'التوافق غير محدّد';
    const priceRows = product.pricingActive && product.legacyPricing ? product.legacyTiers : product.catalogTiers || [];
    const hasTiers = priceRows.length>1;
    const offerLabel = product.pricingActive ? (product.discount ? 'خصم '+product.discount+'%' : 'عرض سعر') : product.bonusActive ? 'بونص' : '';
    const minimum = Number(product.min) > 0 ? `<b dir="ltr">${digits(product.min)} قطع</b>` : draft ? '<b>غير محدّد</b>' : '<b>لا يوجد حد أدنى</b>';
    const pricing = !product.basePrice && !hasTiers ? '<p class="supplier-catalog-no-discount">السعر غير محدّد</p>' : hasTiers
      ? quantityRows(product,priceRows)
      : `<div class="supplier-catalog-single-price"><span>سعر القطعة</span><b dir="ltr">${money(productEntryPrice(product))} <small>د.أ / قطعة</small></b></div>`;
    return `<article class="sup-card supplier-catalog-product-card${product.status === 'hidden' ? ' is-hidden' : ''}" data-product-id="${product.id}">
      <span class="sup-photo supplier-catalog-product-photo">${catalogMedia({src:product.imageSrc,illustration:product.illustration},product.name)}${offerLabel ? `<span class="sup-pct">${escText(offerLabel).replace(/\d+%/g, '<bdi dir="ltr">$&</bdi>')}</span>` : ''}</span>
      <div class="supplier-catalog-product-tags" aria-label="حالات القطعة">${supplierPartTags(product)}</div>
      <div class="supplier-catalog-product-body">
        <div class="supplier-catalog-product-topline"><span class="supplier-catalog-product-status supplier-catalog-product-status--${status.tone}">${ico(product.status === 'hidden' ? 'eyeOff' : 'check', 12)}${status.label}</span><span class="supplier-catalog-product-category">${escText(product.category)}</span></div>
        ${product.editor?.extraCategories?.length?`<span class="sup-fit">${escText(product.editor.extraCategories.map(key=>listingIdentity.categories[key]).filter(Boolean).join(' · '))}</span>`:''}
        <b class="sup-name">${escText(partName(product))}</b>
        <span class="sup-fit"><span class="sup-fit__vehicle">${escText(fitment).replace(/\d{4}(?:[–-]\d{4})?(?:،\s*\d{4}(?:[–-]\d{4})?)*/g, '<bdi dir="ltr">$&</bdi>')}</span>${sku ? `<span class="sup-oem" dir="ltr" aria-label="${codeLabel} ${escText(sku)}"><span class="sup-oem__label">${codeLabel}</span><b>${escText(sku)}</b></span>` : ''}</span>
        ${product.supplierCode ? `<span class="supplier-stock-code">رمز المورّد <bdi dir="ltr">${escText(product.supplierCode)}</bdi></span>` : ''}
        ${product.variant ? `<span class="supplier-stock-code">${escText(product.variant)}</span>` : ''}
        <div class="supplier-catalog-product-specs"><span>${ico('box', 14)}<span>الحد الأدنى</span>${minimum}</span><span class="supplier-catalog-product-stock${product.stock === 'كمية محدودة' ? ' is-low' : ''}">${ico(product.stock === 'كمية محدودة' ? 'clock' : 'check', 14)}${escText(draft ? 'غير منشورة' : product.status === 'hidden' ? 'مخفي عن التجار' : product.stock)}</span></div>
        ${product.pricingActive ? `<div class="supplier-catalog-single-price"><span>السعر الأساسي</span><b dir="ltr">${money(product.basePrice)} <small>د.أ / قطعة</small></b></div>` : ''}
        ${pricing}
        ${product.bonusActive ? quantityRows(product,product.bonus,true) : ''}
        ${!draft && !isDiscounted(product) ? '<span class="supplier-catalog-no-discount">بدون خصم أو عرض</span>' : ''}
        ${isDiscounted(product) ? `<span class="sup-ends">${ico('clock', 12)}${product.demoOffer?'مثال معاينة · ':''}${escText(expiryLabel)}</span>` : ''}
        <div class="supplier-catalog-product-footer"><span class="supplier-catalog-product-updated">${ico('clock', 13)} تحدّث ${escText(product.updated)}</span><div class="supplier-catalog-product-actions"><button type="button" class="supplier-catalog-product-action supplier-catalog-product-action--primary" data-action="edit" data-id="${product.id}" aria-label="${action} ${escText(partName(product))}">${ico('edit', 14)}${action}</button>${draft ? '' : `<button type="button" class="supplier-catalog-product-action ${product.status === 'hidden' ? 'is-quiet' : ''}" data-action="toggle" data-id="${product.id}">${ico(product.status === 'hidden' ? 'eye' : 'eyeOff', 14)}${product.status === 'hidden' ? 'إعادة نشر القطعة' : 'إخفاء القطعة'}</button>`}</div></div>
      </div>
    </article>`;
  };

  const catalogList = () => {
    const list = filteredProducts();
    if (!list.length && !query && products.length && filter !== 'all') return `<section class="supplier-catalog-empty" role="status"><span>${ico('filter', 30)}</span><h2>ما في قطع ضمن هذا الفلتر</h2><p>قطعك الأخرى موجودة. ارجع للكل لتشوف الكتالوج كامل.</p><button type="button" class="supplier-catalog-secondary" data-action="reset-filters">عرض كل القطع</button></section>`;
    if (!list.length) return `<section class="supplier-catalog-empty" role="status"><span>${ico('search', 30)}</span><h2>${query ? 'ما لقينا قطعة مطابقة' : 'لسّه ما نشرت قطع'}</h2><p>${query ? 'جرّب اسم القطعة أو رقم OEM مختلف، أو وسّع الفلتر.' : 'أضف أول قطعة ببياناتها الأساسية حتى يبدأ التجّار المقبولون بالطلب، ثم جهّز عروضها لاحقًا.'}</p>${query ? `<button type="button" class="supplier-catalog-secondary" data-action="clear-search">مسح البحث</button>` : `<button type="button" class="supplier-catalog-primary" data-action="add">${ico('plus', 17)} أضف أول قطعة</button>`}</section>`;
    return `<div class="supplier-product-list" aria-live="polite">${list.map(productCard).join('')}</div>`;
  };

  const supplierNamePicker = nameId => {
    const selected = NAMES.find(name => name.id === nameId);
    const selectedOem = selected ? (editorId !== 'new' ? partInfo(findProduct(editorId)).oem : nameOem(selected.id)) : '';
    const selectedMeta = selected ? [nameIsUniversal(selected.id) ? 'قطعة عامة' : 'توافق سيارة', selectedOem ? `OEM ${selectedOem}` : ''].filter(Boolean).join(' · ') : 'ابحث بالاسم أو رقم OEM';
    const matches = NAMES.filter(item => nameMatches(item, editorNameQuery));
    const options = matches.length ? matches.map(item => {
      const oem = nameOem(item.id);
      const meta = [nameIsUniversal(item.id) ? 'قطعة عامة' : 'توافق سيارة', oem ? `OEM ${oem}` : ''].filter(Boolean).join(' · ');
      return `<button type="button" class="merchant-editor-name-option${item.id === nameId ? ' is-selected' : ''}" role="option" aria-selected="${item.id === nameId}" data-action="supplier-name-select" data-value="${escText(item.id)}"><span class="merchant-editor-name-option__thumb"><img src="${img(item.img || 'tag', 'tile', 32)}" alt=""></span><span class="merchant-editor-name-option__copy"><b>${escText(item.name)}</b><small>${escText(meta)}</small></span>${item.id === nameId ? `<span class="merchant-editor-name-option__check">${ico('check', 16)}</span>` : ''}</button>`;
    }).join('') : '<div class="merchant-editor-name-empty">جرّب اسمًا أقرب أو رقم OEM.</div>';
    return `<div class="merchant-editor-name-picker${editorNameOpen ? ' is-open' : ''}"><input type="hidden" name="nameId" value="${escText(nameId)}"><button type="button" class="merchant-editor-combobox" data-action="supplier-name-toggle" aria-haspopup="listbox" aria-expanded="${editorNameOpen}" aria-label="اسم القطعة أو رقم OEM من القائمة"><span class="merchant-editor-combobox__icon">${selected ? `<img src="${img(selected.img || 'tag', 'tile', 31)}" alt="">` : ico('tag', 18)}</span><span class="merchant-editor-combobox__copy"><b>${escText(selected?.name || 'اختَر اسم القطعة')}</b><small>${escText(selectedMeta)}</small></span><span class="merchant-editor-combobox__chevron">${ico('chevron', 16)}</span></button>${editorNameOpen ? `<div class="merchant-editor-name-menu" role="dialog" aria-label="اختيار اسم القطعة"><label class="merchant-editor-name-search">${ico('search', 17)}<span class="sr-only">ابحث عن اسم القطعة أو رقم OEM</span><input id="supplier-editor-name-search" type="search" value="${escText(editorNameQuery)}" placeholder="اكتب اسم القطعة أو رقم OEM" autocomplete="off" aria-label="ابحث عن اسم القطعة أو رقم OEM"><button type="button" class="merchant-editor-name-search__clear" data-action="supplier-name-clear" aria-label="مسح البحث"${editorNameQuery ? '' : ' disabled'}>${ico('plus', 15, 'is-close')}</button></label><div class="merchant-editor-name-menu__meta"><span>${digits(matches.length)} أسماء متاحة</span><small>الرقم المرتبط يظهر تلقائيًا</small></div><div class="merchant-editor-name-options" role="listbox" aria-label="أسماء القطع">${options}</div></div>` : ''}</div>`;
  };

  const editor = () => {
    // The catalog no longer owns the editor surface; add/edit always navigates to edit.html.
    return '';
    if (editorId === null) return '';
    const product = editorId === 'new' ? { id: 'new', min: 0, tiers: [], basePrice: '', category: 'جديد', warranty: '', description: '' } : findProduct(editorId);
    if (!product) return '';
    const source = editorId === 'new' ? null : partInfo(product);
    const nameId = editorNameId || productNameId(product);
    const part = partInfo(product);
    const selectedName = NAMES.find(item => item.id === nameId);
    const fitment = nameFitment(nameId);
    const universal = nameIsUniversal(nameId) || !fitment;
    const make = MAKES.find(item => item.id === (source?.mk || fitment?.make));
    const model = make?.models?.find(item => item.id === (source?.md || fitment?.model));
    const fitmentLabel = universal ? 'يناسب معظم السيارات' : [make?.name, model?.name, source?.cars?.match(/\d{4}–\d{4}/)?.[0] || fitment?.years].filter(Boolean).join(' · ');
    const basePrice = product.basePrice ?? product.tiers?.[0]?.[1] ?? '';
    const rows = [0, 1, 2].map(index => product.tiers?.[index] || ['', '']);
    const hasTiers = Boolean(product.tiers?.length);
    const expiry = String(product.expiry || '').replace(/^ينتهي\s*/, '');
    const warranty = product.warranty || product.war || '';
    return `<div class="supplier-editor-backdrop" data-action="close-editor"></div><section class="supplier-editor merchant-editor-active" role="dialog" aria-modal="true" aria-labelledby="supplier-editor-title"><div class="supplier-editor__handle" aria-hidden="true"></div><header class="merchant-editor-header supplier-editor-merchant-header"><button class="merchant-editor-header__back" type="button" data-action="close-editor" aria-label="رجوع">${ico('arrowRight', 19)}</button><div class="merchant-editor-header__title"><span>كتالوج المورد</span><h1 id="supplier-editor-title">${editorId === 'new' ? 'إضافة قطعة' : 'تعديل قطعة'}</h1></div><span class="merchant-editor-header__status">${editorId === 'new' ? 'مسودة محلية' : 'تعديل محفوظ'}</span></header><main class="merchant-part-editor-page supplier-merchant-editor-page"><section class="merchant-editor-hero"><div><span class="merchant-editor-eyebrow">SUPPLIER PART</span><h2>${editorId === 'new' ? 'أضف القطعة،' : 'حدّث القطعة،'} <em>وخلي عرضك واضحًا.</em></h2><p>اختر اسمًا رسميًا من الكتالوج، ثم حدّد السعر وشروط الجملة التي يراها التاجر المقبول.</p></div><span class="merchant-editor-hero-mark">${ico(editorId === 'new' ? 'plus' : 'edit', 22)}</span></section><form id="supplier-product-form" class="merchant-editor-form" novalidate>
      <section class="merchant-editor-card" aria-labelledby="supplier-basic-title"><div class="merchant-editor-section-head"><div><span class="merchant-editor-eyebrow">الخطوة 1</span><h2 id="supplier-basic-title">عرّف القطعة باسم واضح.</h2></div><span class="merchant-editor-section-count">أساسي</span></div><div class="merchant-editor-field merchant-editor-name-field"><span class="merchant-editor-field__label">اسم القطعة أو رقم OEM<i>مطلوب</i></span>${supplierNamePicker(nameId)}<small class="merchant-editor-field__hint">اختيار الاسم يربط رقم OEM والتوافق تلقائيًا؛ لا نطلب إدخال الرقم مرة ثانية.</small></div><div class="merchant-editor-segment-field"><span class="merchant-editor-field__label">حالة القطعة<i>مطلوب</i></span><div class="merchant-editor-segment" role="radiogroup" aria-label="حالة القطعة"><button type="button" role="radio" aria-checked="${editorCondition === 'new'}" class="${editorCondition === 'new' ? 'is-selected' : ''}" data-editor-choice="condition" data-value="new">جديدة</button><button type="button" role="radio" aria-checked="${editorCondition === 'used'}" class="${editorCondition === 'used' ? 'is-selected' : ''}" data-editor-choice="condition" data-value="used">مستعملة</button></div></div><div class="merchant-editor-segment-field"><span class="merchant-editor-field__label">الأصالة</span><div class="merchant-editor-segment" role="radiogroup" aria-label="أصالة القطعة"><button type="button" role="radio" aria-checked="${editorOriginality === 'original'}" class="${editorOriginality === 'original' ? 'is-selected' : ''}" data-editor-choice="originality" data-value="original">أصلي</button><button type="button" role="radio" aria-checked="${editorOriginality === 'commercial'}" class="${editorOriginality === 'commercial' ? 'is-selected' : ''}" data-editor-choice="originality" data-value="commercial">تجاري</button><button type="button" role="radio" aria-checked="${editorOriginality === 'aftermarket'}" class="${editorOriginality === 'aftermarket' ? 'is-selected' : ''}" data-editor-choice="originality" data-value="aftermarket">بديل</button></div></div></section>
      <section class="merchant-editor-card" aria-labelledby="supplier-fitment-title"><div class="merchant-editor-section-head"><div><span class="merchant-editor-eyebrow">من الكتالوج</span><h2 id="supplier-fitment-title">وين بتركب القطعة؟</h2></div><span class="merchant-editor-section-count">تلقائي</span></div><div class="merchant-editor-fitment-preview"><span class="merchant-editor-fitment-icon">${ico('car', 19)}</span><div><b>${escText(selectedName?.name || 'اختَر الاسم أولًا')}</b><small>${escText(fitmentLabel || 'سيظهر التوافق بعد اختيار الاسم')}</small></div><span class="merchant-editor-fitment-type merchant-editor-fitment-type--${universal ? 'universal' : 'specific'}">${universal ? 'قطعة عامة' : 'توافق سيارة'}</span></div><p class="merchant-editor-helper-box">التوافق ورقم OEM يأتيان من الاسم الرسمي في كتالوج Spary، حتى يبقى العرض موحّدًا عند التاجر.</p></section>
      <section class="merchant-editor-card" aria-labelledby="supplier-pricing-title"><div class="merchant-editor-section-head"><div><span class="merchant-editor-eyebrow">الخطوة 2</span><h2 id="supplier-pricing-title">جهّز سعر الجملة.</h2></div><span class="merchant-editor-section-count">للتاجر</span></div><div class="merchant-editor-field-grid merchant-editor-field-grid--price"><label class="merchant-editor-field is-required"><span class="merchant-editor-field__label">السعر الأساسي<i>مطلوب</i></span><div class="merchant-editor-input-with-suffix"><input name="basePrice" type="number" min="0" step="0.01" inputmode="decimal" value="${escText(basePrice)}" placeholder="0.00" dir="ltr" required><span>د.أ</span></div><small class="merchant-editor-field__hint">يُستخدم عندما لا تضيف شرائح جملة.</small></label><label class="merchant-editor-field"><span class="merchant-editor-field__label">الحد الأدنى للطلب</span><div class="merchant-editor-input-with-suffix"><input name="min" type="number" min="0" step="1" inputmode="numeric" value="${product.min || ''}" placeholder="بدون حد أدنى" dir="ltr"><span>قطع</span></div><small class="merchant-editor-field__hint">اتركه فارغًا إذا لا يوجد حد أدنى.</small></label></div><div class="supplier-editor-wholesale"><div class="merchant-editor-section-head"><div><h3>شرائح سعر الجملة</h3><small>اختيارية؛ السعر يطبّق على كل قطعة عند بلوغ الكمية.</small></div><span class="supplier-editor-optional">اختياري</span></div>${rows.map(([quantity, price], index) => `<div class="supplier-editor-tier merchant-editor-tier-row"><label class="merchant-editor-field"><span class="merchant-editor-field__label">من كمية</span><input name="tierQty${index}" type="number" min="1" step="1" inputmode="numeric" value="${escText(quantity)}" placeholder="مثال 10" dir="ltr"><small class="merchant-editor-field__hint">قطع</small></label><label class="merchant-editor-field"><span class="merchant-editor-field__label">السعر لكل قطعة</span><div class="merchant-editor-input-with-suffix"><input name="tierPrice${index}" type="number" min="0" step="0.01" inputmode="decimal" value="${escText(price)}" placeholder="0.00" dir="ltr"><span>د.أ</span></div></label></div>`).join('')}</div><label class="merchant-editor-field supplier-editor-duration" id="supplier-editor-duration"${hasTiers ? '' : ' hidden'}><span class="merchant-editor-field__label">مدة عرض الجملة<i>مطلوب عند إضافة الشرائح</i></span><input name="discountUntil" value="${escText(expiry)}" placeholder="مثال: 30 تشرين الثاني"><small class="merchant-editor-field__hint">شرائح الجملة هي العرض بحد ذاته؛ لا حاجة لخيار «إظهار ضمن الخصومات».</small></label><div class="merchant-editor-trust-note">${ico('shield', 17)}<span><b>تسعير واضح = طلبات أقل إلغاءً.</b><small>يمكن نشر القطعة بسعر أساسي فقط، أو إضافة شرائح جملة مع مدة عرض واضحة.</small></span></div></section>
      <section class="merchant-editor-card" aria-labelledby="supplier-details-title"><div class="merchant-editor-section-head"><div><span class="merchant-editor-eyebrow">اختياري</span><h2 id="supplier-details-title">أكمل التفاصيل المفيدة.</h2></div><span class="merchant-editor-section-count">للمراجعة</span></div><div class="merchant-editor-field-grid"><label class="merchant-editor-field"><span class="merchant-editor-field__label">الكفالة</span><input name="warranty" value="${escText(warranty)}" placeholder="مثال: أسبوعان"><small class="merchant-editor-field__hint">تظهر للتاجر كما تكتبها.</small></label><label class="merchant-editor-field"><span class="merchant-editor-field__label">الماركة</span><input name="brand" value="${escText(part.brand || '')}" placeholder="تأتي من بيانات القطعة" readonly><small class="merchant-editor-field__hint">مرتبطة بالقطعة المختارة.</small></label></div><label class="merchant-editor-field"><span class="merchant-editor-field__label">وصف القطعة</span><textarea name="description" maxlength="240" placeholder="مثال: قطعة جديدة، علبة مغلقة، ومناسبة للتوافق المحدد.">${escText(product.description || '')}</textarea><small class="merchant-editor-field__hint">اكتب ما يحتاجه التاجر قبل إضافة القطعة للسلة.</small></label></section>
      <p class="supplier-editor-error" id="supplier-editor-error" role="alert" hidden></p><footer class="merchant-editor-actions"><div><span>${editorId === 'new' ? 'مسودة محلية' : 'آخر تعديل محفوظ محليًا'}</span><small>يمكنك الرجوع بدون فقدان البيانات.</small></div><div class="merchant-editor-actions__buttons"><button type="button" class="merchant-editor-secondary" data-action="close-editor">إلغاء</button><button type="submit" class="merchant-editor-primary" data-action="save">${editorId === 'new' ? 'حفظ ونشر القطعة' : 'حفظ التعديلات'}${ico('chevron', 15)}</button></div></footer>
    </form></main></section>`;
  };

  const runtime = data => `<main class="supplier-catalog-runtime supplier-catalog-runtime--${data.tone}" role="${data.tone === 'error' ? 'alert' : 'status'}"><span class="supplier-catalog-runtime__icon">${ico(data.icon, 30)}</span><h2>${data.title}</h2><p>${data.copy}</p><small>${data.meta}</small><div class="supplier-catalog-runtime__actions"><button type="button" class="supplier-catalog-primary" data-action="${data.action}">${ico(data.action === 'back' ? 'arrowRight' : data.action === 'shop' ? 'cart' : 'check', 17)}${data.primary}</button>${data.secondary === false ? '' : `<button type="button" class="supplier-catalog-secondary" data-action="${data.secondaryAction || 'back'}">${data.secondary || 'العودة لمساحة المورد'}</button>`}</div></main>`;
  const customerGuard = () => runtime({ tone: 'permission', icon: 'shield', title: 'كتالوج المورد للتجّار المقبولين فقط', copy: 'أنت في تجربة الزبون، لذلك لا نعرض قطع المورد أو أسعار الجملة هنا.', meta: 'بدّل إلى دور المورد المقبول لإدارة الكتالوج والأسعار.', primary: 'أتسوّق لنفسي', action: 'shop', secondary: 'العودة إلى حسابي', secondaryAction: 'account' });
  const loading = () => `<main class="supplier-catalog-skeleton" aria-label="جارٍ تحميل كتالوج المورد" aria-busy="true"><div class="supplier-catalog-skeleton__top"><i></i><i></i></div><i class="supplier-catalog-skeleton__search"></i><div class="supplier-catalog-skeleton__chips"><i></i><i></i><i></i></div>${[1, 2, 3].map(() => `<div class="supplier-catalog-skeleton__card"><i></i><span><b></b><small></small><em></em></span></div>`).join('')}<p>عم نحمّل آخر حالة للقطع والأسعار…</p></main>`;
  const empty = () => `<section class="supplier-catalog-runtime supplier-catalog-runtime--empty"><span class="supplier-catalog-runtime__icon">${ico('box', 30)}</span><h2>ابدأ كتالوجك من أول قطعة.</h2><p>أضف السعر الأساسي والحد الأدنى إن وجد؛ بعدها يراها التجّار المقبولون فقط، وتضيف عروضها من صفحة العروض.</p><small>القيم الحالية في المعاينة تجريبية.</small><div class="supplier-catalog-runtime__actions"><button type="button" class="supplier-catalog-primary" data-action="add">${ico('plus', 17)}أضف أول قطعة</button><button type="button" class="supplier-catalog-secondary" data-action="back">العودة لمساحة المورد</button></div></section>`;
  const topActions = () => `<div class="supplier-catalog-top-actions"><button type="button" class="supplier-catalog-add" data-action="add">${ico('plus', 17)} أضف قطعة</button><span class="supplier-catalog-data-note">بيانات تجريبية</span></div>`;
  const dockIcon = (name, size = 22, className = '') => ico(name, size, `supplier-icon ${className}`.trim());
  const dock = () => `<nav class="dock supplier-dock" aria-label="تنقل المورد"><button class="nav-item" type="button" data-action="catalog" aria-current="page">${dockIcon('box')}<span class="nav-label">الكتالوج</span></button><button class="nav-item" type="button" data-action="offers">${dockIcon('tag')}<span class="nav-label">العروض</span></button><button class="nav-item nav-home" type="button" data-action="home"><span class="home-disc">${dockIcon('store', 40)}</span><span class="nav-label">المورّد</span></button><button class="nav-item" type="button" data-action="orders">${dockIcon('clipboard')}<span class="nav-label">الطلبات</span></button><button class="nav-item" type="button" data-action="account">${dockIcon('user')}<span class="nav-label">حسابي</span></button></nav>`;

  function render() {
    const scrollTop = app.querySelector('.supplier-catalog-scroll')?.scrollTop || 0;
    const active = document.activeElement;
    const focusId = app.contains(active) ? active.id : '';
    const focusAction = app.contains(active) ? active.dataset?.action : '';
    const focusProduct = active?.dataset?.id;
    const focusValue = active?.dataset?.value;
    const selection = active?.id === 'supplier-catalog-search' ? [active.selectionStart, active.selectionEnd] : null;
    const editorWasOpen = Boolean(app.querySelector('.supplier-editor'));
    const filterWasOpen = Boolean(app.querySelector('.supplier-catalog-filter-sheet'));
    const filterScroll = app.querySelector('.supplier-catalog-filters')?.scrollLeft || 0;
    const protectedView = isCustomerView || state === 'unauthorized';
    const runtimeData = {
      error: { tone: 'error', icon: 'alert', title: 'تعذّر تحميل الكتالوج', copy: 'صار عطل مؤقت أثناء جلب قطعك. ما غيّرنا أي سعر أو حالة محليًا.', meta: 'جرّب مرة ثانية وسيعود المصدر المعتمد لتحديث البيانات.', primary: 'إعادة المحاولة', action: 'retry' },
      offline: { tone: 'warm', icon: 'wifi', title: 'أنت دون اتصال', copy: 'نعرض آخر نسخة محفوظة للقراءة فقط؛ لا نؤكد تعديلًا أو سعرًا دون اتصال.', meta: 'تحقق من الشبكة ثم أعد المحاولة.', primary: 'إعادة المحاولة', action: 'retry' },
      unauthorized: { tone: 'error', icon: 'shield', title: 'كتالوج المورد للتاجر المقبول فقط', copy: 'لا يمكن عرض القطع أو أسعار الجملة لهذا الحساب. الوصول الحقيقي يُحسم على الخادم.', meta: 'ارجع لحسابك أو بدّل إلى دور مقبول.', primary: 'العودة لحسابي', action: 'account' }
    };
    let body = '';
    if (isCustomerView) body = customerGuard();
    else if (state === 'loading') body = loading();
    else if (state === 'empty') body = `<main class="supplier-catalog-main">${catalogIntro()}${privacyCallout()}${empty()}</main>`;
    else if (state === 'offline') body = `<main class="supplier-catalog-main">${runtime(runtimeData.offline)}${toolbar()}<div class="supplier-catalog-results">${catalogList()}</div></main>`;
    else if (runtimeData[state]) body = runtime(runtimeData[state]);
    else body = `<main class="supplier-catalog-main">${state === 'review' ? `<aside class="supplier-catalog-notice supplier-catalog-notice--review">${ico('tag', 17)}<span><b>مراجعة العروض:</b> افتح صفحة العروض للتأكد من شرائح الكمية والأسعار والمدة والبونص قبل استقبال الطلبات.</span></aside>` : ''}${catalogIntro()}${privacyCallout()}${toolbar()}<div class="supplier-catalog-results">${catalogList()}</div></main>`;
    app.innerHTML = `<div class="supplier-catalog-shell${protectedView ? ' is-protected' : ''}"><div class="supplier-catalog-scroll" ${editorId !== null || catalogFilterOpen ? 'inert' : ''}>${protectedView ? body : `${header()}${notice ? `<p role="alert" class="supplier-catalog-no-discount">${escText(notice)}</p>` : ''}${body}`}</div>${protectedView ? '' : dock()}${catalogFilterSheet()}${editor()}${toast ? `<div class="supplier-catalog-toast" role="status">${ico(toast.startsWith('تعذّر') ? 'alert' : 'check', 16)}${escText(toast)}</div>` : ''}<p class="supplier-catalog-sr-only" aria-live="polite">${escText(announcement)}</p></div>`;
    app.querySelector('.supplier-catalog-scroll').scrollTop = scrollTop;
    const filterStrip = app.querySelector('.supplier-catalog-filters');
    if (filterStrip) filterStrip.scrollLeft = filterScroll;
    const navigation = app.querySelector('.supplier-dock');
    if (navigation) navigation.inert = editorId !== null || catalogFilterOpen;
    if (catalogFilterOpen && !filterWasOpen) {
      app.querySelector('.supplier-catalog-filter-sheet [data-action="filter-close"]')?.focus({ preventScroll: true });
    } else if (editorId !== null && !editorWasOpen) {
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
  const route = path => window.location.assign(SparyRoleContext.link(path));
  const openEditorPage = (mode, id = '') => {
    const context = {
      id, query, filter, sort, advanced: catalogAdvancedFilters,
      top: app.querySelector('.supplier-catalog-scroll').scrollTop,
      left: app.querySelector('.supplier-catalog-filters')?.scrollLeft || 0
    };
    history.replaceState({ ...history.state, catalogReturn:context }, '');
    try { sessionStorage.setItem('spary-supplier-catalog-return',JSON.stringify(context)); } catch {}
    route(`./edit.html?mode=${mode}${id ? `&id=${encodeURIComponent(id)}` : ''}&from=catalog${previewQuery}`);
  };
  window.addEventListener('pageshow', event => {
    if (event.persisted) { products = supplierListings.catalog(); render(); }
    const result = Number(params.get('saved'));
    let saved = history.state?.catalogReturn;
    if (result && !saved && !isCustomerView && state === 'default') {
      try { saved = JSON.parse(sessionStorage.getItem('spary-supplier-catalog-return')); } catch {}
      saved = { ...saved, id:String(result), query:saved?.query || '', filter:saved?.filter || 'all', sort:saved?.sort || 'recent' };
      params.delete('saved');
      const url = new URL(location.href);
      url.searchParams.delete('saved');
      history.replaceState(history.state,'',url);
    }
    try { sessionStorage.removeItem('spary-supplier-catalog-return'); } catch {}
    if (!saved) return;
    const { catalogReturn, ...remaining } = history.state || {};
    history.replaceState(remaining, '');
    query = saved.query;
    filter = saved.filter;
    sort = saved.sort;
    catalogAdvancedFilters = { ...catalogFilterDefaults, ...saved.advanced };
    if (result) {
      const matches = () => filteredProducts().some(row=>row.id === result);
      if (!matches()) filter = 'all';
      if (!matches()) catalogAdvancedFilters = {...catalogFilterDefaults};
      if (!matches()) query = '';
    }
    render();
    document.fonts.ready.then(() => {
      app.querySelector('.supplier-catalog-scroll').scrollTop = saved.top;
      const strip = app.querySelector('.supplier-catalog-filters');
      if (strip) strip.scrollLeft = saved.left;
      const button = app.querySelector(`button[data-action="edit"][data-id="${CSS.escape(saved.id)}"]`);
      const target = button || strip?.querySelector('[aria-selected="true"]');
      if (result) button?.closest('[data-product-id]')?.scrollIntoView({block:'center',behavior:'instant'});
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    });
  });
  const refreshList = () => {
    // Keep the search field and filter controls mounted while results change.
    const results = app.querySelector('.supplier-catalog-results');
    if (!results) { render(); return; }
    results.innerHTML = catalogList();
    app.querySelector('.supplier-catalog-total b').textContent = digits(filteredProducts().length);
    const search = app.querySelector('#supplier-catalog-search');
    if (search.value !== query) {
      search.value = query;
      partSearch.syncDirection(search);
    }
    const sortSelect = app.querySelector('#supplier-catalog-sort');
    if (sortSelect) sortSelect.value = sort;
    app.querySelectorAll('[data-action="filter"]').forEach(button => {
      button.setAttribute('aria-selected', String(button.dataset.value === filter));
      button.querySelector('small').textContent = digits(filterCount(button.dataset.value));
    });
  };

  app.addEventListener('keydown', event => {
    const activeSheet = catalogFilterOpen ? '.supplier-catalog-filter-sheet' : editorId !== null ? '.supplier-editor' : '';
    if (!activeSheet) return;
    if (event.key === 'Escape') {
      if (catalogFilterOpen) catalogFilterOpen = false;
      else editorId = null;
      render();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = [...app.querySelectorAll(`${activeSheet} button, ${activeSheet} input, ${activeSheet} select, ${activeSheet} textarea`)].filter(node => !node.disabled && !node.hidden);
    const first = controls[0], last = controls[controls.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  app.addEventListener('input', event => {
    if (event.target.id === 'supplier-catalog-search') { query = event.target.value; refreshList(); return; }
    if (event.target.id === 'supplier-editor-name-search') { editorNameQuery = event.target.value; render(); requestAnimationFrame(() => document.querySelector('#supplier-editor-name-search')?.focus({ preventScroll: true })); return; }
    if (editorId !== null && /^tier(?:Qty|Price)\d+$/.test(event.target.name || '')) {
      const duration = app.querySelector('#supplier-editor-duration');
      if (duration) duration.hidden = [...app.querySelectorAll('input[name^="tierQty"], input[name^="tierPrice"]')].some(input => String(input.value).trim() !== '') === false;
    }
  });
  app.addEventListener('change', event => {
    if (event.target.dataset.catalogFilter) {
      catalogAdvancedFilters[event.target.dataset.catalogFilter] = event.target.value || 'all';
      render();
      return;
    }
    if (event.target.id === 'supplier-catalog-sort') { sort = event.target.value; refreshList(); }
  });
  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action],[data-editor-choice]');
    if (!button) return;
    const action = button.dataset.action;
    if ((state === 'offline' || !navigator.onLine) && ['toggle','edit','add'].includes(action)) {
      say('الكتالوج للقراءة فقط دون اتصال.'); return;
    }
    if (action === 'fold-tiers') {
      const group=button.closest('details');
      group.open=false;
      group.querySelector('summary').focus({preventScroll:true});
      group.scrollIntoView({block:'center',behavior:'instant'});
      return;
    }
    if (action === 'filter') {
      filter = button.dataset.value;
      refreshList();
      button.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
      return;
    }
    if (action === 'reset-filters') { filter = 'all'; query = ''; sort = 'recent'; catalogAdvancedFilters = { ...catalogFilterDefaults }; refreshList(); app.querySelector('[data-action="filter"][data-value="all"]')?.focus({ preventScroll: true }); return; }
    if (action === 'clear-search') { query = ''; refreshList(); return; }
    if (action === 'filter-toggle') { catalogFilterOpen = true; render(); return; }
    if (action === 'filter-close' || action === 'filter-apply') { catalogFilterOpen = false; render(); return; }
    if (action === 'filter-reset') { filter = 'all'; query = ''; sort = 'recent'; catalogAdvancedFilters = { ...catalogFilterDefaults }; catalogFilterOpen = false; render(); return; }
    if (action === 'back' || action === 'home') { route('../SUP-02-supplier-space/index.html'); return; }
    if (action === 'account') { route('../SH-05-account/index.html?state=logged&from=supplier-catalog'); return; }
    if (action === 'shop') { route('../../index.html#as=customer'); return; }
    if (action === 'retry') { state = 'loading'; announcement = 'جارٍ إعادة تحميل الكتالوج'; render(); window.setTimeout(() => { state = 'default'; announcement = 'تم تحديث الكتالوج'; render(); }, 700); return; }
    if (action === 'orders') { route(`../SUP-04-supplier-orders/index.html?${new URLSearchParams([...params].filter(([key])=>['persona','role','mode','supplier','scenario','account','embedded','as','audience'].includes(key) || key==='state' && ['guest','permission','unauthorized','denied','locked','suspended','pending','offline'].includes(params.get(key))))}&from=supplier-catalog`); return; }
    if (action === 'offers') { route('../SUP-06-supplier-offers/index.html?from=supplier-catalog'+previewQuery); return; }
    if (action === 'discounts') { filter = 'discounted'; sort = 'discount'; query = ''; refreshList(); say('عرضنا القطع التي عليها عرض.'); app.querySelector('.supplier-catalog-toolbar')?.scrollIntoView({ block: 'start' }); return; }
    if (action === 'catalog') { say('أنت في كتالوج المورد الآن.'); return; }
    if (action === 'close-editor') { route('./index.html?state=default'); return; }
    if (action === 'add') { openEditorPage('add'); return; }
    if (action === 'edit') { openEditorPage('edit', button.dataset.id); return; }
    if (action === 'supplier-name-toggle') { editorNameOpen = !editorNameOpen; if (!editorNameOpen) editorNameQuery = ''; render(); if (editorNameOpen) requestAnimationFrame(() => document.querySelector('#supplier-editor-name-search')?.focus({ preventScroll: true })); return; }
    if (action === 'supplier-name-clear') { editorNameQuery = ''; render(); requestAnimationFrame(() => document.querySelector('#supplier-editor-name-search')?.focus({ preventScroll: true })); return; }
    if (action === 'supplier-name-select') { editorNameId = button.dataset.value || ''; editorNameOpen = false; editorNameQuery = ''; render(); return; }
    if (button.dataset.editorChoice) { if (button.dataset.editorChoice === 'condition') editorCondition = button.dataset.value; if (button.dataset.editorChoice === 'originality') editorOriginality = button.dataset.value; render(); return; }
    if (action === 'toggle') {
      const product = findProduct(button.dataset.id); if (!product) return;
      try { supplierListings.toggle(product); products = supplierListings.catalog(); }
      catch (error) { say(error.message); return; }
      say(findProduct(product.id).status === 'hidden' ? 'أُخفيت القطعة عن التجّار. بقيت في الكتالوج والطلبات السابقة.' : 'أُعيد نشر القطعة نفسها للتجّار المؤهلين.');
      const toggle = app.querySelector(`button[data-action="toggle"][data-id="${CSS.escape(button.dataset.id)}"]`);
      const target = toggle || app.querySelector('.supplier-catalog-filters [aria-selected="true"]');
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      return;
    }
  });
  app.addEventListener('submit', event => {
    if (event.target.id !== 'supplier-product-form') return;
    event.preventDefault();
    const data = new FormData(event.target);
    const tierRows = [0, 1, 2].map(index => ({ quantity: String(data.get(`tierQty${index}`) || '').trim(), price: String(data.get(`tierPrice${index}`) || '').trim() }));
    const tiers = tierRows.filter(row => row.quantity || row.price).map(row => [Number(row.quantity), Number(row.price)]);
    const nameId = String(data.get('nameId') || editorNameId || '').trim();
    const selectedName = NAMES.find(item => item.id === nameId);
    const name = selectedName?.name || '';
    const basePrice = Number(data.get('basePrice')) || 0;
    const minimum = Number(data.get('min')) || 0;
    const discountUntil = String(data.get('discountUntil') || '').trim();
    let validation = '';
    if (!selectedName) validation = 'اختَر اسم القطعة من القائمة حتى نربط رقم OEM والتوافق تلقائيًا.';
    else if (basePrice <= 0) validation = 'أدخل سعرًا أساسيًا أكبر من صفر.';
    else if (tierRows.some(row => Boolean(row.quantity) !== Boolean(row.price))) validation = 'أكمل كمية وسعر الشريحة أو اتركها فارغة.';
    else if (tiers.some(([quantity, price]) => quantity < 1 || price <= 0)) validation = 'أدخل كمية وسعرًا صحيحين لكل شريحة.';
    else if (minimum > 0 && tiers.length && tiers[0][0] < minimum) validation = 'أول شريحة سعر يجب أن تبدأ من الحد الأدنى أو أكثر.';
    else if (tiers.some((tier, index) => index > 0 && tier[0] <= tiers[index - 1][0])) validation = 'رتّب كميات الشرائح تصاعديًا، بدون تكرار.';
    else if (tiers.length && !discountUntil) validation = 'حدّد مدة عرض الجملة بعد إضافة الشرائح.';
    if (validation) {
      const error = event.target.querySelector('#supplier-editor-error');
      if (error) { error.textContent = validation; error.hidden = false; }
      (selectedName ? event.target.querySelector('input[name="basePrice"]') : event.target.querySelector('.merchant-editor-combobox'))?.focus();
      return;
    }
    const reference = L.find(part => part.n === nameId);
    const savedProduct = { nameId, condition: editorCondition, originality: editorOriginality, min: minimum, tiers, basePrice, expiry: tiers.length ? `ينتهي ${discountUntil}` : '', discount: tiers.length ? 'عرض جملة' : '', customName: name, customBrand: reference?.brand || '', customOem: nameOem(nameId), customCars: reference?.cars || (nameIsUniversal(nameId) ? 'قطعة عامة لكل السيارات' : ''), warranty: String(data.get('warranty') || '').trim(), description: String(data.get('description') || '').trim(), updated: 'الآن' };
    if (editorId === 'new') {
      const id = Math.max(...products.map(product => product.id)) + 1;
      products.unshift({ id, status: 'published', category: 'جديد', stock: 'متوفر', ...savedProduct });
    } else {
      const product = findProduct(editorId); if (product) Object.assign(product, savedProduct);
    }
    editorId = null; editorNameOpen = false; editorNameQuery = ''; editorNameId = ''; say('تم حفظ بيانات القطعة كمسودة معاينة.'); render();
  });

  listingBulkUI.register('supplier',{
    allowed:()=>!isCustomerView && ['default','review'].includes(state),
    ids:()=>filteredProducts().map(p=>p.id),
    scope:()=>[query,app.querySelector('.supplier-catalog-filters [aria-selected=true]')?.firstChild.textContent,
      catalogAdvancedCount()?`فلاتر إضافية · ${catalogAdvancedCount()}`:''].filter(Boolean).join(' · '),
    refresh:()=>{
      const left=app.querySelector('.supplier-catalog-filters')?.scrollLeft || 0;
      products=supplierListings.catalog();
      render();
      const strip=app.querySelector('.supplier-catalog-filters');
      if(strip)strip.scrollLeft=left;
    }
  });
  render();
})();
