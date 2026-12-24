(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const allowedStates = ['default', 'outside-hours', 'confirmed', 'shipping', 'delivered', 'collected', 'cancelled', 'part-cancelled', 'guest', 'empty', 'loading', 'error', 'offline'];
  let state = allowedStates.includes(params.get('state')) ? params.get('state') : 'default';
  const app = document.querySelector('#orders-app');

  const safe = window.buyerResponse.safe;
  const icon = (name, size = 20) => ic(name, size);
  const compactMark = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 8 84 84" aria-hidden="true"><path fill="currentColor" d="M86 14H38C24.745 14 14 24.745 14 38S24.745 62 38 62H39.8L49.4 46H38C33.582 46 30 42.418 30 38S33.582 30 38 30H76.4Z"/><path fill="currentColor" d="M86 14H38C24.745 14 14 24.745 14 38S24.745 62 38 62H39.8L49.4 46H38C33.582 46 30 42.418 30 38S33.582 30 38 30H76.4Z" transform="rotate(180 50 50)"/></svg>';
  const go = path => window.SparyShopping.go(path.startsWith('../../') ? path.slice(6) : 'pages/' + path.replace(/^\.\.\//, ''));
  function topbar() {
    const separate=!!window.SparyRoleContext?.namespace();
    const context = state === 'guest'
      ? `<button class="surface-page-context orders-page-context" type="button" data-action="login"><span class="surface-page-context__icon">${icon('user', 17)}</span><span class="surface-page-context__copy"><small>مساحة الزبون</small><b>الدخول لمتابعة طلباتك</b></span>${icon('chev', 15)}</button>`
      : `<div class="surface-page-context orders-page-context"><span class="surface-page-context__icon account-context-avatar">${separate?icon('user',17):'<b>أ</b>'}</span><span class="surface-page-context__copy"><small>حساب زبون</small><b>${separate?'حسابي':'أحمد'}</b></span><span class="account-context-status">مفعّل</span></div>`;
    return `<header class="surface-page-hero surface-page-hero--orders orders-page-hero">
      <div class="surface-page-top">
        <button class="surface-top-action" type="button" data-action="back" aria-label="رجوع">${icon('back', 20)}</button>
        <div class="surface-page-brand" aria-label="Spary">${compactMark}<span>طلباتي</span></div>
        <button class="surface-top-action surface-top-action--accent" type="button" data-action="cart" aria-label="السلة">${icon('cart', 19)}</button>
      </div>
      <div class="surface-page-copy"><h1>طلباتك إلها <em>طريق.</em></h1><p>من تأكيد التاجر لحد بابك، كل خطوة واضحة قدامك.</p></div>
      ${context}
    </header>`;
  }

  function statePanel(kind) {
    const panels = {
      guest: { icon: 'user', title: 'سجّل دخولك لتشوف طلباتك', copy: 'طلباتك وعناوينك محفوظة ضمن حسابك، وبتقدر ترجع لها من أي جهاز.', primary: 'الدخول برقم الموبايل', action: 'login', secondary: 'رجوع' },
      empty: { icon: 'box', title: 'ما عندك طلبات بعد', copy: 'لما تأكّد طلبك، بتلاقي كل جزء وحالته هون من أول ردّ التاجر لحد التسليم.', primary: 'دوّر على قطعتك', action: 'home', secondary: 'شوف العروض', secondaryAction: 'offers' },
      loading: { icon: 'clock', title: 'نجيب آخر حالة لطلباتك', copy: 'نحدّث الردود من التجار بدون ما نغيّر أي حالة قبل وصول المصدر.', primary: '', action: '', secondary: '' },
      error: { icon: 'alert', title: 'ما قدرنا نجيب طلباتك', copy: 'صار عطل مؤقت أثناء تحميل حالة الطلب. جرّب مرة ثانية، وبتضل آخر حالة محفوظة.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'رجوع', secondaryAction: 'back' },
    }[kind];
    if (kind === 'loading') return `${topbar()}<main class="orders-state orders-state--loading" role="status"><span class="orders-state__icon">${icon('clock', 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><div class="orders-skeleton"><i></i><i></i><i></i></div></main>`;
    return `${topbar()}<main class="orders-state orders-state--${kind}" role="${kind === 'error' ? 'alert' : 'status'}"><span class="orders-state__icon">${icon(panels.icon, 29)}</span><h2>${panels.title}</h2><p>${panels.copy}</p><button type="button" class="orders-primary" data-action="${panels.action}">${icon(kind === 'error' ? 'ret' : kind === 'guest' ? 'user' : 'search', 17)}${panels.primary}</button>${panels.secondary ? `<button type="button" class="orders-secondary" data-action="${panels.secondaryAction || 'back'}">${panels.secondary}</button>` : ''}</main>`;
  }

  const v=window.buyerResponse,flow=v.flow,receipts=window.retailOrders;
  const {api,money,priceDiff,stamp,clock,historyOf,orderStatus,lineStatus,disabled}=v;
  const explicit=params.has('order') || params.has('ref') || params.has('example');
  const listView=params.get('view')==='list' && !params.has('order') && !params.has('ref');
  let ctx={},live=false;
  let focusLine=params.get('from')==='notification'?params.get('line'):null;
  const row=(label,value,grand=false)=>`<div class="receipt-row${grand?' receipt-grand':''}"><span>${label}</span><b>${value}</b></div>`;
  function totals(order) {
    const bill=order.updated,cancelled=order.status==='cancelled';
    const changed=order.lines.some(l=>l.attempts.length || l.original.qty!==l.qty || l.status==='removed');
    const estimate=changed && ['choice','pending'].includes(order.status);
    const previous=order.events?.filter(e=>e.kind==='cancel-units').at(-1)?.before;
    if(cancelled)return `<section class="receipt-total">
      ${row('قبل الإلغاء',money(bill.items.length?bill.total:previous??order.total))}
      ${row('المستحق الآن',money(0),true)}
    </section>`;
    const label={collected:'المبلغ المُحصّل',delivered:'المبلغ بانتظار تأكيد التحصيل',failed:'قيمة الطلب',refused:'قيمة الطلب'}[order.status];
    return `<section class="receipt-total">
      ${estimate?'<b>تقديري حتى اكتمال الردود</b>':''}
      ${row('قيمة القطع',money(bill.subtotal))}
      ${row('التوصيل',money(bill.delivery))}
      ${changed?row('المجموع الأصلي',money(order.total)):''}
      ${row(label || (estimate?'المجموع الحالي':'عند الاستلام'),money(bill.total),true)}
    </section>`;
  }
  function change(l) {
    const a=l.original,removed=['removed','cancelled'].includes(l.status);
    if(a.id===l.id && a.qty===l.qty && !removed)return '';
    return `<div class="rr-change">
      <b>${safe(a.product.name)}</b>
      ${l.proposalReason?`<small>السبب · ${safe(l.proposalReason)}</small>`:''}
      <small>سابقًا · ${safe(a.name)}${a.product.brand?` · <bdi>${safe(a.product.brand)}</bdi>`:''}</small>
      ${v.rowAmount(a)}
      ${removed?(l.status==='removed'?'<b>حُذفت من الطلب</b>':'<b>أُلغيت من الطلب</b>'):`<small>الآن · ${safe(l.name)}${l.product.brand?` · <bdi>${safe(l.product.brand)}</bdi>`:''}</small>${v.rowAmount(l)}`}
      <strong>${priceDiff(a.total,removed?0:l.total)}</strong></div>`;
  }
  function shipping(order) {
    const stores=[...new Set([...order.groups,...order.updated.groups].map(g=>g.tr))];
    return stores.map(tr=>{
      const a=order.groups.find(g=>g.tr===tr),b=order.updated.groups.find(g=>g.tr===tr);
      return `<div class="rr-change"><b>${safe((a||b).name)}</b>
        ${row(a?'سابقًا':'متجر جديد',a?money(a.customer):'—')}
        ${row(b?'الآن':'خرج من الطلب',b?money(b.customer):'—')}
        ${b?.enabled?`<small>${b.free?'يتحمّل المتجر التوصيل':'تحت حدّ المجانية'} · الحدّ ${money(b.threshold)}</small>`:''}</div>`;
    }).join('');
  }
  function approval(order) {
    const bill=order.updated;
    return `<section class="rr-card rr-decision" aria-labelledby="rr-title"><h2 id="rr-title">راجع تعديل طلبك</h2>
      <p>اكتملت ردود التجّار. موافقتك تؤكّد الطلب المعدّل بكل قطعه.</p>
      ${clock(order,'approval')}
      ${order.lines.map(change).join('')}
      <h3>حصّتك من التوصيل لكل متجر</h3>${shipping(order)}
      <div class="rr-summary">${row('قيمة القطع',money(bill.subtotal))}
        ${row('التوصيل',money(bill.delivery))}
        ${row('الإجمالي الأصلي',money(order.total))}
        ${row('عند الاستلام',money(bill.total),true)}
        <b>${priceDiff(order.total,bill.total)}</b></div>
      <button data-action="approve" class="rr-button rr-primary" ${disabled()}>أوافق على الطلب المعدّل</button>
      <button data-action="reject" class="rr-button rr-danger" ${disabled()}>رفض التعديل وإلغاء الطلب</button>
    </section>`;
  }
  function nextDecision(l) {
    return `<section class="rr-card rr-decision" data-line-state="choice">
      <h3>${safe(l.product.name)}</h3>${historyOf(l)}
      ${clock(l,'choice')}
      <button type="button" class="rr-button rr-primary" data-action="alternative" data-line="${safe(l.lineId)}">${l.candidates.length?'اختيار تاجر بديل':'مراجعة القطعة المتعذّرة'}</button>
    </section>`;
  }


  function lineActions(line,summary){
    const history=summary.history || [];
    const key=safe(line.lineId);
    return `<div class="order-followup">
      ${history.map(r=>`<div class="order-followup__event" data-return-status="${safe(r.status)}">
        <b>${safe(retailReturns.labels[r.status])}</b> · الكمية ${r.qty}
        ${r.status==='refunded'?`<small>ردّت شركة التوصيل ${money(r.refund)}</small>`:''}
      </div>`).join('')}
      ${history.length?`<small>${line.cancelledQty?'':`المسلّم ${line.qty} · `}خارج طلبات الإرجاع ${summary.remaining}</small>`:''}
      ${summary.expired || summary.error?`<small>${safe(summary.reason)}</small>`:''}
      <div>
        ${summary.eligible || history.length || summary.error?`<button class="rr-button" data-action="return" data-line="${key}">${history.length?'متابعة الإرجاع':summary.error?'إعادة الفحص':'إرجاع'}</button>`:''}
        <button class="rr-button" data-action="complaint-line" data-line="${key}">دعم القطعة والكفالة</button>
      </div>
    </div>`;
  }

  function shopRating(order,tr,feedback){
    if(!retailFeedback.canRate(order,tr) || !feedback)return '';
    const rating=feedback.ratings[tr];
    return `<button class="rr-button order-rating" data-action="rate" data-merchant="${safe(tr)}">
      ${icon('star',18)}${rating?`تمّ التقييم · ${rating.stars} من 5`:'تقييم هذا التاجر'}
    </button>`;
  }

  function followup(order,feedback){
    const tickets=feedback?.tickets || [];
    return `<section class="order-support">
      ${tickets.length?`<h3>شكاوى هذا الطلب</h3>${tickets.map(ticket=>{
        const item=order.lines.find(l=>l.merchant===ticket.tr && (!ticket.lineId || ticket.lineId===l.lineId));
        return item?`<button class="rr-button" data-action="ticket" data-ticket="${safe(ticket.id)}">
          <b>${safe(item.name)} · ${safe(retailFeedback.reasons[ticket.reason])}</b>
          ${ticket.lineId?`<small>${safe(item.product.name)}</small>`:''}
          <small>${ticket.status==='responded'?ticket.readError?'وصل الردّ · تعذّر عرضه':'قراءة ردّ الدعم':'تمّ التقديم · بانتظار ردّ الدعم'} · ${safe(ticket.id)}</small>
        </button>`:'';
      }).join('')}`:''}
      ${!feedback?'<p role="status">تعذّر فتح سجلّ الدعم والتقييم حاليًا.</p>':''}
      <div>
        ${order.customerCanRate?'<button class="rr-button" data-action="feedback">تقييم التجّار</button>':''}
        <button class="rr-button" data-action="complaint">${tickets.length?'شكوى أخرى':'شكوى حول الطلب'}</button>
      </div>
    </section>`;
  }

  function openFollowup(action,data){
    const order=ctx.order;
    const scoped=order.lines.find(l=>l.lineId===data.line);
    if(['return','complaint-line'].includes(action) && !scoped)return;
    const ticket=action==='ticket'?retailFeedback.summary(order).tickets.find(t=>t.id===data.ticket):null;
    const extra={order:order.id,ref:order.token,example:ctx.example,from:'orders',
      role:'customer',mode:'customer',line:scoped?.lineId || ticket?.lineId || undefined,
      scenario:flow.retailScenario || undefined,state:state==='offline'?'offline':undefined};
    if(action==='return')return flow.go('pages/CUS-10-returns/index.html',extra);
    const tab=action==='rate'?'rating':action.startsWith('complaint')?'complaint':undefined;
    return flow.go('pages/CUS-11-feedback/index.html',{...extra,tab,merchant:data.merchant,ticket:ticket?.id});
  }

  function detail(l,order) {
    const a=l.original,cancelled=l.status==='cancelled';
    const delivered=!!order.deliveredAt && !cancelled && l.qty>0;
    const label=cancelled?'ملغاة':delivered?'تمّ التسليم':lineStatus[l.status];
    const action=l.canCancel && !cancelled && order.canCancel;
    const returns=delivered?retailReturns.summary(order,l.lineId):null;
    const metadata=`data-line="${safe(l.lineId)}" data-id="${l.id}" data-line-state="${l.status}" data-can-rate="${delivered && order.customerCanRate}" data-can-return="${!!returns?.eligible}"`;
    return `<div class="receipt-line" ${metadata}>
      ${v.lineInfo(l)}
      ${cancelled && !l.qty?row('الكمية الملغاة',l.cancelledQty):v.rowAmount(l)}
      <div class="rr-state"><b>${label}</b>
        ${l.cancelledQty && l.qty?`<p>الكمية الملغاة ${l.cancelledQty} · ${delivered?'المسلّم':'المتبقي'} ${l.qty}</p>`:''}
        ${a.qty!==l.qty && !l.cancelledQty?`<p>المطلوب ${a.qty} · ${l.status==='proposed'?'المتاح':'الكمية المعدّلة'} ${l.qty}</p>`:''}
        ${cancelled && !l.qty?`<small>سعر الحبّة ${money(l.unit)} · لا تُحتسب ضمن المجموع</small>`:
          l.status!=='choice' && (a.id!==l.id || a.qty!==l.qty)?`<small>أصلًا · ${safe(a.name)} · ${money(a.total)}${l.cancelledQty?'':` · ${priceDiff(a.total,l.total)}`}</small>`:''}
        ${l.proposalReason?`<small>السبب · ${safe(l.proposalReason)}</small>`:''}
        ${l.respondedAt && l.status!=='choice'?`<small>ردّ التاجر · ${stamp(l.respondedAt)}</small>`:''}
        ${l.status!=='choice'?historyOf(l):''}
        ${l.status==='pending'?clock(l,'merchant'):''}
        ${returns?lineActions(l,returns):''}
        ${action?`<button class="rr-button rc-cancel" data-action="cancel-item" data-item-id="${l.id}" data-line="${safe(l.lineId)}" ${disabled()}>${l.qty>1?'إلغاء كمية من هذا الصنف':'إلغاء القطعة'}</button>`:''}
      </div>
    </div>`;
  }

  function receiptGroups(order,feedback) {
    // Cancelled rows stay in their original slot, including stores with no active items.
    const groups=new Map();
    for(const l of order.lines){
      if(l.status==='removed')continue;
      if(!groups.has(l.merchant))groups.set(l.merchant,[]);
      groups.get(l.merchant).push(l);
    }
    return [...groups].map(([tr,lines])=>{
      const original=order.groups.find(g=>g.tr===tr),group=order.updated.groups.find(g=>g.tr===tr);
      return `<section class="receipt-store" data-store="${safe(tr)}">
        <h3>${icon('store',17)}${safe(lines[0].name)}</h3>
        ${shopRating(order,tr,feedback)}
        ${lines.map(l=>detail(l,order)).join('')}
        ${group?`<div class="receipt-charge">${row('حصّتك من التوصيل',money(group.customer))}
          ${original && original.customer!==group.customer?`<small>سابقًا ${money(original.customer)}</small>`:''}
          ${group.enabled?`<small>${group.free?'يتحمّلها المتجر':'حدّ التوصيل المجاني'}${group.threshold>0?` · ${money(group.threshold)}`:''}</small>`:''}</div>`:
          '<small>لا قطع متبقية من هذا المتجر.</small>'}
      </section>`;
    }).join('');
  }

  const shippingStages={
    waiting:['تأكّدت كل القطع','لم يستلم المندوب الطلب بعد. يمكنك إلغاء الطلب أو تقليل الكمية من تفاصيل القطعة.'],
    sent:['أُرسلت بيانات الشحنة','لم يستلم المندوب القطع من المتجر بعد. ما زال الإلغاء متاحًا.'],
    picked:['استلم المندوب القطع','انتهت مهلة الإلغاء. بعد التسليم يمكنك طلب إرجاع القطع المؤهّلة.'],
    failed:['تعذّر تسليم الطلب','لم يتمّ التسليم. لا يوجد ما يفيد برفضك الاستلام أو بتحصيل المبلغ.'],
    refused:['سُجّل رفض الاستلام','أبلغت شركة التوصيل برفض استلام الطلب. لم يُسجّل تسليم أو تحصيل.'],
    delivered:['وصل الطلب','سجّلت شركة التوصيل التسليم. لم يصل تأكيد تحصيل المبلغ بعد.'],
    collected:['تأكّد تحصيل المبلغ','أكّدت شركة التوصيل تحصيل المبلغ بعد التسليم.']
  };
  function deliverySummary(order){
    const stage=order.deliveryStage;
    if(order.status==='cancelled' || !order.pickedAt && order.status!=='confirmed')return '';
    const [title,copy]=shippingStages[stage];
    const current=['delivered','collected'].includes(stage)?3:order.pickedAt?2:1;
    const steps=['الطلب','التأكيد','مع المندوب','التسليم'];
    const event=order.events.find(e=>e.kind===stage);
    return `<section class="rc-stage" data-delivery="${stage}">
      <ol aria-label="مراحل الطلب">${steps.map((s,i)=>`<li class="${i<=current?'is-reached':''}" ${i===current?'aria-current="step"':''}>
        <span aria-hidden="true">${i<=current?'✓':i+1}</span>${s}</li>`).join('')}</ol>
      <h3>${title}</h3>
      ${event?`<small>${stamp(event.at)}</small>`:''}
      <p>${copy}</p>
      ${order.collectionRef?`<small>مرجع التحصيل · <bdi dir="ltr">${safe(order.collectionRef)}</bdi></small>`:''}
    </section>`;
  }

  function cancellationInfo(order){
    const events=order.events || [],latest=events[events.length-1];
    const pending=order.pendingCancellation;
    const partial=order.lines.some(l=>l.cancelledQty) && order.status!=='cancelled';
    if(pending)return `<section role="status" class="rr-card rc-sync" data-sync="${pending.failed?'failed':'pending'}">
      <b>${partial?'سجّلنا الإلغاء الجزئي في سبيري':'سجّلنا إلغاء الطلب في سبيري'}</b>
      <p>${pending.failed?'تعذّر تحديث الشحنة مع شركة التوصيل. نتابع المزامنة.':'ننتظر تأكيد تحديث الشحنة من شركة التوصيل.'}</p>
    </section>`;
    if(latest?.kind==='sync-success')return '<p role="status" class="rc-notice" data-sync="confirmed">أكّدت شركة التوصيل تحديث الشحنة بعد الإلغاء.</p>';
    return partial?'<p role="status" class="rc-notice">أُلغيت بعض الكميات. حُسب المبلغ للقطع المتبقية.</p>':'';
  }

  function eventHistory(order) {
    if(!order.events?.length)return '';
    return `<details class="rc-log"><summary>سجلّ التغييرات (${order.events.length})</summary>
      ${order.events.slice().reverse().map(e=>`<div data-event="${safe(e.kind)}">
        <b>${safe(e.label)}</b><small>${stamp(e.at)} · <bdi dir="ltr">${safe(e.ref)}</bdi></small>
        ${(e.rows||[]).map(r=>`<p>${safe(r.product.name)} · ${safe(r.name)}</p><small>الكمية الملغاة ${r.qty} · المتبقي ${r.remaining}</small>`).join('')}
        ${e.kind==='cancel-units'?row('قبل الإلغاء',money(e.before))+row('بعد الإلغاء',money(e.after)):''}
        ${e.reason?`<p>${safe(e.reason)}</p>`:''}
      </div>`).join('')}
    </details>`;
  }

  function deliveryPreview(order){
    const area=document.getElementById('delivery-sim');
    if(!area)return;
    const actions=order?.pendingCancellation?[['sync-failed','تعذّر المزامنة'],['sync-success','تأكيد المزامنة']]:
      order?.status==='confirmed' && order.deliveryStage==='waiting'?[['sent','إرسال بيانات الشحنة']]:
      order?.status==='confirmed' && order.deliveryStage==='sent'?[['picked','استلم المندوب القطع']]:
      order?.status==='shipping'?[['failed','تعذّر التسليم'],['refused','رفض الاستلام'],['delivered','تمّ التسليم']]:
      order?.status==='delivered'?[['collected','تأكيد تحصيل المبلغ']]:[];
    area.hidden=!actions.length;
    area.innerHTML=actions.length?`<b>محاكاة التوصيل · طلب ${order.id}</b><small>للمراجعة في هذا التبويب فقط</small>
      ${actions.map(([key,label])=>`<button data-simulate="${key}" ${disabled()}>${label}</button>`).join('')}`:'';
    area.onclick=e=>{
      const action=e.target.dataset.simulate;
      if(action && !v.offline())commit('simulate',{action});
    };
  }

  // A cancellation always previews the current receipt at its original delivery threshold.
  function cancelImpact(p,line,order) {
    const {before,after,rows,full}=p;
    const stores=[...new Set(rows.map(r=>r.merchant))];
    const impact=stores.map(tr=>{
      const a=before.groups.find(g=>g.tr===tr),b=after.groups.find(g=>g.tr===tr);
      const lost=a.free && b && !b.free;
      const removed=rows.filter(r=>r.merchant===tr);
      return `<section class="rc-group">
        ${line?'':`<b>${safe(a.name)}</b>${removed.map(r=>row(safe(r.product.name),`<span class="rr-money"><bdi dir="ltr">${r.qty} × ${r.unit.toFixed(3)}</bdi> د.أ</span>`)).join('')}`}
        ${row('قيمة القطع الملغاة',money(removed.reduce((n,r)=>n+Math.round(r.total*1000),0)/1000))}
        ${b?row('المتبقّي من المتجر',money(b.subtotal)):''}
        ${b?.enabled?`<small>حدّ المجانية عند الطلب · ${money(b.threshold)}</small>`:''}
        ${lost?'<b class="rc-loss">انخفضت القيمة عن الحدّ. تُضاف أجرة التوصيل.</b>':''}
        ${row('توصيل هذا المتجر',money(b?.customer||0))}
        ${!b?'<small>لا قطع متبقية من هذا المتجر.</small>':
          b.free?'<small>يتحمّل المتجر حصّة التوصيل.</small>':''}
      </section>`;
    }).join('');
    return `${full?`<p class="rc-loss">${line?'هذا آخر صنف متبقٍ. ':''}سيُلغى الطلب بالكامل.</p>`:
      rows[0].remaining?`<p>يبقى من هذا الصنف <b>${rows[0].remaining}</b> من ${rows[0].requested}.</p>`:'<p>تُلغى الكمية بالكامل من هذا الصنف فقط.</p>'}
      ${impact}
      <section class="rr-summary">
        ${row('الإجمالي الحالي',money(before.total))}
        ${row('حصّتك من التوصيل الآن',money(before.delivery))}
        ${row('التوصيل بعد الإلغاء',money(after.delivery))}
        ${row('الإجمالي بعد الإلغاء',money(after.total),true)}
      </section>
      ${order.deliveryStage==='sent'?'<small>يُسجّل الإلغاء في سبيري ونتابع تحديث الشحنة مع شركة التوصيل.</small>':''}`;
  }

  function cancelDialog(order,line) {
    if(!order.canCancel || v.offline() || (line && !line.canCancel))return;
    const dialog=document.createElement('dialog');
    const multi=line && line.qty>1 && line.product.cond!=='used';
    dialog.className='rr-dialog rc-dialog';
    dialog.setAttribute('aria-labelledby','cancel-title');
    dialog.innerHTML=`<div class="rc-body">
        <h2 id="cancel-title" tabindex="-1" autofocus>${line?'مراجعة الإلغاء':'إلغاء الطلب بالكامل؟'}</h2>
        <small>طلب رقم ${order.id}</small>
        ${line?`<div class="rc-product"><b>${safe(line.product.name)}</b>
          <span>${safe(line.name)}</span><small>${line.product.brand?`<bdi>${safe(line.product.brand)}</bdi> · `:''}سعر الحبّة ${money(line.unit)}</small></div>`:''}
        ${multi?`<label for="cancel-qty">الكمية المراد إلغاؤها من ${line.qty}</label>
          <div class="rc-stepper">
            <button type="button" data-action="cancel-minus" aria-label="إنقاص الكمية">−</button>
            <input id="cancel-qty" name="qty" inputmode="numeric" value="1" autocomplete="off" dir="ltr">
            <button type="button" data-action="cancel-plus" aria-label="زيادة الكمية">+</button>
            <button type="button" data-action="cancel-remaining">كل الكمية</button>
          </div>`:''}
        <div class="rc-impact" aria-live="polite" aria-atomic="true"></div>
      </div>
      <div class="rc-foot">
        <button type="button" class="rr-button rr-danger" data-action="confirm-cancel" disabled>تأكيد الإلغاء</button>
        <button type="button" class="rr-button" data-action="cancel-back">رجوع</button>
      </div>`;
    const input=dialog.querySelector('#cancel-qty'),impact=dialog.querySelector('.rc-impact');
    const action=name=>dialog.querySelector(`[data-action="${name}"]`);
    const submit=action('confirm-cancel');
    const quantity=()=>{
      if(!input)return 1;
      const text=input.value.trim().replace(/[٠-٩]/g,ch=>String(ch.charCodeAt(0)-1632))
        .replace(/[۰-۹]/g,ch=>String(ch.charCodeAt(0)-1776));
      return /^\d+$/.test(text)?Number(text):NaN;
    };
    let payload;
    function recalculate(){
      const qty=quantity();
      const invalid=input && (!Number.isSafeInteger(qty) || qty<1 || qty>line.qty);
      payload=line?{lineId:line.lineId,qty}:{all:true};
      const plan=invalid?{ok:false,reason:`اختر عددًا صحيحًا من 1 إلى ${line.qty}.`}:api.previewCancel(order,payload);
      if(input){
        input.setAttribute('aria-invalid',String(!!invalid));
        action('cancel-minus').disabled=invalid || qty<=1;
        action('cancel-plus').disabled=invalid || qty>=line.qty;
      }
      impact.innerHTML=plan.ok?cancelImpact(plan,line,order):`<p class="rc-loss">${safe(plan.reason)}</p>`;
      submit.disabled=!plan.ok || v.offline();
      submit.textContent=plan.full?'تأكيد إلغاء الطلب بالكامل':'تأكيد الإلغاء';
    }
    input?.addEventListener('input',recalculate);
    dialog.addEventListener('click',e=>{
      const key=e.target.closest('button')?.dataset.action;
      if(!key)return;
      if(key==='cancel-back')return dialog.close();
      if(key==='confirm-cancel'){
        if(submit.disabled)return;
        submit.disabled=true;
        dialog.close();
        commit('cancel-units',payload);
        return;
      }
      if(input){
        input.value=key==='cancel-remaining'?line.qty:quantity()+(key==='cancel-plus'?1:-1);
        recalculate();
      }
    });
    dialog.addEventListener('close',()=>dialog.remove());
    recalculate();
    app.append(dialog);
    dialog.showModal();
  }
  const other=order=>`<button type="button" class="receipt-other" data-action="open-order" data-order="${order.id}" data-example="${safe(order.example || '')}"><span>طلب ${order.id}<small>${order.example?'مثال · ':''}${safe(stamp(order.createdAt))}</small><small>${orderStatus[order.status]}</small></span><b>${money(order.updated.total)}</b>${icon('chev',16)}</button>`;
  function receiptContent(order,list) {
    const address=order.address;
    let feedback=null;
    try{feedback=retailFeedback.summary(order);}catch{/* The receipt remains readable. */}
    const choices=order.lines.filter(l=>l.status==='choice');
    const pending=order.status==='pending';
    return `${topbar()}<main class="orders-page-body receipt">
      <section class="receipt-heading" data-status="${safe(order.status)}" data-stage="${safe(order.deliveryStage)}"><div><h2 tabindex="-1">طلب رقم <bdi dir="ltr">${order.id}</bdi></h2><small>${order.example?'مثال · ':''}${safe(stamp(order.createdAt))}</small></div><span>${orderStatus[order.status]}</span></section>
      ${v.note()}<p role="alert" class="rr-alert" tabindex="-1" hidden></p>
      ${deliverySummary(order)}
      ${choices.map(nextDecision).join('')}
      ${choices.length?`<button type="button" class="rr-button rr-danger" data-action="cancel" ${disabled()}>إلغاء الطلب بالكامل</button>`:''}
      ${pending || choices.length?`<p>${order.lines.some(l=>l.status==='proposed' || l.selectedAt || l.status==='removed')?'ستراجع الإجمالي بعد اكتمال الردود. ':''}لن تُشحن أي قطعة قبل تأكيد الطلب كاملًا.</p>`:''}
      ${order.status==='cancelled'?`<section class="rr-card"><b>${safe(order.reason)}</b><small>${stamp(order.endedAt)}</small></section>`:''}
      ${cancellationInfo(order)}
      ${order.status==='approval'?approval(order):totals(order)}
      ${eventHistory(order)}
      ${order.canCancel && !choices.length && order.status!=='approval'?`<button class="rr-button rr-danger" data-action="cancel" ${disabled()}>إلغاء الطلب بالكامل</button>`:''}
      <section class="receipt-address"><h3>${icon('pin',17)}${safe(address.label)} · ${safe(address.governorate)}، ${safe(address.area)}</h3><p>${safe(address.details)}</p><small>لا يظهر عنوانك التفصيلي للتاجر.</small></section>
      <h2>تفاصيل القطع</h2>
      ${receiptGroups(order,feedback)}
      ${order.lines.filter(l=>l.status==='removed').map(l=>`<section class="rr-card">${change(l)}${historyOf(l)}</section>`).join('')}
      ${followup(order,feedback)}
      ${list.length>1?`<h2>طلبات أخرى</h2>${list.filter(o=>o.token!==order.token).map(other).join('')}`:''}
    </main>`;
  }
  function notice(message,pending=false) {
    return `${topbar()}<main class="orders-state" role="status"><span class="orders-state__icon">${icon('info',26)}</span><h2>${safe(message)}</h2>
      <button type="button" class="orders-primary" data-action="${pending?'check-order':'all-orders'}">${pending?'مراجعة نتيجة الإرسال':'عرض طلباتي'}</button></main>`;
  }
  function render(message='') {
    if(!app)return;
    live=false;ctx={};v.simulate(null);deliveryPreview(null);
    if(!receipts.eligible())state='guest';
    if(['guest','empty','loading','error'].includes(state))app.innerHTML=statePanel(state);
    else {
      live=true;
      try {
        ctx=v.read();
        if(focusLine && ctx.order && !ctx.order.lines.some(l=>String(l.lineId)===focusLine))ctx={};
        const list=ctx.example?[ctx.order,...api.history()]:api.history();
        if(listView && list.length)app.innerHTML=`${topbar()}<main class="orders-page-body receipt"><h2>سجلّ الطلبات</h2>${list.map(other).join('')}</main>`;
        else if(ctx.order){
          app.innerHTML=receiptContent(ctx.order,list);
          if(focusLine){
            const nodes=Array.from(app.querySelectorAll('[data-line]')).filter(node=>node.dataset.line===focusLine);
            const target=nodes.find(node=>node.dataset.action==='alternative') || nodes[0];
            focusLine=null;
            if(target)requestAnimationFrame(()=>{
              if(!target.isConnected)return;
              if(!target.matches('button'))target.tabIndex=-1;
              target.focus({preventScroll:true});
              (target.closest('.rr-decision') || target).scrollIntoView({block:'center'});
            });
          }
          deliveryPreview(ctx.order);
          v.simulate(ctx.order,a=>commit('simulate',{action:a}));
        }else if(!explicit && receipts.pending())app.innerHTML=notice('لم يصل ردّ التأكيد بعد.',true);
        else app.innerHTML=listView && !explicit?statePanel('empty'):notice('هذا الطلب غير موجود في سجلك.');
        const warning=app.querySelector('[role="alert"]');
        if(message && warning){warning.textContent=message;warning.hidden=false;warning.focus();}
      }catch{app.innerHTML=statePanel('error');}
    }
  }
  function commit(action,payload){
    if(!ctx.order || v.offline())return render();
    const result=api.act(ctx.order,action,payload);
    app.scrollTop=0;
    render(result.ok?'':result.reason);
    if(result.ok)app.querySelector('.receipt-heading h2')?.focus();
  }
  app?.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if(target.closest('.rr-dialog'))return;
    if(action==='open-order'){
      const order=target.dataset.example?api.sample(target.dataset.example):api.get(target.dataset.order);
      return order?v.go({order,example:order.example}):render('الطلب غير متاح.');
    }
    if(action==='all-orders')return v.go({});
    if(action==='check-order')return go('../CUS-06-checkout/index.html');
    if(action==='back'){
      if(SparyBell.backToInbox())return;
      const o=ctx.order;
      // Checkout only represents the initial, unanswered snapshot.
      if(o && !ctx.example && params.get('from')==='checkout' && params.get('ref')===o.token){
        try {
          const latest=api.get(o.id,o.token);
          if(latest?.status==='pending' && latest.lines.length &&
             latest.lines.every(l=>l.status==='pending' && !l.attempts.length && !l.cancelledQty && !l.selectedAt))
            return flow.go('pages/CUS-06-checkout/index.html',{state:'success',order:o.id,ref:o.token,mode:'customer',role:'customer'});
        }catch{/* Fall back to the order record rather than a stale checkout message. */}
      }
      if(!listView && state!=='guest')return v.go({example:ctx.example});
      if(listView && state!=='guest' && params.get('from')==='account' && receipts.eligible() && history.length>1)return history.back();
      return go('../../index.html');
    }
    if(live && ctx.order){
      if(['return','complaint','complaint-line','feedback','ticket','rate'].includes(action))
        return openFollowup(action,target.dataset);
      if(action==='cancel-item'){
        const line=ctx.order.lines.find(l=>l.lineId===target.dataset.line);
        if(line)cancelDialog(ctx.order,line);
        return;
      }
      if(action==='cancel' && !['choice','approval'].includes(ctx.order.status))return cancelDialog(ctx.order);
      if(action==='alternative')return v.go(ctx,true,target.dataset.line);
      if(action==='approve')return commit('approve');
      if(action==='reject' || action==='cancel')return v.ask(app,ctx.order,action,commit);
    }
    if (action === 'cart') go('../CUS-05-cart/index.html?account=customer&role=customer&state=default');
    if (action === 'login') return authJourney.start('orders');
    if (action === 'home') go('../../index.html');
    if (action === 'offers') go('../CUS-04-offers/index.html');
    if(action==='retry'){
      const url=new URL(location.href);
      url.searchParams.delete('state');
      location.replace(url.href);
    }
  });

  v.observe(app,()=>ctx,render);
  render();
})();
