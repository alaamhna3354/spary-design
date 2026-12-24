'use strict';

// MER-06 is the controlled-name request flow. It protects the catalogue from
// duplicates by asking the merchant to search before sending a new name.
const MERCHANT_NAME_REQUEST_EXAMPLES = ['حساس ABS','مضخة الماء','غطاء الصباب','مروحة الرديتر'];

let merchantNameRequestDraft = null;
let merchantNameRequestFeedback = null;
let merchantNameRequestFormError = '';

function merchantNameRequestState(){
  if (!S.store || S.merchantPartsState === 'permission') return 'permission';
  const params = new URLSearchParams(location.search);
  return S.merchantNameRequestState || params.get('state') || 'default';
}

// Preview-only requests stay in this document and never become catalog records.
const merchantPendingNames = new Set();
const merchantPendingKey = value => role + ':' + partSearch.normalize(value);

function merchantNameRequestStart(query = ''){
  merchantNameRequestDraft = {query, proposed:partSearch.isCode(query) ? '' : query, note:'', none:false};
  merchantNameRequestFeedback = null;
  merchantNameRequestFormError = '';
  return merchantNameRequestDraft;
}

function openMerchantNameRequest(query){
  merchantNameRequestStart(query);
  go('merchant-part-name-request',{merchantNameRequestState:S.merchantPartsState === 'offline' ? 'offline' : 'default'});
}

function merchantNameRequestEnsureDraft(){
  return merchantNameRequestDraft || merchantNameRequestStart(new URLSearchParams(location.search).get('query') || '');
}

function merchantNameRequestProblem(value){
  const key = partSearch.normalize(value);
  if (!key) return 'اكتب اسم القطعة المقترح.';
  if (partSearch.isCode(value)) return 'اكتب اسم القطعة بدل الرقم وحده.';
  if (key.length < 2 || !/\p{L}/u.test(key)) return 'اكتب اسمًا واضحًا من حرفين على الأقل.';
  if (merchantNameOptions(value).exact) return 'هذا الاسم أو مرادفه مسجّل. اختر القطعة من القائمة.';
  if (merchantPendingNames.has(merchantPendingKey(key))) return 'هذا الاسم قيد المراجعة بالفعل.';
  return '';
}

function merchantNameRequestOptions(options){
  return '<div class="merchant-name-request-match-list">' + options.map(({name,oem,key}) =>
    '<button type="button" class="merchant-name-request-match" data-action="merchant-name-request-use-existing" data-key="' + merchantEditorEsc(key) + '" data-id="' + merchantEditorEsc(name.id) + '" data-oem="' + merchantEditorEsc(oem) + '"><span class="merchant-name-request-match__icon">' + ic('tag',18) + '</span><span><b>' + merchantEditorEsc(name.name) + '</b><small>' + merchantNameMeta(name,oem,key) + '</small></span><span class="merchant-name-request-match__use">اختَر' + ic('chev',14) + '</span></button>').join('') + '</div>';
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
  const query = draft.query.trim();
  const code = partSearch.isCode(query);
  const {exact,options} = merchantNameOptions(query,true);
  let result = '';
  if (!query) {
    const examples = MERCHANT_NAME_REQUEST_EXAMPLES.map(value => '<button type="button" class="merchant-name-request-example" data-action="merchant-name-request-example" data-value="' + merchantEditorEsc(value) + '">' + merchantEditorEsc(value) + '</button>').join('');
    result = '<div class="merchant-name-request-examples"><span>جرّب</span>' + examples + '</div>';
  } else if (query.length < 2) {
    result = '<p>اكتب حرفين على الأقل.</p>';
  } else if (options.length) {
    const heading = code ? 'نتائج البحث بالرقم' : exact ? 'الاسم أو مرادفه مسجّل' : 'أسماء قريبة';
    result = '<div class="merchant-name-request-match-head"><span>' + ic('search',18) + '</span><div><b>' + heading + '</b><small>اختَر القطعة لفتحها في المحرّر.</small></div></div>' +
      merchantNameRequestOptions(exact ? options : options.slice(0,4));
    if (!exact && !code && !draft.none) result += '<button type="button" class="merchant-name-request-secondary" data-action="merchant-name-request-none">لا يطابق أي منها</button>';
  } else {
    result = '<div class="merchant-name-request-not-found"><span>' + ic('help',19) + '</span><div><b>' +
      (code ? 'لم نجد هذا الرقم' : 'الاسم غير مسجّل') + '</b><p>' +
      (code ? 'جرّب اسم القطعة في البحث. لا يمكن طلب إضافة رقم وحده.' : 'راجع الاسم المقترح قبل إرسال الطلب.') + '</p></div></div>';
  }
  return '<section class="merchant-name-request-card merchant-name-request-search-card" aria-labelledby="merchant-name-request-search-title"><div class="merchant-name-request-section-head"><div><h2 id="merchant-name-request-search-title">اسم القطعة أو رقمها</h2></div></div>' +
    partSearch.field('merchant-name-request-query',draft.query,ic('search',19),'merchant-name-request-input-wrap merchant-name-request-field') +
    '<div class="merchant-name-request-search-result" aria-live="polite">' + result + '</div></section>';
}

