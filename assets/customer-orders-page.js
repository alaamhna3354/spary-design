(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const allowedStates = ['default', 'outside-hours', 'confirmed', 'shipping', 'delivered', 'cancelled', 'guest', 'empty', 'loading', 'error', 'offline'];
  let state = allowedStates.includes(params.get('state')) ? params.get('state') : 'default';
  let reminder = false;
  let detailsOpen = false;
  let cancelOpen = false;
  const app = document.querySelector('#orders-app');

  const orderItems = window.SparyShopping?.read('order')?.items?.filter(entry => L.some(item => item.id === entry.id)).map(entry => ({...entry,merchant:L.find(item => item.id === entry.id).tr,state:'pending'})) || [
    { id: 1, merchant: 'nash', area: 'رأس العين', state: 'pending' },
    { id: 2, merchant: 'saleem', area: 'ماركا', state: 'confirmed' },
    { id: 13, merchant: 'saleem', area: 'ماركا', state: 'confirmed' },
  ];

  const merchants = {
    nash: { name: 'مركز النشامى لقطع الكوري', area: 'عمّان — رأس العين' },
    saleem: { name: 'قطع غيار أبو سليم', area: 'عمّان — ماركا' },
  };

  const safe = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const format = value => Number(value).toFixed(2);
  const icon = (name, size = 20) => ic(name, size);
  const product = id => L.find(item => item.id === id);
  const productTitle = item => nm(item.n).name;
  const productImage = item => item.pic ? `../../assets/${item.pic}` : img(nm(item.n).img, item.bg, item.id);
  const total = orderItems.reduce((sum, entry) => {
    const item = product(entry.id);
    return sum + (item ? lp(item) * (entry.qty || 1) : 0);
  }, 0);

  const updateUrl = nextState => {
    const next = new URL(location.href);
    next.searchParams.set('state', nextState);
    history.replaceState({}, '', next);
  };

  const setState = nextState => {
    state = nextState;
    detailsOpen = false;
    cancelOpen = false;
    updateUrl(nextState);
    render();
    app.scrollTop = 0;
  };

  const go = path => window.SparyShopping.go(path.startsWith('../../') ? path.slice(6) : 'pages/' + path.replace(/^\.\.\//, ''));
  const isOffline = () => state === 'offline';

  function statusMeta() {
    if (state === 'confirmed') return { label: 'مؤكّد', hint: 'اكتمل تأكيد القطع', tone: 'confirmed', icon: 'check' };
    if (state === 'shipping') return { label: 'قيد التوصيل', hint: 'الطلب بالطريق', tone: 'shipping', icon: 'truck' };
    if (state === 'delivered') return { label: 'تمّ التسليم', hint: 'وصل طلبك', tone: 'delivered', icon: 'check' };
    if (state === 'cancelled') return { label: 'ملغى', hint: 'أُلغي الطلب كاملًا', tone: 'cancelled', icon: 'x' };
    return { label: 'معلّق', hint: 'بانتظار تأكيد التجار', tone: 'pending', icon: 'clock' };
  }

  function itemState(entry) {
    if (state === 'confirmed') return 'confirmed';
    if (state === 'shipping') return 'shipping';
    if (state === 'delivered') return 'delivered';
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
    const meta = statusMeta();
    const hidesOrderContext = ['guest', 'empty', 'loading', 'error'].includes(state);
    const heading = state === 'guest' ? 'تابع طلباتك بأمان.' : state === 'empty' ? 'لسّه البداية.' : state === 'error' ? 'نرجّع لك الصورة.' : state === 'cancelled' ? 'خلّينا كل شي واضح.' : 'طلبك إله طريق.';
    const description = state === 'guest' ? 'سجّل دخولك حتى نعرض طلباتك وعناوينك من حسابك.' : state === 'empty' ? 'كل طلب جديد رح تلاقيه هون من أول ردّ التاجر.' : state === 'error' ? 'نحافظ على سياقك ونرجع آخر حالة موثوقة.' : state === 'cancelled' ? 'حفظنا الحالة حتى تعرف شو صار بكل جزء.' : 'من ردّ التاجر لحد بابك، كل تحديث واضح قدامك.';
    const context = hidesOrderContext
      ? `<span class="orders-topbar__context">${state === 'guest' ? 'الدخول مطلوب' : state === 'empty' ? 'ما في طلبات بعد' : 'حساب الزبون'}</span>`
      : `<span class="orders-topbar__context"><b dir="ltr">طلب 1042</b> · 3 قطع · عمّان</span>`;
    const status = hidesOrderContext ? '' : `<span class="orders-topbar__status orders-topbar__status--${meta.tone}">${icon(meta.icon, 13)}${meta.label} · ${meta.hint}</span>`;
    return `<header class="orders-topbar">
      <div class="orders-topbar__row">
        <div class="orders-topbar__brand" aria-label="Spary">${LOCKUP}</div>
        <div class="orders-topbar__actions">
          <button class="orders-topbar__action" type="button" data-action="back" aria-label="رجوع">${icon('back', 20)}</button>
          <button class="orders-topbar__action orders-topbar__notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${icon('bell', 19)}<span>3</span></button>
        </div>
      </div>
      <div class="orders-topbar__copy">
        <h1>${heading}</h1>
        <p>${description}</p>
        ${context}${status}
      </div>
    </header>`;
  }

  function progress() {
    const rank = { default: 1, 'outside-hours': 1, offline: 1, confirmed: 2, shipping: 3, delivered: 4, cancelled: 1 }[state] || 1;
    const labels = ['أُرسل الطلب', 'ردّ التجار', 'قيد التوصيل', 'تمّ التسليم'];
    return `<ol class="orders-progress" aria-label="تقدّم الطلب">
      ${labels.map((label, index) => {
        const done = index < rank || state === 'delivered';
        const active = index === rank && state !== 'delivered' && state !== 'cancelled';
        const terminal = state === 'cancelled' && index === 1;
        return `<li class="${done ? 'is-done' : ''} ${active ? 'is-active' : ''} ${terminal ? 'is-terminal' : ''}" ${active ? 'aria-current="step"' : ''}>
          <span>${done ? icon('check', 11) : terminal ? icon('x', 11) : index + 1}</span><small>${label}</small>
        </li>`;
      }).join('')}
    </ol>`;
  }

  function merchantState(entries) {
    const values = entries.map(item => itemState(item));
    if (values.includes('pending')) return 'pending';
    return values[0] || 'confirmed';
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
    if (!item) return '';
    const meta = itemMeta(itemState(entry));
    return `<div class="orders-item orders-item--${meta.tone}">
      <img src="${productImage(item)}" alt="${safe(productTitle(item))}">
      <div class="orders-item__copy"><b>${safe(productTitle(item))}</b><small>${safe(item.cars)}</small><span>الكمية: <strong>${entry.qty || 1}</strong></span></div>
      <div class="orders-item__side"><b dir="ltr">${format(lp(item) * (entry.qty || 1))} <small>د.أ</small></b><span class="orders-item__state">${icon(meta.icon, 12)}${meta.label}</span></div>
    </div>`;
  }

  function merchantGroup(merchantId, entries) {
    const merchant = TR[merchantId] || merchants[merchantId];
    const meta = itemMeta(merchantState(entries));
    return `<article class="orders-merchant orders-merchant--${meta.tone}">
      <header class="orders-merchant__head">
        <span class="orders-merchant__icon">${icon('store', 17)}</span>
        <div><h3>${safe(merchant.name)}</h3><small>${safe(merchant.area)} · ${entries.length} ${entries.length === 1 ? 'قطعة' : 'قطع'}</small></div>
        <span class="orders-merchant__status">${icon(meta.icon, 12)}${meta.label}</span>
      </header>
      <div class="orders-items">${entries.map(itemRow).join('')}</div>
    </article>`;
  }

  function windowPanel() {
    if (state === 'outside-hours') return `<section class="orders-window orders-window--closed" aria-label="الانتظار خارج أوقات العمل">
      <span class="orders-window__icon">${icon('clock', 19)}</span>
      <div class="orders-window__copy"><b>بانتظار بداية أوقات العمل</b><small>وصل الطلب خارج الدوام. ما منحسب وقت الإغلاق ضمن مهلة التاجر.</small></div>
      <button type="button" class="orders-window__remind ${reminder ? 'is-on' : ''}" data-action="reminder" aria-pressed="${reminder}">${reminder ? 'التذكير مفعّل' : 'فعّل التذكير'}</button>
    </section>`;
    if (isOffline()) return `<section class="orders-window orders-window--offline" role="status">
      <span class="orders-window__icon">${icon('globe', 18)}</span>
      <div class="orders-window__copy"><b>أنت دون اتصال</b><small>نعرض آخر حالة موثوقة فقط. لا نغيّر قرار الطلب حتى ترجع الشبكة.</small></div>
      <button type="button" class="orders-window__remind" data-action="retry">حاول</button>
    </section>`;
    if (state === 'default') return `<section class="orders-window" aria-label="مهلة ردّ التاجر">
      <span class="orders-window__icon">${icon('clock', 19)}</span>
      <div class="orders-window__copy"><b>مهلة ردّ التاجر</b><small>المتبقّي توضيحي في المعاينة، ويُحسب فقط ضمن أوقات العمل.</small></div>
      <strong class="orders-window__timer" dir="ltr">12:40<small>متبقّي</small></strong>
    </section>`;
    if (state === 'confirmed') return `<section class="orders-window orders-window--good" role="status">
      <span class="orders-window__icon">${icon('check', 18)}</span>
      <div class="orders-window__copy"><b>اكتمل تأكيد التجار</b><small>صار الطلب جاهزًا للانتقال إلى التوصيل بعد اعتماد الإجمالي.</small></div>
    </section>`;
    if (state === 'shipping') return `<section class="orders-window orders-window--good" role="status">
      <span class="orders-window__icon">${icon('truck', 18)}</span>
      <div class="orders-window__copy"><b>الطلب قيد التوصيل</b><small>أرسلنا التفاصيل كاملة لشركة التوصيل. التتبع التفصيلي يظهر في الشاشة التالية.</small></div>
    </section>`;
    if (state === 'delivered') return `<section class="orders-window orders-window--good" role="status">
      <span class="orders-window__icon">${icon('check', 18)}</span>
      <div class="orders-window__copy"><b>تمّ التسليم</b><small>وصل الطلب. إجراءات الإرجاع والتقييم تبقى مرتبطة بكل قطعة.</small></div>
    </section>`;
    return '';
  }

  function detailPanel() {
    if (!detailsOpen) return '';
    return `<aside class="orders-detail-panel" aria-label="ملخص تفاصيل الطلب">
      <div class="orders-detail-panel__head"><b>ملخّص الطلب</b><button type="button" data-action="details" aria-label="إغلاق التفاصيل">${icon('x', 16)}</button></div>
      <dl><div><dt>رقم الطلب</dt><dd dir="ltr">1042</dd></div><div><dt>طريقة الدفع</dt><dd>عند الاستلام</dd></div><div><dt>مجموع القطع</dt><dd dir="ltr">${format(total)} د.أ</dd></div><div><dt>التوصيل</dt><dd>حسب المنطقة</dd></div></dl>
      <p>${icon('shield', 14)} لا يُرسل الطلب للتوصيل إلا بعد تأكيد جميع الأجزاء واعتماد أي إجمالي محدّث.</p>
      <button type="button" class="orders-detail-panel__track" data-action="tracking">${icon('truck', 14)} تتبّع الطلب</button>
    </aside>`;
  }

  function cancelPanel() {
    if (!cancelOpen) return '';
    return `<section class="orders-cancel-panel" role="alert"><div><b>تلغي الطلب كاملًا؟</b><p>سيُلغى الجزء المعلّق والمؤكّد معًا في هذه المعاينة. لا يمكن التراجع عن القرار.</p></div><div><button type="button" class="orders-cancel-back" data-action="cancel-back">رجوع</button><button type="button" class="orders-cancel-confirm" data-action="confirm-cancel">نعم، ألغِ الطلب</button></div></section>`;
  }

  function actionPanel() {
    const canCancel = ['default', 'outside-hours', 'confirmed'].includes(state);
    if (state === 'cancelled') return `<div class="orders-actions"><button type="button" class="orders-primary" data-action="home">ارجع للتسوّق${icon('chev', 16)}</button></div>`;
    if (state === 'shipping' || state === 'delivered') return `<div class="orders-actions"><button type="button" class="orders-primary" data-action="details">عرض ملخّص الطلب${icon('chev', 16)}</button></div>`;
    if (isOffline()) return `<div class="orders-actions"><button type="button" class="orders-primary" data-action="retry">إعادة الاتصال والمحاولة${icon('ret', 16)}</button></div>`;
    return `<div class="orders-actions"><button type="button" class="orders-primary" data-action="details">عرض ملخّص الطلب${icon('chev', 16)}</button>${canCancel ? '<button type="button" class="orders-secondary" data-action="cancel">إلغاء الطلب</button>' : ''}</div>`;
  }

  function orderContent() {
    const meta = statusMeta();
    return `${topbar()}<main class="orders-main">
      ${isOffline() ? '<div class="orders-inline-alert" role="status">' + icon('globe', 15) + '<span><b>نسخة محفوظة للقراءة فقط</b> لا نعرض قرارًا جديدًا قبل عودة الاتصال.</span></div>' : ''}
      <section class="orders-order-card orders-order-card--${meta.tone}" aria-labelledby="orders-order-title">
        <div class="orders-order-card__head"><div><span>طلب رقم <b dir="ltr">1042</b></span><h2 id="orders-order-title">${meta.hint}</h2></div><strong>${icon(meta.icon, 13)}${meta.label}</strong></div>
        <div class="orders-order-card__summary"><span>${icon('box', 14)}3 قطع</span><span>${icon('pin', 14)}عمّان</span><span>${icon('cash', 14)}عند الاستلام</span></div>
        ${progress()}
      </section>
      ${windowPanel()}
      <section class="orders-section" aria-labelledby="orders-parts-title"><div class="orders-section__head"><div><h2 id="orders-parts-title">حالة كل جزء</h2><p>كل تاجر يردّ على الجزء المسؤول عنه</p></div><span>3 قطع · 2 تجار</span></div><div class="orders-merchants">${merchantGroups().map(([id, entries]) => merchantGroup(id, entries)).join('')}</div></section>
      <aside class="orders-cod-note">${icon('cash', 16)}<span><b>الدفع عند الاستلام فقط.</b> لا تدفع داخل التطبيق، والتوصيل يبدأ بعد اكتمال التأكيد.</span></aside>
      ${detailPanel()}${cancelPanel()}${actionPanel()}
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
    if (action === 'details') { detailsOpen = !detailsOpen; cancelOpen = false; render(); }
    if (action === 'tracking') {
      const targetState = ['confirmed', 'shipping', 'delivered', 'cancelled'].includes(state) ? state : 'pending';
      go(`../CUS-09-order-detail/index.html?state=${targetState}`);
    }
    if (action === 'cancel') { cancelOpen = true; detailsOpen = false; render(); }
    if (action === 'cancel-back') { cancelOpen = false; render(); }
    if (action === 'confirm-cancel') setState('cancelled');
    if (action === 'reminder') { reminder = !reminder; render(); }
    if (action === 'retry') { setState('loading'); window.setTimeout(() => setState('default'), 650); }
    if (action === 'notifications') go('../SH-07-notifications/index.html?state=default');
  });

  render();
})();
