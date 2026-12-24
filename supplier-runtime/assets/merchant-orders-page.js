'use strict';

// MER-07 keeps the merchant's response queue focused: confirm availability or
// decline the merchant's part, while exposing only the customer data allowed by ORD-14.
let merchantOrdersFeedback = null;
function merchantOrdersState(){
  const params = new URLSearchParams(location.search);
  return S.merchantOrdersState || params.get('state') || 'default';
}

function merchantOrdersItems(){
  return retailResponse.queue().map(part=>({...part,returns:window.retailReturns?.merchantHistory(part) || []}));
}
const merchantNeedsReply=o=>o.state==='wait'||o.returns.some(r=>r.status==='approval');
function merchantOrdersPending(items){
  return items.filter(merchantNeedsReply);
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
  const answered = items.filter(order=>!merchantNeedsReply(order)&&order.state!=='late').length;
  const late = items.filter(order => order.state === 'late').length;
  return '<div class="merchant-orders-summary" aria-label="ملخص الطلبات"><span><b>' + pending + '</b><small>بانتظار ردّك</small></span><i aria-hidden="true"></i><span><b>' + answered + '</b><small>تمت معالجتها</small></span><i aria-hidden="true"></i><span><b>' + late + '</b><small>فاتتها المهلة</small></span></div>';
}

function merchantOrdersFilter(items){
  const current = S.merchantOrdersFilter || 'all';
  return '<nav class="merchant-orders-filters" aria-label="فلترة طلبات الزبائن" role="tablist">' +
    [['all','كل الحصص',items.length],['pending','بانتظار ردّك',merchantOrdersPending(items).length],['closed','المعالجة',items.filter(order=>!merchantNeedsReply(order)).length]].map(([value,label,count]) => '<button type="button" role="tab" aria-selected="' + (current === value) + '" data-action="merchant-orders-filter" data-value="' + value + '">' + label + '<small>' + count + '</small></button>').join('') +
    '</nav>';
}

function merchantOrdersOffline(){
  return '<div class="merchant-orders-offline" role="status">' + ic('info',16) + '<span><b>أنت بلا اتصال</b><small>نعرض آخر نسخة محفوظة. لا نرسل قبولًا أو اعتذارًا حتى يعود الاتصال.</small></span><button type="button" data-action="merchant-orders-retry">حاول مرة ثانية</button></div>';
}

function merchantOrdersEmpty(filtered){
  return '<section class="merchant-orders-empty" aria-live="polite"><span>' + ic(filtered ? 'filter' : 'bell',25) + '</span><h2>' + (filtered ? 'ما في طلبات بهالحالة' : 'طابورك هادئ حاليًا') + '</h2><p>' + (filtered ? 'بدّل الفلتر حتى تشوف كل الطلبات.' : 'لما يطلب زبون قطعة من متجرك، رح تظهر هون مع مهلة الرد.') + '</p>' + (filtered ? '' : '<button type="button" class="merchant-orders-secondary" data-action="merchant-orders-parts">راجع قطع متجرك' + ic('chev',15) + '</button>') + '</section>';
}