function merchantNameRequestFormBlock(draft){
  const query = draft.query.trim();
  if (query.length < 2 || partSearch.isCode(query)) return '';
  const {exact,options} = merchantNameOptions(query,true);
  if (exact || (options.length && !draft.none)) return '';
  const proposed = merchantNameOptions(draft.proposed,true);
  const error = merchantNameRequestFormError || (draft.proposed ? merchantNameRequestProblem(draft.proposed) : '');
  const results = proposed.exact ? merchantNameRequestOptions(proposed.options) : '';
  return '<form id="merchant-name-request-form" class="merchant-name-request-card merchant-name-request-form-card" aria-labelledby="merchant-name-request-form-title" novalidate><div class="merchant-name-request-section-head"><div><h2 id="merchant-name-request-form-title">طلب إضافة اسم</h2></div></div>' +
    '<label class="merchant-name-request-field"><span>الاسم المقترح <i>مطلوب</i></span><input id="merchant-name-request-proposed" data-name-request-field="proposed" type="text" value="' + merchantEditorEsc(draft.proposed) + '" placeholder="مثال: حساس ABS خلفي" required aria-required="true"></label>' +
    (error ? '<div class="merchant-name-request-form-error" role="alert">' + ic('alert',16) + '<span>' + merchantEditorEsc(error) + '</span></div>' + results : '') +
    '<label class="merchant-name-request-field"><span>معلومة تساعد الإدارة <em>اختياري</em></span><textarea id="merchant-name-request-note" data-name-request-field="note" maxlength="180" placeholder="مثال: يركب على تويوتا كورولا 2014…">' + merchantEditorEsc(draft.note) + '</textarea><small>اكتب الاسم الشعبي أو السيارة أو رقمًا يساعد على التحقق.</small></label>' +
    '<div class="merchant-name-request-trust">' + ic('shield',17) + '<span><b>طلبك لا ينشر قطعة تلقائيًا.</b><small>بعد اعتماد الاسم، ترجعه وتختاره من محرر إضافة القطعة.</small></span></div>' +
    '<button type="submit" class="merchant-name-request-primary merchant-name-request-submit"' + (error ? ' disabled' : '') + '>إرسال الطلب للإدارة' + ic('chev',16) + '</button></form>';
}

function merchantNameRequestReview(draft){
  return '<main class="merchant-name-request-page"><section class="merchant-name-request-hero merchant-name-request-hero--review"><span class="merchant-name-request-hero__icon">' + ic('clock',25) + '</span><h2><em>وصل طلبك.</em></h2></section><section class="merchant-name-request-review-card" aria-labelledby="merchant-name-request-review-title"><div class="merchant-name-request-review-card__status">' + ic('clock',17) + 'قيد مراجعة الإدارة</div><h2 id="merchant-name-request-review-title">' + merchantEditorEsc(draft.proposed || draft.query) + '</h2><p>بعد الاعتماد، بتقدر تختاره من قائمة اسم القطعة داخل محرر الإضافة.</p>' + (draft.note ? '<div class="merchant-name-request-review-card__note"><small>معلومتك للإدارة</small><span>' + merchantEditorEsc(draft.note) + '</span></div>' : '') + '</section><footer class="merchant-name-request-actions"><button type="button" class="merchant-name-request-secondary" data-action="merchant-name-request-new">طلب اسم آخر</button><button type="button" class="merchant-name-request-primary" data-action="merchant-name-request-parts">' + (S.back.at(-1)?.page === 'merchant-part-editor' ? 'عودة للمحرّر' : 'إدارة القطع') + ic('chev',16) + '</button></footer></main>';
}

