'use strict';

// MER-07 keeps the merchant's response queue focused: confirm availability or
// decline the merchant's part, while exposing only the customer data allowed by ORD-14.
let merchantOrdersFeedback = null;
let merchantOrderConfirmId = 0;
let merchantOrderConfirmAction = '';
let merchantOrderRatingId = 0;
let merchantOrderRatingValue = 0;
let merchantOrderRatingPosted = 0;
const MERCHANT_ORDER_UNDO_MS = 120000;
const merchantOrderUndo = Object.create(null);

function merchantOrdersState(){
  const params = new URLSearchParams(location.search);
  return S.merchantOrdersState || params.get('state') || 'default';
}

function merchantOrdersEnsureClock(){
  if (typeof storeT0 !== 'undefined' && !storeT0) storeT0 = Date.now();
}

function merchantOrdersItems(){
  merchantOrdersEnsureClock();
  const source = typeof STORE_ORDERS === 'undefined' ? [] : STORE_ORDERS;
  const state = merchantOrdersState();
  if (!['delivered','refused','customer-rating','customer-rated'].includes(state)) return source;
  const fixtures = {
    delivered: ['delivered', 'done'],
    refused: ['refused', 'late'],
    'customer-rating': ['rating', 'delivered'],
    'customer-rated': ['rated', 'delivered'],
  }[state];
  return source.map((order, index) => ({ ...order, state: fixtures[index] || fixtures[0] }));
}

function merchantOrdersPending(items){
  return items.filter(order => order.state === 'wait');
}

function merchantOrdersStatus(order){
  return {
    wait:['clock','بانتظار ردّك','merchant-order-status--pending'],
    done:['check','أكدت التوفّر','merchant-order-status--done'],
    sorry:['x','اعتذرت عن الطلب','merchant-order-status--declined'],
    late:['clock','انتهت مهلة الرد','merchant-order-status--late'],
    delivered:['truck','تمّ التسليم','merchant-order-status--done'],
    refused:['x','رفض الزبون الاستلام','merchant-order-status--declined'],
    rating:['star','تقييم الزبون متاح','merchant-order-status--rating'],
    rated:['check','قيّمت الزبون','merchant-order-status--done']
  }[order.state] || ['info','حالة الطلب غير متاحة','merchant-order-status--neutral'];
}

function merchantOrdersHeader(){
  return '<header class="merchant-orders-header merchant-surface-header">' +
    '<button class="merchant-orders-header__back merchant-surface-header__back" type="button" data-action="merchant-orders-back" aria-label="رجوع">' + ic('back',21) + '</button>' +
    '<div class="merchant-surface-header__brand" aria-label="Spary">' + (typeof LOCKUP === 'string' ? LOCKUP : 'Spary') + '</div>' +
    '<div class="merchant-surface-header__actions">' + (typeof notificationButton === 'function' ? notificationButton(true) : '') + '</div>' +
  '</header>';
}

function merchantOrdersRuntime(state){
  const copy = {
    loading:['clock','عم نجهّز طلباتك','ثواني وبنجيب آخر الطلبات وحالاتها من حسابك.','جارٍ التحميل…'],
    permission:['shield','طلبات الزبائن للتاجر المقبول فقط','لا يمكن فتح طابور الطلبات قبل قبول صفة التاجر من الإدارة.','راجع حسابك'],
    error:['alert','ما قدرنا نفتح الطلبات','صار عطل مؤقت، وما غيّرنا أي حالة. جرّب مرة ثانية.','إعادة المحاولة']
  }[state];
  if (!copy) return '';
  const action = state === 'permission' ? 'merchant-orders-account' : 'merchant-orders-retry';
  return '<main class="merchant-orders-page"><section class="merchant-orders-runtime merchant-orders-runtime--' + state + '" role="' + (state === 'error' ? 'alert' : 'status') + '">' +
    '<span class="merchant-orders-runtime__icon">' + ic(copy[0],31) + '</span><h2>' + copy[1] + '</h2><p>' + copy[2] + '</p>' +
    '<button class="merchant-orders-primary" type="button" data-action="' + action + '">' + copy[3] + ic('chev',16) + '</button>' +
  '</section></main>';
}

