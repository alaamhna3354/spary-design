(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const allowedStates = ['default', 'form', 'requested', 'returning', 'merchant-received', 'refunded', 'expired', 'unavailable', 'guest', 'empty', 'loading', 'error', 'offline'];
  const orderItems = [
    { id: 1, merchant: 'nash' },
    { id: 2, merchant: 'saleem' },
    { id: 13, merchant: 'saleem' },
  ];
  const merchants = {
    nash: { name: 'مركز النشامى لقطع الكوري', area: 'عمّان — رأس العين', phone: '079 000 1184' },
    saleem: { name: 'قطع غيار أبو سليم', area: 'عمّان — ماركا', phone: '078 000 2290' },
  };
  const reasons = [
    { id: 'merchant-error', label: 'القطعة لا تطابق الطلب', copy: 'خطأ في القطعة أو الوصف', owner: 'إذا ثبت خطأ التاجر، يتحمل أجرة الإرجاع.' },
    { id: 'damaged', label: 'وصلت متضررة', copy: 'ضرر ظاهر عند الاستلام', owner: 'تُحدد مسؤولية الأجرة بعد مراجعة الحالة.' },
    { id: 'customer-change', label: 'غيّرت رأيي', copy: 'القطعة لم تعد مطلوبة', owner: 'قد يتحمل الزبون أجرة الإرجاع حسب المصدر.' },
  ];
  let state = allowedStates.includes(params.get('state')) ? params.get('state') : 'default';
  let selectedId = orderItems.some(entry => entry.id === Number(params.get('item'))) ? Number(params.get('item')) : 1;
  let selectedReason = '';
  const app = document.querySelector('#returns-app');

  const safe = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const format = value => Number(value).toFixed(3);
  const icon = (name, size = 20) => ic(name, size);
  const product = id => L.find(item => item.id === id);
  const productTitle = item => nm(item.n).name;
  const productImage = item => item.pic ? `../../assets/${item.pic}` : img(nm(item.n).img, item.bg, item.id);
  const priceOf = entry => lp(product(entry.id));
  const selectedEntry = () => orderItems.find(entry => entry.id === selectedId) || orderItems[0];
  const selectedProduct = () => product(selectedEntry().id);

  const updateUrl = nextState => {
    const next = new URL(location.href);
    next.searchParams.set('state', nextState);
    if (['default', 'form', 'requested', 'returning', 'merchant-received', 'refunded', 'expired', 'unavailable', 'offline'].includes(nextState)) next.searchParams.set('item', String(selectedId));
    else next.searchParams.delete('item');
    history.replaceState({}, '', next);
  };
  const go = path => location.assign(path);
  const setState = nextState => {
    state = nextState;
    if (nextState !== 'form') selectedReason = '';
    updateUrl(nextState);
    render();
    if (app) app.scrollTop = 0;
  };

  function statusMeta() {
    const values = {
      default: { label: 'مؤهلة للإرجاع', hint: 'اختر قطعة واحدة', tone: 'good', icon: 'check' },
      form: { label: 'مؤهلة للإرجاع', hint: 'أكمل سبب الإرجاع', tone: 'good', icon: 'edit' },
      requested: { label: 'طلب إرجاع', hint: 'بانتظار استلام القطعة', tone: 'requested', icon: 'ret' },
      returning: { label: 'قيد الاستلام', hint: 'مع شركة التوصيل', tone: 'shipping', icon: 'truck' },
      'merchant-received': { label: 'عادت للتاجر', hint: 'بانتظار ردّ المبلغ', tone: 'merchant', icon: 'store' },
      refunded: { label: 'تأكّد رد ثمن القطعة', hint: 'اكتمل مسار الإرجاع', tone: 'refunded', icon: 'check' },
      expired: { label: 'انتهت المهلة', hint: 'لا يمكن بدء إرجاع جديد', tone: 'expired', icon: 'clock' },
      unavailable: { label: 'غير مؤهلة', hint: 'راجع سبب عدم الأهلية', tone: 'error', icon: 'alert' },
      offline: { label: 'آخر حالة محفوظة', hint: 'طلب إرجاع', tone: 'offline', icon: 'globe' },
    };
    return values[state] || values.default;
  }

  function deadline(item) {
    return item.cond === 'used' ? '٣ أيام مبدئيًا للمستعمل' : '٣ أيام للجديد';
  }

  function itemReturnStatus(entry) {
    if (state === 'offline') return entry.id === selectedId ? 'requested' : 'delivered';
    if (['requested', 'returning', 'merchant-received', 'refunded'].includes(state)) return entry.id === selectedId ? state : 'delivered';
    if (state === 'expired') return entry.id === selectedId ? 'expired' : 'delivered';
    if (state === 'unavailable') return entry.id === selectedId ? 'unavailable' : 'delivered';
    return 'delivered';
  }

  function itemStatusMeta(value) {
    const values = {
      delivered: { label: 'تمّ التسليم', tone: 'delivered', icon: 'check' },
      requested: { label: 'طلب إرجاع', tone: 'requested', icon: 'ret' },
      returning: { label: 'قيد الاستلام', tone: 'shipping', icon: 'truck' },
      'merchant-received': { label: 'عادت للتاجر', tone: 'merchant', icon: 'store' },
      refunded: { label: 'تأكّد رد ثمن القطعة', tone: 'refunded', icon: 'check' },
      expired: { label: 'انتهت المهلة', tone: 'expired', icon: 'clock' },
      unavailable: { label: 'غير مؤهلة', tone: 'error', icon: 'alert' },
    };
    return values[value] || values.delivered;
  }

  function topbar() {
    const privateState = ['guest', 'empty', 'loading', 'error'].includes(state);
    const meta = statusMeta();
    const heading = state === 'guest' ? 'رجّعها بأمان.' : state === 'empty' ? 'ما في قطعة.' : state === 'loading' ? 'نجيب حالة الإرجاع.' : state === 'error' ? 'نرجّع لك الصورة.' : state === 'refunded' ? 'خلصت العملية.' : state === 'expired' || state === 'unavailable' ? 'كل شي واضح.' : 'إرجاع القطعة خطوة واضحة.';
    const copy = state === 'guest' ? 'سجّل دخولك حتى نشوف طلباتك بعد التسليم.' : state === 'empty' ? 'الإرجاع يبدأ من قطعة تم تسليمها ضمن طلبك.' : state === 'loading' ? 'نحدّث حالة القطعة من المصدر بدون قرار محلي.' : state === 'error' ? 'صار عطل مؤقت؛ بتضل آخر حالة موثوقة محفوظة.' : state === 'refunded' ? 'نوضح لك أين انتهى الإرجاع ومَن نفّذ ردّ المبلغ.' : state === 'expired' || state === 'unavailable' ? 'نعرض سبب توقف الإرجاع بدون وعد جديد.' : 'الإرجاع مرتبط بالقطعة، مو بالطلب كاملًا.';
    const context = state === 'guest' ? 'الدخول مطلوب' : state === 'empty' ? 'ما في قطعة' : state === 'loading' ? 'تحديث الإرجاع' : state === 'error' ? 'آخر حالة محفوظة' : `<b dir="ltr">طلب 1042</b> · تمّ التسليم`;
    const status = privateState ? '' : `<span class="return-topbar__status return-topbar__status--${meta.tone}">${icon(meta.icon, 13)}${meta.label} · ${meta.hint}</span>`;
    return `<header class="return-topbar"><div class="return-topbar__row"><div class="return-topbar__brand" aria-label="Spary">${LOCKUP}</div><div class="return-topbar__actions"><button class="return-topbar__action" type="button" data-action="back" aria-label="رجوع إلى تفاصيل الطلب">${icon('back', 20)}</button><button class="return-topbar__action return-topbar__notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${icon('bell', 19)}<span>3</span></button></div></div><div class="return-topbar__copy"><h1>${heading}</h1><p>${copy}</p><span class="return-topbar__context">${context}</span>${status}</div></header>`;
  }

  function returnTimeline() {
    const activeState = state === 'offline' ? 'requested' : state;
    const current = { requested: 0, returning: 1, 'merchant-received': 2, refunded: 3 }[activeState] ?? 0;
    const labels = [['طلب الإرجاع', 'سجّله الزبون'], ['استلام القطعة', 'مع شركة التوصيل'], ['عادت للتاجر', 'وصلت للمتجر'], ['رُدّ المبلغ', 'أكدت الشركة']];
    return `<ol class="return-timeline" aria-label="خط سير الإرجاع">${labels.map(([label, hint], index) => { const done = index < current || activeState === 'refunded'; const active = index === current && activeState !== 'refunded'; return `<li class="${done ? 'is-done' : ''} ${active ? 'is-active' : ''}" ${active ? 'aria-current="step"' : ''}><span>${done ? icon('check', 11) : index + 1}</span><div><b>${label}</b><small>${hint}</small></div></li>`; }).join('')}</ol>`;
  }

  function policyPanel() {
    const item = selectedProduct();
    return `<section class="return-policy" aria-label="قواعد الإرجاع"><div><span>${icon('clock', 16)}</span><b>المهلة</b><strong>${deadline(item)}</strong><small>من تاريخ التسليم</small></div><div><span>${icon('box', 16)}</span><b>الإرجاع</b><strong>قطعة واحدة</strong><small>كل قطعة بطلب مستقل</small></div><div><span>${icon('truck', 16)}</span><b>الاستلام</b><strong>شركة التوصيل</strong><small>تتابع الإرجاع للتاجر</small></div></section>`;
  }

  function itemAction(entry) {
    const value = itemReturnStatus(entry);
    const meta = itemStatusMeta(value);
    const title = safe(productTitle(product(entry.id)));
    if (state === 'default') return `<button type="button" class="return-item__action" data-item="${entry.id}" aria-label="ابدأ إرجاع ${title}">ابدأ الإرجاع ${icon('chev', 13)}</button>`;
    if (state === 'form') return entry.id === selectedId ? `<span class="return-item__selected" aria-label="القطعة المختارة: ${title}">مختارة ${icon('check', 12)}</span>` : `<button type="button" class="return-item__action return-item__action--quiet" data-item="${entry.id}" aria-label="اختيار ${title}">اختيار</button>`;
    return `<span class="return-item__status return-item__status--${meta.tone}">${icon(meta.icon, 12)}${meta.label}</span>`;
  }

  function itemRow(entry) {
    const item = product(entry.id);
    const selected = entry.id === selectedId;
    const value = itemReturnStatus(entry);
    const meta = itemStatusMeta(value);
    return `<article class="return-item ${selected && state === 'form' ? 'is-selected' : ''} return-item--${meta.tone}"><img src="${productImage(item)}" alt="${safe(productTitle(item))}"><div class="return-item__copy"><b>${safe(productTitle(item))}</b><small>${safe(merchants[entry.merchant].name)}</small><span><b dir="ltr">${format(priceOf(entry))} د.أ</b> · ${deadline(item)}</span></div><div class="return-item__side">${state !== 'default' && state !== 'form' ? `<span class="return-item__state">${icon(meta.icon, 12)}${meta.label}</span>` : ''}${itemAction(entry)}</div></article>`;
  }

  function itemsSection() {
    return `<section class="return-items" aria-labelledby="return-items-title"><div class="return-section-head"><div><h2 id="return-items-title">اختر القطعة المراد إرجاعها</h2><p>كل قطعة لها طلب إرجاع مستقل وحالة مستقلة.</p></div><span>طلب <b dir="ltr">1042</b></span></div><div class="return-item-list">${orderItems.map(itemRow).join('')}</div></section>`;
  }

  function reasonCard(reason) {
    const selected = selectedReason === reason.id;
    return `<button type="button" class="return-reason ${selected ? 'is-selected' : ''}" data-reason="${reason.id}" role="radio" aria-checked="${selected}"><span class="return-reason__radio">${selected ? icon('check', 12) : ''}</span><span><b>${reason.label}</b><small>${reason.copy}</small></span></button>`;
  }

  function returnForm() {
    if (state !== 'form') return '';
    const entry = selectedEntry();
    const item = selectedProduct();
    const merchant = merchants[entry.merchant];
    const reason = reasons.find(value => value.id === selectedReason);
    return `<section class="return-form" aria-labelledby="return-form-title"><div class="return-section-head"><div><h2 id="return-form-title">سبب إرجاع القطعة</h2><p>اختَر سببًا واحدًا لتحديد مسار الإرجاع.</p></div><span>قطعة واحدة</span></div><div class="return-form__item"><img src="${productImage(item)}" alt="${safe(productTitle(item))}"><div><b>${safe(productTitle(item))}</b><small>${safe(merchant.name)}</small><span dir="ltr">${format(priceOf(entry))} د.أ</span></div><small class="return-form__deadline">${deadline(item)}</small></div><div class="return-reasons" role="radiogroup" aria-label="سبب الإرجاع">${reasons.map(reasonCard).join('')}</div>${reason ? `<div class="return-owner-note"><span>${icon('info', 15)}</span><div><b>أجرة الإرجاع</b><p>${reason.owner} سيؤكد المصدر المسؤولية النهائية.</p></div></div>` : '<p class="return-form__hint">سنحدد مسؤولية أجرة الإرجاع بعد مراجعة السبب والمصدر.</p>'}<div class="journey-return-meta">${icon('shield', 14)}<div><b>المتابعة من داخل Spary</b><span>لأسباب الكفالة أو الأعطال بعد التركيب، أرسل شكوى من الطلب.</span></div></div></section>`;
  }

  function tracker() {
    if (!['requested', 'returning', 'merchant-received', 'refunded', 'expired', 'unavailable', 'offline'].includes(state)) return '';
    const item = selectedProduct();
    const meta = statusMeta();
    const copy = state === 'requested' ? 'سُجّل طلب الإرجاع. بانتظار استلام شركة التوصيل للقطعة.' : state === 'returning' ? 'شركة التوصيل تتابع استلام القطعة وإعادتها للتاجر.' : state === 'merchant-received' ? 'أكد المصدر وصول القطعة للتاجر؛ ينتظر المسار تحديث ردّ المبلغ.' : state === 'refunded' ? 'تأكّد رد ثمن القطعة بعد وصول دليل الإرجاع أو التحصيل من مصدر معتمد.' : state === 'expired' ? 'انتهت المهلة الحالية للإرجاع، ولا يمكن بدء طلب جديد من هذه الشاشة.' : state === 'unavailable' ? 'هذه القطعة غير مؤهلة للإرجاع في الحالة الحالية؛ راجع دعم Spary عند الحاجة.' : 'نعرض آخر حالة موثوقة فقط، ولا نرسل قرارًا جديدًا قبل عودة الاتصال.';
    return `<section class="return-tracker return-tracker--${meta.tone}" aria-labelledby="return-tracker-title"><div class="return-tracker__head"><span>${icon(meta.icon, 18)}</span><div><h2 id="return-tracker-title">${meta.label}</h2><p>${copy}</p></div></div><div class="return-tracker__item"><img src="${productImage(item)}" alt="${safe(productTitle(item))}"><div><b>${safe(productTitle(item))}</b><small>${safe(merchants[selectedEntry().merchant].name)} · <b dir="ltr">${format(priceOf(selectedEntry()))} د.أ</b></small></div><span class="return-tracker__deadline">${deadline(item)}</span></div>${state === 'refunded' ? `<div class="journey-return-meta">${icon('check', 14)}<div><b>تأكّد رد ثمن القطعة</b><span>تم اعتماد دليل الإرجاع أو التحصيل من المصدر.</span></div></div>` : ''}${['requested', 'returning', 'merchant-received', 'refunded', 'offline'].includes(state) ? returnTimeline() : ''}</section>`;
  }

  function actions() {
    if (state === 'default') return `<div class="return-actions"><button type="button" class="return-secondary" data-action="back">رجوع إلى تفاصيل الطلب</button></div>`;
    if (state === 'form') return `<div class="return-actions"><button type="button" class="return-primary" data-action="submit" ${selectedReason ? '' : 'disabled'}>إرسال طلب الإرجاع ${icon('chev', 16)}</button><button type="button" class="return-secondary" data-action="choose">اختيار قطعة أخرى</button></div>`;
    if (state === 'offline') return `<div class="return-actions"><button type="button" class="return-primary" data-action="retry">إعادة الاتصال والمحاولة ${icon('ret', 16)}</button><button type="button" class="return-secondary" data-action="back">تفاصيل الطلب</button></div>`;
    return `<div class="return-actions"><button type="button" class="return-primary" data-action="back">رجوع إلى تفاصيل الطلب ${icon('chev', 16)}</button>${state === 'refunded' ? `<a class="return-secondary" href="../CUS-11-feedback/index.html?state=default&amp;merchant=${selectedEntry().merchant}">قيّم التاجر أو ارفع شكوى ${icon('star', 15)}</a><span class="return-actions__hint">يمكنك الآن تقييم التاجر من مسار ما بعد الطلب.</span>` : ''}</div>`;
  }

  function detailContent() {
    return `${topbar()}<main class="returns-main">${state === 'offline' ? `<div class="return-inline-alert" role="status">${icon('globe', 15)}<span><b>نسخة محفوظة للقراءة فقط.</b> لا نغيّر حالة الإرجاع قبل عودة الاتصال.</span></div>` : ''}${state === 'default' ? `${policyPanel()}${itemsSection()}` : state === 'form' ? `${policyPanel()}${returnForm()}` : tracker()}${actions()}</main>`;
  }

  function statePanel(kind) {
    const panels = {
      guest: { icon: 'user', title: 'سجّل دخولك لتطلب إرجاعًا', copy: 'طلباتك وحالات القطع بعد التسليم محفوظة ضمن حسابك.', primary: 'الدخول برقم الموبايل', action: 'login', secondary: 'رجوع' },
      empty: { icon: 'box', title: 'ما في قطعة نرجعها', copy: 'افتح تفاصيل طلب تمّ تسليمه حتى تختار قطعة للإرجاع.', primary: 'تفاصيل الطلب', action: 'back', secondary: 'رجوع' },
      loading: { icon: 'clock', title: 'نجيب حالة الإرجاع', copy: 'نحدّث القطعة من المصدر بدون ما نغيّر قرارًا محليًا.', primary: '', action: '', secondary: '' },
      error: { icon: 'alert', title: 'ما قدرنا نجيب حالة الإرجاع', copy: 'صار عطل مؤقت. جرّب مرة ثانية، وبتضل آخر حالة موثوقة محفوظة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'رجوع' },
    }[kind];
    if (kind === 'loading') return `${topbar()}<main class="return-state return-state--loading" role="status"><span class="return-state__icon">${icon('clock', 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><div class="return-skeleton"><i></i><i></i><i></i></div></main>`;
    return `${topbar()}<main class="return-state return-state--${kind}" role="${kind === 'error' ? 'alert' : 'status'}"><span class="return-state__icon">${icon(panels.icon, 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><button type="button" class="return-primary" data-action="${panels.action}">${icon(kind === 'error' ? 'ret' : kind === 'guest' ? 'user' : 'search', 17)}${panels.primary}</button><button type="button" class="return-secondary" data-action="${panels.secondary === 'رجوع' ? 'back' : 'back'}">${panels.secondary}</button></main>`;
  }

  function render() {
    if (!app) return;
    app.innerHTML = ['guest', 'empty', 'loading', 'error'].includes(state) ? statePanel(state) : detailContent();
  }

  app?.addEventListener('click', event => {
    const itemTarget = event.target.closest('[data-item]');
    if (itemTarget) {
      selectedId = Number(itemTarget.dataset.item);
      selectedReason = '';
      setState('form');
      return;
    }
    const reasonTarget = event.target.closest('[data-reason]');
    if (reasonTarget && state === 'form') {
      selectedReason = reasonTarget.dataset.reason;
      render();
      return;
    }
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'back') go('../CUS-07-orders/index.html?state=delivered');
    if (action === 'choose') setState('default');
    if (action === 'submit' && selectedReason) setState('requested');
    if (action === 'login') go('../SH-02-auth/index.html?from=returns');
    if (action === 'notifications') go('../SH-07-notifications/index.html');
    if (action === 'retry') { setState('loading'); window.setTimeout(() => setState('requested'), 650); }
  });

  render();
})();
