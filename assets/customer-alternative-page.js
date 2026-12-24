(function(){
  'use strict';
  const app=document.querySelector('#alternative-app'),params=new URLSearchParams(location.search);
  const v=window.buyerResponse;
  const {api,safe,flow,money,priceDiff,stamp,offline,disabled,historyOf,clock}=v;
  let ctx={},line=null,choice=null,review=false,localDraft=null;

  // A draft belongs to this order, this refusal and the quoted quantity/price.
  const draftKey=()=>`spary-choice:${flow.retailScope()}:${ctx.order.token}:${line.lineId}:${line.notifiedAt}:${line.attempts.length}`;
  function saveDraft(){
    const key=draftKey();
    localDraft=choice?{key,id:choice.id,qty:choice.qty,unit:choice.unit,merchant:choice.merchant,
      delivery:choice.delivery,projectedTotal:choice.projectedTotal,offer:JSON.stringify(choice.product.offer),review}:null;
    try{
      if(localDraft)sessionStorage.setItem(key,JSON.stringify(localDraft));
      else sessionStorage.removeItem(key);
    }catch{/* An in-memory choice is never a submitted choice. */}
  }
  function restore(){
    let prior=localDraft;
    try{prior=JSON.parse(sessionStorage.getItem(draftKey()) || 'null');}catch{}
    if(!prior || prior.key!==draftKey())return '';
    choice=line.candidates.find(c=>c.id===prior.id && c.merchant===prior.merchant && c.qty===prior.qty && c.unit===prior.unit &&
      c.delivery===prior.delivery && c.projectedTotal===prior.projectedTotal && JSON.stringify(c.product.offer)===prior.offer);
    review=!!(choice && prior.review);
    if(!choice){saveDraft();return 'تغيّر العرض الذي اخترته. راجع البدائل مجددًا.';}
    return '';
  }
  function header(title){
    return `<header class="alternative-topbar">
      <div class="alternative-topbar__row">
        <div class="alternative-topbar__brand" aria-label="Spary">${LOCKUP}</div>
        <button class="alternative-topbar__action" type="button" data-action="back" aria-label="رجوع">${ic('back',20)}</button>
      </div>
      <div class="alternative-topbar__copy"><h1 tabindex="-1">${title}</h1>
      ${ctx.order?`<p>${ctx.order.example?'مثال · ':''}طلب رقم <bdi dir="ltr">${ctx.order.id}</bdi> · ${v.orderStatus[ctx.order.status]}</p>`:''}</div>
    </header>`;
  }
  const button=(key,label,tone='',lock='')=>`<button type="button" data-action="${key}" class="rr-button ${tone}" ${lock}>${label}</button>`;
  const link=()=>button('order','تفاصيل الطلب','rr-primary');
  const part=(item,caption)=>`<section class="rr-card">
    <h2>${caption || 'القطعة المطلوبة'}</h2><div class="receipt-line" data-id="${item.id}">${v.lineInfo(item)}</div>
    ${caption?`<b>${safe(item.name)}</b>`:''}${v.rowAmount(item)}
    ${caption && item.selectedAt?`<small>وقت اختيار البديل · ${stamp(item.selectedAt)}</small>`:''}
  </section>`;
  const estimate=c=>`<span>توصيل الطلب · ${money(c.delivery)}</span>
    <span class="receipt-row"><span>إجمالي الطلب المتوقع</span><b>${money(c.projectedTotal)}</b></span>`;
  function candidate(c){
    const selected=choice?.id===c.id,p=c.product;
    return `<button type="button" class="rr-option" aria-pressed="${selected}" data-action="select" data-id="${c.id}" ${disabled()}>
      <span class="rr-choice-name">${safe(c.name)}<i aria-hidden="true">${selected?'✓':''}</i></span>
      <span>${safe(p.name)} · ${p.cond==='used'?'مستعملة':'جديدة'}${p.brand?` · <bdi>${safe(p.brand)}</bdi>`:''}</span>
      ${p.oem?`<bdi dir="ltr">${safe(p.oem)}</bdi>`:''}
      <span>${safe(p.cars).replace(/\d{4}[–-]\d{4}/g,'<bdi dir="ltr">$&</bdi>')}</span>
      <span class="receipt-row"><span><bdi dir="ltr">${c.qty} × ${c.unit.toFixed(3)}</bdi> د.أ</span><b>${money(c.total)}</b></span>
      <strong>${priceDiff(line.total,c.total)} عن سعر القطع السابق</strong>
      ${estimate(c)}
    </button>`;
  }
  function selection(order){
    if(!line.candidates.length){
      const canRemove=order.lines.some(l=>l!==line && !['removed','choice'].includes(l.status));
      return `<section class="rr-card"><h2>لا يوجد بديل مطابق الآن</h2>
        ${canRemove?`<p>يمكنك حذف هذه القطعة فقط ومراجعة بقية الطلب بعد اكتمال الردود.</p>${button('remove','حذف القطعة ومتابعة الباقي','rr-primary',disabled())}`:
          '<p>لا توجد قطعة أخرى مؤكّدة أو بانتظار ردّ التاجر لمتابعة الطلب بها.</p>'}
        ${link()}</section>`;
    }
    if(review && choice)return `${part(choice,'البديل الذي اخترته')}
      <section class="rr-card"><h2>فرق قيمة القطع</h2>
      <div class="receipt-row"><span>السعر السابق</span>${money(line.total)}</div>
      <div class="receipt-row"><span>سعر البديل</span>${money(choice.total)}</div>
      <strong>${priceDiff(line.total,choice.total)}</strong>
      ${estimate(choice)}
      ${line.original.id!==line.id?`<small>الطلب الأصلي · ${safe(line.original.name)} · ${money(line.original.total)} · ${priceDiff(line.original.total,choice.total)}</small>`:''}
      <p>سنطلب تأكيد الكمية من هذا التاجر. بعد اكتمال الردود تراجع إجمالي الطلب مع التوصيل قبل الموافقة.</p>
      ${button('approve','إرسال اختياري للتاجر','rr-primary',disabled())}
      ${button('change','تغيير الاختيار')}</section>`;
    return `<section class="rr-options" aria-labelledby="rr-select-title">
      <h2 id="rr-select-title">اختر تاجرًا بديلًا</h2>
      <p>الأقل أولًا حسب إجمالي الطلب المتوقع مع التوصيل. راجع توافق القطعة مع سيارتك، ويؤكّد التاجر التوفّر.</p>
      ${line.candidates.map(candidate).join('')}
      </section>
      <div class="rr-next">${button('review','مراجعة اختياري','rr-primary',!choice?'disabled':disabled())}</div>`;
  }
  function content(order,message){
    const choosing=line?.status==='choice';
    const title=choosing?review?'راجع اختيارك':line.candidates.length?'بديل للقطعة':'تعذّر توفير القطعة':
      order.status==='cancelled'?'أُلغي الطلب':order.status==='approval'?'الإجمالي المحدّث':line?.status==='pending'?'بانتظار ردّ التاجر':'متابعة طلبك';
    return `${header(title)}<main class="rr-alternative">
      ${v.note()}<p class="rr-alert" role="alert" tabindex="-1" ${message?'':'hidden'}>${safe(message)}</p>
      ${choosing?`<section class="rr-card rr-decision">${historyOf(line)}${clock(line,'choice')}</section>
        ${review?'':part(line)}
        ${selection(order)}
        ${button('cancel','إلغاء الطلب بالكامل','rr-danger',disabled())}`:
        `<section class="rr-card"><h2>${v.orderStatus[order.status]}</h2>
          ${v.decisions(order,line)}
          ${order.endedAt?`<small>${stamp(order.endedAt)}</small>`:''}
          ${order.clock?clock(order,'approval'):line?.status==='pending'?clock(line,'merchant'):''}
          ${link()}</section>
          ${line?`${part(line,line.status==='removed'?'القطعة المحذوفة':line.selectedAt?'البديل المختار':'')}
          ${line.selectedAt?`<div class="rr-card"><b>${priceDiff(line.original.total,line.total)} عن القطعة الأصلية</b><small>أصلًا ${safe(line.original.name)} · ${money(line.original.total)}</small></div>`:''}
          ${historyOf(line)}`:''}`}
    </main>`;
  }
  function notice(title,body='',action='list',label='عرض طلباتي'){
    return `${header(title)}<main class="rr-alternative"><section class="rr-card" role="status">${safe(body)}${label?button(action,label,'rr-primary'):''}</section></main>`;
  }
  function render(message=''){
    ctx={};line=null;choice=null;review=false;v.simulate(null);
    const state=params.get('state');
    if(!window.retailOrders.eligible())app.innerHTML=notice('الدخول لمتابعة الطلب','هذا الطلب خاص بصاحبه.','login','تسجيل الدخول');
    else if(state==='loading')app.innerHTML=notice('جارٍ التحقق من الطلب','نراجع آخر ردود التجّار.','','');
    else try{
      if(state==='error')throw Error();
      ctx=v.read(true);
      if(!ctx.order)return app.innerHTML=notice('الطلب غير متاح','تحقّق من رقم الطلب أو ارجع إلى طلباتك.');
      const lines=ctx.order.lines;
      line=params.has('line')?lines.find(l=>String(l.lineId)===params.get('line')):
        lines.find(l=>l.status==='choice') || lines.find(l=>l.attempts.length) || lines[0];
      if(!line)return app.innerHTML=notice('هذه القطعة غير موجودة في الطلب','','order','تفاصيل الطلب');
      const warning=line.status==='choice'?restore():'';
      app.innerHTML=content(ctx.order,message || warning);
      v.simulate(ctx.order,action=>commit('simulate',{action}));
      if(message || warning)app.querySelector('[role=alert]')?.focus();
    }catch{app.innerHTML=notice('تعذّر تحميل الطلب','تحقّق من الاتصال وأعد المحاولة.','retry','إعادة المحاولة');}
  }
  function start(){
    app.scrollTop=0;
    app.querySelector('h1')?.focus({preventScroll:true});
  }
  function commit(action,payload={}){
    if(!ctx.order || offline())return render();
    const result=api.act(ctx.order,action,{lineId:line.lineId,...payload});
    if(result.ok && action!=='simulate'){
      choice=null;saveDraft();
      if(action==='remove')return v.go(ctx);
    }
    render(result.ok?'':result.reason);
    if(result.ok)start();
  }
  app.addEventListener('click',event=>{
    const target=event.target.closest('[data-action]');
    if(!target || target.closest('dialog'))return;
    const action=target.dataset.action;
    if(action==='change' || action==='back' && review){
      review=false;saveDraft();render();start();
      return app.querySelector('[aria-pressed=true]')?.focus();
    }
    if(action==='back' || action==='order')return v.go(ctx);
    if(action==='list')return v.go({});
    if(action==='login')return authJourney.start('alternative');
    if(action==='retry'){params.delete('state');render();return;}
    if(offline() || line?.status!=='choice')return;
    if(action==='select'){
      choice=line.candidates.find(c=>String(c.id)===target.dataset.id);
      saveDraft();render();
      return app.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    }
    if(action==='review' && choice){review=true;saveDraft();render();return start();}
    if(action==='approve' && review && choice)return commit('choose',{id:choice.id});
    if(action==='cancel' || action==='remove')v.ask(app,ctx.order,action,commit);
  });
  v.observe(app,()=>ctx,render);
  render();
})();