function merchantOrdersHero(items){
  const pending = merchantOrdersPending(items).length;
  const quiet = !items.length;
  return '<section class="merchant-orders-hero" aria-labelledby="merchant-orders-hero-title"><div>' +
    '<h2 id="merchant-orders-hero-title">ردّك السريع، <em>يصنع الثقة.</em></h2>' +
    '<p>أكّد توفر القطعة أو اعتذر عنها خلال 15 دقيقة من أوقات العمل. لا يظهر لك من بيانات الزبون إلا اسمه ومنطقته.</p>' +
    '</div><span class="merchant-orders-hero__mark">' + ic(pending ? 'bell' : 'check',24) + '<b>' + (pending ? 'في طلب بانتظارك' : quiet ? 'طابورك هادئ' : 'كل الطلبات مراجعَة') + '</b><small>' + (pending ? 'ابدأ بالأقرب لانتهاء المهلة' : 'سننبهك عند وصول طلب جديد') + '</small></span></section>';
}

function merchantOrdersRouteSwitcher(){
  return '<nav class="merchant-orders-route-switcher" aria-label="مساحة الطلبات" role="tablist">' +
    '<button type="button" role="tab" aria-selected="true" class="is-active"><span>طلبات الزبائن</span><small>الرد على طلبات قطع متجرك</small></button>' +
    '<button type="button" role="tab" aria-selected="false" data-action="merchant-orders-supplier"><span>طلبات الموردين</span><small>متابعة طلبات التوريد</small></button>' +
  '</nav>';
}

function merchantOrdersSummary(items){
  const pending = merchantOrdersPending(items).length;
  const answered = items.filter(order => ['done','sorry','delivered','refused','rating','rated'].includes(order.state)).length;
  const late = items.filter(order => order.state === 'late').length;
  return '<div class="merchant-orders-summary" aria-label="ملخص الطلبات"><span><b>' + pending + '</b><small>بانتظار ردّك</small></span><i aria-hidden="true"></i><span><b>' + answered + '</b><small>تمت معالجتها</small></span><i aria-hidden="true"></i><span><b>' + late + '</b><small>فاتتها المهلة</small></span></div>';
}

function merchantOrdersFilter(items){
  const current = S.merchantOrdersFilter || 'all';
  return '<nav class="merchant-orders-filters" aria-label="فلترة طلبات الزبائن" role="tablist">' +
    [['all','كل الطلبات',items.length],['pending','بانتظار ردّك',merchantOrdersPending(items).length],['closed','المعالجة',items.filter(order => ['done','sorry','late','delivered','refused','rating','rated'].includes(order.state)).length]].map(([value,label,count]) => '<button type="button" role="tab" aria-selected="' + (current === value) + '" data-action="merchant-orders-filter" data-value="' + value + '">' + label + '<small>' + count + '</small></button>').join('') +
    '</nav>';
}

function merchantOrdersRatingForm(order){
  const labels = ['نجمة واحدة','نجمتان','٣ نجوم','٤ نجوم','٥ نجوم'];
  return '<div class="merchant-order-rating" aria-label="تقييم الزبون"><div><b>قيّم تجربة الاستلام</b><small>تقييم الزبون متاح بعد التسليم أو رفض الاستلام.</small></div><div class="merchant-order-rating__stars" role="radiogroup" aria-label="تقييم الزبون بالنجوم">' + [1,2,3,4,5].map(value => '<button type="button" class="merchant-order-rating__star ' + (value <= merchantOrderRatingValue ? 'is-selected' : '') + '" data-rating-order="' + order.id + '" data-rating-value="' + value + '" role="radio" aria-checked="' + (value === merchantOrderRatingValue) + '" aria-label="' + labels[value - 1] + '">' + ic('star',20) + '</button>').join('') + '</div><button type="button" class="merchant-orders-primary" data-action="merchant-order-rate-submit" data-id="' + order.id + '" ' + (merchantOrderRatingValue ? '' : 'disabled') + '>نشر تقييم الزبون ' + ic('star',15) + '</button></div>';
}

