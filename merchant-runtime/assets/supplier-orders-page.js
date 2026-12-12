'use strict';

// SUP-04 — supplier order queue. The supplier can decide on a trader's order,
// then move the accepted order through the delivery hand-off without exposing
// supplier data to the customer surface.
(() => {
  const app = document.querySelector('#supplier-orders-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const supportedStates = ['loading', 'empty', 'error', 'offline', 'permission', 'accepted', 'delivering', 'delivered', 'declined', 'expired'];
  const requestedState = params.get('state');
  let state = supportedStates.includes(requestedState) || requestedState === 'unauthorized' ? (requestedState === 'unauthorized' ? 'permission' : requestedState) : 'default';
  const isCustomerView = ['customer', 'shopper'].includes(params.get('as') || params.get('audience'));
  const SUPPLIER_RESPONSE_WINDOW_MINUTES = 60;
  let filter = ['all', 'pending', 'active', 'closed'].includes(params.get('filter')) ? params.get('filter') : 'all';
  let categoryFilter = params.get('category') || 'all';
  let dateFrom = params.get('fromDate') || '';
  let dateTo = params.get('toDate') || '';
  let selectedId = null;
  let detailTriggerId = null;
  let declineConfirm = false;
  let toast = '';
  let announcement = '';
  let toastTimer;

  const iconPaths = {
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    box: '<path d="m4 8.5 8-4.5 8 4.5v8L12 21l-8-4.5v-8Z"/><path d="m4.5 8.7 7.5 4.3 7.5-4.3M12 13v8"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4"/>',
    tag: '<path d="M20 13.5 13.5 20 4 10.5V4h6.5L20 13.5Z"/><circle cx="8" cy="8" r="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
    wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    store: '<path d="M4 10v10h16V10M3 5h18l-1 5H4L3 5ZM9 20v-6h6v6"/><path d="M4 10c0 1.3 1 2 2.2 2 1.2 0 2.1-.7 2.4-1.6.4.9 1.3 1.6 2.5 1.6s2.1-.7 2.5-1.6c.3.9 1.2 1.6 2.4 1.6 1.2 0 2.2-.7 2.2-2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    chevron: '<path d="m15 5-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  const ico = (name, size = 20, className = '') => `<svg class="supplier-orders-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

  const sourceOrders = [
    { id: '2048', merchant: 'متجر المدى', area: 'عمّان', when: 'منذ 8 دقائق', date: '2026-12-12', category: 'فرامل', item: 'فحمات الفرامل الأمامية', fit: 'Hyundai Elantra 2018–2020', qty: '46 قطعة · 6 أصناف', total: 684, image: '../../assets/hero-pads.webp', status: 'pending', remaining: '52:00' },
    { id: '2045', merchant: 'كراج أبو سامر', area: 'الزرقاء', when: 'منذ ساعتين', date: '2026-12-10', category: 'تعليق', item: 'مساعدات أمامية', fit: 'Kia Sportage 2016–2019', qty: '8 قطع · صنفان', total: 392, image: '../../assets/offer-shock.webp', status: 'accepted', remaining: '' },
    { id: '2039', merchant: 'مركز المحرّك', area: 'إربد', when: 'أمس', date: '2026-12-08', category: 'فرامل', item: 'أقراص فرامل أمامية', fit: 'Toyota Corolla 2015–2018', qty: '12 قطعة · 3 أصناف', total: 318, image: '../../assets/offer-placeholder.webp', status: 'delivered', remaining: '' },
    { id: '2031', merchant: 'مركز السرعة', area: 'عمّان', when: 'قبل 4 أيام', date: '2026-12-05', category: 'زيوت وفلاتر', item: 'فلتر زيت المحرك', fit: 'Kia Rio 2013–2017', qty: '30 قطعة · 4 أصناف', total: 240, image: '../../assets/offer-placeholder.webp', status: 'delivered', remaining: '' }
  ];
  const categories = [...new Set(sourceOrders.map(order => order.category).filter(Boolean))];
  if (!categories.includes(categoryFilter)) categoryFilter = 'all';
  let orders = sourceOrders.map(order => ({ ...order }));
  if (['accepted', 'delivering', 'delivered', 'declined', 'expired'].includes(state)) orders[0].status = state;

  const statusMeta = {
    pending: { icon: 'clock', label: 'بانتظار ردّك', tone: 'pending' },
    accepted: { icon: 'check', label: 'مؤكّد', tone: 'accepted' },
    delivering: { icon: 'truck', label: 'قيد التسليم', tone: 'delivering' },
    delivered: { icon: 'check', label: 'استلمت شركة التوصيل', tone: 'delivered' },
    declined: { icon: 'x', label: 'اعتذرت عن الطلب', tone: 'declined' },
    expired: { icon: 'clock', label: 'انتهت المهلة', tone: 'expired' }
  };
  const statusFor = order => statusMeta[order.status] || { icon: 'alert', label: 'حالة غير متاحة', tone: 'neutral' };
  const pending = list => list.filter(order => order.status === 'pending');
  const active = list => list.filter(order => ['accepted', 'delivering'].includes(order.status));
  const closed = list => list.filter(order => ['delivered', 'declined', 'expired'].includes(order.status));
  const allOrders = () => state === 'empty' ? [] : orders;
  const invalidDateRange = () => Boolean(dateFrom && dateTo && dateFrom > dateTo);
  const advancedFiltersActive = () => categoryFilter !== 'all' || Boolean(dateFrom || dateTo);
  const matchesAdvancedFilters = order => {
    if (categoryFilter !== 'all' && order.category !== categoryFilter) return false;
    if (dateFrom && order.date < dateFrom) return false;
    if (dateTo && order.date > dateTo) return false;
    return true;
  };
  const scopedOrders = () => invalidDateRange() ? [] : allOrders().filter(matchesAdvancedFilters);
  const visibleOrders = () => {
    const list = scopedOrders();
    if (filter === 'pending') return pending(list);
    if (filter === 'active') return active(list);
    if (filter === 'closed') return closed(list);
    return list;
  };
  const selectedOrder = () => orders.find(order => order.id === selectedId);

  const header = () => `<header class="supplier-orders-topbar supplier-surface-header">
    <button type="button" class="supplier-orders-back supplier-surface-header__back" data-action="back" aria-label="العودة إلى مساحة المورد">${ico('arrowRight', 21)}</button>
    <div class="supplier-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span class="supplier-surface-header__brand--word">Spary</span>'}</div>
    <div class="supplier-surface-header__actions"><button type="button" class="surface-top-action surface-top-action--accent surface-top-action--notification" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${ico('bell', 19)}<span class="cart-badge notification-badge">3</span></button></div>
  </header>`;

  const hero = list => {
    const count = pending(list).length;
    return `<section class="supplier-orders-hero" aria-labelledby="supplier-orders-hero-title"><span class="supplier-orders-hero__watermark" aria-hidden="true">${ico('clipboard', 166)}</span><div><h2 id="supplier-orders-hero-title">قرارك السريع، <em>يبني الثقة.</em></h2><p>راجع طلب التاجر، أكّد التوفّر أو اعتذر خلال ${SUPPLIER_RESPONSE_WINDOW_MINUTES} دقيقة من أوقات العمل، ثم سلّم القطع لشركة التوصيل المعتمدة فقط.</p><span class="supplier-orders-hero__note">${ico(count ? 'clock' : 'check', 16)}${count ? `${count} بانتظار ردّك · ابدأ بالأقرب لانتهاء المهلة` : 'الطابور هادئ · سننبهك عند وصول طلب جديد'}</span></div></section>`;
  };

  const summary = list => {
    const completed = list.filter(order => order.status === 'delivered');
    const totalSales = completed.reduce((sum, order) => sum + Number(order.total || 0), 0);
    return `<div class="supplier-orders-summary" aria-label="ملخص طلبات التجار"><span><b>${pending(list).length}</b><small>بانتظار ردّك</small></span><i aria-hidden="true"></i><span><b>${active(list).length}</b><small>قيد التوريد</small></span><i aria-hidden="true"></i><span><b>${closed(list).length}</b><small>أُغلقت</small></span><i aria-hidden="true"></i><span class="supplier-orders-summary__sales"><b dir="ltr">${totalSales.toLocaleString('en-US')} <i>د.أ</i></b><small>المبيعات</small></span></div>`;
  };

  const filters = list => `<nav class="supplier-orders-filters" aria-label="فلترة طلبات التجار" role="tablist">${[
    ['all', 'كل الطلبات', list.length],
    ['pending', 'بانتظار ردّي', pending(list).length],
    ['active', 'قيد التوريد', active(list).length],
    ['closed', 'مغلقة', closed(list).length]
  ].map(([value, label, count]) => `<button type="button" role="tab" aria-selected="${filter === value}" data-action="filter" data-value="${value}">${label}<small>${count}</small></button>`).join('')}</nav>`;

  const advancedFilters = () => `<section class="supplier-orders-filter-panel" aria-labelledby="supplier-orders-filter-title"><div class="supplier-orders-filter-head"><div><span>${ico('clock', 14)}تضييق السجل</span><h2 id="supplier-orders-filter-title">فلاتر التوريد</h2></div>${advancedFiltersActive() ? '<button type="button" class="supplier-orders-filter-clear" data-action="clear-advanced-filters">مسح الكل</button>' : ''}</div><div class="supplier-orders-filter-fields"><label class="supplier-orders-filter-field"><span>من تاريخ</span><input type="date" data-filter-field="from" value="${esc(dateFrom)}"${dateTo ? ` max="${esc(dateTo)}"` : ''} aria-label="طلبات من تاريخ"></label><label class="supplier-orders-filter-field"><span>إلى تاريخ</span><input type="date" data-filter-field="to" value="${esc(dateTo)}"${dateFrom ? ` min="${esc(dateFrom)}"` : ''} aria-label="طلبات إلى تاريخ"></label><label class="supplier-orders-filter-field supplier-orders-filter-field--category"><span>الفئات</span><select data-filter-field="category" aria-label="فئات الطلبات"><option value="all">كل الفئات</option>${categories.map(category => `<option value="${esc(category)}"${categoryFilter === category ? ' selected' : ''}>${esc(category)}</option>`).join('')}</select></label></div>${invalidDateRange() ? `<p class="supplier-orders-filter-error" role="alert">تاريخ البداية يجب أن يسبق تاريخ النهاية.</p>` : `<p class="supplier-orders-filter-hint">اختَر فترة زمنية وفئة حتى تراجع المبيعات الأقرب لك.</p>`}</section>`;

  const deadline = order => `<div class="supplier-order-deadline"><span>${ico('clock', 15)}<span><b>${order.status === 'pending' ? `مهلة الرد: ${SUPPLIER_RESPONSE_WINDOW_MINUTES} دقيقة من أوقات العمل` : 'المهلة محفوظة في السجل'}</b><small>${order.status === 'pending' ? 'التذكير تلقائي بعد 10 دقائق عمل' : 'قرارك موثّق ضمن سجل الطلب'}</small></span></span>${order.status === 'pending' ? `<strong>${order.remaining}</strong>` : `<strong class="supplier-order-deadline__done">✓</strong>`}</div>`;

  const cardActions = order => {
    if (state === 'offline') return `<div class="supplier-order-actions"><button type="button" class="supplier-orders-secondary" data-action="open-detail" data-id="${order.id}">عرض التفاصيل${ico('chevron', 15)}</button></div>`;
    if (order.status === 'pending') return `<div class="supplier-order-actions"><button type="button" class="supplier-orders-primary" data-action="open-detail" data-id="${order.id}">راجع الطلب${ico('chevron', 15)}</button></div>`;
    if (['accepted', 'delivering'].includes(order.status)) return `<div class="supplier-order-actions"><button type="button" class="supplier-orders-primary" data-action="open-detail" data-id="${order.id}">${order.status === 'accepted' ? 'تسليم لشركة التوصيل' : 'تأكيد استلام شركة التوصيل'}${ico('chevron', 15)}</button></div>`;
    return `<div class="supplier-order-actions"><button type="button" class="supplier-orders-secondary" data-action="open-detail" data-id="${order.id}">عرض التفاصيل${ico('chevron', 15)}</button></div>`;
  };

  const card = order => {
    const meta = statusFor(order);
    const pendingOrder = order.status === 'pending';
    return `<article class="supplier-order-card supplier-order-card--${meta.tone}${pendingOrder ? ' is-near-limit' : ''}" data-order-id="${order.id}">
      <div class="supplier-order-card__head"><div><span class="supplier-order-number">طلب <b>${esc(order.id)}</b></span><span class="supplier-order-status supplier-order-status--${meta.tone}">${ico(meta.icon, 13)}${meta.label}</span></div><time>${esc(order.when)}</time></div>
      <div class="supplier-order-merchant"><span class="supplier-order-merchant__avatar" aria-hidden="true">${esc(order.merchant.slice(0, 1))}</span><div><b>${esc(order.merchant)}</b><small>${esc(order.area)} · تاجر مقبول</small></div></div>
      <div class="supplier-order-part"><span class="supplier-order-part__media"><img src="${order.image}" alt="" loading="lazy"></span><div><b>${esc(order.item)}</b><small dir="ltr">${esc(order.fit)}</small><span class="supplier-order-part__meta"><i>${esc(order.category)}</i><strong>${esc(order.qty)}</strong></span></div></div>
      ${total(order)}
      ${pendingOrder ? deadline(order) : order.status === 'delivered' ? '' : `<p class="supplier-order-result">${ico(meta.icon, 15)}${order.status === 'accepted' ? 'تم تأكيد الطلب. جهّز القطع وسلّمها لشركة التوصيل المعتمدة فقط.' : order.status === 'delivering' ? 'تسلّمت شركة التوصيل الطلب، وستبقى الحالة محفوظة هنا.' : order.status === 'declined' ? 'اعتذرت عن الطلب، وأُبلغ التاجر ليبحث عن مورد بديل.' : 'انتهت مهلة القرار دون تأكيد الطلب.'}</p>`}
      ${cardActions(order)}
    </article>`;
  };

  const total = order => `<div class="supplier-order-total"><span>الإجمالي التقديري</span><strong>${esc(order.total)} <small>د.أ</small></strong></div>`;

  const empty = filtered => `<section class="supplier-orders-empty" role="status"><span>${ico(filtered ? 'clipboard' : 'bell', 28)}</span><h2>${filtered ? 'ما في طلبات بهالفلاتر' : 'طابورك هادئ حاليًا'}</h2><p>${filtered ? 'جرّب تغيير التاريخ أو الفئة، أو امسح الفلاتر حتى تشوف باقي السجل.' : `عندما يرسل تاجر مقبول طلبًا جديدًا، سيظهر هنا مع مهلة رد تبلغ ${SUPPLIER_RESPONSE_WINDOW_MINUTES} دقيقة.`}</p>${filtered ? `<button type="button" class="supplier-orders-secondary" data-action="clear-advanced-filters">مسح الفلاتر${ico('chevron', 15)}</button>` : `<button type="button" class="supplier-orders-secondary" data-action="catalog">راجع الكتالوج${ico('chevron', 15)}</button>`}</section>`;

  const offline = () => `<div class="supplier-orders-offline" role="status">${ico('wifi', 16)}<span><b>أنت دون اتصال</b><small>نعرض آخر نسخة محفوظة للقراءة فقط. لا نرسل قبولًا أو اعتذارًا حتى يعود الاتصال.</small></span><button type="button" data-action="retry">حاول مرة ثانية</button></div>`;

  const runtime = runtimeState => {
    const copy = {
      loading: ['clock', 'عم نجهّز طلبات التجار', 'ثواني وبنجيب آخر الطلبات وحالاتها من حسابك.', 'جارٍ التحميل…'],
      permission: ['shield', 'طلبات التجار للمورد المقبول فقط', 'لا يمكن فتح طابور الطلبات قبل قبول صفة المورد من الإدارة.', 'راجع حسابي'],
      error: ['alert', 'ما قدرنا نفتح الطلبات', 'صار عطل مؤقت، وما غيّرنا أي حالة. جرّب مرة ثانية.', 'إعادة المحاولة'],
      customer: ['shield', 'طلبات المورد غير ظاهرة للزبون', 'أنت في تجربة الزبون، لذلك لا نعرض طلبات التجار أو بيانات المورد هنا.', 'أتسوّق لنفسي']
    }[runtimeState];
    const action = runtimeState === 'permission' ? 'account' : runtimeState === 'customer' ? 'shop' : 'retry';
    return `<main class="supplier-orders-runtime supplier-orders-runtime--${runtimeState}" role="${runtimeState === 'error' ? 'alert' : 'status'}"><span class="supplier-orders-runtime__icon">${ico(copy[0], 31)}</span><h2>${copy[1]}</h2><p>${copy[2]}</p><button type="button" class="supplier-orders-primary" data-action="${action}">${copy[3]}${ico('chevron', 16)}</button>${runtimeState === 'customer' ? '<button type="button" class="supplier-orders-secondary supplier-orders-runtime-secondary" data-action="account">العودة إلى حسابي</button>' : ''}</main>`;
  };

  const skeleton = () => `<main class="supplier-orders-skeleton" aria-label="جارٍ تحميل طلبات التجار" aria-busy="true"><i class="line line--short"></i><i class="line"></i><i class="hero"></i><i class="line line--short"></i><div class="chips"><i></i><i></i><i></i></div>${[1, 2].map(() => '<div class="card"><i></i><span><b></b><small></small><em></em></span></div>').join('')}<p>عم نحمّل آخر حالة للطلبات…</p></main>`;

  const detail = order => {
    if (!order) return '';
    const meta = statusFor(order);
    const pendingOrder = order.status === 'pending';
    const acceptedOrder = order.status === 'accepted';
    const deliveringOrder = order.status === 'delivering';
    const detailNote = order.status === 'delivered' ? 'استلمت شركة التوصيل الطلب. تبقى تفاصيل الدفع أو النقص أو التالف بالاتفاق التشغيلي خارج المنصة.' : ['declined', 'expired'].includes(order.status) ? 'هذه حالة نهائية؛ لا يمكن إعادة فتح القرار من هذه الصفحة.' : 'سلّم الطلب لشركة التوصيل المعتمدة فقط، بينما يبقى التواصل والدفع خارج المنصة.';
    const actions = state === 'offline' ? '<p class="supplier-order-detail-note">أنت دون اتصال؛ نعرض التفاصيل فقط ولا نرسل أي قرار حتى تعود الشبكة.</p>' : declineConfirm ? `<div class="supplier-orders-confirm" role="alert"><b>متأكد من الاعتذار؟</b><span>سنبلغ التاجر ليبحث عن مورد بديل. لا يمكن التراجع عن القرار هنا.</span><div><button type="button" class="supplier-orders-secondary" data-action="cancel-decline">رجوع</button><button type="button" class="supplier-orders-danger" data-action="confirm-decline" data-id="${order.id}">نعم، اعتذر</button></div></div>` : pendingOrder ? `<div class="supplier-order-detail-actions"><button type="button" class="supplier-orders-secondary" data-action="decline">اعتذر عن الطلب</button><button type="button" class="supplier-orders-primary" data-action="accept" data-id="${order.id}">${ico('check', 16)}تأكيد التوفّر</button></div>` : acceptedOrder ? `<div class="supplier-order-detail-actions supplier-order-detail-actions--single"><button type="button" class="supplier-orders-primary" data-action="handoff" data-id="${order.id}">${ico('truck', 16)}تسليم الطلب لشركة التوصيل</button></div>` : deliveringOrder ? `<div class="supplier-order-detail-actions supplier-order-detail-actions--single"><button type="button" class="supplier-orders-primary" data-action="delivered" data-id="${order.id}">${ico('check', 16)}تأكيد استلام شركة التوصيل</button></div>` : '';
    return `<div class="supplier-orders-backdrop" data-action="close-detail"></div><section class="supplier-orders-detail" role="dialog" aria-modal="true" aria-labelledby="supplier-order-detail-title"><div class="supplier-orders-detail__handle" aria-hidden="true"></div><header><div><span>تفاصيل الطلب</span><h2 id="supplier-order-detail-title">طلب ${esc(order.id)}</h2></div><button type="button" class="supplier-orders-detail__close" data-action="close-detail" aria-label="إغلاق">${ico('x', 20)}</button></header><div class="supplier-orders-detail__status supplier-order-status--${meta.tone}">${ico(meta.icon, 15)}${meta.label}<small>${esc(order.when)}</small></div><div class="supplier-orders-detail__merchant"><span class="supplier-order-merchant__avatar">${esc(order.merchant.slice(0, 1))}</span><div><b>${esc(order.merchant)}</b><small>${esc(order.area)} · تاجر مقبول</small></div></div><div class="supplier-orders-detail__part"><img src="${order.image}" alt=""><div><b>${esc(order.item)}</b><small dir="ltr">${esc(order.fit)}</small><span>${esc(order.qty)}</span></div></div>${total(order)}${pendingOrder ? deadline(order) : `<p class="supplier-order-detail-note">${detailNote}</p>`}${actions}<p class="supplier-order-detail-privacy">${ico('shield', 14)}لا نعرض هذه البيانات للزبون؛ المورد وأسعاره محجوبون عن تجربة الشراء.</p></section>`;
  };

  const content = () => {
    const list = scopedOrders();
    const visible = visibleOrders();
    const filtered = filter !== 'all' || advancedFiltersActive() || invalidDateRange();
    return `<main class="supplier-orders-main"><section class="supplier-orders-content">${hero(list)}${state === 'offline' ? offline() : ''}${summary(list)}<div class="supplier-orders-list-head"><div><span>سجل التوريد</span><h2>طلبات التجار <em>بخطوتك التالية.</em></h2></div><small>${visible.length.toLocaleString('en-US')} طلب</small></div>${filters(list)}${advancedFilters()}<section class="supplier-orders-list" aria-label="قائمة طلبات التجار" aria-live="polite">${visible.length ? visible.map(card).join('') : empty(filtered)}</section></section></main>`;
  };

  const dock = () => `<nav class="dock supplier-orders-dock" aria-label="تنقل المورد"><button class="nav-item" type="button" data-action="catalog">${ico('box', 22)}<span class="nav-label">الكتالوج</span></button><button class="nav-item" type="button" data-action="offers">${ico('tag', 22)}<span class="nav-label">العروض</span></button><button class="nav-item nav-home" type="button" data-action="home"><span class="home-disc">${ico('store', 40)}</span><span class="nav-label">المورد</span></button><button class="nav-item" type="button" data-action="orders" aria-current="page">${ico('clipboard', 22)}<span class="nav-label">الطلبات</span></button><button class="nav-item" type="button" data-action="account">${ico('user', 22)}<span class="nav-label">حسابي</span></button></nav>`;

  function render() {
    const scrollTop = app.querySelector('.supplier-orders-scroll')?.scrollTop || 0;
    const filterScroll = app.querySelector('.supplier-orders-filters')?.scrollLeft || 0;
    const previousDetail = app.querySelector('.supplier-orders-detail');
    const detailScroll = previousDetail?.scrollTop || 0;
    const focused = app.contains(document.activeElement) ? document.activeElement.dataset : {};
    const protectedView = isCustomerView || state === 'permission';
    let body = isCustomerView ? runtime('customer') : state === 'loading' ? skeleton() : state === 'permission' || state === 'error' ? runtime(state) : content();
    const selected = selectedOrder();
    app.innerHTML = `<div class="supplier-orders-shell${protectedView ? ' is-runtime' : ''}"><div class="supplier-orders-scroll" ${selected ? 'inert' : ''}>${protectedView ? body : `${header()}${body}`}</div>${protectedView ? '' : dock()}${selected ? detail(selected) : ''}${toast ? `<div class="supplier-orders-feedback" role="status">${ico('check', 16)}<span>${esc(toast)}</span></div>` : ''}<p class="supplier-orders-sr-only" aria-live="polite">${esc(announcement)}</p></div>`;
    app.querySelector('.supplier-orders-scroll').scrollTop = scrollTop;
    const filterStrip = app.querySelector('.supplier-orders-filters');
    if (filterStrip) filterStrip.scrollLeft = filterScroll;
    const navigation = app.querySelector('.supplier-orders-dock');
    if (navigation) navigation.inert = Boolean(selected);
    const dialog = app.querySelector('.supplier-orders-detail');
    if (dialog) {
      dialog.scrollTop = detailScroll;
      const focusTarget = declineConfirm ? dialog.querySelector('[data-action="cancel-decline"]') : dialog.querySelector(`[data-action="${focused.action === 'cancel-decline' ? 'decline' : 'close-detail'}"]`);
      focusTarget?.focus({ preventScroll: true });
      if (declineConfirm || focused.action === 'cancel-decline') focusTarget?.scrollIntoView({ block: 'nearest' });
    } else {
      const control = previousDetail ? app.querySelector(`[data-action="open-detail"][data-id="${detailTriggerId}"]`) : [...app.querySelectorAll('[data-action]')].find(node => node.dataset.action === focused.action && node.dataset.id === focused.id && node.dataset.value === focused.value);
      (control || (previousDetail ? app.querySelector('[data-action="filter"][aria-selected="true"]') : null))?.focus({ preventScroll: true });
    }
  }

  const say = message => { toast = message; announcement = message; clearTimeout(toastTimer); render(); toastTimer = window.setTimeout(() => { toast = ''; render(); }, 3800); };
  const route = path => window.location.assign(new URL(path, location.href).toString());

  app.addEventListener('keydown', event => {
    const dialog = app.querySelector('.supplier-orders-detail');
    if (!dialog) return;
    if (event.key === 'Escape') { selectedId = null; declineConfirm = false; render(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('button')].filter(button => !button.disabled);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const id = button.dataset.id;
    if (action === 'filter') { filter = button.dataset.value || 'all'; selectedId = null; declineConfirm = false; render(); return; }
    if (action === 'clear-advanced-filters') { categoryFilter = 'all'; dateFrom = ''; dateTo = ''; selectedId = null; declineConfirm = false; render(); return; }
    if (action === 'open-detail') { detailTriggerId = id; selectedId = id; declineConfirm = false; toast = ''; clearTimeout(toastTimer); render(); return; }
    if (action === 'close-detail') { selectedId = null; declineConfirm = false; render(); return; }
    if (action === 'decline') { declineConfirm = true; render(); return; }
    if (action === 'cancel-decline') { declineConfirm = false; render(); return; }
    const order = orders.find(item => item.id === id);
    if (state === 'offline' && ['accept', 'confirm-decline', 'handoff', 'delivered'].includes(action)) return;
    if (action === 'accept' && order) { order.status = 'accepted'; selectedId = null; say('تم تأكيد توفّر القطع، وبلغنا التاجر.'); return; }
    if (action === 'confirm-decline' && order) { order.status = 'declined'; selectedId = null; declineConfirm = false; say('اعتذرت عن الطلب، وبلغنا التاجر بخيار مورد بديل.'); return; }
    if (action === 'handoff' && order) { order.status = 'delivering'; selectedId = null; say('تم حفظ تسليم الطلب لشركة التوصيل.'); return; }
    if (action === 'delivered' && order) { order.status = 'delivered'; selectedId = null; say('تم تسجيل استلام شركة التوصيل.'); return; }
    if (action === 'retry') { state = 'loading'; render(); window.setTimeout(() => { state = 'default'; say('رجعنا آخر طلبات التجار.'); }, 700); return; }
    if (action === 'notifications') { route('../SH-07-notifications/index.html?from=header&role=supplier'); return; }
    if (action === 'back' || action === 'home') { route('../SUP-02-supplier-space/index.html'); return; }
    if (action === 'catalog') { route('../SUP-03-supplier-catalog/index.html?from=supplier-orders'); return; }
    if (action === 'offers') { route('../SUP-06-supplier-offers/index.html?from=supplier-orders'); return; }
    if (action === 'account') { route('../SH-05-account/index.html?state=logged&from=supplier-orders'); return; }
    if (action === 'shop') { route('../../index.html#as=customer'); return; }
    if (action === 'orders') { say('أنت في طلبات التجار الآن.'); }
  });

  app.addEventListener('change', event => {
    const field = event.target.closest('[data-filter-field]');
    if (!field) return;
    if (field.dataset.filterField === 'category') categoryFilter = field.value || 'all';
    if (field.dataset.filterField === 'from') dateFrom = field.value || '';
    if (field.dataset.filterField === 'to') dateTo = field.value || '';
    selectedId = null;
    declineConfirm = false;
    render();
  });

  render();
})();
