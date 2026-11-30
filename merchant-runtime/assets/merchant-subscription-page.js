'use strict';

// MER-09 makes the merchant plan lifecycle explicit: free by default, manual
// transfer for an upgrade or renewal, then an administration-controlled result.
let merchantSubscriptionFeedback = null;

const MERCHANT_SUBSCRIPTION_STATES = ['free','upgrade','transfer','review','premium','ending','expired','loading','offline','error','permission'];

function merchantSubscriptionState(){
  const params = new URLSearchParams(location.search);
  const fromUrl = params.get('state');
  return S.merchantSubscriptionState && S.merchantSubscriptionState !== 'default'
    ? S.merchantSubscriptionState
    : MERCHANT_SUBSCRIPTION_STATES.includes(fromUrl) ? fromUrl : 'default';
}

function merchantSubscriptionEffectiveState(){
  const state = merchantSubscriptionState();
  if (state !== 'default') return state;
  if (S.merchantPlan === 'premium') return 'premium';
  if (S.merchantPlan === 'upgrade-review') return 'review';
  return 'free';
}

function merchantSubscriptionIsPremium(state = merchantSubscriptionEffectiveState()){
  return S.merchantPlan === 'premium' || ['premium','ending','expired'].includes(state);
}

function merchantSubscriptionHeader(){
  return '<header class="merchant-subscription-header merchant-surface-header">' +
    '<button class="merchant-subscription-header__back merchant-surface-header__back" type="button" data-action="merchant-subscription-back" aria-label="رجوع">' + ic('back',21) + '</button>' +
    '<div class="merchant-surface-header__brand" aria-label="Spary">' + (typeof LOCKUP === 'string' ? LOCKUP : 'Spary') + '</div>' +
    '<div class="merchant-surface-header__actions">' + (typeof notificationButton === 'function' ? notificationButton(true) : '') + '</div>' +
  '</header>';
}

function merchantSubscriptionHero(state){
  const copy = {
    free:['ابدأ مجانًا، وطوّرها وقت الحاجة.','الباقة المجانية فعّالة بدون انتهاء. قارن المميّزة واطلبها فقط عندما تحتاج مساحة نشر أو ظهورًا أكبر.','الباقة المجانية','بدون انتهاء','shield'],
    upgrade:['قارن قبل ما تطلب.','شوف بالضبط ماذا تضيف الباقة المميّزة، ثم أرسل طلبك بتحويل يدوي من دون تغيير الصلاحيات قبل موافقة الإدارة.','اختيارك الحالي','مجانية افتراضية','sparkle'],
    transfer:['حوّل يدويًا، ونحن نراجع.','أرسل المرجع أو الإيصال، وتبقى باقتك الحالية فعّالة حتى تطابق الإدارة التحويل وتفعّل الخطة.','الخطوة الحالية','إرسال التحويل','upload'],
    review:['طلبك عند الإدارة.','تم حفظ طلب الترقية. ستبقى الباقة المجانية فعّالة حتى تؤكد الإدارة التحويل وتفعّل المميّزة.','الحالة الحالية','قيد المراجعة','clock'],
    premium:['مزايا متجرك مفعّلة.','الباقة المميّزة تمنحك حد نشر أكبر، ظهورًا مميّزًا، وعروضًا للزبائن ضمن مدة الاشتراك.','الباقة الحالية','مميّزة مفعّلة','check'],
    ending:['جدّد قبل ما ينقطع الظهور.','اقترب انتهاء الباقة. أرسل طلب التجديد يدويًا حتى تحافظ على الظهور والمزايا الحالية.','المتبقي','٣ أيام تقريبًا','clock'],
    expired:['بياناتك محفوظة، والظهور ينتظر التجديد.','انتهت مدة الباقة. تبقى القطع والطلبات السابقة محفوظة، وتبدأ مهلة التجديد قبل إيقاف ظهور القطع.','حالة المتجر','مهلة تجديد قابلة للضبط','alert']
  }[state] || ['خطة متجرك واضحة.','راجع حالة الباقة والإجراء التالي من مكان واحد.','الاشتراك','مراجعة الحالة','shield'];
  return '<section class="merchant-subscription-hero" aria-labelledby="merchant-subscription-hero-title"><div><h2 id="merchant-subscription-hero-title">' + copy[0] + '</h2><p>' + copy[1] + '</p></div><span class="merchant-subscription-hero__mark">' + ic(copy[4],24) + '<b>' + copy[2] + '</b><small>' + copy[3] + '</small></span></section>';
}

