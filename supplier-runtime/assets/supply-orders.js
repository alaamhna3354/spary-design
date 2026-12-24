'use strict';

// Local preview. A purchase snapshots the seller's terms, not just the total.
// A confirmed batch stays identifiable even if its first response never arrives.
window.supplyOrders=(()=>{
  const flow=window.SparyShopping;
  const scenarios=new URLSearchParams(location.search).getAll('scenario');
  const scenario=scenarios.length===1?scenarios[0]:'';
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const offline=()=>!navigator.onLine || ['offline','error','loading'].includes(new URLSearchParams(location.search).get('state'));
  const allowed=()=>{
    if (!flow.supplyEligible()) throw Error('طلبات التوريد متاحة للتاجر المقبول فقط.');
  };
  const list=()=>supplierPage?[]:readOrders();
  const get=id=>list().find(o=>o.id===String(id)) || null;
  const pending=()=>list().find(o=>o.unverified) || null;

  function sample() {
    if (!flow.supplyEligible()) return [];
    const rows=supplyMarket.catalog().supplierProducts;
    const groups=[];
    for (const [id,paid] of [['wasla-1001',50],['wasla-1019',10],['sup-1',10]]) {
      const item=rows.find(p=>p.id===id);
      if (!item) continue;
      let group=groups.find(g=>g.id===item.supplierId);
      if (!group) {
        group={id:item.supplierId,name:item.supplier,area:item.area,items:[]};
        groups.push(group);
      }
      group.items.push(supplyMarket.cartLine(item,Math.max(item.min,paid)));
    }
    // Only these isolated cart examples simulate earlier terms.
    const first=groups.find(g=>g.id==='wasla')?.items.find(l=>l.listingId==='wasla-1001');
    if (first && scenario==='gift') {
      first.terms.bonusActive=true;
      first.terms.bonus=[{min:first.min,qty:3}];
    }
    if (first && scenario==='price') {
      first.terms.catalogTiers=[{min:first.min,price:15}];
      first.terms.basePrice=15;
      first.terms.pricingActive=false;
      first.tiers=[[first.min,15]];
    }
    if (first && scenario==='missing') first.listingId='wasla-unavailable';
    return groups;
  }
  const totals=rows=>({
    total:rows.reduce((s,l)=>s+Math.round(l.total*1000),0)/1000,
    paid:rows.reduce((s,l)=>s+l.paid,0),free:rows.reduce((s,l)=>s+l.free,0),
    received:rows.reduce((s,l)=>s+l.received,0)
  });
  function review(group) {
    allowed();
    const rows=supplyMarket.catalog().supplierProducts;
    let supplier;
    const lines=group.items.map(entry=>{
      const {qty,id}=entry;
      const key=entry.listingId || (id>1000 && id<=1012?'sup-'+(id-1000):'');
      const live=rows.find(p=>p.id===key && p.supplierId===group.id);
      const next=live?supplyMarket.cartLine(live,qty):null;
      if (entry.restricted || !next || next.id!==id) return {id,restricted:true,after:{ok:false},changed:true,
        reason:'لم يعد الصنف متاحًا لمتجرك. أزله لمتابعة طلب بقية الأصناف.'};
      const oldTerms=entry.terms || {min:entry.min,catalogTiers:entry.tiers.map(([min,price])=>({min,price}))};
      const before=listingPricing.quote(oldTerms,qty);
      supplier=live;
      const after=listingPricing.quote(next.terms,qty);
      const changed=!same(before,after) || !same(oldTerms,next.terms) ||
        entry.product?.title!==next.product.title || entry.product?.cars!==next.product.cars ||
        entry.oem!==undefined && entry.oem!==next.oem || entry.variant!==undefined && entry.variant!==next.variant;
      const reason=scenario==='blocked'?'لا يمكن تأكيد الطلب لهذا الحساب. بقيت السلة كما هي.':
        !after.ok?'الحد الأدنى الآن '+next.min+' وحدة. عدّل الكمية قبل التأكيد.':
        before.unit!==after.unit && before.free!==after.free?'تغيّر السعر والهدية.':
        before.unit!==after.unit?'تغيّر سعر الوحدة.':before.free!==after.free?'تغيّرت الهدية فقط.':
        changed?'تغيّرت تفاصيل الصنف أو شروط شرائِه.':'';
      return {...next,category:live.category,before,after:{...after,next:supplyMarket.quote(live,qty).next},reason,changed};
    });
    const valid=lines.filter(l=>l.after.ok);
    const ok=scenario!=='blocked' && !!lines.length && valid.length===lines.length && new Set(lines.map(l=>l.id)).size===lines.length;
    const items=lines.map(({before,after,reason,changed,...entry})=>entry);
    return {id:group.id,token:group.batch,ok,lines,changed:lines.some(l=>l.changed),
      reason:ok?'':lines.find(l=>l.reason)?.reason || 'راجع الكميات والأصناف قبل التأكيد.',
      group:{id:group.id,batch:group.batch,name:supplier?.supplier || 'أصناف غير متاحة',area:supplier?.area || '',items},
      ...totals(valid.map(l=>l.after))};
  }
  function confirm(preview,{accepted=false,loseResponse=false}={}) {
    allowed();
    if (offline()) throw Error('لم نرسل الطلب. تحقّق من اتصالك ثم حاول من جديد.');
    if (scenario==='blocked') throw Error('تعذّر تأكيد الطلب لهذا الحساب. بقيت السلة كما هي.');
    const {cart,orders}=flow.supplyState();
    const prior=orders.find(o=>o.token===preview.token);
    if (prior) return {ok:!prior.unverified,pending:prior.unverified,order:prior};
    if (orders.some(o=>o.unverified)) throw Error('تحقّق من نتيجة الطلب السابق أولًا.');
    const group=cart?.find(g=>g.id===preview.id);
    if (!group || !group.batch || group.batch!==preview.token)
      throw Error('تغيّرت سلة التوريد. افتحها مجددًا وراجع الطلب.');
    const latest=review(group);
    if (!latest.ok || !same(latest.lines,preview.lines) || latest.changed && !accepted) {
      const error=Error(!latest.ok?'راجع الأصناف غير المتاحة أو الكميات المطلوبة.':'تغيّرت شروط الطلب. راجع التفاصيل قبل الموافقة.');
      error.review=latest;
      throw error;
    }
    const lines=latest.lines.map(({before,after:{next,...quote},reason,changed,...entry})=>({...entry,...quote}));
    const order=flow.saveReceipt({
      id:String(orders.reduce((n,o)=>Math.max(n,Number(o.id)),2048)+1),token:group.batch,
      buyerId:buyer(),revision:0,supplierId:group.id,name:latest.group.name,area:latest.group.area,
      createdAt:new Date().toISOString(),status:'pending',unverified:!!loseResponse,
      lines,...totals(lines)
    });
    return {ok:!order.unverified,pending:order.unverified,order};
  }
  function recover(token) {
    allowed();
    if (offline()) throw Error('تحقّق من اتصالك لمراجعة نتيجة الطلب دون إعادة إرساله.');
    const order=list().find(o=>o.token===token);
    if (!order) throw Error('لم نعثر على هذا الطلب في حسابك. راجع سجل التوريد.');
    return order.unverified?flow.saveReceipt(order,true):order;
  }
  // Local examples use one daily 08:00–22:00 shift. Production schedules,
  // holidays and reminder delivery belong to the platform, not the buyer.
  const {shift,supply:deadline}=orderHours;
  const opens=t=>shift(t,8);
  const closes=t=>shift(t,22);
  const iso=stamp=>new Date(stamp).toISOString();
  const during=t=>t>=opens(t) && t<closes(t);
  function clockAt(order) {
    if (!['pending','proposed'].includes(order.status)) return null;
    const buyer=order.status==='proposed';
    const minutes=buyer?order.proposal.minutes:60;
    const start=Date.parse(order.previewStart || (buyer?order.proposal.notifiedAt:order.createdAt));
    if (!Number.isFinite(start) || !Number.isInteger(minutes) || minutes<1 || minutes>1440)
      throw Error('تعذّر التحقق من موعد الرد.');
    const now=order.previewNow?Date.parse(order.previewNow):Date.now();
    const due=deadline(start,minutes);
    let cursor=Math.max(start,now),ms=0;
    while (cursor<due) {
      ms+=Math.max(0,Math.min(due,closes(cursor))-Math.max(opens(cursor),cursor));
      cursor=shift(cursor,8,1);
    }
    return {minutes,remaining:Math.ceil(ms/60000),dueAt:iso(due),startedAt:iso(start),
      closed:!during(now),reminder:!!order.remindedAt,buyer,simulated:!!order.previewNow};
  }
  const supplierPage=/\/SUP-04-supplier-orders\//.test(location.pathname);
  const supplierHome=/\/SUP-02-supplier-space\//.test(location.pathname);
  const buyerPage=/\/MER-12-supplier-orders\//.test(location.pathname);
  const owners=['customer-merchant','customer-merchant-supplier','customer-merchant-provider','customer-merchant-supplier-provider'];
  const sellerRoles=['customer-supplier','customer-merchant-supplier','customer-merchant-supplier-provider'];
  const supplierParams=new URLSearchParams(location.search);
  const seller=supplierParams.get('persona');
  let revoked=false;
  document.addEventListener('spary:rolechange',event=>{
    const {role,capabilities,mode}=event.detail || {};
    if ((supplierPage || supplierHome) && (role!==seller || !capabilities?.includes('supplier') || mode && mode!=='supplier')) revoked=true;
    if (buyerPage && (mode && mode!=='merchant' || role!==supplierParams.get('persona'))) revoked=true;
  });
  function supplierEligible() {
    if (revoked || !supplierPage && !supplierHome) return false;
    const q=new URLSearchParams(location.search);
    if (['role','mode','as','audience','account','persona','state','supplier','scenario'].some(k=>q.getAll(k).length>1)) return false;
    if (['role','mode','as','audience'].some(k=>q.has(k) && q.get(k)!=='supplier') ||
        q.has('account') && !['supplier','dual','multi'].includes(q.get('account')) ||
        q.has('supplier') && q.get('supplier')!=='wasla' ||
        ['permission','unauthorized','guest','denied','locked','pending','suspended'].includes(q.get('state'))) return false;
    if (q.has('persona')) return q.get('persona')===seller && sellerRoles.includes(seller);
    return !seller && q.get('from')!=='root-review';
  }
  const buyer=()=>revoked?null:flow.buyerScope();
  const buyerName=owner=>owner===owners[0]?'متجر النشامى':'متجر النشامى · 02';
  const ledgerKey=owner=>flow.supplyKey(owner,'supplyHistory');
  const configKey=flow.supplyKey('preview','decisionMinutes');
  const duration=()=>{
    const minutes=Number(sessionStorage.getItem(configKey));
    return Number.isInteger(minutes) && minutes>=1 && minutes<=1440?minutes:60;
  };
  function setDuration(minutes) {
    if (!buyerPage || !buyer() || !Number.isInteger(minutes) || minutes<1 || minutes>1440) throw Error('اختر مدة بين دقيقة ويوم للمثال.');
    sessionStorage.setItem(configKey,String(minutes));
  }
  const view=(row,owner)=>{
    const order={...row,revision:row.revision || 0,buyerName:buyerName(owner)};
    const clock=clockAt(order);
    if (clock && !clock.remaining) {
      order.status=clock.buyer?'cancelled':'expired';
      order.reason=clock.buyer?'انتهت مهلة الموافقة على التعديل دون رد.':'انتهت مهلة رد المورّد.';
      order.endedAt=clock.dueAt;
      return {...order,clock:null};
    }
    return {...order,clock};
  };
  function ledger(owner,storageKey=ledgerKey(owner)) {
    try {
      const orders=JSON.parse(sessionStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(orders) || orders.some(o=>!o?.token || !Array.isArray(o.lines) || !o.lines.length)) throw Error();
      return orders;
    } catch { throw Error('تعذّر فتح سجل الطلبات في هذا التبويب.'); }
  }
  function belongs(row,owner) {
    return (!row.buyerId || row.buyerId===owner) && (!supplierPage && !supplierHome ||
      row.supplierId==='wasla' && row.lines.every(line=>/^wasla-\d+$/.test(line.listingId)));
  }
  function allowedOwners() {
    if (supplierPage) return supplierEligible() && sellerRoles.includes(seller)?owners:[];
    const active=buyer();
    return active?[active]:[];
  }
  function readOrders() {
    return allowedOwners().flatMap(owner=>{
      const rows=ledger(owner);
      let expired=false;
      const visible=rows.filter(row=>belongs(row,owner)).map(row=>{
        const order=view(row,owner);
        if (order.status!==row.status) {
          expired=true;
          order.revision+=1;
          Object.assign(row,{status:order.status,endedAt:order.endedAt,reason:order.reason,revision:order.revision});
        }
        return order;
      });
      if (expired && !offline()) {
        try { sessionStorage.setItem(ledgerKey(owner),JSON.stringify(rows)); }
        catch { /* Deadline checks still reject a late answer when storage is blocked. */ }
      }
      return visible;
    }).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
  }
  const supplierList=()=>supplierPage?readOrders():[];
  function supplierPendingCount() {
    if (!supplierHome || !supplierEligible()) return null;
    if (!seller && sessionStorage.getItem('spary-flow:supply-preview-context')==='guest') return null;
    const live=owners.flatMap(owner=>ledger(owner).filter(row=>belongs(row,owner)).map(row=>view(row,owner)));
    return live.length?live.filter(row=>row.status==='pending').length:null;
  }
  const supplierGet=token=>supplierList().find(o=>o.token===token) || null;
  // The standalone decision exercise never enters either account's history.
  const exampleItem=Object.freeze({
    id:'2048',token:'exercise-2048',merchant:'متجر المدى',area:'عمّان',
    item:'فحمات الفرامل الأمامية',fit:'Hyundai Elantra 2018–2020',image:'../../assets/hero-pads.webp',
    paid:20,free:2,unit:16,
    get total(){return this.paid*this.unit;},
    get qty(){return `${this.paid} مدفوعة + ${this.free} هدية`;}
  });
  let exercise;
  function example() {
    if (!supplierPage || !supplierEligible() || supplierParams.get('from')==='notification') return null;
    if (!exercise) {
      const {id,token,paid,unit,free,item,fit}=exampleItem;
      const terms={min:10,basePrice:18,catalogTiers:[{min:10,price:18},{min:paid,price:unit}],bonus:[{min:paid,qty:free}]};
      const lines=[{listingId:'exercise-pads',category:'brakes',terms,qty:paid,
        product:{title:item,cars:fit},...listingPricing.quote(terms,paid)}];
      exercise={id,token,exercise:true,revision:0,createdAt:iso(Date.now()),
        status:'pending',lines,...totals(lines)};
    }
    return {...view(structuredClone(exercise)),buyerName:exampleItem.merchant};
  }
  function update(token,revision,change) {
    if (offline()) throw Error('لا اتصال. لم يُحفظ التغيير.');
    if (exercise && token===exercise.token) {
      const current=example();
      if (!current || current.revision!==revision) return unavailable();
      Object.assign(exercise,change(current),{revision:revision+1});
      return example();
    }
    for (const owner of allowedOwners()) {
      const rows=ledger(owner);
      const row=rows.find(o=>o.token===token && belongs(o,owner));
      if (!row) continue;
      const current=view(row,owner);
      if (current.revision!==revision) throw Error('تغيّرت حالة الطلب. راجع آخر تحديث أولًا.');
      const patch=change(current);
      Object.assign(row,patch,{revision:revision+1});
      try { sessionStorage.setItem(ledgerKey(owner),JSON.stringify(rows)); }
      catch { throw Error('تعذّر حفظ التحديث. بقي الطلب على حاله.'); }
      return view(row,owner);
    }
    throw Error('هذا الطلب غير متاح لهذا الحساب.');
  }
  function proposal(order,changes) {
    const invalid=reason=>({ok:false,reason,lines:[]});
    if (!Array.isArray(changes) || changes.length!==order.lines.length) return invalid('راجع الكميات لكل صنف.');
    const lines=[];
    for (const old of order.lines) {
      const item=changes.find(change=>change.listingId===old.listingId);
      const paid=item?.paid;
      if (!Number.isInteger(paid) || paid<0 || paid>old.paid) return invalid('أدخل كمية صحيحة لا تتجاوز الكمية المطلوبة.');
      if (paid && paid<old.min) return invalid('الحد الأدنى لصنف '+old.product.title+' هو '+old.min+'. اختر صفرًا إن لم يتوفر الحد.');
      // Frozen eligibility and thresholds, not today's listing or banner.
      const q=paid?listingPricing.quote(old.terms,paid):{ok:true,paid:0,free:0,received:0,total:0,unit:0};
      if (!q.ok) return invalid('تعذّر تطبيق شروط السعر الأصلية لهذا الصنف.');
      lines.push({...old,...q,qty:paid});
    }
    if (lines.every(l=>!l.paid)) return invalid('اعتذر عن الطلب مع توضيح السبب إذا لم يتوفر أي صنف.');
    if (lines.every((l,i)=>l.paid===order.lines[i].paid)) return invalid('حدّد الكمية المتاحة أو اقبل الطلب كاملًا.');
    return {ok:true,reason:'',lines,...totals(lines)};
  }
  const unavailable=()=>{throw Error('لم يعد هذا الإجراء متاحًا. راجع حالة الطلب.');};
  const resetClock={previewNow:null,previewStart:null,remindedAt:null};
  function respond(token,action,{revision,reason='',lines}={}) {
    if (!supplierPage || !supplierEligible()) return unavailable();
    return update(token,revision,current=>{
      const now=iso(Date.now());
      if (action==='pickup' && current.status==='accepted') return {status:'delivering',pickedUpAt:now};
      if (current.status!=='pending') return unavailable();
      const note=typeof reason==='string'?reason.trim():'';
      if (action==='accept') return {status:'accepted',acceptedAt:now,...resetClock};
      if (action==='decline') {
        if (!note) throw Error('حدّد سبب الاعتذار لإبلاغ التاجر.');
        return {status:'declined',reason:note,endedAt:now,...resetClock};
      }
      if (action!=='propose') return unavailable();
      const proposed=proposal(current,lines);
      if (!proposed.ok) throw Error(proposed.reason);
      return {status:'proposed',proposal:{...proposed,reason:note,notifiedAt:now,minutes:duration()},...resetClock};
    });
  }
  function decide(token,revision,accept) {
    if (!buyerPage || !buyer() || typeof accept!=='boolean') return unavailable();
    return update(token,revision,order=>{
      if (order.status!=='proposed') return unavailable();
      const now=iso(Date.now());
      if (!accept) return {status:'cancelled',reason:'أُلغي الطلب بعد رفض التاجر تعديل الكمية.',endedAt:now,...resetClock};
      const lines=order.proposal.lines.filter(l=>l.paid);
      return {status:'accepted',original:{lines:order.lines,...totals(order.lines)},lines,...totals(lines),acceptedAt:now,...resetClock};
    });
  }
  function simulate(token,action) {
    const order=exercise && token===exercise.token?example():readOrders().find(o=>o.token===token);
    if (!order || !supplierPage && !buyerPage) return unavailable();
    return update(token,order.revision,current=>{
      if (current.status==='delivering' && action==='deliver') return {status:'delivered',deliveredAt:iso(Date.now())};
      if (current.status==='delivered' && action==='collect') return {status:'completed',collectedAt:iso(Date.now())};
      const clock=current.clock;
      if (!clock) return unavailable();
      const end=closes(Date.now());
      if (action==='closing' || action==='resume') {
        const start=end-5*60000;
        return {previewStart:iso(start),previewNow:iso(action==='closing'?end:shift(end,8,1)),remindedAt:null};
      }
      if (action==='reminder' && clock.buyer) {
        return {remindedAt:iso(Date.now())};
      }
      if (action==='timeout') {
        return {status:clock.buyer?'cancelled':'expired',endedAt:clock.dueAt,
          reason:clock.buyer?'انتهت مهلة الموافقة على التعديل دون رد.':'انتهت مهلة رد المورّد.'};
      }
      return unavailable();
    });
  }
  function reports() {
    if (!buyerPage || !buyer()) return [];
    const rows=JSON.parse(sessionStorage.getItem(flow.supplyKey(buyer(),'supplyReports')) || '[]');
    if (!Array.isArray(rows)) throw Error('تعذّر فتح بلاغات الدعم.');
    return rows;
  }
  function report(token,listingId,kind) {
    if (!buyerPage || !buyer() || !['missing','damaged'].includes(kind)) return unavailable();
    if (offline()) throw Error('تحقّق من الاتصال لتسجيل البلاغ.');
    const order=token==='sample-2022'?{id:'2022',status:'delivered',supplierId:'sham',
      lines:[{listingId:'sample-2022-1',product:{title:'مصباح أمامي يمين'}}]}:list().find(o=>o.token===token);
    const line=order?.lines.find(l=>l.listingId===listingId);
    if (!line || !['delivered','completed'].includes(order.status)) return unavailable();
    const rows=reports();
    const prior=rows.find(r=>r.token===token && r.listingId===listingId && r.kind===kind);
    if (prior) return prior;
    const issue={id:'S-'+(rows.length+1),orderId:order.id,token,supplierId:order.supplierId,listingId,
      item:line.product.title,kind,createdAt:iso(Date.now())};
    try { sessionStorage.setItem(flow.supplyKey(buyer(),'supplyReports'),JSON.stringify([...rows,issue])); }
    catch { throw Error('تعذّر حفظ البلاغ. حاول مجددًا.'); }
    return issue;
  }
  // Only an open/closed answer may cross from the supply ledger into SH-05.
  function accountHasOpen(persona) {
    if (!SparyRoleContext.viewingAccount(persona)) throw Error('تعذّر التحقق من الحساب الحالي.');
    const seller=sellerRoles.includes(persona);
    return (seller ? owners : owners.filter(owner=>owner===persona)).some(owner=>{
      const keys=new Set([flow.supplyKey(owner,'supplyHistory',''),ledgerKey(owner)]);
      return [...keys].some(key=>ledger(owner,key).some(row=>{
        if(row.buyerId && row.buyerId!==owner)return false;
        if(owner!==persona && !(seller && row.supplierId==='wasla' &&
          row.lines.every(line=>/^wasla-\d+$/.test(line.listingId))))return false;
        return !!row.unverified || !['declined','cancelled','expired','completed'].includes(view(row,owner).status);
      }));
    });
  }
  return {review,confirm,recover,pending,list,get,sample,example,exampleItem,supplierEligible,supplierList,supplierGet,accountHasOpen,
    proposal,respond,decide,simulate,reports,report,duration,setDuration,supplierPendingCount};
})();
