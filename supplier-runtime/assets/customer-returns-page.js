(()=>{
  'use strict';
  const p=new URLSearchParams(location.search);
  const api=window.retailReturns;
  const app=document.querySelector('#returns-app');
  const tools=document.querySelector('#return-tools');
  const esc=n=>String(n??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=n=>`<bdi dir="ltr">${n.toFixed(3)}</bdi> د.أ`;
  const when=at=>new Date(at).toLocaleString('ar-JO-u-nu-latn',{dateStyle:'medium',timeStyle:'short'});
  const disabled=()=>offline()?'disabled':'';
  const offline=()=>!navigator.onLine || p.get('state')==='offline';
  const image=item=>item.pic?'../../assets/'+item.pic:item.n==='pads_f'?'../../assets/offer-placeholder.webp':img(nm(item.n).img,item.bg,item.id);
  const reasons={
    'merchant-error':['قطعة مختلفة أو وصف غير مطابق','يتحمّل التاجر أجرة الإرجاع عند ثبوت الخطأ.'],
    damaged:['ضرر ظاهر عند الاستلام','يتحمّل المتسبّب بالضرر أجرة الإرجاع بعد تحديد المسؤولية.'],
    'customer-change':['القطعة سليمة ومطابقة','يتطلّب الإرجاع موافقة التاجر. تتحمّل أجرة الإرجاع عند تغيير رأيك.']
  };
  const phases=['requested','returning','merchant-received','refunded'];
  let expiryCheck=0;
  let order=null,line=null,info=null,plan=null,qty='1',reason='',again=false,notice='',sampleOnly=false;
  const explicit=p.has('order') || p.has('ref') || p.has('example');
  function load(){
    if(p.get('from')==='notification' && (!p.get('line') || !p.get('ref') || !p.get('order') || p.get('order')==='1042' || p.has('example')))return null;
    if(['line','example','item','state','persona','role','mode','order','ref'].some(k=>p.getAll(k).length>1) ||
      p.has('ref') && !p.has('order') || p.has('line') && p.has('item'))return null;
    if(p.has('example') || p.get('order')==='1042'){
      if(p.has('order') && p.get('order')!=='1042')return null;
      const o=retailResponse.sample(p.get('example')??'delivered');
      return o && (!p.has('ref') || o.token===p.get('ref'))?o:null;
    }
    if(explicit)return p.get('order') && p.get('ref')?retailResponse.get(p.get('order'),p.get('ref')):null;
    if(['failed','refused','shipping','confirmed','sent','delivered','collected'].includes(p.get('state')))return retailResponse.sample(p.get('state'));
    const legacy=p.has('item') || ['form','expired','unavailable',...phases].includes(p.get('state'));
    if(!legacy){
      const o=retailResponse.latest();
      if(o || retailOrders.pending())return o;
    }
    return retailResponse.sample('delivered');
  }
  function related(screen,extra={}){
    const url=new URL('../'+screen+'/index.html',location.href);
    ['persona','role','mode','scenario','embedded','account'].forEach(k=>{if(p.has(k))url.searchParams.set(k,p.get(k));});
    if(order){
      url.searchParams.set('order',order.id);
      url.searchParams.set('ref',order.token);
      if(order.example)url.searchParams.set('example',order.example);
      if(line)url.searchParams.set('line',line.lineId);
    }
    for(const [k,v] of Object.entries(extra))url.searchParams.set(k,v);
    return url.href;
  }
  function feedback(kind){
    location.assign(related('CUS-11-feedback',{from:'returns',tab:'complaint',reason:kind}));
  }
  function hero(label,copy='',status='',tone='good'){
    return `<header class="return-topbar"><div class="return-topbar__row"><div class="return-topbar__brand" aria-label="Spary">${LOCKUP}</div>
      <div class="return-topbar__actions"><button class="return-topbar__action" data-action="back" aria-label="رجوع إلى الطلب">${ic('back',20)}</button>
      ${SparyBell.button('customer',ic('bell',19),'return-topbar__action return-topbar__notification')}</div></div>
      <div class="return-topbar__copy"><h1>${label}</h1>${copy?`<p>${copy}</p>`:''}
      ${status?`<span class="return-topbar__status return-topbar__status--${tone}">${status}</span>`:''}</div></header>`;
  }
  function panel(state){
    const [title,copy,button]={
      guest:['سجّل دخولك أولًا','تُعرض المرتجعات ضمن حساب صاحب الطلب.','الدخول'],
      empty:['لا توجد قطعة للإرجاع','ابدأ من صنف تمّ تسليمه في طلباتك.'],
      loading:['نُحدّث حالة الإرجاع','نراجع آخر حالة للقطعة.'],
      invalid:['لم نجد هذا الصنف','تحقّق من اختيار الصنف من تفاصيل الطلب في حسابك.'],
      unavailable:['لم تُسلّم هذه القطعة','يمكنك بدء الإرجاع بعد استلامها.'],
      error:['تعذّرت قراءة السجل','لم نرسل طلبًا جديدًا. حاول قراءة حالة الإرجاع مجددًا.','إعادة المحاولة']
    }[state];
    app.innerHTML=hero('إرجاع قطعة')+`<main class="return-state return-state--${state}" role="${state==='error'?'alert':'status'}">
      <span class="return-state__icon">${ic(state==='guest'?'user':state==='loading'?'clock':'box',28)}</span><h2>${title}</h2><p>${copy}</p>
      ${button?`<button class="return-primary" data-action="${state==='guest'?'login':'retry'}">${button}</button>`:''}
      <button class="return-secondary" data-action="back">رجوع إلى الطلبات</button></main>`;
  }
  function card(l,s,choose){
    return `<article class="return-item"><img src="${esc(image(l.product))}" alt=""><div class="return-item__copy">
      <b>${esc(l.product.name)}</b><small>${esc(l.name)}${l.product.oem?' · <bdi dir="ltr">'+esc(l.product.oem)+'</bdi>':''}</small>
      <span>المسلّم <bdi dir="ltr">${l.qty} × ${l.unit.toFixed(3)}</bdi> د.أ</span>
      ${s.history.length?`<small>كمية الإرجاع ${s.requested} · الباقي ${s.remaining}</small>`:''}</div>
      ${choose?`<button class="return-item__action" data-item="${l.id}" data-line="${l.lineId}">${s.history.length?'متابعة':s.eligible?'إرجاع':'التفاصيل'} ${ic('chev',13)}</button>`:''}</article>`;
  }
  function editor(){
    return `<section class="return-form" aria-label="إرجاع صنف"><div class="r-quantity">
      <label for="r-count">كمية الإرجاع<small>المتاح ${info.remaining} من ${line.qty}</small></label>
      ${info.remaining===1?'<b>حبّة واحدة</b>':`<div class="r-controls" dir="ltr">
        <button data-action="less" aria-label="إنقاص الكمية">−</button>
        <input id="r-count" name="returnQty" inputmode="numeric" autocomplete="off" value="${esc(qty)}" aria-describedby="r-invalid">
        <button data-action="more" aria-label="زيادة الكمية">+</button></div>`}</div>
      <p id="r-invalid" role="alert" hidden></p>
      <h2>ما سبب الإرجاع؟</h2><div class="return-reasons">
      ${Object.keys(reasons).map(k=>`<button type="button" class="return-reason" data-reason="${k}" aria-pressed="false">
        <span class="return-reason__radio"></span><span><b>${api.reasons[k]}</b><small>${reasons[k][0]}</small></span></button>`).join('')}</div>
      <section id="r-cost" aria-live="polite"></section>
      <div class="r-submit"><p hidden class="r-warning" tabindex="-1" role="alert"></p>
        <button class="return-primary" data-action="submit" disabled>إرسال طلب الإرجاع ${ic('chev',15)}</button>
        ${again?'<button class="return-secondary" data-action="undo-again">العودة إلى المرتجع</button>':''}</div></section>`;
  }
  function refresh(){
    const submit=app.querySelector('[data-action=submit]');
    if(!submit)return;
    if(info.deadline && Date.now()>Date.parse(info.deadline))return repaint();
    const count=Number(qty),valid=/^\d+$/.test(qty)&&Number.isSafeInteger(count)&&count>=1&&count<=info.remaining;
    const invalid=app.querySelector('#r-invalid');
    invalid.hidden=valid;invalid.textContent=valid?'':'أدخل عددًا صحيحًا بين 1 و'+info.remaining+'.';
    const input=app.querySelector('[name=returnQty]');
    if(input){
      input.setAttribute('aria-invalid',String(!valid));
      app.querySelector('[data-action=less]').disabled=count<=1;
      app.querySelector('[data-action=more]').disabled=count>=info.remaining;
    }
    for(const b of app.querySelectorAll('[data-reason]')){
      const selected=b.dataset.reason===reason;
      b.classList.toggle('is-selected',selected);b.setAttribute('aria-pressed',String(selected));
      b.firstElementChild.innerHTML=selected?ic('check',12):'';
    }
    plan=valid&&reason?api.quote(order,line.lineId,count,reason):null;
    submit.disabled=!plan?.ok || offline();
    app.querySelector('#r-cost').hidden=!valid;
    app.querySelector('#r-cost').innerHTML=plan?.ok?`<div class="r-calculation">
      <span><span>ثمن <bdi dir="ltr">${count} × ${plan.unit.toFixed(3)}</bdi> د.أ</span><b>${money(plan.goods)}</b></span>
      ${plan.original?`<span>التوصيل الأصلي<b>${money(plan.original)}</b></span>`:''}
      <span>المبلغ المتوقع ردّه<b>${money(plan.refund)}</b></span>
      <small>يبقى معك ${plan.remaining} من هذا الصنف.${!plan.original?' لا تتغيّر أجرة التوصيل الأصلية.':''}</small>
      <small>${reasons[reason][1]}${reason==='customer-change'?' يُحفظ تاريخ تقديمك حتى لو تأخّر الرد.':''}</small></div>`:
      `<p>${plan?esc(plan.reason):'اختر السبب لعرض المبلغ وأجرة الإرجاع.'}</p>`;
  }
  function tracker(r){
    const status=r.status;
    const message={approval:'يحتاج تغيير الرأي إلى موافقة التاجر. حُفظ وقت التقديم حتى إن تأخّر الرد.',
      declined:'لم يوافق التاجر على إرجاع القطعة. يمكنك مراجعة الدعم.',
      requested:'سُجّل الطلب. بانتظار استلام شركة التوصيل للقطعة.',
      returning:'القطعة في طريقها إلى التاجر.',
      'merchant-received':'وصلت القطعة إلى التاجر. لم تؤكّد شركة التوصيل ردّ المبلغ بعد.',
      refunded:'أكّدت شركة التوصيل أنها ردّت المبلغ لهذا المرتجع.'}[status];
    const proof=r.events.find(e=>e.status==='refunded'&&e.returnId===r.id&&e.lineId===r.lineId&&e.amount===r.refund);
    const current=phases.indexOf(status);
    return `<section class="return-tracker">
      <div class="r-detail"><small>${sampleOnly?'مثال مستقل · ':''}<bdi dir="ltr">${esc(r.id)}</bdi> · ${when(r.at)}</small>
        <h2>${esc(r.label)}</h2><p>${message}</p><small>${api.reasons[r.reason]} · <bdi dir="ltr">${r.qty} × ${r.unit.toFixed(3)}</bdi> د.أ</small>
        ${r.original?`<small>يشمل ردّ التوصيل الأصلي · ${money(r.original)}</small>`:''}
        ${status==='declined'?'':`<b>${proof?'المبلغ المردود':'المبلغ المتوقع ردّه'} · ${money(r.refund)}</b>`}
        ${proof?`<small>مرجع ردّ المال · <bdi dir="ltr">${esc(proof.ref)}</bdi><br>${when(proof.at)}</small>`:''}
        ${['approval','declined'].includes(status)?'<button class="return-secondary" data-action="support">مراجعة الدعم</button>':''}</div>
      ${current>=0?`<ol class="return-timeline">${['التسجيل','الشحن','التاجر','ردّ المال'].map((step,i)=>`<li class="${i===current?'is-active':i<current?'is-done':''}"><span>${i<=current?ic('check',12):i+1}</span><b>${step}</b></li>`).join('')}</ol>`:''}</section>`;
  }
  function simulatePanel(){
    const items=info.history.filter(r=>api.stages[r.status]);
    if(!items.length || sampleOnly || p.has('embedded') || window!==parent)return;
    const labels={returning:'استلام شركة التوصيل','merchant-received':'وصول المرتجع للتاجر',refunded:'إثبات ردّ المال من شركة التوصيل'};
    tools.innerHTML='<b>محاكاة التوصيل فقط</b><p>كل ضغطة تحدّث حالة المرتجع في هذا التبويب.</p>'+items.map(r=>{
      const stage=api.stages[r.status];
      return `<button data-return-id="${r.id}" data-return-stage="${stage}" ${disabled()}>${labels[stage]}<small><bdi>${esc(r.id)}</bdi> · ${money(r.refund)}</small></button>`;
    }).join('');
    tools.hidden=false;
  }
  function legacyExample(state){
    if(explicit || info.history.length || !phases.includes(state))return;
    const r={id:'RET-DEMO',status:state,label:api.labels[state],lineId:line.lineId,qty:1,reason:'merchant-error',
      at:order.deliveredAt,unit:line.unit,refund:line.unit,events:[]};
    if(state==='refunded')r.events.push({status:state,amount:r.refund,lineId:r.lineId,ref:'REF-DEMO',at:r.at,returnId:r.id});
    sampleOnly=true;info={...info,eligible:false,requested:1,remaining:line.qty-1,history:[r],reason:''};
  }
  function render(){
    clearTimeout(expiryCheck);
    tools.hidden=true;tools.innerHTML='';sampleOnly=false;
    const state=p.get('state');
    order=null;line=null;info=null;plan=null;
    try {
      if(!retailOrders.eligible())return panel('guest');
      if(['error','loading','empty'].includes(state))return panel(state);
      order=load();
      if(!order)return panel('invalid');
      if(!order.deliveredAt || state==='not-eligible')return panel('unavailable');
      const available=order.lines.filter(l=>l.status==='confirmed'&&l.qty>0);
      if(!available.length)return panel('empty');
      const selected=p.has('line') || p.has('item');
      const matches=available.filter(l=>p.has('line')?l.lineId===p.get('line'):String(l.id)===p.get('item'));
      if(selected && matches.length!==1)return panel('invalid');
      line=matches[0];
      if(!explicit && !selected && ['expired','unavailable','form',...phases].includes(state))line=available[0];
      const base='طلب '+order.id+(order.example?' · مثال':'');
      const noticeBox=notice?`<div class="return-inline-alert" role="status">${esc(notice)}</div>`:'';
      const offlineBox=offline()?`<div class="return-inline-alert" role="status">دون اتصال. الإرسال متوقف.<button class="return-secondary" data-action="retry">إعادة المحاولة</button></div>`:'';
      if(!line){
        const cards=available.map(l=>{
          const s=api.summary(order,l.lineId);if(s.error)throw Error();
          return card(l,s,true);
        }).join('');
        app.innerHTML=hero('إرجاع قطعة',base+' · اختر الصنف من القطع التي استلمتها.')+
          `<main class="returns-main">${offlineBox}<section class="return-item-list">${cards}</section>
            <button class="return-secondary" data-action="back">تفاصيل الطلب</button></main>`;
        return;
      }
      info=api.summary(order,line.lineId);
      if(info.error)return panel('error');
      if(!explicit && ['expired','unavailable'].includes(state))info={...info,eligible:false,expired:state==='expired',
        reason:state==='expired'?'انتهت مهلة تقديم طلب جديد.':'هذا الصنف غير مؤهّل للإرجاع في المثال.'};
      legacyExample(state);
      const editing=info.eligible && (!info.history.length || again);
      const heading=editing?'إرجاع قطعة':info.history.length?'متابعة الإرجاع':'تفاصيل القطعة';
      const deadline=info.expired&&info.history.length?'انتهت مهلة الطلبات الجديدة':info.eligible?'التقديم حتى '+when(info.deadline):'';
      app.innerHTML=hero(heading,base+' · '+(line.product.cond==='used'?'مستعمل':'جديد'),deadline,info.expired?'expired':'good')+
        `<main class="returns-main">${offlineBox}${noticeBox}${card(line,info,false)}
          ${editing?editor():info.history.map(tracker).join('')}
          ${!editing&&info.eligible?`<button class="return-primary" data-action="again">إرجاع كمية أخرى · المتاح ${info.remaining}</button>`:''}
          ${!info.eligible&&info.reason&&!(info.expired&&info.history.length)?`<p class="return-inline-alert">${esc(info.reason)}</p>`:''}
          <div class="return-actions">
            <button class="return-secondary" data-action="back">العودة إلى تفاصيل الطلب ${ic('chev',15)}</button>
            <button class="r-warranty" data-action="warranty">${ic('shield',16)} شكوى كفالة أو عطل بعد التركيب</button>
          </div></main>`;
      if(info.eligible){
        const left=Date.parse(info.deadline)-Date.now()+1;
        if(left<2147483647)expiryCheck=setTimeout(repaint,Math.max(1,left));
      }
      refresh();simulatePanel();
    }catch{panel('error');}
  }
  function repaint(){
    render();app.scrollTop=0;
    const heading=app.querySelector('h1');
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
  }
  function count(value){
    const input=app.querySelector('[name=returnQty]');
    if(!input)return;
    qty=value.replace(/[٠-٩۰-۹]/g,c=>c.charCodeAt(0)&15);
    input.value=qty;refresh();
  }
  app.addEventListener('input',e=>{if(e.target.name==='returnQty')count(e.target.value);});
  app.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button || button.disabled)return;
    const {action,line:lineId,reason:choice}=button.dataset;
    if(choice){reason=choice;refresh();return;}
    if(lineId){location.assign(related('CUS-10-returns',{line:lineId}));return;}
    if(action==='back'){if(!SparyBell.backToInbox())location.assign(related('CUS-07-orders'));return;}
    if(action==='login')return authJourney.start('returns');
    if(action==='support'||action==='warranty'){feedback(action==='support'?'return':'warranty');return;}
    if(action==='retry'){
      const url=new URL(location.href);
      if(['error','offline'].includes(p.get('state'))){p.delete('state');url.searchParams.delete('state');history.replaceState(null,'',url);}
      if(new URLSearchParams(location.search).get('state')!=='offline' && navigator.onLine)notice='';
      repaint();return;
    }
    if(action==='less'||action==='more'){
      const n=Number(qty);
      count(String(Number.isSafeInteger(n)?Math.min(info.remaining,Math.max(1,n+(action==='less'?-1:1))):1));return;
    }
    if(action==='again'||action==='undo-again'){again=action==='again';qty='1';reason='';notice='';repaint();return;}
    if(action==='submit'){
      if(!plan?.ok || !info.eligible || offline())return;
      const result=api.request(order,line.lineId,plan);
      if(!result.ok){
        if(!api.summary(order,line.lineId).eligible)return repaint();
        const warning=app.querySelector('.r-warning');
        warning.hidden=false;warning.textContent=result.reason;warning.focus();refresh();return;
      }
      again=false;qty='1';reason='';notice='';repaint();
    }
  });
  tools.addEventListener('click',e=>{
    const button=e.target.closest('[data-return-stage]');
    if(!button || button.disabled || tools.hidden)return;
    const result=api.simulate(order,button.dataset.returnId,button.dataset.returnStage);
    notice=result.ok?'':result.reason;repaint();
  });
  document.addEventListener('spary:rolechange',()=>{notice='';qty='1';reason='';again=false;render();});
  for(const name of ['online','offline'])window.addEventListener(name,render);
  window.addEventListener('pageshow',e=>{if(e.persisted)render();});
  render();
})();
