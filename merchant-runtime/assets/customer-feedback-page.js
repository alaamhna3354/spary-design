(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const allowedStates = ['default', 'rating', 'rated', 'complaint', 'escalate', 'submitted', 'responded', 'faq', 'guest', 'empty', 'not-eligible', 'loading', 'error', 'offline'];
  const orderItems = [
    { id: 1, merchant: 'nash' },
    { id: 2, merchant: 'saleem' },
    { id: 13, merchant: 'saleem' },
  ];
  const merchants = {
    nash: { name: 'مركز النشامى لقطع الكوري', area: 'عمّان — رأس العين' },
    saleem: { name: 'قطع غيار أبو سليم', area: 'عمّان — ماركا' },
  };
  const complaintReasons = [
    { id: 'not-resolved', label: 'مشكلة لم تُحل', copy: 'تواصلت مع المتجر وبقيت المشكلة.' },
    { id: 'item-issue', label: 'مشكلة في القطعة أو الطلب', copy: 'أحتاج متابعة من الإدارة على تفاصيل الطلب.' },
    { id: 'experience', label: 'تجربة التعامل', copy: 'أريد إبلاغ الإدارة عن طريقة المعالجة.' },
  ];
  let state = allowedStates.includes(params.get('state')) ? params.get('state') : 'default';
  let selectedMerchant = Object.prototype.hasOwnProperty.call(merchants, params.get('merchant')) ? params.get('merchant') : 'nash';
  let selectedRating = 0;
  let selectedReason = '';
  let complaintText = '';
  const app = document.querySelector('#feedback-app');

  const safe = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const icon = (name, size = 20) => ic(name, size);
  const product = id => L.find(item => item.id === id);
  const productTitle = item => nm(item.n).name;
  const productImage = item => item.pic ? `../../assets/${item.pic}` : img(nm(item.n).img, item.bg, item.id);
  const itemsFor = merchant => orderItems.filter(item => item.merchant === merchant);
  const merchantOf = key => merchants[key] || merchants.nash;

  const updateUrl = nextState => {
    const next = new URL(location.href);
    next.searchParams.set('state', nextState);
    if (['rating', 'rated', 'complaint', 'escalate', 'submitted', 'responded'].includes(nextState)) next.searchParams.set('merchant', selectedMerchant);
    else next.searchParams.delete('merchant');
    history.replaceState({}, '', next);
  };
  const go = path => location.assign(path);
  const setState = nextState => {
    state = nextState;
    if (nextState !== 'rating') selectedRating = 0;
    if (!['complaint', 'escalate', 'submitted', 'responded'].includes(nextState)) selectedReason = '';
    updateUrl(nextState);
    render();
    if (app) app.scrollTop = 0;
  };

  function stateMeta() {
    const values = {
      default: { label: 'التقييم مفتوح', hint: 'بعد التسليم', tone: 'good', icon: 'star' },
      rating: { label: 'اختر تقييمك', hint: 'ينشر فورًا', tone: 'good', icon: 'star' },
      rated: { label: 'تم نشر التقييم', hint: 'بدون ردّ داخل التطبيق', tone: 'good', icon: 'check' },
      complaint: { label: 'إرسال شكوى من الطلب', hint: 'داخل دعم Spary', tone: 'warm', icon: 'shield' },
      escalate: { label: 'رفع للإدارة', hint: 'خيار أخير', tone: 'warm', icon: 'alert' },
      submitted: { label: 'تم إرسال الشكوى · بانتظار رد دعم Spary', hint: 'بانتظار رد الدعم', tone: 'submitted', icon: 'info' },
      responded: { label: 'رد دعم Spary وصل', hint: 'تمت مراجعة الشكوى', tone: 'good', icon: 'check' },
      faq: { label: 'أسئلة شائعة', hint: 'قبل الإرسال', tone: 'neutral', icon: 'help' },
      offline: { label: 'آخر حالة محفوظة', hint: 'قراءة فقط', tone: 'offline', icon: 'globe' },
      'not-eligible': { label: 'غير مؤهل', hint: 'لم يكتمل التسليم', tone: 'error', icon: 'alert' },
    };
    return values[state] || values.default;
  }

  function topbar() {
    const privateState = ['guest', 'empty', 'loading', 'error'].includes(state);
    const meta = stateMeta();
    const heading = state === 'guest' ? 'احكِ لنا بعد الدخول.' : state === 'empty' ? 'ما في تجربة بعد.' : state === 'loading' ? 'نجيب آخر حالة.' : state === 'error' ? 'نرجّع لك الصورة.' : state === 'faq' ? 'جاوبنا قبل ما ترفعها.' : state === 'submitted' ? 'وصلتنا ملاحظتك.' : state === 'responded' ? 'ردّ Spary وصل.' : state === 'complaint' || state === 'escalate' ? 'خلّينا نحلّها صح.' : 'احكِ لنا عن التجربة.';
    const copy = state === 'guest' ? 'التقييم والشكوى مرتبطان بطلباتك بعد تسجيل الدخول.' : state === 'empty' ? 'افتح طلبًا تمّ تسليمه حتى يظهر لك التقييم.' : state === 'loading' ? 'نحدّث أهلية التقييم من مصدر الطلب.' : state === 'error' ? 'صار عطل مؤقت؛ جرّب مرة ثانية وبتضل آخر حالة محفوظة.' : state === 'faq' ? 'نوضح الفرق بين التقييم والشكوى ومسار التواصل.' : state === 'submitted' ? 'حُفظت الشكوى ضمن الطلب، وتنتظر رد دعم Spary.' : state === 'responded' ? 'ظهر رد دعم Spary ضمن سياق الطلب.' : state === 'complaint' || state === 'escalate' ? 'أرسل الشكوى من داخل الطلب عبر قناة دعم Spary المعتمدة.' : 'قيّم التاجر بعد الاستلام، أو ابدأ مسار الشكوى عند الحاجة.';
    const context = state === 'guest' ? 'الدخول مطلوب' : state === 'empty' ? 'لا يوجد طلب مسلّم' : state === 'loading' ? 'تحديث الأهلية' : state === 'error' ? 'آخر حالة محفوظة' : `<b dir="ltr">طلب 1042</b> · تمّ التسليم`;
    const status = privateState ? '' : `<span class="feedback-topbar__status feedback-topbar__status--${meta.tone}">${icon(meta.icon, 13)}${meta.label} · ${meta.hint}</span>`;
    return `<header class="feedback-topbar"><div class="feedback-topbar__row"><div class="feedback-topbar__brand" aria-label="Spary">${LOCKUP}</div><div class="feedback-topbar__actions"><button class="feedback-topbar__action" type="button" data-action="back" aria-label="رجوع إلى تفاصيل الطلب">${icon('back', 20)}</button><button class="feedback-topbar__action feedback-topbar__notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${icon('bell', 19)}<span>3</span></button></div></div><div class="feedback-topbar__copy"><h1>${heading}</h1><p>${copy}</p><span class="feedback-topbar__context">${context}</span>${status}</div></header>`;
  }

  function merchantRow(key) {
    const merchant = merchantOf(key);
    const items = itemsFor(key);
    const selected = key === selectedMerchant;
    const readOnly = state === 'offline' || state === 'not-eligible';
    let action = '';
    if (readOnly) action = `<span class="feedback-merchant__readonly">للقراءة فقط</span>`;
    else if (state === 'complaint' || state === 'escalate' || state === 'submitted' || state === 'responded') action = key === selectedMerchant && state === 'submitted' ? `<span class="feedback-merchant__done">بانتظار رد الدعم ${icon('clock', 12)}</span>` : key === selectedMerchant && state === 'responded' ? `<span class="feedback-merchant__done">رد دعم Spary وصل ${icon('check', 12)}</span>` : key === selectedMerchant ? `<span class="feedback-merchant__done feedback-merchant__done--active">التاجر المختار ${icon('check', 12)}</span>` : `<button type="button" class="feedback-merchant__action feedback-merchant__action--quiet" data-merchant-action="complaint" data-merchant="${key}" aria-label="رفع شكوى تخص ${safe(merchant.name)}">اختيار الشكوى</button>`;
    else if (state === 'rating' && selected) action = `<span class="feedback-merchant__done feedback-merchant__done--active">قيد التقييم ${icon('star', 12)}</span>`;
    else if (state === 'rated' && selected) action = `<span class="feedback-merchant__done">تمّ التقييم ${icon('check', 12)}</span>`;
    else action = `<button type="button" class="feedback-merchant__action" data-merchant-action="rating" data-merchant="${key}" aria-label="تقييم ${safe(merchant.name)}">قيّم التاجر ${icon('chev', 13)}</button>`;
    const statusLabel = selected && state === 'rated' ? icon('check', 12) + 'قيّمت من حسابك' : selected && state === 'submitted' ? 'بانتظار رد دعم Spary' : selected && state === 'responded' ? 'رد دعم Spary وصل' : selected && ['complaint', 'escalate'].includes(state) ? 'مسار الشكوى' : '';
    const headAction = state === 'default' ? `<button type="button" class="feedback-merchant__action feedback-merchant__action--head" data-merchant-action="rating" data-merchant="${key}" aria-label="تقييم ${safe(merchant.name)}">قيّم التاجر ${icon('chev', 13)}</button>` : `<span class="feedback-merchant__status">${statusLabel}</span>`;
    const footer = action && state !== 'default' ? `<div class="feedback-merchant__footer">${action}</div>` : '';
    return `<article class="feedback-merchant ${selected && ['rating', 'rated', 'complaint', 'escalate', 'submitted', 'responded'].includes(state) ? 'is-selected' : ''}"><div class="feedback-merchant__head"><span class="feedback-merchant__icon">${icon('store', 16)}</span><div><h3>${safe(merchant.name)}</h3><small>${safe(merchant.area)} · ${items.length} ${items.length === 1 ? 'قطعة' : 'قطع'}</small></div>${headAction}</div><div class="feedback-merchant__items">${items.map(entry => `<span>${icon('box', 11)}${safe(productTitle(product(entry.id)))}</span>`).join('')}</div>${footer}</article>`;
  }

  function merchantList() {
    const title = state === 'complaint' || state === 'escalate' || state === 'submitted' || state === 'responded' ? 'اختر التاجر المعني' : 'قيّم كل تاجر';
    const copy = state === 'complaint' || state === 'escalate' || state === 'submitted' || state === 'responded' ? 'الشكوى مرتبطة بالتاجر صاحب القطعة، وتبقى متابعتها داخل دعم Spary.' : 'كل تقييم مستقل عن القطعة والتاجر المرتبطين بها.';
    return `<section class="feedback-merchants" aria-labelledby="feedback-merchants-title"><div class="feedback-section-head"><div><h2 id="feedback-merchants-title">${title}</h2><p>${copy}</p></div><span>طلب <b dir="ltr">1042</b></span></div><div class="feedback-merchant-list">${Object.keys(merchants).slice(0, 2).map(merchantRow).join('')}</div></section>`;
  }

  function ratingForm() {
    const merchant = merchantOf(selectedMerchant);
    const labels = ['نجمة واحدة', 'نجمتان', '٣ نجوم', '٤ نجوم', '٥ نجوم'];
    return `<section class="feedback-form" aria-labelledby="feedback-rating-title"><div class="feedback-section-head"><div><h2 id="feedback-rating-title">كيف كانت تجربتك؟</h2><p>${safe(merchant.name)} · ${safe(merchant.area)}</p></div><span>خطوة واحدة</span></div><div class="feedback-rating-intro"><span>${icon('star', 19)}</span><div><b>تقييم عام بالنجوم</b><small>ينشر فورًا بعد الإرسال، والتاجر لا يرد من داخل التطبيق.</small></div></div><div class="feedback-stars" role="radiogroup" aria-label="التقييم بالنجوم">${[1, 2, 3, 4, 5].map(value => `<button type="button" class="feedback-star ${value <= selectedRating ? 'is-selected' : ''}" data-rating="${value}" role="radio" aria-checked="${value === selectedRating}" aria-label="${labels[value - 1]}">${icon('star', 25)}</button>`).join('')}</div>${selectedRating ? `<p class="feedback-rating-label">${labels[selectedRating - 1]} · شكرًا على وضوحك</p>` : '<p class="feedback-form__hint">اختَر عدد النجوم حتى تنشر تقييمك.</p>'}</section>`;
  }

  function complaintIntro() {
    const merchant = merchantOf(selectedMerchant);
    const items = itemsFor(selectedMerchant);
    return `<section class="feedback-complaint" aria-labelledby="feedback-complaint-title"><div class="feedback-section-head"><div><h2 id="feedback-complaint-title">إرسال شكوى من الطلب</h2><p>سياق القطعة والتاجر محفوظ لدعم Spary، بدون تواصل مباشر خارج التطبيق.</p></div><span>مسار الشكوى</span></div><div class="feedback-contact"><span>${icon('shield', 18)}</span><div><b>${safe(merchant.name)}</b><small>${safe(merchant.area)} · ${items.length} ${items.length === 1 ? 'قطعة' : 'قطع'} من طلبك</small></div><strong>دعم Spary</strong></div><div class="feedback-complaint__rule"><span>١</span><p><b>راجع تفاصيل الشكوى</b> واختر السبب المرتبط بالقطعة أو الخدمة.</p></div><div class="feedback-complaint__rule is-next"><span>٢</span><p><b>أرسلها من داخل الطلب</b> لتظهر حالة المتابعة ورد دعم Spary ضمن نفس السياق.</p></div><button type="button" class="feedback-primary" data-action="escalate">إرسال شكوى من الطلب ${icon('chev', 16)}</button></section>`;
  }

  function escalationForm() {
    const merchant = merchantOf(selectedMerchant);
    return `<section class="feedback-form feedback-escalation" aria-labelledby="feedback-escalation-title"><div class="feedback-section-head"><div><h2 id="feedback-escalation-title">إرسال شكوى من الطلب</h2><p>${safe(merchant.name)} · اكتب التفاصيل التي يحتاجها دعم Spary.</p></div><span>دعم Spary</span></div><div class="feedback-reasons" role="radiogroup" aria-label="سبب الشكوى">${complaintReasons.map(reason => { const selected = selectedReason === reason.id; return `<button type="button" class="feedback-reason ${selected ? 'is-selected' : ''}" data-reason="${reason.id}" role="radio" aria-checked="${selected}"><span>${selected ? icon('check', 12) : ''}</span><span><b>${reason.label}</b><small>${reason.copy}</small></span></button>`; }).join('')}</div><label class="feedback-textarea-label" for="complaint-details">تفاصيل إضافية <small>اختياري</small></label><textarea id="complaint-details" data-field="complaint" rows="3" placeholder="اكتب ما يساعد دعم Spary يفهم الحالة…">${safe(complaintText)}</textarea><p class="feedback-form__hint">تظهر حالة الشكوى ورد دعم Spary ضمن الطلب عند توفرهما.</p></section>`;
  }

  function submittedPanel() {
    const merchant = merchantOf(selectedMerchant);
    const reason = complaintReasons.find(item => item.id === selectedReason);
    if (state === 'responded') return `<section class="feedback-submitted" aria-labelledby="feedback-submitted-title"><span class="feedback-submitted__icon">${icon('check', 24)}</span><div><h2 id="feedback-submitted-title">رد دعم Spary وصل</h2><p>${safe(merchant.name)} · ${reason ? reason.label : 'متابعة الشكوى'}</p><small>تمت مراجعة الشكوى وتحديث الرد داخل سياق الطلب.</small></div><div class="journey-complaint-response">${icon('shield', 16)}<div><b>رد دعم Spary</b><span>تمت مراجعة الحالة وسيظهر القرار المعتمد هنا.</span></div></div></section>`;
    return `<section class="feedback-submitted" aria-labelledby="feedback-submitted-title"><span class="feedback-submitted__icon">${icon('check', 24)}</span><div><h2 id="feedback-submitted-title">تم إرسال الشكوى · بانتظار رد دعم Spary</h2><p>${safe(merchant.name)} · ${reason ? reason.label : 'متابعة الشكوى'}</p><small>نحتفظ بالسياق ضمن طلبك. سيظهر رد دعم Spary هنا عند اعتماده.</small></div><div class="journey-complaint-response">${icon('clock', 16)}<div><b>رد دعم Spary</b><span>بانتظار المراجعة، ولا تحتاج للتواصل خارج التطبيق.</span></div></div></section>`;
  }

  function faqPanel() {
    return `<section class="feedback-faq" aria-labelledby="feedback-faq-title"><div class="feedback-section-head"><div><h2 id="feedback-faq-title">أسئلة شائعة</h2><p>إجابات قصيرة قبل التقييم أو الشكوى.</p></div><span>RAT-6</span></div><details open><summary>متى يمكنني تقييم التاجر؟</summary><p>بعد تسجيل التسليم أو رفض الاستلام من شركة التوصيل. تعذّر التسليم وحده لا يفتح التقييم.</p></details><details><summary>هل يردّ التاجر على تقييمي؟</summary><p>لا؛ التاجر لا يرد على التقييم داخل التطبيق، ويمكن للإدارة حذف تقييم مخالف عند الحاجة.</p></details><details><summary>ماذا أفعل إذا بقيت المشكلة؟</summary><p>أرسل شكوى من الطلب إلى دعم Spary، وتابع حالة الشكوى والرد داخل التطبيق.</p></details><details><summary>هل أقيّم المورّد؟</summary><p>لا يوجد تقييم للمورّد في الإصدار الأول؛ هذا المسار يخص التاجر صاحب القطعة.</p></details></section>`;
  }

  function complaintEntry() {
    return `<section class="feedback-help" aria-label="مسار الشكوى"><div><span>${icon('help', 17)}</span><div><b>في مشكلة بدها متابعة؟</b><p>أرسل شكوى من الطلب وتابع رد دعم Spary ضمن نفس السياق.</p></div></div><button type="button" class="feedback-secondary feedback-help__action" data-action="complaint">إرسال شكوى من الطلب ${icon('chev', 14)}</button></section>`;
  }

  function actions() {
    if (state === 'rating') return `<div class="feedback-actions"><button type="button" class="feedback-primary" data-action="submit-rating" ${selectedRating ? '' : 'disabled'}>نشر التقييم ${icon('star', 16)}</button><button type="button" class="feedback-secondary" data-action="home">رجوع إلى التقييم والشكوى</button></div>`;
    if (state === 'complaint') return `<div class="feedback-actions"><button type="button" class="feedback-secondary" data-action="home">رجوع إلى التقييم والشكوى</button></div>`;
    if (state === 'escalate') return `<div class="feedback-actions"><button type="button" class="feedback-primary" data-action="submit-complaint" ${selectedReason ? '' : 'disabled'}>إرسال شكوى من الطلب ${icon('send', 15)}</button><button type="button" class="feedback-secondary" data-action="complaint-back">رجوع</button></div>`;
    if (state === 'faq') return `<div class="feedback-actions"><button type="button" class="feedback-secondary" data-action="home">رجوع إلى التقييم والشكوى</button></div>`;
    if (state === 'offline') return `<div class="feedback-actions"><button type="button" class="feedback-primary" data-action="retry">إعادة الاتصال والمحاولة ${icon('ret', 16)}</button><button type="button" class="feedback-secondary" data-action="back">تفاصيل الطلب</button></div>`;
    return `<div class="feedback-actions"><a class="feedback-primary" href="../CUS-07-orders/index.html?state=delivered">رجوع إلى تفاصيل الطلب ${icon('chev', 16)}</a>${state === 'default' ? '<button type="button" class="feedback-secondary" data-action="faq">الأسئلة الشائعة</button>' : ''}</div>`;
  }

  function detailContent() {
    const merchantListState = ['default', 'rated', 'offline'].includes(state);
    return `${topbar()}<main class="feedback-main">${state === 'offline' ? `<div class="feedback-inline-alert" role="status">${icon('globe', 15)}<span><b>نسخة محفوظة للقراءة فقط.</b> لا نرسل تقييمًا أو شكوى قبل عودة الاتصال.</span></div>` : ''}${merchantListState ? merchantList() : ''}${state === 'rating' ? ratingForm() : ''}${state === 'complaint' ? complaintIntro() : ''}${state === 'escalate' ? escalationForm() : ''}${['submitted', 'responded'].includes(state) ? submittedPanel() : ''}${state === 'faq' ? faqPanel() : ''}${['default', 'rated'].includes(state) ? complaintEntry() : ''}${actions()}</main>`;
  }

  function statePanel(kind) {
    const panels = {
      guest: { icon: 'user', title: 'سجّل دخولك حتى تقيّم', copy: 'التقييم والشكوى يظهران ضمن طلباتك بعد التسليم.', primary: 'الدخول برقم الموبايل', action: 'login', secondary: 'رجوع' },
      empty: { icon: 'box', title: 'ما في طلب نقيّمه', copy: 'افتح طلبًا تمّ تسليمه حتى يظهر لك مسار التقييم والشكوى.', primary: 'تفاصيل الطلب', action: 'back', secondary: 'رجوع' },
      'not-eligible': { icon: 'clock', title: 'التقييم غير متاح بعد', copy: 'يفتح التقييم بعد تسجيل التسليم أو رفض الاستلام من شركة التوصيل.', primary: 'تفاصيل الطلب', action: 'back', secondary: 'رجوع' },
      loading: { icon: 'clock', title: 'نجيب أهلية التقييم', copy: 'نحدّث حالة الطلب من المصدر بدون قرار محلي.', primary: '', action: '', secondary: '' },
      error: { icon: 'alert', title: 'ما قدرنا نجيب حالة التقييم', copy: 'صار عطل مؤقت. جرّب مرة ثانية، وبتضل آخر حالة موثوقة محفوظة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'رجوع' },
    }[kind];
    if (kind === 'loading') return `${topbar()}<main class="feedback-state feedback-state--loading" role="status"><span class="feedback-state__icon">${icon('clock', 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><div class="feedback-skeleton"><i></i><i></i><i></i></div></main>`;
    return `${topbar()}<main class="feedback-state feedback-state--${kind}" role="${kind === 'error' ? 'alert' : 'status'}"><span class="feedback-state__icon">${icon(panels.icon, 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><button type="button" class="feedback-primary" data-action="${panels.action}">${icon(kind === 'error' ? 'ret' : kind === 'guest' ? 'user' : 'search', 17)}${panels.primary}</button><button type="button" class="feedback-secondary" data-action="back">${panels.secondary}</button></main>`;
  }

  function render() {
    if (!app) return;
    app.innerHTML = ['guest', 'empty', 'not-eligible', 'loading', 'error'].includes(state) ? statePanel(state) : detailContent();
  }

  app?.addEventListener('click', event => {
    const ratingTarget = event.target.closest('[data-rating]');
    if (ratingTarget && state === 'rating') {
      selectedRating = Number(ratingTarget.dataset.rating);
      render();
      return;
    }
    const reasonTarget = event.target.closest('[data-reason]');
    if (reasonTarget && state === 'escalate') {
      selectedReason = reasonTarget.dataset.reason;
      render();
      return;
    }
    const merchantTarget = event.target.closest('[data-merchant-action]');
    if (merchantTarget) {
      selectedMerchant = merchantTarget.dataset.merchant;
      selectedReason = '';
      complaintText = '';
      setState(merchantTarget.dataset.merchantAction === 'complaint' ? 'complaint' : 'rating');
      return;
    }
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'back') go('../CUS-07-orders/index.html?state=delivered');
    if (action === 'home') setState('default');
    if (action === 'faq') setState('faq');
    if (action === 'complaint') setState('complaint');
    if (action === 'escalate') setState('escalate');
    if (action === 'complaint-back') setState('complaint');
    if (action === 'submit-rating' && selectedRating) setState('rated');
    if (action === 'submit-complaint' && selectedReason) setState('submitted');
    if (action === 'login') go('../SH-02-auth/index.html?from=feedback');
    if (action === 'notifications') go('../SH-07-notifications/index.html');
    if (action === 'retry') { setState('loading'); window.setTimeout(() => setState('default'), 650); }
  });

  app?.addEventListener('input', event => {
    if (event.target.matches('[data-field="complaint"]')) complaintText = event.target.value;
  });

  render();
})();
