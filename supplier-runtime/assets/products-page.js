/* CUS-14 products directory. The page owns the catalog surface while reusing
   the shared search, catalog, identity, and interaction helpers. */
function productsPageHero(){
 const basis=productsNear.active();
 const context=basis?.mode==='demo'?'الموقع التجريبي':basis?.gov||S.gov;
 return `<header class="surface-page-hero surface-page-hero--products products-page-hero"><div class="surface-page-top"><button class="surface-top-action" data-action="back" aria-label="رجوع">${ic('back')}</button><div class="surface-page-brand surface-page-brand--page-title">${mark(24)}<span>القطع</span></div><button class="surface-top-action surface-top-action--accent" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div><div class="surface-page-copy"><h1>كل القطع.<br><em>اختار الصح.</em></h1><p>قطع جديدة ومستعملة من تجّار الأردن، مع بحث يساعدك توصل للأنسب لسيارتك.</p></div><button class="surface-page-context products-page-context" data-action="${basis?'near-context':'location'}" aria-haspopup="dialog"><span class="surface-page-context__icon">${ic('pin',17)}</span><span class="surface-page-context__copy"><small>${basis?'ترتيب الأقرب حسب':'محافظتك'}</small><b>${esc(context)}</b></span>${ic('down',15)}</button></header>`;}

