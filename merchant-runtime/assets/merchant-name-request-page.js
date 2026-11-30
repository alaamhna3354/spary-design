'use strict';

// MER-06 is the controlled-name request flow. It protects the catalogue from
// duplicates by asking the merchant to search before sending a new name.
const MERCHANT_NAME_REQUEST_EXAMPLES = ['حساس ABS','مضخة الماء','غطاء الصباب','مروحة الرديتر'];

let merchantNameRequestDraft = null;
let merchantNameRequestFeedback = null;
let merchantNameRequestFormError = '';

function merchantNameRequestState(){
  const params = new URLSearchParams(location.search);
  return S.merchantNameRequestState || params.get('state') || 'default';
}

function merchantNameRequestEnsureDraft(){
  if (merchantNameRequestDraft) return merchantNameRequestDraft;
  const params = new URLSearchParams(location.search);
  const query = params.get('query') || '';
  merchantNameRequestDraft = {query, proposed:query, note:''};
  merchantNameRequestFeedback = null;
  merchantNameRequestFormError = '';
  return merchantNameRequestDraft;
}

function merchantNameRequestMatches(value){
  const query = norm(String(value || ''));
  if (!query) return [];
  return NAMES.filter(item => {
    const haystack = norm([item.name,...(item.alt || [])].join(' '));
    return haystack.includes(query) || query.includes(norm(item.name));
  }).slice(0,4);
}

function merchantNameRequestHeader(){
  return '<header class="merchant-name-request-header merchant-surface-header">' +
    '<button class="merchant-name-request-header__back merchant-surface-header__back" type="button" data-action="merchant-name-request-back" aria-label="رجوع">' + ic('back',21) + '</button>' +
    '<div class="merchant-surface-header__brand" aria-label="Spary">' + (typeof LOCKUP === 'string' ? LOCKUP : 'Spary') + '</div>' +
    '<div class="merchant-surface-header__actions">' + (typeof notificationButton === 'function' ? notificationButton(true) : '') + '</div>' +
  '</header>';
}

function merchantNameRequestRuntime(state){
  const copy = {
    loading:['clock','عم نجهّز طلب الاسم','ثواني ونفتح لك البحث وقائمة الأسماء المعتمدة.','جارٍ التحميل…'],
    permission:['shield','طلب الأسماء للتاجر المقبول فقط','لا يمكن إرسال طلب اسم قطعة قبل قبول صفة التاجر من الإدارة.','راجع حسابك'],
    error:['alert','ما قدرنا نفتح طلب الاسم','صار عطل مؤقت، لكن ما أرسلنا أي طلب. جرّب مرة ثانية.','إعادة المحاولة'],
    offline:['info','المسودة محفوظة بدون اتصال','بقي الاسم الذي كتبته محفوظًا على هذا الجهاز. أعد الاتصال حتى نرسل الطلب للإدارة.','حاول مرة ثانية']
  }[state];
  if (!copy) return '';
  const action = state === 'permission' ? 'merchant-name-request-account' : 'merchant-name-request-retry';
  return '<main class="merchant-name-request-page"><section class="merchant-name-request-runtime merchant-name-request-runtime--' + state + '" role="' + (state === 'error' ? 'alert' : 'status') + '">' +
    '<span class="merchant-name-request-runtime__icon">' + ic(copy[0],31) + '</span><h2>' + copy[1] + '</h2><p>' + copy[2] + '</p>' +
    '<button class="merchant-name-request-primary" type="button" data-action="' + action + '">' + copy[3] + ic('chev',16) + '</button>' +
  '</section></main>';
}