function merchantPartNameRequestPage(){
  const state = merchantNameRequestState();
  const draft = merchantNameRequestEnsureDraft();
  if (['loading','permission','error','offline'].includes(state)) return merchantNameRequestHeader() + merchantNameRequestRuntime(state);
  if (state === 'review') return merchantNameRequestHeader() + merchantNameRequestReview(draft);
  return merchantNameRequestHeader() + '<main class="merchant-name-request-page"><section class="merchant-name-request-hero"><div><h2>ما لقيت اسمها؟ <em>اطلب إضافته.</em></h2><p>نراجع الاسم قبل إضافته إلى القائمة.</p></div><span class="merchant-name-request-hero__mark">' + ic('search',23) + '</span></section>' + (merchantNameRequestFeedback ? '<div class="merchant-name-request-feedback merchant-name-request-feedback--' + merchantNameRequestFeedback.type + '" role="status">' + ic(merchantNameRequestFeedback.type === 'error' ? 'alert' : 'check',17) + '<span>' + merchantEditorEsc(merchantNameRequestFeedback.text) + '</span></div>' : '') + merchantNameRequestSearchBlock(draft) + merchantNameRequestFormBlock(draft) + '</main>';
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
  const key = target.id === 'merchant-name-request-query' ? 'query' : target.dataset.nameRequestField;
  if (!key || key === 'note') {
    if (key) merchantNameRequestDraft.note = target.value;
    return;
  }
  if (key === 'query') merchantNameRequestStart(target.value);
  else merchantNameRequestDraft.proposed = target.value;
  merchantNameRequestFeedback = null;
  merchantNameRequestFormError = '';
  merchantNameRequestRender();
}, true);

function merchantNameRequestReturn(){
  if (S.back.length) back();
  else if (merchantNameRequestState() === 'permission') go('account',{},false);
  else go('merchant-parts',{merchantPartsState:'default'},false);
}

document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || S?.page !== 'merchant-part-name-request' || !target.closest('.merchant-name-request-page, .merchant-name-request-header')) return;
  const action = target.dataset.action;
  if (action === 'merchant-name-request-back') {
    merchantNameRequestReturn();
  } else if (action === 'merchant-name-request-example') {
    merchantNameRequestStart(target.dataset.value);
    merchantNameRequestRender();
  } else if (action === 'merchant-name-request-none') {
    merchantNameRequestDraft.none = true;
    merchantNameRequestRender();
    document.querySelector('#merchant-name-request-proposed')?.focus();
  } else if (action === 'merchant-name-request-use-existing') {
    const key = target.dataset.key;
    const valid = listingIdentity.find(key);
    if (valid && S.back.at(-1)?.page === 'merchant-part-editor') {
      merchantEditorChooseName(key);
      back();
      merchantEditorReveal('.listing-review,.merchant-editor-combobox');
    } else if (valid) {
      merchantEditorDraft = null;
      S.merchantPartEditorMode = 'add';
      S.merchantPartEditorId = 0;
      merchantEditorEnsureDraft();
      merchantEditorChooseName(key);
      go('merchant-part-editor',{merchantPartEditorState:'default'},false);
    }
  } else if (action === 'merchant-name-request-retry') {
    S.merchantNameRequestState = 'default';
    merchantNameRequestFeedback = {type:'good',text:'رجعنا فتح طلب الاسم.'};
    merchantNameRequestRender();
  } else if (action === 'merchant-name-request-account') {
    go('account');
  } else if (action === 'merchant-name-request-new') {
    merchantNameRequestStart();
    merchantNameRequestFeedback = null;
    merchantNameRequestFormError = '';
    S.merchantNameRequestState = 'default';
    merchantNameRequestRender();
  } else if (action === 'merchant-name-request-parts') {
    merchantNameRequestReturn();
  }
  event.stopImmediatePropagation();
}, true);

document.addEventListener('submit', event => {
  if (S?.page !== 'merchant-part-name-request' || event.target.id !== 'merchant-name-request-form') return;
  event.preventDefault();
  merchantNameRequestReadForm();
  const draft = merchantNameRequestDraft;
  merchantNameRequestFormError = merchantNameRequestProblem(draft.proposed);
  if (!merchantNameRequestFormError && merchantNameRequestState() === 'default') {
    merchantPendingNames.add(merchantPendingKey(draft.proposed));
    S.merchantNameRequestState = 'review';
    document.querySelector('#screen').scrollTop = 0;
    merchantNameRequestFeedback = null;
  }
  merchantNameRequestRender();
  event.stopImmediatePropagation();
}, true);