function merchantOrdersPage(){
  const state = merchantOrdersState();
  if (['loading','permission','error'].includes(state)) return merchantOrdersHeader() + merchantOrdersRuntime(state);
  if(!retailResponse.merchant())return merchantOrdersHeader()+merchantOrdersRuntime('permission');
  let items;
  try{items=merchantOrdersItems();}catch{return merchantOrdersHeader()+merchantOrdersRuntime('error');}
  queueVersion=queueStamp(items);
  const displayItems = state === 'empty' ? [] : items;
  const current = S.merchantOrdersFilter || 'all';
  const visible = current === 'pending' ? merchantOrdersPending(displayItems) : current === 'closed' ? displayItems.filter(order=>!merchantNeedsReply(order)) : displayItems;
  const reminder = state === 'reminder' || merchantOrdersPending(displayItems).some(order => order.clock?.reminder);
  if(new URLSearchParams(location.search).get('from')==='notification') {
    const feedback=merchantOrdersFeedback?
      '<p class="merchant-orders-feedback" role="status">'+merchantOrdersEsc(merchantOrdersFeedback.text)+'</p>':'';
    const detail=displayItems.length?displayItems.map(partCard).join(''):
      '<p role="alert">الطلب غير متاح في هذا الحساب.</p><button class="merchant-orders-primary" data-action="merchant-orders-back">العودة إلى الإشعارات</button>';
    return merchantOrdersHeader()+'<main class="merchant-orders-page"><section class="merchant-orders-content">'+
      feedback+(state==='offline' || !navigator.onLine?merchantOrdersOffline():'')+
      '<section class="merchant-orders-list" aria-label="الطلب من الإشعارات">'+detail+'</section></section></main>';
  }
  return merchantOrdersHeader() + '<main class="merchant-orders-page"><section class="merchant-orders-content">' + merchantOrdersHero(displayItems) + '<div class="mo-shop">'+ic('store',16)+merchantOrdersEsc(TR[retailResponse.merchant()].name)+'</div>' + merchantOrdersRouteSwitcher() + (merchantOrdersFeedback ? '<div class="merchant-orders-feedback merchant-orders-feedback--' + merchantOrdersFeedback.type + '" role="status">' + ic(merchantOrdersFeedback.type === 'good' ? 'check' : 'info',16) + '<span>' + merchantOrdersEsc(merchantOrdersFeedback.text) + '</span></div>' : '') + (state === 'offline' || !navigator.onLine ? merchantOrdersOffline() : '') + (reminder ? '<div class="merchant-orders-reminder" role="status">' + ic('bell',16) + '<span><b>تذكير طلب غير مجاب</b><small>التذكير تلقائي بعد 10 دقائق عمل، والمهلة تُحسب ضمن ساعات العمل المعتمدة.</small></span></div>' : '') + merchantOrdersSummary(displayItems) + '<div class="merchant-orders-list-head"><div><span>طابور الطلبات</span><h2>راجع، ثم <em>جاوب بوضوح.</em></h2></div><small>الحصص · ' + visible.length + '</small></div>' + merchantOrdersFilter(displayItems) + '<section class="merchant-orders-list" aria-label="قائمة طلبات الزبائن">' + (visible.length ? visible.map(partCard).join('') : merchantOrdersEmpty(current !== 'all')) + '</section><p class="merchant-orders-privacy-note">' + ic('shield',15) + '<span>خصوصية الزبون محفوظة: يظهر الاسم والمنطقة فقط. رقم الهاتف والعنوان التفصيلي يصلان لشركة التوصيل وحدها.</span></p></section></main>';
}

const merchantOrdersEsc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));

