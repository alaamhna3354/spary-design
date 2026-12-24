'use strict';

// A local ledger for the same immutable receipt as CUS-07. Never consult a
// current offer, a listing price or the store's present shipping threshold.
window.retailReturns=(()=>{
  const key=token=>'spary-retail-returns-v1:'+(window.SparyRoleContext?.namespace()||'')+token;
  const labels={approval:'بانتظار موافقة التاجر',declined:'لم يوافق التاجر',requested:'طلب إرجاع مسجّل',
    returning:'مع شركة التوصيل','merchant-received':'استلم التاجر المرتجع',refunded:'رُدّ المبلغ'};
  const reasons={'customer-change':'غيّرت رأيي','merchant-error':'القطعة لا تطابق الطلب',damaged:'وصلت متضررة'};
  const stages={requested:'returning',returning:'merchant-received','merchant-received':'refunded'};
  const fail=reason=>({ok:false,reason});
  const offline=()=>!navigator.onLine || new URLSearchParams(location.search).get('state')==='offline';
  const date=()=>new Date(Date.now()).toISOString();
  const id=prefix=>prefix+'-'+crypto.randomUUID().slice(0,8).toUpperCase();
  const unavailable='تعذّر فتح سجل الإرجاع. أعد المحاولة.';
  function read(token) {
    try {
      const rows=JSON.parse(sessionStorage.getItem(key(token)) || '[]');
      if(!Array.isArray(rows) || rows.some(r=>!r.id || !r.lineId || !Number.isSafeInteger(r.qty) || r.qty<1 ||
         !Object.hasOwn(labels,r.status) || !Object.hasOwn(reasons,r.reason) || !Array.isArray(r.events))) throw Error();
      // A receipt for collection or physical return cannot stand in for proof of reimbursement.
      for(const row of rows){
        if(row.status==='refunded' && !row.events.some(e=>e.status==='refunded' && e.ref &&
            e.lineId===row.lineId && e.returnId===row.id && e.amount===row.refund)){
          if(!row.events.some(e=>e.status==='merchant-received'))throw Error();
          row.status='merchant-received';row.label=labels[row.status];
        }
      }
      return rows;
    } catch {throw Error(unavailable);}
  }
  function save(token,rows,item) {
    if(offline()) return fail('انقطع الاتصال. لم نحفظ الإجراء.');
    try { sessionStorage.setItem(key(token),JSON.stringify(rows));return {ok:true,item}; }
    catch {return fail('تعذّر الحفظ في هذا التبويب. تحقّق من مساحة التخزين ثم أعد المحاولة.');}
  }
  function period(line) {
    const kind=line.product.cond==='used'?'used':'new';
    const days=JSON.parse(sessionStorage.getItem('spary-retail-return-days-v1') || '{}')[kind];
    return Number.isInteger(days)&&days>0?days:3;
  }
  function materialize(order,line,rows) {
    const history=rows.filter(r=>r.lineId===line.lineId && r.tr===line.merchant && r.productId===line.id).reverse();
    const requested=history.reduce((sum,r)=>sum+(r.status==='declined'?0:r.qty),0);
    const delivered=!!order.deliveredAt && ['delivered','collected'].includes(order.status) && line.status==='confirmed' && line.qty>0;
    const remaining=delivered?Math.max(0,line.qty-requested):0;
    const days=period(line);
    const deadline=delivered?new Date(Date.parse(order.deliveredAt)+days*86400000).toISOString():null;
    const expired=delivered && Date.now()>Date.parse(deadline);
    const reason=!delivered?'الإرجاع متاح للكمية المسلّمة فقط.':expired?'انتهت مهلة تقديم طلب جديد.':
      !remaining?'شملت طلبات الإرجاع كل الكمية المسلّمة.':'';
    return {eligible:!reason,remaining,requested,history,deadline,days,expired,reason,revision:rows.length};
  }
  function summary(order,lineId) {
    const line=order?.lines?.find(l=>l.lineId===String(lineId));
    if(!line || !order.token || !window.retailOrders?.eligible())return {eligible:false,history:[],reason:'لم نجد هذا الصنف في الطلب.'};
    try {return materialize(order,line,read(order.token));}
    catch {return {eligible:false,history:[],error:true,reason:unavailable};}
  }
  function quote(order,lineId,qty,reason) {
    const line=order.lines.find(l=>l.lineId===String(lineId));
    const s=summary(order,lineId);
    if(!s.eligible)return fail(s.reason);
    if(!Number.isSafeInteger(qty) || qty<1 || qty>s.remaining)return fail('أدخل كمية من 1 إلى '+s.remaining+'.');
    if(!Object.hasOwn(reasons,reason))return fail('اختر سبب الإرجاع.');
    const single=order.updated.items.length===1 && line.qty===1;
    const goods=Math.round(line.unit*1000)*qty;
    const original=reason==='merchant-error' && single?Math.round(order.updated.delivery*1000):0;
    return {ok:true,qty,reason,unit:line.unit,goods:goods/1000,original:original/1000,refund:(goods+original)/1000,
      revision:s.revision,remaining:s.remaining-qty,deadline:s.deadline};
  }
  function current(shown) {
    if(!shown?.token)return null;
    const order=shown.example?retailResponse.sample(shown.example):retailResponse.get(shown.id,shown.token);
    return order && order.token===shown.token && order.id===shown.id?order:null;
  }
  function event(item,status) {
    const at=date();
    const change={status,at,ref:id(status==='refunded'?'REF':'EVT')};
    if(status==='refunded')Object.assign(change,{amount:item.refund,returnId:item.id,lineId:item.lineId});
    item.events.push(change);
    item.status=status;
    item.label=labels[status];
  }
  function request(shown,lineId,plan) {
    try {
      const order=current(shown);
      if(!order || !plan?.ok)return fail('راجع تفاصيل الطلب أولًا.');
      const line=order.lines.find(l=>l.lineId===String(lineId));
      const q=quote(order,lineId,plan.qty,plan.reason);
      if(!q.ok)return q;
      const rows=read(order.token);
      if(plan.revision!==rows.length || plan.refund!==q.refund || plan.deadline!==q.deadline)
        return fail('تغيّر سجل الإرجاع. راجع الكمية والمبلغ مجددًا.');
      const item={id:id('RET'),lineId:line.lineId,tr:line.merchant,productId:line.id,qty:q.qty,unit:q.unit,
        reason:q.reason,at:date(),deadline:q.deadline,refund:q.refund,goods:q.goods,original:q.original,events:[]};
      event(item,q.reason==='customer-change'?'approval':'requested');
      rows.push(item);
      return save(order.token,rows,item);
    } catch {return fail(unavailable);}
  }
  function forPart(part,rows) {
    if(part.state!=='done' || !['delivered','collected'].includes(part.deliveryStage))return [];
    return rows.filter(r=>r.tr===part.tr && part.items.some(i=>i.lineId===r.lineId && i.id===r.productId && i.qty>0));
  }
  function merchantHistory(part) {
    if(!part?.token || part.tr!==retailResponse.merchant() || part.state!=='done')return [];
    return forPart(part,read(part.token)).reverse();
  }
  function respond(key,returnId,approve) {
    try {
      const part=retailResponse.queue().find(p=>p.key===key);
      if(!part || typeof approve!=='boolean')return fail('هذه الحصة غير متاحة.');
      const rows=read(part.token);
      const item=forPart(part,rows).find(r=>r.id===returnId && r.reason==='customer-change' && r.status==='approval');
      if(!item)return fail('لم يعد طلب الإرجاع بانتظار ردّك.');
      // The buyer's original filing time governs eligibility, not this reply.
      event(item,approve?'requested':'declined');
      return save(part.token,rows,item);
    } catch {return fail(unavailable);}
  }
  function simulate(shown,returnId,stage) {
    try {
      const order=current(shown);
      if(!order?.deliveredAt || !document.querySelector('#return-tools'))return fail('تعذّرت المعاينة.');
      const rows=read(order.token);
      const item=rows.find(r=>r.id===returnId);
      if(!item || !stage || stages[item.status]!==stage)return fail('راجع آخر حالة للمرتجع.');
      event(item,stage);
      return save(order.token,rows,item);
    } catch {return fail(unavailable);}
  }
  return {summary,quote,request,merchantHistory,respond,simulate,labels,reasons,stages};
})();
