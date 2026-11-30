(function () {
  'use strict';

  const app = document.querySelector('#admin-orders-app');
  const params = new URLSearchParams(location.search);
  const allowedStates = ['default', 'shipping', 'unknown', 'delivery-failed', 'manual-edit', 'cancel-sync', 'empty', 'loading', 'offline', 'error', 'permission'];
  let state = allowedStates.includes(params.get('state')) ? params.get('state') : 'default';
  let filter = 'all';
  let editStatus = 'shipping';
  let editReason = '';
  let feedback = '';

  const icon = (name, size = 20) => typeof ic === 'function' ? ic(name, size) : '';
  const safe = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

  const orders = {
    default: [
      { id: 1042, status: 'shipping', label: 'قيد التوصيل', tone: 'info', merchant: 'مركز النشامى لقطع الكوري', connector: 'موصل شركة التوصيل', update: 'آخر مزامنة قبل 4 دقائق', note: 'كل الأجزاء مؤكّدة؛ الطلب خرج إلى التوصيل.', needs: false },
      { id: 1048, status: 'unknown', label: 'حالة خارجية مجهولة', tone: 'warning', merchant: 'قطع غيار أبو سليم', connector: 'موصل شركة التوصيل', update: 'قيمة غير معروفة قبل 8 دقائق', note: 'لم نغيّر حالة الطلب الداخلية بانتظار المراجعة.', needs: true },
      { id: 1049, status: 'delivered', label: 'تمّ التسليم', tone: 'done', merchant: 'الروّاد لقطع السيارات', connector: 'موصل شركة التوصيل', update: 'تأكيد التسليم قبل 21 دقيقة', note: 'حالة مكتملة من المصدر.', needs: false },
    ],
    shipping: [
      { id: 1042, status: 'shipping', label: 'قيد التوصيل', tone: 'info', merchant: 'مركز النشامى لقطع الكوري', connector: 'موصل شركة التوصيل', update: 'آخر مزامنة قبل 4 دقائق', note: 'خرجت الشحنة للتوصيل؛ لا يظهر ETA غير مصدره.', needs: false },
    ],
    unknown: [
      { id: 1048, status: 'unknown', label: 'حالة خارجية مجهولة', tone: 'warning', merchant: 'قطع غيار أبو سليم', connector: 'موصل شركة التوصيل', update: 'القيمة `DELIVERY_PENDING_REVIEW` قبل 8 دقائق', note: 'تبقى الحالة الداخلية كما هي، ويسجّل التنبيه للمراجعة.', needs: true },
    ],
    'delivery-failed': [
      { id: 1050, status: 'confirmed', label: 'فشل إرسال الشحنة', tone: 'error', merchant: 'مؤسسة السرو لقطع السيارات', connector: 'موصل شركة التوصيل', update: 'فشل مستمر بعد محاولات تلقائية', note: 'إذا استمر الفشل 30 دقيقة يظهر تنبيه الإدارة، ولا نعلن نجاح الإرسال.', needs: true },
    ],
    'cancel-sync': [
      { id: 1051, status: 'cancel-sync', label: 'إلغاء لم يتزامن', tone: 'error', merchant: 'الروّاد لقطع السيارات', connector: 'موصل شركة التوصيل', update: 'طلب الإلغاء قبل 6 دقائق', note: 'لا نعلن إلغاء الشحنة حتى يؤكده الموصل.', needs: true },
    ],
    'manual-edit': [
      { id: 1048, status: 'unknown', label: 'حالة خارجية مجهولة', tone: 'warning', merchant: 'قطع غيار أبو سليم', connector: 'موصل شركة التوصيل', update: 'القيمة غير معروفة قبل 8 دقائق', note: 'أي تغيير يدوي يحتاج حالة جديدة وسببًا محفوظًا.', needs: true },
    ],
  };

  function setState(next) {
    state = next;
    const url = new URL(location.href);
    url.searchParams.set('state', next);
    history.replaceState({}, '', url);
    render();
  }

  function stateMeta() {
    return {
      default: ['طابور التشغيل', 'كل الطلبات مع التنبيهات المفتوحة', 'good', 'check'],
      shipping: ['قيد التوصيل', 'آخر حالة من الموصل', 'info', 'truck'],
      unknown: ['تحتاج مراجعة', 'حالة خارجية لم تُطابق', 'warning', 'alert'],
      'delivery-failed': ['فشل تكامل', 'إرسال الشحنة يحتاج متابعة', 'error', 'alert'],
      'manual-edit': ['تعديل موثّق', 'سبب التغيير إلزامي', 'warning', 'edit'],
      'cancel-sync': ['إلغاء غير مكتمل', 'بانتظار تأكيد الموصل', 'error', 'ret'],
      offline: ['قراءة فقط', 'آخر نسخة محفوظة', 'offline', 'globe'],
    }[state] || ['طابور التشغيل', 'كل الطلبات مع التنبيهات المفتوحة', 'good', 'check'];
  }

  function topbar() {
    const [label, hint, tone, symbol] = stateMeta();
    return `<header class="admin-orders-topbar"><div class="admin-orders-topbar__row"><button class="admin-orders-topbar__back" type="button" data-action="back" aria-label="رجوع">${icon('back', 19)}</button><div class="admin-orders-topbar__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : 'Spary'}</div><span class="admin-orders-topbar__notifications" role="img" aria-label="الإشعارات" title="الإشعارات">${icon('bell', 19)}</span></div><div class="admin-orders-topbar__copy"><span>تشغيل الطلبات والتكامل</span><h1>الطلب واضح، <em>والقرار موثّق.</em></h1><p>راقب الحالة من مصدرها، وتدخّل فقط عندما يحتاج الربط أو الطلب مراجعة.</p><div class="admin-orders-topbar__status admin-orders-topbar__status--${tone}">${icon(symbol, 13)}${label} · ${hint}</div></div></header>`;
  }

  function summary() {
    return '<section class="admin-orders-summary" aria-label="ملخص تشغيل الطلبات"><div><b>12</b><span>طلبات مفتوحة</span></div><div><b>2</b><span>تحتاج إجراء</span></div><div><b>1</b><span>تنبيه ربط</span></div></section>';
  }

  function filters(list) {
    const deliveryCount = list.filter(order => ['shipping', 'delivered', 'confirmed'].includes(order.status)).length;
    const needsCount = list.filter(order => order.needs).length;
    return `<nav class="admin-orders-filters" aria-label="فلترة عمليات الطلبات" role="tablist"><button type="button" role="tab" aria-selected="${filter === 'all'}" data-action="filter" data-filter="all">الكل <small>${list.length}</small></button><button type="button" role="tab" aria-selected="${filter === 'delivery'}" data-action="filter" data-filter="delivery">التوصيل <small>${deliveryCount}</small></button><button type="button" role="tab" aria-selected="${filter === 'needs'}" data-action="filter" data-filter="needs">يحتاج إجراء <small>${needsCount}</small></button></nav>`;
  }

  function orderIcon(order) {
    return order.tone === 'done' ? 'check' : order.tone === 'error' ? 'alert' : order.tone === 'warning' ? 'help' : 'truck';
  }

  function orderCard(order) {
    const actionable = order.needs;
    const filteredOut = filter === 'needs' && !order.needs || filter === 'delivery' && !['shipping', 'delivered', 'confirmed'].includes(order.status);
    if (filteredOut) return '';
    const action = state === 'offline' ? '<p class="admin-order-card__locked">قراءة فقط أثناء الانقطاع؛ لا تعديل ولا إعادة مزامنة.</p>' : state === 'manual-edit' ? '<p class="admin-order-card__locked">التعديل مفتوح في اللوحة أعلاه؛ لا نكرر الإجراء داخل البطاقة.</p>' : order.status === 'unknown' ? `<button type="button" class="admin-orders-secondary" data-action="manual-edit" data-id="${order.id}">تعديل الحالة مع سبب</button>` : order.status === 'cancel-sync' ? '<button type="button" class="admin-orders-secondary" data-action="retry">إعادة مزامنة الإلغاء</button>' : actionable ? '<button type="button" class="admin-orders-secondary" data-action="manual-edit" data-id="' + order.id + '">فتح المراجعة</button>' : '<button type="button" class="admin-orders-secondary" data-action="open-detail" data-id="' + order.id + '">فتح سجل الطلب</button>';
    return `<article class="admin-order-card admin-order-card--${order.tone}"><header class="admin-order-card__head"><div><span>طلب <b dir="ltr">${order.id}</b></span><strong>${icon(orderIcon(order), 13)}${safe(order.label)}</strong></div><small>${safe(order.connector)}</small></header><div class="admin-order-card__body"><div class="admin-order-card__merchant"><span>${icon('store', 16)}</span><div><b>${safe(order.merchant)}</b><small>تاجر الطلب · بيانات تشغيلية</small></div></div><div class="admin-order-card__meta"><span>${icon('clock', 13)}${safe(order.update)}</span><span>${icon('shield', 13)}سجل مصدر الحالة</span></div><p class="admin-order-card__note">${safe(order.note)}</p>${action}</div></article>`;
  }

  function incidentNotice() {
    if (state === 'offline') return `<div class="admin-orders-notice admin-orders-notice--offline" role="status">${icon('globe', 16)}<span><b>أنت دون اتصال</b><small>نعرض آخر نسخة محفوظة للقراءة فقط. لا تعديل ولا إعادة مزامنة حتى يعود الاتصال.</small></span></div>`;
    if (state === 'unknown') return `<div class="admin-orders-notice admin-orders-notice--warning" role="alert">${icon('alert', 16)}<span><b>الحالة المجهولة لا تغيّر حالة الطلب</b><small>سجّلنا القيمة الخارجية للمراجعة، وتبقى حالة المنصة كما هي حتى تطابقها الإدارة.</small></span></div>`;
    if (state === 'delivery-failed') return `<div class="admin-orders-notice admin-orders-notice--error" role="alert">${icon('alert', 16)}<span><b>تعطّل الربط يحتاج متابعة</b><small>تُعاد المحاولة تلقائيًا، ويظهر التنبيه بعد استمرار الفشل حسب إعدادات الإدارة.</small></span></div>`;
    if (state === 'cancel-sync') return `<div class="admin-orders-notice admin-orders-notice--error" role="alert">${icon('ret', 16)}<span><b>لم نثبت إلغاء الشحنة بعد</b><small>لا نعرض للزبون نجاح الإلغاء قبل تأكيد شركة التوصيل.</small></span></div>`;
    return '';
  }

  function editPanel(order) {
    return `<section class="admin-edit-panel" aria-labelledby="admin-edit-title"><div class="admin-section-head"><div><span>سجل التدقيق</span><h2 id="admin-edit-title">تعديل حالة طلب ${order.id}</h2></div><small>قرار حساس</small></div><p>عدّل الحالة فقط عند تعطل الربط. السبب إلزامي حتى يظهر ما تغيّر، ومن نفّذه، ولماذا.</p><label>الحالة الجديدة<select data-field="status"><option value="shipping" ${editStatus === 'shipping' ? 'selected' : ''}>قيد التوصيل</option><option value="delivered" ${editStatus === 'delivered' ? 'selected' : ''}>تمّ التسليم</option><option value="cancelled" ${editStatus === 'cancelled' ? 'selected' : ''}>ملغى</option></select></label><label>سبب التعديل <small>إلزامي</small><textarea data-field="reason" rows="3" placeholder="اكتب سبب التدخل الإداري…">${safe(editReason)}</textarea></label><div class="admin-edit-boundary">${icon('shield', 15)}سيُحفظ قبل/بعد والسبب في سجل التدقيق؛ هذه المعاينة لا ترسل تغييرًا خارجيًا.</div><div class="admin-edit-actions"><button type="button" class="admin-orders-primary" data-action="manual-save" ${editReason.trim() ? '' : 'disabled'}>حفظ التعديل ${icon('check', 15)}</button><button type="button" class="admin-orders-secondary" data-action="manual-cancel">إلغاء</button></div></section>`;
  }

  function runtimePanel(kind) {
    const content = {
      loading: ['clock', 'عم نجهّز طابور التشغيل', 'نحدّث الطلبات وحالات الموصل من المصدر.', 'جارٍ التحميل…'],
      error: ['alert', 'ما قدرنا نجيب حالات الطلبات', 'صار عطل مؤقت. لا يوجد أي تعديل محلي على الحالات.', 'إعادة المحاولة'],
      permission: ['shield', 'الوصول مقيد', 'هذا السطح يحتاج صلاحية إدارة الطلبات والتكاملات.', 'راجع الصلاحية'],
    }[state];
    if (!content) return '';
    return `<main class="admin-orders-runtime admin-orders-runtime--${state}" role="${state === 'error' ? 'alert' : 'status'}"><span>${icon(content[0], 30)}</span><h2>${content[1]}</h2><p>${content[2]}</p><button type="button" class="admin-orders-primary" data-action="${state === 'error' ? 'retry' : 'back'}">${content[3]} ${icon('chev', 16)}</button></main>`;
  }

  function render() {
    if (!app) return;
    if (['loading', 'error', 'permission'].includes(state)) {
      app.innerHTML = topbar() + runtimePanel(state);
      return;
    }
    const list = orders[state] || orders.default;
    const reviewOrder = list[0];
    const visible = list.map(orderCard).join('');
    const empty = state === 'empty' || !visible;
    app.innerHTML = `${topbar()}<main class="admin-orders-main">${feedback ? `<div class="admin-orders-feedback" role="status">${icon('check', 15)}${safe(feedback)}</div>` : ''}${incidentNotice()}${summary()}<section class="admin-orders-list-head"><div><span>مركز التشغيل</span><h2>راقب، ثم <em>وثّق القرار.</em></h2></div><small>${empty ? '0' : list.length} طلب</small></section>${filters(list)}${state === 'manual-edit' ? editPanel(reviewOrder) : ''}<section class="admin-orders-list" aria-label="طلبات تحت المراقبة">${empty ? `<div class="admin-orders-empty" role="status">${icon('check', 27)}<h2>لا توجد عناصر مفتوحة</h2><p>كل الحالات ضمن هذا الفلتر هادئة حاليًا، وتبقى سجلات الطلبات السابقة قابلة للرجوع.</p></div>` : visible}</section><p class="admin-orders-footnote">${icon('shield', 14)}صلاحيات العرض والتعديل مصدرها الخادم؛ لا تكفي المعاينة أو إخفاء الزر لحماية البيانات.</p></main>`;
  }

  app?.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'back') history.back();
    if (action === 'filter') { filter = target.dataset.filter || 'all'; render(); }
    if (action === 'manual-edit') { setState('manual-edit'); }
    if (action === 'manual-cancel') { feedback = ''; setState('default'); }
    if (action === 'manual-save' && editReason.trim()) { feedback = 'تم تجهيز التعديل مع سببه لسجل التدقيق — معاينة محلية.'; setState('default'); }
    if (action === 'retry') { feedback = 'أعدنا فتح آخر حالة للمعاينة؛ الإرسال الفعلي يحتاج مصدر التكامل.'; setState('default'); }
    if (action === 'open-detail') { feedback = 'تفاصيل الطلب تفتح في المسار التشغيلي المرتبط.'; render(); }
    event.stopPropagation();
  });

  app?.addEventListener('input', event => {
    if (event.target.matches('[data-field="reason"]')) {
      editReason = event.target.value;
      const save = app.querySelector('[data-action="manual-save"]');
      if (save) save.disabled = !editReason.trim();
    }
  });
  app?.addEventListener('change', event => {
    if (event.target.matches('[data-field="status"]')) editStatus = event.target.value;
  });

  render();
}());