function merchantOrdersCard(order){
  const l = L.find(item => item.id === order.item);
  if (!l) return '';
  const cardState = merchantOrderRatingPosted === order.id ? 'rated' : order.state;
  const [icon,label,statusClass] = merchantOrdersStatus({ ...order, state: cardState });
  const waiting = cardState === 'wait';
  const remaining = waiting ? leftOf(order) : 0;
  const nearLimit = waiting && remaining <= 300;
  const offline = merchantOrdersState() === 'offline';
  const ratingEligible = !offline && ['delivered','refused','rating'].includes(cardState);
  const ratingOpen = ratingEligible && merchantOrderRatingId === order.id;
  const result = {
    done: 'أكدت توفر القطعة. ننتظر اكتمال بقية أجزاء الطلب.',
    sorry: 'اعتذرت عن التوفر، وأُبلغ الزبون ليختار بديلًا أو يلغي.',
    late: 'لم يصل رد ضمن المهلة، وأُبلغ الزبون بخيار التاجر البديل.',
    delivered: 'تمّ تسجيل التسليم. يمكنك تقييم الزبون عن تجربة الاستلام.',
    refused: 'سجّلت شركة التوصيل رفض الاستلام؛ التقييم متاح وفق هذا الحدث.',
    rated: 'نشرت تقييم الزبون من حسابك. لا يمكن تعديله من هنا.',
  }[cardState] || 'تمت معالجة الطلب.';
  const resultTitle = {
    done: 'تم تأكيد التوفّر',
    sorry: 'تم تسجيل الاعتذار',
    late: 'انتهت مهلة الرد',
    delivered: 'تم تسجيل التسليم',
    refused: 'تم تسجيل رفض الاستلام',
    rated: 'تم نشر التقييم',
  }[cardState] || 'تمت معالجة الطلب';
  return '<article class="merchant-order-card merchant-order-card--' + cardState + (nearLimit ? ' is-near-limit' : '') + '" data-order-id="' + order.id + '">' +
    '<div class="merchant-order-card__head"><div><span class="merchant-order-number">طلب <b class="num">' + order.id + '</b></span><span class="merchant-order-status ' + statusClass + '">' + ic(icon,13) + label + '</span></div><time>' + (waiting ? 'وصل الآن' : 'تمت المعالجة') + '</time></div>' +
    '<div class="merchant-order-customer"><span class="merchant-order-customer__avatar" aria-hidden="true">' + merchantOrdersEsc(order.who.slice(0,1)) + '</span><div><b>' + merchantOrdersEsc(order.who) + '</b><small>' + merchantOrdersEsc(order.area) + '</small></div><span class="merchant-order-privacy">' + ic('shield',12) + 'بيانات محدودة</span></div>' +
    '<div class="merchant-order-part"><span class="merchant-order-part__media"><img src="' + photo(l) + '" alt=""></span><div><b>' + merchantOrdersEsc(nm(l.n).name) + '</b><small>' + merchantOrdersEsc(l.cars) + '</small><span class="merchant-order-part__price"><strong class="num">' + price(lp(l)) + '</strong> د.أ · قطعة واحدة</span></div></div>' +
    (waiting ? '<div class="merchant-order-deadline"><span>' + ic(nearLimit ? 'alert' : 'clock',15) + '<span><b>' + (nearLimit ? 'اقتربت نهاية المهلة' : 'مهلة الرد من أوقات العمل') + '</b><small>التذكير يُرسل تلقائيًا بعد 10 دقائق عمل</small></span></span><strong class="num" data-merchant-order-clock="' + order.id + '">' + mmss(remaining) + '</strong></div>' : ratingOpen ? merchantOrdersRatingForm(order) : '<div class="merchant-order-result merchant-order-result--' + cardState + '" role="status"><span class="merchant-order-result__icon">' + ic(icon,16) + '</span><span class="merchant-order-result__copy"><b>' + resultTitle + '</b><small>' + result + '</small></span></div>' + merchantOrderUndoMarkup(order)) +
    (waiting && !offline ? '<div class="merchant-order-actions"><button type="button" class="merchant-orders-secondary" data-action="merchant-order-decline" data-id="' + order.id + '">اعتذر</button><button type="button" class="merchant-orders-primary" data-action="merchant-order-accept" data-id="' + order.id + '">' + ic('check',15) + 'متوفرة، أكّد</button></div>' : ratingEligible && !ratingOpen && cardState !== 'rated' ? '<div class="merchant-order-actions merchant-order-actions--single"><button type="button" class="merchant-orders-primary" data-action="merchant-order-rate-open" data-id="' + order.id + '">' + ic('star',15) + 'قيّم الزبون</button></div>' : '') +
  '</article>';
}

