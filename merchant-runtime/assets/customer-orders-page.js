(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const allowedStates = ['default', 'outside-hours', 'confirmed', 'shipping', 'delivered', 'collected', 'cancelled', 'part-cancelled', 'guest', 'empty', 'loading', 'error', 'offline'];
  let state = allowedStates.includes(params.get('state')) ? params.get('state') : 'default';
  let reminder = false;
  let cancelOpen = false;
  let cancelTarget = null;
  let financialOpen = false;
  const app = document.querySelector('#orders-app');

  const orderItems = window.SparyShopping?.read('order')?.items?.filter(entry => L.some(item => item.id === entry.id)).map(entry => ({...entry,merchant:L.find(item => item.id === entry.id).tr,state:'pending'})) || [
    { id: 1, merchant: 'nash', area: 'رأس العين', state: 'pending' },
    { id: 2, merchant: 'saleem', area: 'ماركا', state: 'confirmed' },
    { id: 13, merchant: 'saleem', area: 'ماركا', state: 'confirmed' },
  ];
  const cancelledItemIds = new Set(state === 'part-cancelled' ? [orderItems[0]?.id].filter(Boolean) : []);

  const merchants = {
    nash: { name: 'مركز النشامى لقطع الكوري', area: 'عمّان — رأس العين' },
    saleem: { name: 'قطع غيار أبو سليم', area: 'عمّان — ماركا' },
  };

  const safe = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const format = value => Number(value).toFixed(3);
  const icon = (name, size = 20) => ic(name, size);
  const compactMark = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 8 84 84" aria-hidden="true"><path fill="currentColor" d="M86 14H38C24.745 14 14 24.745 14 38S24.745 62 38 62H39.8L49.4 46H38C33.582 46 30 42.418 30 38S33.582 30 38 30H76.4Z"/><path fill="currentColor" d="M86 14H38C24.745 14 14 24.745 14 38S24.745 62 38 62H39.8L49.4 46H38C33.582 46 30 42.418 30 38S33.582 30 38 30H76.4Z" transform="rotate(180 50 50)"/></svg>';
  const product = id => L.find(item => item.id === id);
  const productTitle = item => nm(item.n).name;
  const productImage = item => item.pic ? `../../assets/${item.pic}` : img(nm(item.n).img, item.bg, item.id);
  const lineTotal = entry => {
    const item = product(entry.id);
    return item ? lp(item) * (entry.qty || 1) : 0;
  };
  const total = orderItems.reduce((sum, entry) => sum + lineTotal(entry), 0);
  const deliveryShare = 2.750;

  const updateUrl = nextState => {
    const next = new URL(location.href);
    next.searchParams.set('state', nextState);
    history.replaceState({}, '', next);
  };

  const setState = nextState => {
    state = nextState;
    cancelOpen = false;
    cancelTarget = null;
    financialOpen = false;
    updateUrl(nextState);
    render();
    app.scrollTop = 0;
  };

  const go = path => window.SparyShopping.go(path.startsWith('../../') ? path.slice(6) : 'pages/' + path.replace(/^\.\.\//, ''));
  const isOffline = () => state === 'offline';

  function statusMeta() {
    if (state === 'confirmed') return { label: 'مؤكّد', hint: 'اكتمل تأكيد القطع', tone: 'confirmed', icon: 'check' };
    if (state === 'shipping') return { label: 'قيد التوصيل', hint: 'الطلب بالطريق', tone: 'shipping', icon: 'truck' };
    if (state === 'delivered' || state === 'collected') return { label: 'تمّ التسليم', hint: state === 'collected' ? 'تم تأكيد التحصيل' : 'بانتظار تأكيد التحصيل', tone: 'delivered', icon: 'check' };
    if (state === 'part-cancelled') return { label: 'جزئيًا ملغى', hint: 'جزء من الطلب أُلغي', tone: 'part-cancelled', icon: 'x' };
    if (state === 'cancelled') return { label: 'ملغى بالكامل', hint: 'أُلغي هذا الطلب', tone: 'cancelled', icon: 'x' };
    return { label: 'معلّق', hint: 'بانتظار تأكيد التجار', tone: 'pending', icon: 'clock' };
  }

  function itemState(entry) {
    if (cancelledItemIds.has(entry.id)) return 'cancelled';
    if (state === 'confirmed') return 'confirmed';
    if (state === 'shipping') return 'shipping';
    if (state === 'delivered' || state === 'collected') return 'delivered';
    if (state === 'cancelled') return 'cancelled';
    return entry.state;
  }

  function itemMeta(itemStateValue) {
    const values = {
      pending: { label: 'بانتظار الرد', hint: 'مهلة التاجر', tone: 'pending', icon: 'clock' },
      confirmed: { label: 'متوفرة', hint: 'أكّد التاجر', tone: 'confirmed', icon: 'check' },
      shipping: { label: 'قيد التوصيل', hint: 'خرجت مع الطلب', tone: 'shipping', icon: 'truck' },
      delivered: { label: 'تمّ التسليم', hint: 'وصلت القطعة', tone: 'delivered', icon: 'check' },
      cancelled: { label: 'ملغاة', hint: 'لا تُرسل للتوصيل', tone: 'cancelled', icon: 'x' },
    };
    return values[itemStateValue] || values.pending;
  }

  function topbar() {
    const context = state === 'guest'
      ? `<button class="surface-page-context orders-page-context" type="button" data-action="login"><span class="surface-page-context__icon">${icon('user', 17)}</span><span class="surface-page-context__copy"><small>مساحة الزبون</small><b>الدخول لمتابعة طلباتك</b></span>${icon('chev', 15)}</button>`
      : `<div class="surface-page-context orders-page-context"><span class="surface-page-context__icon account-context-avatar"><b>أ</b></span><span class="surface-page-context__copy"><small>حساب زبون</small><b>أحمد</b></span><span class="account-context-status">مفعّل</span></div>`;
    return `<header class="surface-page-hero surface-page-hero--orders orders-page-hero">
      <div class="surface-page-top">
        <button class="surface-top-action" type="button" data-action="back" aria-label="رجوع">${icon('back', 20)}</button>
        <div class="surface-page-brand" aria-label="Spary">${compactMark}<span>طلباتي</span></div>
        <button class="surface-top-action surface-top-action--accent" type="button" data-action="cart" aria-label="السلة">${icon('cart', 19)}</button>
      </div>
      <div class="surface-page-copy"><h1>طلباتك إلها <em>طريق.</em></h1><p>من تأكيد التاجر لحد بابك، كل خطوة واضحة قدامك.</p></div>
      ${context}
    </header>`;
  }

  function progress() {
    const remaining = orderItems.filter(entry => !cancelledItemIds.has(entry.id));
    const partialRank = remaining.some(entry => entry.state === 'pending') ? 1 : 2;
    const rank = { default: 1, 'outside-hours': 1, offline: 1, confirmed: 2, shipping: 3, delivered: 4, collected: 4, 'part-cancelled': partialRank, cancelled: 1 }[state] || 1;
    const labels = ['أُرسل الطلب', 'تأكيد التجار', 'قيد التوصيل', 'تمّ التسليم'];
    return `<ol class="order-progress" aria-label="تقدّم الطلب">
      ${labels.map((label, index) => {
        const done = index < rank || state === 'delivered' || state === 'collected';
        const active = index === rank && !['delivered', 'collected', 'cancelled'].includes(state);
        const terminal = state === 'cancelled' && index === 1;
        return `<li class="order-progress__step ${done ? 'is-done' : ''} ${active ? 'is-active' : ''} ${terminal ? 'is-terminal' : ''}" ${active ? 'aria-current="step"' : ''}>
          <span class="order-progress__dot">${done ? icon('check', 11) : terminal ? icon('x', 11) : index + 1}</span><small>${label}</small>
        </li>`;
      }).join('')}
    </ol>`;
  }

  function orderPartCard(entry) {
    const item = product(entry.id);
    if (!item) return '';
    const meta = itemMeta(itemState(entry));
    const merchant = TR[entry.merchant] || merchants[entry.merchant] || { name: 'تاجر Spary', area: 'عمّان' };
    const canCancelItem = ['default', 'outside-hours', 'confirmed', 'part-cancelled'].includes(state) && orderItems.length > 1 && meta.tone !== 'cancelled';
    return `<article class="order-part order-part--${meta.tone}">
      <div class="order-part__image"><img src="${productImage(item)}" alt="${safe(productTitle(item))}"></div>
      <div class="order-part__copy"><h4>${safe(productTitle(item))}</h4><p>${safe(merchant.name)} · ${safe(item.cars || merchant.area || '')}</p></div>
      <div class="order-part__end"><div class="order-part__state order-part__state--${meta.tone}"><b>${icon(meta.icon, 12)}${meta.label}</b><small>${meta.hint}</small></div>${canCancelItem ? `<button type="button" class="order-part__cancel" data-action="cancel-item" data-item-id="${entry.id}">إلغاء القطعة</button>` : ''}</div>
    </article>`;
  }

  function windowPanel() {
    if (state === 'outside-hours') return `<section class="order-window order-window--closed" aria-label="الانتظار خارج أوقات العمل">
      <span class="order-window__icon">${icon('clock', 19)}</span>
      <div class="order-window__copy"><b>بانتظار بداية أوقات العمل</b><small>وصل الطلب خارج الدوام. ما منحسب وقت الإغلاق ضمن مهلة التاجر.</small></div>
      <button type="button" class="order-window__remind ${reminder ? 'is-on' : ''}" data-action="reminder" aria-pressed="${reminder}">${reminder ? 'التذكير مفعّل' : 'فعّل التذكير'}</button>
    </section>`;
    if (isOffline()) return `<section class="order-window order-window--offline" role="status">
      <span class="order-window__icon">${icon('globe', 18)}</span>
      <div class="order-window__copy"><b>أنت دون اتصال</b><small>نعرض آخر حالة موثوقة فقط. لا نغيّر قرار الطلب حتى ترجع الشبكة.</small></div>
      <button type="button" class="order-window__remind" data-action="retry">حاول</button>
    </section>`;
    if (state === 'default') return `<section class="order-window" aria-label="مهلة ردّ التاجر">
      <span class="order-window__icon">${icon('clock', 19)}</span>
      <div class="order-window__copy"><b>مهلة ردّ التاجر</b><small>المتبقّي توضيحي في المعاينة، ويُحسب فقط ضمن أوقات العمل.</small></div>
      <strong class="order-window__timer" dir="ltr">12:40<small>متبقّي</small></strong>
    </section>`;
    if (state === 'confirmed') return `<section class="order-window order-window--good" role="status">
      <span class="order-window__icon">${icon('check', 18)}</span>
      <div class="order-window__copy"><b>اكتمل تأكيد التجار</b><small>صار الطلب جاهزًا للانتقال إلى التوصيل بعد اعتماد الإجمالي.</small></div>
    </section>`;
    if (state === 'shipping') return `<section class="order-window order-window--good" role="status">
      <span class="order-window__icon">${icon('truck', 18)}</span>
      <div class="order-window__copy"><b>الطلب قيد التوصيل</b><small>أرسلنا التفاصيل كاملة لشركة التوصيل. التتبع التفصيلي يظهر في الشاشة التالية.</small></div>
    </section>`;
    if (state === 'delivered') return `<section class="order-window order-window--good" role="status">
      <span class="order-window__icon">${icon('check', 18)}</span>
      <div class="order-window__copy"><b>تم التسليم · بانتظار تأكيد التحصيل</b><small>وصل الطلب، لكن تأكيد التحصيل المالي ما زال حالة مستقلة من المصدر.</small></div>
    </section>`;
    if (state === 'collected') return `<section class="order-window order-window--good" role="status">
      <span class="order-window__icon">${icon('check', 18)}</span>
      <div class="order-window__copy"><b>تم تأكيد التحصيل</b><small>ثبتت شركة التوصيل التحصيل. إجراءات الإرجاع تبقى مرتبطة بكل قطعة.</small></div>
    </section>`;
    if (state === 'cancelled') return `<section class="order-window order-window--cancelled" role="status">
      <span class="order-window__icon">${icon('x', 18)}</span>
      <div class="order-window__copy"><b>الطلب مغلق الآن</b><small>تم إلغاء الطلب بالكامل قبل إرساله لشركة التوصيل، ولن تُرسل أي قطعة منه.</small></div>
      <strong class="order-window__terminal">منتهٍ</strong>
    </section>`;
    if (state === 'part-cancelled') return `<section class="order-window order-window--partial" role="status">
      <span class="order-window__icon">${icon('x', 18)}</span>
      <div class="order-window__copy"><b>تم إلغاء قطعة من الطلب</b><small>باقي القطع تتابع مسارها، ويمكنك إلغاء الطلب كاملًا ما دام المندوب لم يستلم القطع.</small></div>
    </section>`;
    return '';
  }

  function financialSummary() {
    const entries = orderItems.filter(entry => product(entry.id));
    const isCancelled = entry => state === 'cancelled' || cancelledItemIds.has(entry.id);
    const activeEntries = entries.filter(entry => !isCancelled(entry));
    const itemsTotal = activeEntries.reduce((sum, entry) => sum + lineTotal(entry), 0);
    const payableDelivery = activeEntries.length ? deliveryShare : 0;
    const payableTotal = itemsTotal + payableDelivery;
    return `<div class="order-financial-modal" role="presentation">
      <button class="order-financial-modal__backdrop" type="button" data-action="close-financials" aria-label="إغلاق تفاصيل المبلغ"></button>
      <section class="order-financials order-financial-modal__dialog" id="order-financials" role="dialog" aria-modal="true" aria-labelledby="order-financials-title">
        <header class="order-financial-modal__header">
          <div><h3 id="order-financials-title">تفاصيل المبلغ</h3><p>كل قطعة وسعرها قبل إجمالي الدفع.</p></div>
          <button class="order-financial-modal__close" type="button" data-action="close-financials" aria-label="إغلاق تفاصيل المبلغ">${icon('x', 18)}</button>
        </header>
        <div class="order-financial-modal__currency">${icon('cash', 16)}الدينار الأردني</div>
        <div class="order-financials__items" aria-label="تفاصيل قطع الطلب">
          <div class="order-financials__items-head"><span>القطعة والكمية</span><span>السعر</span></div>
          ${entries.map(entry => {
            const item = product(entry.id);
            const quantity = entry.qty || 1;
            const cancelled = isCancelled(entry);
            return `<div class="order-financials__item${cancelled ? ' is-cancelled' : ''}">
              <div><b>${safe(productTitle(item))}</b><small>${quantity} × <span dir="ltr">${format(lp(item))} د.أ</span>${cancelled ? ' · ملغاة' : ''}</small></div>
              <strong dir="ltr">${format(lineTotal(entry))} <small>د.أ</small></strong>
            </div>`;
          }).join('')}
        </div>
        <div class="order-financials__totals">
          <div><span>إجمالي أسعار القطع</span><strong dir="ltr">${format(itemsTotal)} د.أ</strong></div>
          <div><span>رسوم التوصيل</span><strong dir="ltr">${format(payableDelivery)} د.أ</strong></div>
          <div class="order-financials__grand-total"><span>إجمالي الدفع عند الاستلام</span><strong dir="ltr">${format(payableTotal)} <small>د.أ</small></strong></div>
        </div>
        <p class="order-financials__note">${icon('info', 15)}المبلغ النهائي هو المبلغ الذي يرسله النظام لشركة التوصيل عند التسليم.</p>
      </section>
    </div>`;
  }

  function cancelPanel() {
    if (!cancelOpen) return '';
    const item = cancelTarget?.scope === 'item' ? product(cancelTarget.id) : null;
    const isItem = Boolean(item);
    return `<section class="orders-cancel-panel ${isItem ? 'orders-cancel-panel--item' : ''}" role="alert"><div><b>${isItem ? `تلغي «${safe(productTitle(item))}»؟` : 'تلغي الطلب كاملًا؟'}</b><p>${isItem ? 'ستبقى بقية القطع فعّالة ضمن الطلب. لا يمكن التراجع عن إلغاء القطعة بعد التأكيد.' : 'سيُلغى كل ما تبقى من القطع المعلّقة والمؤكّدة. لا يمكن التراجع عن القرار.'}</p></div><div><button type="button" class="orders-cancel-back" data-action="cancel-back">رجوع</button><button type="button" class="orders-cancel-confirm" data-action="confirm-cancel" data-scope="${isItem ? 'item' : 'order'}" ${isItem ? `data-item-id="${item.id}"` : ''}>${isItem ? 'نعم، ألغِ القطعة' : 'نعم، ألغِ الطلب'}</button></div></section>`;
  }

  function orderContent() {
    const meta = statusMeta();
    const countLabel = orderItems.length === 1 ? 'قطعة' : 'قطع';
    const canCancel = ['default', 'outside-hours', 'confirmed', 'part-cancelled'].includes(state);
    const cancellationNote = state === 'cancelled'
      ? ''
      : canCancel
      ? `<aside class="orders-cancel-boundary orders-cancel-boundary--available">${icon('info', 15)}<span><b>الإلغاء متاح قبل قيد التوصيل.</b> ألغِ الطلب كاملًا من أسفل البطاقة، أو قطعة محددة من قائمة القطع.</span></aside>`
      : `<aside class="orders-cancel-boundary orders-cancel-boundary--locked">${icon('shield', 15)}<span><b>الإلغاء غير متاح الآن.</b> بعد استلام المندوب للقطع ينتقل المسار إلى الإرجاع.</span></aside>`;
    const actionButtons = state === 'cancelled'
      ? '<button type="button" class="order-directory-card__cancel order-directory-card__cancel--return" data-action="home">العودة للتسوّق</button>'
      : `<button type="button" class="order-directory-card__details" data-action="toggle-financials" aria-expanded="${financialOpen}" aria-controls="order-financials">${icon('cash', 17)}تفاصيل المبلغ</button>${canCancel ? '<button type="button" class="order-directory-card__cancel" data-action="cancel">إلغاء الطلب كاملًا</button>' : ''}`;
    return `${topbar()}<main class="orders-page-body">
      ${isOffline() ? '<div class="orders-inline-alert" role="status">' + icon('globe', 15) + '<span><b>نسخة محفوظة للقراءة فقط</b> لا نعرض قرارًا جديدًا قبل عودة الاتصال.</span></div>' : ''}
      <section class="orders-page-intro"><div><h2>طلباتي</h2><p>كل طلب إله طريق واضح من التأكيد للتسليم.</p></div><span class="orders-page-count">${orderItems.length} ${countLabel}</span></section>
      <section class="orders-list" aria-label="قائمة الطلبات">
        <article class="order-directory-card order-directory-card--${meta.tone}" aria-labelledby="orders-order-title">
          <div class="order-directory-card__top"><div class="order-directory-card__identity"><span class="order-directory-card__eyebrow">طلب رقم <b dir="ltr">1042</b></span><h3 id="orders-order-title">${meta.hint}</h3></div><strong class="order-directory-card__status order-directory-card__status--${meta.tone}">${icon(meta.icon, 13)}${meta.label}</strong></div>
          <div class="order-directory-card__summary"><span>${icon('box', 14)}${orderItems.length} ${countLabel}</span><span>${icon('pin', 14)}عمّان</span><span>${icon('cash', 14)}عند الاستلام</span></div>
          ${progress()}
          <section class="order-parts" aria-labelledby="orders-parts-title"><div class="order-parts__label"><b id="orders-parts-title">القطع والتجار</b><span>${orderItems.length} ${countLabel}</span></div>${orderItems.map(orderPartCard).join('')}</section>
          ${windowPanel()}
          ${cancellationNote}
          <aside class="order-directory-card__note">${icon('shield', 16)}<span><b>التوصيل عبر Spary فقط.</b> العنوان التفصيلي لا يظهر للتاجر، والدفع يتم عند التسليم عبر شركة التوصيل.</span></aside>
          <div class="order-directory-card__actions">${actionButtons}</div>
          ${financialOpen ? financialSummary() : ''}
        </article>
      </section>
      ${cancelPanel()}
    </main>`;
  }

  function statePanel(kind) {
    const panels = {
      guest: { icon: 'user', title: 'سجّل دخولك لتشوف طلباتك', copy: 'طلباتك وعناوينك محفوظة ضمن حسابك، وبتقدر ترجع لها من أي جهاز.', primary: 'الدخول برقم الموبايل', action: 'login', secondary: 'رجوع' },
      empty: { icon: 'box', title: 'ما عندك طلبات بعد', copy: 'لما تأكّد طلبك، بتلاقي كل جزء وحالته هون من أول ردّ التاجر لحد التسليم.', primary: 'دوّر على قطعتك', action: 'home', secondary: 'شوف العروض', secondaryAction: 'offers' },
      loading: { icon: 'clock', title: 'نجيب آخر حالة لطلباتك', copy: 'نحدّث الردود من التجار بدون ما نغيّر أي حالة قبل وصول المصدر.', primary: '', action: '', secondary: '' },
      error: { icon: 'alert', title: 'ما قدرنا نجيب طلباتك', copy: 'صار عطل مؤقت أثناء تحميل حالة الطلب. جرّب مرة ثانية، وبتضل آخر حالة محفوظة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'رجوع', secondaryAction: 'back' },
    }[kind];
    if (kind === 'loading') return `${topbar()}<main class="orders-state orders-state--loading" role="status"><span class="orders-state__icon">${icon('clock', 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><div class="orders-skeleton"><i></i><i></i><i></i></div></main>`;
    return `${topbar()}<main class="orders-state orders-state--${kind}" role="${kind === 'error' ? 'alert' : 'status'}"><span class="orders-state__icon">${icon(panels.icon, 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><button type="button" class="orders-primary" data-action="${panels.action}">${icon(kind === 'error' ? 'ret' : kind === 'guest' ? 'user' : 'search', 17)}${panels.primary}</button>${panels.secondary ? `<button type="button" class="orders-secondary" data-action="${panels.secondaryAction || 'back'}">${panels.secondary}</button>` : ''}</main>`;
  }

  function render() {
    if (!app) return;
    if (['guest', 'empty', 'loading', 'error'].includes(state)) app.innerHTML = statePanel(state);
    else app.innerHTML = orderContent();
  }

  app?.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'back') go('../CUS-06-checkout/index.html?state=success');
    if (action === 'cart') go('../CUS-05-cart/index.html?account=customer&role=customer&state=default');
    if (action === 'login') go('../SH-02-auth/index.html?from=orders');
    if (action === 'home') go('../../index.html');
    if (action === 'offers') go('../CUS-04-offers/index.html');
    if (action === 'cancel') { cancelTarget = { scope: 'order' }; cancelOpen = true; render(); }
    if (action === 'toggle-financials') { financialOpen = !financialOpen; render(); if (financialOpen) app.scrollTop = 0; }
    if (action === 'close-financials') { financialOpen = false; render(); }
    if (action === 'cancel-item') { cancelTarget = { scope: 'item', id: Number(target.dataset.itemId) }; cancelOpen = true; render(); }
    if (action === 'cancel-back') { cancelTarget = null; cancelOpen = false; render(); }
    if (action === 'confirm-cancel') {
      if (target.dataset.scope === 'item' && cancelTarget?.scope === 'item') {
        cancelledItemIds.add(Number(target.dataset.itemId));
        const remaining = orderItems.filter(entry => !cancelledItemIds.has(entry.id));
        setState(remaining.length ? 'part-cancelled' : 'cancelled');
      } else setState('cancelled');
    }
    if (action === 'reminder') { reminder = !reminder; render(); }
    if (action === 'retry') { setState('loading'); window.setTimeout(() => setState('default'), 650); }
    if (action === 'notifications') go('../SH-07-notifications/index.html?state=default');
  });

  render();
})();
