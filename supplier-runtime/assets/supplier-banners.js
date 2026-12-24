'use strict';

// Advertising uses a bundled image, quantities and listing IDs only.
// Resolve current availability on each read. A campaign never writes pricing or orders.
window.supplierBanners = (() => {
  const params = new URLSearchParams(location.search);
  const namespace = SparyRoleContext.namespace();
  const key = 'spary-supplier-banners-v1' + (params.get('scenario') === 'active' ? ':active' : '') + namespace;
  const {today,validDate} = listingPricing;
  const positive = n => Number.isSafeInteger(n) && n > 0;
  const valid = row => row && typeof row.id === 'string' && /^[a-f0-9-]{36}$/.test(row.id) &&
    positive(row.buy) && positive(row.get) && positive(row.buy + row.get) &&
    validDate(row.start) && validDate(row.end) && row.start <= row.end &&
    Array.isArray(row.parts) && row.parts.length && row.parts.every(positive) &&
    new Set(row.parts).size === row.parts.length && typeof row.stopped === 'boolean';
  const image = 'supplier-cover.webp';
  const active = row => row.status === 'approved' && row.image === image &&
    !row.stopped && row.start <= today() && today() <= row.end;
  const current = () => !SparyRoleContext.signedOut() && namespace === SparyRoleContext.namespace() &&
    params.getAll('scenario').length < 2 && !document.documentElement.hidden;
  function read() {
    try {
      const rows = JSON.parse(sessionStorage.getItem(key) ?? '[]');
      // Older local ads have no moderation decision. Never infer approval.
      if (Array.isArray(rows) && rows.every(valid)) return rows.map(row=>({status:'pending',...row}));
    } catch {}
    throw Error('تعذّر فتح البانرات المحفوظة في هذا التبويب.');
  }

  const changed = () => window.dispatchEvent(new Event('supplier-banners-changed'));
  addEventListener('storage',e=>{
    if (!e.key || e.key === key || e.key.startsWith('spary-supplier-listings-')) changed();
  });
  function nextDay() {
    const midnight = new Date();
    midnight.setHours(24,0,0,0);
    setTimeout(()=>{changed();nextDay();},midnight.getTime()-Date.now()+50);
  }
  nextDay();

  function visible() {
    if (!current() || !window.SparyShopping?.supplyEligible()) return [];
    try {
      const live = read().filter(active);
      if (!live.length) return [];
      const products = supplyMarket.catalog().supplierProducts.filter(p=>p.supplierId === 'wasla');
      return live.map(({id,buy,get,start,end,parts})=>({
        id,buy,get,start,end,image,items:products.filter(p=>parts.includes(Number(p.id.slice('wasla-'.length))))
      })).filter(row=>row.items.length);
    } catch { return []; }
  }
  if (!document.querySelector('#supplier-offers-app')) return {visible};

  function own() {
    if (!current()) throw Error('تحقّق من حساب المورّد قبل المتابعة.');
    return read();
  }
  function save(rows) {
    if (!navigator.onLine) throw Error('تحقّق من الاتصال ثم أعد المحاولة.');
    try { sessionStorage.setItem(key,JSON.stringify(rows)); }
    catch { throw Error('تعذّر حفظ البانرات. تحقّق من مساحة التخزين.'); }
    changed();
  }
  function submit({buy,get,end,parts}) {
    const rows = own();
    const row = {id:crypto.randomUUID(),buy,get,start:today(),end,parts,image,status:'pending',stopped:false};
    if (!valid(row)) throw Error('تحقّق من الكميات والأصناف وتاريخ انتهاء البانر.');
    if (parts.length>50) throw Error('اختر حتى 50 صنفًا للبانر.');
    const products = supplierListings.offers();
    if (supplierListings.notice() || parts.some(id=>!products.some(p=>p.id === id && p.status === 'published')))
      throw Error('تغيّرت الأصناف المتاحة. أعد فتح قائمة البانرات.');
    save([row,...rows]);
    return row.id;
  }
  function stop(id) {
    const rows = own();
    const row = rows.find(r=>r.id === id);
    if (!row || !active(row)) throw Error('لم يعد البانر ساريًا.');
    row.stopped = true;
    save(rows);
  }
  // Only the standalone review panel drives these isolated tab examples.
  const review = params.get('scenario')==='active' && window===window.top &&
    !params.has('embedded') && document.querySelector('#banner-review');
  const pending = row => row.status==='pending' && !row.stopped && row.end>=today() && row.image===image;
  function showReview(rows=[]) {
    if (!review) return;
    const row=rows.find(pending);
    review.hidden=!row;
    if (!row) return;
    review.dataset.id=row.id;
    review.querySelector('span').textContent=`أحدث تقديم معلّق · ${row.buy} + ${row.get} حتى ${row.end}`;
    review.querySelector('[role=alert]').textContent='';
  }
  if (review) {
    review.addEventListener('click',event=>{
      const decision=event.target.closest('[data-review]')?.dataset.review;
      if (!['approved','rejected'].includes(decision) || review.hidden) return;
      try {
        const rows=own();
        const row=rows.find(item=>item.id===review.dataset.id);
        if (!row || !pending(row))
          throw Error('لم يعد هذا المثال بانتظار المراجعة.');
        row.status=decision;
        if (decision==='rejected') row.reason='راجع الكميات المعلنة وتطابقها مع البونص على الأصناف المختارة.';
        save(rows);
      } catch (error) { review.querySelector('[role=alert]').textContent=error.message; }
    });
  }
  return {own,active,submit,stop,image,showReview};
})();