function merchantOrderUndoMarkup(order){
  const record = merchantOrderUndo[order.id];
  if (!record) return '';
  const remaining = Math.max(0, Math.ceil((record.expiresAt - Date.now()) / 1000));
  if (!record.expired && remaining > 0) {
    return '<div class="merchant-order-undo merchant-order-undo--active" role="status"><span class="merchant-order-undo__icon">' + ic('ret',15) + '</span><span class="merchant-order-undo__copy"><b>فيك تتراجع عن الإجراء</b><small>بعد انتهاء المهلة، تواصل مع دعم Spary لأي تعديل.</small></span><strong class="num" data-merchant-order-undo-clock="' + order.id + '">' + mmss(remaining) + '</strong><button type="button" class="merchant-orders-secondary" data-action="merchant-order-undo" data-id="' + order.id + '">تراجع</button></div>';
  }
  record.expired = true;
  return '<div class="merchant-order-undo merchant-order-undo--expired" role="status"><span class="merchant-order-undo__icon">' + ic('shield',15) + '</span><span class="merchant-order-undo__copy"><b>انتهت مهلة التراجع</b><small>إذا احتجت تعديل هذا الإجراء، تواصل مع دعم Spary.</small></span><strong class="merchant-order-undo__ended">منتهٍ</strong></div>';
}

function merchantOrdersOffline(){
  return '<div class="merchant-orders-offline" role="status">' + ic('info',16) + '<span><b>أنت بلا اتصال</b><small>نعرض آخر نسخة محفوظة. لا نرسل قبولًا أو اعتذارًا حتى يعود الاتصال.</small></span><button type="button" data-action="merchant-orders-retry">حاول مرة ثانية</button></div>';
}

function merchantOrdersEmpty(filtered){
  return '<section class="merchant-orders-empty" aria-live="polite"><span>' + ic(filtered ? 'filter' : 'bell',25) + '</span><h2>' + (filtered ? 'ما في طلبات بهالحالة' : 'طابورك هادئ حاليًا') + '</h2><p>' + (filtered ? 'بدّل الفلتر حتى تشوف كل الطلبات.' : 'لما يطلب زبون قطعة من متجرك، رح تظهر هون مع مهلة الرد.') + '</p>' + (filtered ? '' : '<button type="button" class="merchant-orders-secondary" data-action="merchant-orders-parts">راجع قطع متجرك' + ic('chev',15) + '</button>') + '</section>';
}

function merchantOrdersConfirmDialog(){
  if (!merchantOrderConfirmId) return '';
  const accepting = merchantOrderConfirmAction === 'accept';
  const title = accepting ? 'تأكيد توفر القطعة' : 'تأكيد الاعتذار عن الطلب';
  const copy = accepting ? 'سيتم إبلاغ الزبون بأن القطعة متوفرة، ثم ينتقل الطلب للخطوة التالية.' : 'سيتم إبلاغ الزبون بأن القطعة غير متوفرة ليختار بديلًا أو يلغي الجزء.';
  const actionLabel = accepting ? 'نعم، أكّد التوفر' : 'نعم، اعتذر';
  return '<div class="merchant-orders-confirm-backdrop" data-action="merchant-order-confirm-cancel" aria-hidden="true"></div>' +
    '<section class="merchant-orders-confirm" role="dialog" aria-modal="true" aria-labelledby="merchant-orders-confirm-title">' +
      '<span class="merchant-orders-confirm__icon ' + (accepting ? '' : 'merchant-orders-confirm__icon--danger') + '">' + ic(accepting ? 'check' : 'x',21) + '</span>' +
      '<span class="merchant-orders-confirm__eyebrow">' + (accepting ? 'تأكيد التوفّر' : 'قرار الطلب') + '</span>' +
      '<h2 id="merchant-orders-confirm-title">' + title + '</h2>' +
      '<p>' + copy + '</p>' +
      '<div class="merchant-orders-confirm__actions"><button type="button" class="merchant-orders-secondary" data-action="merchant-order-confirm-cancel">رجوع</button><button type="button" class="' + (accepting ? 'merchant-orders-primary' : 'merchant-orders-danger') + '" data-action="merchant-order-confirm-submit" data-id="' + merchantOrderConfirmId + '">' + actionLabel + '</button></div>' +
    '</section>';
}

