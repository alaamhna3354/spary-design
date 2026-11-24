(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const allowedStates = ['pending', 'alternative', 'confirmed', 'shipping', 'delivered', 'undeliverable', 'cancelled', 'part-cancelled', 'guest', 'empty', 'loading', 'error', 'offline'];
  let state = allowedStates.includes(params.get('state')) ? params.get('state') : 'shipping';
  let cancelOpen = '';
  let helpOpen = false;
  const app = document.querySelector('#order-detail-app');

  const orderItems = window.SparyShopping?.read('order')?.items?.filter(entry => L.some(item => item.id === entry.id)).map(entry => ({...entry,merchant:L.find(item => item.id === entry.id).tr})) || [
    { id: 1, merchant: 'nash', area: 'رأس العين' },
    { id: 2, merchant: 'saleem', area: 'ماركا' },
    { id: 13, merchant: 'saleem', area: 'ماركا' },
  ];
  const merchants = {
    nash: { name: 'مركز النشامى لقطع الكوري', area: 'عمّان — رأس العين', phone: '079 000 1184' },
    saleem: { name: 'قطع غيار أبو سليم', area: 'عمّان — ماركا', phone: '078 000 2290' },
  };

  const safe = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const format = value => Number(value).toFixed(2);
  const icon = (name, size = 20) => ic(name, size);
  const product = id => L.find(item => item.id === id);
  const productTitle = item => nm(item.n).name;
  const productImage = item => item.pic ? `../../assets/${item.pic}` : img(nm(item.n).img, item.bg, item.id);
  const priceOf = entry => entry ? lp(product(entry.id)) * (entry.qty || 1) : 0;
  const total = orderItems.reduce((sum, entry) => sum + priceOf(entry), 0);
  const partTotal = total - priceOf(orderItems[0]);

  const updateUrl = nextState => {
    const next = new URL(location.href);
    next.searchParams.set('state', nextState);
    history.replaceState({}, '', next);
  };
  const go = path => location.assign(path);
  const setState = nextState => {
    state = nextState;
    cancelOpen = '';
    helpOpen = false;
    updateUrl(nextState);
    render();
    app.scrollTop = 0;
  };

  function statusMeta() {
    if (state === 'offline') return { label: 'آخر حالة محفوظة', hint: 'قيد التوصيل', tone: 'offline', icon: 'globe' };
    if (state === 'alternative') return { label: 'بانتظار اختيارك', hint: 'تاجر بديل للجزء المتأثر', tone: 'pending', icon: 'clock' };
    if (state === 'confirmed') return { label: 'مؤكّد بالكامل', hint: 'جاهز للإرسال', tone: 'confirmed', icon: 'check' };
    if (state === 'shipping') return { label: 'قيد التوصيل', hint: 'الطلب بالطريق', tone: 'shipping', icon: 'truck' };
    if (state === 'delivered') return { label: 'تمّ التسليم', hint: 'وصل طلبك', tone: 'delivered', icon: 'check' };
    if (state === 'undeliverable') return { label: 'تعذّر التسليم', hint: 'بانتظار معالجة الحالة', tone: 'error', icon: 'alert' };
    if (state === 'cancelled') return { label: 'ملغى', hint: 'أُلغي الطلب كاملًا', tone: 'cancelled', icon: 'x' };
    if (state === 'part-cancelled') return { label: 'محدّث', hint: 'أُلغي جزء من الطلب', tone: 'cancelled', icon: 'x' };
    return { label: 'معلّق', hint: 'بانتظار تأكيد التجار', tone: 'pending', icon: 'clock' };
  }

  function itemState(entry) {
    if (state === 'offline') return 'shipping';
    if (state === 'part-cancelled') return entry.id === 1 ? 'cancelled' : 'confirmed';
    if (state === 'cancelled') return 'cancelled';
    if (state === 'undeliverable') return entry.id === 1 ? 'undeliverable' : 'delivered';
    if (state === 'delivered') return 'delivered';
    if (state === 'shipping') return 'shipping';
    if (state === 'confirmed') return 'confirmed';
    if (state === 'alternative') return entry.id === 1 ? 'alternative' : 'confirmed';
    return entry.id === 1 ? 'pending' : 'confirmed';
  }

  function itemMeta(value) {
    const values = {
      pending: { label: 'بانتظار الرد', hint: 'مهلة التاجر', tone: 'pending', icon: 'clock' },
      alternative: { label: 'بانتظار اختيارك', hint: 'الجزء المتأثر', tone: 'pending', icon: 'alert' },
      confirmed: { label: 'مؤكّدة', hint: 'أكّد التاجر', tone: 'confirmed', icon: 'check' },
      shipping: { label: 'قيد التوصيل', hint: 'مع شركة التوصيل', tone: 'shipping', icon: 'truck' },
      delivered: { label: 'تمّ التسليم', hint: 'وصلت القطعة', tone: 'delivered', icon: 'check' },
      undeliverable: { label: 'تعذّر التسليم', hint: 'حالة من شركة التوصيل', tone: 'error', icon: 'alert' },
      cancelled: { label: 'ملغاة', hint: 'لا تُرسل للتوصيل', tone: 'cancelled', icon: 'x' },
    };
    return values[value] || values.pending;
  }

  function topbar() {
    const privateState = ['guest', 'empty', 'loading', 'error'].includes(state);
    const meta = statusMeta();
    const heading = state === 'guest' ? 'طلبك محفوظ بحسابك.' : state === 'loading' ? 'نجيب آخر تفاصيل طلبك.' : state === 'error' ? 'نرجّع لك صورة الطلب.' : state === 'alternative' ? 'طلبك بحاجة لقرار.' : state === 'delivered' ? 'وصلت القطع.' : state === 'cancelled' ? 'كل شي واضح.' : state === 'undeliverable' ? 'صار تأخير بالتسليم.' : 'كل مرحلة إلها تحديث.';
    const copy = state === 'guest' ? 'سجّل دخولك حتى نشوف تفاصيل طلبك بأمان.' : state === 'loading' ? 'نحافظ على آخر سياق معروف بدون ما نغيّر حالة الطلب.' : state === 'error' ? 'صار عطل مؤقت؛ جرّب مرة ثانية وبتضل الحالة محفوظة.' : state === 'alternative' ? 'افتح قرار البديل قبل ما نرسل الطلب للتوصيل.' : state === 'delivered' ? 'راجع القطع والتاجر والدفع عند الاستلام.' : state === 'cancelled' ? 'حفظنا القرار حتى تعرف شو صار بكل جزء.' : state === 'undeliverable' ? 'نوضح آخر تحديث بدون وعد بموعد جديد.' : 'من تأكيد التاجر لحد بابك، كل تحديث بمكانه.';
    const context = state === 'guest' ? 'الدخول مطلوب' : state === 'empty' ? 'ما في طلب' : state === 'loading' ? 'تحديث الطلب' : state === 'error' ? 'آخر حالة محفوظة' : `<b dir="ltr">طلب 1042</b> · 3 قطع · عمّان`;
    const status = privateState ? '' : `<span class="detail-topbar__status detail-topbar__status--${meta.tone}">${icon(meta.icon, 13)}${meta.label} · ${meta.hint}</span>`;
    return `<header class="detail-topbar">
      <div class="detail-topbar__row"><div class="detail-topbar__brand" aria-label="Spary">${LOCKUP}</div><div class="detail-topbar__actions"><button class="detail-topbar__action" type="button" data-action="back" aria-label="رجوع">${icon('back', 20)}</button><button class="detail-topbar__action detail-topbar__notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${icon('bell', 19)}<span>3</span></button></div></div>
      <div class="detail-topbar__copy"><h1>${heading}</h1><p>${copy}</p><span class="detail-topbar__context">${context}</span>${status}</div>
    </header>`;
  }

  function timeline() {
    const current = { pending: 1, alternative: 1, confirmed: 2, shipping: 2, delivered: 3, undeliverable: 2, cancelled: 1, 'part-cancelled': 1 }[state] || 1;
    const labels = [
      ['أُرسل الطلب', 'وصل الطلب للتجار'],
      ['تأكّدت الأجزاء', state === 'alternative' ? 'بانتظار قرارك' : 'ردود التجار مكتملة'],
      ['قيد التوصيل', state === 'confirmed' ? 'جاهز للإرسال' : 'مع شركة التوصيل'],
      ['تمّ التسليم', 'وصلت القطع'],
    ];
    const terminal = ['alternative', 'undeliverable', 'cancelled', 'part-cancelled'].includes(state);
    return `<ol class="detail-timeline" aria-label="خط سير الطلب">${labels.map(([label, hint], index) => {
      const done = index < current || state === 'delivered';
      const active = index === current && !['delivered', 'cancelled', 'part-cancelled'].includes(state);
      const isTerminal = terminal && index === current;
      return `<li class="${done ? 'is-done' : ''} ${active ? 'is-active' : ''} ${isTerminal ? 'is-terminal' : ''}" ${active ? 'aria-current="step"' : ''}><span>${done ? icon('check', 11) : isTerminal ? icon(state === 'alternative' ? 'alert' : 'x', 11) : index + 1}</span><div><b>${label}</b><small>${hint}</small></div></li>`;
    }).join('')}</ol>`;
  }

  function statusCard() {
    const meta = statusMeta();
    return `<section class="detail-status-card detail-status-card--${meta.tone}" aria-labelledby="detail-status-title"><div class="detail-status-card__head"><div><span>طلب رقم <b dir="ltr">1042</b></span><h2 id="detail-status-title">${meta.hint}</h2></div><strong>${icon(meta.icon, 13)}${meta.label}</strong></div><div class="detail-status-card__summary"><span>${icon('box', 14)}3 قطع</span><span>${icon('pin', 14)}عمّان</span><span>${icon('cash', 14)}عند الاستلام</span></div>${timeline()}</section>`;
  }

  function deliveryPanel() {
    if (state === 'offline') return `<section class="detail-delivery detail-delivery--offline" role="status"><div class="detail-delivery__head"><span>${icon('globe', 18)}</span><div><h2>آخر تحديث محفوظ</h2><p>نعرض آخر حالة موثوقة فقط. ما فينا نثبت تحديثًا جديدًا أو نغيّر قرار الإلغاء قبل عودة الاتصال.</p></div></div></section>`;
    const panels = {
      pending: { tone: 'pending', icon: 'clock', title: 'التوصيل ما بدأ بعد', copy: 'الطلب ينتظر ردّ الجزء المعلّق. ما منرسل أي جزء للتوصيل قبل اكتمال التأكيد.' },
      alternative: { tone: 'pending', icon: 'alert', title: 'التوصيل متوقف على قرارك', copy: 'اختَر تاجرًا بديلًا أو ألغِ الطلب كاملًا من شاشة القرار. الأجزاء المؤكدة محفوظة.' },
      confirmed: { tone: 'good', icon: 'check', title: 'الطلب جاهز للإرسال', copy: 'اكتملت ردود التجار. يظهر تحديث شركة التوصيل بعد إرسال الطلب كاملًا.' },
      shipping: { tone: 'shipping', icon: 'truck', title: 'الطلب مع شركة التوصيل', copy: 'آخر حالة وصلتنا من المصدر. ما منعرض موقع مندوب أو وقت وصول غير مثبت.' },
      delivered: { tone: 'good', icon: 'check', title: 'تمّ التسليم', copy: 'وصلت القطع. أي إرجاع لاحق يرتبط بالقطعة المعنية ويتابع في مسار الإرجاع.' },
      undeliverable: { tone: 'error', icon: 'alert', title: 'تعذّر التسليم', copy: 'وصلتنا حالة تعذّر التسليم من شركة التوصيل. راجع المساعدة قبل اتخاذ خطوة جديدة.' },
      cancelled: { tone: 'cancelled', icon: 'x', title: 'أُلغي قبل التوصيل', copy: 'ما رح يطلع أي جزء للتوصيل. إذا بدك القطعة، ابدأ طلبًا جديدًا.' },
      'part-cancelled': { tone: 'cancelled', icon: 'swap', title: 'باقي الأجزاء مستمرة', copy: 'أُلغي الجزء المحدد قبل استلام المندوب، وباقي أجزاء الطلب بقيت ظاهرة بحالتها.' },
    };
    const panel = panels[state] || panels.pending;
    const action = state === 'alternative' ? `<a class="detail-delivery__link" href="../CUS-08-alternative/index.html?state=default&amp;reason=declined">افتح قرار البديل ${icon('chev', 14)}</a>` : state === 'undeliverable' ? `<button type="button" class="detail-delivery__link" data-action="help">اعرف طريق المساعدة ${icon('chev', 14)}</button>` : '';
    return `<section class="detail-delivery detail-delivery--${panel.tone}" aria-labelledby="delivery-title"><div class="detail-delivery__head"><span>${icon(panel.icon, 18)}</span><div><h2 id="delivery-title">${panel.title}</h2><p>${panel.copy}</p></div></div>${action}${helpOpen ? `<div class="detail-help-panel" aria-labelledby="help-title"><b id="help-title">مساعدة بالطلب</b><p>ابدأ بصاحب المحل عند الحاجة، ثم استخدم قناة دعم Spary المعتمدة من حسابك إذا بقيت المشكلة.</p><button type="button" data-action="help-back">إغلاق</button></div>` : ''}</section>`;
  }

  function merchantGroups() {
    const groups = new Map();
    orderItems.forEach(entry => {
      if (!groups.has(entry.merchant)) groups.set(entry.merchant, []);
      groups.get(entry.merchant).push(entry);
    });
    return [...groups.entries()];
  }

  function itemRow(entry) {
    const item = product(entry.id);
    const value = itemState(entry);
    const meta = itemMeta(value);
    const canAlternative = value === 'alternative';
    return `<div class="detail-item detail-item--${meta.tone}"><img src="${productImage(item)}" alt="${safe(productTitle(item))}"><div class="detail-item__copy"><b>${safe(productTitle(item))}</b><small>${safe(item.cars)}</small><span>الكمية: <strong>${entry.qty || 1}</strong></span></div><div class="detail-item__side"><b dir="ltr">${format(priceOf(entry))} <small>د.أ</small></b><span class="detail-item__state">${icon(meta.icon, 12)}${meta.label}</span>${canAlternative ? `<a href="../CUS-08-alternative/index.html?state=default&amp;reason=declined">اختَر بديلًا</a>` : ''}</div></div>`;
  }

  function merchantGroup(merchantId, entries) {
    const merchant = TR[merchantId] || merchants[merchantId];
    const states = entries.map(itemState);
    const groupTone = states.includes('undeliverable') ? 'error' : states.includes('alternative') || states.includes('pending') ? 'pending' : states.includes('cancelled') ? 'cancelled' : state === 'shipping' || state === 'offline' ? 'shipping' : 'confirmed';
    const phone = merchant.phone.replace(/\s/g, '');
    return `<article class="detail-merchant detail-merchant--${groupTone}"><header class="detail-merchant__head"><span class="detail-merchant__icon">${icon('store', 17)}</span><div><h3>${safe(merchant.name)}</h3><small>${safe(merchant.area)} · ${entries.length} ${entries.length === 1 ? 'قطعة' : 'قطع'}</small></div><a class="detail-merchant__phone" href="tel:${phone}" aria-label="اتصل بـ${safe(merchant.name)}">${icon('phone', 15)}اتصل</a></header><div class="detail-items">${entries.map(itemRow).join('')}</div></article>`;
  }

  function partsSection() {
    return `<section class="detail-parts" aria-labelledby="parts-title"><div class="detail-section-head"><div><h2 id="parts-title">كل جزء بمكانه</h2><p>الطلب واحد، لكن كل تاجر مسؤول عن قطعه.</p></div><span>3 قطع · 2 تجار</span></div><div class="detail-merchants">${merchantGroups().map(([id, entries]) => merchantGroup(id, entries)).join('')}</div><p class="detail-contact-note">${icon('phone', 14)} تقدر تتصل بالتاجر من حساب الزبون فقط. ما في محادثة داخل التطبيق.</p></section>`;
  }

  function summary() {
    const isFullCancelled = state === 'cancelled';
    const shownTotal = state === 'part-cancelled' ? partTotal : total;
    const totalLabel = isFullCancelled ? 'إجمالي الطلب الملغى' : state === 'part-cancelled' ? 'المجموع بعد الإلغاء الجزئي' : 'المجموع قبل التوصيل';
    return `<section class="detail-summary" aria-labelledby="summary-title"><div class="detail-section-head"><div><h2 id="summary-title">ملخّص الدفع والتوصيل</h2><p>المبلغ النهائي يظهر من المصدر قبل التسليم.</p></div><span dir="ltr">1042</span></div><dl><div><dt>طريقة الدفع</dt><dd>عند الاستلام</dd></div><div><dt>المنطقة</dt><dd>عمّان</dd></div><div><dt>التوصيل</dt><dd>حسب المنطقة</dd></div></dl><div class="detail-total"><span>${totalLabel}<small>أجرة التوصيل منفصلة</small></span><b dir="ltr">${format(shownTotal)} <small>د.أ</small></b></div><p class="detail-privacy-note">${icon('shield', 14)} العنوان التفصيلي يصل لشركة التوصيل فقط، ولا يظهر للتاجر.</p></section>`;
  }

  function cancelPanel() {
    if (!cancelOpen) return '';
    if (cancelOpen === 'choices') return `<section class="detail-cancel-panel" role="region" aria-labelledby="cancel-title"><div><b id="cancel-title">شو بدك تلغي؟</b><p>يُتاح الإلغاء قبل استلام المندوب فقط. اختر نطاق الإلغاء بوضوح.</p></div><div class="detail-cancel-options"><button type="button" data-action="cancel-part">إلغاء فحمات الفرامل الأمامية</button><button type="button" data-action="cancel-full">إلغاء الطلب كاملًا</button><button type="button" class="is-back" data-action="cancel-back">رجوع</button></div></section>`;
    const part = cancelOpen === 'part';
    return `<section class="detail-cancel-panel detail-cancel-panel--confirm" role="region" aria-labelledby="cancel-title"><div><b id="cancel-title">${part ? 'تلغي الجزء المحدد؟' : 'تلغي الطلب كاملًا؟'}</b><p>${part ? 'سيبقى باقي الطلب ظاهرًا بحالته الحالية، ولن تُرسل هذه القطعة للتوصيل.' : 'سيُلغى كل جزء من الطلب، ولن تُرسل أي قطعة للتوصيل.'}</p></div><div class="detail-cancel-actions"><button type="button" class="is-back" data-action="cancel-back">رجوع</button><button type="button" class="is-danger" data-action="confirm-cancel">نعم، أكّد الإلغاء</button></div></section>`;
  }

  function actions() {
    if (state === 'alternative') return `<div class="detail-actions"><a class="detail-primary" href="../CUS-08-alternative/index.html?state=default&amp;reason=declined">اختَر بديلًا أو ألغِ الطلب ${icon('chev', 16)}</a><button type="button" class="detail-secondary" data-action="orders">رجوع إلى طلباتي</button></div>`;
    if (state === 'offline') return `<div class="detail-actions"><button type="button" class="detail-primary" data-action="retry">إعادة الاتصال والمحاولة ${icon('ret', 16)}</button></div>`;
    const canCancel = ['pending', 'confirmed'].includes(state);
    if (canCancel) return `<div class="detail-actions"><button type="button" class="detail-primary" data-action="cancel">خيارات الإلغاء</button><button type="button" class="detail-secondary" data-action="orders">رجوع إلى طلباتي</button></div>`;
    if (state === 'delivered') return `<div class="detail-actions"><a class="detail-primary" href="../CUS-10-returns/index.html?state=default&amp;item=1">ابدأ إرجاع قطعة ${icon('ret', 16)}</a><a class="detail-secondary" href="../CUS-11-feedback/index.html?state=default&amp;merchant=nash">قيّم أو ارفع شكوى ${icon('star', 15)}</a><button type="button" class="detail-secondary" data-action="orders">رجوع إلى طلباتي</button><span class="detail-actions__hint">الإرجاع والتقييم مرتبطان بالقطعة بعد التسليم.</span></div>`;
    return `<div class="detail-actions"><button type="button" class="detail-primary" data-action="orders">رجوع إلى طلباتي ${icon('chev', 16)}</button></div>`;
  }

  function detailContent() {
    return `${topbar()}<main class="detail-main">${state === 'offline' ? `<div class="detail-inline-alert" role="status">${icon('globe', 15)}<span><b>نسخة محفوظة للقراءة فقط.</b> لا نعرض قرارًا جديدًا قبل عودة الاتصال.</span></div>` : ''}${statusCard()}${deliveryPanel()}${partsSection()}${summary()}${cancelPanel()}${actions()}</main>`;
  }

  function statePanel(kind) {
    const panels = {
      guest: { icon: 'user', title: 'سجّل دخولك لتشوف تفاصيل الطلب', copy: 'حالة الطلب، القطع، وعنوان التوصيل محفوظة ضمن حسابك.', primary: 'الدخول برقم الموبايل', action: 'login', secondary: 'رجوع' },
      empty: { icon: 'box', title: 'ما في طلب نعرضه', copy: 'ارجع للتسوّق، وأي طلب جديد رح يظهر بتفاصيله هون.', primary: 'دوّر على قطعتك', action: 'home', secondary: 'رجوع' },
      loading: { icon: 'clock', title: 'نجيب تفاصيل الطلب', copy: 'نحدّث الحالة من المصدر بدون ما نغيّر أي قرار محليًا.', primary: '', action: '', secondary: '' },
      error: { icon: 'alert', title: 'ما قدرنا نجيب تفاصيل الطلب', copy: 'صار عطل مؤقت. جرّب مرة ثانية، وبتضل آخر حالة موثوقة محفوظة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'رجوع' },
    }[kind];
    if (kind === 'loading') return `${topbar()}<main class="detail-state detail-state--loading" role="status"><span class="detail-state__icon">${icon('clock', 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><div class="detail-skeleton"><i></i><i></i><i></i></div></main>`;
    return `${topbar()}<main class="detail-state detail-state--${kind}" role="${kind === 'error' ? 'alert' : 'status'}"><span class="detail-state__icon">${icon(panels.icon, 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><button type="button" class="detail-primary" data-action="${panels.action}">${icon(kind === 'error' ? 'ret' : kind === 'guest' ? 'user' : 'search', 17)}${panels.primary}</button><button type="button" class="detail-secondary" data-action="${panels.secondary === 'رجوع' ? 'back' : 'home'}">${panels.secondary}</button></main>`;
  }

  function render() {
    if (!app) return;
    app.innerHTML = ['guest', 'empty', 'loading', 'error'].includes(state) ? statePanel(state) : detailContent();
  }

  app?.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'back') go('../CUS-07-orders/index.html?state=default');
    if (action === 'orders') go('../CUS-07-orders/index.html?state=default');
    if (action === 'home') go('../../index.html');
    if (action === 'login') go('../SH-02-auth/index.html?from=order-detail');
    if (action === 'notifications') go('../SH-07-notifications/index.html');
    if (action === 'cancel') { cancelOpen = 'choices'; render(); }
    if (action === 'cancel-part') { cancelOpen = 'part'; render(); }
    if (action === 'cancel-full') { cancelOpen = 'full'; render(); }
    if (action === 'cancel-back') { cancelOpen = cancelOpen === 'choices' ? '' : 'choices'; render(); }
    if (action === 'confirm-cancel') setState(cancelOpen === 'part' ? 'part-cancelled' : 'cancelled');
    if (action === 'help') { helpOpen = true; render(); }
    if (action === 'help-back') { helpOpen = false; render(); }
    if (action === 'retry') { setState('loading'); window.setTimeout(() => setState('shipping'), 650); }
  });

  render();
})();
