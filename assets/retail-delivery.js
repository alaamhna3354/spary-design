'use strict';

// Local retail preview. Thresholds belong to a store, never to the whole cart.
// The shipping share is an example supplied by the caller, not a zone tariff.
window.retailDelivery=(()=>{
  const key='spary-retail-delivery-v1:nash';
  const sampleFee=2.750;
  function parse(raw) {
    const value=String(raw??'').trim().replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15).replace(/[٫,]/g,'.');
    if (!/^\d+(?:\.\d{1,3})?$/.test(value)) return null;
    const [whole,part='']=value.split('.');
    const minor=Number(whole+part.padEnd(3,'0'));
    if (!Number.isSafeInteger(minor) || Math.round((minor/1000)*1000)!==minor) return null;
    return minor/1000;
  }
  const fils=n=>Math.round(Number(n)*1000);
  const money=value=>Number(value).toFixed(3);
  function read(tr,strict=false) {
    const base=Object.hasOwn(TR,tr)?TR[tr].free:null;
    if (tr==='nash') {
      try {
        const raw=sessionStorage.getItem(key);
        if (raw!==null) {
          const data=JSON.parse(raw);
          if (data?.tr!=='nash' || data.currency!=='JOD' || typeof data.enabled!=='boolean' ||
              !Number.isFinite(data.threshold) || parse(data.threshold)!==data.threshold) throw Error();
          return {enabled:data.enabled,threshold:data.threshold};
        }
      } catch {
        if (strict) throw Error('تعذّر قراءة إعداد التوصيل لهذا المتجر. أعد المحاولة.');
        return {enabled:false,threshold:null,unavailable:true};
      }
    }
    return {enabled:Number.isFinite(base),threshold:base};
  }
  const p=new URLSearchParams(location.search);
  const merchant=['customer-merchant','customer-merchant-supplier','customer-merchant-provider','customer-merchant-supplier-provider'];
  let revoked=false;
  document.addEventListener('spary:rolechange',event=>{
    const detail=event.detail || {};
    if (!merchant.includes(detail.role) || !detail.capabilities?.includes('merchant')) revoked=true;
  });
  function eligible() {
    if (revoked || !document.querySelector('[data-screen="MER-08"]')) return false;
    if (['merchant','persona','mode','role','as','state','currency','account'].some(k=>p.getAll(k).length>1)) return false;
    if (p.has('merchant') && p.get('merchant')!=='nash' || p.has('currency') && p.get('currency')!=='JOD' ||
        p.has('persona') && !merchant.includes(p.get('persona')) || p.get('from')==='root-review' && !p.has('persona') ||
        p.has('account') && !['merchant','dual','multi'].includes(p.get('account')) ||
        ['as','role'].some(k=>p.has(k) && p.get(k)!=='merchant') ||
        p.has('mode') && p.get('mode')!=='merchant' && !(p.get('from')==='root-review' && p.get('mode')==='customer' && merchant.includes(p.get('persona')))) return false;
    return !['permission','unauthorized','guest','pending','rejected','suspended','blocked','denied','locked'].includes(p.get('state'));
  }
  function save(enabled,raw,consent) {
    if (!eligible()) throw Error('تعديل التوصيل متاح لصاحب المتجر المقبول فقط.');
    if (!navigator.onLine) throw Error('لا يوجد اتصال. لم يتغيّر إعداد المتجر.');
    const prior=read('nash',true);
    const threshold=enabled?parse(raw):prior.threshold;
    if (threshold===null) throw Error('أدخل مبلغًا من صفر فأكثر، حتى ثلاث منازل عشرية.');
    if (enabled && !threshold && !consent) throw Error('أكّد تحمّل حصة متجرك لكل طلب قبل الحفظ.');
    try { sessionStorage.setItem(key,JSON.stringify({tr:'nash',currency:'JOD',enabled:!!enabled,threshold})); }
    catch { throw Error('تعذّر حفظ التغيير. تحقّق من مساحة التخزين في هذا التبويب.'); }
    return {enabled,threshold};
  }
  function quote(tr,subtotal,fee=sampleFee,settings=read(tr)) {
    const {enabled,threshold}=settings;
    const value=fils(subtotal),charge=fils(fee),limit=fils(threshold);
    const free=enabled && value>=limit;
    const remaining=enabled?Math.max(0,limit-value)/1000:0;
    const progress=!enabled?0:free?100:Math.min(99,Math.floor(100*value/limit));
    return {...settings,subtotal:value/1000,remaining,free,fee:charge/1000,customer:free?0:charge/1000,merchant:free?charge/1000:0,progress};
  }
  function bill(rows,feeByStore=sampleFee) {
    const byStore=new Map(),missing=[];
    for (const row of rows) {
      const product=retailCatalog.find(row.id);
      if (!product || !TR[product.tr] || !Number.isSafeInteger(row.qty) || row.qty<1) {missing.push(row);continue;}
      if (!byStore.has(product.tr)) byStore.set(product.tr,new Map());
      const store=byStore.get(product.tr);
      const unit=product.offer?.price ?? product.price;
      const qty=product.cond==='used'?1:(store.get(product.id)?.qty || 0)+row.qty;
      const amount=fils(unit)*qty;
      if (!Number.isSafeInteger(amount)) {missing.push(row);continue;}
      store.set(product.id,{id:product.id,qty,unit,total:amount/1000,product});
    }
    const groups=[];
    for (const [tr,map] of byStore) {
      const items=[...map.values()];
      if (!items.length) continue;
      const subtotal=items.reduce((sum,item)=>sum+fils(item.total),0)/1000;
      const fee=typeof feeByStore==='function'?feeByStore(tr,subtotal):typeof feeByStore==='number'?feeByStore:feeByStore[tr];
      groups.push({tr,items,...quote(tr,subtotal,fee)});
    }
    const subtotal=groups.reduce((sum,g)=>sum+fils(g.subtotal),0);
    const delivery=groups.reduce((sum,g)=>sum+fils(g.customer),0);
    const ok=!missing.length && !groups.some(g=>g.unavailable) && Number.isSafeInteger(subtotal+delivery);
    return {ok,groups,missing,subtotal:subtotal/1000,delivery:delivery/1000,total:(subtotal+delivery)/1000};
  }
  function watch(refresh) {
    const signature=()=>JSON.stringify(read('nash'));
    let saved=signature();
    const sync=()=>{
      if (document.hidden) return;
      const current=signature();
      if (saved===current) return;
      saved=current;
      refresh();
    };
    const controller=new AbortController();
    const options={signal:controller.signal};
    for (const event of ['focus','pageshow','storage']) window.addEventListener(event,sync,options);
    document.addEventListener('visibilitychange',sync,options);
    return ()=>controller.abort();
  }
  return {read,save,parse,eligible,quote,bill,money,watch};
})();
