(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const allowedStates = ['default', 'selected', 'review', 'submitted', 'cancelled', 'expired', 'guest', 'loading', 'error', 'offline'];
  let state = allowedStates.includes(params.get('state')) ? params.get('state') : 'default';
  const reason = params.get('reason') === 'expired' ? 'expired' : 'declined';
  let selectedId = ['selected', 'review'].includes(state) ? 'saleem' : null;
  let cancelOpen = false;
  const app = document.querySelector('#alternative-app');

  const affectedItem = { id: 1, originalPrice: 12.5, merchant: 'nash' };
  const confirmedItems = [
    { id: 2, price: 26.5 },
    { id: 13, price: 11.0 },
  ];
  const merchants = {
    nash: { name: 'مركز النشامى لقطع الكوري', area: 'عمّان — رأس العين' },
    saleem: { name: 'قطع غيار أبو سليم', area: 'عمّان — ماركا', price: 11.0, delta: -1.5, fit: 'مطابقة لسيارتك' },
    amanah: { name: 'الأمانة لقطع السيارات', area: 'عمّان — طبربور', price: 14.0, delta: 1.5, fit: 'مطابقة لسيارتك' },
  };

  const safe = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const format = value => Number(value).toFixed(2);
  const icon = (name, size = 20) => ic(name, size);
  const product = id => L.find(item => item.id === id);
  const productTitle = item => nm(item.n).name;
  const productImage = item => item.pic ? `../../assets/${item.pic}` : img(nm(item.n).img, item.bg, item.id);
  const originalTotal = affectedItem.originalPrice + confirmedItems.reduce((sum, item) => sum + item.price, 0);
  const selectedMerchant = () => selectedId ? merchants[selectedId] : null;
  const updatedTotal = () => selectedMerchant() ? originalTotal + selectedMerchant().delta : originalTotal;

  const updateUrl = nextState => {
    const next = new URL(location.href);
    next.searchParams.set('state', nextState);
    if (nextState === 'default') next.searchParams.set('reason', reason);
    history.replaceState({}, '', next);
  };

  const go = path => location.assign(path);
  const setState = nextState => {
    state = nextState;
    cancelOpen = false;
    updateUrl(nextState);
    render();
    app.scrollTop = 0;
  };

  function topbar() {
    const privateState = ['guest', 'empty', 'loading', 'error'].includes(state);
    const heading = state === 'guest' ? 'قرارك محفوظ بحسابك.' : state === 'loading' ? 'نحافظ على سياق طلبك.' : state === 'error' ? 'نرجّع لك الخيارات.' : state === 'expired' ? 'انتهت المهلة.' : state === 'cancelled' ? 'كل شي واضح.' : state === 'submitted' ? 'رجعنا نطلب التأكيد.' : state === 'review' ? 'آخر مراجعة قبل الإرسال.' : state === 'selected' ? 'راجِع البديل قبل ما نكمل.' : 'قرار صغير قبل ما نكمل.';
    const copy = state === 'guest' ? 'سجّل دخولك حتى نشوف طلبك بأمان.' : state === 'loading' ? 'نتحقق من ردّ التاجر والمهلة قبل ما نعرض قرارًا جديدًا.' : state === 'error' ? 'صار عطل مؤقت؛ نرجّع آخر حالة موثوقة بدون ما نغيّر الطلب.' : state === 'expired' ? 'ما وصلنا اختيارًا ضمن ساعة الإشعار.' : state === 'cancelled' ? 'ألغينا الطلب كاملًا كما طلبت.' : state === 'submitted' ? 'البديل صار بانتظار ردّ التاجر من جديد.' : state === 'review' ? 'تأكد من السعر والتاجر قبل إعادة الجزء للتأكيد.' : state === 'selected' ? 'اخترت تاجرًا بديلًا؛ بقي اعتماد الإجمالي الجديد.' : 'اختَر بديلًا مناسبًا أو ألغِ الطلب كاملًا.';
    const context = privateState ? 'الدخول مطلوب' : '<b dir="ltr">طلب 1042</b> · 3 قطع · عمّان';
    const isTerminal = state === 'cancelled' || state === 'expired';
    const statusTone = isTerminal ? 'error' : ['submitted', 'review'].includes(state) ? 'good' : 'pending';
    const statusIcon = isTerminal ? 'x' : ['submitted', 'selected', 'review'].includes(state) ? 'check' : 'clock';
    const statusLabel = isTerminal ? 'ملغى' : state === 'submitted' ? 'بانتظار تأكيد التاجر البديل' : state === 'review' ? 'مراجعة السعر' : state === 'selected' ? 'بديل محدد' : 'بانتظار اختيارك';
    const status = privateState ? '' : `<span class="alternative-topbar__status alternative-topbar__status--${statusTone}">${icon(statusIcon, 13)}${statusLabel}</span>`;
    return `<header class="alternative-topbar">
      <div class="alternative-topbar__row">
        <div class="alternative-topbar__brand" aria-label="Spary">${LOCKUP}</div>
        <div class="alternative-topbar__actions">
          <button class="alternative-topbar__action" type="button" data-action="back" aria-label="رجوع">${icon('back', 20)}</button>
          <button class="alternative-topbar__action alternative-topbar__notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${icon('bell', 19)}<span>3</span></button>
        </div>
      </div>
      <div class="alternative-topbar__copy"><h1>${heading}</h1><p>${copy}</p><span class="alternative-topbar__context">${context}</span>${status}</div>
    </header>`;
  }

  function reasonCopy() {
    return reason === 'expired'
      ? { title: 'انتهت مهلة ردّ التاجر', copy: 'ما وصلنا تأكيد ضمن مهلة التاجر، لذلك هذا الجزء بحاجة لاختيارك.', icon: 'clock' }
      : { title: 'التاجر ما قدر يؤكّد القطعة', copy: 'اعتذر التاجر عن التوفّر. الأجزاء المؤكدة من طلبك ما زالت محفوظة.', icon: 'alert' };
  }

  function countdown() {
    if (state === 'offline') return `<div class="alternative-window__time"><b dir="ltr">47:12</b><small>آخر وقت موثوق</small></div>`;
    if (state === 'expired') return `<div class="alternative-window__time alternative-window__time--ended"><b>انتهت</b><small>مهلة الاختيار</small></div>`;
    return `<div class="alternative-window__time"><b dir="ltr">47:12</b><small>متبقّي للاختيار</small></div>`;
  }

  function issuePanel() {
    const meta = reasonCopy();
    return `<section class="alternative-issue" aria-labelledby="issue-title">
      <div class="alternative-issue__head"><span class="alternative-issue__icon">${icon(meta.icon, 19)}</span><div><h2 id="issue-title">${meta.title}</h2><p>${meta.copy}</p></div></div>
      <div class="alternative-item">
        <img src="${productImage(product(affectedItem.id))}" alt="${safe(productTitle(product(affectedItem.id)))}">
        <div class="alternative-item__copy"><b>${safe(productTitle(product(affectedItem.id)))}</b><small>تويوتا كورولا · 2010–2013</small><span>من ${safe(merchants.nash.name)}</span></div>
        <strong dir="ltr">${format(affectedItem.originalPrice)} <small>د.أ</small></strong>
      </div>
      <div class="alternative-window">${icon('clock', 18)}<div><b>ساعة واحدة من وقت الإشعار</b><small>اختيارك يبقي الطلب مفتوحًا؛ ما منختار بديلًا عنك.</small></div>${countdown()}</div>
    </section>`;
  }

  function alternativeCard(id) {
    const merchant = merchants[id];
    const selected = selectedId === id;
    const readonly = state === 'offline';
    const deltaCopy = merchant.delta < 0 ? `أوفر ${format(Math.abs(merchant.delta))} د.أ` : `زيادة ${format(merchant.delta)} د.أ`;
    return `<button type="button" class="alternative-option ${selected ? 'is-selected' : ''} ${readonly ? 'is-readonly' : ''}" data-action="select" data-merchant="${id}" aria-pressed="${selected}" ${readonly ? 'disabled' : ''}>
      <span class="alternative-option__radio">${selected ? icon('check', 13) : ''}</span><span class="alternative-option__body"><span class="alternative-option__title"><b>${safe(merchant.name)}</b><small>${safe(merchant.area)}</small></span><span class="alternative-option__meta">${icon('check', 12)}${merchant.fit} · متوفر الآن</span></span><span class="alternative-option__price"><b dir="ltr">${format(merchant.price)} <small>د.أ</small></b><em class="${merchant.delta < 0 ? 'is-saving' : 'is-more'}">${deltaCopy}</em></span>
    </button>`;
  }

  function choicesPanel() {
    if (state === 'expired') return `<section class="alternative-expired" role="status"><span>${icon('clock', 22)}</span><div><b>انتهت ساعة الاختيار</b><p>أُلغي الطلب كاملًا لأننا ما استلمنا اختيارًا ضمن المهلة. إذا لسه بدك القطعة، ابدأ طلبًا جديدًا.</p></div></section>`;
    if (state === 'cancelled') return '';
    return `<section class="alternative-choices" aria-labelledby="choices-title"><div class="alternative-section-head"><div><h2 id="choices-title">اختَر تاجرًا بديلًا</h2><p>اختر واحدًا فقط؛ الأجزاء الثانية ما بتتغيّر.</p></div><span class="alternative-count">${selectedId ? '1 محدد' : '2 خيارات'}</span></div><div class="alternative-options">${alternativeCard('saleem')}${alternativeCard('amanah')}</div></section>`;
  }

  function confirmedSummary() {
    const lines = confirmedItems.map(entry => {
      const item = product(entry.id);
      return `<div><span>${safe(productTitle(item))}</span><b dir="ltr">${format(entry.price)} <small>د.أ</small></b></div>`;
    }).join('');
    const replacement = selectedMerchant() ? `<div class="is-replacement"><span>${safe(productTitle(product(affectedItem.id)))} <em>بديل</em></span><b dir="ltr">${format(selectedMerchant().price)} <small>د.أ</small></b></div>` : `<div class="is-pending"><span>${safe(productTitle(product(affectedItem.id)))} <em>بانتظار اختيارك</em></span><b dir="ltr">${format(affectedItem.originalPrice)} <small>د.أ</small></b></div>`;
    return `<section class="alternative-summary" aria-labelledby="summary-title"><div class="alternative-section-head"><div><h2 id="summary-title">ملخّص الطلب</h2></div><span class="alternative-summary__count">3 قطع</span></div><div class="alternative-summary__lines">${lines}${replacement}</div><div class="alternative-total"><span>الإجمالي المتوقع <small>قبل التوصيل</small></span><b dir="ltr">${format(updatedTotal())} <small>د.أ</small></b></div><div class="alternative-payment">${icon('cash', 15)}<span><b>الدفع عند الاستلام</b> · التوصيل حسب المنطقة</span></div></section>`;
  }

  function reviewPanel() {
    const merchant = selectedMerchant();
    if (!merchant) return '';
    return `<section class="alternative-review" aria-labelledby="review-title"><div class="alternative-review__head"><span>${icon('swap', 20)}</span><div><h2 id="review-title">راجع التغيير قبل اعتماده</h2><p>سنعيد الجزء للتاجر البديل للتأكيد. ما منبدأ التوصيل قبل اكتمال كل الأجزاء.</p></div></div><div class="alternative-review__change"><div><small>السعر السابق</small><b dir="ltr">${format(affectedItem.originalPrice)} د.أ</b></div><span>${icon('chev', 16)}</span><div><small>السعر الجديد</small><b dir="ltr">${format(merchant.price)} د.أ</b></div><em class="${merchant.delta < 0 ? 'is-saving' : 'is-more'}">${merchant.delta < 0 ? 'وفرنا' : 'الفرق'} ${format(Math.abs(merchant.delta))} د.أ</em></div><div class="alternative-review__merchant">${icon('store', 16)}<span><b>${safe(merchant.name)}</b><small>${safe(merchant.area)} · ${merchant.fit}</small></span></div></section>`;
  }

  function cancelPanel() {
    if (!cancelOpen) return '';
    return `<section class="alternative-cancel-panel" role="alert"><div><b>تلغي الطلب كاملًا؟</b><p>سيُلغى الجزء المؤكد والجزء الذي ينتظر بديلًا معًا. ما رح نرسل أي جزء للتوصيل.</p></div><div><button type="button" class="alternative-cancel-back" data-action="cancel-back">رجوع</button><button type="button" class="alternative-cancel-confirm" data-action="confirm-cancel">نعم، ألغِ الطلب</button></div></section>`;
  }

  function actions() {
    if (state === 'cancelled' || state === 'expired' || state === 'submitted') return `<div class="alternative-actions"><button type="button" class="alternative-primary" data-action="orders">عرض حالة الطلب ${icon('chev', 16)}</button><button type="button" class="alternative-secondary" data-action="home">ارجع للتسوّق</button></div>`;
    if (state === 'offline') return `<div class="alternative-actions"><button type="button" class="alternative-primary" data-action="retry">إعادة الاتصال والمحاولة ${icon('ret', 16)}</button></div>`;
    if (state === 'review') return `<div class="alternative-actions"><button type="button" class="alternative-primary" data-action="approve">اعتمد التغيير وأعد الطلب للتأكيد ${icon('chev', 16)}</button><button type="button" class="alternative-secondary" data-action="back-choices">رجوع لاختيار تاجر</button></div>`;
    const disabled = !selectedId || state === 'default' && false;
    return `<div class="alternative-actions"><button type="button" class="alternative-primary ${disabled ? 'is-disabled' : ''}" data-action="review" ${disabled ? 'aria-disabled="true"' : ''}>راجع الإجمالي الجديد ${icon('chev', 16)}</button><button type="button" class="alternative-secondary" data-action="cancel">إلغاء الطلب كاملًا</button></div>`;
  }

  function mainContent() {
    if (state === 'cancelled') return `${topbar()}<main class="alternative-main"><section class="alternative-terminal alternative-terminal--cancelled" role="status"><span>${icon('x', 30)}</span><h2>أُلغي الطلب كاملًا</h2><p>حفظنا القرار، وما رح يطلع أي جزء للتوصيل. تقدر تبدأ طلبًا جديدًا بأي وقت.</p></section>${actions()}</main>`;
    if (state === 'submitted') return `${topbar()}<main class="alternative-main"><section class="alternative-terminal alternative-terminal--submitted" role="status"><span>${icon('check', 30)}</span><h2>أرسلنا البديل للتأكيد</h2><p>قطعنا التوصيل مؤقتًا حتى يردّ التاجر البديل. بتشوف النتيجة ضمن حالة الطلب بعد وصول الرد.</p></section>${actions()}</main>`;
    if (state === 'expired') return `${topbar()}<main class="alternative-main"><section class="alternative-inline-alert alternative-inline-alert--error">${icon('alert', 15)}<span><b>ما منقدر نرجّع الاختيار.</b> انتهت مهلة الساعة من المصدر.</span></section>${issuePanel()}${choicesPanel()}${actions()}</main>`;
    return `${topbar()}<main class="alternative-main">${state === 'offline' ? `<div class="alternative-inline-alert">${icon('globe', 15)}<span><b>نسخة محفوظة للقراءة فقط.</b> ما منرسل قرارًا جديدًا قبل عودة الاتصال.</span></div>` : ''}${issuePanel()}${state === 'review' ? reviewPanel() : choicesPanel()}${confirmedSummary()}${cancelPanel()}${actions()}</main>`;
  }

  function statePanel(kind) {
    const panels = {
      guest: { icon: 'user', title: 'سجّل دخولك لتكمل القرار', copy: 'تفاصيل الطلب والمهلة مرتبطة بحسابك، وما منعرضها قبل التحقق.', primary: 'الدخول برقم الموبايل', action: 'login', secondary: 'رجوع' },
      loading: { icon: 'clock', title: 'نجيب آخر حالة للطلب', copy: 'نتحقق من ردّ التاجر والمهلة قبل ما نعرض خياراتك.', primary: '', action: '', secondary: '' },
      error: { icon: 'alert', title: 'ما قدرنا نجيب خيارات البديل', copy: 'صار عطل مؤقت. جرّب مرة ثانية، وبتضل آخر حالة موثوقة محفوظة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'رجوع' },
    }[kind];
    if (kind === 'loading') return `${topbar()}<main class="alternative-state alternative-state--loading" role="status"><span class="alternative-state__icon">${icon('clock', 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><div class="alternative-skeleton"><i></i><i></i><i></i></div></main>`;
    return `${topbar()}<main class="alternative-state alternative-state--${kind}" role="${kind === 'error' ? 'alert' : 'status'}"><span class="alternative-state__icon">${icon(panels.icon, 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><button type="button" class="alternative-primary" data-action="${panels.action}">${icon(kind === 'error' ? 'ret' : 'user', 17)}${panels.primary}</button><button type="button" class="alternative-secondary" data-action="back">${panels.secondary}</button></main>`;
  }

  function render() {
    if (!app) return;
    app.innerHTML = ['guest', 'loading', 'error'].includes(state) ? statePanel(state) : mainContent();
  }

  app?.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'back') go('../CUS-07-orders/index.html?state=default');
    if (action === 'orders') go('../CUS-07-orders/index.html?state=default');
    if (action === 'home') go('../../index.html');
    if (action === 'login') go('../SH-02-auth/index.html?from=alternative');
    if (action === 'notifications') go('../SH-07-notifications/index.html');
    if (action === 'select' && state !== 'offline') { selectedId = target.dataset.merchant; setState('selected'); }
    if (action === 'review' && selectedId && state !== 'offline') setState('review');
    if (action === 'back-choices') setState('selected');
    if (action === 'approve') setState('submitted');
    if (action === 'cancel') { cancelOpen = true; render(); }
    if (action === 'cancel-back') { cancelOpen = false; render(); }
    if (action === 'confirm-cancel') setState('cancelled');
    if (action === 'retry') { setState('loading'); window.setTimeout(() => setState('default'), 650); }
  });

  render();
})();
