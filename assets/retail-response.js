'use strict';

// Local review only. A response belongs to one receipt token, never to the
// display number. The checkout snapshot stays unchanged for later comparison.
window.retailResponse=(()=>{
  const flow=window.SparyShopping,p=new URLSearchParams(location.search);
  const minute=60000,merchantPeriod=15*minute,selectionPeriod=60*minute;
  const iso=t=>new Date(t).toISOString(),time=s=>Date.parse(s),fils=n=>Math.round(n*1000);
  const now=r=>Date.now()+(r.offset||0);
  // Cancellation is local and final before pickup. Carrier acknowledgements
  // report synchronisation only, and can never subtract units a second time.
  const deliveryExamples=['return-single','return-used','confirmed','part-cancelled','sent','shipping','failed','refused','delivered','collected','cancel-sync'];
  const labels={
    'cancel-units':'تسجيل إلغاء الكمية في سبيري','cancel-request':'طلب مزامنة الإلغاء',
    'sync-failed':'تعذّرت مزامنة الإلغاء','sync-success':'تأكيد مزامنة الإلغاء',
    sent:'أُرسلت بيانات الشحنة للناقل',picked:'استلم المندوب الطلب من المتاجر',
    failed:'تعذّر التسليم',refused:'رفض الزبون الاستلام',delivered:'سُلّم الطلب للزبون',collected:'تأكيد التحصيل'
  };
  function record(r,kind,details={}) {
    r.events ||= [];
    const ref=kind==='collected'?'PAY-':kind.startsWith('cancel')?'CAN-':'DLV-';
    const event={kind,label:labels[kind],at:iso(now(r)),ref:ref+crypto.randomUUID().slice(0,8).toUpperCase(),...details};
    r.events.push(event);
    return event;
  }
  const cancellable=r=>!r.pickedAt && ['pending','choice','approval','confirmed'].includes(r.status);
  const cancellableLine=(r,l)=>cancellable(r) && ['pending','confirmed'].includes(l.status) && l.qty>0;
  function cancellation(order,r,payload) {
    if (!cancellable(r)) return fail('لم يعد الإلغاء متاحًا لهذا الطلب.');
    const {all=false,lineId,qty}=payload;
    const active=r.lines.filter(l=>!['cancelled','removed'].includes(l.status) && l.qty>0);
    const targets=all===true?active:active.filter(l=>l.lineId===String(lineId));
    if (!targets.length || all!==true && (!cancellableLine(r,targets[0]) || !Number.isSafeInteger(qty) || qty<1 || qty>targets[0].qty))
      return fail('تحقّق من السطر والكمية المتبقية ثم حاول مجددًا.');
    const rows=targets.map(l=>{
      const units=all?l.qty:qty;
      return {id:l.id,lineId:l.lineId,merchant:l.merchant,name:l.name,product:l.product,unit:l.unit,qty:units,
        requested:l.qty,remaining:l.qty-units,total:fils(l.unit)*units/1000};
    });
    const after=bill(order,active.map(l=>{
      const row=rows.find(item=>item.lineId===l.lineId);
      return row?{...l,qty:row.remaining,total:fils(l.unit)*row.remaining/1000}:l;
    }));
    return {ok:true,rows,before:bill(order,r.lines),after,full:!after.items.length};
  }
  function previewCancel(shown,payload={}) {
    try {
      if (!buyer()) return fail('افتح الطلب من حساب الزبون.');
      const order=shown?.example?fixture(shown.example):retailOrders.get(shown?.id);
      if (!order || order.token!==shown.token) return fail('هذا الطلب غير متاح في حسابك.');
      const r=sync(order);
      if (shown.revision!==r.revision) return fail('تغيّرت حالة الطلب. راجعه مجددًا قبل الإلغاء.');
      return cancellation(order,r,payload);
    } catch (error) {return fail(error.message);}
  }
  function applyCancellation(r,plan) {
    for (const row of plan.rows) {
      const l=r.lines.find(line=>line.lineId===row.lineId);
      l.cancelledQty=(l.cancelledQty||0)+row.qty;
      l.qty=row.remaining;
      l.total=fils(l.unit)*l.qty/1000;
      if (!l.qty) l.status='cancelled';
    }
    const change=record(r,'cancel-units',{rows:plan.rows,before:plan.before.total,after:plan.after.total,
      reason:plan.full?'إلغاء آخر الكميات وإغلاق الطلب.':'إلغاء جزء من الكمية باختيار الزبون.'});
    if (plan.full) cancel(r,'ألغيت الطلب كاملًا.',now(r));
    if (r.deliveryStage==='sent') {
      const request=record(r,'cancel-request',{changeRef:change.ref});
      const last=r.pendingCancellation;
      r.pendingCancellation={...plan,at:request.at,ref:request.ref,failed:!!last?.failed,
        before:last?.before || plan.before,refs:[...(last?.refs||[]),request.ref]};
    }
  }
  function delivery(r,kind) {
    if (kind==='sync-success' || kind==='sync-failed') {
      if (!r.pendingCancellation) return false;
      const success=kind==='sync-success';
      record(r,kind,{changeRef:r.pendingCancellation.ref,reason:success?'ورد إثبات المزامنة في المحاكاة.':'لم يصل تأكيد الناقل. المزامنة قيد المتابعة.'});
      if (success) r.pendingCancellation=null;
      else r.pendingCancellation.failed=true;
      return true;
    }
    if (r.pendingCancellation || r.status==='cancelled')return false;
    const allowed={waiting:['sent'],sent:['picked'],picked:['failed','refused','delivered'],delivered:['collected']};
    const stage=r.deliveryStage || 'waiting';
    if (stage==='waiting' && r.status!=='confirmed' || !allowed[stage]?.includes(kind))return false;
    const event=record(r,kind);
    r.deliveryStage=kind;r[kind+'At']=event.at;
    if (kind!=='sent') r.status=kind==='picked'?'shipping':kind;
    if (kind==='collected') r.collectionRef=event.ref;
    return true;
  }
  let adminRevoked=false;
  function adminAllowed() {
    return !adminRevoked && !!document.getElementById('admin-orders-app') && p.get('persona')==='admin' && p.get('from')!=='root-review' &&
      !['permission','denied','unauthorized','guest','blocked','locked'].includes(p.get('state')) &&
      ['state','order','ref','from'].every(k=>p.getAll(k).length<=1) &&
      ['persona','role','mode','as'].every(k=>!p.has(k) || p.getAll(k).length===1 && p.get(k)==='admin');
  }
  function syncRows() {
    if (!adminAllowed()) return [];
    const rows=[];
    for (const owner of owners) {
      const receipts=JSON.parse(sessionStorage.getItem('spary-flow:'+owner+(window.SparyRoleContext?.namespace()||'')+':checkout'))?.orders || [];
      for (const receipt of receipts) {
        if (receipt.owner!==owner || receipt.unverified) continue;
        const r=read(receipt.token);
        if (!r || r.token!==receipt.token || !r.events?.some(e=>e.kind==='cancel-request'))continue;
        rows.push({id:receipt.id,token:receipt.token,revision:r.revision,pending:!!r.pendingCancellation,failed:!!r.pendingCancellation?.failed,
          merchant:[...new Set(r.lines.map(l=>l.name))].join(' · '),
          events:r.events.map(({kind,label,reason,at,ref,changeRef})=>({kind,label,reason,at,ref,changeRef}))});
      }
    }
    return rows;
  }
  function adminSync(entry,action) {
    try {
      if (!adminAllowed() || offline() || !['sync-success','sync-failed'].includes(action)) return fail('تعذّرت المتابعة.');
      const row=syncRows().find(o=>o.id===entry?.id && o.token===entry.token && o.revision===entry.revision);
      if (!row?.pending) return fail('تغيّرت حالة المزامنة. راجع السجل أولًا.');
      const r=read(row.token);
      if (!delivery(r,action)) return fail('هذه المحاولة غير متاحة.');
      commit(r);return {ok:true};
    } catch {return fail('تعذّر حفظ نتيجة المحاولة. بقيت الحالة السابقة.');}
  }
  const examples=[...deliveryExamples,'default','pending','submitted','timeout','approval','expired','cancelled','no-match','reminder','outside-hours'];
  const owners=['customer','customer-merchant','customer-merchant-supplier','customer-supplier','customer-provider','customer-merchant-provider','customer-merchant-supplier-provider'];
  const merchantRoles=['customer-merchant','customer-merchant-supplier','customer-merchant-provider','customer-merchant-supplier-provider'];
  const key='spary-retail-response-v1:'+(window.SparyRoleContext?.namespace()||'');
  const fail=reason=>({ok:false,reason});
  const offline=()=>!navigator.onLine || p.get('state')==='offline';
  let actor='nash',revoked=false;
  const buyer=()=>window.retailOrders?.eligible() && !['merchant-orders','merchant-space'].includes(p.get('screen'));
  function merchant() {
    if (revoked || typeof S==='undefined' || !['merchant-orders','home'].includes(S.page) || !S.store || S.mode!=='store') return null;
    if (['role','mode','account','persona','merchant','as','state','example'].some(k=>p.getAll(k).length>1) ||
      p.has('persona') && !merchantRoles.includes(p.get('persona')) || p.get('from')==='root-review' && !p.has('persona') ||
      p.has('merchant') && p.get('merchant')!=='nash' ||
      p.has('mode') && p.get('mode')!=='merchant' && !(p.get('mode')==='customer' && p.get('from')==='root-review' && merchantRoles.includes(p.get('persona'))) ||
      ['permission','unauthorized','guest','denied','pending','locked','blocked','invalid'].includes(p.get('state')) ||
      ['role','as'].some(k=>p.has(k) && p.get(k)!=='merchant') ||
      p.has('account') && !['dual','merchant','multi'].includes(p.get('account'))) return null;
    return S.page==='merchant-orders'?actor:'nash';
  }
  document.addEventListener('spary:rolechange',event=>{
    const {role,capabilities}=event.detail||{};
    if (role!=='admin') adminRevoked=true;
    if (!merchantRoles.includes(role) || !capabilities?.includes('merchant') || p.has('persona') && role!==p.get('persona')) {
      revoked=true;actor='nash';
    }
  });
  function read(name) {
    try { return JSON.parse(sessionStorage.getItem(key+name)); }
    catch { throw Error('تعذّر فتح سجل الطلب. حاول مجددًا.'); }
  }
  function write(name,data) {
    try { sessionStorage.setItem(key+name,JSON.stringify(data)); }
    catch { throw Error('تعذّر حفظ القرار. تحقّق من مساحة التبويب ثم أعد المحاولة.'); }
  }
  function duration() {
    const minutes=read('duration');
    return Number.isInteger(minutes) && minutes>0 && minutes<=1440?minutes:60;
  }
  const {shift,opening}=orderHours;
  const due=(record,start)=>orderHours.retail(record,start,merchantPeriod/minute);
  function clock(r,start,end,working=false) {
    const t=now(r);
    let amount=end-t;
    if (working) {
      let cursor=opening(r,Math.max(start,t));
      amount=0;
      while (cursor<end && amount<merchantPeriod) {
        amount+=Math.min(end,shift(cursor,22))-cursor;
        cursor=opening(r,shift(cursor,22));
      }
    }
    const remaining=Math.max(0,Math.ceil(amount/1000));
    return {remaining,dueAt:iso(end),paused:working && opening(r,t)!==t,
      reminder:remaining>0 && amount<=(working?5*minute:(end-start)/4)};
  }
  function row(product,qty,unit=product.offer?.price ?? product.price) {
    return {id:product.id,product:{...product,name:nm(product.n).name},merchant:product.tr,
      name:TR[product.tr].name,qty,unit,total:fils(unit)*qty/1000};
  }
  function bill(order,lines) {
    const groups=[];
    for (const l of lines) {
      if (['removed','cancelled'].includes(l.status) || !l.qty) continue;
      let group=groups.find(g=>g.tr===l.merchant);
      if (!group) {
        group={tr:l.merchant,name:l.name,items:[]};
        groups.push(group);
      }
      group.items.push({...row(l.product,l.qty,l.unit),lineId:l.lineId,status:l.status});
    }
    for (const g of groups) {
      const base=order.groups?.find(b=>b.tr===g.tr);
      const rule=base || order.deliveryRules?.[g.tr] || {enabled:Number.isFinite(TR[g.tr].free),threshold:TR[g.tr].free};
      const subtotal=g.items.reduce((sum,l)=>sum+fils(l.total),0)/1000;
      Object.assign(g,retailDelivery.quote(g.tr,subtotal,base?.fee ?? 2.750,{enabled:rule.enabled,threshold:rule.threshold}));
      g.status=['choice','pending','proposed'].find(s=>g.items.some(l=>l.status===s)) || 'confirmed';
    }
    const sum=field=>groups.reduce((s,g)=>s+fils(g[field]),0);
    return {groups,items:groups.flatMap(g=>g.items),subtotal:sum('subtotal')/1000,delivery:sum('customer')/1000,
      total:(sum('subtotal')+sum('customer'))/1000};
  }
  function alternatives(order,line,lines) {
    const source=line.original.product;
    // A shop is excluded for the whole order, including earlier and inactive parts.
    const excluded=new Set(order.items.map(item=>item.merchant));
    for (const current of lines) {
      excluded.add(current.merchant);
      for (const attempt of current.attempts) excluded.add(attempt.tr);
    }
    return retailCatalog.list().filter(x=>x.g && x.g===source.g && x.n===source.n && x.mk===source.mk &&
      x.md===source.md && x.cars===source.cars && x.cond===source.cond && !excluded.has(x.tr) &&
      (!source.oem || !x.oem || source.oem===x.oem) && (x.cond!=='used' || !order.items.some(i=>i.id===x.id)))
      .map(x=>{
        const sample=order.example && x.id===3;
        const item=row(sample?{...x,price:12.501,offer:null}:x,line.qty);
        // Requote the remaining order with this shop's delivery threshold.
        const projected=bill(order,lines.map(l=>l.lineId===line.lineId?item:l));
        return {...item,delivery:projected.delivery,projectedTotal:projected.total,
          delta:(fils(item.total)-fils(line.total))/1000,unitDelta:(fils(item.unit)-fils(line.unit))/1000};
      }).sort((a,b)=>fils(a.projectedTotal)-fils(b.projectedTotal) || fils(a.total)-fils(b.total) ||
        (a.merchant<b.merchant?-1:a.merchant>b.merchant?1:0)).slice(0,10);
  }
  function initial(order) {
    return {token:order.token,status:'pending',revision:0,lines:order.items.map((item,index)=>{
      const original={...item,name:TR[item.merchant].name};
      return {...original,original,lineId:String(index+1),requested:item.qty,attempts:[],status:'pending',startedAt:order.createdAt};
    })};
  }
  function decline(l,reason,at,status='declined') {
    l.attempts.push({tr:l.merchant,name:l.name,status,reason,at:iso(at),item:row(l.product,l.qty,l.unit)});
    Object.assign(l,{reason,status:'choice',notifiedAt:iso(at),deadline:iso(at+selectionPeriod)});
  }
  function choose(l,item,at) {
    Object.assign(l,row(item.product,item.qty,item.unit),{requested:item.qty,status:'pending',startedAt:iso(at),
      selectedAt:iso(at),deadline:null,reason:'',delta:item.delta,notifiedAt:null,respondedAt:null});
  }
  function cancel(r,reason,at) {
    Object.assign(r,{status:'cancelled',reason,endedAt:iso(at)});
  }
  function advance(r) {
    if (!['pending','choice','approval'].includes(r.status)) return;
    const t=now(r);
    for (const l of r.lines) {
      if (l.status!=='pending') continue;
      const end=due(r,time(l.startedAt));
      if (t>=end) decline(l,'انتهت مهلة ردّ التاجر.',end,'expired');
    }
    const choices=r.lines.filter(l=>l.status==='choice');
    if (choices.length) {
      const end=Math.min(...choices.map(l=>time(l.deadline)));
      if (t>=end) return cancel(r,'انتهت مهلة اختيار البديل دون ردّ.',end);
      r.status='choice';return;
    }
    if (r.lines.some(l=>l.status==='pending')) {r.status='pending';return;}
    if (!r.lines.some(l=>l.attempts.length || l.status==='proposed')) {
      r.status='confirmed';r.confirmedAt=iso(t);return;
    }
    if (r.status!=='approval') {
      r.status='approval';r.notifiedAt=iso(t);r.deadline=iso(t+duration()*minute);
    }
    if (t>=time(r.deadline)) cancel(r,'انتهت مهلة الموافقة على الإجمالي المحدّث دون ردّ.',time(r.deadline));
  }
  function materialize(order,r) {
    const lines=r.lines.map(line=>{
      const l={...line,clock:null,candidates:[],canCancel:cancellableLine(r,line),cancelledQty:line.cancelledQty||0};
      if (r.status==='cancelled') {l.status='cancelled';return l;}
      if (l.status==='pending') {
        const start=time(l.startedAt);
        l.clock=clock(r,start,due(r,start),true);
      } else if (l.status==='choice') {
        l.clock=clock(r,time(l.notifiedAt),time(l.deadline));
        l.candidates=alternatives(order,l,r.lines);
      }
      return l;
    });
    const updated=bill(order,r.lines);
    const groups=order.groups.map(g=>({...g,status:r.status==='cancelled'?'cancelled':
      updated.groups.find(group=>group.tr===g.tr)?.status || 'removed'}));
    return {...order,...r,groups,lines,updated,events:r.events||[],deliveryStage:r.deliveryStage||'waiting',
      canCancel:cancellable(r),customerCanRate:!!r.deliveredAt,merchantCanRate:!!(r.deliveredAt||r.refusedAt),
      clock:r.status==='approval'?clock(r,time(r.notifiedAt),time(r.deadline)):null};
  }
  function commit(r) { r.revision++;write(r.token,r); }
  function sync(order) {
    const r=read(order.token) || initial(order);
    if (r.token!==order.token) throw Error('مرجع الطلب غير صحيح.');
    const before=JSON.stringify(r);
    advance(r);
    if (before!==JSON.stringify(r)) commit(r);
    return r;
  }
  function fixture(example) {
    if (!examples.includes(example)) return null;
    const saved=read('example-'+example);
    if (saved) return saved;
    const t=Date.now(), order={id:1042,token:crypto.randomUUID(),example,createdAt:iso(t),owner:'customer',
      address:{label:'البيت',area:'ماركا',governorate:'عمّان',details:'عنوان توضيحي'},currency:'JOD'};
    if (example==='delivered') order.customer={name:'نور Example'};
    const product=id=>L.find(x=>x.id===id);
    // Only new alternative examples use a separate second shop and a sample free-delivery rule.
    const compare=['default','timeout'].includes(example);
    if (compare) order.deliveryRules={saleem:{enabled:true,threshold:13.5}};
    // Standalone receipts for reviewing return rules, separate from the live catalog.
    if (example==='return-single') order.groups=[{tr:'nash',fee:3,enabled:true,threshold:100}];
    const items=example==='return-single'?[row({...product(9),price:50,offer:null},1)]:
      example==='return-used'?[row({...product(6),offer:null},1)]:deliveryExamples.includes(example)
      ? [row({...product(1),offer:null},5),row({...product(2),offer:null},1),row({...product(13),offer:null},1)]
      : [example==='no-match'?row(product(14),1):row({...product(1),price:12.5,offer:null},1),
      compare?row(product(5),1):row({...product(13),offer:null},2)];
    Object.assign(order,bill(order,items));
    order.groups.forEach(g=>g.status='pending');
    const r=initial(order),l=r.lines[0];
    if (deliveryExamples.includes(example)) {
      for (const line of r.lines) {line.status='confirmed';line.respondedAt=iso(t);}
      advance(r);
      if (example==='part-cancelled') applyCancellation(r,cancellation(order,r,{lineId:'2',qty:1}));
      if (!['confirmed','part-cancelled'].includes(example)) delivery(r,'sent');
      if (example==='cancel-sync') {
        applyCancellation(r,cancellation(order,r,{lineId:'1',qty:2}));
        delivery(r,'sync-failed');
      } else if (['return-used','return-single'].includes(example)) {
        delivery(r,'picked');
        delivery(r,'delivered');
      } else if (['shipping','delivered','refused','failed','collected'].includes(example)) {
        delivery(r,'picked');
        if (example!=='shipping') delivery(r,example==='collected'?'delivered':example);
        if (example==='collected') delivery(r,'collected');
      }
    } else if (!['pending','reminder','outside-hours'].includes(example)) {
      r.lines[1].status='confirmed';
      decline(l,example==='timeout'?'انتهت مهلة ردّ التاجر.':'القطعة غير متوفّرة.',t,example==='timeout'?'expired':'declined');
      if (example==='submitted' || example==='approval') {
        const [candidate]=alternatives(order,l,r.lines);
        if (candidate) {
          choose(l,candidate,t);
          if (example==='approval') l.status='confirmed';
        }
      }
      if (example==='expired') r.offset=selectionPeriod;
      if (example==='cancelled') cancel(r,'ألغيت الطلب كاملًا.',t);
    } else if (example==='outside-hours') simulateClock(r,'closing');
    else if (example==='reminder') simulateClock(r,'reminder');
    advance(r);commit(r);write('example-'+example,order);
    return order;
  }
  function history() {
    if (!buyer()) return [];
    return retailOrders.history().map(o=>materialize(o,sync(o)));
  }
  function get(id,ref) {
    if (!buyer()) return null;
    const order=retailOrders.get(id);
    return order && (ref==null || order.token===ref)?materialize(order,sync(order)):null;
  }
  function sample(example='default') {
    if (!buyer()) return null;
    const order=fixture(example);
    return order?materialize(order,sync(order)):null;
  }
  function simulateClock(r,action,merchantId) {
    const t=now(r),pending=r.lines.filter(l=>l.status==='pending' && (!merchantId||l.merchant===merchantId));
    if (!merchantId && ['choice','approval'].includes(r.status)) {
      const targets=r.status==='choice'?r.lines.filter(l=>l.status==='choice'):[r];
      const end=Math.min(...targets.map(l=>time(l.deadline)));
      const target=targets.find(l=>time(l.deadline)===end);
      if (!['reminder','expire'].includes(action)) return false;
      const to=action==='expire'?end:end-(end-time(target.notifiedAt))/4;
      r.offset=Math.max(t,to)-Date.now();
      return true;
    }
    if (!pending.length) return false;
    let point=shift(t,22),started=point-5*minute;
    if (action==='expire') {
      r.offset=Math.min(...pending.map(l=>due(r,time(l.startedAt))))-Date.now();
      return true;
    } else if (action==='holiday') {
      point=shift(t,8,1);
      r.holidays=[shift(point,0)];
    } else if (action==='opening') {
      r.offset=opening(r,t)-Date.now();
      return true;
    } else if (action==='reminder') {
      point=t>=shift(t,22)?shift(t,12,1):Math.max(t,shift(t,12));
      started=point-10*minute;
    } else if (action!=='closing') return false;
    // Rebase the whole open example when entering a clock scenario. Otherwise
    // a move to 22:00 could accidentally time out a different waiting shop.
    for (const l of r.lines) {
      if (l.status==='pending') l.startedAt=iso(started);
      if (l.status==='choice') {
        l.notifiedAt=iso(time(l.notifiedAt)+point-t);
        l.deadline=iso(time(l.deadline)+point-t);
      }
    }
    r.offset=point-Date.now();return true;
  }
  function act(shown,action,payload={}) {
    try {
      if (offline()) return fail('لا يوجد اتصال. لم نحفظ القرار.');
      if (!buyer()) return fail('افتح الطلب من حساب الزبون.');
      const order=shown?.example?fixture(shown.example):retailOrders.get(shown?.id);
      if (!order || order.token!==shown.token) return fail('هذا الطلب غير متاح في حسابك.');
      const r=sync(order),t=now(r);
      const stale=()=>({...fail('تغيّرت حالة الطلب أو انتهت المهلة. راجع آخر تحديث.'),order:materialize(order,r)});
      if (r.revision!==shown.revision) return stale();
      if (action==='cancel-units') {
        const plan=cancellation(order,r,payload);
        if (!plan.ok) return plan;
        applyCancellation(r,plan);
        advance(r);commit(r);
        return {ok:true,order:materialize(order,r),pending:!!r.pendingCancellation};
      }
      if (action==='simulate' && Object.hasOwn(labels,payload.action)) {
        if (!delivery(r,payload.action)) return stale();
        commit(r);return {ok:true,order:materialize(order,r)};
      }
      if (!['pending','choice','approval'].includes(r.status)) return stale();
      if (action==='simulate') {
        if (!simulateClock(r,payload.action)) return stale();
      } else if (action==='cancel' && ['choice','approval'].includes(r.status)) {
        cancel(r,'ألغيت الطلب كاملًا.',t);
      } else if (action==='approve' && r.status==='approval') {
        for (const l of r.lines) if (l.status==='proposed') l.status='confirmed';
        r.status='confirmed';r.confirmedAt=iso(t);
      } else if (r.status==='choice') {
        const l=r.lines.find(line=>line.lineId===String(payload.lineId) && line.status==='choice');
        if (!l) return stale();
        const choices=alternatives(order,l,r.lines);
        if (action==='choose') {
          const item=choices.find(c=>c.id===Number(payload.id));
          const previous=shown.lines.find(line=>line.lineId===l.lineId)?.candidates?.find(c=>c.id===Number(payload.id));
          if (!item || !previous || item.unit!==previous.unit || item.merchant!==previous.merchant ||
              item.projectedTotal!==previous.projectedTotal || item.delivery!==previous.delivery ||
              JSON.stringify(item.product.offer)!==JSON.stringify(previous.product.offer))
            return {...fail('تغيّر عرض البديل. راجع الخيارات والأسعار مجددًا.'),order:materialize(order,r)};
          choose(l,item,t);
        } else if (action==='remove' && !choices.length && r.lines.some(row=>row!==l && !['choice','removed'].includes(row.status))) {
          l.status='removed';l.removedAt=iso(t);
        } else return stale();
      } else return stale();
      advance(r);commit(r);
      return {ok:true,order:materialize(order,r)};
    } catch(error) {return fail(error.message);}
  }

  // Only a merchant surface may project a receipt. Each row is rebuilt from
  // the merchant's own lines; no address, phone, account or other shop lines.
  function incoming() {
    if (!merchant()) return [];
    const notice=p.get('from')==='notification';
    if(notice && (p.get('merchant')!=='nash' || p.getAll('merchant').length!==1 ||
      (p.has('example')?p.get('example')!=='reminder' || p.has('ref') || p.has('order'):
      p.getAll('ref').length!==1 || p.getAll('order').length!==1 || p.has('state'))))return [];
    if (p.has('example')) {
      const sample=fixture(p.get('example'));
      if (!sample || p.has('order') && String(sample.id)!==p.get('order') || p.has('ref') && p.get('ref')!==sample.token)return [];
      return [sample];
    }
    if (p.get('state')==='reminder') return [fixture('reminder')];
    if (p.get('state')==='outside-hours') return [fixture('outside-hours')];
    const records=[];
    const scenario=p.get('scenario');
    const prefix=scenario==='active'?'retail-sample:':['lost','price','missing','shipping'].includes(scenario)?'retail-sample:'+scenario+':':'';
    for (const owner of owners) {
      const data=JSON.parse(sessionStorage.getItem('spary-flow:'+owner+(window.SparyRoleContext?.namespace()||'')+':'+prefix+'checkout'));
      if (!data) continue;
      if (!Array.isArray(data.orders)) throw Error('تعذّر جلب الطلبات.');
      records.push(...data.orders.filter(o=>o.owner===owner && o.token && !o.unverified));
    }
    const legacy={delivered:'delivered',refused:'refused','customer-rating':'delivered','customer-rated':'delivered'};
    const orders=records.length||notice?records:[fixture(legacy[p.get('state')] || 'pending')].filter(Boolean);
    if (p.has('ref') || p.has('order')) return orders.filter(o=>o.token===p.get('ref') && String(o.id)===p.get('order'));
    return orders;
  }
  const englishLabel=()=>p.get('lang')==='en' || (!p.has('lang') && document.documentElement.lang==='en');
  function customerField(value) {
    const text=typeof value==='string'?value.trim():'';
    return text==='—'?'':text;
  }
  const customerName=value=>customerField(value) || (englishLabel()?'Customer':'زبون');
  function customerLabel(part) {
    const english=englishLabel(),area=customerField(part.area);
    return `<span class="merchant-customer-label" dir="${english?'ltr':'rtl'}" lang="${english?'en':'ar'}"><bdi dir="auto">${esc(customerName(part.who))}</bdi>${area?' · <bdi dir="auto">'+esc(area)+'</bdi>':''}</span>`;
  }
  function project(order,r,tr) {
    const result=[];
    const name=TR[tr].name,meta={id:order.id,token:order.token,tr,name,revision:r.revision,example:order.example,confirmed:r.status==='confirmed',
      cancelled:r.status==='cancelled',
      who:customerName(order.customer?.name),area:customerField(order.customer?.area ?? order.address?.area),createdAt:order.createdAt};
    for (const l of r.lines) {
      const past=l.attempts.find(a=>a.tr===tr);
      const own=l.merchant===tr && !['choice','removed'].includes(l.status);
      if (!past && !own) continue;
      const item=past?.item || row(l.product,l.qty,l.unit);
      const proposed=r.lines.some(item=>item.merchant===tr && item.status==='proposed' && item.respondedAt===l.respondedAt);
      const state=past?(past.status==='expired'?'late':'sorry'):r.status==='cancelled' || l.status==='cancelled'?'cancelled':
        l.status==='pending'?'wait':proposed?'proposed':'done';
      const batch=state==='wait'?l.startedAt:'';
      let part=result.find(a=>a.state===state && a.batch===batch);
      if (!part) {
        part={...meta,state,batch,merchantCanRate:state==='done' && !!(r.deliveredAt || r.refusedAt),
          deliveryStage:state==='done'?(r.deliveryStage || 'waiting'):null,items:[],clock:state==='wait'?clock(r,time(batch),due(r,time(batch)),true):null,
          reason:past?.reason || (state==='cancelled'?r.reason:l.proposalReason),at:past?.at || l.respondedAt};
        result.push(part);
      }
      part.items.push({...item,lineId:l.lineId,requested:past?item.qty:l.requested,cancelledQty:past?0:l.cancelledQty||0});
    }
    // Only shipment changes awaiting the same carrier acknowledgement concern this shop.
    const pending=r.pendingCancellation;
    const refs=new Set(pending?.refs || (pending?[pending.ref]:[]));
    const changes=new Set((r.events||[]).filter(e=>e.kind==='cancel-request' && refs.has(e.ref)).map(e=>e.changeRef));
    const affected=new Set((r.events||[]).filter(e=>e.kind==='cancel-units' && changes.has(e.ref))
      .flatMap(e=>e.rows).filter(row=>row.merchant===tr).map(row=>row.lineId));
    for (const g of result) {
      g.syncPending=g.items.some(i=>i.cancelledQty && affected.has(i.lineId));
      g.key=g.token+'-'+g.items[0].lineId;
      g.subtotal=g.items.reduce((sum,i)=>sum+fils(i.total),0)/1000;
      const existing=order.groups.find(group=>group.tr===tr) || order.deliveryRules?.[tr] || {enabled:Number.isFinite(TR[tr].free),threshold:TR[tr].free};
      g.shipping=retailDelivery.quote(tr,g.subtotal,existing.fee,{enabled:existing.enabled,threshold:existing.threshold});
      g.otherSubtotal=result.filter(other=>other!==g && ['done','proposed'].includes(other.state)).reduce((s,group)=>s+group.items.reduce((sum,i)=>sum+fils(i.total),0),0)/1000;
    }
    return result;
  }
  function queue() {
    const tr=merchant();
    if (!tr) return [];
    const rows=incoming().flatMap(o=>project(o,sync(o),tr));
    for (const row of rows) {
      if (rows.some(other=>other.id===row.id && other.token!==row.token)) row.reference=row.token.slice(0,8).toUpperCase();
    }
    return rows.sort((a,b)=>
      (a.clock?time(a.clock.dueAt):Infinity)-(b.clock?time(b.clock.dueAt):Infinity) || time(b.createdAt)-time(a.createdAt));
  }
  function proposal(part,qty) {
    const values=part.items.map(l=>qty[l.lineId]);
    if (values.some((n,i)=>!Number.isSafeInteger(n) || n<0 || n>part.items[i].qty))
      return fail('أدخل عددًا صحيحًا من صفر إلى الكمية المطلوبة لكل قطعة.');
    if (values.every(n=>n===0)) return fail('لا توجد قطع متاحة. استخدم الاعتذار عن حصتك مع ذكر السبب.');
    if (values.every((n,i)=>n===part.items[i].qty)) return fail('الكميات كاملة. استخدم تأكيد التوفّر.');
    const subtotal=part.items.reduce((s,item,i)=>s+fils(item.unit)*values[i],0)/1000;
    const quote=n=>retailDelivery.quote(part.tr,n+part.otherSubtotal,part.shipping.fee,part.shipping);
    return {ok:true,subtotal,shipping:quote(subtotal),before:quote(part.subtotal)};
  }
  function respond(shown,action,payload={}) {
    try {
      const tr=merchant();
      if (!tr || tr!==shown?.tr) return fail('هذه الحصة غير متاحة لمتجرك.');
      if (offline()) return fail('لا يوجد اتصال. لم نحفظ الردّ.');
      const order=incoming().find(o=>o.token===shown.token && o.id===shown.id);
      if (!order) return fail('الطلب غير متاح لهذا المتجر.');
      const r=sync(order),t=now(r);
      const part=project(order,r,tr).find(g=>g.key===shown.key && g.state==='wait');
      if (!part || action!=='simulate' && JSON.stringify(part.items)!==JSON.stringify(shown.items)) return fail('تغيّرت حالة الطلب أو انتهت مهلة الردّ. لم نرسل قرارًا جديدًا.');
      if (action==='simulate') {
        if (!simulateClock(r,payload.action,tr)) return fail('تعذّرت محاكاة الوقت.');
      } else {
        if (!['accept','decline','propose'].includes(action)) return fail('اختر ردًّا صالحًا.');
        const reason=String(payload.reason || '').trim().slice(0,180);
        if (action==='decline' && !reason) return fail('اذكر سبب الاعتذار ليصل إلى الزبون.');
        if (action==='propose') {
          const impact=proposal(part,payload.qty);
          if (!impact.ok) return impact;
        }
        for (const item of part.items) {
          const l=r.lines.find(row=>row.lineId===item.lineId);
          const qty=action==='propose'?payload.qty[l.lineId]:item.qty;
          l.respondedAt=iso(t);
          if (action==='decline' || !qty) decline(l,reason || 'الصنف غير متوفّر.',t);
          else if (qty<l.qty) Object.assign(l,{qty,total:fils(l.unit)*qty/1000,status:'proposed',proposalReason:reason});
          else l.status='confirmed';
        }
      }
      advance(r);commit(r);
      return {ok:true};
    } catch(error) {return fail(error.message);}
  }
  window.addEventListener('message',event=>{
    if (event.source!==parent || parent===window || !merchant() || p.get('screen')!=='merchant-orders' ||
        !merchantRoles.includes(p.get('persona')) || (location.protocol!=='file:' && event.origin!==location.origin)) return;
    const info=event.data;
    if (info?.type!=='spary:retail-merchant-preview') return;
    if (info.actor && Object.hasOwn(TR,info.actor)) actor=info.actor;
    try {
      if (info.duration && Number.isInteger(info.duration) && info.duration>0 && info.duration<=1440) write('duration',info.duration);
      if (info.action) {
        const active=queue().find(g=>g.state==='wait');
        if (active) respond(active,'simulate',{action:info.action});
      }
    } catch {}
    document.dispatchEvent(new CustomEvent('spary:retail-merchant-refresh',{detail:{changedActor:!!info.actor}}));
  });
  // Do not seed an example or expose the other stores' order lines to account settings.
  function accountHasOpen(persona) {
    if (!SparyRoleContext.viewingAccount(persona)) throw Error('تعذّر التحقق من الحساب الحالي.');
    if(!merchantRoles.includes(persona))return false;
    const scenario=window.SparyShopping?.retailScenario;
    const scopes=scenario?['','retail-sample:'+scenario+':']:[''];
    return owners.some(owner=>scopes.some(scope=>{
      const storageKey='spary-flow:'+owner+SparyRoleContext.namespace()+':'+scope+'checkout';
      const record=JSON.parse(sessionStorage.getItem(storageKey));
      if(record===null)return false;
      if(!Array.isArray(record.orders))throw Error('تعذّر التحقق من سجل الطلبات.');
      return record.orders.some(order=>{
        if(!order?.token || order.owner!==owner || order.example)return false;
        const current=sync(order);
        return !['cancelled','refused','collected'].includes(current.status) &&
          current.lines.some(line=>line.merchant==='nash' && line.qty>0 &&
            ['pending','confirmed','proposed'].includes(line.status));
      });
    }));
  }
  return {history,get,latest:()=>history()[0]||null,sample,act,accountHasOpen,simulate:(o,action)=>act(o,'simulate',{action}),
    merchant,queue,customerLabel,proposal,respond,duration,previewCancel,syncRows,adminSync};
})();
