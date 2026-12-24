(function(){
  'use strict';
  const app=document.getElementById('feedback-app'),tools=document.getElementById('feedback-sim');
  const q=new URLSearchParams(location.search),v=window.buyerResponse;
  const {flow,safe,api,stamp,offline,disabled,money}=v;
  const feedback=window.retailFeedback, reasons=feedback.reasons;
  const state=q.get('state'),explicit=['order','ref','example'].some(k=>q.has(k));
  const demo=!explicit && ['submitted','responded','rated','reply-error'].includes(state);
  let initial=true,origin=null,ctx={},data={},order,stage='home',tr='',lineId='',rating=0,reason='',text='',draftId='',ticket=null;
  const byLine=id=>order?.lines.find(l=>l.lineId===id);
  const stores=()=>[...new Set(order.lines.map(l=>l.merchant))];
  const items=key=>order.lines.filter(l=>l.merchant===key);
  const shop=key=>safe(items(key)[0]?.name);
  const moneyLine=l=>l.qty?`<bdi dir="ltr">${l.qty} × ${l.unit.toFixed(3)}</bdi> د.أ`:'أُلغيت القطعة';
  const heading={home:'التقييم والشكوى',rating:'قيّم التاجر',rated:'تقييمك للتاجر',merchant:'اختر المتجر',line:'حدّد موضوع الشكوى',complaint:'تفاصيل الشكوى',review:'راجع الشكوى',ticket:'متابعة الشكوى',faq:'أسئلة شائعة'};
  const button=(action,label,tone='',attrs='')=>`<button type="button" class="fb-button ${tone}" data-action="${action}" ${attrs}>${label}</button>`;
  const back=()=>button('order','العودة إلى تفاصيل الطلب');
  const all=()=>button('all','التقييم والشكوى');
  const fieldKey=k=>`data-merchant="${safe(k)}"`;
  const notEligible='يتاح تقييم التاجر بعد استلام القطعة فقط.';
  function header(title){
    return `<header class="feedback-topbar"><div class="feedback-topbar__row">
      <div class="feedback-topbar__brand" aria-label="Spary">${LOCKUP}</div>
      <div class="feedback-topbar__actions">
        <button class="feedback-topbar__action" data-action="back" aria-label="رجوع إلى الطلب">${ic('back',20)}</button>
        ${order?`<button class="feedback-topbar__action" data-action="faq" aria-label="أسئلة شائعة">${ic('help',20)}</button>`:''}
      </div></div>
      <div class="feedback-topbar__copy"><h1 tabindex="-1">${safe(title)}</h1>
      ${order?`<p>${order.example?'مثال · ':''}طلب رقم ${order.id} · ${v.orderStatus[order.status]}</p>`:''}</div></header>`;
  }
  const compact=l=>`<span class="fb-item"><b>${safe(l.product.name)}</b>
    <small>${l.product.brand?`<bdi>${safe(l.product.brand)}</bdi> · `:''}${l.status==='removed'?'حُذفت من الطلب':l.status==='cancelled'?'ملغاة':moneyLine(l)}</small></span>`;
  function summary(key,id){
    return `<section class="fb-panel fb-context"><h2>${ic('store',17)}${shop(key)}</h2>
      ${id?compact(byLine(id)):items(key).map(compact).join('')}</section>`;
  }
  const status=t=>t.status==='submitted'?'بانتظار ردّ الدعم':t.readError?'وصل الردّ · تعذّر عرضه':'ردّ الدعم متاح';
  const ticketList=()=>data.tickets.length?`<section class="fb-panel"><h2>شكاوى هذا الطلب</h2>${data.tickets.map(t=>
    `<button class="fb-ticket" data-action="ticket" data-ticket="${safe(t.id)}">
      <b>${shop(t.tr)} · ${safe(reasons[t.reason])}</b>
      <small>${status(t)} · <bdi dir="ltr">${safe(t.id)}</bdi></small>
    </button>`).join('')}</section>`:'';
  function merchantList(complaint){
    return stores().map(key=>{
      const score=data.ratings[key],eligible=feedback.canRate(order,key);
      const attrs=fieldKey(key);
      return `<article class="fb-store" ${attrs}><h3>${ic('store',17)}${shop(key)}</h3>
        ${items(key).map(compact).join('')}
        ${complaint?`<button class="fb-button" data-merchant-action="complaint" ${attrs}>اختيار المتجر</button>`:
        score?`<p class="fb-published">${ic('star',18)} تمّ التقييم · ${score.stars} من 5</p>`:
        eligible?`<button class="fb-button" data-merchant-action="rating" ${attrs} ${disabled()}>${ic('star',18)} تقييم التاجر</button>`:
        '<small>لا توجد قطعة مسلّمة من هذا المتجر.</small>'}
      </article>`;
    }).join('');
  }
  function home(){
    return `${ticketList()}
      ${order.customerCanRate?`<section class="fb-group"><h2>تقييم كل متجر مستقل</h2>${merchantList(false)}</section>`:
        `<section class="fb-panel"><h2>التقييم غير متاح</h2><p>${notEligible}</p></section>`}
      ${button('complaint',data.tickets.length?'بدء شكوى أخرى':'بدء شكوى حول الطلب','fb-primary',disabled())}
      ${back()}`;
  }
  function ratingView(){
    const published=data.ratings[tr];
    return `${summary(tr,'')}<section class="fb-panel">
      ${published?`<h2>${demo?'مثال لتقييم منشور':'تمّ نشر التقييم'}</h2><p class="fb-published">${ic('star',18)} ${published.stars} من 5</p>
        <small>${stamp(published.at)}</small>`:
        `<h2>كيف كانت تجربتك مع المتجر؟</h2><p>يُنشر التقييم فورًا بعد تأكيدك.</p>
         ${feedback.stars(rating)}${button('submit-rating','نشر التقييم','fb-primary',rating?disabled():'disabled')}`}
      </section>${button('all',order.customerCanRate && stores().length>1?'العودة إلى التجّار':'التقييم والشكوى')}${back()}`;
  }
  function lineChoice(){
    return `<section class="fb-panel"><h2>${shop(tr)}</h2><p>أي قطعة تخصّها الشكوى؟</p>
      ${items(tr).map(l=>`<button type="button" class="fb-line" data-action="pick-line" data-line="${safe(l.lineId)}">${compact(l)}${ic('chev',16)}</button>`).join('')}
      ${button('whole-store','الطلب لدى هذا المتجر بالكامل')}</section>
      ${button('pick-merchant','اختيار متجر آخر')}`;
  }

  function compose(){
    return `${summary(tr,lineId)}
      <section class="fb-panel">
        <h2>ما سبب الشكوى؟</h2>
        <div class="fb-choices" role="group" aria-label="سبب الشكوى">
          ${Object.entries(reasons).map(([id,label])=>`<button type="button" data-reason="${id}" aria-pressed="${id===reason}" ${disabled()}>${label}</button>`).join('')}
        </div>
        <label for="complaint-details">تفاصيل إضافية (اختياري)</label>
        <textarea id="complaint-details" data-field="complaint" rows="3" placeholder="اشرح ما حدث دون بيانات تواصل" ${disabled()}>${safe(text)}</textarea>
        ${button('review-complaint','مراجعة الشكوى','fb-primary',reason?disabled():'disabled')}
        ${!origin?.lineId?button('change-target','تغيير القطعة أو المتجر'):''}
      </section>${back()}`;
  }
  const description=t=>`<h2>${safe(reasons[t.reason])}</h2>${t.text?`<p class="fb-copy">${safe(t.text)}</p>`:''}`;
  function review(){
    return `${summary(tr,lineId)}
      <section class="fb-panel">
        ${description({reason,text})}
        <p>يتلقّى دعم سبيري هذه التفاصيل مع مرجع طلبك، ويمكنك متابعة الردّ من الطلب نفسه.</p>
        ${button('submit-complaint','إرسال الشكوى للدعم','fb-primary',disabled())}
        ${button('complaint-back','تعديل التفاصيل')}
      </section>`;
  }
  function ticketView(){
    const t=ticket;
    return `<section class="fb-panel">
      <small>${t.demo?'مثال مستقل · ':''}بلاغ <bdi dir="ltr">${safe(t.id)}</bdi> · ${stamp(t.at)}</small>
      <h2>${status(t)}</h2>
      ${t.status==='responded'?`<div class="fb-reply">
        ${t.readError?'<p>وصل ردّ الدعم وتعذّرت قراءة نصّه. أعد فتح البلاغ لاحقًا.</p>':`<p>${safe(t.response)}</p>`}
        <small>${stamp(t.respondedAt)}</small>
      </div>`:'<p>ستجد الردّ في هذا البلاغ ضمن تفاصيل الطلب.</p>'}
    </section>
    ${summary(t.tr,t.lineId)}
    <section class="fb-panel">${description(t)}</section>${back()}${all()}`;
  }
  const faq=()=>`<section class="fb-panel">
    <h2>متى أستطيع التقييم؟</h2><p>بعد استلام القطعة. تنشر تقييمًا مستقلًا لكل متجر في الطلب.</p>
    <h2>كيف أقدّم شكوى؟</h2><p>من تفاصيل طلبك اختر المتجر أو القطعة واذكر السبب، ثم راجع الشكوى وأرسلها للدعم مباشرة.</p>
    <h2>أين أقرأ الردّ؟</h2><p>افتح البلاغ من الطلب نفسه. لمشكلة الكفالة اختر “دعم القطعة والكفالة” بجانب القطعة المسلّمة.</p>
  </section>${button('faq-back','رجوع')}`;
  const pages={home,rating:ratingView,rated:ratingView,merchant:()=>merchantList(true)+all(),line:lineChoice,complaint:compose,review,ticket:ticketView,faq};
  function simulation(){
    const active=stage==='ticket' && !ticket?.demo;
    tools.hidden=!active;
    tools.innerHTML=active?`<b>محاكاة الدعم في هذا التبويب</b>
      <button data-simulate="reply" ${disabled()}>عرض ردّ تجريبي</button>
      <button data-simulate="reply-error" ${disabled()}>تعذّر قراءة الردّ</button>`:'';
  }
  function alertUser(message){
    const area=app.querySelector('.rf-warning');
    if(area){area.textContent=message;area.hidden=false;area.focus();}
  }
  function render(next=stage,reset=true){
    if(!window.retailOrders.eligible())return notice('تسجيل الدخول مطلوب','افتح الطلب من حسابك.','login','تسجيل الدخول');
    stage=next;
    app.innerHTML=`${header(heading[stage])}<main class="feedback-main fb-page">
      ${offline()?'<p class="fb-info" role="status">دون اتصال · يمكنك قراءة ما حُفظ في هذا التبويب.</p>':''}
      <p class="rf-warning" role="alert" hidden tabindex="-1"></p>
      ${pages[stage]()}</main>`;
    simulation();
    if(reset){app.scrollTop=0;if(!initial)app.querySelector('h1')?.focus({preventScroll:true});initial=false;}
  }
  function notice(title,message,action='order',label='العودة إلى طلباتي'){
    order=null;ctx={};data={};tools.hidden=true;tools.innerHTML='';
    app.innerHTML=`${header(title)}<main class="feedback-main fb-page">
      <section class="fb-panel" role="status"><p>${safe(message)}</p>${label?button(action,label,'fb-primary'):''}</section></main>`;
  }
  const invalid=()=>notice('المتابعة غير متاحة','تحقّق من الطلب والمتجر والقطعة في سجلك.');
  function newComplaint(key='',id=''){
    const options=stores();
    tr=key || (options.length===1?options[0]:'');
    lineId=id || (tr && items(tr).length===1?items(tr)[0].lineId:'');
    text='';reason='';rating=0;draftId=crypto.randomUUID().slice(-8).toUpperCase();
    if(!tr)return render('merchant');
    if(!lineId)return render('line');
    if(Object.hasOwn(reasons,q.get('reason')))reason=q.get('reason');
    render('complaint');
  }
  function openTicket(t,update=true){
    if(!t)return invalid();
    ticket=t;
    if(update && !t.demo){
      const url=flow.url('pages/CUS-11-feedback/index.html',{order:order.id,ref:order.token,example:ctx.example,mode:'customer',role:'customer',
        scenario:flow.retailScenario || undefined,ticket:t.id,line:t.lineId||undefined,from:q.get('from')||'orders'});
      history.replaceState({},'',url);
    }
    render('ticket');
  }
  function load(){
    if(!retailOrders.eligible())return notice('تسجيل الدخول مطلوب','افتح الطلب من حسابك.','login','تسجيل الدخول');
    if(state==='empty')return notice('لا يوجد طلب','ستجد هنا طلباتك عند إتمام الشراء.');
    if(state==='loading')return notice('نراجع طلبك','جارٍ تحميل السجل.','','');
    if(state==='error')return notice('تعذّر فتح السجل','أعد المحاولة لقراءة طلبك.','retry','إعادة المحاولة');
    if(['merchant','line','item','ticket','reason','tab'].some(k=>q.getAll(k).length>1))return invalid();
    try{
      const fixture=state==='not-eligible'?'pending':['refused','failed','delivered','collected'].includes(state)?state:'delivered';
      if(explicit || q.get('from')==='notification')ctx=v.read();
      else if(demo || fixture!=='delivered' || state==='delivered' || q.has('item') || q.has('merchant'))
        ctx={order:api.sample(fixture),example:fixture};
      else{
        const latest=api.latest();
        ctx=latest?{order:latest}:{order:api.sample('delivered'),example:'delivered'};
      }
      order=ctx.order;
      if(!order)return invalid();
      data=feedback.summary(order);
      const itemMatches=q.has('item')?order.lines.filter(l=>String(l.id)===q.get('item')):[];
      if(q.has('item') && itemMatches.length!==1)return invalid();
      lineId=q.get('line')??itemMatches[0]?.lineId??'';
      const source=byLine(lineId);
      if(q.has('line') && !source || itemMatches.length && source!==itemMatches[0])return invalid();
      // Legacy preview receipts may describe a pre-existing example ticket.
      // No new complaint or score is written by opening these links.
      tr=q.get('merchant')??source?.merchant??(demo?'nash':'');
      if(q.has('merchant') && !stores().includes(tr) || source && source.merchant!==tr)return invalid();
      origin={tr,lineId};
      if(q.has('ticket')){
        const t=data.tickets.find(t=>t.id===q.get('ticket'));
        if(!t || tr && tr!==t.tr || lineId && lineId!==t.lineId)return invalid();
        return openTicket(t,false);
      }
      if(demo && tr){
        if(state==='rated')data.ratings[tr] ||= {stars:4,at:order.deliveredAt};
        else return openTicket({id:'EX-1042',demo:true,tr,lineId,reason:'item-issue',text:'وصلت قطعة مختلفة عن الوصف.',
          at:order.deliveredAt,status:state==='submitted'?'submitted':'responded',respondedAt:new Date().toISOString(),
          readError:state==='reply-error',response:'راجعنا ملاحظتك عن اختلاف القطعة. يمكنك اختيار “إرجاع” من سطر القطعة وتحديد سبب عدم المطابقة.'});
      }
      if(state==='faq')return render('faq');
      if(['complaint','escalate'].includes(state) || q.get('tab')==='complaint')return newComplaint(tr,lineId);
      if(['rating','rated'].includes(state) || q.get('tab')==='rating'){
        if(tr && feedback.canRate(order,tr))return render(data.ratings[tr]?'rated':'rating');
      }
      render('home');
    }catch{notice('تعذّر فتح المتابعة','راجع الاتصال وصلاحية التخزين ثم أعد المحاولة.','retry','إعادة المحاولة');}
  }

  let previous='home';
  tools.addEventListener('click',e=>{
    if(!e.target.dataset.simulate || stage!=='ticket' || !ticket || ticket.demo)return;
    try{
      feedback.reply(order,ticket.id,e.target.dataset.simulate==='reply-error');
      data=feedback.summary(order);
      openTicket(data.tickets.find(t=>t.id===ticket.id),false);
    }catch(error){alertUser(error.message);}
  });
  app.addEventListener('click',e=>{
    const target=e.target.closest('button');
    if(!target || target.disabled)return;
    const d=target.dataset,action=d.action;
    if(action==='back' && SparyBell.backToInbox())return;
    if(action==='back' || action==='order')return v.go(ctx);
    if(action==='login')return authJourney.start('feedback');
    if(action==='retry'){
      const url=new URL(location.href);
      url.searchParams.delete('state');location.replace(url.href);return;
    }
    if(!order || !retailOrders.eligible())return;
    try{
      if(action==='faq'){if(stage!=='faq')previous=stage;return render('faq');}
      if(action==='faq-back')return render(previous);
      if(action==='all'){
        tr='';lineId='';rating=0;data=feedback.summary(order);
        if(demo || ticket || q.has('line') || q.has('merchant') || q.has('tab')){
          const next=flow.url('pages/CUS-11-feedback/index.html',{order:order.id,ref:order.token,example:ctx.example,mode:'customer',role:'customer',
            scenario:flow.retailScenario||undefined});
          history.replaceState({},'',next);
        }
        ticket=null;origin=null;return render('home');
      }
      if(d.merchantAction==='rating'){
        if(!feedback.canRate(order,d.merchant))return;
        tr=d.merchant;rating=0;lineId='';return render('rating');
      }
      if(d.rating && stage==='rating'){rating=Number(d.rating);return feedback.setStars(app,rating);}
      if(action==='submit-rating' && stage==='rating'){
        feedback.rateShop(order,tr,rating);
        origin=null;
        data=feedback.summary(order);
        render('home');
        const status=document.createElement('p');status.className='fb-info';status.role='status';
        status.textContent=`تمّ نشر تقييم ${items(tr)[0].name} · ${rating} من 5`;
        app.querySelector('main').prepend(status);
        rating=0;return;
      }
      if(action==='complaint')return newComplaint(origin?.tr,origin?.lineId);
      if(action==='pick-merchant' || action==='change-target'){origin=null;return newComplaint();}
      if(d.merchantAction==='complaint')return newComplaint(d.merchant);
      if(action==='pick-line')return newComplaint(tr,d.line);
      if(action==='whole-store'){lineId='';return render('complaint');}
      if(d.reason && stage==='complaint'){
        reason=d.reason;
        app.querySelectorAll('[data-reason]').forEach(b=>b.setAttribute('aria-pressed',String(b===target)));
        app.querySelector('[data-action=review-complaint]').disabled=offline();
        return;
      }
      if(action==='review-complaint' && stage==='complaint' && reason)return render('review');
      if(action==='complaint-back')return render('complaint');
      if(action==='submit-complaint' && stage==='review'){
        const t=feedback.submit(order,{tr,lineId,reason,text,id:draftId});
        data=feedback.summary(order);
        return openTicket(t);
      }
      if(action==='ticket')return openTicket(data.tickets.find(t=>t.id===d.ticket));
    }catch(error){alertUser(error.message);}
  });
  app.addEventListener('input',e=>{if(e.target.matches('[data-field=complaint]'))text=e.target.value;});
  function refresh(){
    if(!order)return;
    if(!retailOrders.eligible())return notice('تسجيل الدخول مطلوب','افتح الطلب من حسابك.','login','تسجيل الدخول');
    try{
      const latest=ctx.example?api.sample(ctx.example):api.get(order.id,order.token);
      if(!latest || latest.token!==order.token)return invalid();
      ctx.order=order=latest;data=feedback.summary(order);
      if(stage==='ticket' && !ticket.demo){
        ticket=data.tickets.find(t=>t.id===ticket.id);
        if(!ticket)return invalid();
      }
      if(stage==='rating' && !feedback.canRate(order,tr))stage='home';
      render(stage,false);
    }catch{notice('تعذّر فتح المتابعة','أعد المحاولة لقراءة السجل.','retry','إعادة المحاولة');}
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  for(const event of ['offline','online','storage'])window.addEventListener(event,refresh);
  document.addEventListener('spary:rolechange',refresh);
  load();
})();
