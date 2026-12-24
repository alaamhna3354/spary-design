/* Local review state only. No order, payment or role is authorized by this prototype. */
(() => {
  const source = new URL(document.currentScript.src);
  const root = new URL('../', source);
  const params = new URLSearchParams(location.search);
  const context = ['persona', 'account', 'role', 'mode', 'embedded'];
  const scope = () => params.get('persona') || (params.get('state')==='guest'?'guest':new URLSearchParams(location.hash.slice(1)).get('as')) || (params.get('account') === 'dual' ? 'customer-merchant' : 'customer');
  const retailScenario=params.getAll('scenario').length===1 && params.get('role')!=='merchant' &&
    params.get('account')!=='merchant' && ['active','price','missing','shipping','lost'].includes(params.get('scenario'))
      ? params.get('scenario') : '';
  const wholesale=key=>['supply','supplyOrder','supplyHistory'].includes(key);
  const merchantRoles=['customer-merchant','customer-merchant-supplier','customer-merchant-provider','customer-merchant-supplier-provider'];
  const scenario=params.getAll('scenario').length===1 && ['active','tiers','price','gift','missing','blocked','lost','validation'].includes(params.get('scenario'))?params.get('scenario'):'';
  // An unscoped standalone example may assume a merchant only in a fresh
  // preview. A navigation missing a parameter must not elevate a known guest.
  const supplyContextKey='spary-flow:supply-preview-context';
  const explicitPersona=params.get('persona') || new URLSearchParams(location.hash.slice(1)).get('as');
  let activePersona='';
  function rememberPersona(value) {
    activePersona=merchantRoles.includes(value)?value:'guest';
    try { sessionStorage.setItem(supplyContextKey,activePersona); } catch {}
  }
  function supplyScope() {
    if (activePersona) return activePersona;
    try { return sessionStorage.getItem(supplyContextKey) || 'customer-merchant'; }
    catch { return 'customer-merchant'; }
  }
  const denied=['permission','unauthorized','guest','denied','locked','pending'].includes(params.get('state'));
  if (denied && explicitPersona || params.get('as')==='customer' || params.get('from')==='root-review' && !explicitPersona) rememberPersona('guest');
  else if (explicitPersona) rememberPersona(explicitPersona);
  document.addEventListener('spary:rolechange',event=>{
    const {role,capabilities,mode}=event.detail || {};
    rememberPersona(denied || mode && mode!=='merchant' || capabilities && !capabilities.includes('merchant')?'guest':role);
  });
  function canReadSupplyOrders() {
    const url=new URL(location.href), q=url.searchParams;
    if (['persona','role','mode','as','account','state','specialty'].some(key=>q.getAll(key).length>1)) return false;
    if (denied || q.get('from')==='root-review' && !q.has('persona')) return false;
    if (!merchantRoles.includes(supplyScope()) || window.SparyRoleContext?.resolve(supplyScope())!==supplyScope() ||
        q.has('persona') && !merchantRoles.includes(q.get('persona')) ||
        q.has('as') && q.get('as')!=='merchant' ||
        q.has('account') && !['merchant','dual'].includes(q.get('account')) ||
        ['permission','unauthorized','guest','locked','denied','pending'].includes(q.get('state'))) return false;
    if (/\/MER-(11|12|13|14)-/.test(url.pathname) || /\/CUS-05-/.test(url.pathname)) {
      if (['role','mode'].some(key=>q.has(key) && q.get(key)!=='merchant')) return false;
      if (/\/CUS-05-/.test(url.pathname) && q.get('role')!=='merchant' && q.get('account')!=='merchant') return false;
      return true;
    }
    if(typeof S==='undefined' || !S.logged)return false;
    if(S.store && S.mode==='store' && S.page==='home'){
      const current=window.sparyReviewContext?.();
      return current?.persona===supplyScope() && current.mode==='merchant' && current.capabilities?.includes('merchant');
    }
    return S.cartRole==='merchant' && S.page==='cart';
  }
  const buyerScope=()=>canReadSupplyOrders()?supplyScope():null;
  const specialtyAccess=()=>canReadSupplyOrders()?window.SparySpecialties?.access(supplyScope()):null;
  const supplyEligible=()=>!!specialtyAccess()?.allowed;
  const supplyKey=(persona,key,example=scenario)=>'spary-flow:'+persona+(window.SparyRoleContext?.namespace()||'')+':'+(example?'supply-sample:'+example+':':'')+key;
  const storageName = key => wholesale(key)
    ? supplyKey(supplyScope(),key)
    : 'spary-flow:'+scope()+(scope()==='guest'?'':window.SparyRoleContext?.namespace()||'')+':'+(retailScenario && ['basket','order','removed','checkout'].includes(key)
      ? retailScenario==='active'?'retail-sample:':'retail-sample:'+retailScenario+':' : '')+key;
  const retailKey=()=>storageName('checkout');
  // After the first review, basket and receipts share one session record. A
  // single successful write consumes the basket, even if the response is lost.
  function retailRecord() {
    const stored=sessionStorage.getItem(retailKey());
    if (stored===null) return null;
    const record=JSON.parse(stored);
    if (!Array.isArray(record?.basket) || !Array.isArray(record.removed) || !Array.isArray(record.orders)) throw Error();
    return record;
  }
  // A shared preview link must not transport or overwrite any wholesale cart.
  if (['supply','supplyOrder','supplyHistory'].some(key=>params.has(key))) {
    const clean=new URL(location.href);
    for (const key of ['supply','supplyOrder','supplyHistory']) {params.delete(key);clean.searchParams.delete(key);}
    try {history.replaceState(history.state,'',clean);} catch {}
  }
  const imported = new Set();
  function validItems(items) {
    const rows=new Map();
    if (Array.isArray(items)) for (const item of items) {
      if (!Number.isSafeInteger(item?.id) || !Number.isSafeInteger(item.qty) || item.qty<1) continue;
      const used=window.retailCatalog?.find(item.id)?.cond==='used';
      const qty=used?1:item.qty+(rows.get(item.id)?.qty || 0);
      if (Number.isSafeInteger(qty)) rows.set(item.id,{id:item.id,qty});
    }
    return [...rows.values()];
  }
  function supplyProduct(item) {
    if (!item.product) return undefined;
    const product = {...item.product};
    // Earlier preview links assigned generic photos to illustrated products.
    if (!product.illustration && item.id >= 1004 && item.id <= 1012 && /^(hero-pads|offer-(shock|headlight))\.webp$/.test(product.pic)) {
      product.illustration = item.id === 1010 ? 'oil-filter' : 'sup-' + (item.id - 1000);
      delete product.pic;
    }
    if (typeof product.pic !== 'string' || !/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:webp|png|jpe?g)$/i.test(product.pic)) delete product.pic;
    return product;
  }
  const normalize = (key, value) => {
    if (key === 'basket') return Array.isArray(value) ? validItems(value) : null;
    if (key === 'order') return value && Array.isArray(value.items) ? {items:validItems(value.items)} : null;
    if (key === 'supply' || key === 'supplyOrder') {
      if (!Array.isArray(value)) return null;
      return value.filter(group => group && /^[a-zA-Z0-9-]+$/.test(group.id) && Array.isArray(group.items)).map(group => ({
        ...group, items: group.items.filter(item => Number.isSafeInteger(item?.id) && Number.isSafeInteger(item.qty) && item.qty>0 && item.qty<=9999 && Number.isInteger(item.min) && item.min > 0 && Array.isArray(item.tiers) && item.tiers.length && item.tiers.every(tier => Array.isArray(tier) && Number.isInteger(tier[0]) && tier[0] > 0 && Number.isFinite(tier[1]) && tier[1] >= 0)).map(item => ({...item, product:supplyProduct(item)}))
      })).filter(group => group.items.length);
    }
    return value;
  };
  // The receipt is authoritative. If a tab closes before basket cleanup,
  // its already-submitted batch is not presented for a second checkout.
  function storedSupply() {
    if (!supplyEligible()) throw Error('افتح التوريد من حساب تاجر مقبول.');
    try {
      const orders=JSON.parse(sessionStorage.getItem(storageName('supplyHistory')) ?? '[]');
      const raw=JSON.parse(sessionStorage.getItem(storageName('supply')) ?? 'null');
      const groups=normalize('supply',raw);
      if (!Array.isArray(orders) || orders.some(o=>!o?.token || !Array.isArray(o.lines) || !o.lines.length) ||
          raw!==null && (!groups || groups.length!==raw.length || groups.some((g,i)=>g.items.length!==raw[i].items.length)))
        throw Error();
      const cart=groups?.filter(g=>!orders.some(o=>o.token===g.batch)) ?? null;
      return {cart,orders};
    } catch { throw Error('تعذّر فتح بيانات التوريد في هذا التبويب. لم نغيّر السلة أو الطلبات.'); }
  }
  function supplyState() {
    const data=storedSupply();
    if(!data.cart?.length)return data;
    const live=window.supplyMarket?.catalog().supplierProducts || [];
    for (const group of data.cart) {
      group.items=group.items.map(item=>{
        const key=item.listingId || 'sup-'+(item.id-1000);
        if(live.some(p=>p.supplierId===group.id && p.id===key))return item;
        return {id:item.id,qty:0,restricted:true};
      });
      if(group.items.every(item=>item.restricted)){
        group.name='أصناف غير متاحة';
        group.area='';
      }
    }
    return data;
  }
  function storeCart(groups) {
    const {cart,orders}=storedSupply();
    const next=groups.map(group=>{
      const prior=cart?.find(g=>g.id===group.id);
      if (group.batch && (orders.some(o=>o.token===group.batch) || group.batch!==prior?.batch)) throw Error();
      const items=group.items.map(row=>{
        if(!row.restricted)return row;
        const original=prior?.items.find(i=>i.id===row.id);
        if(!original)throw Error();
        return original;
      });
      return {...group,name:prior?.name || group.name,area:prior?.area || group.area,items,batch:prior?.batch || crypto.randomUUID()};
    });
    sessionStorage.setItem(storageName('supply'),JSON.stringify(next));
    next.forEach((g,i)=>groups[i].batch=g.batch);
    return true;
  }
  function saveReceipt(order,acknowledge=false) {
    const {cart,orders}=storedSupply();
    const prior=orders.find(o=>o.token===order.token);
    if (acknowledge && prior) prior.unverified=false;
    else {
      if (prior) return prior;
      if (acknowledge || !cart?.some(g=>g.id===order.supplierId && g.batch===order.token))
        throw Error('تغيّرت السلة. افتحها مجددًا وراجع الطلب.');
      const current=supplyState().cart.find(g=>g.batch===order.token);
      if(!current || current.items.length!==order.lines.length ||
         current.items.some(item=>item.restricted || !order.lines.some(l=>l.id===item.id && l.listingId===item.listingId)))
        throw Error('تغيّرت إتاحة الأصناف. راجع السلة قبل التأكيد.');
      orders.unshift(order);
    }
    try { sessionStorage.setItem(storageName('supplyHistory'),JSON.stringify(orders)); }
    catch { throw Error('تعذّر حفظ الطلب. تحقّق من مساحة التخزين في هذا التبويب ثم أعد المحاولة.'); }
    if (!acknowledge) {
      try { sessionStorage.setItem(storageName('supply'),JSON.stringify(cart.filter(g=>g.batch!==order.token))); }
      catch { /* supplyState excludes confirmed batches even when cleanup fails. */ }
    }
    return prior || order;
  }
  const read = (key, fallback = null) => {
    if (key==='supplyHistory' && canReadSupplyOrders()) {
      try{return JSON.parse(sessionStorage.getItem(storageName(key)) ?? '[]');}catch{return fallback;}
    }
    if (wholesale(key) && !supplyEligible()) return fallback;
    try {
      if (key==='supply') {
        const {cart}=supplyState();
        if (cart?.some(group=>!group.batch)) storeCart(cart);
        return cart ?? fallback;
      }
      if (key==='checkout') return fallback;
      if (key==='basket' || key==='removed') {
        const record=retailRecord();
        if (record) return normalize(key,record[key]) ?? fallback;
      }
      const storageKey = storageName(key);
      if (!imported.has(storageKey)) {
        imported.add(storageKey);
        if (params.has(key) && key==='basket' && params.getAll(key).length===1) {
          try {
            if (sessionStorage.getItem(storageKey)===null)
              sessionStorage.setItem(storageKey,JSON.stringify(validItems(JSON.parse(params.get(key)))));
          } catch {}
        }
      }
      const raw = sessionStorage.getItem(storageKey);
      return normalize(key, JSON.parse(raw)) ?? fallback;
    }
    catch { return fallback; }
  };
  const save = (key, value) => {
    if (wholesale(key)) {
      if (!supplyEligible()) return false;
      if (key==='supplyHistory') return false;
      try {
        if (key==='supply') return storeCart(value);
        sessionStorage.setItem(storageName(key),JSON.stringify(value));
        return true;
      }
      catch { return false; }
    }
    if (key==='checkout' || key==='order') return false;
    try {
      if (key==='basket') value=validItems(value);
      if (key==='basket' || key==='removed') {
        const record=retailRecord();
        if (record) {
          if (JSON.stringify(record[key])===JSON.stringify(value)) return true;
          if (key==='basket') record.review=null;
          record[key]=value;
          sessionStorage.setItem(retailKey(),JSON.stringify(record));
          return true;
        }
      }
      sessionStorage.setItem(storageName(key),JSON.stringify(value));
      imported.add(storageName(key));
      return true;
    } catch { return false; }
  };
  function supplyQuote(entry,paid=entry.qty) {
    if (!window.listingPricing || !entry.terms || !supplyEligible() ||
        !window.supplyMarket?.catalog().supplierProducts.some(p=>p.id===entry.listingId)) return null;
    const terms=entry.terms;
    return listingPricing.quote({...terms,
      pricingActive:terms.pricingActive && listingPricing.active(terms.pricingExpiry),
      bonusActive:terms.bonusActive && listingPricing.active(terms.bonusExpiry)},paid);
  }
  function addSupply(supplier,entry) {
    if (!supplyEligible() || !navigator.onLine || ['offline','error','loading'].includes(params.get('state')))
      throw Error('افتح السوق بحساب تاجر مقبول بعد عودة الاتصال.');
    const groups=supplyState().cart || [];
    let group=groups.find(g=>g.id===supplier.id);
    if (!group) {group={...supplier,items:[]};groups.push(group);}
    const index=group.items.findIndex(r=>r.listingId===entry.listingId ||
      !r.listingId && entry.listingId.startsWith('sup-') && r.id===entry.id);
    const qty=entry.qty+(group.items[index]?.qty || 0);
    const quote=supplyQuote(entry,qty);
    if (qty>9999 || !quote?.ok) throw Error('تحقّق من الكمية الإجمالية للصنف في السلة.');
    // If terms changed since the first addition, keep its original quote
    // for the cart's before/after comparison on the entire paid quantity.
    const original=group.items[index];
    const row={...(original?.terms?original:entry),qty};
    if (index<0) group.items.push(row);
    else group.items[index]=row;
    if (!save('supply',groups)) throw Error('تعذّر حفظ سلة التوريد في هذا التبويب. تحقّق من أذونات التخزين والمساحة.');
    return row;
  }
  const url = (path, extra = {}) => {
    const target = new URL(path, root);
    target.searchParams.set('persona', scope());
    context.forEach(key => { if (params.has(key)) target.searchParams.set(key, params.get(key)); });
    Object.entries(extra).forEach(([key, value]) => { if (value !== undefined && value !== null) target.searchParams.set(key, String(value)); });
    if (extra.from==='cart' && params.get('state')==='guest') target.searchParams.set('cartState','guest');
    const market = /\/MER-(11|12|13|14)-/.test(target.pathname) || target.searchParams.get('role')==='merchant';
    if (market) {
      if (params.get('frame')==='1') target.searchParams.set('embedded','1');
      target.searchParams.set('persona',supplyScope());
      if (/\/MER-12-/.test(target.pathname) && extra.created && extra.order && supplyEligible()) {
        const receipt=supplyState().orders.find(o=>o.id===String(extra.order));
        if (receipt) target.searchParams.set('ref',receipt.token);
      }
      if (params.get('state')==='no-specialty') target.searchParams.set('specialty','none');
      else if (params.has('specialty'))target.searchParams.set('specialty',params.get('specialty'));
      if (scenario) target.searchParams.set('scenario',scenario);
    } else {
      if (retailScenario && (/\/(CUS-(03|04|05|06|07|14)|SH-06|MER-03)-/.test(target.pathname) || extra.screen==='auth'))
        target.searchParams.set('scenario',retailScenario);
      if (params.get('frame')==='1' && /\/CUS-(05|06|07)-/.test(target.pathname)) target.searchParams.set('embedded','1');
      if (extra.order && /\/CUS-0[67]-/.test(target.pathname)) {
        const order=window.retailOrders?.get(extra.order);
        if (order) target.searchParams.set('ref',order.token);
      }
    }
    if(extra.screen==='auth') for(const key of ['kind','terms','privacy']){
      if(params.getAll(key).length===1 && ['new','updated','returning','1','2'].includes(params.get(key)))
        target.searchParams.set(key,params.get(key));
    }
    target.searchParams.delete('basket');
    target.searchParams.delete('address');
    target.searchParams.delete('supply');
    target.searchParams.delete('supplyOrder');
    target.searchParams.delete('supplyHistory');
    return target.href;
  };
  const go = (path, extra) => location.assign(url(path, extra));
  const basket = fallback => {
    const value = read('basket', fallback);
    return Array.isArray(value) ? value : fallback;
  };
  function retailLogin() {
    if (scope()!=='guest') return;
    const rows=read('basket',null), removed=read('removed',[]);
    const oldKeys=['basket','removed'].map(storageName);
    params.set('persona','customer');
    params.delete('state');
    if (rows && save('basket',rows) && save('removed',removed)) {
      // Keep a tombstone so an old guest URL cannot re-import its contents.
      try { oldKeys.forEach(key=>sessionStorage.setItem(key,'[]')); } catch {}
    }
  }
  window.SparyShopping = { read, save, url, go, basket, retailLogin, retailScope:scope, retailKey, retailScenario, supplyEligible, supplyQuote, addSupply, supplyState, saveReceipt,
    supplyKey,buyerScope,specialtyAccess,canReadSupplyOrders };
})();
