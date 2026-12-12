'use strict';

(() => {
  const app = document.querySelector('#supplier-offers-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const catalogStorageKey = 'spary-supplier-catalog-products';
  const toastKey = 'spary-supplier-offers-toast';
  const requestedState = params.get('state') || 'default';
  let state = requestedState;
  let activeTab = params.get('tab') === 'bonus' ? 'bonus' : 'pricing';
  let editorKind = null;
  let createKind = activeTab;
  let selectedId = null;
  let confirmKind = null;
  let confirmId = null;
  let toast = '';
  let error = '';
  const OFFER_TIER_INDEXES = [0, 1, 2, 3];

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const latinize = value => String(value ?? '').replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0));
  const digits = value => latinize(value);
  const money = value => Number(value || 0).toFixed(2).replace(/\.00$/, '');
  const image = name => `../../assets/${name}`;
  const route = path => window.location.assign(new URL(path, location.href).toString());
  const iconPaths = {
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    tag: '<path d="M20 13.5 13.5 20 4 10.5V4h6.5L20 13.5Z"/><circle cx="8" cy="8" r="1"/>',
    gift: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M12 10v10M3 7h18v3H3zM12 7H8.5a2.5 2.5 0 1 1 2.5-2.5V7ZM12 7h3.5A2.5 2.5 0 1 0 13 4.5V7Z"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
    store: '<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8 9h8M8 13h8M8 17h5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.3 4.3"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/>',
    check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
    alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    chevron: '<path d="m15 5-7 7 7 7"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    retry: '<path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 1 14.2 4.9L20 16M20 20v-4h-4"/>'
  };
  const ico = (name, size = 18, className = '') => `<svg class="supplier-offers-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;

  const sourceProducts = [
    { id: 1, name: 'فحمات فرامل أمامية', fit: 'Toyota Corolla 2015–2018', oem: '04465-0D180', image: 'offer-placeholder.webp', basePrice: 18.2, min: 10, tiers: [[10, 18.2], [50, 16.8], [100, 15.5]], bonus: [[10, 2], [50, 6]], expiry: '30 تشرين الثاني', condition: 'new', originality: 'original', warranty: 'أسبوعين' },
    { id: 4, name: 'مساعدات أمامية', fit: 'Kia Sportage 2016–2019', oem: '54650-D9000', image: 'offer-shock.webp', basePrice: 26, min: 6, tiers: [[6, 26]], bonus: null, expiry: '', condition: 'new', originality: 'commercial' },
    { id: 6, name: 'مصباح أمامي يمين', fit: 'Hyundai Elantra 2011–2015', oem: '92102-3X000', image: 'offer-headlight.webp', basePrice: 338, min: 2, tiers: [[2, 338], [6, 325], [12, 309]], bonus: [[12, 1], [24, 3]], expiry: '15 كانون الأول', condition: 'new', originality: 'aftermarket', warranty: 'أسبوع' },
    { id: 19, name: 'فلتر زيت المحرك', fit: 'Toyota Corolla 2015–2018', oem: '90915-YZZD1', image: 'offer-placeholder.webp', basePrice: 4.8, min: 10, tiers: [[10, 4.8], [50, 4.2]], bonus: null, expiry: '', condition: 'new', originality: 'commercial' }
  ];
  const normalizeBonusTiers = value => {
    const rows = Array.isArray(value) ? value : value && value.buy && value.get ? [[value.buy, value.get]] : [];
    return rows.map(row => Array.isArray(row) ? [Number(row[0]), Number(row[1])] : [Number(row?.buy), Number(row?.get)])
      .filter(([buy, get]) => buy > 0 && get > 0)
      .sort((a, b) => a[0] - b[0]);
  };
  const readStoredProducts = () => {
    try { const parsed = JSON.parse(sessionStorage.getItem(catalogStorageKey) || 'null'); return Array.isArray(parsed) ? parsed : null; } catch { return null; }
  };
  const stored = readStoredProducts();
  const products = sourceProducts.map(source => {
    const saved = stored?.find(item => Number(item.id) === source.id);
    const hasSavedBonus = Boolean(saved && Object.prototype.hasOwnProperty.call(saved, 'bonus'));
    return { ...source, ...(saved || {}), tiers: Array.isArray(saved?.tiers) ? saved.tiers : source.tiers, bonus: normalizeBonusTiers(hasSavedBonus ? saved.bonus : source.bonus) };
  });
  const bonusTiers = product => normalizeBonusTiers(product?.bonus);
  const supplierOfferTagInfo = product => {
    const rawCondition = String(product.condition || '').toLowerCase();
    const condition = (rawCondition === 'used' || rawCondition === 'مستعملة') ? 'used' : 'new';
    const rawAuth = String(product.originality || '').toLowerCase();
    const auth = (rawAuth === 'agency' || rawAuth === 'وكالة') ? ['agency', 'وكالة', 'shield'] : (rawAuth === 'original' || rawAuth === 'أصلي') ? ['agency', 'أصلي', 'shield'] : ['commercial', 'trader', 'تجاري'].includes(rawAuth) ? ['trader', 'تجاري', 'store'] : (rawAuth === 'baladi' || rawAuth === 'local' || rawAuth === 'بلدي') ? ['baladi', 'بلدي', 'store'] : (rawAuth === 'aftermarket' || rawAuth === 'first' || rawAuth === 'nakhb' || rawAuth === 'نخب أول') ? (condition === 'used' ? ['baladi', 'بلدي', 'store'] : ['first', 'نخب أول', 'store']) : null;
    const tags = [{ kind: condition, label: condition === 'new' ? 'جديدة' : 'مستعملة', icon: condition === 'new' ? 'tag' : 'clock' }];
    if (auth) tags.push({ kind: auth[0], label: auth[1], icon: auth[2] });
    if (product.warranty && product.warranty !== 'بلا كفالة') tags.push({ kind: 'warranty', label: `كفالة ${product.warranty}`, icon: 'shield' });
    if (product.universal || /قطعة عامة|كل السيارات|معظم السيارات|\bعام\b/.test(String(product.fit || ''))) tags.push({ kind: 'universal', label: 'قطعة عامة', icon: 'box' });
    return tags;
  };
  const supplierOfferTags = product => supplierOfferTagInfo(product).map(tag => `<span class="supplier-offers-product-tag supplier-offers-product-tag--${tag.kind}">${ico(tag.icon, 11)}<span>${esc(tag.label)}</span></span>`).join('');
  const selectedProduct = () => products.find(product => product.id === Number(selectedId));
  const saveProducts = () => { try { sessionStorage.setItem(catalogStorageKey, JSON.stringify(products)); } catch {} };
  const say = message => { toast = message; error = ''; render(); window.setTimeout(() => { toast = ''; render(); }, 3200); };

  const header = () => `<header class="supplier-offers-header supplier-catalog-topbar supplier-surface-header"><button class="supplier-offers-header__back supplier-catalog-back supplier-surface-header__back" type="button" data-action="back" aria-label="العودة إلى مساحة المورد">${ico('arrowRight', 21)}</button><div class="supplier-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span class="supplier-surface-header__brand--word">Spary</span>'}</div><div class="supplier-surface-header__actions"><button class="surface-top-action surface-top-action--accent surface-top-action--notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${ico('bell', 19)}<span class="cart-badge notification-badge">3</span></button></div></header>`;
  const dock = () => `<nav class="dock supplier-dock" aria-label="تنقل المورد"><button class="nav-item" type="button" data-action="catalog">${ico('box', 22)}<span class="nav-label">الكتالوج</span></button><button class="nav-item" type="button" data-action="offers" aria-current="page">${ico('tag', 22)}<span class="nav-label">العروض</span></button><button class="nav-item nav-home" type="button" data-action="home"><span class="home-disc">${ico('store', 40)}</span><span class="nav-label">المورد</span></button><button class="nav-item" type="button" data-action="orders">${ico('clipboard', 22)}<span class="nav-label">الطلبات</span></button><button class="nav-item" type="button" data-action="account">${ico('user', 22)}<span class="nav-label">حسابي</span></button></nav>`;
  const runtime = kind => {
    const copy = kind === 'permission' ? ['lock', 'العروض للمورد المقبول فقط', 'تأكد من صفة الحساب؛ الوصول الحقيقي يقرره الخادم.'] : kind === 'offline' ? ['alert', 'أنت دون اتصال', 'نعرض آخر نسخة محفوظة للقراءة فقط، ولا نحفظ تغييرات قبل عودة الشبكة.'] : ['alert', 'ما قدرنا نفتح العروض', 'صار عطل مؤقت. جرّب مرة ثانية عندما تصبح الخدمة متاحة.'];
    return `<main class="supplier-offers-main"><section class="supplier-offers-state" role="${kind === 'error' ? 'alert' : 'status'}"><span class="supplier-offers-state__icon">${ico(copy[0], 31)}</span><h2>${copy[1]}</h2><p>${copy[2]}</p><button class="supplier-offers-primary" type="button" data-action="retry">إعادة المحاولة${ico('retry', 16)}</button></section></main>`;
  };
  const empty = () => `<section class="supplier-offers-empty"><span>${ico('tag', 30)}</span><h2>${activeTab === 'bonus' ? 'ما في شرائح بونص بعد' : 'ما في خصومات بعد'}</h2><p>انشر قطعة من الكتالوج أولًا، ثم أضف عليها العرض المناسب من هذه الصفحة.</p><button class="supplier-offers-secondary" type="button" data-action="catalog">العودة إلى الكتالوج${ico('arrowRight', 15)}</button></section>`;
  const productCard = product => {
    const hasTiers = Array.isArray(product.tiers) && product.tiers.length > 1;
    const bonus = bonusTiers(product);
    const hasBonus = bonus.length > 0;
    const pricing = product.tiers?.length > 1
      ? `<span class="sup-pricing-label">السعر حسب الكمية</span><ul class="sup-tiers" aria-label="شرائح سعر ${esc(product.name)}">${product.tiers.map(tier => `<li><span>من ${digits(tier[0])} قطع</span><b><span class="num" dir="ltr">${money(tier[1])}</span> <small>د.أ / قطعة</small></b></li>`).join('')}</ul>`
      : `<div class="sup-single-price"><span>سعر موحّد للقطعة</span><b><span class="num" dir="ltr">${money(product.tiers?.[0]?.[1] || product.basePrice)}</span> <small>د.أ / قطعة</small></b></div>`;
    const summary = activeTab === 'bonus'
      ? `<span class="sup-pricing-label">شرائح البونص</span>${hasBonus ? `<ul class="sup-tiers supplier-offers-bonus-tier-list" aria-label="شرائح بونص ${esc(product.name)}">${bonus.map(([buy, get]) => `<li><span>اشترِ ${digits(buy)} قطع</span><b><span class="num" dir="ltr">${digits(get)}</span> <small>مجانًا</small></b></li>`).join('')}</ul>` : `<span class="sup-bonus is-empty">${ico('gift', 14)}<span>لا توجد شرائح بونص على هذه القطعة</span></span>`}`
      : pricing;
    const status = activeTab === 'bonus' ? (hasBonus ? 'بونص فعّال' : 'بدون بونص') : (hasTiers ? 'خصومات مضافة' : 'سعر أساسي فقط');
    return `<article class="sup-card merchant-commercial-supplier-card supplier-offers-product-card"><span class="sup-photo"><img src="${image(product.image)}" alt="" loading="lazy"><span class="sup-pct">${esc(status)}</span></span><div class="supplier-offers-product-tags" aria-label="حالات القطعة">${supplierOfferTags(product)}</div><b class="sup-name">${esc(product.name)}</b><span class="sup-from">${ico('box', 13)}من كتالوجك</span><span class="sup-fit"><span class="sup-fit__vehicle">${esc(product.fit)}</span><span class="sup-oem" dir="ltr" aria-label="رقم OEM ${esc(product.oem)}"><span class="sup-oem__label">OEM</span><b>${esc(product.oem)}</b></span></span>${summary}${product.expiry ? `<span class="sup-ends">${ico('clock', 12)} ينتهي ${esc(product.expiry)}</span>` : ''}<div class="supplier-offers-product-actions"><button type="button" class="sup-go" data-action="edit" data-kind="${activeTab}" data-id="${product.id}"><span>${activeTab === 'bonus' ? (hasBonus ? 'تعديل البونص' : 'إضافة بونص') : (hasTiers ? 'تعديل الخصومات' : 'إضافة خصومات')}</span><span class="supplier-cta-mark">${ico('edit', 14)}</span></button><button type="button" class="supplier-offers-cancel" data-action="cancel-offer" data-kind="${activeTab}" data-id="${product.id}">${ico('close', 14)}<span>إلغاء العرض</span></button></div></article>`;
  };
  const editor = () => {
    if (editorKind === 'create') {
      const options = products.map(product => `<option value="${product.id}">${esc(product.name)} — ${esc(product.oem)}</option>`).join('');
      if (createKind === 'bonus') {
        return `<div class="supplier-offers-sheet-backdrop" data-action="close-editor"></div><section class="supplier-offers-sheet supplier-offers-create-sheet" role="dialog" aria-modal="true" aria-labelledby="new-offer-title"><div class="supplier-offers-sheet__handle"></div><header><div><span>عرض جديد</span><h2 id="new-offer-title">أضف بونص لقطعة</h2></div><button type="button" data-action="close-editor" aria-label="إغلاق">×</button></header><p class="supplier-offers-sheet__intro">اختر قطعة منشورة، ثم أضف حتى أربع شرائح تشرح ما يشتريه التاجر وما يحصل عليه مجانًا.</p><div class="supplier-offers-create-types" role="tablist" aria-label="نوع العرض"><button type="button" role="tab" aria-selected="false" data-action="create-kind" data-kind="pricing">${ico('tag', 15)}الخصومات</button><button type="button" role="tab" aria-selected="true" data-action="create-kind" data-kind="bonus">${ico('gift', 15)}البونص</button></div><form id="new-bonus-form"><label class="supplier-offers-create-field"><span>القطعة</span><select name="productId" aria-label="اختر القطعة">${options}</select><small>اختر قطعة موجودة في كتالوجك.</small></label><div class="supplier-offers-tier-editor supplier-offers-bonus-editor">${OFFER_TIER_INDEXES.map(index => `<label><span>اشترِ من كمية ${digits(index + 1)}</span><input name="buy${index}" type="number" min="1" step="1" placeholder="مثال 10" dir="ltr"><small>قطع</small></label><label><span>القطع المجانية</span><input name="get${index}" type="number" min="1" step="1" placeholder="مثال 2" dir="ltr"><small>مجانًا</small></label>`).join('')}</div><label class="supplier-offers-duration"><span>مدة العرض (اختياري)</span><input name="expiry" placeholder="مثال: 30 كانون الأول"><small>اتركها فارغة إذا لا توجد مدة محددة.</small></label><div class="supplier-offers-sheet__actions"><button class="supplier-offers-primary" type="submit">إنشاء البونص${ico('check', 16)}</button><button class="supplier-offers-secondary" type="button" data-action="close-editor">إلغاء</button></div></form></section>`;
      }
      return `<div class="supplier-offers-sheet-backdrop" data-action="close-editor"></div><section class="supplier-offers-sheet supplier-offers-create-sheet" role="dialog" aria-modal="true" aria-labelledby="new-offer-title"><div class="supplier-offers-sheet__handle"></div><header><div><span>عرض جديد</span><h2 id="new-offer-title">أضف خصومات لقطعة</h2></div><button type="button" data-action="close-editor" aria-label="إغلاق">×</button></header><p class="supplier-offers-sheet__intro">اختر قطعة منشورة، ثم أضف حتى أربع شرائح بسعر لكل كمية يطلبها التاجر.</p><div class="supplier-offers-create-types" role="tablist" aria-label="نوع العرض"><button type="button" role="tab" aria-selected="true" data-action="create-kind" data-kind="pricing">${ico('tag', 15)}الخصومات</button><button type="button" role="tab" aria-selected="false" data-action="create-kind" data-kind="bonus">${ico('gift', 15)}بونص</button></div><form id="new-pricing-form"><label class="supplier-offers-create-field"><span>القطعة</span><select name="productId" aria-label="اختر القطعة">${options}</select><small>اختر قطعة موجودة في كتالوجك.</small></label><div class="supplier-offers-tier-editor">${OFFER_TIER_INDEXES.map(index => `<label><span>من كمية ${digits(index + 1)}</span><input name="qty${index}" type="number" min="1" step="1" placeholder="مثال 10" dir="ltr"><small>قطع</small></label><label><span>السعر لكل قطعة</span><input name="price${index}" type="number" min="0.01" step="0.01" placeholder="0.00" dir="ltr"><small>د.أ</small></label>`).join('')}</div><label class="supplier-offers-duration"><span>مدة العرض (اختياري)</span><input name="expiry" placeholder="مثال: 30 كانون الأول"><small>اتركها فارغة إذا لا توجد مدة محددة.</small></label><div class="supplier-offers-sheet__actions"><button class="supplier-offers-primary" type="submit">إنشاء الخصومات${ico('check', 16)}</button><button class="supplier-offers-secondary" type="button" data-action="close-editor">إلغاء</button></div></form></section>`;
    }
    const product = selectedProduct();
    if (!product) return '';
    if (editorKind === 'bonus') {
      const bonus = bonusTiers(product);
      const rows = OFFER_TIER_INDEXES.map(index => bonus[index] || ['', '']);
      return `<div class="supplier-offers-sheet-backdrop" data-action="close-editor"></div><section class="supplier-offers-sheet" role="dialog" aria-modal="true" aria-labelledby="offer-editor-title"><div class="supplier-offers-sheet__handle"></div><header><div><span>شرائح بونص</span><h2 id="offer-editor-title">${esc(product.name)}</h2></div><button type="button" data-action="close-editor" aria-label="إغلاق">×</button></header><p class="supplier-offers-sheet__intro">أضف شريحة لكل كمية: عدد القطع التي يشتريها التاجر، ثم عدد القطع المجانية معها.</p><form id="bonus-form"><div class="supplier-offers-tier-editor supplier-offers-bonus-editor">${rows.map(([buy, get], index) => `<label><span>اشترِ من كمية ${digits(index + 1)}</span><input name="buy${index}" type="number" min="1" step="1" value="${buy || ''}" placeholder="مثال 10" dir="ltr"><small>قطع</small></label><label><span>القطع المجانية</span><input name="get${index}" type="number" min="1" step="1" value="${get || ''}" placeholder="مثال 2" dir="ltr"><small>مجانًا</small></label>`).join('')}</div><label class="supplier-offers-duration"><span>مدة العرض (اختياري)</span><input name="expiry" value="${esc(product.expiry || '')}" placeholder="مثال: 30 تشرين الثاني"><small>اتركها فارغة إذا لا توجد مدة محددة.</small></label><div class="supplier-offers-sheet__actions"><button class="supplier-offers-primary" type="submit">حفظ البونص${ico('check', 16)}</button><button class="supplier-offers-secondary" type="button" data-action="close-editor">إلغاء</button></div></form></section>`;
    }
    const rows = OFFER_TIER_INDEXES.map(index => product.tiers?.[index] || ['', '']);
    return `<div class="supplier-offers-sheet-backdrop" data-action="close-editor"></div><section class="supplier-offers-sheet" role="dialog" aria-modal="true" aria-labelledby="offer-editor-title"><div class="supplier-offers-sheet__handle"></div><header><div><span>شرائح سعر الجملة</span><h2 id="offer-editor-title">${esc(product.name)}</h2></div><button type="button" data-action="close-editor" aria-label="إغلاق">×</button></header><p class="supplier-offers-sheet__intro">أضف سعرًا لكل كمية. يطبّق النظام آخر شريحة يصل إليها طلب التاجر.</p><form id="pricing-form"><div class="supplier-offers-tier-editor">${rows.map(([quantity, price], index) => `<label><span>من كمية ${digits(index + 1)}</span><input name="qty${index}" type="number" min="1" step="1" value="${quantity || ''}" placeholder="مثال 10" dir="ltr"><small>قطع</small></label><label><span>السعر لكل قطعة</span><input name="price${index}" type="number" min="0.01" step="0.01" value="${price || ''}" placeholder="0.00" dir="ltr"><small>د.أ</small></label>`).join('')}</div><label class="supplier-offers-duration"><span>مدة العرض (اختياري)</span><input name="expiry" value="${esc(product.expiry || '')}" placeholder="مثال: 30 تشرين الثاني"><small>اتركها فارغة إذا لا توجد مدة محددة.</small></label><div class="supplier-offers-sheet__actions"><button class="supplier-offers-primary" type="submit">حفظ الشرائح${ico('check', 16)}</button><button class="supplier-offers-secondary" type="button" data-action="close-editor">إلغاء</button></div></form></section>`;
  };
  const confirmDialog = () => {
    if (!confirmId) return '';
    const product = products.find(item => item.id === Number(confirmId));
    if (!product) return '';
    const offerName = confirmKind === 'bonus' ? 'البونص' : 'الخصومات';
    return `<div class="supplier-offers-confirm-backdrop" data-action="close-confirm"></div><section class="supplier-offers-confirm" role="dialog" aria-modal="true" aria-labelledby="cancel-offer-title"><span class="supplier-offers-confirm__icon">${ico('close', 22)}</span><span class="supplier-offers-confirm__eyebrow">إلغاء العرض</span><h2 id="cancel-offer-title">هل تريد إلغاء ${offerName}؟</h2><p>سيُزال ${offerName} من عروضك ولن يظهر للتاجر. ستبقى القطعة وبياناتها الأساسية محفوظة في الكتالوج.</p><strong>${esc(product.name)}</strong><div class="supplier-offers-confirm__actions"><button type="button" class="supplier-offers-danger" data-action="confirm-cancel">نعم، إلغاء العرض</button><button type="button" class="supplier-offers-secondary" data-action="close-confirm">الاحتفاظ بالعرض</button></div></section>`;
  };
  const offerHero = list => `<section class="supplier-offers-hero"><div><h1>عروضك، <em>أوضح للتاجر.</em></h1><p>اختر قطعة منشورة وأضف لها خصومات حسب الكمية أو شرائح بونص، من دون خلط بيانات القطعة الأساسية بالعروض.</p></div><span class="supplier-offers-hero__mark">${ico(activeTab === 'bonus' ? 'gift' : 'tag', 25)}<b>${digits(list.length)}</b><small>${activeTab === 'bonus' ? 'قطع عليها بونص' : 'قطع قابلة للعروض'}</small></span></section>`;
  const render = () => {
    const scrollTop = app.querySelector('.supplier-offers-scroll')?.scrollTop || 0;
    const frame = (content, overlay = '') => `<div class="supplier-offers-shell"><div class="supplier-offers-scroll">${content}</div>${overlay}</div>`;
    if (['error', 'offline', 'permission', 'unauthorized'].includes(state)) { app.innerHTML = frame(`<div class="supplier-offers-top">${header()}</div>${runtime(state)}`, dock()); app.querySelector('.supplier-offers-scroll').scrollTop = scrollTop; return; }
    if (state === 'loading') { app.innerHTML = frame(`<div class="supplier-offers-top">${header()}</div><main class="supplier-offers-main"><div class="supplier-offers-loading" aria-busy="true"><i></i><i></i><i></i><i></i></div></main>`, dock()); app.querySelector('.supplier-offers-scroll').scrollTop = scrollTop; return; }
    const list = state === 'empty' ? [] : products.filter(product => activeTab === 'bonus' ? bonusTiers(product).length : product.tiers?.length);
    const main = `<main class="supplier-offers-main">${toast ? `<div class="supplier-offers-feedback" role="status">${ico('check', 16)}${esc(toast)}</div>` : ''}${error ? `<div class="supplier-offers-error" role="alert">${ico('alert', 16)}${esc(error)}</div>` : ''}<section class="supplier-offers-toolbar"><div class="supplier-offers-toolbar__head"><div><span class="supplier-offers-eyebrow">إدارة العروض</span><h2>اختار نوع العرض</h2></div><button type="button" class="supplier-offers-create" data-action="create">${ico('plus', 15)}إنشاء عرض جديد</button></div><div class="supplier-offers-tabs" role="tablist" aria-label="نوع العرض"><button type="button" role="tab" aria-selected="${activeTab === 'pricing'}" data-action="tab" data-tab="pricing">${ico('tag', 15)}الخصومات<span>${digits(products.filter(product => product.tiers?.length).length)}</span></button><button type="button" role="tab" aria-selected="${activeTab === 'bonus'}" data-action="tab" data-tab="bonus">${ico('gift', 15)}البونص<span>${digits(products.filter(product => bonusTiers(product).length).length)}</span></button></div></section><div class="supplier-offers-note">${ico('shield', 15)}<span><b>التاجر يحدد الكمية عند الطلب</b><br>أنت تحدد شرائح الخصم أو شرائح البونص، والتاجر يضيف القطعة إلى سلة التوريد ثم يختار الكمية.</span></div><section class="supplier-offers-list" aria-live="polite" aria-label="قطع العروض">${list.length ? list.map(productCard).join('') : empty()}</section></main>`;
    app.innerHTML = frame(`<div class="supplier-offers-top">${header()}${offerHero(list)}</div>${main}`, `${dock()}${editor()}${confirmDialog()}`);
    app.querySelector('.supplier-offers-scroll').scrollTop = scrollTop;
  };

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'tab') { activeTab = button.dataset.tab === 'bonus' ? 'bonus' : 'pricing'; editorKind = null; selectedId = null; error = ''; render(); return; }
    if (action === 'create') { editorKind = 'create'; selectedId = null; createKind = activeTab; error = ''; render(); return; }
    if (action === 'create-kind') { createKind = button.dataset.kind === 'bonus' ? 'bonus' : 'pricing'; error = ''; render(); return; }
    if (action === 'edit') { editorKind = button.dataset.kind === 'bonus' ? 'bonus' : 'pricing'; selectedId = button.dataset.id; error = ''; render(); return; }
    if (action === 'cancel-offer') { confirmKind = button.dataset.kind === 'bonus' ? 'bonus' : 'pricing'; confirmId = button.dataset.id; editorKind = null; selectedId = null; error = ''; render(); return; }
    if (action === 'close-confirm') { confirmKind = null; confirmId = null; render(); return; }
    if (action === 'confirm-cancel') {
      const product = products.find(item => item.id === Number(confirmId));
      const kind = confirmKind;
      if (!product || !kind) { confirmKind = null; confirmId = null; render(); return; }
      if (kind === 'bonus') product.bonus = [];
      else { product.tiers = []; product.expiry = ''; }
      saveProducts(); confirmKind = null; confirmId = null; say(kind === 'bonus' ? `تم إلغاء عرض البونص على ${product.name}.` : `تم إلغاء خصومات ${product.name}.`); return;
    }
    if (action === 'close-editor') { editorKind = null; selectedId = null; error = ''; render(); return; }
    if (action === 'catalog') return route('../SUP-03-supplier-catalog/index.html?from=supplier-offers');
    if (action === 'back' || action === 'home') return route('../SUP-02-supplier-space/index.html?from=supplier-offers');
    if (action === 'orders') return route('../SUP-04-supplier-orders/index.html?from=supplier-offers');
    if (action === 'account') return route('../SH-05-account/index.html?state=logged&from=supplier-offers');
    if (action === 'notifications') return route('../SH-07-notifications/index.html?from=supplier-offers&role=supplier');
    if (action === 'retry') { state = 'loading'; render(); window.setTimeout(() => { state = 'default'; say('رجعنا آخر نسخة من العروض.'); }, 650); }
  });
  app.addEventListener('input', event => {
  });
  app.addEventListener('submit', event => {
    event.preventDefault();
    if (event.target.id === 'new-bonus-form' || event.target.id === 'new-pricing-form') {
      const data = new FormData(event.target);
      const product = products.find(item => item.id === Number(data.get('productId')));
      if (!product) { error = 'اختر قطعة منشورة أولًا.'; render(); return; }
      if (event.target.id === 'new-bonus-form') {
        const rows = OFFER_TIER_INDEXES.map(index => [Number(data.get(`buy${index}`)), Number(data.get(`get${index}`))]);
        const filled = rows.filter(([buy, get]) => buy || get);
        if (!filled.length || filled.some(([buy, get]) => buy < 1 || get < 1) || filled.some(([row], index) => index > 0 && row <= filled[index - 1][0])) { error = 'أكمل كمية الشراء والقطع المجانية ورتّب الشرائح تصاعديًا.'; render(); return; }
        product.bonus = filled; product.expiry = String(data.get('expiry') || '').trim(); saveProducts(); editorKind = null; selectedId = null; say(`تم إنشاء شرائح البونص على ${product.name}.`); return;
      }
      const rows = OFFER_TIER_INDEXES.map(index => ({ qty: String(data.get(`qty${index}`) || '').trim(), price: String(data.get(`price${index}`) || '').trim() }));
      const filled = rows.filter(row => row.qty || row.price);
      if (!filled.length || filled.some(row => !row.qty || !row.price)) { error = 'أكمل كمية وسعر الشريحة أو اترك السطر فارغًا.'; render(); return; }
      const tiers = filled.map(row => [Number(row.qty), Number(row.price)]);
      if (tiers.some(([qty, price]) => qty < 1 || price <= 0) || tiers.some((tier, index) => index > 0 && tier[0] <= tiers[index - 1][0])) { error = 'رتّب كميات الشرائح تصاعديًا وأدخل أسعارًا صحيحة.'; render(); return; }
      product.tiers = tiers; product.expiry = String(data.get('expiry') || '').trim(); saveProducts(); editorKind = null; selectedId = null; say(`تم إنشاء الخصومات على ${product.name}.`); return;
    }
    const product = selectedProduct();
    if (!product) return;
    if (event.target.id === 'bonus-form') {
      const data = new FormData(event.target);
      const rows = OFFER_TIER_INDEXES.map(index => [Number(data.get(`buy${index}`)), Number(data.get(`get${index}`))]);
      const filled = rows.filter(([buy, get]) => buy || get);
      if (!filled.length || filled.some(([buy, get]) => buy < 1 || get < 1) || filled.some(([row], index) => index > 0 && row <= filled[index - 1][0])) { error = 'أكمل كمية الشراء والقطع المجانية ورتّب الشرائح تصاعديًا.'; render(); return; }
      product.bonus = filled; product.expiry = String(data.get('expiry') || '').trim(); saveProducts(); editorKind = null; selectedId = null; say('تم حفظ شرائح البونص على القطعة.'); return;
    }
    if (event.target.id === 'pricing-form') {
      const data = new FormData(event.target);
      const rows = OFFER_TIER_INDEXES.map(index => ({ qty: String(data.get(`qty${index}`) || '').trim(), price: String(data.get(`price${index}`) || '').trim() }));
      const filled = rows.filter(row => row.qty || row.price);
      if (!filled.length || filled.some(row => !row.qty || !row.price)) { error = 'أكمل كمية وسعر الشريحة أو اترك السطر فارغًا.'; render(); return; }
      const tiers = filled.map(row => [Number(row.qty), Number(row.price)]);
      if (tiers.some(([qty, price]) => qty < 1 || price <= 0) || tiers.some((tier, index) => index > 0 && tier[0] <= tiers[index - 1][0])) { error = 'رتّب كميات الشرائح تصاعديًا وأدخل أسعارًا صحيحة.'; render(); return; }
      product.tiers = tiers; product.expiry = String(data.get('expiry') || '').trim(); saveProducts(); editorKind = null; selectedId = null; say('تم حفظ الخصومات على القطعة.');
    }
  });
  try { const storedToast = sessionStorage.getItem(toastKey); if (storedToast) { toast = storedToast; sessionStorage.removeItem(toastKey); } } catch {}
  render();
})();