function merchantOrdersPage(){
  const state = merchantOrdersState();
  if (['loading','permission','error'].includes(state)) return merchantOrdersHeader() + merchantOrdersRuntime(state);
  const items = merchantOrdersItems();
  if (state === 'customer-rating' && !merchantOrderRatingId) merchantOrderRatingId = items[0]?.id || 0;
  const displayItems = state === 'empty' ? [] : items;
  const current = S.merchantOrdersFilter || 'all';
  const visible = current === 'pending' ? displayItems.filter(order => order.state === 'wait') : current === 'closed' ? displayItems.filter(order => ['done','sorry','late','delivered','refused','rating','rated'].includes(order.state)) : displayItems;
  const reminder = state === 'reminder' || merchantOrdersPending(displayItems).some(order => leftOf(order) <= 300);
  return merchantOrdersHeader() + '<main class="merchant-orders-page"><section class="merchant-orders-content">' + merchantOrdersHero(displayItems) + merchantOrdersRouteSwitcher() + (merchantOrdersFeedback ? '<div class="merchant-orders-feedback merchant-orders-feedback--' + merchantOrdersFeedback.type + '" role="status">' + ic(merchantOrdersFeedback.type === 'good' ? 'check' : 'info',16) + '<span>' + merchantOrdersEsc(merchantOrdersFeedback.text) + '</span></div>' : '') + (state === 'offline' ? merchantOrdersOffline() : '') + (reminder ? '<div class="merchant-orders-reminder" role="status">' + ic('bell',16) + '<span><b>تذكير طلب غير مجاب</b><small>التذكير تلقائي بعد 10 دقائق عمل، والمهلة تُحسب ضمن ساعات العمل المعتمدة.</small></span></div>' : '') + merchantOrdersSummary(displayItems) + '<div class="merchant-orders-list-head"><div><span>طابور الطلبات</span><h2>راجع، ثم <em>جاوب بوضوح.</em></h2></div><small>' + visible.length + ' طلب</small></div>' + merchantOrdersFilter(displayItems) + '<section class="merchant-orders-list" aria-label="قائمة طلبات الزبائن">' + (visible.length ? visible.map(merchantOrdersCard).join('') : merchantOrdersEmpty(current !== 'all')) + '</section><p class="merchant-orders-privacy-note">' + ic('shield',15) + '<span>خصوصية الزبون محفوظة: يظهر الاسم والمنطقة فقط. رقم الهاتف والعنوان التفصيلي يصلان لشركة التوصيل وحدها.</span></p></section></main>' + merchantOrdersConfirmDialog();
}

const merchantOrdersEsc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));

function merchantOrdersRender(){
  const root = document.querySelector('#screen');
  if (!root || S.page !== 'merchant-orders') return;
  root.innerHTML = merchantOrdersPage();
}

function merchantOrdersUpdateClock(){
  if (S?.page !== 'merchant-orders') return;
  merchantOrdersItems().filter(order => order.state === 'wait').forEach(order => {
    document.querySelectorAll('[data-merchant-order-clock="' + order.id + '"]').forEach(node => node.textContent = mmss(leftOf(order)));
  });
  let shouldRender = false;
  Object.keys(merchantOrderUndo).forEach(id => {
    const record = merchantOrderUndo[id];
    if (!record.expired && record.expiresAt <= Date.now()) { record.expired = true; shouldRender = true; }
    if (!record.expired) document.querySelectorAll('[data-merchant-order-undo-clock="' + id + '"]').forEach(node => node.textContent = mmss(Math.max(0, Math.ceil((record.expiresAt - Date.now()) / 1000))));
  });
  if (shouldRender) merchantOrdersRender();
}