function merchantNameRequestSearchBlock(draft){
  const query = String(draft.query || '').trim();
  const matches = merchantNameRequestMatches(query);
  const examples = MERCHANT_NAME_REQUEST_EXAMPLES.map(value => '<button type="button" class="merchant-name-request-example" data-action="merchant-name-request-example" data-value="' + merchantEditorEsc(value) + '">' + merchantEditorEsc(value) + '</button>').join('');
  let result = '<div class="merchant-name-request-search-empty"><span>' + ic('search',19) + '</span><p>اكتب الاسم الرسمي أو الاسم الذي يسمّيه الزبائن، ونفتّش بالقائمة قبل ما نرسل طلبًا جديدًا.</p></div>';
  if (query && query.length < 2) result = '<div class="merchant-name-request-search-empty"><span>' + ic('info',19) + '</span><p>اكتب حرفين على الأقل حتى نعرض لك أقرب نتيجة.</p></div>';
  if (matches.length) {
    result = '<div class="merchant-name-request-match-head"><span>' + ic('check',18) + '</span><div><b>لقينا أسماء قريبة بالقائمة</b><small>استخدم الاسم الرسمي حتى تظهر القطعة للزبون بشكل موحّد.</small></div></div>' +
      '<div class="merchant-name-request-match-list">' + matches.map(item => '<button type="button" class="merchant-name-request-match" data-action="merchant-name-request-use-existing" data-id="' + merchantEditorEsc(item.id) + '"><span class="merchant-name-request-match__icon">' + ic(item.img || 'box',18) + '</span><span><b>' + merchantEditorEsc(item.name) + '</b><small>' + merchantEditorEsc((item.alt || [])[0] || 'اسم رسمي من Spary') + '</small></span><span class="merchant-name-request-match__use">استخدمه' + ic('chev',14) + '</span></button>').join('') + '</div>';
  } else if (query.length >= 2) {
    result = '<div class="merchant-name-request-not-found"><span>' + ic('help',19) + '</span><div><b>ما لقينا هذا الاسم بالقائمة</b><p>إذا كان اسم قطعة جديدًا، كمّل الطلب أسفل الصفحة ونرسله للإدارة للمراجعة.</p></div></div>';
  }
  return '<section class="merchant-name-request-card merchant-name-request-search-card" aria-labelledby="merchant-name-request-search-title"><div class="merchant-name-request-section-head"><div><h2 id="merchant-name-request-search-title">ابحث بالاسم أولًا</h2><p>نمنع التكرار ونخلّي الاسم ثابتًا بكل مكان.</p></div><span>أساسي</span></div><label class="merchant-name-request-field"><span>اسم القطعة أو اسمها الشعبي</span><div class="merchant-name-request-input-wrap">' + ic('search',19) + '<input id="merchant-name-request-query" data-name-request-field="query" type="search" value="' + merchantEditorEsc(draft.query) + '" placeholder="مثال: حساس ABS أو دينمو" autocomplete="off" aria-label="ابحث عن اسم القطعة"></div></label><div class="merchant-name-request-examples"><span>جرّب</span>' + examples + '</div><div class="merchant-name-request-search-result" aria-live="polite">' + result + '</div></section>';
}

function merchantNameRequestFormBlock(draft){
  const query = String(draft.query || '').trim();
  if (!query || query.length < 2 || merchantNameRequestMatches(query).length) return '';
  return '<form id="merchant-name-request-form" class="merchant-name-request-card merchant-name-request-form-card" aria-labelledby="merchant-name-request-form-title" novalidate><div class="merchant-name-request-section-head"><div><h2 id="merchant-name-request-form-title">خلّينا نرسله للإدارة</h2><p>ما منوعد بمدة، لكن منوصّل الطلب للجهة الصحيحة.</p></div><span>إرسال</span></div>' +
    '<div class="merchant-name-request-proposed"><span>' + ic('tag',18) + '</span><div><small>الاسم الذي سنراجعه</small><b>' + merchantEditorEsc(draft.proposed || draft.query) + '</b></div></div>' +
    '<label class="merchant-name-request-field"><span>الاسم المقترح <i>مطلوب</i></span><input id="merchant-name-request-proposed" data-name-request-field="proposed" type="text" value="' + merchantEditorEsc(draft.proposed || draft.query) + '" placeholder="مثال: حساس ABS خلفي" required aria-required="true"></label>' +
    '<label class="merchant-name-request-field"><span>معلومة تساعد الإدارة <em>اختياري</em></span><textarea id="merchant-name-request-note" data-name-request-field="note" maxlength="180" placeholder="مثال: يركب على تويوتا كورولا 2014…">' + merchantEditorEsc(draft.note) + '</textarea><small>اكتب الاسم الشعبي أو السيارة أو رقمًا يساعد على التحقق.</small></label>' +
    '<div class="merchant-name-request-trust">' + ic('shield',17) + '<span><b>طلبك لا ينشر قطعة تلقائيًا.</b><small>بعد اعتماد الاسم، ترجعه وتختاره من محرر إضافة القطعة.</small></span></div>' +
    '<div class="merchant-name-request-form-error"' + (merchantNameRequestFormError ? '' : ' hidden') + ' role="alert">' + ic('alert',16) + '<span>' + merchantEditorEsc(merchantNameRequestFormError) + '</span></div>' +
    '<button type="submit" class="merchant-name-request-primary merchant-name-request-submit">إرسال الطلب للإدارة' + ic('chev',16) + '</button></form>';
}