function merchantSubscriptionCurrent(state){
  const premium = merchantSubscriptionIsPremium(state);
  const review = state === 'review' || S.merchantPlan === 'upgrade-review';
  const expired = state === 'expired';
  const label = premium ? 'الباقة المميّزة' : 'الباقة المجانية';
  const status = expired ? 'انتهت المدة · القطع محفوظة' : premium ? (state === 'ending' ? 'قربت تنتهي · جدّد يدويًا' : 'مفعّلة · باقي ٢٣ يومًا') : review ? 'فعّالة حتى قرار الإدارة' : 'فعّالة بدون انتهاء';
  const limit = premium ? 200 : 20;
  const action = premium ? 'merchant-subscription-renew' : review ? 'merchant-subscription-review' : state === 'upgrade' ? 'merchant-subscription-transfer' : 'merchant-subscription-upgrade';
  const actionLabel = premium ? 'تجديد الباقة يدويًا' : review ? 'عرض حالة الطلب' : state === 'upgrade' ? 'تابع إلى تعليمات التحويل' : 'قارن الباقة المميّزة';
  return '<section class="merchant-subscription-current merchant-subscription-current--' + (premium ? 'premium' : review ? 'review' : 'free') + (expired ? ' is-expired' : '') + '" aria-label="الباقة الحالية">' +
    '<div class="merchant-subscription-current__head"><span>' + ic(premium ? 'sparkle' : review ? 'clock' : 'shield',17) + '<span><small>الباقة الحالية</small><b>' + label + '</b></span></span><strong>' + status + '</strong></div>' +
    '<div class="merchant-subscription-current__stats"><span><b>' + limit + '</b><small>حد القطع المنشورة</small></span><i aria-hidden="true"></i><span><b>' + (premium ? 'متاح' : '—') + '</b><small>العروض</small></span><i aria-hidden="true"></i><span><b>' + (premium ? 'مميّز' : 'أساسي') + '</b><small>الظهور</small></span></div>' +
    '<p>' + (expired ? 'التجديد يعيد المزايا والظهور بعد تأكيد الإدارة. القطع لا تُحذف من حسابك.' : premium ? 'التجديد يدوي، ولا تتغير المزايا قبل تأكيد الإدارة.' : review ? 'لا تتغير الصلاحيات قبل مطابقة التحويل وتأكيد الخطة.' : 'ابدأ بالحد الأساسي دون مدة انتهاء، ثم اطلب الترقية عندما يكبر مخزونك.') + '</p>' +
    '<button type="button" class="merchant-subscription-current__action" data-action="' + action + '">' + actionLabel + ic('chev',15) + '</button>' +
  '</section>';
}

function merchantSubscriptionBenefits(){
  return '<section class="merchant-subscription-benefits" aria-labelledby="merchant-subscription-benefits-title"><div class="merchant-subscription-section-head"><div><span>لما يكبر متجرك</span><h2 id="merchant-subscription-benefits-title">الباقة المميّزة <em>تفتح مساحة أكبر.</em></h2></div><strong>حسب اعتماد الإدارة</strong></div><ul>' +
    '<li>' + ic('box',17) + '<span><b>حتى ٢٠٠ قطعة منشورة</b><small>حد الباقة قابل للضبط من الإدارة.</small></span></li>' +
    '<li>' + ic('tag',17) + '<span><b>إضافة عروض للزبائن</b><small>سعر عرض وتاريخ نهاية ضمن الميزة.</small></span></li>' +
    '<li>' + ic('sparkle',17) + '<span><b>ظهور مميّز لكل قطعك</b><small>لا يوجد رصيد منفصل للتمييز.</small></span></li>' +
    '<li>' + ic('phone',17) + '<span><b>أولوية الدعم</b><small>تُطبق حسب تعريف الباقة المعتمدة.</small></span></li>' +
  '</ul><p class="merchant-subscription-benefits__note">السعر والمدة يحددهما صاحب المشروع من لوحة الإدارة. الاشتراك لا يتم بالدفع داخل التطبيق.</p></section>';
}

function merchantSubscriptionTimeline(){
  return '<section class="merchant-subscription-timeline" aria-labelledby="merchant-subscription-timeline-title"><div class="merchant-subscription-section-head"><div><span>مسار الترقية</span><h2 id="merchant-subscription-timeline-title">من التحويل إلى التفعيل.</h2></div><strong>الإدارة مصدر القرار</strong></div><ol>' +
    '<li class="is-done"><i>' + ic('check',13) + '</i><span><b>أرسلت المرجع أو الإيصال</b><small>طلبك محفوظ ضمن حساب المتجر.</small></span></li>' +
    '<li class="is-active"><i>' + ic('clock',13) + '</i><span><b>مطابقة الإدارة</b><small>نراجع التحويل والخطة المطلوبة.</small></span></li>' +
    '<li><i>' + ic('shield',13) + '</i><span><b>تفعيل الباقة المميّزة</b><small>تظهر المزايا بعد الموافقة فقط.</small></span></li>' +
  '</ol><div class="merchant-subscription-notice">' + ic('info',17) + '<span>حتى يتم التفعيل، تبقى الباقة المجانية والقطع المنشورة عليها كما هي.</span></div><div class="merchant-subscription-actions"><button type="button" class="merchant-subscription-primary" data-action="merchant-subscription-activate-preview">معاينة بعد الموافقة</button><button type="button" class="merchant-subscription-secondary" data-action="merchant-subscription-back-space">ارجع لمساحة التاجر</button></div></section>';
}

