'use strict';

// SUP-05 — supplier subscription. The screen makes the plan lifecycle clear:
// active, ending, grace/expired, manual renewal, and administration review.
(() => {
  const app = document.querySelector('#supplier-subscription-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const supportedStates = ['active', 'ending', 'expired', 'transfer', 'review', 'loading', 'offline', 'error', 'permission'];
  const requestedState = params.get('state');
  let state = supportedStates.includes(requestedState) || requestedState === 'unauthorized' ? (requestedState === 'unauthorized' ? 'permission' : requestedState) : 'active';
  const isCustomerView = ['customer', 'shopper'].includes(params.get('as') || params.get('audience'));
  let transferReturnState = ['active', 'ending', 'expired', 'review'].includes(state) ? state : 'active';
  let toast = '';
  let announcement = '';
  let toastTimer;
  let transferReference = '';
  let receiptFile = null;

  const iconPaths = {
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    box: '<path d="m4 8.5 8-4.5 8 4.5v8L12 21l-8-4.5v-8Z"/><path d="m4.5 8.7 7.5 4.3 7.5-4.3M12 13v8"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4"/>',
    tag: '<path d="M20 13.5 13.5 20 4 10.5V4h6.5L20 13.5Z"/><circle cx="8" cy="8" r="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
    alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
    wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/>',
    cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 10h.01M18 14h.01"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
    chevron: '<path d="m15 5-7 7 7 7"/>',
    store: '<path d="M4 10v10h16V10M3 5h18l-1 5H4L3 5ZM9 20v-6h6v6"/><path d="M4 10c0 1.3 1 2 2.2 2 1.2 0 2.1-.7 2.4-1.6.4.9 1.3 1.6 2.5 1.6s2.1-.7 2.5-1.6c.3.9 1.2 1.6 2.4 1.6 1.2 0 2.2-.7 2.2-2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'
    ,bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>'
  };
  const ico = (name, size = 20, className = '') => `<svg class="supplier-subscription-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  const header = () => `<header class="supplier-subscription-topbar supplier-surface-header">
    <button type="button" class="supplier-subscription-back supplier-surface-header__back" data-action="back" aria-label="العودة إلى مساحة المورد">${ico('arrowRight', 21)}</button>
    <div class="supplier-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span class="supplier-surface-header__brand--word">Spary</span>'}</div>
    <div class="supplier-surface-header__actions"><button type="button" class="surface-top-action surface-top-action--accent surface-top-action--notification" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${ico('bell', 19)}<span class="cart-badge notification-badge">3</span></button></div>
  </header>`;

  const heroCopy = {
    active: ['توريدك مستمر، <em>والقرار واضح.</em>', 'الباقة مفعّلة الآن. لا تحتاج لأي إجراء؛ يظهر التجديد عند اقتراب الانتهاء حتى لا ينقطع التوريد.', 'الباقة مفعّلة', 'باقي 21 يومًا', 'shield'],
    ending: ['جدّد قبل ما <em>تتوقف الطلبات.</em>', 'اقترب انتهاء الباقة. ابدأ التجديد الآن لتحافظ على ظهور العروض واستقبال طلبات التجار المقبولين.', 'المتبقي', '3 أيام تقريبًا', 'clock'],
    expired: ['بياناتك محفوظة، <em>والظهور ينتظر التجديد.</em>', 'انتهت مدة الاشتراك. خلال مهلة ما بعد الاشتراك تبقى بياناتك وطلباتك السابقة محفوظة، بينما تتوقف الطلبات الجديدة.', 'حالة المورد', 'مهلة ما بعد الاشتراك', 'alert'],
    transfer: ['خطوة واحدة قبل <em>طلب التجديد.</em>', 'أرسل مرجع التحويل أو الإيصال. لا تتغير صلاحيات المورد قبل مطابقة التحويل وتفعيل الإدارة.', 'الخطوة الحالية', 'إرسال الطلب', 'upload'],
    review: ['طلبك عند الإدارة، <em>والبيانات محفوظة.</em>', 'تم حفظ طلب التجديد. تبقى الحالة الحالية كما هي حتى تؤكد الإدارة التحويل وتفعّل الباقة.', 'الحالة الحالية', 'قيد المراجعة', 'clock']
  };

  const hero = stateKey => {
    const copy = heroCopy[stateKey] || heroCopy.active;
    return `<section class="supplier-subscription-hero" aria-labelledby="supplier-subscription-hero-title"><span class="supplier-subscription-hero__watermark" aria-hidden="true">${ico('shield', 166)}</span><div><h2 id="supplier-subscription-hero-title">${copy[0]}</h2><p>${copy[1]}</p><div class="supplier-subscription-hero__note">${ico(copy[4], 18)}<span>${copy[2]} · ${copy[3]}</span></div></div></section>`;
  };

  const currentPlan = stateKey => {
    const expired = stateKey === 'expired';
    const ending = stateKey === 'ending';
    const review = stateKey === 'review';
    const offline = stateKey === 'offline';
    const transfer = stateKey === 'transfer';
    const status = expired ? 'منتهية · ضمن المهلة' : ending ? 'تقترب من الانتهاء' : review ? 'طلب التجديد قيد المراجعة' : transfer ? 'بانتظار إرسال الطلب' : offline ? 'حالة محفوظة · قراءة فقط' : 'مفعّلة · باقي 21 يومًا';
    const offersValue = expired ? '0' : '3';
    const offersLabel = expired ? 'عروض ظاهرة' : 'عروض سارية';
    const action = offline ? '' : transfer ? 'focus-transfer' : review ? 'focus-review' : expired || ending ? 'renew' : '';
    const label = transfer ? 'الانتقال إلى نموذج التجديد' : review ? 'مراجعة خطوات الطلب' : 'ابدأ التجديد يدويًا';
    return `<section class="supplier-subscription-current supplier-subscription-current--${expired ? 'expired' : review ? 'review' : ending ? 'ending' : 'active'}" aria-labelledby="supplier-current-title">
      <div class="supplier-subscription-current-head"><span>${ico(review ? 'clock' : expired ? 'alert' : transfer ? 'upload' : 'shield', 17)}<span><small>الباقة الحالية</small><b id="supplier-current-title">الباقة المميّزة</b></span></span><strong>${status}</strong></div>
      <div class="supplier-subscription-current-stats"><span><b>24</b><small>صنف منشور</small></span><i aria-hidden="true"></i><span><b>200</b><small>حد الباقة</small></span><i aria-hidden="true"></i><span><b>${offersValue}</b><small>${offersLabel}</small></span></div>
      <p>${expired ? 'توقفت العروض والطلبات الجديدة بعد انتهاء المهلة، لكن الكتالوج والطلبات السابقة لا تُحذف.' : ending ? 'أرسل طلب التجديد قبل الانتهاء حتى تستمر المزايا والظهور دون انقطاع.' : review ? 'راجع خطوات الطلب أدناه؛ لا نغيّر المزايا قبل مطابقة التحويل وتأكيد الخطة من الإدارة.' : transfer ? 'بيانات التحويل والنموذج موجودان أدناه. ابدأ من المرجع أو الإيصال ثم أرسل الطلب للمراجعة.' : offline ? 'نعرض آخر نسخة محفوظة فقط. لا نرسل طلب تجديد أو نغيّر حالة الاشتراك دون اتصال.' : 'تستمر الطلبات والعروض ضمن الباقة الحالية حتى انتهاء المدة. يظهر زر التجديد عند اقتراب الانتهاء.'}</p>
      ${action ? `<button type="button" class="supplier-subscription-primary supplier-subscription-current-action" data-action="${action}">${label}${ico('chevron', 15)}</button>` : ''}
    </section>`;
  };

  const grace = stateKey => stateKey === 'ending' ? `<aside class="supplier-subscription-grace supplier-subscription-grace--warm" role="status">${ico('clock', 17)}<span><b>باقي 3 أيام على انتهاء الاشتراك.</b><small>أرسل التجديد يدويًا الآن، وستبقى الباقة الحالية فعّالة أثناء مراجعة الإدارة.</small></span></aside>` : stateKey === 'expired' ? `<aside class="supplier-subscription-grace supplier-subscription-grace--expired" role="status">${ico('alert', 17)}<span><b>مهلة ما بعد الاشتراك: 5 أيام قابلة للضبط.</b><small>خلال المهلة تبقى البيانات محفوظة، لكن العروض مخفية والطلبات الجديدة متوقفة حتى التجديد.</small></span></aside>` : '';

  const benefits = () => `<section class="supplier-subscription-benefits" aria-labelledby="supplier-benefits-title"><div class="supplier-subscription-section-head"><div><h2 id="supplier-benefits-title">الباقة التي <em>تفتح مساحة للتوريد.</em></h2><p>المزايا والحدود النهائية يحددها صاحب المشروع من لوحة الإدارة.</p></div><strong>حسب اعتماد الإدارة</strong></div><ul>
    <li>${ico('box', 17)}<span><b>حتى 200 صنف منشور</b><small>الحد يتبع الباقة المفعّلة، ويمكن أن يتغيّر عند التجديد.</small></span></li>
    <li>${ico('clipboard', 17)}<span><b>استقبال طلبات التجار المقبولين</b><small>تظهر الطلبات الجديدة في طابور المورد مع مهلة الرد.</small></span></li>
    <li>${ico('tag', 17)}<span><b>إضافة عروض الجملة</b><small>سعر العرض وتاريخ نهايته يبقيان واضحين للتاجر.</small></span></li>
    <li>${ico('truck', 17)}<span><b>أولوية دعم المورد</b><small>تُطبّق وفق تعريف الباقة المعتمد من الإدارة.</small></span></li>
  </ul></section>`;

  const timeline = () => `<section class="supplier-subscription-timeline" aria-labelledby="supplier-timeline-title"><div class="supplier-subscription-section-head"><div><h2 id="supplier-timeline-title">من التحويل إلى <em>التفعيل.</em></h2><p>كل خطوة لها صاحب قرار واضح.</p></div><strong>الإدارة مصدر القرار</strong></div><ol>
    <li class="is-done"><i>${ico('upload', 13)}</i><span><b>أرسلت المرجع أو الإيصال</b><small>طلبك محفوظ ضمن حساب المورد.</small></span></li>
    <li class="is-active"><i>${ico('clock', 13)}</i><span><b>مطابقة الإدارة</b><small>نراجع التحويل والباقة المطلوبة.</small></span></li>
    <li><i>${ico('shield', 13)}</i><span><b>تفعيل الاشتراك</b><small>تعود المزايا والظهور بعد الموافقة فقط.</small></span></li>
  </ol><div class="supplier-subscription-notice">${ico('info', 17)}<span>لا يتغيّر وضع المورد تلقائيًا؛ التفعيل يحدث من الإدارة بعد المطابقة.</span></div><div class="supplier-subscription-actions"><button type="button" class="supplier-subscription-primary" data-action="back">العودة لمساحة المورد</button><button type="button" class="supplier-subscription-secondary" data-action="renew">إرسال تجديد آخر</button></div></section>`;

  const transfer = () => `<section class="supplier-subscription-transfer" aria-labelledby="supplier-transfer-title"><div class="supplier-subscription-section-head"><div><h2 id="supplier-transfer-title">أرسل التحويل <em>بوضوح.</em></h2><p>الدفع يتم مباشرة لصاحب المشروع نقدًا أو بتحويل خارج التطبيق، والتفعيل يبقى قرار الإدارة.</p></div><strong>لا تفعيل تلقائي</strong></div><div class="supplier-subscription-bank"><span>${ico('cash', 18)}<b>بيانات التحويل</b><small>توضيحية للمعاينة</small></span><dl><dt>المستفيد</dt><dd>Spary Subscriptions</dd><dt>IBAN</dt><dd dir="ltr">JO00 SPAR 0000 0000 0000 0000</dd><dt>سبب التحويل</dt><dd>تجديد مورد — رقم الحساب</dd></dl></div><form id="supplier-subscription-transfer-form" novalidate><label class="supplier-subscription-field" for="supplier-subscription-reference"><span>رقم العملية أو المرجع <b>*</b></span><input id="supplier-subscription-reference" name="reference" type="text" dir="ltr" placeholder="مثال: TRX-2048" autocomplete="off" aria-describedby="supplier-subscription-form-error"></label><label class="supplier-subscription-upload"><input id="supplier-subscription-receipt" name="receipt" type="file" accept="image/*,.pdf"><span id="supplier-subscription-upload-label">${ico('upload', 18)}<b>أرفق إيصال التحويل</b><small>JPG أو PDF · اختياري في المعاينة</small></span></label><p class="supplier-subscription-form-error" id="supplier-subscription-form-error" role="alert"></p><div class="supplier-subscription-notice">${ico('shield', 17)}<span>إرسال الطلب لا يغيّر الصلاحيات. ننتظر مطابقة التحويل وتأكيد الإدارة.</span></div><div class="supplier-subscription-actions"><button type="submit" class="supplier-subscription-primary">أرسل طلب التجديد${ico('check', 16)}</button><button type="button" class="supplier-subscription-secondary" data-action="back-plan">رجوع لحالة الاشتراك</button></div></form></section>`;

  const offlineNotice = () => `<div class="supplier-subscription-offline" role="status">${ico('wifi', 16)}<span><b>أنت دون اتصال</b><small>نعرض آخر حالة محفوظة للقراءة فقط. لا نرسل طلب تجديد حتى يعود الاتصال.</small></span><button type="button" data-action="retry">حاول مرة ثانية</button></div>`;

  const runtime = runtimeState => {
    const copy = {
      loading: ['clock', 'عم نجهّز تفاصيل الاشتراك', 'ثواني وبنجيب حالة الباقة والمهلة من حسابك.', 'جارٍ التحميل…'],
      error: ['alert', 'ما قدرنا نفتح الاشتراك', 'صار عطل مؤقت، وما غيّرنا أي صلاحية أو مدة. جرّب مرة ثانية.', 'إعادة المحاولة'],
      permission: ['shield', 'اشتراك المورد للمورد المقبول فقط', 'لا يمكن إدارة باقة المورد قبل قبول الصفة من الإدارة.', 'راجع حسابي'],
      customer: ['shield', 'اشتراك المورد غير ظاهر للزبون', 'أنت في تجربة الزبون، لذلك لا نعرض مدة الباقة أو بيانات التفعيل هنا.', 'أتسوّق لنفسي']
    }[runtimeState];
    const action = runtimeState === 'permission' ? 'account' : runtimeState === 'customer' ? 'shop' : 'retry';
    return `<main class="supplier-subscription-runtime supplier-subscription-runtime--${runtimeState}" role="${runtimeState === 'error' ? 'alert' : 'status'}"><span class="supplier-subscription-runtime-icon">${ico(copy[0], 31)}</span><h2>${copy[1]}</h2><p>${copy[2]}</p><button type="button" class="supplier-subscription-primary" data-action="${action}">${copy[3]}${ico('chevron', 16)}</button>${runtimeState === 'customer' ? '<button type="button" class="supplier-subscription-secondary supplier-subscription-runtime-secondary" data-action="account">العودة إلى حسابي</button>' : ''}</main>`;
  };

  const skeleton = () => `<main class="supplier-subscription-skeleton" aria-label="جارٍ تحميل اشتراك المورد" aria-busy="true"><i class="line line--short"></i><i class="line"></i><i class="hero"></i><i class="card"></i><i class="card"></i><p>عم نحمّل آخر حالة للاشتراك…</p></main>`;

  const privacy = () => `<p class="supplier-subscription-privacy">${ico('shield', 15)}<span>الإدارة وحدها تفعّل الاشتراك وتعدّل حدوده. بيانات التحويل لا تظهر إلا للحسابات المخوّلة.</span></p>`;

  const dock = () => `<nav class="dock supplier-subscription-dock" aria-label="تنقل المورد"><button class="nav-item" type="button" data-action="catalog">${ico('box', 22)}<span class="nav-label">الكتالوج</span></button><button class="nav-item" type="button" data-action="orders">${ico('clipboard', 22)}<span class="nav-label">الطلبات</span></button><button class="nav-item nav-home" type="button" data-action="home"><span class="home-disc">${ico('store', 40)}</span><span class="nav-label">المورّد</span></button><button class="nav-item" type="button" data-action="subscription" aria-current="page">${ico('shield', 22)}<span class="nav-label">الباقة</span></button><button class="nav-item" type="button" data-action="account">${ico('user', 22)}<span class="nav-label">حسابي</span></button></nav>`;

  const content = () => {
    const bodyState = state === 'active' || state === 'ending' || state === 'expired' || state === 'transfer' || state === 'review' ? state : 'active';
    return `<main class="supplier-subscription-main"><section class="supplier-subscription-content">${hero(bodyState)}${toast ? `<div class="supplier-subscription-feedback" role="status">${ico('check', 16)}<span>${esc(toast)}</span></div>` : ''}${state === 'offline' ? offlineNotice() : ''}${bodyState === 'transfer' ? `${currentPlan('transfer')}${transfer()}` : bodyState === 'review' ? `${currentPlan('review')}${timeline()}` : `${currentPlan(state === 'offline' ? 'offline' : bodyState)}${grace(bodyState)}${benefits()}`}${privacy()}</section></main>`;
  };

  const render = () => {
    const scrollTop = app.querySelector('.supplier-subscription-scroll')?.scrollTop || 0;
    const protectedView = isCustomerView || state === 'permission';
    const body = isCustomerView ? runtime('customer') : state === 'loading' ? skeleton() : state === 'error' || protectedView ? runtime(state) : content();
    const shellBody = protectedView ? `<div class="supplier-subscription-scroll">${body}</div>` : `<div class="supplier-subscription-scroll">${header()}${body}</div>${dock()}`;
    app.innerHTML = `<div class="supplier-subscription-shell${protectedView ? ' is-protected' : ''}">${shellBody}<p class="supplier-subscription-sr-only" aria-live="polite">${esc(announcement)}</p></div>`;
    app.querySelector('.supplier-subscription-scroll').scrollTop = scrollTop;
    const reference = app.querySelector('#supplier-subscription-reference');
    if (reference) reference.value = transferReference;
    const receipt = app.querySelector('#supplier-subscription-receipt');
    if (receipt && receiptFile) {
      const files = new DataTransfer();
      files.items.add(receiptFile);
      receipt.files = files.files;
      receipt.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  const say = message => {
    clearTimeout(toastTimer);
    app.querySelector('.supplier-subscription-toast')?.remove();
    const feedback = document.createElement('div');
    feedback.className = 'supplier-subscription-toast';
    feedback.setAttribute('role', 'status');
    feedback.textContent = message;
    app.querySelector('.supplier-subscription-shell').append(feedback);
    toastTimer = window.setTimeout(() => feedback.remove(), 3800);
  };
  const focusSection = selector => {
    const section = app.querySelector(selector);
    if (!section) return;
    section.scrollIntoView({ block: 'start' });
    const target = section.querySelector('h2');
    if (target) { target.tabIndex = -1; target.focus({ preventScroll: true }); }
  };
  const route = path => window.location.assign(new URL(path, location.href).toString());
  const backPath = () => `../SUP-02-supplier-space/index.html${state === 'expired' ? '?state=expired' : ''}`;

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'back' || action === 'home') { route(backPath()); return; }
    if (action === 'notifications') { route('../SH-07-notifications/index.html?from=header&role=supplier'); return; }
    if (action === 'renew') { transferReturnState = ['active', 'ending', 'expired', 'review'].includes(state) ? state : transferReturnState; state = 'transfer'; toast = ''; announcement = 'فتحنا نموذج طلب تجديد الاشتراك'; render(); focusSection('.supplier-subscription-transfer'); return; }
    if (action === 'focus-transfer') { document.querySelector('.supplier-subscription-transfer')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); window.setTimeout(() => document.querySelector('#supplier-subscription-reference')?.focus(), 250); return; }
    if (action === 'focus-review' || action === 'review') { document.querySelector('.supplier-subscription-timeline')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (action === 'back-plan') { state = transferReturnState; render(); app.querySelector('.supplier-subscription-scroll').scrollTop = 0; return; }
    if (action === 'retry') { state = 'loading'; announcement = 'جارٍ إعادة تحميل الاشتراك'; render(); window.setTimeout(() => { state = 'active'; render(); say('رجعنا آخر حالة محفوظة للاشتراك.'); }, 700); return; }
    if (action === 'catalog') { route('../SUP-03-supplier-catalog/index.html?from=supplier-subscription' + (state === 'expired' ? '&state=expired' : '')); return; }
    if (action === 'orders') { route('../SUP-04-supplier-orders/index.html?from=supplier-subscription'); return; }
    if (action === 'account') { route('../SH-05-account/index.html?state=logged&from=supplier-subscription'); return; }
    if (action === 'shop') { route('../../index.html#as=customer'); return; }
    if (action === 'discounts') { route(`../SUP-03-supplier-catalog/index.html?from=supplier-subscription&filter=discounted${state === 'expired' ? '&state=expired' : ''}`); return; }
    if (action === 'subscription') { say('أنت في صفحة الباقة الآن.'); }
  });

  app.addEventListener('submit', event => {
    if (event.target.id !== 'supplier-subscription-transfer-form') return;
    event.preventDefault();
    const input = document.querySelector('#supplier-subscription-reference');
    const error = document.querySelector('#supplier-subscription-form-error');
    if (!input?.value.trim()) { if (error) error.textContent = 'اكتب رقم العملية أو المرجع قبل الإرسال.'; input?.setAttribute('aria-invalid', 'true'); input?.focus(); return; }
    state = 'review';
    toast = 'حفظنا طلب التجديد. تبقى الحالة الحالية حتى تراجع الإدارة التحويل.';
    announcement = toast;
    render();
    focusSection('.supplier-subscription-timeline');
  });

  app.addEventListener('input', event => {
    if (event.target.id !== 'supplier-subscription-reference') return;
    transferReference = event.target.value;
    event.target.removeAttribute('aria-invalid');
    app.querySelector('#supplier-subscription-form-error').textContent = '';
  });

  app.addEventListener('change', event => {
    if (event.target.id !== 'supplier-subscription-receipt' || !event.target.files?.[0]) return;
    receiptFile = event.target.files[0];
    const label = document.querySelector('#supplier-subscription-upload-label');
    if (label) label.innerHTML = ico('check', 18) + '<b>' + esc(event.target.files[0].name) + '</b><small>تم تجهيز الإيصال للإرسال</small>';
  });

  render();
})();