const mMoney=n=>'<bdi dir="ltr">'+Number(n).toFixed(3)+'</bdi>&nbsp;د.أ';
const mDate=t=>new Date(t).toLocaleString('ar-JO-u-nu-latn',{dateStyle:'short',timeStyle:'short'});
const mEsc=merchantOrdersEsc;
const mClosed=()=>!navigator.onLine || merchantOrdersState()==='offline';
let orderPopup=null,queueVersion='';
const queueStamp=items=>JSON.stringify(items.map(o=>[o.key,o.state,o.revision,o.who,o.area,o.clock?.reminder,o.clock?.paused,o.returns.map(r=>[r.id,r.status])]));
let merchantReturnDialog=null;
function merchantAfterSale(part){
  const blocks=part.returns.map(r=>{
    const item=part.items.find(i=>i.lineId===r.lineId);
    return `<section class="mo-return"><b>إرجاع · ${mEsc(item.product.name)}</b>
      <span><bdi dir="ltr">${r.qty} × ${r.unit.toFixed(3)}</bdi> د.أ · ${mEsc(retailReturns.reasons[r.reason])}</span>
      <small>طُلب في ${mDate(r.at)} · <bdi dir="ltr">${mEsc(r.id)}</bdi></small>
      <strong>${r.status==='approval'?'بانتظار قرارك':mEsc(r.label)}</strong>
      ${r.status==='approval'?`<div>
        <button class="merchant-orders-primary" data-action="merchant-return-approve" data-return="${r.id}" ${mClosed()?'disabled':''}>الموافقة</button>
        <button class="merchant-orders-secondary" data-action="merchant-return-reject" data-return="${r.id}" ${mClosed()?'disabled':''}>الرفض</button></div>`:''}
    </section>`;
  }).join('');
  if(!part.merchantCanRate || !window.retailFeedback)return blocks;
  const stars=retailFeedback.buyerRated(part);
  return blocks+(stars===0?`<button class="merchant-orders-secondary mo-buyer-rating" data-action="merchant-order-rate-open" ${mClosed()?'disabled':''}>${ic('star',15)}قيّم الزبون</button>`:
    `<div class="mo-outcome">${stars?'تقييمك للزبون · '+stars+' من 5':'تعذّر جلب تقييم الزبون.'}</div>`);
}
function decideReturn(part,item,approve,button){
  if(merchantReturnDialog || !item || item.status!=='approval' || mClosed())return;
  const dialog=document.createElement('dialog');
  merchantReturnDialog=dialog;
  dialog.className='mo-dialog';dialog.dir='rtl';
  dialog.setAttribute('aria-labelledby','mo-return-title');
  const label=approve?'الموافقة على الإرجاع':'رفض الإرجاع';
  const product=part.items.find(l=>l.lineId===item.lineId).product;
  dialog.innerHTML=`<form><b>طلب ${part.id} · <bdi>${mEsc(item.id)}</bdi></b>
    <h2 id="mo-return-title">${label}</h2><p>${mEsc(product.name)} · <bdi dir="ltr">${item.qty} × ${item.unit.toFixed(3)}</bdi> د.أ</p>
    <p>غيّر الزبون رأيه. ${approve?'تبدأ متابعة إعادة القطعة بعد موافقتك.':'سيظهر قرار الرفض للزبون مع إمكان مراجعة الدعم.'}</p>
    <p role="alert" hidden tabindex="-1"></p>
    <button class="merchant-orders-primary" data-action="merchant-return-confirm">تأكيد ${label}</button>
    <button class="merchant-orders-secondary" type="button">رجوع</button></form>`;
  document.body.append(dialog);
  const cancel=dialog.querySelector('[type=button]');
  cancel.onclick=()=>dialog.close();
  dialog.onclose=()=>{dialog.remove();merchantReturnDialog=null;if(button.isConnected)button.focus();};
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const result=retailReturns.respond(part.key,item.id,approve);
    if(!result.ok){
      const alert=dialog.querySelector('[role=alert]');
      alert.hidden=false;alert.textContent=result.reason;alert.focus();return;
    }
    merchantOrdersFeedback={type:'good',text:'طلب '+part.id+' · '+(approve?'وافقت على الإرجاع.':'رُفض الإرجاع.')};
    dialog.close();merchantOrdersRender();
    const notice=document.querySelector('.merchant-orders-feedback');
    if(notice){notice.tabIndex=-1;notice.focus();}
  };
  dialog.showModal();cancel.focus();
}
function partCard(o){
  const active=o.state==='wait',near=o.clock?.reminder;
  const stage={sent:'أُرسلت بيانات الشحنة. لم يستلمها المندوب بعد.',picked:'استلم المندوب الطلب من المتاجر.',failed:'تعذّر التسليم. لم يُسجَّل رفض أو تحصيل.',refused:'رفض الزبون الاستلام.',delivered:'سُلّم الطلب للزبون. لم يُؤكّد التحصيل بعد.',collected:'تأكّد التسليم والتحصيل.'}[o.deliveryStage];
  const label={wait:'بانتظار ردّك',late:'انتهت مهلة الردّ',done:({picked:'قيد التوصيل',failed:'تعذّر التسليم',refused:'رفض الاستلام',delivered:'تمّ التسليم',collected:'تمّ التحصيل'}[o.deliveryStage] || 'أكّدت التوفّر'),proposed:'اقترحت المتاح',sorry:'اعتذرت عن حصتك',cancelled:o.cancelled?'أُلغي الطلب':'أُلغي الصنف'}[o.state];
  const tone=active?'pending':o.state==='done'?(['failed','refused'].includes(o.deliveryStage)?'declined':'done'):o.state==='proposed'?'rating':o.state==='late'?'late':'declined';
  return `<article class="merchant-order-card mo-row ${near?'is-near-limit':''}" data-order-id="${o.id}" data-key="${o.key}">
    <div class="merchant-order-card__head"><b>طلب ${o.id} ${o.example?'· مثال':''}${o.reference?'<small class="mo-ref">مرجع <bdi dir="ltr">'+mEsc(o.reference)+'</bdi></small>':''}</b><span class="merchant-order-status merchant-order-status--${tone}">${label}</span></div>
    <div class="merchant-order-customer"><b>${retailResponse.customerLabel(o)}</b><small>${mDate(o.createdAt)}</small></div>
    ${o.items.map(l=>`<div class="merchant-order-part"><span class="merchant-order-part__media"><img src="${photo(l.product)}" alt=""></span>
      <div><b>${mEsc(l.product.name)}</b><small>${mEsc(l.product.cars).replace(/\d{4}–\d{4}/g,'<bdi dir="ltr">$&</bdi>')}</small>
      <small><bdi>${mEsc(l.product.brand)}</bdi> <bdi dir="ltr">${mEsc(l.product.oem)}</bdi></small>
      <small>${l.cancelledQty&&!l.qty?'ألغى الزبون الكمية كاملة · '+l.cancelledQty:`${l.cancelledQty?'ألغى الزبون '+l.cancelledQty+' · المتبقّي ':l.qty!==l.requested?'المطلوب '+l.requested+' · المتاح ':''}<bdi dir="ltr">${l.qty} × ${l.unit.toFixed(3)}</bdi> د.أ`}</small></div></div>`).join('')}
    <div class="mo-sub"><span>قيمة القطع</span><b>${mMoney(o.subtotal)}</b></div>
    ${active?`<div class="merchant-order-deadline"><span>${ic(near?'alert':'clock',16)}<span><b>${o.clock.paused?'متوقفة خارج الدوام':near?'اقتربت نهاية المهلة':'المتبقّي للردّ'}</b><small>من أوقات العمل</small></span></span>
      <strong dir="ltr" data-merchant-order-clock="${o.key}">${mmss(o.clock.remaining)}</strong></div>
      <div class="merchant-order-actions mo-controls">${[['accept','تأكيد التوفّر','primary'],['propose','اقتراح المتاح','secondary'],['decline','الاعتذار عن حصتي','danger']].map(([action,text,tone])=>`<button class="merchant-orders-${tone}" data-id="${o.id}" data-action="merchant-order-${action}" ${mClosed()?'disabled':''}>${text}</button>`).join('')}</div>`
    :`<div class="mo-outcome">${o.state==='proposed'?'يحتاج الاقتراح موافقة الزبون على الإجمالي.':o.state==='done'?stage || (o.confirmed?'اكتمل تأكيد الطلب. حصتك مؤكّدة.':'سُجّل تأكيد حصتك. انتظر اكتمال الطلب.'):o.state==='cancelled'?(o.cancelled?'توقّف تجهيز هذا الطلب.':'لا تجهّز هذا الصنف الملغى.'):'أُبلغ الزبون ليقرّر كيف يتابع طلبه.'}
      ${o.syncPending && o.items.some(i=>i.cancelledQty)?'<p>الإلغاء معتمد. نتابع مزامنة الشحنة مع الناقل.</p>':''}${o.reason?`<p>${mEsc(o.reason)}</p>`:''}${o.at?`<small>${mDate(o.at)}</small>`:''}</div>`}
    ${merchantAfterSale(o)}</article>`;
}
function openPart(o,action,button) {
  if (!o || o.state!=='wait' || mClosed() || orderPopup) return;
  const proposing=action==='propose',declining=action==='decline';
  const dialog=document.createElement('dialog');
  dialog.className='mo-dialog';dialog.dir='rtl';
  dialog.setAttribute('aria-labelledby','mo-title');
  dialog.innerHTML=`<form novalidate>
    <div class="mo-sub"><b>طلب ${o.id}${o.reference?'<small class="mo-ref">مرجع <bdi dir="ltr">'+mEsc(o.reference)+'</bdi></small>':''}</b><strong dir="ltr" data-merchant-order-clock="${o.key}">${mmss(o.clock.remaining)}</strong></div>
    <h2 id="mo-title">${proposing?'اقتراح الكمية المتاحة':declining?'الاعتذار عن حصتي':'تأكيد توفّر حصتي'}</h2>
    <p>${proposing?'التزم بالكميات المقترحة حتى مهلة موافقة الزبون. الصفر يعني اعتذارًا عن الصنف.':declining?'سيصل السبب للزبون فور الإرسال. لا يمكن التراجع بعد إبلاغه، ولا تُلغى حصص المتاجر الأخرى.':'تأكّد من قدرتك على تجهيز كل الكميات قبل إبلاغ الزبون.'}</p>
    ${o.items.map(l=>`<label class="mo-item"><span>${mEsc(l.product.name)} · <bdi>${mEsc(l.product.brand)}</bdi><small>المطلوب ${l.qty} · الوحدة ${mMoney(l.unit)}</small></span>
      ${proposing?`<span>المتاح<input aria-label="المتاح من ${mEsc(l.product.name)}" inputmode="numeric" dir="ltr" value="${l.qty}" data-line-id="${l.lineId}"></span>`:''}</label>`).join('')}
    ${proposing?'<div class="mo-impact" aria-live="polite"></div>':''}
    ${declining||proposing?`<label>سبب ${declining?'الاعتذار':'الاقتراح (اختياري)'}<textarea name="reason" maxlength="180" rows="2" placeholder="مثال · لم تعد الكمية متوفّرة"></textarea></label>`:''}
    <div role="alert" tabindex="-1" hidden></div>
    <button type="submit" class="merchant-orders-${declining?'danger':'primary'}" data-action="merchant-order-confirm-submit">${proposing?'إرسال الاقتراح':declining?'إبلاغ الزبون بالاعتذار':'تأكيد التوفّر'}</button>
    <button type="button" class="merchant-orders-secondary" data-action="merchant-order-confirm-cancel">رجوع دون إرسال</button>
  </form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'),warning=form.querySelector('[role=alert]'),submit=form.querySelector('button[type=submit]');
  const qty=()=>Object.fromEntries([...form.querySelectorAll('input')].map(e=>{
    const value=e.value.trim().replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15);
    return [e.dataset.lineId,/^\d+$/.test(value)?Number(value):NaN];
  }));
  const warn=text=>{warning.hidden=false;warning.textContent=text;warning.focus();};
  const refresh=()=>{
    submit.disabled=mClosed();
    if(proposing){
      const impact=retailResponse.proposal(o,qty());
      form.querySelector('.mo-impact').innerHTML=impact.ok?`قيمة القطع من ${mMoney(o.subtotal)} إلى ${mMoney(impact.subtotal)}<br>توصيل الزبون من ${mMoney(impact.before.customer)} إلى ${mMoney(impact.shipping.customer)}` :mEsc(impact.reason);
      submit.disabled ||= !impact.ok;
    }
  };
  form.oninput=()=>{warning.hidden=true;refresh();};
  dialog.querySelector('[data-action=merchant-order-confirm-cancel]').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    orderPopup=null;dialog.remove();
    const target=button.isConnected?button:document.querySelector('.merchant-orders-feedback') || document.querySelector('.merchant-orders-filters button');
    target?.focus();
  };
  form.onsubmit=event=>{
    event.preventDefault();
    const result=retailResponse.respond(o,action,{qty:qty(),reason:form.elements.reason?.value});
    if(!result.ok)return warn(result.reason);
    merchantOrdersFeedback={type:declining?'notice':'good',text:declining?'أبلغنا الزبون باعتذارك عن حصتك.':proposing?'أرسلت اقتراحك. انتظر موافقة الزبون.':'أكّدت توفّر حصتك.'};
    dialog.close();merchantOrdersRender();
  };
  orderPopup={key:o.key,dialog,refresh,warn,submit};
  refresh();dialog.showModal();
  (form.querySelector('input,textarea')||form.querySelector('[data-action=merchant-order-confirm-cancel]')).focus();
}
function merchantOrdersRender(){
  const root=document.querySelector('#screen');
  if (!root || S.page!=='merchant-orders') return;
  const left=root.querySelector('.merchant-orders-filters')?.scrollLeft || 0;
  root.innerHTML=merchantOrdersPage();
  const filters=root.querySelector('.merchant-orders-filters');
  if(filters)filters.scrollLeft=left;
}
function merchantOrdersUpdateClock(){
  if(typeof S==='undefined'||S.page!=='merchant-orders'||!retailResponse.merchant()||['loading','permission','error'].includes(merchantOrdersState()))return;
  let rows;
  try{rows=merchantOrdersItems();}catch{return;}
  if(orderPopup && !rows.some(o=>o.key===orderPopup.key && o.state==='wait')){
    orderPopup.dialog.querySelector('[data-merchant-order-clock]').hidden=true;
    orderPopup.submit.disabled=true;
    if(!orderPopup.expired){orderPopup.expired=true;orderPopup.warn('انتهت مهلة الرد أو تغيّرت الحصة. لم نرسل قرارًا جديدًا.');}
  }
  if(queueVersion!==queueStamp(rows))merchantOrdersRender();
  for(const o of rows)if(o.clock)document.querySelectorAll('[data-merchant-order-clock="'+o.key+'"]').forEach(node=>node.textContent=mmss(o.clock.remaining));
}
function refreshReview(event){
  if(typeof S==='undefined')return;
  if(event.type==='focus')return merchantOrdersUpdateClock();
  if(S.page==='home' && S.mode==='store')return paint(true);
  if(S.page!=='merchant-orders')return;
  if(event.type==='spary:rolechange'||event.detail?.changedActor || !retailResponse.merchant()) {
    orderPopup?.dialog.close();merchantReturnDialog?.close();merchantOrdersFeedback=null;
  }
  if(orderPopup && !orderPopup.expired){
    orderPopup.refresh();
    if(event.type==='offline')orderPopup.warn('انقطع الاتصال. لم نرسل الردّ.');
    if(event.type==='online')orderPopup.warn('عاد الاتصال. راجع المهلة والكميات قبل الإرسال.');
  }
  merchantOrdersRender();merchantOrdersUpdateClock();
}
for(const type of ['online','offline','pageshow','focus']) window.addEventListener(type,refreshReview);
document.addEventListener('spary:retail-merchant-refresh',refreshReview);
document.addEventListener('spary:rolechange',refreshReview);
setInterval(merchantOrdersUpdateClock,1000);
document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || S?.page !== 'merchant-orders' || !target.closest('.merchant-orders-page, .merchant-orders-header, .merchant-orders-confirm, .merchant-orders-confirm-backdrop')) return;
  const action = target.dataset.action;
  const id = Number(target.dataset.id);
  if (action === 'merchant-orders-back') {
    if(!SparyBell.backToInbox())back();
  } else if (action === 'merchant-orders-supplier') {
    if (typeof openMerchantSupplierOrders === 'function') openMerchantSupplierOrders();
  } else if (action === 'merchant-orders-filter') {
    S.merchantOrdersFilter = target.dataset.value || 'all';
    merchantOrdersRender();
  } else if (['merchant-order-accept','merchant-order-decline','merchant-order-propose'].includes(action)) {
    const key=target.closest('[data-key]')?.dataset.key;
    const order=merchantOrdersItems().find(o=>o.key===key);
    openPart(order,action.replace('merchant-order-',''),target);
  } else if (['merchant-order-rate-open','merchant-return-approve','merchant-return-reject'].includes(action)) {
    const key=target.closest('[data-key]')?.dataset.key;
    const part=merchantOrdersItems().find(o=>o.key===key);
    if(part&&!mClosed()){
      if(action==='merchant-order-rate-open' && part.merchantCanRate)retailFeedback.rateBuyer(part);
      else decideReturn(part,part.returns.find(r=>r.id===target.dataset.return),action==='merchant-return-approve',target);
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
