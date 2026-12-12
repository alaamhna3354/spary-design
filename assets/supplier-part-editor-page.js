'use strict';

(() => {
  const app = document.querySelector('#supplier-part-editor-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') === 'edit' ? 'edit' : 'add';
  const requestedId = Number(params.get('id'));
  const catalogStorageKey = 'spary-supplier-catalog-products';
  const catalogToastKey = 'spary-supplier-catalog-toast';

  const latinizeDigits = value => String(value ?? '')
    .replace(/[\u0660-\u0669]/g, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, digit => String(digit.charCodeAt(0) - 0x06f0));
  const escText = value => latinizeDigits(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const digits = value => latinizeDigits(value);
  const money = value => Number(value || 0).toFixed(2).replace(/\.00$/, '');

  const iconPaths = {
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.3 4.3"/>',
    chevron: '<path d="m15 5-7 7 7 7"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/>',
    tag: '<path d="M20 13.5 13.5 20 4 10.5V4h6.5L20 13.5Z"/><circle cx="8" cy="8" r="1"/>',
    car: '<path d="m5 17 1.5-6h11L19 17M4 17h16v3H4zM7 20v1M17 20v1M7.5 14h.01M16.5 14h.01"/><path d="M8 11 9.5 7h5L16 11"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
    alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 10v6M12 7h.01"/>'
  };
  const ico = (name, size = 20, className = '') => `<svg class="supplier-catalog-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;

  const sourceProducts = [
    { id: 1, status: 'published', category: 'فرامل', min: 10, tiers: [[10, 18.2], [50, 16.8], [100, 15.5]], discount: 'خصم 8%', expiry: 'ينتهي 30 تشرين الثاني', stock: 'متوفر', updated: 'اليوم، 09:42' },
    { id: 4, status: 'published', category: 'فرامل', min: 6, tiers: [[6, 26], [24, 24.5], [60, 22.8]], discount: '', expiry: '', stock: 'متوفر', updated: 'أمس، 16:20' },
    { id: 6, status: 'published', category: 'هايبرد', min: 2, tiers: [[2, 338], [6, 325], [12, 309]], discount: 'خصم 5%', expiry: 'ينتهي 15 كانون الأول', stock: 'كمية محدودة', updated: 'قبل يومين' },
    { id: 11, status: 'hidden', category: 'تبريد', min: 4, tiers: [[4, 42], [20, 39], [50, 36.5]], discount: '', expiry: '', stock: 'مخفي عن التجار', updated: 'قبل 3 أيام' },
    { id: 14, status: 'published', category: 'فلاتر', min: 25, tiers: [[25, 2.7], [100, 2.35], [250, 2.1]], discount: '', expiry: '', stock: 'متوفر', updated: 'قبل 5 أيام' },
    { id: 19, status: 'published', category: 'زيوت', min: 12, tiers: [[12, 15.4], [48, 14.1], [120, 12.9]], discount: 'خصم 10%', expiry: 'ينتهي 25 تشرين الثاني', stock: 'متوفر', updated: 'قبل أسبوع' },
    { id: 22, status: 'published', category: 'إكسسوارات', min: 0, tiers: [], basePrice: 12.5, discount: '', expiry: '', stock: 'متوفر', updated: 'قبل 4 أيام', customName: 'غطاء مقعد عام', customBrand: 'Bamboo Seat', customOem: 'BS-01', customCars: 'قطعة عامة لكل السيارات' }
  ];
  const readStoredProducts = () => {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(catalogStorageKey) || 'null');
      return Array.isArray(parsed) ? parsed : null;
    } catch { return null; }
  };
  const products = (readStoredProducts() || sourceProducts).map(item => ({ ...item, tiers: Array.isArray(item.tiers) ? item.tiers.map(tier => [...tier]) : [] }));
  const findProduct = id => products.find(product => product.id === Number(id));
  const sourcePart = product => {
    if (typeof L === 'undefined') return null;
    return L.find(part => product && part.id === product.id) || L.find(part => product?.nameId && part.n === product.nameId) || null;
  };
  const nameOem = nameId => {
    if (typeof L === 'undefined') return '';
    const oems = L.filter(part => part.n === nameId && part.oem).map(part => String(part.oem).trim()).filter(Boolean);
    return [...new Set(oems)][0] || '';
  };
  const nameIsUniversal = nameId => {
    if (typeof L === 'undefined') return false;
    const matches = L.filter(part => part.n === nameId);
    return Boolean(matches.length && matches.every(part => !part.mk));
  };
  const nameFitment = nameId => {
    if (typeof L === 'undefined') return null;
    const match = L.find(part => part.n === nameId && part.mk && part.md);
    return match ? { make: match.mk, model: match.md, years: match.cars?.match(/\d{4}[–-]\d{4}/)?.[0] || '' } : null;
  };
  const nameMatches = (item, value) => {
    const oem = nameOem(item.id);
    return !value || norm([item.name, ...(item.alt || []), oem].join(' ')).includes(norm(value));
  };
  const partInfo = product => {
    const part = sourcePart(product) || { brand: '', cars: '', origin: '', n: product?.nameId || '' };
    return { ...part, brand: product?.customBrand || part.brand || '', oem: product?.customOem || part.oem || nameOem(product?.nameId), cars: product?.customCars || part.cars || '' };
  };
  const productPhoto = product => {
    const part = partInfo(product);
    if (part.pic) return `../../assets/${part.pic}`;
    const name = NAMES.find(item => item.id === (product?.nameId || part.n));
    return img(name?.img || 'tag', part.bg || 'tile', Number(product?.id) || 1);
  };
  const selectedProduct = mode === 'edit' ? findProduct(requestedId) : null;
  const initialNameId = selectedProduct?.nameId || sourcePart(selectedProduct)?.n || '';
  const initialPart = sourcePart(selectedProduct || { nameId: initialNameId });
  const initialFitment = nameFitment(initialNameId);
  const ORIGINS = ['الأردن','كوريا','اليابان','تايوان','الصين','ألمانيا','الإمارات','تركيا','الولايات المتحدة'];
  const YEARS = ['كل السنوات','2010–2013','2011–2015','2014–2016','2017–2020','2021–2024'];
  const WARRANTIES = ['يومان','3 أيام','أسبوع','أسبوعين'];
  const MANUFACTURERS = ['Mobis','Mando','Bosch','Denso','Valeo','Mahle','NGK','Gates','HQ'];
  const draft = {
    id: selectedProduct?.id || 'new',
    nameId: initialNameId,
    condition: selectedProduct?.condition || 'new',
    originality: selectedProduct?.originality || 'commercial',
    mk: initialPart?.mk || initialFitment?.make || '',
    md: initialPart?.md || initialFitment?.model || '',
    years: initialPart?.cars?.match(/\d{4}[–-]\d{4}/)?.[0] || initialFitment?.years || '',
    manufacturer: selectedProduct?.manufacturer || selectedProduct?.company || initialPart?.manufacturer || initialPart?.company || '',
    origin: initialPart?.origin || '',
    universal: Boolean(initialNameId && (nameIsUniversal(initialNameId) || (!initialPart?.mk && !initialFitment))),
    min: selectedProduct && Number(selectedProduct.min) > 0 ? String(selectedProduct.min) : '',
    basePrice: selectedProduct ? String(selectedProduct.basePrice ?? selectedProduct.tiers?.[0]?.[1] ?? '') : '',
    warranty: selectedProduct?.warranty || selectedProduct?.war || '',
    description: selectedProduct?.description || '',
    photos: selectedProduct ? [productPhoto(selectedProduct)] : [],
    video: selectedProduct?.video || ''
  };
  let nameOpen = false;
  let nameQuery = '';
  let feedback = '';
  let error = '';
  let activeTab = 'details';

  const selectedName = () => NAMES.find(item => item.id === draft.nameId);
  const makeName = id => MAKES.find(item => item.id === id)?.name || '';
  const modelName = (makeId, modelId) => MAKES.find(item => item.id === makeId)?.models?.find(item => item.id === modelId)?.name || '';
  const selectedFitment = () => {
    const universal = nameIsUniversal(draft.nameId) || draft.universal;
    return { universal, label: universal ? 'قطعة عامة لكل السيارات' : [makeName(draft.mk), modelName(draft.mk, draft.md), draft.years].filter(Boolean).join(' · ') || 'اختَر الماركة والموديل والسنوات' };
  };

  const header = () => `<header class="merchant-editor-header merchant-surface-header supplier-editor-merchant-header"><button class="merchant-editor-header__back merchant-surface-header__back" type="button" data-action="back" aria-label="العودة إلى الكتالوج">${ico('arrowRight', 21)}</button><div class="merchant-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span class="supplier-surface-header__brand--word">Spary</span>'}</div><div class="merchant-surface-header__actions"><button type="button" class="surface-top-action surface-top-action--notification" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${ico('bell', 19)}<span class="cart-badge notification-badge">3</span></button></div></header>`;

  const namePicker = () => {
    const selected = selectedName();
    const selectedOem = selected ? nameOem(selected.id) : '';
    const selectedMeta = selected ? [nameIsUniversal(selected.id) ? 'قطعة عامة' : 'توافق سيارة', selectedOem ? `OEM ${selectedOem}` : ''].filter(Boolean).join(' · ') : 'ابحث بالاسم أو رقم OEM';
    const matches = NAMES.filter(item => nameMatches(item, nameQuery));
    const options = matches.length ? matches.map(item => {
      const oem = nameOem(item.id);
      const meta = [nameIsUniversal(item.id) ? 'قطعة عامة' : 'توافق سيارة', oem ? `OEM ${oem}` : ''].filter(Boolean).join(' · ');
      return `<button type="button" class="merchant-editor-name-option${item.id === draft.nameId ? ' is-selected' : ''}" role="option" aria-selected="${item.id === draft.nameId}" data-action="name-select" data-value="${escText(item.id)}"><span class="merchant-editor-name-option__thumb"><img src="${img(item.img || 'tag', 'tile', 32)}" alt=""></span><span class="merchant-editor-name-option__copy"><b>${escText(item.name)}</b><small>${escText(meta)}</small></span>${item.id === draft.nameId ? `<span class="merchant-editor-name-option__check">${ico('check', 16)}</span>` : ''}</button>`;
    }).join('') : '<div class="merchant-editor-name-empty">جرّب اسمًا أقرب أو رقم OEM.</div>';
    return `<div class="merchant-editor-name-picker${nameOpen ? ' is-open' : ''}"><input type="hidden" name="nameId" value="${escText(draft.nameId)}"><button type="button" class="merchant-editor-combobox" data-action="name-toggle" aria-haspopup="listbox" aria-expanded="${nameOpen}" aria-label="اختيار اسم القطعة أو رقم OEM"><span class="merchant-editor-combobox__icon">${selected ? `<img src="${img(selected.img || 'tag', 'tile', 31)}" alt="">` : ico('tag', 18)}</span><span class="merchant-editor-combobox__copy"><b>${escText(selected?.name || 'اختَر اسم القطعة')}</b><small>${escText(selectedMeta)}</small></span><span class="merchant-editor-combobox__chevron">${ico('chevron', 16)}</span></button>${nameOpen ? `<div class="merchant-editor-name-menu" role="dialog" aria-label="اختيار اسم القطعة"><label class="merchant-editor-name-search">${ico('search', 17)}<span class="sr-only">ابحث عن اسم القطعة أو رقم OEM</span><input id="supplier-editor-name-search" type="search" value="${escText(nameQuery)}" placeholder="اكتب اسم القطعة أو رقم OEM" autocomplete="off" aria-label="ابحث عن اسم القطعة أو رقم OEM"><button type="button" class="merchant-editor-name-search__clear" data-action="name-clear" aria-label="مسح البحث"${nameQuery ? '' : ' disabled'}>${ico('plus', 15, 'is-close')}</button></label><div class="merchant-editor-name-menu__meta"><span>${digits(matches.length)} أسماء متاحة</span><small>رقم OEM والتوافق يظهران تلقائيًا</small></div><div class="merchant-editor-name-options" role="listbox" aria-label="أسماء القطع">${options}</div></div>` : ''}</div>`;
  };

  const field = (label, input, hint = '', required = false) => `<label class="merchant-editor-field${required ? ' is-required' : ''}"><span class="merchant-editor-field__label">${label}${required ? '<i>مطلوب</i>' : ''}</span>${input}${hint ? `<small class="merchant-editor-field__hint">${hint}</small>` : ''}</label>`;
  const segment = (label, key, values) => `<div class="merchant-editor-segment-field"><span class="merchant-editor-field__label">${label}${key === 'condition' ? '<i>مطلوب</i>' : ''}</span><div class="merchant-editor-segment" role="radiogroup" aria-label="${label}">${values.map(([value, text]) => `<button type="button" role="radio" aria-checked="${draft[key] === value}" class="${draft[key] === value ? 'is-selected' : ''}" data-choice="${key}" data-value="${value}">${text}</button>`).join('')}</div></div>`;
  const photoBlock = () => {
    const primary = draft.photos[0];
    return `<section class="merchant-editor-media" aria-labelledby="supplier-media-title"><div class="merchant-editor-section-head"><div><h2 id="supplier-media-title">أضف صورة واضحة للقطعة.</h2></div><span class="merchant-editor-section-count">${draft.photos.length ? `${digits(draft.photos.length)} / 5` : 'اختياري الآن'}</span></div><div class="merchant-editor-photo-grid"><button class="merchant-editor-photo merchant-editor-photo--primary${primary ? ' has-photo' : ''}" type="button" data-action="add-photo" aria-label="إضافة صورة للقطعة">${primary ? `<img src="${primary}" alt=""><i>${ico('edit', 13)}</i>` : `<span>${ico('upload', 24)}</span><b>أضف صورة</b><small>صورة حقيقية للقطعة أفضل</small>`}</button>${[1, 2, 3, 4].map(index => `<button class="merchant-editor-photo merchant-editor-photo--slot" type="button" data-action="add-photo" aria-label="إضافة صورة إضافية">${draft.photos[index] ? `<img src="${draft.photos[index]}" alt="">` : ico('plus', 19)}</button>`).join('')}</div><p class="merchant-editor-media-note">حتى 5 صور. لا تستخدم صورة كتالوج للقطعة المستعملة؛ صوّر القطعة نفسها.</p></section>`;
  };

  const basicBlock = () => `<section class="merchant-editor-card" aria-labelledby="supplier-basic-title"><div class="merchant-editor-section-head"><div><h2 id="supplier-basic-title">عرّف القطعة باسم واضح.</h2></div><span class="merchant-editor-section-count">أساسي</span></div><div class="merchant-editor-field merchant-editor-name-field"><span class="merchant-editor-field__label">اسم القطعة أو رقم OEM<i>مطلوب</i></span>${namePicker()}<small class="merchant-editor-field__hint">ابحث بالاسم أو رقم OEM؛ الرقم المرتبط يظهر تلقائيًا ولا يحتاج إدخالًا منفصلًا.</small></div>${segment('حالة القطعة', 'condition', [['new', 'جديدة'], ['used', 'مستعملة']])}${segment('الأصالة', 'originality', [['original', 'أصلي'], ['commercial', 'تجاري'], ['aftermarket', draft.condition === 'used' ? 'بلدي' : 'نخب أول']])}</section>`;
  const fitmentBlock = () => {
    const fitment = selectedFitment();
    const name = selectedName();
    const makeOptions = MAKES.map(make => `<option value="${escText(make.id)}"${draft.mk === make.id ? ' selected' : ''}>${escText(make.name)}</option>`).join('');
    const modelOptions = (MAKES.find(make => make.id === draft.mk)?.models || []).map(model => `<option value="${escText(model.id)}"${draft.md === model.id ? ' selected' : ''}>${escText(model.name)}</option>`).join('');
    const select = (name, value, options, placeholder, disabled = false) => `<select name="${name}" data-field="${name}"${disabled ? ' disabled' : ''}><option value="">${placeholder}</option>${options}</select>`;
    const originOptions = ORIGINS.map(origin => `<option value="${escText(origin)}"${draft.origin === origin ? ' selected' : ''}>${escText(origin)}</option>`).join('');
    const yearOptions = YEARS.map(year => `<option value="${escText(year)}"${draft.years === year ? ' selected' : ''}>${escText(year)}</option>`).join('');
    const manufacturerOptions = [...new Set([draft.manufacturer, ...MANUFACTURERS].filter(Boolean))].map(item => `<option value="${escText(item)}"${draft.manufacturer === item ? ' selected' : ''}>${escText(item)}</option>`).join('');
    const manufacturerInput = select('manufacturer', draft.manufacturer, manufacturerOptions, 'اختياري — اختَر الشركة المصنعة');
    const fitmentFields = fitment.universal ? `<p class="merchant-editor-helper-box">هذه القطعة مصنّفة عامة تلقائيًا من الكتالوج، لذلك لا نطلب ماركة أو موديل أو سنوات. وضّح المقاس أو طريقة التركيب في الوصف.</p><div class="merchant-editor-field-grid merchant-editor-field-grid--fitment">${field('بلد المنشأ', select('origin', draft.origin, originOptions, 'اختَر الدولة'), 'اختيار من القائمة.', true)}${field('الشركة المصنعة', manufacturerInput, 'اختياري — اخترها إذا كانت مكتوبة على القطعة أو العلبة.')}</div>` : `<div class="merchant-editor-field-grid merchant-editor-field-grid--fitment">${field('الماركة', select('mk', draft.mk, makeOptions, 'اختَر الماركة'), 'اختيار من القائمة.', true)}${field('الموديل', select('md', draft.md, modelOptions, draft.mk ? 'اختَر الموديل' : 'اختَر الماركة أولًا', !draft.mk), 'اختيار من القائمة.', true)}</div><div class="merchant-editor-field-grid merchant-editor-field-grid--fitment">${field('سنوات الصنع', select('years', draft.years, yearOptions, 'اختَر السنوات'), 'يمكن توسيعها لاحقًا من التعديل.', true)}${field('بلد المنشأ', select('origin', draft.origin, originOptions, 'اختَر الدولة'), 'اختيار من القائمة.', true)}</div><div class="merchant-editor-field-grid merchant-editor-field-grid--manufacturer">${field('الشركة المصنعة', manufacturerInput, 'اختياري — اخترها إذا كانت مكتوبة على القطعة أو العلبة.')}</div>`;
    return `<section class="merchant-editor-card" aria-labelledby="supplier-fitment-title"><div class="merchant-editor-section-head"><div><h2 id="supplier-fitment-title">وين بتركب القطعة؟</h2></div><span class="merchant-editor-section-count">${fitment.universal ? 'عامّة' : 'توافق محدد'}</span></div><div class="merchant-editor-fitment-preview"><span class="merchant-editor-fitment-icon">${ico('car', 19)}</span><div><b>${escText(name?.name || 'اختَر الاسم أولًا')}</b><small>${escText(fitment.label)}</small></div><span class="merchant-editor-fitment-type merchant-editor-fitment-type--${fitment.universal ? 'universal' : 'specific'}">${fitment.universal ? 'قطعة عامة' : 'توافق سيارة'}</span></div>${fitmentFields}</section>`;
  };
  const priceInput = (name, value, placeholder, suffix) => `<div class="merchant-editor-input-with-suffix"><input name="${name}" type="number" min="0" step="0.01" inputmode="decimal" value="${escText(value)}" placeholder="${placeholder}" dir="ltr"><span>${suffix}</span></div>`;
  const quantityInput = (name, value, placeholder, suffix) => `<div class="merchant-editor-input-with-suffix"><input name="${name}" type="number" min="0" step="1" inputmode="numeric" value="${escText(value)}" placeholder="${placeholder}" dir="ltr"><span>${suffix}</span></div>`;
  const videoBlock = () => {
    const hasVideo = Boolean(draft.video);
    return `<section class="merchant-editor-card merchant-editor-video-card" aria-labelledby="supplier-video-title"><div class="merchant-editor-section-head"><div><h2 id="supplier-video-title">أضف فيديو عند الحاجة.</h2></div><span class="merchant-editor-section-count">اختياري</span></div><button type="button" class="merchant-editor-video-picker${hasVideo ? ' has-video' : ''}" data-action="add-video" aria-label="${hasVideo ? 'تعديل فيديو القطعة' : 'إضافة فيديو للقطعة'}"><span class="merchant-editor-video-picker__icon">${ico(hasVideo ? 'check' : 'upload', 20)}</span><span><b>${hasVideo ? 'فيديو جاهز للمعاينة' : 'أضف فيديو قصير'}</b><small>${hasVideo ? 'في التطبيق يمكنك استبداله من جهازك.' : 'لقطة توضّح حالة القطعة أو طريقة تركيبها.'}</small></span><span class="merchant-editor-video-picker__chevron">${ico('chevron', 15)}</span></button><p class="merchant-editor-media-note">الفيديو اختياري، ولا يحلّ محل صور القطعة الأساسية.</p></section>`;
  };
  const mediaBlock = () => photoBlock() + videoBlock();
  const pricingBlock = () => `<section class="merchant-editor-card" aria-labelledby="supplier-pricing-title"><div class="merchant-editor-section-head"><div><h2 id="supplier-pricing-title">خلّي السعر وشروط الطلب واضحة.</h2></div><span class="merchant-editor-section-count">أساسي</span></div><div class="merchant-editor-field-grid merchant-editor-field-grid--price">${field('السعر الأساسي', priceInput('basePrice', draft.basePrice, '0.00', 'د.أ'), 'السعر المرجعي قبل أي شرائح أو بونص.', true)}${field('الحد الأدنى للطلب', quantityInput('min', draft.min, 'بدون حد أدنى', 'قطع'), 'اتركه فارغًا إذا لا يوجد حد أدنى.')}</div>${field('الكفالة', `<select name="warranty"><option value="">اختَر عند توفرها</option>${WARRANTIES.map(item => `<option value="${escText(item)}"${draft.warranty === item ? ' selected' : ''}>${escText(item)}</option>`).join('')}</select>`, 'اختياري — اخترها فقط إذا كانت متاحة عند التسليم.') }<div class="merchant-editor-helper-box">تُدار شرائح سعر الجملة والعروض من صفحة «العروض» بعد نشر القطعة، حتى تبقى بيانات القطعة منفصلة عن عروضها.</div><div class="merchant-editor-trust-note">${ico('shield', 17)}<span><b>قطعة واضحة أولًا.</b><small>أضف السعر الأساسي هنا، ثم اختر القطعة من صفحة العروض لإضافة شرائح السعر أو البونص.</small></span></div></section>`;
  const detailsBlock = () => `<section class="merchant-editor-card merchant-editor-description-card" aria-labelledby="supplier-details-title"><div class="merchant-editor-section-head"><div><h2 id="supplier-details-title">أضف التفاصيل التي يحتاجها التاجر.</h2></div><span class="merchant-editor-section-count">آخر خطوة</span></div>${field('وصف القطعة', `<textarea id="supplier-editor-description" name="description" maxlength="240" placeholder="مثال: قطعة جديدة، علبة مغلقة، ومناسبة للتوافق المحدد.">${escText(draft.description)}</textarea><span class="merchant-editor-character-count" id="supplier-editor-description-count">${String(draft.description || '').length} / 240</span>`, 'اكتب ما يحتاجه التاجر قبل إضافة القطعة للسلة.', true) }</section>`;
  const tabs = () => {
    const items = [['details','تفاصيل القطعة'],['media','الصور والفيديو'],['pricing','السعر والكفالة']];
    return `<div class="merchant-editor-tabs" role="tablist" aria-label="أقسام بيانات القطعة">${items.map(([value, label]) => `<button type="button" role="tab" class="merchant-editor-tab${activeTab === value ? ' is-active' : ''}" aria-selected="${activeTab === value}" aria-controls="supplier-editor-panel-${value}" data-action="tab" data-value="${value}">${label}</button>`).join('')}</div>`;
  };
  const tabPanel = () => {
    if (activeTab === 'media') return `<section id="supplier-editor-panel-media" class="merchant-editor-tab-panel" role="tabpanel" aria-label="الصور والفيديو">${mediaBlock()}</section>`;
    if (activeTab === 'pricing') return `<section id="supplier-editor-panel-pricing" class="merchant-editor-tab-panel" role="tabpanel" aria-label="السعر والكفالة">${pricingBlock()}</section>`;
    return `<section id="supplier-editor-panel-details" class="merchant-editor-tab-panel" role="tabpanel" aria-label="تفاصيل القطعة">${basicBlock()}${fitmentBlock()}${detailsBlock()}</section>`;
  };
  const feedbackMarkup = () => feedback ? `<div class="merchant-editor-feedback merchant-editor-feedback--good" role="status">${ico('check', 18)}<span>${escText(feedback)}</span></div>` : '';
  const errorMarkup = () => error ? `<div class="supplier-editor-error" role="alert">${ico('alert', 17)}<span>${escText(error)}</span></div>` : '';

  const render = () => {
    app.innerHTML = `<div class="supplier-part-editor-shell merchant-editor-active">${header()}<main class="merchant-part-editor-page supplier-merchant-editor-page"><section class="merchant-editor-hero"><div><h2>${mode === 'edit' ? 'حدّث القطعة،' : 'أضف القطعة،'} <em>وخليها جاهزة.</em></h2><p>${mode === 'edit' ? 'راجع بيانات القطعة وعدّل ما تغيّر عندك.' : 'كمّل بياناتها مرة واحدة، ونحافظ على نفس الاسم والتوافق عند التاجر.'}</p></div><span class="merchant-editor-hero-mark">${ico(mode === 'edit' ? 'edit' : 'plus', 22)}</span></section>${feedbackMarkup()}${errorMarkup()}<form id="supplier-product-form" class="merchant-editor-form" novalidate>${tabs()}${tabPanel()}<footer class="merchant-editor-actions"><div><span>${mode === 'edit' ? 'آخر تعديل محفوظ محليًا' : 'مسودة محلية'}</span><small>يمكنك الرجوع إلى الكتالوج دون فقدان البيانات.</small></div><div class="merchant-editor-actions__buttons"><button type="button" class="merchant-editor-secondary" data-action="back">العودة إلى الكتالوج</button><button type="submit" class="merchant-editor-primary">${mode === 'edit' ? 'حفظ التعديلات' : 'حفظ القطعة'}${ico('chevron', 15)}</button></div></footer></form></main></div>`;
  };

  const readForm = () => {
    const form = app.querySelector('#supplier-product-form');
    if (!form) return;
    draft.basePrice = form.elements.basePrice?.value || '';
    draft.min = form.elements.min?.value || '';
    draft.mk = form.elements.mk ? form.elements.mk.value : draft.mk;
    draft.md = form.elements.md ? form.elements.md.value : draft.md;
    draft.years = form.elements.years ? form.elements.years.value : draft.years;
    draft.origin = form.elements.origin ? form.elements.origin.value : draft.origin;
    draft.manufacturer = form.elements.manufacturer?.value || draft.manufacturer;
    draft.warranty = form.elements.warranty?.value || '';
    draft.description = form.elements.description?.value || '';
  };
  const validate = () => {
    readForm();
    if (!selectedName()) return 'اختَر اسم القطعة من القائمة حتى نربط رقم OEM والتوافق تلقائيًا.';
    if (!draft.origin || (!selectedFitment().universal && (!draft.mk || !draft.md || !draft.years))) return 'أكمل الماركة والموديل وسنوات الصنع وبلد المنشأ.';
    if (Number(draft.basePrice) <= 0) return 'أدخل سعرًا أساسيًا أكبر من صفر.';
    if (!draft.description || draft.description.trim().length < 12) return 'أضف وصفًا مختصرًا لا يقل عن 12 حرفًا.';
    return '';
  };
  const save = () => {
    const name = selectedName();
    const reference = typeof L !== 'undefined' ? L.find(part => part.n === draft.nameId) : null;
    const current = selectedProduct || {};
    const fitment = selectedFitment();
    const savedProduct = {
      id: current.id || Math.max(0, ...products.map(product => Number(product.id) || 0)) + 1,
      status: current.status || 'published',
      category: current.category || 'جديد',
      stock: current.stock || 'متوفر',
      nameId: draft.nameId,
      condition: draft.condition,
      originality: draft.originality,
      min: Number(draft.min) || 0,
      tiers: Array.isArray(current.tiers) ? current.tiers : [],
      basePrice: Number(draft.basePrice) || 0,
      expiry: current.expiry || '',
      discount: current.discount || '',
      customName: name.name,
      customBrand: reference?.brand || current.customBrand || '',
      manufacturer: String(draft.manufacturer || '').trim(),
      customOem: nameOem(draft.nameId),
      customCars: fitment.universal ? 'قطعة عامة لكل السيارات' : [makeName(draft.mk), modelName(draft.mk, draft.md), draft.years].filter(Boolean).join(' · '),
      photos: draft.photos,
      video: Boolean(draft.video),
      warranty: String(draft.warranty || '').trim(),
      description: String(draft.description || '').trim(),
      updated: 'الآن'
    };
    const next = mode === 'edit' ? products.map(product => product.id === savedProduct.id ? savedProduct : product) : [savedProduct, ...products];
    try {
      sessionStorage.setItem(catalogStorageKey, JSON.stringify(next));
      sessionStorage.setItem(catalogToastKey, mode === 'edit' ? 'تم حفظ تعديلات القطعة في الكتالوج.' : 'تمت إضافة القطعة إلى كتالوج المورد.');
    } catch {}
    window.location.assign(new URL('./index.html?state=default&from=editor', location.href).toString());
  };
  const goBack = () => {
    if (params.get('from') === 'catalog' && window.history.length > 1) window.history.back();
    else window.location.assign(new URL('./index.html?state=default', location.href).toString());
  };

  app.addEventListener('input', event => {
    const target = event.target;
    if (target.id === 'supplier-editor-name-search') {
      nameQuery = target.value;
      const menu = app.querySelector('.merchant-editor-name-options');
      const matches = NAMES.filter(item => nameMatches(item, nameQuery));
      if (menu) menu.innerHTML = matches.length ? matches.map(item => {
        const oem = nameOem(item.id), meta = [nameIsUniversal(item.id) ? 'قطعة عامة' : 'توافق سيارة', oem ? `OEM ${oem}` : ''].filter(Boolean).join(' · ');
        return `<button type="button" class="merchant-editor-name-option${item.id === draft.nameId ? ' is-selected' : ''}" role="option" aria-selected="${item.id === draft.nameId}" data-action="name-select" data-value="${escText(item.id)}"><span class="merchant-editor-name-option__thumb"><img src="${img(item.img || 'tag', 'tile', 32)}" alt=""></span><span class="merchant-editor-name-option__copy"><b>${escText(item.name)}</b><small>${escText(meta)}</small></span>${item.id === draft.nameId ? `<span class="merchant-editor-name-option__check">${ico('check', 16)}</span>` : ''}</button>`;
      }).join('') : '<div class="merchant-editor-name-empty">جرّب اسمًا أقرب أو رقم OEM.</div>';
      const meta = app.querySelector('.merchant-editor-name-menu__meta span');
      if (meta) meta.textContent = `${digits(matches.length)} أسماء متاحة`;
      return;
    }
    if (target.id === 'supplier-editor-description') {
      const counter = app.querySelector('#supplier-editor-description-count');
      if (counter) counter.textContent = `${target.value.length} / 240`;
    }
  });
  app.addEventListener('change', event => {
    const target = event.target;
    const form = target.closest('#supplier-product-form');
    if (!form || !target.dataset.field) return;
    readForm();
    draft[target.dataset.field] = target.value;
    if (target.dataset.field === 'mk') draft.md = '';
    render();
  });
  app.addEventListener('click', event => {
    const target = event.target.closest('[data-action],[data-choice]');
    if (!target) return;
    const action = target.dataset.action;
    if (target.dataset.choice) { readForm(); draft[target.dataset.choice] = target.dataset.value; render(); return; }
    if (action === 'tab') { readForm(); activeTab = target.dataset.value || 'details'; error = ''; render(); return; }
    if (action === 'back') { goBack(); return; }
    if (action === 'notifications') { return; }
    if (action === 'add-photo') {
      if (!draft.photos.length) draft.photos.push(productPhoto({ id: draft.id === 'new' ? 1 : draft.id, nameId: draft.nameId }));
      else if (draft.photos.length < 5) draft.photos.push(img(selectedName()?.img || 'tag', 'concrete', draft.photos.length + 8));
      feedback = 'أضفنا صورة للمعاينة. في التطبيق يختار المورد الصور من جهازه.';
      render();
      return;
    }
    if (action === 'add-video') {
      draft.video = draft.video ? '' : 'preview';
      feedback = draft.video ? 'أضفنا فيديو للمعاينة. في التطبيق يختاره المورد من جهازه.' : 'أزلنا الفيديو من المسودة.';
      render();
      return;
    }
    if (action === 'name-toggle') { nameOpen = !nameOpen; if (!nameOpen) nameQuery = ''; render(); if (nameOpen) requestAnimationFrame(() => app.querySelector('#supplier-editor-name-search')?.focus()); return; }
    if (action === 'name-clear') { nameQuery = ''; render(); requestAnimationFrame(() => app.querySelector('#supplier-editor-name-search')?.focus()); return; }
    if (action === 'name-select') {
      readForm();
      draft.nameId = target.dataset.value || '';
      draft.universal = nameIsUniversal(draft.nameId);
      const fitment = nameFitment(draft.nameId);
      const reference = typeof L !== 'undefined' ? L.find(part => part.n === draft.nameId && (part.mk || part.md)) : null;
      draft.mk = fitment?.make || reference?.mk || '';
      draft.md = fitment?.model || reference?.md || '';
      draft.years = fitment?.years || reference?.cars?.match(/\d{4}[–-]\d{4}/)?.[0] || '';
      draft.origin = reference?.origin || '';
      nameOpen = false;
      nameQuery = '';
      render();
      return;
    }
  });
  app.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nameOpen) { nameOpen = false; nameQuery = ''; render(); }
  });
  app.addEventListener('submit', event => {
    if (event.target.id !== 'supplier-product-form') return;
    event.preventDefault();
    error = validate();
    if (error) { render(); return; }
    save();
  });

  if (mode === 'edit' && !selectedProduct) {
    app.innerHTML = `<div class="supplier-part-editor-shell merchant-editor-active">${header()}<main class="merchant-editor-runtime merchant-editor-runtime--error"><span class="merchant-editor-runtime__icon">${ico('alert', 30)}</span><span class="merchant-editor-eyebrow">SUP-03 · كتالوج المورد</span><h2>ما لقينا القطعة المطلوبة</h2><p>ارجع إلى الكتالوج وافتح التعديل من البطاقة الصحيحة.</p><button class="merchant-editor-primary" type="button" data-action="back">العودة إلى الكتالوج${ico('arrowRight', 16)}</button></main></div>`;
  } else {
    render();
  }
})();
