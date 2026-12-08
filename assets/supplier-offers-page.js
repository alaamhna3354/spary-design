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
  let selectedId = null;
  let toast = '';
  let error = '';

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
    chevron: '<path d="m15 5-7 7 7 7"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    retry: '<path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 1 14.2 4.9L20 16M20 20v-4h-4"/>'
  };
  const ico = (name, size = 18, className = '') => `<svg class="supplier-offers-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;

  const sourceProducts = [
    { id: 1, name: 'فحمات فرامل أمامية', fit: 'Toyota Corolla 2015–2018', oem: '04465-0D180', image: 'offer-placeholder.webp', basePrice: 18.2, min: 10, tiers: [[10, 18.2], [50, 16.8], [100, 15.5]], bonus: { buy: 10, get: 2 }, expiry: '30 تشرين الثاني' },
    { id: 4, name: 'مساعدات أمامية', fit: 'Kia Sportage 2016–2019', oem: '54650-D9000', image: 'offer-shock.webp', basePrice: 26, min: 6, tiers: [[6, 26]], bonus: null, expiry: '' },
    { id: 6, name: 'مصباح أمامي يمين', fit: 'Hyundai Elantra 2011–2015', oem: '92102-3X000', image: 'offer-headlight.webp', basePrice: 338, min: 2, tiers: [[2, 338], [6, 325], [12, 309]], bonus: { buy: 12, get: 1 }, expiry: '15 كانون الأول' },
    { id: 19, name: 'فلتر زيت المحرك', fit: 'Toyota Corolla 2015–2018', oem: '90915-YZZD1', image: 'offer-placeholder.webp', basePrice: 4.8, min: 10, tiers: [[10, 4.8], [50, 4.2]], bonus: null, expiry: '' }
  ];
  const readStoredProducts = () => {
    try { const parsed = JSON.parse(sessionStorage.getItem(catalogStorageKey) || 'null'); return Array.isArray(parsed) ? parsed : null; } catch { return null; }
  };
  const stored = readStoredProducts();
  const products = sourceProducts.map(source => {
    const saved = stored?.find(item => Number(item.id) === source.id);
    return { ...source, ...(saved || {}), tiers: Array.isArray(saved?.tiers) ? saved.tiers : source.tiers, bonus: saved?.bonus ?? source.bonus };
  });
  const selectedProduct = () => products.find(product => product.id === Number(selectedId));
  const saveProducts = () => { try { sessionStorage.setItem(catalogStorageKey, JSON.stringify(products)); } catch {} };
  const say = message => { toast = message; error = ''; render(); window.setTimeout(() => { toast = ''; render(); }, 3200); };

  const header = () => `<header class="supplier-offers-header supplier-surface-header"><button class="supplier-offers-header__back supplier-surface-header__back" type="button" data-action="back" aria-label="العودة إلى مساحة المورد">${ico('arrowRight', 21)}</button><div class="supplier-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span>Spary</span>'}</div><div class="supplier-surface-header__actions"><button class="surface-top-action surface-top-action--notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${ico('bell', 19)}<span class="cart-badge notification-badge">3</span></button></div></header>`;
  const dock = () => `<nav class="dock supplier-dock" aria-label="تنقل المورد"><button class="nav-item" type="button" data-action="catalog">${ico('box', 22)}<span class="nav-label">الكتالوج</span></button><button class="nav-item" type="button" data-action="offers" aria-current="page">${ico('tag', 22)}<span class="nav-label">العروض</span></button><button class="nav-item nav-home" type="button" data-action="home"><span class="home-disc">${ico('store', 40)}</span><span class="nav-label">المورد</span></button><button class="nav-item" type="button" data-action="orders">${ico('clipboard', 22)}<span class="nav-label">الطلبات</span></button><button class="nav-item" type="button" data-action="account">${ico('user', 22)}<span class="nav-label">حسابي</span></button></nav>`;
  const runtime = kind => {
    const copy = kind === 'permission' ? ['lock', 'العروض للمورد المقبول فقط', 'تأكد من صفة الحساب؛ الوصول الحقيقي يقرره الخادم.'] : kind === 'offline' ? ['alert', 'أنت دون اتصال', 'نعرض آخر نسخة محفوظة للقراءة فقط، ولا نحفظ تغييرات قبل عودة الشبكة.'] : ['alert', 'ما قدرنا نفتح العروض', 'صار عطل مؤقت. جرّب مرة ثانية عندما تصبح الخدمة متاحة.'];
    return `<main class="supplier-offers-main"><section class="supplier-offers-state" role="${kind === 'error' ? 'alert' : 'status'}"><span class="supplier-offers-state__icon">${ico(copy[0], 31)}</span><h2>${copy[1]}</h2><p>${copy[2]}</p><button class="supplier-offers-primary" type="button" data-action="retry">إعادة المحاولة${ico('retry', 16)}</button></section></main>`;
  };
  const empty = () => `<section class="supplier-offers-empty"><span>${ico('tag', 30)}</span><h2>${activeTab === 'bonus' ? 'ما في عروض بونص بعد' : 'ما في شرائح سعر بعد'}</h2><p>انشر قطعة من الكتالوج أولًا، ثم أضف عليها العرض المناسب من هذه الصفحة.</p><button class="supplier-offers-secondary" type="button" data-action="catalog">العودة إلى الكتالوج${ico('arrowRight', 15)}</button></section>`;
  const bonusCopy = product => product.bonus ? `اشترِ ${digits(product.bonus.buy)} قطع واحصل على ${digits(product.bonus.get)} مجانًا` : 'لا يوجد بونص على هذه القطعة';
  const productCard = product => {
    const hasTiers = Array.isArray(product.tiers) && product.tiers.length > 1;
    const hasBonus = Boolean(product.bonus);
    const summary = activeTab === 'bonus'
      ? `<div class="supplier-offers-bonus-line ${hasBonus ? '' : 'is-empty'}">${ico('gift', 17)}<span>${esc(bonusCopy(product))}</span></div>`
      : `<div class="supplier-offers-tier-list" aria-label="شرائح سعر ${esc(product.name)}">${(product.tiers || []).map(tier => `<span><small>من ${digits(tier[0])} قطع</small><b dir="ltr">${money(tier[1])} <em>د.أ / قطعة</em></b></span>`).join('') || '<span class="is-empty">لا توجد شرائح مضافة</span>'}</div>`;
    const status = activeTab === 'bonus' ? (hasBonus ? 'بونص فعّال' : 'بدون بونص') : (hasTiers ? 'شرائح مضافة' : 'سعر أساسي فقط');
    return `<article class="supplier-offers-card"><div class="supplier-offers-card__media"><img src="${image(product.image)}" alt="" loading="lazy"><span>${esc(status)}</span></div><div class="supplier-offers-card__body"><div class="supplier-offers-card__eyebrow">${esc(product.fit)}</div><h2>${esc(product.name)}</h2><span class="supplier-offers-card__oem" dir="ltr"><b>OEM</b> ${esc(product.oem)}</span><div class="supplier-offers-card__meta"><span>السعر الأساسي</span><b dir="ltr">${money(product.basePrice)} <small>د.أ</small></b><span>الحد الأدنى</span><b>${product.min ? `${digits(product.min)} قطع` : 'بدون حد أدنى'}</b></div>${summary}${product.expiry ? `<small class="supplier-offers-card__expiry">${ico('clock', 12)} ينتهي ${esc(product.expiry)}</small>` : ''}<button class="supplier-offers-card__action" type="button" data-action="edit" data-kind="${activeTab}" data-id="${product.id}">${ico('edit', 14)}${activeTab === 'bonus' ? (hasBonus ? 'تعديل البونص' : 'إضافة بونص') : (hasTiers ? 'تعديل الشرائح' : 'إضافة شرائح')}</button></div></article>`;
  };
  const editor = () => {
    const product = selectedProduct();
    if (!product) return '';
    if (editorKind === 'bonus') {
      const bonus = product.bonus || { buy: '', get: '' };
      return `<div class="supplier-offers-sheet-backdrop" data-action="close-editor"></div><section class="supplier-offers-sheet" role="dialog" aria-modal="true" aria-labelledby="offer-editor-title"><div class="supplier-offers-sheet__handle"></div><header><div><span>عرض بونص</span><h2 id="offer-editor-title">${esc(product.name)}</h2></div><button type="button" data-action="close-editor" aria-label="إغلاق">×</button></header><p class="supplier-offers-sheet__intro">حدّد الكمية التي يشتريها التاجر، والقطع المجانية التي يحصل عليها معها.</p><form id="bonus-form"><div class="supplier-offers-form-grid"><label>اشترِ <input name="buy" type="number" min="1" step="1" value="${bonus.buy || ''}" placeholder="10" dir="ltr"><small>قطع</small></label><label>واحصل على <input name="get" type="number" min="1" step="1" value="${bonus.get || ''}" placeholder="2" dir="ltr"><small>مجانًا</small></label></div><p class="supplier-offers-live-preview">اشترِ <b id="bonus-buy-preview">${digits(bonus.buy || 10)}</b> قطع واحصل على <b id="bonus-get-preview">${digits(bonus.get || 2)}</b> مجانًا</p><div class="supplier-offers-sheet__actions"><button class="supplier-offers-primary" type="submit">حفظ البونص${ico('check', 16)}</button><button class="supplier-offers-secondary" type="button" data-action="close-editor">إلغاء</button></div></form></section>`;
    }
    const rows = [0, 1, 2].map(index => product.tiers?.[index] || ['', '']);
    return `<div class="supplier-offers-sheet-backdrop" data-action="close-editor"></div><section class="supplier-offers-sheet" role="dialog" aria-modal="true" aria-labelledby="offer-editor-title"><div class="supplier-offers-sheet__handle"></div><header><div><span>شرائح سعر الجملة</span><h2 id="offer-editor-title">${esc(product.name)}</h2></div><button type="button" data-action="close-editor" aria-label="إغلاق">×</button></header><p class="supplier-offers-sheet__intro">أضف سعرًا لكل كمية. يطبّق النظام آخر شريحة يصل إليها طلب التاجر.</p><form id="pricing-form"><div class="supplier-offers-tier-editor">${rows.map(([quantity, price], index) => `<label><span>من كمية ${digits(index + 1)}</span><input name="qty${index}" type="number" min="1" step="1" value="${quantity || ''}" placeholder="مثال 10" dir="ltr"><small>قطع</small></label><label><span>السعر لكل قطعة</span><input name="price${index}" type="number" min="0.01" step="0.01" value="${price || ''}" placeholder="0.00" dir="ltr"><small>د.أ</small></label>`).join('')}</div><label class="supplier-offers-duration"><span>مدة العرض (اختياري)</span><input name="expiry" value="${esc(product.expiry || '')}" placeholder="مثال: 30 تشرين الثاني"><small>اتركها فارغة إذا لا توجد مدة محددة.</small></label><div class="supplier-offers-sheet__actions"><button class="supplier-offers-primary" type="submit">حفظ الشرائح${ico('check', 16)}</button><button class="supplier-offers-secondary" type="button" data-action="close-editor">إلغاء</button></div></form></section>`;
  };
  const render = () => {
    if (['error', 'offline', 'permission', 'unauthorized'].includes(state)) { app.innerHTML = `${header()}${runtime(state)}${dock()}`; return; }
    if (state === 'loading') { app.innerHTML = `${header()}<main class="supplier-offers-main"><div class="supplier-offers-loading" aria-busy="true"><i></i><i></i><i></i><i></i></div></main>${dock()}`; return; }
    const list = state === 'empty' ? [] : products.filter(product => activeTab === 'bonus' ? product.bonus : product.tiers?.length);
    app.innerHTML = `${header()}<main class="supplier-offers-main"><section class="supplier-offers-hero"><div><span class="supplier-offers-eyebrow">SUPPLIER OFFERS</span><h1>عروضك، <em>أوضح للتاجر.</em></h1><p>اختر قطعة منشورة وأضف لها شرائح سعر الجملة أو عرض بونص، من دون خلط بيانات القطعة الأساسية بالعروض.</p></div><span class="supplier-offers-hero__mark">${ico(activeTab === 'bonus' ? 'gift' : 'tag', 25)}<b>${digits(list.length)}</b><small>${activeTab === 'bonus' ? 'قطع عليها بونص' : 'قطع قابلة للعروض'}</small></span></section>${toast ? `<div class="supplier-offers-feedback" role="status">${ico('check', 16)}${esc(toast)}</div>` : ''}${error ? `<div class="supplier-offers-error" role="alert">${ico('alert', 16)}${esc(error)}</div>` : ''}<section class="supplier-offers-toolbar"><div><span class="supplier-offers-eyebrow">إدارة العروض</span><h2>اختار نوع العرض</h2></div><div class="supplier-offers-tabs" role="tablist" aria-label="نوع العرض"><button type="button" role="tab" aria-selected="${activeTab === 'pricing'}" data-action="tab" data-tab="pricing">${ico('tag', 15)}شرائح السعر<span>${digits(products.filter(product => product.tiers?.length).length)}</span></button><button type="button" role="tab" aria-selected="${activeTab === 'bonus'}" data-action="tab" data-tab="bonus">${ico('gift', 15)}بونص<span>${digits(products.filter(product => product.bonus).length)}</span></button></div></section><div class="supplier-offers-note">${ico('shield', 15)}<span><b>التاجر يحدد الكمية عند الطلب</b><br>أنت تحدد الشرائح أو البونص، والتاجر يضيف القطعة إلى سلة التوريد ثم يختار الكمية.</span></div><section class="supplier-offers-list" aria-live="polite" aria-label="قطع العروض">${list.length ? list.map(productCard).join('') : empty()}</section></main>${dock()}${editor()}`;
  };

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'tab') { activeTab = button.dataset.tab === 'bonus' ? 'bonus' : 'pricing'; editorKind = null; selectedId = null; error = ''; render(); return; }
    if (action === 'edit') { editorKind = button.dataset.kind === 'bonus' ? 'bonus' : 'pricing'; selectedId = button.dataset.id; error = ''; render(); return; }
    if (action === 'close-editor') { editorKind = null; selectedId = null; error = ''; render(); return; }
    if (action === 'catalog') return route('../SUP-03-supplier-catalog/index.html?from=supplier-offers');
    if (action === 'back' || action === 'home') return route('../SUP-02-supplier-space/index.html?from=supplier-offers');
    if (action === 'orders') return route('../SUP-04-supplier-orders/index.html?from=supplier-offers');
    if (action === 'account') return route('../SH-05-account/index.html?state=logged&from=supplier-offers');
    if (action === 'notifications') return route('../SH-07-notifications/index.html?from=supplier-offers&role=supplier');
    if (action === 'retry') { state = 'loading'; render(); window.setTimeout(() => { state = 'default'; say('رجعنا آخر نسخة من العروض.'); }, 650); }
  });
  app.addEventListener('input', event => {
    if (event.target.form?.id === 'bonus-form') {
      const buy = event.target.form.elements.buy?.value || 10;
      const get = event.target.form.elements.get?.value || 2;
      const buyPreview = app.querySelector('#bonus-buy-preview');
      const getPreview = app.querySelector('#bonus-get-preview');
      if (buyPreview) buyPreview.textContent = digits(buy);
      if (getPreview) getPreview.textContent = digits(get);
    }
  });
  app.addEventListener('submit', event => {
    event.preventDefault();
    const product = selectedProduct();
    if (!product) return;
    if (event.target.id === 'bonus-form') {
      const data = new FormData(event.target);
      const buy = Number(data.get('buy')); const get = Number(data.get('get'));
      if (!buy || !get || buy < 1 || get < 1) { error = 'أدخل كمية الشراء وعدد القطع المجانية بشكل صحيح.'; render(); return; }
      product.bonus = { buy, get }; saveProducts(); editorKind = null; selectedId = null; say('تم حفظ عرض البونص على القطعة.'); return;
    }
    if (event.target.id === 'pricing-form') {
      const data = new FormData(event.target);
      const rows = [0, 1, 2].map(index => ({ qty: String(data.get(`qty${index}`) || '').trim(), price: String(data.get(`price${index}`) || '').trim() }));
      const filled = rows.filter(row => row.qty || row.price);
      if (!filled.length || filled.some(row => !row.qty || !row.price)) { error = 'أكمل كمية وسعر الشريحة أو اترك السطر فارغًا.'; render(); return; }
      const tiers = filled.map(row => [Number(row.qty), Number(row.price)]);
      if (tiers.some(([qty, price]) => qty < 1 || price <= 0) || tiers.some((tier, index) => index > 0 && tier[0] <= tiers[index - 1][0])) { error = 'رتّب كميات الشرائح تصاعديًا وأدخل أسعارًا صحيحة.'; render(); return; }
      product.tiers = tiers; product.expiry = String(data.get('expiry') || '').trim(); saveProducts(); editorKind = null; selectedId = null; say('تم حفظ شرائح سعر الجملة على القطعة.');
    }
  });
  try { const storedToast = sessionStorage.getItem(toastKey); if (storedToast) { toast = storedToast; sessionStorage.removeItem(toastKey); } } catch {}
  render();
})();