function merchantSubscriptionTransfer(state){
  const renewal = merchantSubscriptionIsPremium(state) || ['ending','expired'].includes(state);
  return '<section class="merchant-subscription-transfer" aria-labelledby="merchant-subscription-transfer-title"><div class="merchant-subscription-section-head"><div><span>' + (renewal ? 'تجديد يدوي' : 'طلب ترقية') + '</span><h2 id="merchant-subscription-transfer-title">' + (renewal ? 'جدّد بنفس الخطوات.' : 'أرسل التحويل بأمان.') + '</h2></div><strong>لا تفعيل تلقائي</strong></div><p class="merchant-subscription-transfer__intro">حوّل قيمة الباقة بالطريقة الموضّحة، ثم اكتب رقم العملية أو أرفق الإيصال. ' + (renewal ? 'تبقى حالة متجرك محفوظة خلال مراجعة التجديد.' : 'تبقى الباقة المجانية فعّالة حتى تؤكد الإدارة التحويل.') + '</p><div class="merchant-subscription-bank"><span>' + ic('cash',18) + '<b>بيانات التحويل</b><small>توضيحية للمعاينة</small></span><dl><dt>المستفيد</dt><dd>Spary Subscriptions</dd><dt>IBAN</dt><dd dir="ltr">JO00 SPAR 0000 0000 0000 0000</dd><dt>سبب التحويل</dt><dd>ترقية متجر — رقم الحساب</dd></dl></div><form id="merchant-subscription-transfer-form"><label class="merchant-subscription-field" for="merchant-subscription-reference"><span>رقم العملية أو المرجع <b>*</b></span><input id="merchant-subscription-reference" name="reference" type="text" dir="ltr" placeholder="مثال: TRX-2048" autocomplete="off" required></label><label class="merchant-subscription-upload"><input id="merchant-subscription-receipt" name="receipt" type="file" accept="image/*,.pdf"><span id="merchant-subscription-upload-label">' + ic('upload',18) + '<b>أرفق إيصال التحويل</b><small>JPG أو PDF · اختياري في المعاينة</small></span></label><p class="merchant-subscription-form-error" id="merchant-subscription-form-error" role="alert"></p><div class="merchant-subscription-notice">' + ic('shield',17) + '<span>إرسال الطلب لا يغيّر الباقة. التفعيل يحتاج مطابقة التحويل وتأكيد الإدارة.</span></div><div class="merchant-subscription-actions"><button type="submit" class="merchant-subscription-primary">' + (renewal ? 'أرسل طلب التجديد' : 'أرسل طلب الترقية') + ic('check',16) + '</button><button type="button" class="merchant-subscription-secondary" data-action="merchant-subscription-back-step">رجوع للمقارنة</button></div></form></section>';
}

function merchantSubscriptionRuntime(state){
  const copy = {
    loading:['clock','عم نجهّز تفاصيل الباقة','ثواني وبنجيب حالة الاشتراك وحدود النشر من حسابك.','جارٍ التحميل…'],
    offline:['info','أنت بلا اتصال','نعرض آخر حالة محفوظة. لا نرسل طلب ترقية أو تجديد حتى يعود الاتصال.','حاول مرة ثانية'],
    error:['alert','ما قدرنا نفتح الاشتراك','صار عطل مؤقت، وما غيّرنا أي صلاحية. جرّب مرة ثانية.','إعادة المحاولة'],
    permission:['shield','الاشتراك للتاجر المقبول فقط','لا يمكن إدارة باقة التاجر قبل قبول الصفة من الإدارة.','راجع حسابك']
  }[state];
  if (!copy) return '';
  const action = state === 'permission' ? 'merchant-subscription-account' : 'merchant-subscription-retry';
  return '<main class="merchant-subscription-page"><section class="merchant-subscription-runtime merchant-subscription-runtime--' + state + '" role="' + (state === 'error' ? 'alert' : 'status') + '"><span class="merchant-subscription-runtime__icon">' + ic(copy[0],31) + '</span><h2>' + copy[1] + '</h2><p>' + copy[2] + '</p><button type="button" class="merchant-subscription-primary" data-action="' + action + '">' + copy[3] + ic('chev',16) + '</button></section></main>';
}