document.addEventListener('click', event => {
  const ratingTarget = event.target.closest('[data-rating-order]');
  if (ratingTarget && S?.page === 'merchant-orders') {
    merchantOrderRatingId = Number(ratingTarget.dataset.ratingOrder);
    merchantOrderRatingValue = Number(ratingTarget.dataset.ratingValue);
    merchantOrdersRender();
    event.stopImmediatePropagation();
    return;
  }
  const target = event.target.closest('[data-action]');
  if (!target || S?.page !== 'merchant-orders' || !target.closest('.merchant-orders-page, .merchant-orders-header, .merchant-orders-confirm, .merchant-orders-confirm-backdrop')) return;
  const action = target.dataset.action;
  const id = Number(target.dataset.id);
  if (action === 'merchant-orders-back') {
    back();
  } else if (action === 'merchant-orders-supplier') {
    if (typeof openMerchantSupplierOrders === 'function') openMerchantSupplierOrders();
  } else if (action === 'merchant-orders-filter') {
    S.merchantOrdersFilter = target.dataset.value || 'all';
    merchantOrderConfirmId = 0;
    merchantOrderConfirmAction = '';
    merchantOrdersRender();
  } else if (action === 'merchant-order-accept') {
    merchantOrderConfirmId = id;
    merchantOrderConfirmAction = 'accept';
    merchantOrdersRender();
  } else if (action === 'merchant-order-decline') {
    merchantOrderConfirmId = id;
    merchantOrderConfirmAction = 'decline';
    merchantOrdersRender();
  } else if (action === 'merchant-order-confirm-cancel') {
    merchantOrderConfirmId = 0;
    merchantOrderConfirmAction = '';
    merchantOrdersRender();
  } else if (action === 'merchant-order-confirm-submit') {
    const order = merchantOrdersItems().find(item => item.id === id);
    if (order) {
      const accepting = merchantOrderConfirmAction === 'accept';
      order.state = accepting ? 'done' : 'sorry';
      merchantOrderUndo[id] = { action: accepting ? 'accept' : 'decline', expiresAt: Date.now() + MERCHANT_ORDER_UNDO_MS, expired: false };
      merchantOrderConfirmId = 0;
      merchantOrderConfirmAction = '';
      merchantOrdersFeedback = accepting ? {type:'good',text:'تم تأكيد توفر القطعة، وبلغنا الزبون.'} : {type:'notice',text:'اعتذرت عن الطلب، وبلغنا الزبون بخيار التاجر البديل.'};
      merchantOrdersRender();
    }
  } else if (action === 'merchant-order-undo') {
    const order = merchantOrdersItems().find(item => item.id === id);
    const record = merchantOrderUndo[id];
    if (order && record && !record.expired && record.expiresAt > Date.now()) {
      order.state = 'wait';
      delete merchantOrderUndo[id];
      merchantOrdersFeedback = {type:'good',text:'تم التراجع عن الإجراء، وعاد الطلب بانتظار ردّك.'};
      merchantOrdersRender();
    } else {
      if (record) record.expired = true;
      merchantOrdersFeedback = {type:'notice',text:'انتهت مهلة التراجع. تواصل مع دعم Spary لأي تعديل.'};
      merchantOrdersRender();
    }
  } else if (action === 'merchant-order-rate-open') {
    merchantOrderRatingId = id;
    merchantOrderRatingValue = 0;
    merchantOrdersRender();
  } else if (action === 'merchant-order-rate-submit') {
    if (merchantOrderRatingValue) {
      merchantOrderRatingPosted = id;
      merchantOrderRatingId = 0;
      merchantOrdersFeedback = {type:'good',text:'تم نشر تقييم الزبون ضمن سجل الطلب.'};
      merchantOrdersRender();
    }
  } else if (action === 'merchant-orders-retry') {
    S.merchantOrdersState = 'default';
    merchantOrdersFeedback = {type:'good',text:'رجعنا آخر طلبات متجرك.'};
    merchantOrdersRender();
  } else if (action === 'merchant-orders-account') {
    go('account');
  } else if (action === 'merchant-orders-parts') {
    go('merchant-parts',{merchantPartsState:'default'});
  }
  event.stopImmediatePropagation();
}, true);

setInterval(merchantOrdersUpdateClock, 1000);
