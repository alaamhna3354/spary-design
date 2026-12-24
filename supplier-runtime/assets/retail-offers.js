'use strict';

// Preview only. Public listings have numeric IDs owned by nash. The older
// merchant-only samples have separate string IDs, never inferred from a name.
window.retailOffers = (() => {
  const params = new URLSearchParams(location.search);
  const merchant = 'nash';
  const shared = [1,9,14,12,18];
  const context = () => {
    const persona=params.get('persona') || window.sparyReviewContext?.().persona;
    return ['customer-merchant','customer-merchant-supplier','customer-merchant-provider','customer-merchant-supplier-provider'].includes(persona) ? persona : 'merchant-preview';
  };
  const seller = !!document.querySelector('#merchant-commercial-app[data-screen="MER-10"]');
  const eligible = seller && !params.getAll('merchant').some(tr=>tr!==merchant) &&
    (!params.has('persona') || ['customer-merchant','customer-merchant-supplier','customer-merchant-provider','customer-merchant-supplier-provider'].includes(params.get('persona'))) &&
    (!params.has('as') || params.get('as')==='merchant') &&
    !['locked','permission','unauthorized'].includes(params.get('state')) &&
    (!params.has('grant') ? !['expired','free'].includes(params.get('plan')) : params.get('grant')==='active');
  const key = id => 'spary-retail-offers-v1:nash' + (shared.includes(id) ? '' : ':'+context()+(window.SparyRoleContext?.namespace() || ''));
  const samples = [
    {id:'oil-filter',name:'فلتر زيت المحرك',fit:'Toyota Corolla 2015–2018',illustration:'oil-filter',original:14},
    {id:'mirror-left',name:'مرآة جانبية يسار',fit:'Kia Rio 2011–2015',drawing:'mirror',original:68},
    {id:'car-camera',name:'كاميرا سيارة',fit:'قطعة عامة',image:'parts/dashcam.webp',original:45},
    {id:'headlight',name:'مصباح أمامي يمين',fit:'Hyundai Elantra 2011–2015',image:'offer-headlight.webp',original:95,price:79,ends:'2026-11-30'},
    {id:'shock',name:'مساعدات أمامية',fit:'Kia Sportage 2016–2019',image:'offer-shock.webp',original:338,price:309,ends:'2026-12-15'}
  ];
  function items() {
    const products = window.merchantListings.published(merchant)
      .filter(p=>p.tr===merchant && p.status==='published' && Number.isSafeInteger(p.id) && p.price>0)
      .map(p=>{
        const reference = shared.includes(p.id) && L.find(item=>item.id===p.id && item.tr===merchant);
        const name = reference && NAMES.find(n=>n.id===reference.n);
        const previous = reference && Number(p.price)===reference.price && reference.offer;
        return {id:p.id,original:Number(p.price),name:p.name || name?.name,fit:p.fit || reference?.cars || '',
          oem:p.oem || reference?.oem || '',brand:p.brand || reference?.brand || '',shared:!!reference,
          image:reference?.pic,drawing:name?.img,bg:reference?.bg,price:previous?.price,ends:previous?.endsAt};
      });
    return seller ? [...samples,...products] : products.filter(p=>p.shared);
  }
  const same = (item,id) => item.id===id && item.tr===merchant;
  function records(storageKey) {
    try {
      const data = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
      if (Array.isArray(data) && data.every(item=>item && item.tr===merchant && item.id && item.original>0 &&
          item.price>0 && item.price<item.original && (item.ends==='' || listingPricing.validDate(item.ends)))) return data;
    } catch {}
    throw Error('تعذّر فتح عروض هذا التبويب. تحقّق من أذونات التخزين ثم أعد المحاولة.');
  }
  function entry(item,stored) {
    const record = stored.find(row=>same(row,item.id));
    const source = record || item;
    const valid = source.original===item.original && source.price>0 && source.price<item.original;
    const ends = valid ? source.ends || '' : '';
    const status = !valid ? 'available' : source.stopped ? 'stopped' : listingPricing.active(ends) ? 'active' : 'expired';
    return {...item,tr:merchant,price:valid?source.price:null,mode:valid && source.mode==='percent'?'percent':'price',
      percent:valid?source.percent || null:null,ends,status,revision:record?.revision || 0,updated:record?.updated || 0};
  }
  function list() {
    if (!eligible) return [];
    const store = new Map();
    return items().map(item=>{
      const group = key(item.id);
      if (!store.has(group)) store.set(group,records(group));
      return entry(item,store.get(group));
    }).sort((a,b)=>b.updated-a.updated);
  }
  function read(id,tr) {
    if (tr!==merchant || (!seller && !shared.includes(id))) return null;
    try {
      const item = items().find(p=>p.id===id);
      return item ? entry(item,records(key(id))) : null;
    } catch { return null; }
  }
  function locked(id,tr) {
    if (tr!==merchant || !Number.isSafeInteger(id)) return null;
    const item=records(key(id)).find(row=>same(row,id));
    return item && !item.stopped && listingPricing.active(item.ends) ? {original:item.original} : null;
  }
  function calculate(item,mode,value) {
    const raw = String(value || '').trim().replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15).replace(/[٫,]/g,'.');
    const amount = /^\d+(?:\.\d{1,3})?$/.test(raw) ? Number(raw) : 0;
    if (!amount || !['price','percent'].includes(mode)) return null;
    const price=mode==='percent' ? listingPricing.quote({basePrice:item.original,discount:amount},1).unit : amount;
    if (!(price>0 && price<item.original)) return null;
    return {price,mode,percent:mode==='percent' ? amount : null};
  }
  function save(snapshot,change) {
    if (!eligible || snapshot?.tr!==merchant) throw Error('إدارة العروض غير متاحة لهذا الحساب.');
    if (!navigator.onLine || params.get('state')==='offline') throw Error('عُد إلى الاتصال قبل حفظ العرض.');
    const source=items().find(item=>item.id===snapshot.id);
    const store=key(snapshot.id), rows=records(store);
    const current=source && entry(source,rows);
    if (!current || snapshot.original!==current.original || snapshot.status!==current.status || snapshot.revision!==current.revision)
      throw Error('تغيّرت القطعة أو حالة العرض. أعد فتح القائمة قبل المتابعة.');
    const stop=!!change.stop;
    if (stop && current.status!=='active') throw Error('العرض غير سارٍ.');
    const ends=stop ? current.ends : change.ends;
    if (typeof ends!=='string' || !listingPricing.active(ends)) throw Error('اختر اليوم أو تاريخًا لاحقًا، أو اختر «لا ينتهي».');
    const next=stop ? current : calculate(current,change.mode,change.value);
    if (!next) throw Error('حدّد سعر عرض موجبًا أقل من سعر القطعة.');
    if (current.status==='active' && (current.price!==next.price || current.mode!==next.mode || current.percent!==next.percent))
      throw Error('أوقف العرض قبل تغيير السعر.');
    const record={id:current.id,tr:merchant,original:current.original,price:next.price,mode:next.mode,percent:next.percent,
      ends,stopped:stop,revision:current.revision+1,updated:Date.now()};
    try { sessionStorage.setItem(store,JSON.stringify([record,...rows.filter(row=>!same(row,record.id))])); }
    catch { throw Error('تعذّر حفظ العرض. تحقّق من مساحة التخزين وأذونات هذا التبويب.'); }
    return entry(source,[record]);
  }
  return seller ? {read,eligible,list,calculate,save,persona:context()} : {read,locked};
})();
