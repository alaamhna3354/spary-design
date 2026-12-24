'use strict';

// Read the local preview ledgers without advancing an order or impersonating a seller.
// Only a matching receipt, never its display number, identifies a destination.
window.sparyNotifications=(()=>{
  const p=new URLSearchParams(location.search);
  const registry=window.SparyRoleContext;
  const owners=['customer','customer-merchant','customer-merchant-supplier','customer-supplier','customer-provider','customer-merchant-provider','customer-merchant-supplier-provider'];
  const selected=p.getAll('scenario').length===1?p.get('scenario'):'';
  const supplyScenario=['active','tiers','price','gift','missing','blocked','lost','validation'].includes(selected)?selected:'';
  const retailScenario=['active','price','missing','shipping','lost'].includes(selected)?selected:'';
  const demo=p.get('demo')==='1' && /\/SH-07-notifications\//.test(location.pathname);
  const valid=(person,role)=>owners.includes(person) && registry.resolve(person)===person && registry.has(person,role);
  const ns=()=>registry.namespace();
  const read=(key,fallback)=>JSON.parse(sessionStorage.getItem(key) || 'null')??fallback;
  const key=(person,role,what)=>['spary-notices',ns(),person,role,demo?'demo':'live',what].join(':');
  function checked(person,role) {
    if(!valid(person,role))throw Error('هذا الدور غير متاح لهذا الحساب.');
  }
  function mark(person,role,ids){
    checked(person,role);
    const k=key(person,role,'read');
    sessionStorage.setItem(k,JSON.stringify([...new Set([...read(k,[]),...ids])]));
  }
  function channels(person,role){
    checked(person,role);
    const prefs=read(key(person,role,'channels'),{});
    return {prefs:{push:true,browser:true,sms:true,orders:true,listings:true,offers:true,account:true,...prefs.saved,...prefs.draft},draft:!!prefs.draft};
  }
  function edit(person,role,prefs,save=false){
    checked(person,role);
    const k=key(person,role,'channels');
    sessionStorage.setItem(k,JSON.stringify(save?{saved:prefs}:{...read(k,{}),draft:prefs}));
  }
  const clock=t=>new Date(t).toLocaleTimeString('ar-JO-u-nu-latn',{hour:'2-digit',minute:'2-digit'}).replace(/\s+/g,'\u00a0');
  const display=t=>new Date(t).toDateString()===new Date().toDateString()?clock(t):
    new Date(t).toLocaleDateString('ar-JO-u-nu-latn',{day:'numeric',month:'short'});
  const route=(path,o,args={})=>({path,args:{order:o.id,ref:o.token,...args}});
  function retail(o,role,emit){
    const token=o.token;
    const r=read('spary-retail-response-v1:'+ns()+token,null) ||
      {token,status:'pending',lines:o.items.map((row,i)=>({...row,status:'pending',startedAt:o.createdAt,lineId:String(i+1)}))};
    if(r.token!==token || !Array.isArray(r.lines))return;
    const seller=role==='merchant', now=Date.now()+(r.offset||0);
    const dest=seller?route('MER-07-merchant-orders',o,{merchant:'nash'}):route('CUS-07-orders',o);
    const order='الطلب '+o.id;
    const add=(code,at,title,copy,extra={})=>emit({id:token+':'+code,token,group:'retail:'+o.id,
      at:typeof at==='number'?at:Date.parse(at),title,copy:order+' · '+copy,dest,...extra});
    const lines=r.lines.filter(l=>!seller || l.merchant==='nash');
    if(!lines.length)return;
    const end=l=>orderHours.retail(r,Date.parse(l.startedAt),15);
    const choices=r.lines.filter(l=>l.status==='choice'||l.status==='pending'&&now>=end(l));
    const deadline=l=>l.deadline?Date.parse(l.deadline):end(l)+3600000;
    const expired=r.status==='approval'?now>=Date.parse(r.deadline):choices.some(l=>now>=deadline(l));
    const cancelled=expired || r.status==='cancelled';
    if(!seller)add('receipt',o.createdAt,'استلمنا طلبك','تم إرساله إلى المتاجر للمراجعة.');
    if(cancelled){
      add('cancel',r.endedAt || r.deadline || Math.min(...choices.map(deadline)),'أُلغي الطلب',expired?'انتهت مهلة القرار دون ردّ.':r.reason||'تغيّرت حالة الطلب.');
    } else {
      for(const l of lines){
        if(l.status==='pending' && now<end(l) && seller){
          const start=Date.parse(l.startedAt);
          const remind=orderHours.retail(r,start,10);
          const pause=orderHours.opening(r,now)!==now;
          const copy=pause?'مهلة الردّ متوقفة خارج وقت العمل.':'راجع الكمية قبل '+clock(end(l))+'.';
          add('new:'+l.startedAt,start,'طلب جديد بانتظار ردّك',copy,{urgent:true,sound:true});
          if(now>=remind)add('reminder:'+l.startedAt,remind,'تذكير بالردّ على الطلب','مرّت 10 دقائق عمل. '+copy,{urgent:true,reminder:true});
        }
        if(!seller && choices.includes(l)){
          const when=Date.parse(l.notifiedAt)||end(l);
          const timeout=l.status==='pending'||l.attempts?.at(-1)?.status==='expired';
          const lineDest=route('CUS-07-orders',o,{line:l.lineId});
          const shop=l.name || o.groups.find(group=>group.tr===l.merchant)?.name;
          const label=[l.product?.name || 'قطعة',shop,'راجع خياراتك قبل '+clock(deadline(l))+'.'].filter(Boolean).join(' · ');
          add('choice:'+l.lineId+':'+when,when,timeout?'انتهت مهلة التاجر':'اعتذر التاجر عن قطعة',label,{urgent:true,dest:lineDest});
          const reminder=when+(deadline(l)-when)*.75;
          if(now>=reminder)add('remind:'+l.lineId+':'+when,reminder,'تذكير باختيار بديل',label,{urgent:true,reminder:true,dest:lineDest});
        }
        if(!seller && l.respondedAt && ['confirmed','proposed'].includes(l.status)){
          add('answer:'+l.merchant+':'+l.respondedAt,l.respondedAt,l.status==='proposed'?'اقترح التاجر كمية متاحة':'أكّد التاجر التوفّر',l.name||'تحديث على حصة المتجر.',{icon:'check'});
        }
      }
      if(!seller && r.status==='approval'){
        const when=Date.parse(r.notifiedAt),until=Date.parse(r.deadline),remind=when+(until-when)*.75;
        const copy='راجع التعديلات والإجمالي قبل '+clock(until)+'.';
        add('approval:'+when,when,'تعديل الطلب بانتظار قرارك',copy,{urgent:true});
        if(now>=remind)add('approval-reminder:'+when,remind,'تذكير بالموافقة على التعديل',copy,{urgent:true,reminder:true});
      }
    }
    const statuses={'cancel-units':'أُلغيت كمية من الطلب',sent:'أُرسل الطلب إلى شركة التوصيل',picked:'تسلّم المندوب الطلب',failed:'تعذّر التسليم',refused:'رُفض الاستلام',delivered:'تمّ التسليم',collected:'تمّ التحصيل'};
    for(const ev of r.events||[]){
      if(!Object.hasOwn(statuses,ev.kind) || (!seller && ev.kind==='collected'))continue;
      if(ev.kind==='cancel-units' && (cancelled || seller && !ev.rows?.some(row=>row.merchant==='nash')))continue;
      add('event:'+ev.ref,ev.at,statuses[ev.kind],ev.reason||'راجع تفاصيل الطلب.',{icon:ev.kind==='cancel-units'?'order':'truck'});
    }
    if(!seller && r.deliveredAt && !cancelled){
      const fb=read('spary-feedback-v1:'+ns()+'customer:'+o.owner+':'+token,{});
      if(lines.some(l=>l.qty>0 && !fb.ratings?.[l.merchant]))
        add('rate',r.deliveredAt,'كيف كانت تجربتك؟','يمكنك تقييم المتاجر بعد التسليم.',{icon:'user',dest:route('CUS-11-feedback',o)});
      for(const t of fb.tickets||[])if(t.status==='responded')
        add('reply:'+t.id,t.respondedAt,'ردّت الإدارة على شكواك','اطّلع على الردّ.',{type:'account',icon:'user',dest:route('CUS-11-feedback',o,{ticket:t.id,merchant:t.tr,...(t.lineId?{line:t.lineId}:{})})});
    }
    if(r.deliveredAt)for(const ret of read('spary-retail-returns-v1:'+ns()+token,[])){
      const line=lines.find(l=>l.lineId===ret.lineId);
      if(!line)continue;
      const ev=ret.events?.at(-1);
      if(!ev || ret.status==='refunded' && !(ev.ref && ev.returnId===ret.id && ev.lineId===ret.lineId && ev.amount===ret.refund && ret.events.some(e=>e.status==='merchant-received')))continue;
      add('return:'+ret.id+':'+ret.status,ev.at,ret.status==='refunded'?'أكّدت شركة التوصيل ردّ المبلغ':ret.label,line.product?.name||'تحديث على طلب الإرجاع.',
        {urgent:seller && ret.status==='approval',dest:seller?dest:route('CUS-10-returns',o,{line:ret.lineId})});
    }
  }
  function supply(o,role,emit){
    const receiving=role==='supplier';
    let status=o.status;
    if(receiving && (o.supplierId!=='wasla' || !o.lines.every(line=>/^wasla-\d+$/.test(line.listingId))))return;
    const dest=route(receiving?'SUP-04-supplier-orders':'MER-12-supplier-orders',o);
    const add=(code,at,title,copy,extra={})=>emit({id:o.token+':'+code,token:o.token,group:'supply:'+o.id,
      at:typeof at==='number'?at:Date.parse(at),title,copy:'طلب التوريد '+o.id+' · '+copy,dest,...extra});
    let at=o.endedAt;
    if(status==='pending' || status==='proposed'){
      const proposal=status==='proposed', minutes=proposal?o.proposal.minutes:60;
      const start=Date.parse(o.previewStart || (proposal?o.proposal.notifiedAt:o.createdAt));
      const end=orderHours.supply(start,minutes);
      const now=o.previewNow?Date.parse(o.previewNow):Date.now();
      if(now>=end){status=proposal?'cancelled':'expired';at=end;}
      else if(receiving!==proposal){
        const copy=orderHours.opening(null,now)!==now?'مهلة الردّ متوقفة خارج وقت العمل.':
          (proposal?'راجع الكميات والاستحقاق قبل ':'راجع طلب المتجر قبل ')+clock(end)+'.';
        add(status,start,proposal?'اقتراح المورّد بانتظار قرارك':'طلب توريد جديد',copy,{urgent:true,sound:receiving});
        if(o.remindedAt)add('reminder',o.remindedAt,'تذكير بمهلة الردّ',copy,{urgent:true,reminder:true});
        return;
      }
    }
    const label={accepted:'تأكّد طلب التوريد',declined:'اعتذر المورّد',expired:'انتهت مهلة المورّد',cancelled:'أُلغي طلب التوريد',
      delivering:'استلم المندوب طلب التوريد',delivered:'تمّ التسليم',completed:'اكتمل التسليم والتحصيل',proposed:'بانتظار قرار التاجر',pending:'بانتظار ردّ المورّد'};
    if(Object.hasOwn(label,status))add(status,at||o.collectedAt||o.deliveredAt||o.pickedUpAt||o.acceptedAt||o.proposal?.notifiedAt||o.createdAt,
      label[status],['expired','cancelled'].includes(status)?'راجع سبب إغلاق الطلب.':o.reason||o.name||'اطّلع على التفاصيل.');
  }

  // Explicit display samples never contribute to a real account badge.
  function examples(role,emit){
    const sample=(id,title,copy,opts={})=>emit({id:'demo:'+id,title,copy,at:0,time:'مثال',...opts});
    if(role==='customer'){
      sample('choice','اعتذر التاجر عن قطعة','الطلب 1042 · راجع خيارات البديل.',{urgent:true,dest:{path:'CUS-07-orders',args:{example:'default'}}});
      sample('ship','خرج طلبك للتوصيل','سلّم المتجر القطع لشركة التوصيل.',{icon:'truck',dest:{path:'CUS-07-orders',args:{example:'shipping'}}});
    }else if(role==='merchant'){
      sample('reminder','تذكير بالردّ على الطلب','مرّت 10 دقائق عمل على الطلب 1042.',{urgent:true,reminder:true,dest:{path:'MER-07-merchant-orders',args:{example:'reminder',merchant:'nash'}}});
      sample('new','طلب جديد بانتظار ردّك','الطلب 1042 · أكّد التوفّر خلال وقت العمل.',{urgent:true,sound:true,dest:{path:'MER-07-merchant-orders',args:{example:'reminder',merchant:'nash'}}});
    }else if(role==='supplier'){
      sample('supply','طلب توريد جديد','راجع الكميات المطلوبة من متجرك.',{urgent:true,sound:true});
      sample('plan','اشتراكك يقترب من الانتهاء','راجع تاريخ التجديد للمحافظة على ظهور الكتالوج.',{type:'account'});
    }else{
      sample('ending','اشتراك الظهور يقترب من الانتهاء','جدّد اشتراكك لاستمرار ظهور إعلاناتك في الدليل.',{type:'account',icon:'bell'});
      sample('hide','أوقفت الإدارة ظهور إعلان','راجع حالة الإعلان في مساحة خدماتك.',{type:'account',icon:'user'});
      sample('renewed','تجدّد اشتراك الظهور','يمكنك متابعة إعلاناتك من مساحة خدماتك.',{type:'account',icon:'check',seen:true});
    }
    sample('offer','عرض من الإدارة','اطّلع على تفاصيل العرض داخل التطبيق.',{type:'offers',icon:'tag',seen:true});
  }
  function provider(person,emit) {
    const plan=read('spary-provider-plan-v1:'+person+ns(),null);
    const messages={
      ending:['اشتراك الظهور ينتهي قريبًا','راجع التجديد لاستمرار ظهور إعلاناتك.'],
      grace:['انتهى الاشتراك وبدأت المهلة','يستمر ظهور إعلاناتك المنشورة حتى نهاية المهلة.'],
      expired:['انتهت مهلة الظهور','توقّف ظهور الإعلانات في الدليل. تبقى محفوظة حتى التجديد.'],
      renewed:['تجدّد اشتراك الظهور','عاد ظهور إعلاناتك المنشورة. يظل ما أخفيته يدويًا مخفيًا.']
    };
    for(const event of plan?.events || []){
      if(!event?.id || !Object.hasOwn(messages,event.kind))continue;
      const [title,copy]=messages[event.kind];
      emit({id:'provider:'+event.id,at:event.at,title,copy,type:'account',icon:event.kind==='renewed'?'check':'bell',
        dest:{path:'PRO-02-provider-space',args:{}}});
    }
  }
  function list(person,role){
    checked(person,role);
    const records=new Map(),refs=new Map();
    function emit(row){
      if(!Number.isFinite(row.at))return;
      records.set(row.id,{type:'orders',icon:'order',...row});
      if(!row.group)return;
      if(!refs.has(row.group))refs.set(row.group,new Set());
      refs.get(row.group).add(row.token);
    }
    if(demo)examples(role,emit);
    else {
      if(role==='provider')provider(person,emit);
      if(role==='customer' || role==='merchant'){
        const prefix=retailScenario==='active'?'retail-sample:':retailScenario?'retail-sample:'+retailScenario+':':'';
        for(const owner of role==='merchant'?owners:[person]){
          const ledger=read('spary-flow:'+owner+ns()+':'+prefix+'checkout',{orders:[]});
          for(const o of ledger.orders)if(o.owner===owner && o.token && o.id && !o.example && !o.unverified)retail(o,role,emit);
        }
      }
      if(role==='merchant' || role==='supplier'){
        const prefix=supplyScenario?'supply-sample:'+supplyScenario+':':'';
        for(const owner of role==='merchant'?[person]:owners.filter(k=>registry.has(k,'merchant'))){
          const rows=read('spary-flow:'+owner+ns()+':'+prefix+'supplyHistory',[]);
          for(const o of rows)if(o.buyerId===owner && o.token && o.id && !o.unverified)supply(o,role,emit);
        }
      }
      if(role==='customer'){
        const job=read('spary-account:export:'+person+ns(),null);
        if(job && Date.now()>=job.at+4000)emit({id:'export:'+job.at,at:job.at+4000,icon:'user',type:'account',
          title:job.result==='ready'?'نسخة بياناتك جاهزة':'تعذّر تجهيز نسخة بياناتك',copy:'راجع تصدير البيانات من حسابي.'});
      }
    }
    const seen=new Set(read(key(person,role,'read'),[]));
    const rows=[...records.values()].sort((a,b)=>Number(!!b.urgent)-Number(!!a.urgent) || b.at-a.at || Number(!!b.reminder)-Number(!!a.reminder));
    for(const row of rows){
      row.unread=!row.seen && !seen.has(row.id);
      row.time||=display(row.at);
      if(refs.get(row.group)?.size>1)row.copy+=' · مرجع '+row.token.slice(0,8).toUpperCase();
    }
    return rows;
  }
  function count(person,role){
    try{return list(person,role).filter(row=>row.unread).length;}catch{return null;}
  }
  function urgent(person,role){
    try{return list(person,role).some(row=>row.unread && row.urgent);}catch{return false;}
  }
  return Object.freeze({list,count,urgent,mark,channels,edit,demo});
})();
