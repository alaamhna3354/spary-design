'use strict';

// Local retail checkout only. Keep the basket, comparison and immutable receipt
// together so navigation or a lost response never creates a second submission.
window.retailOrders=(()=>{
  const flow=window.SparyShopping;
  const params=new URLSearchParams(location.search);
  const owners=['customer','customer-merchant','customer-merchant-supplier','customer-supplier','customer-provider','customer-merchant-provider','customer-merchant-supplier-provider'];
  const storageError='تعذّر حفظ بيانات الطلب في هذا التبويب. تحقّق من التخزين وأعد المحاولة.';
  const loginError='افتح طلباتك من حساب الزبون.';
  const disconnected=()=>!navigator.onLine || params.get('state')==='offline';
  let revoked=false;
  document.addEventListener('spary:rolechange',event=>{
    const detail=event.detail || {};
    if (detail.role!==flow.retailScope() || detail.mode && detail.mode!=='customer') revoked=true;
  });
  function eligible() {
    return !revoked && owners.includes(flow.retailScope()) &&
      !['persona','account','mode','role','state','scenario','order','ref'].some(k=>params.getAll(k).length>1) &&
      !['guest','permission','denied','unauthorized','locked','blocked'].includes(params.get('state')) &&
      !['mode','role'].some(k=>params.has(k) && params.get(k)!=='customer') &&
      params.get('account')!=='merchant' && !(params.get('from')==='root-review' && !params.has('persona'));
  }
  function load() {
    if (!eligible()) throw Error(loginError);
    try {
      const raw=sessionStorage.getItem(flow.retailKey());
      if (raw===null) return {orders:[],basket:null,removed:[],review:null};
      const data=JSON.parse(raw);
      if (!Array.isArray(data.orders) || !Array.isArray(data.basket) || !Array.isArray(data.removed) ||
          data.orders.some(o=>o.owner!==flow.retailScope() || !o.token || !o.id || !o.groups?.length || !o.items?.length)) throw Error();
      return data;
    } catch { throw Error('تعذّر قراءة الطلبات المحفوظة في هذا التبويب. لم نغيّر السلة.'); }
  }
  function save(data) {
    try { sessionStorage.setItem(flow.retailKey(),JSON.stringify(data)); }
    catch { throw Error(storageError); }
  }
  function history() {
    if (!eligible()) return [];
    return load().orders.filter(o=>!o.unverified);
  }
  function get(id) {
    const ref=params.get('order')===String(id) && params.has('ref') ? params.get('ref') : null;
    return history().find(o=>String(o.id)===String(id) && (ref===null || ref===o.token)) || null;
  }
  const latest=()=>history()[0] || null;
  function pending() {
    if (!eligible()) return null;
    return load().orders.find(o=>o.unverified)?.token || null;
  }
  function sample() {
    if (flow.retailScenario==='missing') return [{id:1,qty:1},{id:99999,qty:1}];
    if (flow.retailScenario==='active') return [{id:3,qty:1},{id:8,qty:1}];
    return [1,2,13].map(id=>({id,qty:1}));
  }
  function quote(rows) {
    const plan=retailDelivery.bill(rows);
    for (const group of plan.groups) {
      group.name=TR[group.tr].name;
      for (const item of group.items) {
        item.product.name=nm(item.product.n).name;
        item.merchant=group.tr;
      }
    }
    return plan;
  }
  // Two explicit review examples. Only the comparison is simulated, never
  // the authorised price, merchant threshold or receipt.
  function previousExample(now) {
    if (!['price','shipping'].includes(flow.retailScenario) || !now.groups.length) return now;
    const before=structuredClone(now), group=before.groups[0];
    let rule=group;
    if (flow.retailScenario==='price') {
      const line=group.items[0];
      const previous=line.product.price===line.unit ? Math.round(line.unit*800)/1000 : line.product.price;
      line.unit=previous;
      line.total=Math.round(previous*1000)*line.qty/1000;
      if (previous===line.product.price) delete line.product.offer;
      else line.product.offer={price:previous,endsAt:'',example:true};
      group.subtotal=group.items.reduce((sum,item)=>sum+Math.round(item.total*1000),0)/1000;
    } else {
      rule={enabled:!group.free,threshold:0};
    }
    Object.assign(group,retailDelivery.quote(group.tr,group.subtotal,group.fee,rule));
    const sum=key=>before.groups.reduce((n,g)=>n+Math.round(g[key]*1000),0);
    before.subtotal=sum('subtotal')/1000;
    before.delivery=sum('customer')/1000;
    before.total=(sum('subtotal')+sum('customer'))/1000;
    return before;
  }
  const signature=plan=>JSON.stringify(plan?.groups?.map(g=>[g.tr,g.enabled,g.threshold,g.fee,g.customer,
    g.items.map(l=>[l.id,l.qty,l.unit,l.product.price,l.product.cond,l.product.cars,l.product.offer])]));
  const cleanAddress=a=>a && ({id:a.id,label:a.label,governorate:a.governorate,area:a.area,details:a.details,location:!!a.location});
  const validAddress=a=>a && a.id!=null && [a.governorate,a.area,a.details].every(t=>typeof t==='string' && t.trim());
  const fail=reason=>({ok:false,reason});
  function review(address) {
    let plan={groups:[],missing:[],subtotal:0,delivery:0,total:0};
    try {
      const data=load();
      if (data.basket===null) {
        data.basket=flow.read('basket') ?? sample();
        data.removed=flow.read('removed',[]);
      }
      plan=quote(data.basket);
      if (!data.basket.length) return {...plan,...fail('السلة فارغة. أضف قطعًا لطلب جديد.')};
      if (!data.review) {
        data.review={token:crypto.randomUUID(),before:data.orders.length?plan:previousExample(plan),shown:plan};
        save(data);
      } else if (signature(data.review.shown || data.review.before)!==signature(plan)) {
        // If terms change twice, compare with what was actually shown last.
        // Reloading the same terms must not dismiss a required approval.
        data.review.before=data.review.shown || data.review.before;
        data.review.shown=plan;
        save(data);
      }
      const {before,token}=data.review;
      const changed=signature(before)!==signature(plan);
      const destination=cleanAddress(address);
      const reason=plan.missing.length?'أزل القطع غير المتاحة من السلة قبل التأكيد.':
        !plan.ok?'راجع أسعار القطع والتوصيل قبل التأكيد.':!validAddress(destination)?'اختر عنوان التوصيل لإكمال الطلب.':'';
      return {...plan,address:destination,token,changed,before:changed?before:null,ok:!reason,reason};
    } catch (error) { return {...plan,...fail(error.message)}; }
  }
  function result(order) {
    if (order.unverified) return {...fail('تحقّق من نتيجة الإرسال قبل المتابعة.'),pending:true,token:order.token};
    return {ok:true,order,token:order.token};
  }
  function clearChoice() {
    try { window.retailAddresses?.clearChoice(); } catch { /* receipt is already final */ }
  }
  function confirm(shown,{approved=false,loseResponse=false}={}) {
    try {
      if (disconnected()) return fail('لا يوجد اتصال. لم نرسل الطلب.');
      const data=load();
      const prior=data.orders.find(o=>o.token===shown?.token);
      if (prior) return result(prior);
      const unresolved=data.orders.find(o=>o.unverified);
      if (unresolved) return result(unresolved);
      if (!shown?.token || data.review?.token!==shown.token) return fail('تغيّرت السلة. ارجع إليها وراجع القطع مجددًا.');
      const fresh=review(window.retailAddresses.selected());
      if (!fresh.ok) return {...fail(fresh.reason),review:fresh};
      if (JSON.stringify(fresh.address)!==JSON.stringify(shown.address))
        return {...fail('تغيّر العنوان. راجع وجهة التوصيل قبل التأكيد.'),review:fresh};
      if (!shown.ok || signature(shown)!==signature(fresh) || fresh.changed && approved!==true)
        return {...fail('تغيّرت شروط الطلب. راجع المبلغ ووافق عليه قبل التأكيد.'),review:fresh};
      const {groups,subtotal,delivery,total,address,token}=fresh;
      const deliveryRules=Object.fromEntries(Object.keys(TR).map(tr=>[tr,retailDelivery.read(tr)]));
      const order={id:(data.orders[0]?.id || 1042)+1,token,owner:flow.retailScope(),createdAt:new Date().toISOString(),deliveryRules,
        currency:'JOD',status:'pending',groups:groups.map(group=>({...group,status:'pending'})),
        items:groups.flatMap(g=>g.items),subtotal,delivery,total,address,unverified:!!loseResponse};
      save({basket:[],removed:[],review:null,orders:[order,...data.orders]});
      if (!loseResponse) clearChoice();
      return result(order);
    } catch (error) { return fail(error.message); }
  }
  function recover(token) {
    try {
      if (disconnected()) return fail('تحقّق من الاتصال ثم راجع نتيجة الإرسال.');
      const data=load();
      const order=data.orders.find(o=>o.token===token);
      if (!order) return fail('لم نجد هذه العملية في حسابك.');
      if (order.unverified) {
        order.unverified=false;
        save(data);
        clearChoice();
      }
      return result(order);
    } catch (error) { return fail(error.message); }
  }
  return {review,confirm,recover,eligible,history,get,latest,pending,sample};
})();
