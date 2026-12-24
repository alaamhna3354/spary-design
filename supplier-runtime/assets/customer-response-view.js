// Shared buyer presentation for the purchase snapshot and subsequent merchant replies.
window.buyerResponse = (function () {
  'use strict';
  const q=new URLSearchParams(location.search), api=window.retailResponse, flow=window.SparyShopping;
  const explicit=q.has('order') || q.has('ref');
  const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=n=>Number(n).toFixed(3);
  const money=n=>`<span class="rr-money"><bdi dir="ltr">${fmt(n)}</bdi> د.أ</span>`;
  const priceDiff=(from,to)=>{
    const delta=Math.round(to*1000)-Math.round(from*1000);
    return delta===0?'دون فرق':`${delta>0?'زيادة':'توفير'} ${money(Math.abs(delta)/1000)}`;
  };
  const stamp=at=>at?new Date(at).toLocaleString('ar-JO-u-nu-latn',{dateStyle:'medium',timeStyle:'short'}):'';
  const offline=()=>q.get('state')==='offline' || !navigator.onLine;
  const disabled=()=>offline()?'disabled':'';
  const note=()=>offline()?'<p class="rr-alert" role="status">دون اتصال · للقراءة فقط. نتحقق من المهلة عند عودة الاتصال.</p>':'';
  const deliveryExamples=['return-single','return-used','confirmed','sent','shipping','failed','refused','delivered','collected','part-cancelled','cancel-sync'];
  const examples=[...deliveryExamples,'default','pending','timeout','no-match','submitted','expired','cancelled','approval','outside-hours','reminder'];
  const state=q.get('state');
  function read(alternative=false) {
    if(!window.retailOrders.eligible())return {};
    const hasExample=q.has('example');
    const sampleId=q.get('order')==='1042';
    if(q.get('from')==='notification' && (hasExample?explicit:
       sampleId || q.getAll('order').length!==1 || q.getAll('ref').length!==1 || !q.get('ref')))return {};
    if(q.getAll('line').length>1 || q.getAll('example').length>1 ||
      (explicit && (!q.has('order') || (hasExample && !sampleId))) ||
      (hasExample && !examples.includes(q.get('example'))))return {};
    if(explicit && !sampleId)return {order:api.get(q.get('order'),q.get('ref'))};
    if(!hasExample && !explicit && !deliveryExamples.includes(state) && state!=='outside-hours' && !['submitted','expired','cancelled'].includes(state) && !q.has('reason')){
      const list=api.history();
      const order=alternative ? (list.find(o=>o.lines.some(l=>l.status==='choice')) || list[0]) : list[0];
      if(order || window.retailOrders.pending() || q.get('view')==='list')return {order};
    }
    const example=q.get('example') || (q.get('reason')==='expired'?'timeout':
      [...deliveryExamples,'submitted','expired','cancelled','outside-hours'].includes(state)?state:(alternative?'default':'pending'));
    const order=api.sample(example);
    if(q.has('ref') && order?.token!==q.get('ref'))return {};
    return {order,example};
  }
  function go(ctx,alternative=false,line) {
    const {order,example}=ctx;
    flow.go(alternative?'pages/CUS-08-alternative/index.html':'pages/CUS-07-orders/index.html',{
      order:order?.id,ref:order?.token,example,line,mode:'customer',role:'customer',
      scenario:q.get('scenario') || undefined,view:order?undefined:'list',
      state:state==='offline'?'offline':undefined
    });
  }
  const orderStatus={shipping:'قيد التوصيل',failed:'تعذّر التسليم',refused:'رفض الاستلام',delivered:'تمّ التسليم',collected:'تمّ التحصيل',choice:'بانتظار اختيارك',approval:'بانتظار موافقتك',confirmed:'مؤكّد',cancelled:'ملغى',pending:'بانتظار الردّ'};
  const lineStatus={choice:'تحتاج قرارك',proposed:'اقتراح من التاجر',confirmed:'وافق التاجر',removed:'حُذفت',pending:'بانتظار ردّ التاجر',cancelled:'ملغاة'};
  const duration=remaining=>{
    const sec=Math.max(0,Math.ceil(remaining));
    return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':');
  };
  const clock=(source,type)=>{
    const c=source.clock;
    if(!c)return '';
    const buyer=type!=='merchant', deadline=source.deadline || c.dueAt;
    const label=type==='choice'?'مهلة الاختيار':buyer?'مهلة الموافقة':'مهلة ردّ التاجر';
    return `<div class="rr-clock${buyer?' rr-clock--buyer':''}">
      <div><b>${c.reminder?'تذكير · ':''}${label}</b><bdi dir="ltr" data-clock="${safe(source.lineId??'')}">${duration(c.remaining)}</bdi></div>
      ${c.paused?'<small>متوقفة خارج الدوام أو في العطلة، وتُستأنف عند الفتح.</small>':
        buyer?`<small>${deadline?`حتى ${stamp(deadline)}. `:''}تُحسب باستمرار. إذا لم تردّ في المهلة يُلغى الطلب بالكامل.</small>`:
        '<small>تُحتسب خلال ساعات عمل المتجر فقط.</small>'}
      ${buyer && source.notifiedAt?`<small>وقت الإشعار · ${stamp(source.notifiedAt)}</small>`:''}
    </div>`;
  };
  const historyOf=line=>{
    const rows=(line.attempts||[]).filter(a=>a.reason);
    return rows.length?`<div class="rr-history">${rows.map(a=>`<div><b>${safe(a.name)}</b> · ${safe(a.reason)}<small>${stamp(a.at)}</small></div>`).join('')}</div>`:
      line.reason?`<div class="rr-history">${safe(line.reason)}</div>`:'';
  };
  const lineInfo=row=>{
    const p=row.product;
    const image=p.pic?`../../assets/${p.pic}`:p.n==='pads_f'?'../../assets/offer-placeholder.webp':img(nm(p.n).img,p.bg,p.id);
    return `<img src="${safe(image)}" alt=""><div><b>${safe(p.name)}</b>
      <small>${p.cond==='used'?'مستعملة':'جديدة'}${p.brand?` · <bdi>${safe(p.brand)}</bdi>`:''}</small>
      ${p.oem?`<small><bdi dir="ltr">${safe(p.oem)}</bdi></small>`:''}
      <small>${safe(p.cars).replace(/\d{4}[–-]\d{4}/g,'<bdi dir="ltr">$&</bdi>')}</small></div>`;
  };
  const rowAmount=row=>`<div class="receipt-row"><span><bdi dir="ltr">${row.qty} × ${fmt(row.unit)}</bdi> د.أ</span><b>${money(row.total)}</b></div>`;
  const decisions=(order,line)=>{
    if(order.status==='cancelled')return `<p>${safe(order.reason || 'أُلغي الطلب بالكامل.')}</p>`;
    if(order.status==='approval')return '<p>اكتملت الردود. راجع السعر والتوصيل قبل الموافقة على الطلب المعدّل.</p>';
    if(order.status==='confirmed')return '<p>اكتمل تأكيد الطلب.</p>';
    if(line?.status==='pending')return '<p>أُرسل الاختيار للتاجر. ينتظر الطلب ردّه، ولا يبدأ الشحن قبل اكتمال التأكيد.</p>';
    return '<p>تابع بقية الردود في تفاصيل طلبك.</p>';
  };
  function ask(app,order,kind,commit) {
    const removing=kind==='remove', reject=kind==='reject';
    const dialog=document.createElement('dialog');
    dialog.className='rr-dialog';
    dialog.setAttribute('aria-labelledby','rr-dialog-title');
    dialog.innerHTML=`<h2 id="rr-dialog-title">${removing?'حذف القطعة المتعذّرة؟':reject?'رفض التعديل وإلغاء الطلب؟':'إلغاء الطلب بالكامل؟'}</h2>
      <p>${removing?'ستبقى القطع الأخرى في الطلب، وتراجع الإجمالي بعد اكتمال الردود.':
        `سيُلغى الطلب رقم ${order.id} مع كل قطعه، حتى التي وافق تجّارها.`}</p>
      <button class="rr-button" data-action="cancel-back" autofocus>${removing?'رجوع':'الاحتفاظ بالطلب'}</button>
      <button class="rr-button rr-danger" data-action="confirm-${removing?'remove':'cancel'}" ${disabled()}>${removing?'حذف ومتابعة الباقي':'تأكيد إلغاء الطلب بالكامل'}</button>`;
    dialog.addEventListener('click',event=>{
      const action=event.target.closest('button')?.dataset.action;
      if(!action)return;
      dialog.close();
      if(action!=='cancel-back')commit(removing?'remove':'cancel');
    });
    dialog.addEventListener('close',()=>dialog.remove());
    app.append(dialog);
    dialog.showModal();
  }
  function simulate(order,callback){
    const area=document.getElementById('response-sim');
    if(!area)return;
    const merchant=order?.status==='pending' && order.lines.some(l=>l.status==='pending');
    const active=merchant || ['choice','approval'].includes(order?.status);
    area.hidden=!active;
    area.innerHTML=active?`<span>الوقت في المعاينة · ${merchant?'ردّ التاجر':order.status==='choice'?'اختيار بديل':'موافقة الزبون'}</span>
      ${(merchant?[['closing','إغلاق'],['holiday','عطلة'],['opening','استئناف']]:[]).concat([['reminder','التذكير'],['expire','انتهاء المهلة']]).map(([key,text])=>`<button data-simulate="${key}" ${disabled()}>${text}</button>`).join('')}`:'';
    area.onclick=event=>{
      const action=event.target.dataset.simulate;
      if(action && !offline())callback(action);
    };
  }
  const signature=o=>JSON.stringify(o,(k,v)=>k==='remaining'?undefined:v);
  function observe(app,current,render) {
    const refresh=()=>{
      const previous=current()?.order;
      app.querySelector('dialog')?.close();
      render();
      const next=current()?.order;
      if(previous && next?.status==='cancelled' && previous.status!=='cancelled'){
        app.scrollTop=0;
        app.querySelector('.receipt-heading h2,h1[tabindex]')?.focus({preventScroll:true});
      }
    };
    const tick=()=>{
      const ctx=current(),old=ctx?.order;
      if(!old || document.hidden || offline())return;
      try{
        const next=ctx.example?api.sample(ctx.example):api.get(old.id,old.token);
        if(signature(next)!==signature(old))return refresh();
        app.querySelectorAll('[data-clock]').forEach(el=>{
          const c=(el.dataset.clock?next.lines.find(l=>String(l.lineId)===el.dataset.clock):next)?.clock;
          if(c)el.textContent=duration(c.remaining);
        });
      }catch{refresh();}
    };
    for(const event of ['offline','online','storage'])window.addEventListener(event,refresh);
    window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
    window.addEventListener('focus',tick);
    document.addEventListener('visibilitychange',tick);
    document.addEventListener('spary:rolechange',refresh);
    setInterval(tick,1000);
  }
  return {api,flow,safe,money,priceDiff,stamp,offline,disabled,note,read,go,orderStatus,lineStatus,clock,historyOf,lineInfo,rowAmount,decisions,ask,simulate,observe};
})();