function merchantNameRequestReview(draft){
  return '<main class="merchant-name-request-page"><section class="merchant-name-request-hero merchant-name-request-hero--review"><span class="merchant-name-request-hero__icon">' + ic('clock',25) + '</span><h2>وصل الطلب، <em>والاسم قيد المراجعة.</em></h2><p>الإدارة تراجع الاسم قبل إضافته للقائمة الرسمية. ما منعرض موعدًا قبل اعتماد الطلب.</p></section><section class="merchant-name-request-review-card" aria-labelledby="merchant-name-request-review-title"><div class="merchant-name-request-review-card__status">' + ic('clock',17) + 'قيد مراجعة الإدارة</div><h2 id="merchant-name-request-review-title">' + merchantEditorEsc(draft.proposed || draft.query) + '</h2><p>بعد الاعتماد، بتقدر تختاره من قائمة اسم القطعة داخل محرر الإضافة.</p>' + (draft.note ? '<div class="merchant-name-request-review-card__note"><small>معلومتك للإدارة</small><span>' + merchantEditorEsc(draft.note) + '</span></div>' : '') + '</section><footer class="merchant-name-request-actions"><button type="button" class="merchant-name-request-secondary" data-action="merchant-name-request-new">طلب اسم آخر</button><button type="button" class="merchant-name-request-primary" data-action="merchant-name-request-parts">إدارة القطع' + ic('chev',16) + '</button></footer></main>';
}

function merchantPartNameRequestPage(){
  const state = merchantNameRequestState();
  const draft = merchantNameRequestEnsureDraft();
  if (['loading','permission','error','offline'].includes(state)) return merchantNameRequestHeader() + merchantNameRequestRuntime(state);
  if (state === 'review') return merchantNameRequestHeader() + merchantNameRequestReview(draft);
  return merchantNameRequestHeader() + '<main class="merchant-name-request-page"><section class="merchant-name-request-hero"><div><h2>ما لقيت اسمها؟ <em>اطلب إضافته.</em></h2><p>ابحث أولًا بقائمة Spary. إذا ما لقينا الاسم، أرسل طلبًا واضحًا للإدارة للمراجعة.</p></div><span class="merchant-name-request-hero__mark">' + ic('search',23) + '</span></section>' + (merchantNameRequestFeedback ? '<div class="merchant-name-request-feedback merchant-name-request-feedback--' + merchantNameRequestFeedback.type + '" role="status">' + ic(merchantNameRequestFeedback.type === 'error' ? 'alert' : 'check',17) + '<span>' + merchantEditorEsc(merchantNameRequestFeedback.text) + '</span></div>' : '') + merchantNameRequestSearchBlock(draft) + merchantNameRequestFormBlock(draft) + '</main>';
}

function merchantNameRequestReadForm(){
  const root = document.querySelector('#merchant-name-request-form');
  if (!root || !merchantNameRequestDraft) return;
  root.querySelectorAll('[data-name-request-field]').forEach(field => { merchantNameRequestDraft[field.dataset.nameRequestField] = field.value; });
}