function merchantSubscriptionPage(){
  const state = merchantSubscriptionEffectiveState();
  if (['loading','offline','error','permission'].includes(state)) return merchantSubscriptionHeader() + merchantSubscriptionRuntime(state);
  const premium = merchantSubscriptionIsPremium(state);
  const review = state === 'review' || S.merchantPlan === 'upgrade-review';
  const comparison = !premium && !review && state !== 'transfer';
  return merchantSubscriptionHeader() + '<main class="merchant-subscription-page"><section class="merchant-subscription-content">' +
    merchantSubscriptionHero(state) +
    (merchantSubscriptionFeedback ? '<div class="merchant-subscription-feedback" role="status">' + ic('check',16) + '<span>' + merchantSubscriptionFeedback + '</span></div>' : '') +
    (state === 'transfer' ? merchantSubscriptionTransfer(state) : review ? merchantSubscriptionTimeline() : merchantSubscriptionCurrent(state) + (comparison || state === 'upgrade' ? merchantSubscriptionBenefits() : premium ? merchantSubscriptionBenefits() : '')) +
    (state === 'ending' ? '<div class="merchant-subscription-grace">' + ic('clock',17) + '<span><b>بعد الانتهاء توجد مهلة ٥ أيام قابلة للضبط.</b><small>خلالها تبقى القطع محفوظة، ثم يتوقف ظهور الزائدة من البحث إذا لم يتم التجديد.</small></span></div>' : '') +
    (state === 'expired' ? '<div class="merchant-subscription-grace is-expired">' + ic('alert',17) + '<span><b>القطع لا تُحذف من حسابك.</b><small>الطلبات القائمة تبقى قابلة للتسليم، ويعود الظهور بعد تأكيد التجديد.</small></span></div>' : '') +
    '<p class="merchant-subscription-privacy">' + ic('shield',15) + '<span>الإدارة وحدها تفعّل الباقة وتعدّل حدودها. لا نكشف بيانات التحويل إلا للحسابات المخوّلة.</span></p>' +
  '</section></main>';
}

function merchantSubscriptionRender(){
  const root = document.querySelector('#screen');
  if (!root || S.page !== 'merchant-subscription') return;
  root.innerHTML = merchantSubscriptionPage();
}

function merchantSubscriptionSetState(state){
  S.merchantSubscriptionState = state;
  merchantSubscriptionRender();
}

document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || S?.page !== 'merchant-subscription' || !target.closest('.merchant-subscription-page, .merchant-subscription-header')) return;
  const action = target.dataset.action;
  if (action === 'merchant-subscription-back') back();
  else if (action === 'merchant-subscription-upgrade') merchantSubscriptionSetState('upgrade');
  else if (action === 'merchant-subscription-transfer' || action === 'merchant-subscription-renew') merchantSubscriptionSetState('transfer');
  else if (action === 'merchant-subscription-review') merchantSubscriptionSetState('review');
  else if (action === 'merchant-subscription-back-step') merchantSubscriptionSetState('upgrade');
  else if (action === 'merchant-subscription-activate-preview') { S.merchantPlan = 'premium'; merchantSubscriptionFeedback = 'تم تفعيل المعاينة بعد موافقة الإدارة.'; merchantSubscriptionSetState('premium'); }
  else if (action === 'merchant-subscription-back-space') go('home', {}, true);
  else if (action === 'merchant-subscription-retry') { merchantSubscriptionFeedback = 'رجعنا آخر حالة محفوظة للاشتراك.'; merchantSubscriptionSetState(S.merchantPlan === 'premium' ? 'premium' : 'free'); }
  else if (action === 'merchant-subscription-account') go('account');
  event.stopImmediatePropagation();
}, true);

document.addEventListener('submit', event => {
  if (event.target.id !== 'merchant-subscription-transfer-form' || S?.page !== 'merchant-subscription') return;
  event.preventDefault();
  const input = document.querySelector('#merchant-subscription-reference');
  const error = document.querySelector('#merchant-subscription-form-error');
  if (!input?.value.trim()) {
    if (error) error.textContent = 'اكتب رقم العملية أو المرجع قبل الإرسال.';
    input?.focus();
    return;
  }
  S.merchantPlan = 'upgrade-review';
  merchantSubscriptionFeedback = 'حفظنا طلبك. تبقى الباقة المجانية فعّالة حتى تراجع الإدارة التحويل.';
  merchantSubscriptionSetState('review');
  if (typeof toast === 'function') toast('تم إرسال طلب الباقة للمراجعة');
  event.stopImmediatePropagation();
}, true);

document.addEventListener('change', event => {
  if (event.target.id !== 'merchant-subscription-receipt' || !event.target.files?.[0]) return;
  const label = document.querySelector('#merchant-subscription-upload-label');
  if (label) label.innerHTML = ic('check',18) + '<b>' + merchantSubscriptionEsc(event.target.files[0].name) + '</b><small>تم تجهيز الإيصال للإرسال</small>';
});

const merchantSubscriptionEsc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