function isPublicStorePage(){return S.page==='store';}
function publicStoreId(){return isPublicStorePage()?S.publicStoreId:(S.query?.tr||'');}
const MERCHANT_ADS_STORAGE_KEY='spary-merchant-ads-v1';
const STORE_ADS_FALLBACK={
 nash:[
  {id:'nash-demo-1',title:'اشترِ 5 قطع واحصل على خصم 2%',description:'عرض خاص على طلباتك من متجر النشامى.',image:'offers/offer-2.webp',status:'active'},
  {id:'nash-demo-2',title:'قطعك الكورية أقرب',description:'تصفّح القطع المنشورة واطلبها مع توصيل Spary.',image:'offers/offer-3.webp',status:'active'}
 ]
};
let storeAdIndex=0;
function readStoreAds(id){try{const saved=JSON.parse(localStorage.getItem(MERCHANT_ADS_STORAGE_KEY)||'null');if(saved&&Array.isArray(saved[id]))return saved[id].filter(ad=>ad&&ad.status!=='paused');}catch{}return (STORE_ADS_FALLBACK[id]||[]).slice();}
function storeAdAsset(value){return String(value||'').startsWith('data:')?value:`assets/${value||'offers/offer-2.webp'}`;}
function storeAdvertisingBanner(id){const ads=readStoreAds(id);if(!ads.length)return '';const current=Math.min(storeAdIndex,ads.length-1);return `<section class="store-ads" aria-label="إعلانات ${TR[id]?.name||'المتجر'}" aria-roledescription="عارض شرائح"><div class="store-ads__head"><div><span class="store-ads__eyebrow">من المتجر</span><h2>رسائل <em>لإلك.</em></h2></div><span class="store-ads__count">${current+1} / ${ads.length}</span></div><div class="store-ads__stage">${ads.map((ad,index)=>`<article class="store-ad-slide" data-store-ad-slide="${index}" role="group" aria-roledescription="شريحة" aria-label="${index+1} من ${ads.length}" ${index!==current?'hidden':''}><button type="button" class="store-ad-slide__button" data-action="store-ad-open" aria-label="${esc(ad.title)}"><div class="store-ad-slide__copy"><span>إعلان من ${esc(TR[id]?.name||'المتجر')}</span><h3>${esc(ad.title)}</h3><p>${esc(ad.description)}</p><b>تسوّق من المتجر${ic('chev',14)}</b></div><div class="store-ad-slide__media"><img src="${esc(storeAdAsset(ad.image))}" alt="" loading="lazy"></div></button></article>`).join('')}</div>${ads.length>1?`<div class="store-ads__controls"><div class="store-ads__dots" role="group" aria-label="اختيار إعلان المتجر">${ads.map((ad,index)=>`<button type="button" data-action="store-ad-dot" data-id="${index}" aria-label="الإعلان ${index+1}: ${esc(ad.title)}" ${index===current?'aria-current="true"':''}><span></span></button>`).join('')}</div><span>اسحب أو اختر إعلانًا</span></div>`:''}</section>`;}
function changeStoreAd(index){const slides=[...document.querySelectorAll('[data-store-ad-slide]')];if(!slides.length)return;const next=(Number(index)+slides.length)%slides.length;storeAdIndex=next;slides.forEach((slide,i)=>{slide.hidden=i!==next;});document.querySelectorAll('[data-action="store-ad-dot"]').forEach((dot,i)=>{if(i===next)dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current');});const count=document.querySelector('.store-ads__count');if(count)count.textContent=`${next+1} / ${slides.length}`;}
function storePageHero(id){
 const t=TR[id];
 if(!Object.hasOwn(TR,id))return unavailableStore();
 const current=retailDelivery.quote(id,storeCartSum(id));
 const delivery=current.enabled ? deliveryChip(id)+(current.subtotal?
   `<span>${current.free?'بلغت حصتك المجانية':'باقي <bdi dir="ltr">'+price(current.remaining)+'</bdi> د.أ من هذا المتجر'}</span>`:'') :
   `<span>${ic('truck',15)}التوصيل يُحسب حسب منطقتك</span>`;
 return `<header class="store-page-hero"><div class="surface-page-top"><button class="surface-top-action" data-action="back" aria-label="رجوع">${ic('back')}</button><div class="surface-page-brand surface-page-brand--page-title">${mark(24)}<span>المتجر</span></div><button class="surface-top-action surface-top-action--accent" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div><div class="store-page-hero__identity"><div class="store-page-hero__media"><img src="assets/stores/${id}.webp" alt="" onerror="this.closest('.store-page-hero__media').classList.add('is-missing')"><span class="store-page-hero__media-mark">${ic('store',25)}</span></div><div class="store-page-hero__copy"><h1>${t.name}</h1><p>${ic('pin',14)}${t.area}</p><div class="store-page-hero__meta"><span>${ic('star',13)}<b>${t.rating}</b> (${t.count} تقييمًا)</span>${t.agency||S.publicStoreAgency?`<span class="store-page-hero__badge">${ic('check',12)}وكالة معتمدة</span>`:''}</div></div></div><div class="store-page-hero__promise">${delivery}<span>${ic('shield',15)}الطلب والتوصيل عبر Spary</span></div></header>`;
}

function productsMyCarChip(){const c=myCar();if(!S.logged)return '';if(!c)return `<button class="mycar-chip is-empty" type="button" data-action="mycar-add">${ic('car',18)}<span class="mycar-text"><b>أضف سيارتك</b><small>ومنطلّعلك القطع المطابقة لبياناتها</small></span><span class="mycar-plus">${ic('plus',16)}</span></button>`;return `<div class="mycar-row"><button class="mycar-chip" type="button" data-action="products-mycar" aria-label="قطع سيارتي: ${myCarName(c)}">${makeLogo(c.mk)}<span class="mycar-text"><small>سيارتي</small><b>${myCarName(c)}</b></span><span class="mycar-go">قطعها${ic('chev',14)}</span></button><button class="mycar-edit" type="button" data-action="mycar-add" aria-label="غيّر سيارتك">${ic('swap',17)}</button></div>`;}

function productsSearchSheet(){if(S.productsSearchTab==='car'){const c=myCar(),v=S.productsVehicle?.mk?S.productsVehicle:c;if(v){S.mk=v.mk;S.md=v.md;S.yr=v.yr;}}S.tab=S.productsSearchTab;S.q=S.productsQuery;sheet('فلاتر البحث',`<section id="products-search-sheet" class="products-search-sheet unified-search" aria-label="فلاتر البحث ضمن القطع">${productsMyCarChip()}<div class="search-tabs" role="tablist" aria-label="طريقة البحث ضمن القطع" data-active="${S.productsSearchTab}"><span class="tab-ink" aria-hidden="true"></span>${[['name','اسم القطعة','search'],['car','السيارة','car'],['vin','الشاسيه','vin']].map(([id,label,icon])=>`<button id="tab-products-${id}" role="tab" aria-selected="${S.productsSearchTab===id}" aria-controls="search-panel" tabindex="${S.productsSearchTab===id?0:-1}" data-action="products-search-tab" data-value="${id}"><span class="tab-icon">${ic(icon,15)}<i class="tab-fx"></i></span>${label}</button>`).join('')}</div><div id="search-panel" class="search-panel" role="tabpanel" aria-labelledby="tab-products-${S.productsSearchTab}">${searchPanel()}</div></section>`);}

function categoryCarControls(activeCategory){
 if(S.page!=='products'||S.productsQuery||S.productsVehicle?.source==='vin')return '';
 const vehicle=S.productsFilter==='car'?S.productsVehicle:null;
 if(!vehicle&&(!activeCategory||activeCategory.any))return '';
 const car=vehicle?carName(vehicle.mk,vehicle.md):'كل السيارات';
 return `<div class="category-car-controls">
  <h2 class="sr-only" id="products-categories-title">تسوّق حسب الفئة</h2>
  <button type="button" data-action="category-car" data-value="make" aria-haspopup="dialog" aria-label="تغيير السيارة لهذا البحث، ${esc(car)}">${ic('car',17)}<span>${esc(car)}</span>${ic('down',14)}</button>
  ${vehicle?`<button type="button" data-action="category-car" data-value="year" aria-haspopup="dialog" aria-label="سنة الصنع، ${esc(vehicle.yr||'كل السنوات')}"><span>${esc(vehicle.yr||'كل السنوات')}</span>${ic('down',14)}</button>`:''}
 </div>`;
}
function productsCategoryRail(selected='all'){
 const activeCategory=CATS.find(c=>c.id===selected);
 return `<section class="products-categories" aria-labelledby="products-categories-title">${categoryCarControls(activeCategory)||`<div class="products-categories__head"><div><h2 id="products-categories-title">تسوّق حسب الفئة</h2><p>اختار الفئة اللي بدك تشوف قطعها.</p></div><span>${activeCategory?.name||'كل القطع'}</span></div>`}<div class="products-category-rail" role="tablist" aria-label="فئات القطع"><button class="products-category-chip products-category-chip--all ${selected==='all'?'is-active':''}" role="tab" aria-selected="${selected==='all'}" data-action="products-category" data-value="all">${ic('box',19)}<b>كل القطع</b></button>${CATS.map(c=>{const isActive=c.id===selected;return `<button class="products-category-chip ${isActive?'is-active':''}" role="tab" aria-selected="${isActive}" data-action="products-category" data-value="${c.id}"><span class="products-category-chip__media"><img src="${catImg(c)}" alt="" loading="lazy"></span><b>${c.name}</b></button>`;}).join('')}</div></section>`;
}

function productsFitLabel(cars) {
  const source = S.page === 'detail' ? S.back.at(-1)?.page : S.page;
  const isolate = ['home','products','offers','store'].includes(source) || (S.page === 'detail' && !source);
  return isolate ? esc(cars).replace(/\d{4}[–-]\d{4}/g, '<bdi dir="ltr">$&</bdi>') : esc(cars);
}

// Customer name/number search. Use the same interpretation for the live hint
// and for filtering. Never turn typed words into a persistent vehicle filter.
const catalogTerms = (() => {
  const aliases = new Map();
  let longest = 1;
  function add(kind, entry, make) {
    for (const phrase of [entry.name, ...(entry.alt || [])]) {
      const key = partSearch.normalize(phrase);
      longest = Math.max(longest, key.split(' ').length);
      if (!aliases.has(key)) aliases.set(key, []);
      const choices = aliases.get(key);
      if (!choices.some(x => x.entry === entry)) choices.push({ kind, entry, make });
    }
  }
  NAMES.forEach(part => add('part', part));
  MAKES.forEach(make => {
    add('make', make);
    make.models.forEach(model => add('model', model, make));
  });

  return query => {
    const words = partSearch.normalize(query).split(' ');
    const found = {};
    for (let index = 0; index < words.length;) {
      if (/^(19|20)\d{2}$/.test(words[index])) {
        if (found.year) return null;
        found.year = Number(words[index++]);
        continue;
      }
      // Longest complete alias wins, so a model or part can contain spaces.
      let choices;
      let length = Math.min(longest, words.length - index);
      for (; length > 0; length--) {
        choices = aliases.get(words.slice(index, index + length).join(' '));
        if (choices) break;
      }
      // Preserve the entire literal search when any word is unexplained.
      if (!choices) return null;
      const kind = choices[0].kind;
      if (found[kind] || choices.some(x => x.kind !== kind)) return null;
      found[kind] = choices;
      if (kind === 'part') {
        // Keep the customer's exact spelling when replacing only the car.
        const tokens = [...query.matchAll(/\S+/g)].filter(token => partSearch.normalize(token[0]));
        found.partText = query.slice(tokens[index].index, tokens[index + length]?.index).trim();
      }
      index += length;
    }
    if (!found.part && !found.make && !found.model) return null;
    return found;
  };
})();

// A local preview preference only. Never change checkout or services location.
const productsNear = (() => {
  const active = () => S.page === 'products' && S.sort === 'near' && S.productsNear;
  const cancel = '<button type="button" class="secondary" id="near-cancel">إلغاء</button>';
  function open(manual=false) {
    const current = active();
    const provinces = GOVS.map(gov =>
      `<button type="button" data-action="near-governorate" data-value="${esc(gov)}" aria-pressed="${current?.gov===gov}">${esc(gov)}</button>`).join('');
    const content = manual ? `
      <p>تظهر متاجر المحافظة أولًا، وتبقى المتاجر الأخرى في النتائج.</p>
      <div class="location-grid">${provinces}</div>
      <button type="button" class="secondary" id="near-method">رجوع</button>` : `
      <p>المسافات تجريبية. لن نطلب إذن الوصول لموقع جهازك.</p>
      <button type="button" class="primary" id="near-demo">${ic('pin',18)}محاكاة موقعي</button>
      <button type="button" class="secondary" id="near-manual">اختيار المحافظة يدويًا</button>`;
    sheet(manual?'اختر المحافظة':'ترتيب حسب الأقرب', `<div class="catalog-replace products-near">${content}${cancel}</div>`);
    $('#sheet').scrollTop=0;
    $('#near-cancel').onclick=closeSheet;
    if (manual) {
      $('#near-method').onclick=()=>open();
      ($('.products-near [aria-pressed=true]')||$('.products-near .location-grid button')).focus({preventScroll:true});
    } else {
      $('#near-demo').onclick=()=>apply();
      $('#near-manual').onclick=()=>open(true);
    }
  }
  function apply(gov) {
    if (S.page!=='products' || (gov!==undefined && !GOVS.includes(gov))) return;
    S.productsNear = gov===undefined ? {mode:'demo'} : {mode:'manual',gov};
    S.sort='near';
    S.productsState='default';
    closeSheet();
    paint(true);
    revealCatalogResults();
  }
  function compare(a,b) {
    const basis=active();
    if (basis?.mode==='demo') return a.km-b.km;
    const gov=basis?.gov || S.gov;
    return Number(b.gov===gov)-Number(a.gov===gov);
  }
  function status(results) {
    const basis=active();
    if (!basis) return '';
    let label='حسب الموقع التجريبي';
    if (basis.mode==='manual') {
      const province=esc(basis.gov);
      const local=results.some(item=>TR[item.tr].gov===basis.gov);
      label=!local && results.length ? `لا نتائج من ${province}` : `متاجر ${province} أولًا`;
    }
    return `<button type="button" class="products-near-change" data-action="near-change" aria-haspopup="dialog">${ic('pin',16)}<span>${label}</span><b>تغيير</b></button>`;
  }
  function seller(trader) {
    const basis=active();
    if (!basis) return '';
    return basis.mode==='demo'
      ? `<span class="product-card__distance">${ic('pin',14)}على بُعد <bdi dir="ltr">${trader.km}</bdi> كم</span>`
      : `<span class="product-card__province">${ic('pin',14)}${esc(trader.gov)}</span>`;
  }
  return {active,open,apply,compare,status,seller};
})();

function catalogScope() {
  const key = S.page === 'offers' ? 'offer' : 'products';
  const selected = S[key+'Vehicle'];
  const active = selected?.source === 'vin' || S[key+'Filter'] === 'car';
  return {key, query:S[key+'Query'], vehicle:active ? (selected?.mk ? selected : myCar()) : null};
}

function changeCatalogSearch(change) {
  const current = catalogScope();
  const {key} = current;
  const query = change.query ?? current.query;
  const vehicle = change.vehicle ?? current.vehicle;
  const apply = (text, car) => {
    S[key+'Query'] = text;
    S[key+'Vehicle'] = car || {mk:'',md:'',yr:''};
    S[key+'Filter'] = car && !(key === 'offer' && car.source === 'vin') ? 'car' : 'all';
    S[key+'State'] = 'default';
    S.q = text;
    closeSheet();
    paint(true);
    revealCatalogResults(key === 'products' && car && !text && car.source !== 'vin');
  };
  // Only an explicit conflicting make, model or year justifies replacement.
  // No match in stock, or an unknown word, must not relax the criteria.
  const terms = vehicle && query && catalogTerms(query);
  const conflict = terms && (
    (terms.make && !terms.make.some(x => x.entry.id === vehicle.mk)) ||
    (terms.model && !terms.model.some(x => x.entry.id === vehicle.md && x.make.id === vehicle.mk)) ||
    (terms.year && vehicle.yr && terms.year !== Number(vehicle.yr))
  );
  if (!conflict) return apply(query, vehicle);

  const carName = (vehicle.source === 'vin' ? 'من الشاسيه · ' : '') + myCarName(vehicle);
  const retained = terms.partText || '';
  const message = change.vehicle
    ? `سنستبدل السيارة في «${query}» بـ«${carName}».${retained ? ` سيبقى البحث عن «${retained}».` : ''}`
    : `سنزيل قيد «${carName}» ونبحث عن «${query}».`;
  sheet('تغيير السيارة؟', `<div class="catalog-replace">
    <p>${esc(message)}</p>
    <button class="primary" type="button" id="catalog-replace">تغيير السيارة والبحث</button>
    <button class="secondary" type="button" id="catalog-cancel">إلغاء</button>
  </div>`);
  $('#sheet').scrollTop = 0;
  $('#catalog-replace').onclick = () => change.vehicle ? apply(retained, vehicle) : apply(query, null);
  $('#catalog-cancel').onclick = closeSheet;
  $('#catalog-cancel').focus({preventScroll:true});
}

function catalogScopeChips(labels) {
  if (!['offers','products'].includes(S.page)) return '';
  const {key,vehicle,query} = catalogScope();
  // Keep the full query on its own removable chip. The search panel still
  // explains it, without repeating the selected vehicle above both chips.
  const text = productsQueryChip(vehicle ? [] : labels);
  if (!vehicle) return text;
  const viaVin = vehicle.source === 'vin';
  // A standalone catalogue car already has dedicated model/year controls.
  if (!viaVin && !query && key === 'products') return '';
  const name = esc(myCarName(vehicle));
  const car = `<button type="button" class="products-query-chip" data-action="${key}-clear-${viaVin?'vin':'car'}" aria-label="إزالة قيد ${viaVin?'الشاسيه':'السيارة'} ${name}"><span>${viaVin&&!query?'من الشاسيه · ':''}${name}</span>${ic('x',16)}</button>`;
  const note = query?'السيارة من الشاسيه · راجع مواصفات القطعة.':'راجع مواصفات القطعة قبل الطلب.';
  return `<div class="catalog-scope${text?' paired':''}">${car}${text}</div>${viaVin?`<p class="catalog-vin-note">${note}</p>`:''}`;
}

function catalogScopeEmpty() {
  return `<section class="products-empty" role="status"><span class="products-state__icon">${ic('search',26)}</span>
    <h2>لا ${S.page==='offers'?'عروض':'قطع'} لهذا البحث مع السيارة المحدّدة</h2>
    <button class="secondary" data-action="catalog-edit-search">تعديل البحث</button></section>`;
}

function customerPartSearch(query) {
  // A local-file preview can share a public listing reference without exposing a device path.
  const shared = /^spary-([1-9]\d*)$/.exec(partSearch.normalize(query));
  if (shared) return {labels:[],matches:listing=>String(listing.id)===shared[1]};
  const terms = catalogTerms(query);
  if (!terms) {
    const literal = partSearch.matcher(query);
    return { labels: [], matches: listing => {
      const name = nm(listing.n);
      const phrase = [name.name, name.alt, listing.brand, listing.oem, listing.cars, TR[listing.tr].name].join(' ');
      return literal(listing.oem, [phrase]);
    }};
  }
  const { part, make, model, year } = terms;
  const label = (choices, ambiguous) => choices?.length === 1 ? choices[0].entry.name : choices && ambiguous;
  const labels = [label(part, 'اسم قطعة مشترك'), label(make, 'أكثر من صانع'), label(model, 'أكثر من موديل'), year].filter(Boolean);
  const matches = listing => {
    if (part && !part.some(x => x.entry.id === listing.n)) return false;
    if (make && !make.some(x => x.entry.id === listing.mk)) return false;
    if (model && !model.some(x => x.make.id === listing.mk && x.entry.id === listing.md)) return false;
    if (!year) return true;
    // Missing year information is not evidence for the requested year.
    const range = listing.cars.match(/\b(\d{4})[–-](\d{4})\b/);
    return !!range && year >= Number(range[1]) && year <= Number(range[2]);
  };
  return { labels, matches };
}

function productsQueryChip(labels = []){
  const offers = S.page === 'offers';
  const query = offers ? S.offerQuery : S.productsQuery;
  if ((!offers && S.page !== 'products') || !query || query === S.query?.vin || query === S.vin) return '';
  // Isolate mixed-direction codes for display only. Escape each original
  // segment before inserting markup, so HTML entities stay intact.
  const pieces = partSearch.isCode(query) ? [query] : query.split(/([a-z0-9٠-٩۰-۹]+(?:[./_\u2010-\u2015\u2212-]+[a-z0-9٠-٩۰-۹]+)*)/i);
  const label = pieces.map(piece => partSearch.isCode(piece)
    ? `<bdi dir="ltr">${esc(piece)}</bdi>` : esc(piece)).join('');
  const meaning = labels.length > 1 ? `<div class="products-search-meaning">${labels.map(esc).join(' · ')}</div>` : '';
  return `${meaning}<button type="button" class="products-query-chip" data-action="${offers ? 'offer-clear-query' : 'products-clear-query'}" aria-label="مسح البحث عن ${esc(query)}">
    <span dir="auto">${label}</span>${ic('x',16)}
  </button>`;
}

function productsPageCard(l,i=0,featured=false){const t=TR[l.tr],now=lp(l),added=S.cart.includes(l.id),o=l.offer;return `<article class="product-card" style="--product-index:${i}"><div class="product-card__layout"><div class="product-card__media"><img data-catalog-photo src="${photo(l)}" alt="${nm(l.n).name}" loading="${i?'lazy':'eager'}">${o?`<span class="product-card__discount">${retailCatalog.badge(o)}</span>`:''}${featured?`<span class="product-card__featured">${ic("star",14)}مميّز</span>`:""}<div class="product-card__media-pills">${catalogMediaTags(l)}</div></div><div class="product-card__content"><button class="product-card__open" data-action="product" data-id="${l.id}" aria-label="عرض ${nm(l.n).name} من ${t.name}${featured?"، مميّز":""}"><div class="product-card__body"><div class="product-card__eyebrow">${ic(o?'tag':'box',13)}<span>${o?'عرض ساري':'قطعة متاحة'}</span>${S.page==='products' && S.productsQuery && l.oem ? `<bdi class="product-card__oem" dir="ltr" aria-label="رقم القطعة ${esc(l.oem)}">${esc(l.oem)}</bdi>` : ''}</div><h2>${productName(l)}</h2><p class="product-card__fit">${ic('car',15)}<span>${productsFitLabel(l.cars)}</span></p><div class="product-card__seller">${ic('store',14)}<span>${t.name}</span><b>${ic('star',11)}${t.rating}</b></div>${productsNear.seller(t)}${deliveryChip(l.tr)}<div class="product-card__price-row"><div class="product-card__price"><small>${o?'سعر العرض':'السعر'}</small><strong>${price(now)}<i>د.أ</i></strong></div>${o?`<div class="product-card__old-price"><small>قبل العرض</small><s>${price(l.price)}</s></div>`:`<span class="product-card__warranty">${ic('shield',13)}${l.war}</span>`}</div></div></button><div class="product-card__actions"><button class="product-card__add ${added?'is-added':''}" data-action="add" data-id="${l.id}">${ic(added?'check':'cart',17)}${added?'في السلة':'أضف للسلة'}</button><button class="product-card__share" data-action="${o?'share-offer':'share-product'}" data-id="${l.id}" aria-label="شارك ${nm(l.n).name}">${SHARE_ICON}</button></div></div></div></article>`;}

function unavailableStore(){
 return `<header class="store-page-hero"><div class="surface-page-top">
   <button class="surface-top-action" data-action="back" aria-label="رجوع">${ic('back')}</button>
   <div class="surface-page-brand surface-page-brand--page-title">${mark(24)}<span>المتجر</span></div>
   <button class="surface-top-action surface-top-action--accent" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button>
 </div></header>
 <main class="products-page-body"><section class="products-empty" role="status">
   <span class="products-state__icon">${ic('store',26)}</span>
   <h2>المتجر غير متاح</h2><p>تحقّق من الرابط أو تصفّح القطع من المتاجر الأخرى.</p>
   <button class="secondary" data-action="products">تصفّح كل القطع</button>
 </section></main>`;
}
function productsPage(){
 const storeId=publicStoreId();
 if((isPublicStorePage() || storeId) && !Object.hasOwn(TR,storeId))return unavailableStore();
 const store=storeId?TR[storeId]:null,car=myCar(),vehicle=S.productsVehicle?.mk?S.productsVehicle:car,selectedCategory=S.productsCategory||'all',activeCategory=CATS.find(c=>c.id===selectedCategory);let list=retailCatalog.list().filter(l=>!storeId||l.tr===storeId);if(activeCategory)list=list.filter(l=>activeCategory.parts.includes(l.n));if(S.productsFilter==='car')list=vehicle?list.filter(l=>l.mk===vehicle.mk&&l.md===vehicle.md&&matchesYear(l,vehicle.yr)):[];const f=S.filters;
 const fromVin=S.page==='products'&&S.productsFilter==='car'&&vehicle?.source==='vin';
 const search = S.page === 'products' && S.productsQuery ? customerPartSearch(S.productsQuery) : null;
 list=list.filter(l=>{
   if (!catalogFilters.matches(l,f,!!storeId)) return false;
   if (!S.productsQuery) return true;
   if (search) return search.matches(l);
   const name = nm(l.n);
   const phrase = [name.name, name.alt, l.brand, l.oem, l.cars, TR[l.tr].name].join(' ');
   return norm(phrase).includes(norm(S.productsQuery));
 });
 if(['empty','error'].includes(S.productsState))list=[];
 const filteredCatalog=S.page==='products'&&!storeId&&Boolean(search||activeCategory||S.productsFilter==='car'||Object.values(f).some(Boolean));
 const featured=item=>filteredCatalog&&item.feat===true;
 const compare=(a,b)=>S.sort==='rating'?TR[b.tr].rating-TR[a.tr].rating:S.sort==='near'?productsNear.compare(TR[a.tr],TR[b.tr]):S.sort==='newest'?a.days-b.days:lp(a)-lp(b);
 // Only promote surviving matches. Apply the requested sort within each group.
 list.sort((a,b)=>Number(featured(b))-Number(featured(a))||compare(a,b));
 const mixedPriority=list.length>1&&featured(list[0])&&!featured(list[list.length-1]);
 const hero=store?storePageHero(storeId):productsPageHero(),title=store?`قطع ${store.name}`:(activeCategory?.name||'كل القطع'),copy=store?'تصفّح قطع المتجر واختر الأنسب لسيارتك، مع الطلب والتوصيل عبر Spary.':'تصفّح الجديدة والمستعملة، وخلي بيانات سيارتك تساعدك تختار.',emptyTitle=store?'ما في قطع بهالاختيار':'ما لقينا قطع بهالاختيار',emptyCopy=store?'جرّب بحثًا ثانيًا أو امسح الفلاتر حتى تشوف قطعًا ثانية من المتجر.':'جرّب بحثًا ثانيًا أو امسح الفلاتر حتى ترجع تشوف كل القطع';return `${hero}<main class="products-page-body${store?' store-page-body':''}"><section class="products-page-intro"><div><h2>${title}</h2><p>${copy}</p></div><span class="products-page-count">${['loading','error'].includes(S.productsState)?'—':list.length+' قطعة'}</span></section>${productsCategoryRail(selectedCategory)}<div class="products-toolbar">${catalogFilters.controls(mixedPriority)}${productsNear.status(list)}${catalogScopeChips(search?.labels)}</div>${!store&&S.productsQuery?askCodeHelp(S.productsQuery):''}${S.productsState==='loading'?`<section class="products-loading" aria-label="جارٍ تحميل القطع"><div class="products-loading__media"></div><div class="products-loading__line"></div><div class="products-loading__line products-loading__line--short"></div><p>عم نحمّل القطع المتاحة…</p></section>`:S.productsState==='error'?`<section class="products-error" role="alert"><span class="products-state__icon">${ic('alert',26)}</span><h2>تعذّر تحميل القطع</h2><p>صار في مشكلة مؤقتة بالمصدر. جرّب مرة ثانية حتى نعرض لك آخر النتائج.</p><button class="secondary" data-action="products-retry">إعادة المحاولة${ic('ret',16)}</button></section>`:list.length?`<section class="products-list" aria-label="قائمة قطع ${store?store.name:'كل القطع'}">${list.map((item,index)=>productsPageCard(item,index,featured(item))).join('')}</section>`:!store&&Object.values(f).some(Boolean)?catalogFilters.empty():!store&&S.productsQuery&&catalogScope().vehicle?catalogScopeEmpty():fromVin?productsVinEmpty(activeCategory):S.page==='products'&&activeCategory&&S.productsFilter==='car'?`<section class="products-empty" role="status"><span class="products-state__icon">${ic('car',26)}</span><h2>ما في قطع لهالسيارة بهالفئة</h2><button class="secondary" data-action="category-all-cars">كل السيارات</button></section>`:`<section class="products-empty" role="status"><span class="products-state__icon">${ic('search',26)}</span><h2>${emptyTitle}</h2><p>${emptyCopy}</p><button class="secondary" data-action="products-reset">${store?'شوف كل قطع المتجر':'شوف كل القطع'}</button></section>`}<aside class="products-note">${ic('info',17)}الأسعار والتوفر النهائي يؤكدهما التاجر قبل الطلب. التوصيل والطلب يتمان داخل Spary.</aside></main>`;}

function productsVinEmpty(activeCategory){
 const restricted=activeCategory||Object.values(S.filters).some(Boolean);
 const message=activeCategory?'ما في قطع للسيارة بهالفئة':restricted?'ما في قطع للسيارة بهالفلاتر':'ما في قطع لهالسيارة حاليًا';
 const action=restricted?'products-vin-reset':'products-clear-vin';
 const label=restricted?'كل قطع السيارة':'شوف كل القطع';
 return `<section class="products-empty" role="status"><span class="products-state__icon">${ic('search',26)}</span><h2>${message}</h2><button class="secondary" data-action="${action}">${label}</button></section>`;
}