function merchantNameRequestRender(){
  const root = document.querySelector('#screen');
  if (!root || S.page !== 'merchant-part-name-request') return;
  const active = document.activeElement;
  const activeId = active?.id;
  const selectionStart = active?.selectionStart;
  root.innerHTML = merchantPartNameRequestPage();
  const next = activeId && root.querySelector('#' + activeId);
  if (next) { next.focus({preventScroll:true}); if (typeof selectionStart === 'number') { try { next.setSelectionRange(selectionStart,selectionStart); } catch {} } }
}

document.addEventListener('input', event => {
  const target = event.target;
  if (S?.page !== 'merchant-part-name-request' || !target.closest('.merchant-name-request-page')) return;
  const key = target.dataset.nameRequestField;
  if (!key) return;
  const previous = merchantNameRequestDraft[key];
  merchantNameRequestDraft[key] = target.value;
  if (key === 'query' && (!merchantNameRequestDraft.proposed || merchantNameRequestDraft.proposed === previous)) merchantNameRequestDraft.proposed = target.value;
  merchantNameRequestFeedback = null;
  merchantNameRequestFormError = '';
  merchantNameRequestRender();
}, true);

document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || S?.page !== 'merchant-part-name-request' || !target.closest('.merchant-name-request-page, .merchant-name-request-header')) return;
  const action = target.dataset.action;
  if (action === 'merchant-name-request-back') {
    merchantNameRequestReadForm();
    back();
  } else if (action === 'merchant-name-request-example') {
    const value = target.dataset.value || '';
    merchantNameRequestDraft.query = value;
    merchantNameRequestDraft.proposed = value;
    merchantNameRequestFeedback = null;
    merchantNameRequestFormError = '';
    merchantNameRequestRender();
  } else if (action === 'merchant-name-request-use-existing') {
    const item = NAMES.find(name => name.id === target.dataset.id);
    if (item) {
      S.merchantPartEditorPrefillName = item.id;
      merchantEditorDraft = null;
      merchantEditorKey = '';
      go('merchant-part-editor',{merchantPartEditorMode:'add',merchantPartEditorId:0,merchantPartEditorState:'default'});
      setTimeout(() => toast('اخترنا الاسم الرسمي داخل محرر إضافة القطعة.'),0);
    }
  } else if (action === 'merchant-name-request-retry') {
    S.merchantNameRequestState = 'default';
    merchantNameRequestFeedback = {type:'good',text:'رجعنا فتح طلب الاسم.'};
    merchantNameRequestRender();
  } else if (action === 'merchant-name-request-account') {
    go('account');
  } else if (action === 'merchant-name-request-new') {
    merchantNameRequestDraft = {query:'',proposed:'',note:''};
    merchantNameRequestFeedback = null;
    merchantNameRequestFormError = '';
    S.merchantNameRequestState = 'default';
    merchantNameRequestRender();
  } else if (action === 'merchant-name-request-parts') {
    go('merchant-parts',{merchantPartsState:'default'});
  }
  event.stopImmediatePropagation();
}, true);

document.addEventListener('submit', event => {
  if (S?.page !== 'merchant-part-name-request' || event.target.id !== 'merchant-name-request-form') return;
  event.preventDefault();
  merchantNameRequestReadForm();
  const draft = merchantNameRequestDraft;
  if (!draft.proposed || norm(draft.proposed).length < 2) merchantNameRequestFormError = 'اكتب اسم القطعة بشكل أوضح حتى نرسله للإدارة.';
  else if (merchantNameRequestMatches(draft.proposed).length) merchantNameRequestFormError = 'هذا الاسم موجود بالقائمة. اختَر الاسم الرسمي من النتائج بدل إرسال طلب مكرر.';
  else {
    merchantNameRequestFormError = '';
    S.merchantNameRequestState = 'review';
    merchantNameRequestFeedback = null;
  }
  merchantNameRequestRender();
  event.stopImmediatePropagation();
}, true);
