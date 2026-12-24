'use strict';
const $=s=>document.querySelector(s);
const previewParams=new URLSearchParams(location.search);
const previewScreen=previewParams.get('screen');
const framePreview=self!==top || previewParams.get('frame')==='1';
const initialReview=history.state?.sparyPreview;
const previewMerchantSpace=previewScreen==='merchant-space';
const previewMerchantParts=previewScreen==='merchant-parts';
const previewMerchantPartEditor=previewScreen==='merchant-part-editor';
const previewMerchantNameRequest=previewScreen==='merchant-part-name-request';
const previewMerchantOrders=previewScreen==='merchant-orders';
const previewMerchantSubscription=previewScreen==='merchant-subscription';
const previewMerchantState=['loading','empty','error','offline','pending','unauthorized'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewMerchantOrdersView=['active','empty'].includes(previewParams.get('orders'))?previewParams.get('orders'):'default';
const previewMerchantPartsState=['loading','empty','error','offline','permission'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewMerchantPlan=['premium','upgrade-approved'].includes(previewParams.get('plan'))?'premium':previewParams.get('plan')==='upgrade-review'?'upgrade-review':'free';
const previewMerchantAgency=previewParams.get('agency')==='1';
const previewMerchantAgencyInitials=previewParams.get('agencyInitials')||'';
const previewAuthState=previewScreen==='auth'?authPreview.state(previewParams.get('state')):'phone';
const previewOfferState=['loading','empty','error','expired'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewProductsState=['loading','empty','error'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewOrdersState=['loading','empty','error','outside-hours','confirmed','shipping','delivered','cancelled','part-cancelled','guest'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewMerchantOrdersState=['loading','empty','error','offline','permission','reminder','delivered','refused','customer-rating','customer-rated'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewMerchantSubscriptionState=['free','upgrade','transfer','review','premium','ending','expired','loading','offline','error','permission'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const detailItems=previewParams.getAll('item');
const stores=previewParams.getAll('store');
const previewStoreId=stores.length===0?'nash':stores.length===1 && Object.hasOwn(TR,stores[0])?stores[0]:'invalid';
const previewDetailItem=detailItems.length===1 ? L.find(item=>
 String(item.id)===detailItems[0] && (!stores.length || item.tr===previewStoreId)
)?.id ?? null : null;
const previewStoreAgency=previewParams.get('agency')==='1';
const requestedPersona=previewParams.get('persona')||new URLSearchParams(location.hash.slice(1)).get('as');
const roleSession=window.SparyRoleContext;
const resolvedPersona=roleSession.resolve(requestedPersona||(
  previewScreen==='account'&&previewParams.get('state')==='logged'?'customer':
  previewScreen?.startsWith('merchant-') && previewParams.get('from')!=='root-review'?'customer-merchant':'guest'));
const merchantDenied=previewScreen?.startsWith('merchant-') && (!roleSession.has(resolvedPersona,'merchant')||
 ['permission','denied','unauthorized','blocked','guest'].includes(previewParams.get('state'))||
 previewParams.getAll('persona').length>1);
const initialPage=merchantDenied?'role-denied':previewScreen==='categories'?'categories':previewScreen==='services'?'services':previewScreen==='account'?'account':previewScreen==='auth'?'auth':previewScreen==='offers'?'offers':previewScreen==='products'?'products':previewScreen==='store'?'store':previewScreen==='detail'?'detail':previewMerchantSubscription?'merchant-subscription':previewMerchantOrders?'merchant-orders':previewMerchantNameRequest?'merchant-part-name-request':previewMerchantPartEditor?'merchant-part-editor':previewMerchantParts?'merchant-parts':'home';
const previewAccountLogged=previewScreen==='account'&&resolvedPersona!=='guest';
const merchantSurfacePreview=!merchantDenied && (previewMerchantSpace||previewMerchantParts||previewMerchantPartEditor||previewMerchantNameRequest||previewMerchantOrders||previewMerchantSubscription);
if(framePreview)document.documentElement.classList.add('frame-mode');
const staleCart=roleSession.signedOut()&&requestedPersona!=='guest'||requestedPersona&&requestedPersona!==resolvedPersona;
const initialBasket=staleCart?[]:window.SparyShopping?.basket([])||[];
const S={page:initialPage,nav:['home','offers','products','services','account','merchant-parts','merchant-orders','merchant-subscription'].includes(initialPage)?initialPage:'home',tab:'name',q:'',mk:'',md:'',yr:'',vin:'',gov:'عمّان',cart:initialBasket.map(item=>item.id),cartRole:'customer',cartState:'default',filters:{},sort:initialPage==='offers'?'saving':'price',query:{},publicStoreId:previewStoreId,publicStoreAgency:previewStoreAgency,item:previewScreen==='detail'?previewDetailItem:null,serviceType:'',offerFilter:'all',offerQuery:'',offerSearchTab:'name',offerVehicle:{mk:'',md:'',yr:''},offerState:previewScreen==='offers'?previewOfferState:'default',productsState:previewScreen==='products'||previewScreen==='store'?previewProductsState:'default',productsFilter:'all',productsCategory:'all',productsQuery:'',productsSearchTab:'name',productsVehicle:{mk:'',md:'',yr:''},ordersState:previewScreen==='orders'?previewOrdersState:'default',orderReminder:false,logged:previewAccountLogged||merchantSurfacePreview,phone:previewAccountLogged||merchantSurfacePreview?'0790000142':'',authState:previewAuthState,orders:[],cancelledOrderParts:[],back:[],store:merchantSurfacePreview,activeMode:merchantSurfacePreview?'merchant':'customer',mode:merchantSurfacePreview?'store':'shop',merchantState:previewMerchantState,merchantOrdersView:previewMerchantOrdersView,merchantPlan:previewMerchantPlan,merchantAgency:previewMerchantAgency,merchantAgencyInitials:previewMerchantAgencyInitials,merchantPartsState:previewMerchantPartsState,merchantPartsFilter:'all',merchantPartsQuery:'',merchantPartsSort:'recent',merchantOrdersState:previewMerchantOrders?previewMerchantOrdersState:'default',merchantOrdersFilter:'all',merchantOrderOverrides:{},merchantSubscriptionState:previewMerchantSubscription?previewMerchantSubscriptionState:'default',merchantPartEditorMode:previewMerchantPartEditor?(previewParams.get('mode')||'add'):'add',merchantPartEditorId:Number(previewParams.get('id'))||0,merchantPartEditorState:previewMerchantPartEditor&&['loading','permission','error','validation','offline'].includes(previewParams.get('state'))?previewParams.get('state'):'default',merchantPartEditorPrefillName:'',merchantNameRequestState:previewMerchantNameRequest&&['loading','permission','error','offline','review'].includes(previewParams.get('state'))?previewParams.get('state'):'default'};
serviceUI.init(previewParams);
if (previewParams.get('query') && !previewParams.has('vin')) {
 if (initialPage === 'products') S.productsQuery = previewParams.get('query');
 if (initialPage === 'offers') S.offerQuery = previewParams.get('query');
}
const mark=(size=40)=>`<svg width="${size}" height="${size}" viewBox="8 8 84 84" fill="currentColor" aria-hidden="true"><path d="${MARK_PATH}"/><path d="${MARK_PATH}" transform="rotate(180 50 50)"/></svg>`;
const media={pads_f:'offer-placeholder.webp',pads_r:'offer-placeholder.webp',headlight:'offer-headlight.webp',shock:'offer-shock.webp',hybatt:'featured-hybrid-battery.webp'};
const photo=l=>l.pic?`assets/${l.pic}`:media[l.n]?`assets/${media[l.n]}`:img(nm(l.n).img,l.bg,l.id);
const price=n=>Number(n).toFixed(3);
const productName=l=>nm(l.n).name;
const partTagInfo=l=>{
 const rawCondition=String(l?.cond||l?.condition||'').toLowerCase();
 const condition=(rawCondition==='used'||rawCondition==='مستعملة')?'used':'new';
 const rawAuth=String(l?.auth||l?.originality||'').toLowerCase();
 const auth=(rawAuth==='agency'||rawAuth==='وكالة')?['agency','وكالة','shield']:(rawAuth==='original'||rawAuth==='أصلي')?['agency','أصلي','shield']:['commercial','trader','تجاري'].includes(rawAuth)?['trader','تجاري','store']:(rawAuth==='baladi'||rawAuth==='local'||rawAuth==='بلدي')?['baladi','بلدي','store']:(rawAuth==='aftermarket'||rawAuth==='first'||rawAuth==='nakhb'||rawAuth==='نخب أول')?(condition==='used'?['baladi','بلدي','store']:['first','نخب أول','store']):null;
 const tags=[{kind:condition,label:condition==='new'?'جديدة':'مستعملة',icon:condition==='new'?'sparkle':'ret'}];
 if(auth)tags.push({kind:auth[0],label:auth[1],icon:auth[2]});
 const warranty=l?.war||l?.warranty||'';
 if(warranty&&warranty!=='W_NONE'&&warranty!=='بلا كفالة'&&warranty!=='—')tags.push({kind:'warranty',label:`كفالة ${warranty}`,icon:'shield'});
 const fitment=String(l?.cars||'');
 if((!l?.mk&&!l?.md)||/قطعة عامة|كل السيارات|معظم السيارات|\bعام\b/.test(fitment))tags.push({kind:'universal',label:'قطعة عامة',icon:'car'});
 if(l?.special)tags.push({kind:'special',label:'شحن خاص',icon:'truck'});
 return tags;
};
const badges=l=>`<div class="badges">${partTagInfo(l).map(tag=>`<span class="${tag.kind}">${tag.label}</span>`).join('')}</div>`;
const mediaTag=(kind,label,icon)=>`<span class="media-tag media-tag--${kind}">${ic(icon,11)}<span>${label}</span></span>`;
const catalogMediaTags=l=>partTagInfo(l).map(tag=>mediaTag(tag.kind,tag.label,tag.icon)).join('');
const detailPrice=l=>`<div class="price"><b>${price(lp(l))}</b><small>د.أ</small>${l.offer?`<s>${price(l.price)}</s>`:''}</div>`;
const titleSection=(title,subtitle,action,label='شوف الكل')=>`<div class="section-head"><div><h2>${title}</h2>${subtitle?`<p>${subtitle}</p>`:''}</div><button class="text-btn" data-action="${action}">${label}${ic('chev',15)}</button></div>`;
function card(l){const t=TR[l.tr],added=S.cart.includes(l.id);return `<article class="product"><button class="product-open" data-action="product" data-id="${l.id}" aria-label="عرض ${nm(l.n).name} من ${t.name}"><div class="product-img"><img src="${photo(l)}" alt="${nm(l.n).name}" loading="lazy">${l.offer?`<span class="discount">${retailCatalog.badge(l.offer)}</span>`:''}${l.feat?'<span class="paid-tag">مميّز</span>':''}</div><div class="product-body">${badges(l)}<h3>${productName(l)}</h3><span class="fit">${l.cars}</span>${detailPrice(l)}${l.offer?`<div class="ends">${ic('clock',12)}${offerValidity(l.offer)}</div>`:''}<div class="seller">${ic('store',12)}<span>${t.name}</span><b>${ic('star',10)}${t.rating}</b></div>${deliveryChip(l.tr)}</div></button><button class="add ${added?'added':''}" data-action="add" data-id="${l.id}" aria-label="${added?'القطعة في السلة':'أضف '+nm(l.n).name+' للسلة'}">${ic(added?'check':'plus',16)}${added?'في السلة':'أضف للسلة'}</button></article>`;}
function serviceRow(s){return `<div class="service-row"><span class="service-symbol">${ic(s.icon,21)}</span><button class="service-copy" data-action="service" data-id="${s.id}"><b>${s.name}</b><small>${s.type} · ${s.area}</small></button><button class="wa" data-action="whatsapp" data-id="${s.id}" aria-label="تواصل مع ${s.name} عبر واتساب">${WHATSAPP_ICON}</button></div>`;}
function notificationButton(surface=false,english=false){
  if(!S.logged)return '';
  const context=window.sparyReviewContext?.();
  const role=S.mode==='store' || S.page.startsWith('merchant-')?'merchant':
    context?.capabilities?.includes(context.mode)?context.mode:'customer';
  const classes=surface?'surface-top-action surface-top-action--accent surface-top-action--notification':'icon-btn';
  return SparyBell.button(role,ic('bell',surface?19:20),classes,english);
}
function accountPageHero(){return accountPreview.hero();}
function header(title,sub='',back=true,brand='Spary'){if(title==='حسابي')return accountPageHero();return `<header class="surface-page-hero surface-page-hero--generic ${brand==='الفئات'?'surface-page-hero--categories':''}"><div class="surface-page-top">${back?`<button class="surface-top-action" data-action="back" aria-label="رجوع">${ic('back')}</button>`:'<span></span>'}<div class="surface-page-brand ${brand==='Spary'?'surface-page-brand--lockup':'surface-page-brand--page-title'}">${brand==='Spary'?LOCKUP:`${mark(24)}<span>${esc(brand)}</span>`}</div><div class="surface-page-top-actions">${notificationButton(true)}<button class="surface-top-action surface-top-action--accent" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div></div>${title?`<div class="surface-page-copy"><h1>${title}</h1>${sub?`<p>${esc(sub)}</p>`:''}</div>`:''}</header>`;}
function empty(icon,title,copy,action='home',label='ابدأ من الرئيسية'){return `<div class="empty"><div class="empty-icon">${ic(icon,34)}</div><h2>${title}</h2><p>${copy}</p><button class="primary" data-action="${action}">${label}${ic('chev',17)}</button></div>`;}
function searchPanel(tab=S.tab,productSearch=false){
 if(tab==='car'){const mk=makeOf(S.mk),md=modelOf(S.mk,S.md),car=[mk?.name,md?.name,S.yr].filter(Boolean).join(' ');const steps=[['make','الصانع',mk?.name,true],['model','الموديل',md?.name,!!S.mk],['year','السنة',S.yr,!!S.md]];return `<form id="car-form"><div class="search-label">خلّينا نبدأ من سيارتك</div><div class="car-fields car-steps">${steps.map(([id,label,value,open],i)=>`<button type="button" class="car-step ${value?'done':open?'now':'locked'}" data-action="car-pick" data-value="${id}" ${open?'':'disabled'} aria-haspopup="dialog" aria-label="${label}: ${value||'اختَر'}"><span class="step-badge" aria-hidden="true">${value?ic('check',13):i+1}</span><span class="step-text" aria-hidden="true"><small>${label}</small><b>${value||'اختَر'}</b></span>${ic('down',13)}</button>`).join('')}</div><button class="primary car-go" type="submit">${ic('search',18)}شوف ${S.page==='offers'?'عروض':'قطع'} ${S.mk&&S.md?car:'سيارتك'}</button></form>`;}
 if(tab==='vin'){
  const vin=S.page==='store'?S.vin:'';
  return `<form id="vin-form"><label class="search-label" for="vin">رقم الشاسيه <span id="vin-count">${vin.length} / 17</span></label><div class="search-input">${ic('vin',20)}<input id="vin" aria-describedby="vin-help" value="${esc(vin)}" placeholder="17 خانة" maxlength="17" pattern="[A-HJ-NPR-Z0-9]{17}" dir="ltr" autocomplete="off" autocapitalize="characters" required><button class="search-submit" type="submit">ابحث</button></div><div class="vin-meter" aria-hidden="true">${Array.from({length:17},(_,i)=>`<i class="${i<vin.length?'on':''}"></i>`).join('')}</div><div class="examples"><span>من رخصة السيارة أو أسفل الزجاج.</span><button data-action="vin-demo" type="button">جرّب مثالًا</button></div><p class="search-help" id="vin-help">نتائج الشاسيه تساعدك تعرف الملاءمة. راجع رقم القطعة ومواصفاتها قبل الطلب.</p></form>`;
 }
 const customerSearch = productSearch || S.page === 'home';
 return `<form id="name-form" role="search"><label class="search-label" for="q">${productSearch ? 'ابحث بالاسم، الاسم الشعبي أو رقم القطعة' : 'شو القطعة اللي بتدور عليها؟'}</label><div class="search-input"><input id="q" value="${esc(S.q)}" type="search" ${customerSearch ? 'data-part-search' : ''} placeholder="${customerSearch ? 'اسم القطعة أو رقمها' : 'اسمها، اسمها الشعبي، أو رقم OEM'}" autocomplete="off" required aria-label="${customerSearch ? 'اسم القطعة أو اسمها الشعبي أو رقمها' : 'اسم القطعة أو رقم OEM'}"><button class="search-submit" type="submit" aria-label="ابحث">${ic('search',17)}<span>ابحث</span></button></div><div id="recognized-name" class="recognized-name" aria-live="polite">${recognizedName(S.q)}</div><div class="examples"><span>جرّب</span>${['فحمات بريك','دينمو','رديتر'].map(q=>`<button type="button" data-action="example" data-value="${q}">${q}</button>`).join('')}</div></form>`;
}
function home(){if(S.store&&S.mode==='store')return storeHome();
 const empty=emptyHomeOffers();
 const offers=empty?[]:retailCatalog.list().filter(l=>l.offer).sort(nearestOfferDeadline);
 return `<section class="hero"><div class="hero-art" aria-hidden="true"><span class="hero-ring"></span><span class="hero-disc"></span><span class="hero-speed"></span><img class="hero-part hero-shock" src="assets/hero-shock.webp" alt=""><img class="hero-part hero-pads" src="assets/hero-pads.webp" alt=""><img class="hero-part hero-headlight" src="assets/hero-headlight.webp" alt="" fetchpriority="high"></div><header class="app-header"><div class="app-logo" aria-label="Spary">${LOCKUP}</div><div class="header-actions">${S.logged?'':`<button class="icon-btn" data-action="login" aria-label="تسجيل الدخول">${ic('user',20)}</button>`}${notificationButton()}<button class="icon-btn" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart',21)}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div></header>${capacitySwitch()}<button class="location" data-action="location">${ic('pin',14)}الأقرب إلى <b>${S.gov}</b>${ic('down',13)}</button><div class="hero-copy"><span class="eyebrow">كل قطعة. إلها وصلة.</span><h1>كل قطعة.<br><em>إلها وصلة.</em></h1><p>قطع جديدة ومستعملة، من تجّار الأردن.</p></div></section><section class="search-hub unified-search" aria-label="ابحث عن قطعتك">${myCarChip()}<div class="search-tabs" role="tablist" aria-label="طريقة البحث" data-active="${S.tab}"><span class="tab-ink" aria-hidden="true"></span>${[["name","اسم أو رقم","search"],["car","السيارة","car"],["vin","الشاسيه","vin"]].map(([id,label,icon])=>`<button id="tab-${id}" role="tab" aria-selected="${S.tab===id}" aria-controls="search-panel" tabindex="${S.tab===id?0:-1}" data-action="search-tab" data-value="${id}"><span class="tab-icon">${ic(icon,15)}<i class="tab-fx"></i></span>${label}</button>`).join("")}</div><div id="search-panel" class="search-panel" role="tabpanel" aria-labelledby="tab-${S.tab}">${searchPanel()}</div></section>${orderTrack()}${advertisingBanner()}<div class="trust"><span><i class="trust-ico trust-track">${ic('orders',20)}</i>متابعة الطلب</span><span><i class="trust-ico trust-ship">${ic('truck',20)}</i>توصيل لبابك</span><span><i class="trust-ico trust-pay">${ic('cash',20)}</i>الدفع عند الاستلام</span></div>${shopByCategory()}<section class="section deals" aria-labelledby="deals-title">${dealsHead(offers.length)}<div class="products-rail deals-rail">${offers.length?offers.map(offerCard).join(''):'<button class="secondary" data-action="products">لا عروض سارية حاليًا · تصفّح القطع</button>'}</div></section><section class="section">${titleSection('خدمات حواليك','مساعدة لسيارتك، من القريب عليك.','services')}${roadsideCard()}</section>${featuredStores()}${featuredShelf()}${homeSign()}`;}
function categories(){return header('', '', true, 'الفئات')+categoryDirectory();}
function offerPageHero(){return `<header class="surface-page-hero surface-page-hero--offers offers-page-hero"><div class="surface-page-top"><button class="surface-top-action" data-action="back" aria-label="رجوع">${ic('back')}</button><div class="surface-page-brand surface-page-brand--page-title">${mark(24)}<span>العروض</span></div><button class="surface-top-action surface-top-action--accent" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div><div class="surface-page-copy"><h1>سعر أخف.<br><em>قرار أوضح.</em></h1><p>عروض تجّار الأردن، مع السعر والمدة لكل قطعة.</p></div><button class="surface-page-context offers-page-context" data-action="location"><span class="surface-page-context__icon">${ic('pin',17)}</span><span class="surface-page-context__copy"><small>العروض الأقرب إلى</small><b>${S.gov}</b></span>${ic('down',15)}</button></header>`;}
function emptyHomeOffers(){
 return initialPage==='home' && previewParams.get('state')==='empty';
}
const offerSaving = item => item.price - lp(item);
const offerDateFormat = new Intl.DateTimeFormat('ar-JO-u-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
function offerDeadline(offer){
 const date=Date.parse(offer.endsAt);
 return Number.isFinite(date)?date:null;
}
function offerValidity(offer){
 const date=offerDeadline(offer);
 return date===null?'لا ينتهي':'ساري حتى '+offerDateFormat.format(date);
}
function nearestOfferDeadline(a,b){
 const left=offerDeadline(a.offer),right=offerDeadline(b.offer);
 if(left===null||right===null)return Number(left===null)-Number(right===null);
 return left-right;
}
const offerSorts = [
 ['saving','الأكثر توفيرًا',(a,b)=>offerSaving(b)-offerSaving(a)],
 ['discount','الأعلى خصمًا',(a,b)=>b.offer.pct-a.offer.pct],
 ['newest','الأحدث نشرًا',(a,b)=>(b.offer.publishedAt||'').localeCompare(a.offer.publishedAt||'')],
 ['ending','الأقرب انتهاءً',nearestOfferDeadline]
];
const isExpiredOffer = item => !!item?.expiredPreview;
function offerPageCard(l,i=0,expired=isExpiredOffer(l)){
 const t=TR[l.tr],now=lp(l),added=S.cart.includes(l.id),o=l.offer;
 const title=esc(productName(l)),seller=esc(t.name);
 const mediaHtml=catalogMedia({src:l.pic || media[l.n] ? photo(l) : ''},productName(l),!i);
 const discount=expired?'انتهى':retailCatalog.badge(o);
 const time=expired?'انتهى العرض':offerValidity(o);
 const oem=S.offerQuery && l.oem?`<bdi dir="ltr" class="product-card__oem">${esc(l.oem)}</bdi>`:'';
 return `<article class="offer-directory-card ${expired?'is-expired':''}" style="--offer-index:${i}">
   <button type="button" class="offer-directory-card__open" data-action="product" data-id="${l.id}">
    <div class="offer-directory-card__media">${mediaHtml}
     <span class="offer-directory-card__discount">${discount}</span>
     <div class="offer-directory-card__tags">${catalogMediaTags(l)}</div>
    </div>
    <div class="offer-directory-card__body">
     <div class="offer-directory-card__shop">${ic('store',15)}<span>${seller}</span>
       <b aria-label="تقييم المتجر ${t.rating} من 5">${ic('star',13)}<bdi dir="ltr">${t.rating}</bdi></b></div>
     <h2>${title}${oem}</h2>
     <p class="offer-directory-card__fit">${ic('car',14)}<span>${productsFitLabel(l.cars)}</span></p>
     ${deliveryChip(l.tr)}
     <div class="offer-directory-card__price">
       <div><small>${expired?'السعر الحالي':'سعر العرض'}</small><b>${price(now)}<i>د.أ</i></b></div>
       ${expired?'':`<div><small>قبل العرض</small><s>${price(l.price)}</s></div>`}
     </div>
     <div class="offer-directory-card__meta"><span class="offer-directory-card__ends">${ic('clock',13)}${time}</span></div>
    </div>
   </button>
   <div class="offer-directory-card__actions">
    <button type="button" class="offer-directory-card__add ${added?'is-added':''}" data-action="add" data-id="${l.id}" ${expired?'disabled':''} aria-label="${expired?'انتهى العرض':added?'في السلة':'أضف للسلة'} · ${title} من ${seller}">${ic(expired?'clock':added?'check':'cart',17)}${expired?'انتهى العرض':added?'في السلة':'أضف للسلة'}</button>
    <button type="button" class="offer-directory-card__share" ${expired?'disabled':''} data-action="share-offer" data-id="${l.id}" aria-label="شارك عرض ${title} من ${seller}">${SHARE_ICON}</button>
   </div>
  </article>`;
}
function offersMyCarChip(){const c=myCar();if(!S.logged)return '';if(!c)return `<button class="mycar-chip is-empty" type="button" data-action="mycar-add">${ic('car',18)}<span class="mycar-text"><b>أضف سيارتك</b><small>ومنطلّعلك العروض المطابقة لبياناتها</small></span><span class="mycar-plus">${ic('plus',16)}</span></button>`;return `<div class="mycar-row"><button class="mycar-chip" type="button" data-action="offer-mycar" aria-label="عروض سيارتي: ${myCarName(c)}">${makeLogo(c.mk)}<span class="mycar-text"><small>سيارتي</small><b>${myCarName(c)}</b></span><span class="mycar-go">عروضها${ic('chev',14)}</span></button><button class="mycar-edit" type="button" data-action="mycar-add" aria-label="غيّر سيارتك">${ic('swap',17)}</button></div>`;}
function directorySearchSheet(kind='products',keepSelection=false){
 const isOffers=kind==='offers',tab=isOffers?S.offerSearchTab:S.productsSearchTab;
 if(tab==='car'&&!keepSelection){const c=myCar(),v=isOffers?(S.offerVehicle?.mk?S.offerVehicle:c):(S.productsVehicle?.mk?S.productsVehicle:c);if(v){S.mk=v.mk;S.md=v.md;S.yr=v.yr;}}
 S.tab=tab;S.q=isOffers?S.offerQuery:S.productsQuery;
 const prefix=isOffers?'offer':'products',sheetId=`${prefix}-search-sheet`,action=`${prefix}-search-tab`,label=isOffers?'فلاتر البحث ضمن العروض':'فلاتر البحث ضمن القطع',chip=isOffers?offersMyCarChip():productsMyCarChip();
 const productSearch = isOffers || S.page === 'products';
 sheet('فلاتر البحث',`<section id="${sheetId}" class="${prefix}-search-sheet unified-search" aria-label="${label}">${chip}<div class="search-tabs" role="tablist" aria-label="طريقة البحث ضمن ${isOffers?'العروض':'القطع'}" data-active="${tab}"><span class="tab-ink" aria-hidden="true"></span>${[['name',productSearch?'اسم أو رقم':'اسم القطعة','search'],['car','السيارة','car'],['vin','الشاسيه','vin']].map(([id,text,icon])=>`<button id="tab-${prefix}-${id}" role="tab" aria-selected="${tab===id}" aria-controls="search-panel" tabindex="${tab===id?0:-1}" data-action="${action}" data-value="${id}"><span class="tab-icon">${ic(icon,15)}<i class="tab-fx"></i></span>${text}</button>`).join('')}</div><div id="search-panel" class="search-panel" role="tabpanel" aria-labelledby="tab-${prefix}-${tab}">${searchPanel(tab,productSearch)}</div></section>`);
 if (productSearch && tab === 'name') {
   const field = $(`#${sheetId} #q`);
   partSearch.syncDirection(field);
   field.addEventListener('focus', () => partSearch.syncDirection(field));
 }
}
productsSearchSheet=function(){directorySearchSheet('products');};
function offersSearchSheet(){directorySearchSheet('offers');}

function clearOfferVin(){
 if(S.offerVehicle?.source==='vin')S.offerVehicle={mk:'',md:'',yr:''};
}
let vinSourceUnavailable=previewParams.get('state')==='vin-error';
function showVinError(field,message,retry=false){
 const help=field.form.querySelector('#vin-help');
 help.setAttribute('role','alert');
 help.textContent=message;
 if(retry){
  const button=document.createElement('button');
  button.type='submit';
  button.className='secondary';
  button.id='vin-retry';
  button.textContent='إعادة المحاولة';
  help.append(button);
 }else{
  field.setAttribute('aria-invalid','true');
  field.focus();
 }
 if(S.page==='home')field.closest('.unified-search')?.scrollIntoView({block:'center'});
}
document.addEventListener('invalid',event=>{
 if(event.target.id!=='vin'||S.page==='store')return;
 event.preventDefault();
 showVinError(event.target,'اكتب رقم الشاسيه كاملًا من 17 خانة.');
},true);
function submitCatalogVin(form,found){
 const field=form.querySelector('#vin');
 if(vinSourceUnavailable){
  vinSourceUnavailable=false;
  return showVinError(field,'تعذّر الاتصال بمصدر بيانات السيارة. جرّب مجددًا أو ابحث بالاسم أو السيارة.',true);
 }
 if(!found)return showVinError(field,'ما تعرّفنا على السيارة. راجع الرقم أو اختَر السيارة أو اسم القطعة من التبويبات.');
 // Keep only the demo vehicle. The entered number never leaves this form.
 const vehicle={mk:'hyundai',md:'avante',yr:2013,source:'vin'};
 field.value='';
 if(form.closest('#offer-search-sheet,#products-search-sheet'))return changeCatalogSearch({vehicle});
 return search(vehicle);
}
function revealCatalogResults(showCategory=false){
 if(!['products','offers'].includes(S.page))return;
 const screen=$('#screen'),toolbar=screen.querySelector('.products-toolbar');
 if(!toolbar)return;
 // Measure after type-scale.js adjusts the new text in the next frame.
 queueMicrotask(()=>requestAnimationFrame(()=>{
  if(!toolbar.isConnected)return;
  const top=screen.getBoundingClientRect().top;
  const add=screen.querySelector('.product-card [data-action=add],.offer-directory-card [data-action=add]');
  const dock=$('#dock .nav-home')||$('#dock');
  const crowded=add&&add.getBoundingClientRect().bottom-toolbar.getBoundingClientRect().top+24>dock.getBoundingClientRect().top-top;
  const empty=showCategory&&screen.querySelector('.products-empty');
  const intro=screen.querySelector('.products-page-intro');
  const showIntro=empty&&intro&&empty.getBoundingClientRect().bottom-intro.getBoundingClientRect().top+20<dock.getBoundingClientRect().top-top;
  const anchor=showIntro?intro:showCategory?screen.querySelector('.products-categories'):
   crowded&&(toolbar.querySelector('.catalog-scope .products-query-chip')||toolbar.querySelector('.products-search-meaning')||toolbar.querySelector('.products-query-chip')||toolbar.querySelector('.catalog-applied'));
  screen.scrollTop+=(anchor||toolbar).getBoundingClientRect().top-top-10;
 }));
}
function revealSelectedCategory(screen){
 const rail=screen.querySelector('.products-category-rail');
 const selected=rail?.querySelector('[aria-selected="true"]');
 if(!selected)return;
 const item=selected.getBoundingClientRect(),bounds=rail.getBoundingClientRect();
 if(item.left<bounds.left||item.right>bounds.right)rail.scrollLeft+=item.right-bounds.right;
}
function revealEmptyVehicleCategory(railOffset){
 const restore=$('[data-action="products-vin-reset"]');
 if(!restore)return;
 $('.products-category-rail').scrollLeft=railOffset;
 queueMicrotask(()=>requestAnimationFrame(()=>{
  if(!restore.isConnected)return;
  const dock=$('#dock .home-disc')||$('#dock');
  const hidden=restore.getBoundingClientRect().bottom+12-dock.getBoundingClientRect().top;
  if(hidden>0)$('#screen').scrollTop+=Math.ceil(hidden);
 }));
}
function offerVinEmpty(activeCategory){
 const restricted=activeCategory||S.offerFilter!=='all'||Object.values(S.filters).some(Boolean);
 const message=activeCategory?'ما في عروض للسيارة بهالفئة':restricted?'ما في عروض للسيارة بهالفلاتر':'ما في عروض لهالسيارة حاليًا';
 const action=restricted?'offer-vin-reset':'offer-clear-vin';
 const label=restricted?'كل عروض السيارة':'شوف كل العروض';
 return `<section class="offers-empty" role="status"><span class="offers-empty__icon">${ic('tag',28)}</span><h2>${message}</h2><button class="secondary" data-action="${action}">${label}${ic('chev',16)}</button></section>`;
}
function offersPage(){
 // A saved-car shortcut follows the garage. Manual and VIN searches remain independent.
 if(S.offerVehicle?.source==='saved'){
  const saved=myCar();
  S.offerVehicle=saved?{...saved,source:'saved'}:{mk:'',md:'',yr:''};
  if(!saved)S.offerFilter='all';
 }
 const car=myCar(),vehicle=S.offerVehicle?.mk?S.offerVehicle:car,selectedCategory=S.offerCategory||'all',activeCategory=CATS.find(c=>c.id===selectedCategory);
 let list=retailCatalog.list().filter(l=>S.offerState==='expired'?isExpiredOffer(l):l.offer);
 const hasOffers=list.length>0 && S.offerState!=='empty';
 if(activeCategory)list=list.filter(l=>activeCategory.parts.includes(l.n));
 const fromVin=S.offerVehicle?.source==='vin';
 if(fromVin||S.offerFilter==='car')list=vehicle?list.filter(l=>l.mk===vehicle.mk&&l.md===vehicle.md&&matchesYear(l,vehicle.yr)):[];
 const f=S.filters;
 const search = S.offerQuery ? customerPartSearch(S.offerQuery) : null;
 list=list.filter(l=>catalogFilters.matches(l,f)&&(!search||search.matches(l)));
 if(['empty','error'].includes(S.offerState))list=[];
 const order=offerSorts.find(([id])=>id===S.sort)||offerSorts[0];
 list.sort(order[2]);
 const count = list.length === 1 ? 'عرض واحد' : list.length === 2 ? 'عرضان' : list.length+' عروض';
 return `${offerPageHero()}<main class="offers-page-body"><section class="offers-page-intro"><div><h2>${S.offerState==='expired'?'عرض منتهٍ':retailCatalog.demo?'أمثلة عروض سارية':'العروض الحالية'}</h2><p>${S.offerState==='expired'?'عاد سعر القطعة إلى السعر العادي.':'اختر قطعة لترى السعر والمدة.'}</p></div><span class="offers-page-count">${S.offerState==='loading'?'—':count}</span></section>${hasOffers?`${productsCategoryRail(selectedCategory)}<div class="products-toolbar">${catalogFilters.controls()}${catalogScopeChips(search?.labels)}</div>`:''}${S.offerState==='loading'?`<section class="offers-loading" aria-label="جارٍ تحميل العروض"><div class="offer-skeleton offer-skeleton--media"></div><div class="offer-skeleton offer-skeleton--line"></div><div class="offer-skeleton offer-skeleton--line short"></div><div class="offer-skeleton offer-skeleton--button"></div><p>عم نحمّل العروض السارية…</p></section>`:S.offerState==='error'?`<section class="offers-error" role="alert"><span class="offers-error__icon">${ic('alert',28)}</span><h2>تعذّر تحميل العروض</h2><p>صار في مشكلة مؤقتة بالمصدر. جرّب مرة ثانية، وإذا كانت آخر عروضك محفوظة سنعرضها لك.</p><button class="secondary" data-action="offer-retry">إعادة المحاولة${ic('chev',16)}</button></section>`:list.length?`<section class="offers-list" aria-label="قائمة العروض">${list.map((l,i)=>offerPageCard(l,i)).join('')}</section>`:!hasOffers?`<section class="offers-empty" role="status"><span class="offers-empty__icon">${ic('tag',28)}</span><h2>لا توجد عروض سارية الآن</h2><p>يمكنك تصفّح جميع القطع بأسعارها الحالية.</p><button class="secondary" data-action="products">تصفّح القطع ${ic('chev',16)}</button></section>`:Object.values(f).some(Boolean)?catalogFilters.empty():S.offerQuery&&catalogScope().vehicle?catalogScopeEmpty():fromVin?offerVinEmpty(activeCategory):`<section class="offers-empty" role="status"><span class="offers-empty__icon">${ic('tag',28)}</span><h2>ما في عروض بهالفلتر</h2><p>جرّب تغيير البحث أو إزالة أحد الفلاتر.</p><button class="secondary" data-action="offer-reset">شوف كل العروض${ic('chev',16)}</button></section>`}<aside class="offers-note">${ic('info',17)}السعر النهائي والتوفر يؤكدهما التاجر قبل الطلب. </aside></main>`;
}
function matchesYear(l,y){if(!y)return true;const match=l.cars.match(/(\d{4})[–-](\d{4})/);return !match||(+y>=+match[1]&&+y<=+match[2]);}
function filtered(){const r=S.query,f=S.filters;let list=retailCatalog.list().filter(l=>{
 if(S.page==='offers'&&!l.offer)return false;
 if(r.vin&&!r.found)return false;
 if(r.part&&l.n!==r.part)return false;if(r.amb?.length&&!r.amb.includes(l.n))return false;
 if(r.mk&&l.mk!==r.mk)return false;if(r.md&&l.md!==r.md)return false;if(!matchesYear(l,r.year))return false;
 if(r.oem&&norm(l.oem)!==norm(r.oem))return false;
 if(r.text&&!r.part&&!r.amb?.length&&!r.mk&&!r.md&&!r.oem&&!r.year){const hay=norm([nm(l.n).name,...nm(l.n).alt,l.brand,l.cars,l.oem,TR[l.tr].name].join(' '));if(!hay.includes(norm(r.text)))return false;}
 if(r.tr&&l.tr!==r.tr)return false;
 if(f.cond&&l.cond!==f.cond)return false;if(f.auth&&l.auth!==f.auth)return false;if(f.origin&&l.origin!==f.origin)return false;if(f.brand&&l.brand!==f.brand)return false;if(f.gov&&TR[l.tr].gov!==f.gov)return false;if(f.tr&&l.tr!==f.tr)return false;if(f.min&&lp(l)<+f.min)return false;if(f.max&&lp(l)>+f.max)return false;
 return true;
 });return list.sort((a,b)=>{if(S.page!=='offers'&&!!a.feat!==!!b.feat)return a.feat?-1:1;switch(S.sort){case'rating':return TR[b.tr].rating-TR[a.tr].rating;case'near':return Number(TR[b.tr].gov===S.gov)-Number(TR[a.tr].gov===S.gov);case'discount':return (b.offer?.pct||0)-(a.offer?.pct||0);case'newest':return a.days-b.days;default:return lp(a)-lp(b);}});}
function queryTitle(){const r=S.query;if(r.vin)return 'نتائج رقم الشاسيه';if(r.tr)return TR[r.tr].name;if(r.text)return 'نتائج «'+r.text+'»';if(r.mk)return carName(r.mk,r.md)+(r.year?' '+r.year:'');return 'كل القطع';}
function storeBanner(id){const t=TR[id];return `<section class="store-banner"><img src="assets/stores/${id}.webp" alt="" onerror="this.remove()"><div class="store-banner-copy"><b>${t.name}</b><small>${ic('pin',12)}${t.area} · ${ic('star',11)}${t.rating}</small></div>${freeDeal(id,'fd fd-wide')}${retailDelivery.read(id).enabled?`<button class="text-btn fd-more" data-action="free-terms" data-value="${id}">شروط التوصيل المجاني${ic('chev',14)}</button>`:''}</section>${S.query.mk?`<div class="result-intro">قطع هالمتجر المطابقة لبيانات <strong>${carName(S.query.mk,S.query.md)}${S.query.year?' '+S.query.year:''}</strong></div>`:''}`;}
function results(){const list=filtered(),offer=S.page==='offers',filterCount=Object.values(S.filters).filter(Boolean).length;return `${header(offer?'العروض':queryTitle(),`${list.length} قطعة${offer?' بسعر مخفّض':''}`)}<div class="page-body">${S.query.tr&&!offer?storeBanner(S.query.tr):''}${S.query.vin&&S.query.found?`<div class="notice">${ic('car',20)}<span>هيونداي أفانتي 2013<br>قارن مواصفات القطعة بسيارتك قبل الطلب.</span></div>`:''}${S.query.part&&S.query.text?`<div class="result-intro">بحثت عن <strong>${esc(S.query.text)}</strong> — ${nm(S.query.part).name}</div>`:''}<div class="result-tools"><button data-action="filters">${ic('filter',18)}الفلاتر${filterCount?' · '+filterCount:''}</button><label class="sr-only" for="sort">ترتيب النتائج</label><select id="sort">${(offer?[['discount','الأعلى خصمًا'],['newest','الأحدث']]:[['price','الأرخص أولًا'],['rating','الأعلى تقييمًا'],['near','الأقرب للمحافظة']]).map(([v,t])=>`<option value="${v}" ${S.sort===v?'selected':''}>${t}</option>`).join('')}</select></div>${list.length?`<div class="product-grid">${list.map(card).join('')}</div>`:empty('search','ما لقينا القطعة بعد',S.query.vin?'جرّب البحث باسم القطعة، رقم OEM، أو بيانات سيارتك.':'جرّب اسمًا ثانيًا للقطعة أو خفّف الفلاتر.','search-again','جرّب بحثًا ثانيًا')}${filterCount&&!list.length?'<button class="secondary" data-action="clear-filters">مسح الفلاتر</button>':''}</div>`;}

// Preserve a complete vehicle from the originating search. Never pass VIN data.
let savedFromDetail=null;
function buyerAssistantCar(item=S.item){
 const id=typeof item==='object'?item?.id:item;
 const origin=S.page==='detail'?S.back.at(-1)?.page:S.page;
 const scope=origin==='products' || origin==='store'?'products':origin==='offers'?'offer':'';
 const vehicle=scope&&S[scope+'Vehicle'];
 const active=vehicle && (S[scope+'Filter']==='car' || vehicle.source==='vin');
 const selected=active && carPreference.valid(vehicle) ? vehicle : null;
 const saved=S.logged?myCar():null;
 const current=savedFromDetail?.id===id && savedFromDetail.owner===role &&
   carPreference.same(savedFromDetail.car,saved) ? saved : selected || saved;
 if(!current)return null;
 return {mk:current.mk,md:current.md,yr:String(current.yr),
  cc:current.cc || (carPreference.same(current,saved)?saved.cc:'')};
}
document.addEventListener('spary:rolechange',()=>{savedFromDetail=null;});

function addBuyerItem(id){
 const item=retailCatalog.find(id);
 if(!item || isExpiredOffer(item))return;
 const basket=()=>window.SparyShopping?.basket(null)||S.cart.map(id=>({id,qty:1}));
 if(basket().some(row=>row.id===id))return toast('القطعة موجودة في سلّتك');
 const proceed=()=>{
   const rows=basket();
   if(rows.some(row=>row.id===id))return;
   rows.push({id,qty:1});
   window.SparyShopping?.save('basket',rows);
   if(item.cond==='used')window.listingInquiry?.added?.(item);
   S.cart=rows.map(row=>row.id);
   paint(true);
   toast('أضفنا القطعة لسلّتك');
 };
 if(item.cond==='used' && window.listingInquiry?.blocked(item)){
   window.listingInquiry.confirm(item,proceed);
   return;
 }
 proceed();
}

// Review controls live outside the buyer interface.
let embeddedStoreIds=[];
function refreshInquiryPreview(){
 const area=$('#inquiry-review');
 if(framePreview || !area || !window.listingInquiry?.previewStores)return;
 const ids=new Set([...embeddedStoreIds,...window.listingInquiry.previewStores().map(store=>store.id)]);
 const stores=[...ids].filter(id=>Object.hasOwn(TR,id)).map(id=>({id,name:TR[id].name}));
 // Returning focus from the preview frame happens between pointerdown and
 // click. Keep the existing buttons whenever the pending stores are unchanged.
 if(area.childElementCount===stores.length &&
    stores.every((merchant,index)=>area.children[index].dataset.storeId===merchant.id))return;
 area.replaceChildren();
 area.hidden=!stores.length;
 for(const merchant of stores){
   const button=document.createElement('button');
   button.className='page-catalog__open';
   button.dataset.storeId=merchant.id;
   button.type='button';
   button.textContent='راجع الاستفسار كتاجر · '+merchant.name;
   button.addEventListener('click',()=>{
     const target=new URL('pages/MER-04-merchant-parts/index.html',location.href);
     target.search=new URLSearchParams({persona:'customer-merchant',mode:'merchant',merchant:merchant.id});
     openPagePreview(target.href,{id:'MER-04'});
   });
   area.append(button);
 }
}
window.addEventListener('spary:inquiries',()=>{
 if(framePreview && window.top!==window){
  // File previews can partition storage by frame. Send only public shop IDs,
  // never the question, answer, car or buyer details.
  const ids=window.listingInquiry.previewStores().map(store=>store.id);
  window.top.postMessage({type:'spary:refresh-inquiry-preview',ids},location.protocol==='file:'?'*':location.origin);
 }else refreshInquiryPreview();
});
window.addEventListener('message',event=>{
 if(event.data?.type!=='spary:refresh-inquiry-preview' || !Array.isArray(event.data.ids))return;
 if(event.origin!==(location.protocol==='file:'?'null':location.origin))return;
 const owner=$('#page-preview-frame')?.contentWindow;
 if(!owner || (event.source!==owner && event.source?.parent!==owner))return;
 embeddedStoreIds=event.data.ids.filter(id=>typeof id==='string' && Object.hasOwn(TR,id));
 refreshInquiryPreview();
});
window.addEventListener('storage',refreshInquiryPreview);
window.addEventListener('pageshow',refreshInquiryPreview);
window.addEventListener('focus',refreshInquiryPreview);

function detail(){
 const l=retailCatalog.find(S.item);
 if(!l || !Object.hasOwn(TR,l.tr) || !nm(l.n))return empty('search','القطعة غير متاحة','لم نجد القطعة المطلوبة. ارجع لاختيار قطعة أخرى.','back','رجوع');
 const t=TR[l.tr],isOffer=!!l.offer,expired=isExpiredOffer(l),added=S.cart.includes(l.id),specs=[['الماركة',l.brand],['المنشأ',l.origin],['الكفالة',l.war],['رقم OEM',l.oem||'غير متوفر للمستعملة']];return `${header('', '', true)}<div class="detail-photo ${isOffer?'detail-photo--offer':''}">${catalogMedia({src:photo(l)},productName(l),true)}${!expired?`<button type="button" class="detail-photo__share" data-action="${isOffer?'share-offer':'share-product'}" data-id="${l.id}" aria-label="مشاركة ${esc(productName(l))}">${SHARE_ICON}</button>`:''}${isOffer?`<span class="detail-photo__offer">${ic('tag',14)}${retailCatalog.badge(l.offer)}</span>`:''}${isOffer?`<span class="detail-photo__expiry">${ic('clock',13)}${expired?'انتهى العرض':offerValidity(l.offer)}</span>`:''}<span class="detail-photo__index">1 / 1</span></div><div class="page-body detail-page-body ${isOffer?'detail-page-body--offer':''}"><div class="detail-lead">${badges(l)}<h2 class="detail-title">${nm(l.n).name}</h2><p class="detail-fit">${productsFitLabel(l.cars)}</p></div>${isOffer?`<section class="detail-offer-summary" aria-label="سعر العرض"><div class="detail-offer-summary__main"><small>سعر العرض</small><strong><b>${price(lp(l))}</b><i>د.أ</i></strong></div><div class="detail-offer-summary__side"><span class="detail-offer-summary__discount">${retailCatalog.badge(l.offer)}</span><small>السعر السابق</small><s>${price(l.price)} د.أ</s></div></section><p class="detail-offer-expiry">${ic('clock',13)}${expired?'انتهى العرض':'العرض '+offerValidity(l.offer)}</p>`:`<div class="detail-price--standard">${expired?'<b>انتهى العرض · السعر الحالي</b>':''}${detailPrice(l)}</div>`}<div class="detail-fitment">${ic('car',18)}<div><b>الملاءمة للسيارة</b><span>${productsFitLabel(l.cars)} · راجع رقم القطعة ومواصفاتها قبل الطلب.</span></div></div><dl class="specs">${specs.map(([k,v])=>`<div><dt>${k}</dt><dd>${k==='رقم OEM' && l.oem && S.back.at(-1)?.page==='offers' ? `<bdi dir="ltr">${esc(v)}</bdi>` : esc(v)}</dd></div>`).join('')}</dl><section class="detail-description"><h3>عن القطعة</h3><p>${esc(l.desc).replace(/\d{4}[–-]\d{4}/g,'<bdi dir="ltr">$&</bdi>')}</p></section>${l.cond==='used'?window.listingInquiry?.render(l)||'':''}${askCard(l)}${l.special?'<div class="notice">'+ic('truck',18)+'شحن خاص للقطعة الكبيرة، بأجرة الشحن العادي للمنطقة نفسها.</div>':''}<section class="merchant detail-merchant"><div class="merchant-title"><span class="service-symbol">${ic('store',23)}</span><div><b>${esc(t.name)}</b><small>${esc(t.area)} · ${t.rating} ★ (${t.count} تقييمًا)</small></div></div><button class="secondary" data-action="merchant" data-value="${l.tr}">شوف قطع المتجر ${ic('chev',15)}</button>${retailDelivery.read(l.tr).enabled?`${freeDeal(l.tr,'fd fd-wide')}<button class="text-btn fd-more" data-action="free-terms" data-value="${l.tr}">شروط التوصيل المجاني${ic('chev',14)}</button>`:freeDeal(l.tr,'fd fd-wide')}</section><div class="detail-actions"><button class="primary" data-action="add" data-id="${l.id}" ${expired?'disabled':''}>${ic(expired?'clock':added?'check':'cart',19)}${expired?'انتهى العرض':added?'القطعة في السلة':(isOffer?'أضف العرض للسلة · ':'أضف للسلة · ')+price(lp(l))+' د.أ'}</button><button class="text-btn" data-action="cart">اذهب إلى السلة ${ic('chev',15)}</button></div></div>`;
}
const cartItems=()=>S.cart.map(id=>retailCatalog.find(id)).filter(Boolean);
function legacyCart(){if(!S.cart.length)return header('السلة')+empty('cart','لسّه السلة فاضية','قطعتك الجاية بتستناك. ابحث عنها أو شوف العروض السارية.','offers','شوف العروض');const groups=[...new Set(cartItems().map(l=>l.tr))];return `${header('سلّتك',`${S.cart.length} قطع · طلب واحد`)}<div class="page-body">${groups.map(tr=>{const items=cartItems().filter(l=>l.tr===tr),sum=storeCartSum(tr),t=TR[tr];return `<section class="cart-group"><h2>${ic('store',17)}${t.name}</h2>${items.map(l=>`<div class="cart-line"><img src="${photo(l)}" alt="${nm(l.n).name}"><div class="item-copy"><b>${nm(l.n).name}</b><small>${l.cars}</small><div class="line-price"><span class="num">${price(lp(l))}</span> <small>د.أ</small></div></div><button class="icon-btn" data-action="remove" data-id="${l.id}" aria-label="إزالة ${nm(l.n).name}">${ic('trash',17)}</button></div>`).join('')}${retailDelivery.read(tr).enabled?`${freeDeal(tr,'fd fd-cart')}${sum<retailDelivery.read(tr).threshold?`<button class="fd-more-shop" data-action="store-more" data-value="${tr}">${ic('plus',15)}كمّل من نفس المتجر</button>`:''}`:''}</section>`;}).join('')}<div class="summary-card"><div class="summary-row"><span>إجمالي أسعار القطع</span><b><span class="num">${price(cartSum())}</span> د.أ</b></div><div class="summary-row"><span>حصة الزبون من رسوم التوصيل</span><span class="subtle">تُحسب بعد تحديد العنوان</span></div><div class="summary-row total"><span>إجمالي الدفع عند الاستلام</span><span class="subtle">يرسله النظام بعد تثبيت العنوان</span></div></div><div class="notice">${ic('cash',19)}الدفع عند الاستلام. يؤكد كل تاجر توفر قطعتك قبل إرسال الطلب للتوصيل.</div><button class="primary" data-action="checkout">أكمل الطلب ${ic('chev',18)}</button><button class="text-btn" style="width:100%;justify-content:center" data-action="home">كمّل تصفّح</button></div>`;}
function cart(){return '<div id="cart-app" class="cart-app" aria-label="السلة"></div>';}
function services(){return serviceUI.render();}
function auth(){return authPreview.render();}
function authProgress(step){
  return `<div class="auth-progress" role="list" aria-label="الخطوة ${step} من 2">
    <div class="auth-step-item ${step>=1?'is-active':''}" role="listitem" ${step===1?'aria-current="step"':''}>
      <span class="auth-step-num">1</span>
      <span class="auth-step-title">رقم الموبايل</span>
    </div>
    <div class="auth-step-divider ${step>=2?'is-active':''}" aria-hidden="true"></div>
    <div class="auth-step-item ${step>=2?'is-active':''}" role="listitem" ${step===2?'aria-current="step"':''}>
      <span class="auth-step-num">2</span>
      <span class="auth-step-title">رمز التحقق</span>
    </div>
  </div>`;
}
function account(){return accountPreview.account();}
function ordersPageHero(){const logged=S.logged;const context=logged?`<div class="surface-page-context orders-page-context"><span class="surface-page-context__icon account-context-avatar"><b>أ</b></span><span class="surface-page-context__copy"><small>حساب زبون</small><b>أحمد</b></span><span class="account-context-status">مفعّل</span></div>`:`<button class="surface-page-context orders-page-context" data-action="orders-login"><span class="surface-page-context__icon">${ic('user',17)}</span><span class="surface-page-context__copy"><small>مساحة الزبون</small><b>الدخول لمتابعة طلباتك</b></span>${ic('chev',15)}</button>`;return `<header class="surface-page-hero surface-page-hero--orders orders-page-hero"><div class="surface-page-top"><button class="surface-top-action" data-action="back" aria-label="رجوع">${ic('back')}</button><div class="surface-page-brand">${mark(28)}<span>طلباتي</span></div><button class="surface-top-action surface-top-action--accent" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div><div class="surface-page-copy"><h1>طلباتك إلها <em>طريق.</em></h1><p>من تأكيد التاجر لحد بابك، كل خطوة واضحة قدامك.</p></div>${context}</header>`;}
const ORDER_PAGE_STATUS={pending:{label:'معلّق',hint:'بانتظار تأكيد التجار',icon:'clock',tone:'pending'},confirmed:{label:'مؤكّد',hint:'اكتمل تأكيد القطع',icon:'check',tone:'confirmed'},shipping:{label:'قيد التوصيل',hint:'الطلب بالطريق',icon:'truck',tone:'shipping'},delivered:{label:'تمّ التسليم',hint:'وصل طلبك',icon:'check',tone:'delivered'},'part-cancelled':{label:'جزئيًا ملغى',hint:'جزء من الطلب أُلغي',icon:'x',tone:'part-cancelled'},cancelled:{label:'ملغى بالكامل',hint:'أُلغي هذا الطلب',icon:'x',tone:'cancelled'}};
function ordersPreviewOrder(){
 const a=L.find(l=>l.id===1),b=L.find(l=>l.tr==='saleem'&&l.n!=='pads_f')||L[1];
 const fallback={id:1042,items:[a.id,b.id],gov:'عمّان',total:lp(a)+lp(b),freeShip:false,status:'pending',cancelled:false,demo:true};
 const source=S.orders.find(o=>o.demo)||S.orders[0]||fallback;
 const forced=['confirmed','shipping','delivered','cancelled','part-cancelled'].includes(S.ordersState)?S.ordersState:source.cancelled?'cancelled':source.demo?'pending':source.status||'pending';
 const status=S.ordersState==='outside-hours'?'pending':forced;
 const partState=state=>status==='cancelled'?'cancelled':status==='delivered'?'delivered':status==='shipping'?'shipping':status==='confirmed'?'confirmed':state;
 const items=(source.items||fallback.items).map((id,index)=>{const l=L.find(x=>x.id===id);if(!l)return null;const cancelled=(S.cancelledOrderParts||[]).includes(id)||status==='cancelled'||(status==='part-cancelled'&&index===0);return {id,state:cancelled?'cancelled':partState(index?'confirmed':'pending')};}).filter(Boolean);
 return {...fallback,...source,status,cancelled:status==='cancelled',items:items.map(x=>x.id),parts:items,outsideHours:S.ordersState==='outside-hours'};
}
function orderProgress(status,parts=[]){const steps=['أُرسل الطلب','تأكيد التجار','قيد التوصيل','تمّ التسليم'];const partialRank=parts.some(part=>part.state==='pending')?1:2;const rank={pending:1,confirmed:2,shipping:3,delivered:4,'part-cancelled':partialRank,cancelled:1}[status]||1;return `<div class="order-progress" aria-label="تقدّم الطلب">${steps.map((label,i)=>`<span class="order-progress__step ${i<rank?'is-done':''} ${i===rank&&!['delivered','cancelled'].includes(status)?'is-active':''}"><i class="order-progress__dot">${i<rank?ic('check',10):''}</i><small>${label}</small></span>`).join('')}</div>`;}
function orderPartCard(o,part,index){const l=L.find(x=>x.id===part.id);if(!l)return '';const s=ORDER_PAGE_STATUS[part.state]||ORDER_PAGE_STATUS.pending;const canCancel=['pending','confirmed'].includes(o.status)||o.status==='part-cancelled';const canCancelPart=canCancel&&(o.parts||[]).length>1&&part.state!=='cancelled';return `<article class="order-part order-part--${s.tone}"><span class="order-part__image"><img src="${photo(l)}" alt="${nm(l.n).name}"></span><div class="order-part__copy"><h4>${nm(l.n).name}</h4><p>${TR[l.tr].name} · ${l.cars}</p></div><div class="order-part__end"><span class="order-part__state order-part__state--${s.tone}"><b>${ic(s.icon,12)}${s.label}</b><small>${part.state==='pending'?(index?'بانتظار الرد':'مهلة التاجر'):s.hint}</small></span>${canCancelPart?`<button type="button" class="order-part__cancel" data-action="cancel-part" data-id="${part.id}">إلغاء القطعة</button>`:''}</div></article>`;}
function orderWindow(o){if(o.status==='cancelled')return `<div class="order-window order-window--cancelled"><span class="order-window__icon">${ic('x',16)}</span><span class="order-window__copy"><b>الطلب مغلق الآن</b><small>تم إلغاء الطلب بالكامل قبل إرساله لشركة التوصيل، ولن تُرسل أي قطعة منه.</small></span><strong class="order-window__terminal">منتهٍ</strong></div>`;if(o.status!=='pending')return '';if(o.outsideHours)return `<div class="order-window order-window--closed"><span class="order-window__icon">${ic('clock',16)}</span><span class="order-window__copy"><b>بانتظار بداية أوقات العمل</b><small>ما منحسب وقت الإغلاق ضمن مهلة التاجر.</small></span><button type="button" class="order-window__remind ${S.orderReminder?'is-on':''}" data-action="order-reminder">${S.orderReminder?'التذكير مفعّل':'فعّل التذكير'}</button></div>`;return `<div class="order-window"><span class="order-window__icon">${ic('clock',16)}</span><span class="order-window__copy"><b>مهلة ردّ التاجر</b><small>الجزء المعلّق ينتظر تأكيده خلال أوقات العمل.</small></span><b class="order-window__timer">12:40</b></div>`;}
function orderDirectoryCard(o){const status=ORDER_PAGE_STATUS[o.status]||ORDER_PAGE_STATUS.pending;const canCancel=!['shipping','delivered','cancelled'].includes(o.status);const parts=o.parts||[];const cancellationNote=o.status==='cancelled'?'':canCancel?`<aside class="orders-cancel-boundary orders-cancel-boundary--available">${ic('info',15)}<span><b>الإلغاء متاح قبل قيد التوصيل.</b> ألغِ الطلب كاملًا من أسفل البطاقة، أو قطعة محددة من قائمة القطع.</span></aside>`:`<aside class="orders-cancel-boundary orders-cancel-boundary--locked">${ic('shield',15)}<span><b>الإلغاء غير متاح الآن.</b> بعد استلام المندوب للقطع ينتقل المسار إلى الإرجاع.</span></aside>`;const action=o.status==='cancelled'?`<button type="button" class="order-directory-card__cancel order-directory-card__cancel--return" data-action="home">العودة للتسوّق</button>`:canCancel?`<button type="button" class="order-directory-card__cancel" data-action="cancel-order" data-id="${o.id}">إلغاء الطلب كاملًا</button>`:'';return `<article class="order-directory-card order-directory-card--${status.tone}"><div class="order-directory-card__top"><div class="order-directory-card__identity"><span class="order-directory-card__eyebrow">طلب رقم <span class="num">${o.id}</span></span><h3>${status.hint}</h3></div><span class="order-directory-card__status order-directory-card__status--${status.tone}">${ic(status.icon,13)}${status.label}</span></div><div class="order-directory-card__summary"><span>${ic('box',13)}<b>${parts.length} ${parts.length===1?'قطعة':'قطع'}</b></span><span>${ic('pin',13)}${o.gov}</span><span>${ic('cash',13)}الدفع عند الاستلام</span></div>${orderProgress(o.status,parts)}<section class="order-parts" aria-label="أجزاء الطلب"><div class="order-parts__label"><b>حالة كل جزء</b><span>${parts.length} من ${parts.length} ظاهرة</span></div>${parts.map((part,index)=>orderPartCard(o,part,index)).join('')}</section>${orderWindow(o)}${cancellationNote}${o.status==='pending'?`<p class="order-directory-card__note">${ic('info',13)}ما منرسل الطلب للتوصيل إلا بعد تأكيد كل الأجزاء واعتمادك لأي تغيير بالسعر.</p>`:''}${action?`<div class="order-directory-card__actions">${action}</div>`:''}</article>`;}
function ordersStateCard(state){if(state==='loading')return `<section class="orders-loading" aria-label="جارٍ تحميل الطلبات"><article class="order-skeleton"><div class="order-skeleton__line order-skeleton__line--short"></div><div class="order-skeleton__line order-skeleton__line--wide"></div><div class="order-skeleton__progress"></div><div class="order-skeleton__parts"><i class="order-skeleton__part"></i><i class="order-skeleton__part"></i></div></article></section>`;if(state==='error')return `<section class="orders-state orders-state--error" role="alert"><span class="orders-state__icon">${ic('alert',28)}</span><h2>ما قدرنا نجيب طلباتك</h2><p>صار عطل مؤقت أثناء تحميل حالة الطلب. جرّب مرة ثانية، وبتضل بيانات طلبك محفوظة.</p><button type="button" class="primary" data-action="orders-retry">إعادة المحاولة${ic('ret',16)}</button></section>`;return `<section class="orders-state"><span class="orders-state__icon">${ic('box',30)}</span><h2>لسّه ما عندك طلبات</h2><p>لما تأكّد طلبك، بتلاقي كل جزء وحالته هون من أول ردّ التاجر لحد التسليم.</p><button type="button" class="primary" data-action="home">دوّر على قطعتك${ic('chev',17)}</button><button type="button" class="secondary" data-action="offers">شوف العروض${ic('tag',16)}</button></section>`;}
function orders(){const hero=ordersPageHero();if(!S.logged||S.ordersState==='guest')return `${hero}<main class="orders-page-body"><section class="orders-state orders-access"><span class="orders-access__mark">${mark(31)}</span><h2>سجّل دخولك لتشوف طلباتك</h2><p>طلباتك وعناوينك محفوظة ضمن حسابك، وبترجع إلها من أي جهاز.</p><button type="button" class="primary" data-action="orders-login">الدخول برقم الموبايل${ic('chev',17)}</button></section></main>`;if(['loading','error'].includes(S.ordersState))return `${hero}<main class="orders-page-body"><section class="orders-page-intro"><div><h2>طلباتي</h2><p>تابع حالة كل طلب من مكان واحد.</p></div><span class="orders-page-count">—</span></section>${ordersStateCard(S.ordersState)}</main>`;const o=ordersPreviewOrder();if(S.ordersState==='empty')return `${hero}<main class="orders-page-body"><section class="orders-page-intro"><div><h2>طلباتي</h2><p>كل طلب إله طريق واضح.</p></div><span class="orders-page-count">0 طلب</span></section>${ordersStateCard('empty')}</main>`;return `${hero}<main class="orders-page-body"><section class="orders-page-intro"><div><h2>طلباتي</h2><p>كل طلب إله طريق واضح من التأكيد للتسليم.</p></div><span class="orders-page-count">1 طلب</span></section><section class="orders-list">${orderDirectoryCard(o)}</section><aside class="orders-footer-note">${ic('cash',15)}الدفع عند الاستلام فقط. التاجر يؤكّد التوفّر أولًا، والتوصيل يبدأ بعد اكتمال التأكيد.</aside></main>`;}
function cartSum(){return retailBill().subtotal;}
function shipping(){return retailBill().delivery;}
function checkout(){if(!S.cart.length)return cart();const delivery=shipping();return `${header('تأكيد الطلب','التوصيل لبابك · الدفع عند الاستلام')}<div class="page-body"><form id="checkout-form"><h2 style="font-size:18px;margin-bottom:16px">وين نوصل قطعك؟</h2><label class="form-field">الاسم<input name="name" autocomplete="name" required value="${esc(S.address?.name||'')}"></label><label class="form-field">المحافظة<select name="gov">${GOVS.map(g=>`<option ${g===S.gov?'selected':''}>${g}</option>`).join('')}</select></label><label class="form-field">المنطقة<input name="area" required autocomplete="address-level2" value="${esc(S.address?.area||'')}"></label><label class="form-field">العنوان التفصيلي<input name="address" required autocomplete="street-address" placeholder="الشارع، البناية، الطابق" value="${esc(S.address?.address||'')}"></label><div class="summary-card"><div class="summary-row"><span>إجمالي أسعار القطع (${S.cart.length})</span><span class="num">${price(cartSum())} د.أ</span></div><div class="summary-row"><span>حصة الزبون من رسوم التوصيل</span><span class="num">${price(delivery)} د.أ</span></div><div class="summary-row total"><span>إجمالي الدفع عند الاستلام</span><span class="num">${price(cartSum()+delivery)} د.أ</span></div></div><div class="notice">${ic('info',18)}يؤكد التجار توفر جميع القطع أولًا. تُرسل تفاصيل الطلب لشركة التوصيل بعد اكتمال التأكيد.</div><button type="submit" class="primary">تأكيد الطلب ${ic('check',18)}</button></form></div>`;}
function deniedSurface(){
 return header('مساحة التاجر')+empty('shield','هذه المساحة للتاجر المقبول','راجع حالة طلبك من حسابي، أو ادخل بحساب التاجر.','account','حسابي');
}
const pages={'role-denied':deniedSurface,home,results,offers:offersPage,products:productsPage,store:productsPage,detail,cart,services,account,auth,orders,checkout,categories,'merchant-parts':merchantPartsPage,'merchant-part-editor':merchantPartEditorPage,'merchant-part-name-request':merchantPartNameRequestPage,'merchant-orders':merchantOrdersPage,'merchant-subscription':merchantSubscriptionPage};
const merchantDockItems=()=>S.page==='account' && S.activeMode==='supplier' ?
 [['catalog','الكتالوج','box'],['offers','العروض','tag'],['home','المورّد','store'],['orders','الطلبات','box'],['account','حسابي','user']] :
 S.store&&S.mode==='store'?[['merchant-supplier-market','الموردون','supply'],['merchant-supply-market','التوريد','truck'],['home','متجري','store'],['merchant-orders','الطلبات','box'],['account','حسابي','user']]:[['products','القطع','box'],['offers','العروض','tag'],['home','الرئيسية','home'],['services','الخدمات','wrench'],['account','حسابي','user']];
const pageOwnerPaths={
 products:'pages/CUS-14-products/index.html',
 store:'pages/MER-03-merchant-public-store/index.html',
 offers:'pages/CUS-04-offers/index.html',
 detail:'pages/CUS-03-part-detail/index.html',
 cart:'pages/CUS-05-cart/index.html',
 checkout:'pages/CUS-06-checkout/index.html',
 orders:'pages/CUS-07-orders/index.html',
 services:'pages/CUS-12-services/index.html',
 categories:'pages/CUS-13-categories/index.html',
 account:'pages/SH-05-account/index.html',
 auth:'pages/SH-02-auth/index.html',
 'merchant-parts':'pages/MER-04-merchant-parts/index.html',
 'merchant-part-editor':'pages/MER-05-merchant-part/index.html',
 'merchant-part-name-request':'pages/MER-06-part-name-request/index.html',
 'merchant-orders':'pages/MER-07-merchant-orders/index.html',
 'merchant-subscription':'pages/MER-09-merchant-subscription/index.html',
 'merchant-space':'pages/MER-02-merchant-space/index.html',
 'supplier-space':'pages/SUP-02-supplier-space/index.html',
 'provider-space':'pages/PRO-02-provider-space/index.html'
};
function pageOwnerQuery(page,params={}){
 if(page==='services')return serviceUI.query();
 const query={};
 if(['merchant-space','merchant-parts','supplier-space'].includes(page)){
  if(previewParams.get('state')==='no-specialty' || previewParams.getAll('specialty').length>1)query.specialty='none';
  else if(previewParams.has('specialty'))query.specialty=previewParams.get('specialty');
 }
 if(['merchant-space','merchant-orders','merchant-parts','supplier-space'].includes(page) && previewParams.getAll('scenario').length===1){
  const scenario=previewParams.get('scenario');
  if(scenario==='active' || (page==='merchant-space' && scenario==='tiers'))query.scenario=scenario;
 }
 if(['merchant-space','merchant-orders'].includes(page) && previewParams.getAll('lang').length===1){
  const lang=previewParams.get('lang');
  if(['ar','en'].includes(lang))query.lang=lang;
 }
 if(page==='auth'){
  query.state=S.authState||'phone';
  if(['sessions','delete-account','export-data'].includes(S.afterLogin))query.resume=S.afterLogin;
  for(const key of ['kind','terms','privacy'])if(previewParams.getAll(key).length===1)query[key]=previewParams.get(key);
 }
 if(retailCatalog.demo && ['offers','products','detail','cart','checkout'].includes(page))query.scenario='active';
 if(page==='offers')query.state=params.offerState||S.offerState||'default';
 if(page==='products'){
  const source=params.query||{};
  if(!source.vin&&source.source!=='vin'&&params.productsQuery){
   query.query=params.productsQuery;
   query.via='name';
  }
  if(CATS.some(c=>c.id===source.category))query.category=source.category;
  if(modelOf(source.mk,source.md)){
   query.mk=source.mk;
   query.md=source.md;
   if(source.year||source.yr)query.year=source.year||source.yr;
   query.via=source.source==='vin'?'vin':'car';
  }
  query.state=params.productsState||'default';
 }
 if(page==='store')query.store=params.store||S.publicStoreId||'nash';
 if(page==='detail'){
  if('item' in params)query.item=L.some(item=>item.id===params.item)?params.item:'invalid';
  if(S.page==='home')query.origin='home';
 }
 if(page==='cart'){
  const capabilities=typeof PERSONA_CAPABILITIES!=='undefined'?(PERSONA_CAPABILITIES[role]||[]):[];
  const hasMerchant=capabilities.includes('merchant');
  query.account=hasMerchant?'dual':'customer';
  if(hasMerchant && (previewParams.has('specialty') || previewParams.get('state')==='no-specialty'))
    query.specialty=previewParams.get('state')==='no-specialty' || previewParams.getAll('specialty').length>1 ? 'none':previewParams.get('specialty');
  query.role=S.cartRole==='merchant'&&hasMerchant?'merchant':'customer';
  query.state=S.cartState||'default';
  if(!window.SparyShopping?.read('basket'))window.SparyShopping?.save('basket',S.cart.map(id=>({id,qty:1})));
 }
 if(page==='supplier-space'){
  const persona=typeof role!=='undefined'?role:'customer-supplier';
  query.roles=window.SparyRoleContext?.roleSetFor(persona,'supplier')||'supplier';
  query.mode=params.roleMode||'supplier';
 }
 if(page==='provider-space'){
  const persona=typeof role!=='undefined'?role:'customer-provider';
  query.roles=window.SparyRoleContext?.roleSetFor(persona,'provider')||'provider';
  query.mode=params.roleMode||'provider';
 }
 if(page==='checkout')query.state=S.logged?'default':'guest';
 if(page==='orders')Object.assign(query,{view:'list',role:'customer',mode:'customer'});
 if(page==='account')query.state=S.logged?'logged':'guest';
 if(page==='merchant-parts')query.state=S.merchantPartsState||'default';
 if(page==='merchant-part-editor'){
  query.mode=S.merchantPartEditorMode||'add';
  if(S.merchantPartEditorId)query.id=S.merchantPartEditorId;
  query.state=S.merchantPartEditorState||'default';
 }
 if(page==='merchant-part-name-request')query.state=S.merchantNameRequestState||'default';
 if(page==='merchant-orders')query.state=S.merchantOrdersState||'default';
 if(page==='merchant-subscription')query.state=S.merchantSubscriptionState||'default';
 return query;
}
let activePagePreview=null;
window.addEventListener('message',event=>{
 if(activePagePreview?.id!=='detail'||S.page!=='home'||event.data!=='spary:detail-back')return;
 if(event.source!==$('#page-preview-frame')?.contentWindow)return;
 if(event.origin===(location.protocol==='file:'?'null':location.origin))closePagePreview();
});
function reviewCatalogEntry(url){
 try{
  const target=new URL(url,location.href);
  return window.SparyPageCatalog?.find(page=>new URL(page.path,location.href).pathname===target.pathname)||null;
 }catch{return null;}
}
function syncReviewStageMeta(url,fallback={}){
 const entry=reviewCatalogEntry(url),screen=$('#review-stage-screen'),title=$('#review-stage-title');
 if(screen)screen.textContent=entry?.id||fallback.id||'PAGE';
 if(title)title.textContent=entry?.title||fallback.title||'صفحة المعاينة';
}
function openPagePreview(url,meta={}){
 if(framePreview)return false;
 const frame=$('#page-preview-frame'),device=$('#device');
 if(!frame||!device)return false;
 const target=new URL(url,location.href);
 target.searchParams.set('embedded','1');
 activePagePreview={url:target.href,id:meta.id||''};
 frame.hidden=false;
 device.classList.add('is-page-preview');
 $('#review-stage-home').hidden=false;
 syncReviewStageMeta(target.href,meta);
 frame.src=target.href;
 document.dispatchEvent(new Event('spary:preview-open'));
 return true;
}
function closePagePreview(){
 const frame=$('#page-preview-frame'),device=$('#device');
 if(!frame||!device)return;
 activePagePreview=null;
 frame.hidden=true;
 frame.removeAttribute('src');
 device.classList.remove('is-page-preview');
 $('#review-stage-home').hidden=true;
 $('#review-stage-screen').textContent='SH-01';
 $('#review-stage-title').textContent='الصفحة الرئيسية';
 refreshInquiryPreview();
 if(S.page!=='home'||S.nav!=='home'){S.page='home';S.nav='home';paint();}else if(S.logged)paint(true);
 document.dispatchEvent(new Event('spary:preview-close'));
}
function openPageOwner(page,params={}){
 if(framePreview && page==='orders'){
  window.SparyShopping.go(pageOwnerPaths.orders,{...customerPageParams(),view:'list'});
  return true;
 }
 if(framePreview||!pageOwnerPaths[page]||(page==='auth'&&['detail','checkout'].includes(S.afterLogin)))return false;
 const url=new URL(pageOwnerPaths[page],location.href);
 url.searchParams.set('from','root-review');
 const persona=new URLSearchParams(location.hash.slice(1)).get('as');
 if(persona)url.searchParams.set('persona',persona);
 const reviewContext=window.sparyReviewContext?.();
 if(reviewContext?.mode)url.searchParams.set('mode',reviewContext.mode);
 Object.entries(pageOwnerQuery(page,params)).forEach(([key,value])=>{if(value!==undefined&&value!==null&&value!=='')url.searchParams.set(key,String(value));});
 const opened=openPagePreview(url.href,{id:page});
 if(opened&&page==='products'&&(url.searchParams.has('via')||url.searchParams.has('category'))&&matchMedia('(max-width:720px)').matches){
  $('.review-stage').scrollIntoView({block:'start'});
 }
 return opened;
}
function openRoleSurface(page,mode){
 const query=pageOwnerQuery(page,{roleMode:mode});
 const url=new URL(pageOwnerPaths[page],location.href);
 url.searchParams.set('from','root-role-switch');
 const persona=typeof role!=='undefined'?role:'guest';
 url.searchParams.set('persona',persona);
 url.searchParams.set('mode',mode);
 Object.entries(query).forEach(([key,value])=>{if(value!==undefined&&value!==null&&value!=='')url.searchParams.set(key,String(value));});
 if(framePreview){url.searchParams.set('embedded','1');location.assign(url.href);return true;}
 return openPageOwner(page,{roleMode:mode});
}
function checkoutFromBasket(){
 const flow=window.SparyShopping;
 flow.retailLogin();
 S.cartState='default';
 const url=flow.url('pages/CUS-06-checkout/index.html',{state:'default',role:'customer',mode:'customer',embedded:framePreview?'1':undefined});
 if(!framePreview && openPagePreview(url,{id:'checkout'}))return;
 window.location.assign(url);
}
function mountWorkflowCart(){
 const target=$('#cart-app');if(!target||!window.mountCartPage)return;
 const capabilities=typeof PERSONA_CAPABILITIES!=='undefined'?(PERSONA_CAPABILITIES[role]||[]):[];
 const hasMerchant=capabilities.includes('merchant');
 const cartRole=S.cartRole==='merchant'&&hasMerchant?'merchant':'customer';
 const account=hasMerchant?'dual':'customer';
 const state=cartRole==='customer'&&S.cartState==='default'&&!S.logged?'guest':S.cartState;
 window.mountCartPage({app:target,assetBase:'assets/',surface:'workflow',account,role:cartRole,state,customerItemIds:S.cart,syncUrl:false,onAction:(action,detail)=>{
  if(action==='remove'){S.cart=S.cart.filter(id=>id!==detail.id);return false;}
  if(action==='restore'){if(!S.cart.includes(detail.id))S.cart.push(detail.id);return false;}
  if(action==='continue-store'){if(Object.hasOwn(TR,detail.store))openStorePage(detail.store);return true;}
  if(action==='cart-detail'){if(retailCatalog.find(detail.id)?.tr===detail.store)go('detail',{item:detail.id});return true;}
  if(action==='switch-role'){S.cartRole=detail.role;S.activeMode=detail.role==='merchant'?'merchant':'customer';S.mode=detail.role==='merchant'?'store':'shop';return false;}
  if(action==='primary'){if(detail.role==='customer'){if(!S.logged)login('checkout');else checkoutFromBasket();}else toast('الخطوة التالية: مراجعة طلب التوريد');return true;}
  if(action==='login'){login('checkout');return true;}
  if(action==='browse'){go('products');return true;}
  if(action==='browse-offers'){go('offers',{query:{},filters:{},sort:'saving',offerFilter:'all',offerQuery:'',offerSearchTab:'name',offerVehicle:{mk:'',md:'',yr:''},offerState:'default'});return true;}
  if(action==='supplier-market'){openMerchantCommercial('MER-11-supplier-market');return true;}
  if(action==='notifications'){if(!S.logged)login('notifications');else openNotifications();return true;}
  if(action==='back'){back();return true;}
  return false;
 }});
}
function paint(keep=false){const sc=$('#screen'),top=keep?sc.scrollTop:0;sc.innerHTML=pages[S.page]();if((S.page==='products'&&S.productsCategory!=='all')||(S.page==='offers'&&S.offerCategory&&S.offerCategory!=='all'))revealSelectedCategory(sc);if(S.page==='cart')mountWorkflowCart();sc.scrollTop=top;$('#app').classList.toggle('auth-mode',S.page==='auth');$('#app').classList.toggle('merchant-editor-active',S.page==='merchant-part-editor');$('#app').classList.toggle('merchant-name-request-active',S.page==='merchant-part-name-request');$('#app').classList.toggle('merchant-orders-active',S.page==='merchant-orders');$('#app').classList.toggle('merchant-subscription-active',S.page==='merchant-subscription');if(S.page==='home'){startSearchDemo();revealTrust();revealDeals();revealRoad();revealSign();revealOnce('.cats',120);revealOnce('.shelf',140);revealOnce('.stores',160);startAdAutoplay();if(S.store&&S.mode==='store')startMerchantAdAutoplay();if(!navSpun){navSpun=true;spinHomeDisc();}}startStoreClock();$('#dock').innerHTML=merchantDockItems().map(([page,t,i])=>`<button class="nav-item ${page==='home'?'nav-home':''}" data-action="${page}" ${S.nav===page?'aria-current="page"':''}>${page==='home'?`<span class="home-disc">${page==='home'&&S.store&&S.mode==='store'?ic('store',28):mark()}</span>`:ic(i,22)}<span class="nav-label">${t}</span></button>`).join('');document.title=`Spary — ${S.page==='home'?(S.store&&S.mode==='store'?'متجري':'قطعتك أقرب'):({results:'نتائج البحث',offers:'العروض',products:'القطع',store:'المتجر',detail:'القطعة',cart:'السلة',services:'الخدمات',account:'حسابي',auth:'تسجيل الدخول',orders:'طلباتي',checkout:'تأكيد الطلب',categories:'كل الفئات','merchant-parts':'قطع المتجر','merchant-part-editor':S.merchantPartEditorMode==='edit'?'تعديل القطعة':'إضافة قطعة','merchant-part-name-request':'طلب اسم قطعة','merchant-orders':'طلبات الزبائن','merchant-subscription':'أرشيف اشتراك التاجر'})[S.page]}`;}
function offerReturnContext(){
 const active=document.activeElement?.closest('.offer-directory-card [data-id]');
 return {
  offerQuery:S.offerQuery,offerSearchTab:S.offerSearchTab,offerVehicle:{...S.offerVehicle},
  offerFilter:S.offerFilter,offerCategory:S.offerCategory,offerState:S.offerState,
  offerRail:$('.products-category-rail')?.scrollLeft || 0,
  offerFocus:active?{id:active.dataset.id,action:active.dataset.action}:null
 };
}
function go(page,params={},push=true){if(openPageOwner(page,params))return;if(push)S.back.push({page:S.page,nav:S.nav,query:{...S.query},filters:{...S.filters},sort:S.sort,item:S.item,scroll:$('#screen').scrollTop,...(S.page==='offers'?offerReturnContext():{})});Object.assign(S,params,{page});if(['merchant-part-editor','merchant-part-name-request'].includes(page))S.nav='merchant-parts';else if(['home','offers','products','services','account'].includes(page)||(S.store&&['merchant-parts','merchant-orders','merchant-subscription','merchant-offers'].includes(page)))S.nav=page;paint();}
function back(){
 const prev=S.back.pop();
 if(!prev && previewParams.get('from')==='review' && S.page==='detail'){
  location.replace(window.SparyShopping.url('pages/CUS-06-checkout/index.html',{role:'customer',mode:'customer'}));
  return;
 }
 if(!prev && previewParams.get('from')==='cart' && ['store','detail'].includes(S.page)){
  if(window.parent!==window && framePreview)window.parent.postMessage('spary:retail-cart-back',location.protocol==='file:'?'*':location.origin);
  else window.SparyShopping.go('pages/CUS-05-cart/index.html',{role:'customer',mode:'customer'});
  return;
 }
 if(!prev){
  if(S.page==='detail'&&previewParams.get('origin')==='home'&&previewParams.get('from')==='root-review'&&window.parent!==window){
   window.parent.postMessage('spary:detail-back',location.protocol==='file:'?'*':location.origin);
   return;
  }
  go('home',{},false);return;
 }
 const {offerRail,offerFocus,...prior}=prev;
 Object.assign(S,prior);
 paint();
 if(S.page==='offers'){
  // Avoid moving the restored scroll anchor as the entrance animation runs.
  $('.offers-list')?.classList.add('offers-list--restored');
  const rail=$('.products-category-rail');
  if(rail)rail.scrollLeft=offerRail||0;
  if(offerFocus)document.querySelector(`.offer-directory-card [data-id="${offerFocus.id}"][data-action="${offerFocus.action}"]`)?.focus({preventScroll:true});
 }
 $('#screen').scrollTop=prev.scroll||0;
}
let toastTimer;function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,3400);}
function sheet(title,body){$('#sheet').classList.remove('car-sheet','ask-sheet','directory-search-sheet','join-activity-sheet');if(body.includes('-search-sheet'))$('#sheet').classList.add('directory-search-sheet');if(body.includes('join-activity-sheet'))$('#sheet').classList.add('join-activity-sheet');$('#sheet-title').textContent=title;$('#sheet-body').innerHTML=body;if(!$('#sheet').open)$('#sheet').showModal();}
function closeSheet(){$('#sheet').close();}
function productsCatalogParams(query={}){
 const vehicle=query.mk?{mk:query.mk,md:query.md||'',yr:query.year||query.yr||'',source:query.source}:{mk:'',md:'',yr:''};
 const hasVehicle=!!vehicle.mk;
 const productsQuery=query.oem||query.text||(query.part?nm(query.part)?.name:'')||'';
 return {
  query:{...query},filters:{},sort:'price',productsFilter:hasVehicle?'car':'all',
  productsCategory:query.category||'all',productsQuery,productsSearchTab:query.source==='vin'||query.vin?'vin':hasVehicle?'car':'name',
  productsVehicle:vehicle,productsState:query.vin&&!query.found?'empty':'default'
 };
}
function search(query){go('products',productsCatalogParams(query));if(query.source==='vin'||query.text||query.category)revealCatalogResults(!!query.category);}
function openStorePage(id='nash',query={}){const params={...productsCatalogParams({tr:id,...query}),store:id,publicStoreId:id,productsState:'default'};params.query={tr:id,...query};if(openPageOwner('store',params))return;go('store',params);}
function legacyMerchantResults(query){openStorePage(query?.tr||'nash',query);}
function login(next='account'){
 if(['orders','notifications','my-car'].includes(next))return authJourney.start(next);
 authPreview.begin(next);go('auth');
}
// Keep the signed-in customer in this device frame. With local file previews
// a nested page cannot inspect or assign its parent's location.
function customerPageParams(){
 return {from:'account',persona:carPersona(),role:'customer',mode:'customer',embedded:framePreview?'1':undefined};
}
function openNotifications(){
 SparyBell.open();
}
function openAddresses(afterLogin=false){
 const flow=window.SparyShopping;
 if(afterLogin)flow.retailLogin();
 const url=flow.url('pages/SH-06-addresses/index.html',customerPageParams());
 if(!framePreview && openPagePreview(url))return;
 if(afterLogin)location.replace(url);
 else location.assign(url);
}
function openMyCarPage(){
 if(!carPreference.allowed(carPersona()))return;
 const url=window.SparyShopping.url('pages/SH-08-my-car/index.html',customerPageParams());
 if(!openPagePreview(url))location.assign(url);
}
function refreshSavedCar(){
 if(S.logged&&['home','account','products','offers'].includes(S.page))paint(true);
}
window.addEventListener('pageshow',event=>{if(event.persisted)refreshSavedCar();});
window.addEventListener('storage',event=>{if(event.key===carPreference.key(carPersona()))refreshSavedCar();});
function openMerchantApplication(){const target='pages/MER-01-merchant-application/index.html?from=account';if(framePreview&&window.parent!==window){window.parent.location.assign(new URL('../MER-01-merchant-application/index.html?from=account',window.parent.location.href));return;}window.location.assign(target);}
function openProviderApplication(){const target='pages/PRO-01-provider-application/index.html?from=account';if(framePreview&&window.parent!==window){window.parent.location.assign(new URL('../PRO-01-provider-application/index.html?from=account',window.parent.location.href));return;}window.location.assign(target);}
function openSupplierApplication(){const target='pages/SUP-01-supplier-application/index.html?from=account';if(framePreview&&window.parent!==window){window.parent.location.assign(new URL('../SUP-01-supplier-application/index.html?from=account',window.parent.location.href));return;}window.location.assign(target);}
function openMerchantSpace(){if(openPageOwner('merchant-space',{state:'default'}))return;S.store=true;S.logged=true;S.activeMode='merchant';S.mode='store';S.back=[];go('home',{},false);$('#screen').scrollTop=0;}
function openMerchantSubscription(state){const next=state||(S.merchantPartsState==='subscription'?'expired':S.merchantPlan==='premium'?'premium':S.merchantPlan==='upgrade-review'?'review':'default');go('merchant-subscription',{merchantSubscriptionState:next});}
function openMerchantCommercial(route,query={}){
 const target=new URL(window.SparyShopping.url(`pages/${route}/index.html`,{from:'merchant-space',account:'dual',role:'merchant',mode:'merchant',...query}));
 if(route==='MER-08-free-delivery'){
   const merchant=previewParams.get('persona') || window.sparyReviewContext?.().persona;
   if(merchantSurfacePreview && framePreview && !previewParams.has('persona') && previewParams.get('from')!=='root-review')target.searchParams.delete('persona');
   else target.searchParams.set('persona',merchant || 'guest');
   if(['permission','unauthorized','locked','guest','pending','blocked','suspended','denied','rejected'].includes(previewParams.get('state')) ||
      previewParams.has('merchant') && previewParams.get('merchant')!=='nash' ||
      previewParams.has('currency') && previewParams.get('currency')!=='JOD')target.searchParams.set('state','permission');
 }
 if(route==='MER-11-supplier-market'){
   if(previewParams.get('state')==='no-specialty' || previewParams.has('specialty'))target.searchParams.set('specialty',previewParams.get('state')==='no-specialty'?'none':previewParams.get('specialty'));
   const persona=previewParams.has('persona')?previewParams.get('persona'):window.sparyReviewContext?.().persona;
   const standalone=merchantSurfacePreview && framePreview && !previewParams.has('persona') && previewParams.get('from')!=='root-review';
   const denied=['permission','unauthorized','locked','denied','guest','pending'].includes(previewParams.get('state')) ||
     ['persona','account','role','mode','as','specialty','state'].some(key=>previewParams.getAll(key).length>1) ||
     previewParams.has('as') && previewParams.get('as')!=='merchant' || previewParams.get('account')==='customer' ||
     previewParams.has('role') && previewParams.get('role')!=='merchant';
   if (denied)target.searchParams.set('state','permission');
   if (standalone)target.searchParams.delete('persona');
   else target.searchParams.set('persona',persona || 'guest');
 }
 if(openPagePreview(target.href))return;
 window.location.assign(target.href);
}
function openMerchantSupplierOrders(){openMerchantCommercial('MER-12-supplier-orders',{state:'default'});}
function merchantTransferSheet(){sheet('تحويل يدوي للباقة المميّزة',`<div class="merchant-plan-sheet"><p class="merchant-plan-sheet__copy">حوّل قيمة الاشتراك بالطريقة الموضّحة، ثم أرسل رقم العملية أو صورة الإيصال. تبقى باقتك المجانية فعّالة حتى تراجع الإدارة التحويل.</p><div class="merchant-plan-transfer"><span>بيانات التحويل <small>توضيحية للمعاينة</small></span><dl><dt>المستفيد</dt><dd>Spary Subscriptions</dd><dt>IBAN</dt><dd dir="ltr">JO00 SPAR 0000 0000 0000 0000</dd><dt>سبب التحويل</dt><dd>ترقية متجر — رقم الحساب</dd></dl></div><label class="merchant-plan-transfer__field">رقم العملية أو المرجع<input type="text" placeholder="مثال: TRX-2048" dir="ltr"></label><label class="merchant-plan-transfer__upload"><input type="file" accept="image/*,.pdf"><span>${ic('upload',18)}إرفاق إيصال التحويل</span><small>JPG أو PDF · اختياري في المعاينة</small></label><div class="notice">${ic('shield',18)}لا تتغيّر الباقة بمجرد الإرسال؛ التفعيل يحتاج تأكيد الإدارة.</div><div class="sheet-buttons"><button class="primary" data-action="plan-transfer-submit">أرسلت التحويل، أرسل الطلب</button><button class="secondary" data-action="close-sheet">رجوع</button></div></div>`);}
function merchantPlanSheet(){
  const premium=S.merchantPlan==='premium',review=S.merchantPlan==='upgrade-review';
  if(premium){sheet('الباقة المميّزة',`<div class="merchant-plan-sheet"><div class="merchant-plan-sheet__active"><span class="merchant-plan-sheet__icon">${ic('shield',22)}</span><div><small>الباقة الحالية</small><b>الباقة المميّزة</b></div><strong>مفعّلة</strong></div><div class="merchant-plan-sheet__summary"><span>القطع المنشورة</span><b>حتى ٢٠٠ قطعة</b><span>العروض</span><b>متاحة</b><span>الحالة</span><b>باقي ٢٣ يومًا</b></div><div class="notice">${ic('info',18)}التجديد يدوي، وستظهر لك تنبيهات قبل انتهاء المدة.</div><div class="sheet-buttons"><button class="secondary" data-action="close-sheet">تمام</button></div></div>`);return;}
  if(review){sheet('طلب ترقية الباقة',`<div class="merchant-plan-sheet"><div class="merchant-plan-sheet__active merchant-plan-sheet__active--pending"><span class="merchant-plan-sheet__icon">${ic('clock',22)}</span><div><small>الحالة الحالية</small><b>قيد مراجعة الإدارة</b></div><strong>قيد المراجعة</strong></div><p class="merchant-plan-sheet__copy">أرسلنا طلب الترقية وإيصال التحويل للمراجعة. تبقى الباقة المجانية فعّالة حتى تؤكد الإدارة التحويل.</p><div class="notice">${ic('shield',18)}في التطبيق الفعلي، الترقية لا تتفعّل إلا بعد مطابقة التحويل وتأكيد الخطة.</div><div class="sheet-buttons"><button class="primary" data-action="plan-upgrade-preview">معاينة بعد الموافقة</button><button class="secondary" data-action="close-sheet">إغلاق</button></div></div>`);return;}
  sheet('ترقية باقة متجرك',`<div class="merchant-plan-sheet"><div class="merchant-plan-sheet__active"><span class="merchant-plan-sheet__icon">${ic('shield',22)}</span><div><small>الباقة الحالية</small><b>الباقة المجانية</b></div><strong>مفعّلة</strong></div><article class="merchant-plan-card"><div class="merchant-plan-card__head"><div><span>لما يكبر متجرك</span><h3>الباقة المميّزة</h3></div><b>حتى ٢٠٠ قطعة</b></div><ul><li>${ic('check',15)}حدود نشر أكبر للقطع</li><li>${ic('check',15)}إنشاء عروض للزبائن</li><li>${ic('check',15)}ظهور مستمر حسب مدة الاشتراك</li></ul><p>الاشتراك يتم بتحويل بنكي يدوي. بعد التحويل أرسل المرجع أو الإيصال، ثم تنتظر تأكيد الإدارة.</p></article><div class="sheet-buttons"><button class="primary" data-action="plan-upgrade-request">تابع إلى تعليمات التحويل</button><button class="secondary" data-action="close-sheet">لاحقًا</button></div></div>`);
}

function selectTab(tab){S.tab=tab;const tabs=$('.search-tabs');if(tabs)tabs.dataset.active=tab;document.querySelectorAll('.search-tabs button').forEach(b=>{const selected=b.dataset.value===tab;b.setAttribute('aria-selected',selected);b.tabIndex=selected?0:-1;});$('#search-panel').innerHTML=searchPanel();$('#search-panel').setAttribute('aria-labelledby','tab-'+tab);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b||b.closest('#cart-app'))return;const act=b.dataset.action,id=+b.dataset.id,val=b.dataset.value;
 if(accountPreview.actions(act,val))return;
  if(act==='products')go('products',{query:{},filters:{},sort:'price',productsFilter:'all',productsCategory:'all',productsQuery:'',productsSearchTab:'name',productsVehicle:{mk:'',md:'',yr:''},productsState:'default'});
 else if(serviceUI.action(act,b))return;
 else if(['home','orders','account'].includes(act))go(act);
 else if(act==='services')serviceUI.start();
  else if(act==='orders-login')login('orders');
  else if(act==='orders-retry'){S.ordersState='default';paint(true);toast('رجعت بيانات الطلبات للمعاينة');}
  else if(act==='order-reminder'){S.orderReminder=!S.orderReminder;paint(true);toast(S.orderReminder?'فعّلنا تذكير بداية المتابعة':'أوقفنا التذكير');}
  else if(act==='offers')go('offers',{query:{},filters:{},sort:'saving',offerFilter:'all',offerQuery:'',offerSearchTab:'name',offerVehicle:{mk:'',md:'',yr:''},
    offerState:S.page==='home' && emptyHomeOffers()?'empty':'default'});
  else if(act==='products-search')productsSearchSheet();
   else if(act==='products-search-tab'){S.productsSearchTab=val;S.tab=val;productsSearchSheet();}
   else if(act==='products-category'){
     const railOffset=$('.products-category-rail')?.scrollLeft||0;
     S.productsCategory=val||'all';S.productsState='default';paint(true);
     if(S.page==='products'&&S.productsVehicle?.source==='vin')revealEmptyVehicleCategory(railOffset);
   }
  else if((act==='products-mycar'&&S.page==='products')||act==='offer-mycar'){const c=myCar();if(c)changeCatalogSearch({vehicle:{mk:c.mk,md:c.md,yr:c.yr,...(act==='offer-mycar'?{source:'saved'}:{})}});}
  else if(act==='products-mycar'){const c=myCar();if(c){S.productsVehicle={mk:c.mk,md:c.md,yr:c.yr};S.productsFilter='car';S.productsQuery='';S.productsState='default';closeSheet();paint(true);toast('عرضنا القطع المناسبة لسيارتك');}}
   else if((act==='products-clear-query' && S.page==='products') || (act==='offer-clear-query' && S.page==='offers')){
     if(S.page==='offers') S.offerQuery='';
     else S.productsQuery='';
     S.q='';paint(true);
     if(catalogScope().vehicle)revealCatalogResults(S.page==='products' && S.productsVehicle?.source!=='vin');
     $(`[data-action="${S.page}-search"]`)?.focus({preventScroll:true});
   }
   else if(act==='products-clear-vin'||act==='products-clear-car'){
     S.productsVehicle={mk:'',md:'',yr:''};S.productsFilter='all';paint(true);if(S.productsQuery)revealCatalogResults();
   }
   else if(act==='products-vin-reset'){
     S.productsCategory='all';S.filters={};S.productsState='default';paint(true);
   }
   else if(act==='products-reset'){S.productsFilter='all';S.productsCategory='all';S.productsState='default';S.productsQuery='';S.productsVehicle={mk:'',md:'',yr:''};S.filters={};S.sort='price';closeSheet();paint(true);}
  else if(act==='products-retry'){S.productsState='default';paint(true);toast('رجعت القطع للمعاينة');}
  else if((act==='near-change'||act==='near-context')&&S.page==='products')productsNear.open();
  else if(act==='near-governorate'&&S.page==='products')productsNear.apply(val);
  else if(act==='catalog-edit-search')directorySearchSheet(S.page);
  else if(act==='offers-search')offersSearchSheet();
  else if(act==='offer-search-tab'){S.offerSearchTab=val;S.tab=val;offersSearchSheet();}
  else if(act==='offer-clear-car'){S.offerFilter='all';S.offerVehicle={mk:'',md:'',yr:''};paint(true);if(S.offerQuery)revealCatalogResults();}
  else if(act==='offer-clear-vin'){clearOfferVin();paint(true);if(S.offerQuery)revealCatalogResults();}
  else if(act==='offer-vin-reset'){S.offerCategory='all';S.offerFilter='all';S.filters={};paint(true);}
  else if(act==='offer-reset'){S.offerFilter='all';S.offerState='default';S.filters={};S.offerQuery='';S.offerVehicle={mk:'',md:'',yr:''};paint(true);}
 else if(act==='offer-retry'){S.offerState='default';paint(true);toast('رجعت العروض للمعاينة');}
 else if(act==='categories')go('categories');
 else if(act==='cart'){const capabilities=typeof PERSONA_CAPABILITIES!=='undefined'?(PERSONA_CAPABILITIES[role]||[]):[];S.cartRole=S.mode==='store'&&capabilities.includes('merchant')?'merchant':'customer';S.cartState=S.cartRole==='customer'&&!S.logged?'guest':'default';go('cart');}
 else if(act==='back')back();
 else if(act==='search-tab')selectTab(val);
 else if(act==='jump-finder'){$('#vehicle-finder').scrollIntoView({block:'start',behavior:'auto'});$('#tab-'+S.tab).focus({preventScroll:true});}
  else if(act==='ad-dot')changeHomeAd(id);
  else if(act==='merchant-ad-dot')changeMerchantAd(id);
  else if(act==='store-ad-dot')changeStoreAd(id);
 else if(act==='store-ad-open')document.querySelector('.store-page-body')?.scrollIntoView({behavior:'smooth',block:'start'});
  else if(act==='ad-open'){if(!window.sparySuppressAdClick)legacyMerchantResults({tr:HOME_ADS[id].merchant});}
  else if(act==='merchant-ad-open'){const ad=MERCHANT_ADS[id];if(ad&&!window.sparySuppressAdClick)openMerchantCommercial('MER-11-supplier-market',{view:'market',from:'merchant-home-ad',supplier:ad.supplier});}
 else if(act==='example')flyExample(b,val);
 else if(act==='car-pick')openCarPicker(val);
 else if(act==='car-choose')chooseCar(b.dataset.step,val);
 else if(act==='cat-pick')openCategory(val);
 else if(act==='category-car')editCategoryCar(val);
 else if(act==='category-all-cars')setCategoryCar(null);
 else if(act==='category-all-years')setCategoryCar({mk:S.mk,md:S.md,yr:''});
 else if(act==='mycar-add')openMyCar();
  else if(act==='mycar-search')searchMyCar();
 else if(act==='share-offer')shareOffer(id);
 else if(act==='share-product')shareProduct(id);
  else if(act==='store'){if(S.store&&S.mode==='store'){sheet('صفحة متجرك للزبائن',`<p>هي المعاينة العامة التي يشوفها الزبون: اسم المتجر، شارة الوكالة عند اعتمادها، وقطعك المنشورة.</p><div class="notice">مسار المتجر العام الموثق: <b>MER-03</b>. تبقى إدارة المتجر هنا، والمعاينة العامة منفصلة عن بيانات التاجر.</div><div class="sheet-buttons"><button class="primary" data-action="close-sheet">تمام</button></div>`);}else openStorePage(val||'nash');}
 else if(act==='free-terms')freeTermsSheet(val);
 else if(act==='store-more'){const c=S.logged&&myCar();const fit=c&&L.some(l=>l.tr===val&&l.mk===c.mk&&l.md===c.md&&matchesYear(l,c.yr)&&!S.cart.includes(l.id));openStorePage(val||'nash',fit?{mk:c.mk,md:c.md,year:c.yr}:{});}
 else if(act==='vin-demo'&&S.page!=='store'){
  const field=$('#vin');
  field.value='KMHDH41EBDU468213';
  field.dispatchEvent(new Event('input',{bubbles:true}));
 }
 else if(act==='vin-demo'){S.vin='KMHDH41EBDU468213';$('#vin').value=S.vin;$('#vin-count').textContent='17 / 17';}
 else if(act==='product')go('detail',{item:id});
 else if(act==='add')addBuyerItem(id);
 else if(act==='remove'){S.cart=S.cart.filter(i=>i!==id);paint(true);toast('أُزيلت القطعة من السلة');}
 else if(act==='location')sheet('اختَر محافظتك',`<p style="margin-bottom:16px">نرتّب الخيارات على أساس المحافظة اللي بتختارها.</p><div class="location-grid">${GOVS.map(g=>`<button data-action="choose-gov" data-value="${g}" aria-pressed="${S.gov===g}">${g}</button>`).join('')}</div>`);
 else if(act==='choose-gov')serviceUI.changeGovernorate(val);
 else if(act==='filters'||act==='catalog-edit')catalogFilters.open();
 else if(act==='clear-filters')catalogFilters.resetDraft();
 else if(act==='catalog-cancel')closeSheet();
 else if(act==='catalog-clear')catalogFilters.clear();
 else if(act==='catalog-remove')catalogFilters.remove(val);
 else if(act==='search-again'){S.tab='name';go('home');$('#q')?.focus();}
 else if(act==='promo')legacyMerchantResults({tr:'husseini'});
 else if(act==='merchant')openStorePage(val||'nash');

 else if(act==='merchant-parts')go('merchant-parts',{merchantPartsState:'default',merchantPartsFilter:'all',merchantPartsQuery:'',merchantPartsSort:'recent'});
 else if(act==='merchant-orders')go('merchant-orders',{merchantOrdersState:'default',merchantOrdersFilter:'all'});
 else if(act==='merchant-orders-supplier')openMerchantSupplierOrders();
 else if(act==='merchant-part-offer')openMerchantCommercial('MER-10-offers',{listing:id,from:'merchant-parts'});
 else if(act==='merchant-offers')openMerchantCommercial('MER-10-offers');
 else if(act==='merchant-parts-filter'){S.merchantPartsFilter=val;paint(true);}
 else if(act==='merchant-parts-retry'){S.merchantPartsState='default';paint(true);toast('رجعت قطع متجرك للمعاينة');}
 else if(act==='merchant-part-toggle'){
  if(!S.store||!S.logged||S.merchantPartsState==='permission'||previewMerchantPartsState==='permission'||merchantEditorOffline()){toast('تغيير ظهور القطعة يحتاج اتصالًا وحساب متجر مقبولًا.');return;}
  try{
   const saved=merchantListings.toggle(id);
   const part=MERCHANT_PARTS.find(p=>p.id===id),current=part&&merchantPartOverride(part);
   if(!saved&&!['published','hidden'].includes(current))return;
   const status=saved?.status||(current==='published'?'hidden':'published');
   if(!saved)S.merchantPartOverrides={...(S.merchantPartOverrides||{}),[id]:status};
   paint(true);toast(status==='hidden'?'أخفينا القطعة من متجرك':'رجّعنا القطعة للنشر');
  }catch(error){toast(error.message);}
 }
 else if(act==='merchant-part-reason')sheet('سبب عدم تفعيل القطعة',`<p>هذه القطعة محفوظة في متجرك لكنها لا تظهر للزبائن حاليًا.</p><div class="notice">${ic('info',18)}السبب النهائي تحدده قواعد النشر والإدارة. راجع بيانات القطعة ثم أرسلها للمراجعة عند الحاجة.</div><div class="sheet-buttons"><button class="primary" data-action="merchant-part-edit-start" data-id="${id}">فتح التعديل${ic('chev',17)}</button><button class="secondary" data-action="close-sheet">رجوع</button></div>`);
 else if(act==='merchant-part-add'){merchantEditorDraft=null;go('merchant-part-editor',{merchantPartEditorMode:'add',merchantPartEditorId:0,merchantPartEditorState:'default'});}
 else if(act==='merchant-part-start'){merchantEditorDraft=null;go('merchant-part-editor',{merchantPartEditorMode:'add',merchantPartEditorId:0,merchantPartEditorState:'default'});}
 else if(act==='merchant-part-edit'){merchantEditorDraft=null;if(Number.isSafeInteger(id)&&id>0)go('merchant-part-editor',{merchantPartEditorMode:'edit',merchantPartEditorId:id,merchantPartEditorState:'default'});}
 else if(act==='merchant-part-edit-start'){merchantEditorDraft=null;go('merchant-part-editor',{merchantPartEditorMode:'edit',merchantPartEditorId:id,merchantPartEditorState:'default'});}
 else if(act==='merchant-name-request'){openMerchantNameRequest(S.merchantPartsQuery);}
 else if(act==='merchant-name-request-submit'){const input=$('#merchant-name-request-input');if(!input?.value.trim()){input?.focus();toast('اكتب اسم القطعة أولًا');}else{closeSheet();toast('أرسلنا طلب الاسم للإدارة للمراجعة');}}
 else if(act==='merchant-retry'){S.merchantState='default';paint(true);toast('رجعنا بيانات متجرك للمعاينة');}
 else if(act==='mode'){
   if(roleSession.signedOut() || !roleSession.has(role,val))return;
   const definition=typeof reviewModeDefinition==='function'?reviewModeDefinition(val):null;
   if(!definition)return;
   if(definition.owner==='supplier-space'){openRoleSurface('supplier-space',definition.id);return;}
   if(definition.owner==='provider-space'){openRoleSurface('provider-space',definition.id);return;}
   if(S.page==='account'&&framePreview){
     const target=new URL('index.html',location.href);
     target.search=new URLSearchParams({screen:val==='merchant'?'merchant-space':'home',persona:role,mode:val,frame:'1'});
     location.assign(target.href);return;
   }
   applyReviewMode(definition.id);
 }

 else if(act==='merchant-commission-info')sheet('عمولة البيع',`${saleCommission.breakdown()}<div class="sheet-buttons"><button class="primary" data-action="close-sheet">تمام</button></div>`);
 else if(act==='st-plan')openMerchantSubscription();
 else if(act==='plan-upgrade-request')merchantTransferSheet();
 else if(act==='plan-transfer-submit'){S.merchantPlan='upgrade-review';closeSheet();paint(true);toast('تم إرسال طلب الترقية وإيصال التحويل للمراجعة');}
 else if(act==='plan-upgrade-preview'){S.merchantPlan='premium';closeSheet();paint(true);toast('تمت معاينة المتجر بعد قبول الترقية');}
 else if(act==='st-add'){go('merchant-part-editor',{merchantPartEditorMode:'add',merchantPartEditorId:0,merchantPartEditorState:'default'});}
 else if(act==='st-offer')openMerchantCommercial('MER-10-offers');
 else if(act==='st-free')openMerchantCommercial('MER-08-free-delivery');
 else if(act==='st-ad')openMerchantCommercial('MER-08-free-delivery');
 else if(act==='specialties' && S.store && S.mode==='store')businessSpace.open(carPersona(),'merchant');
 else if(act==='merchant-supplier-market')openMerchantCommercial('MER-11-supplier-market');
 else if(act==='merchant-supply-market')openMerchantCommercial('MER-11-supplier-market',{view:'market'});
 else if(act==='merchant-supplier-orders')openMerchantSupplierOrders();
 else if(act==='supplier-preview')openMerchantCommercial('MER-13-merchant-supplier',{supplier:val});
 else if(act==='supplier-banner-part'){
   const banner=b.closest('[data-banner]')?.dataset.banner;
   if(supplierCampaigns().some(row=>row.id===banner && row.items.some(item=>item.id===val)))
     openMerchantCommercial('MER-14-merchant-supplier-part',{part:val});
   else {refreshSupplierBanners();toast('لم يعد الإعلان متاحًا لهذا الصنف.');}
 }
 else if(act==='supply-preview')openMerchantCommercial('MER-14-merchant-supplier-part',{part:val});
 else if(act==='login')login();
 else if(act?.startsWith('auth-'))authPreview.action(act);
 else if(act==='checkout'){if(!S.logged)login('checkout');else go('checkout');}
 else if(act==='addresses'){
  if(!S.logged)window.SparyShopping.go('index.html',{screen:'auth',frame:1,state:'phone',from:'addresses',persona:'guest',mode:'customer',role:'customer'});
  else openAddresses();
 }
 else if(act==='my-car'){if(!S.logged)login('my-car');else openMyCarPage();}
 else if(act==='notifications'){if(!S.logged)login('notifications');else openNotifications();}
  else if(act==='merchant-space')openMerchantSpace();
  else if(act==='cancel-order'){sheet('إلغاء الطلب كاملًا',`<p>يمكنك الإلغاء قبل أن يستلم المندوب القطع من التاجر. سيُلغى كل ما تبقى من القطع ضمن هذا الطلب. هل تريد المتابعة؟</p><div class="sheet-buttons"><button class="primary" data-action="confirm-cancel" data-id="${id}">نعم، ألغِ الطلب كاملًا</button><button class="secondary" data-action="close-sheet">رجوع</button></div>`);}
  else if(act==='cancel-part'){const l=L.find(x=>x.id===id);if(!l)return;sheet('إلغاء قطعة من الطلب',`<p>ستبقى بقية القطع ضمن الطلب وتتابع مسارها. لا يمكن التراجع عن إلغاء هذه القطعة بعد التأكيد.</p><div class="sheet-buttons"><button class="primary" data-action="confirm-cancel-part" data-id="${id}">نعم، ألغِ القطعة</button><button class="secondary" data-action="close-sheet">رجوع</button></div>`);}
  else if(act==='confirm-cancel'){const order=S.orders.find(o=>o.id===id);if(order)order.cancelled=true;S.cancelledOrderParts=[];S.ordersState='cancelled';closeSheet();paint();toast('أُلغي الطلب التجريبي');}
  else if(act==='confirm-cancel-part'){S.cancelledOrderParts=Array.from(new Set([...(S.cancelledOrderParts||[]),id]));const current=ordersPreviewOrder();const remaining=(current.parts||[]).filter(part=>part.state!=='cancelled');S.ordersState=remaining.length?'part-cancelled':'cancelled';closeSheet();paint();toast('أُلغيَت القطعة من الطلب التجريبي');}
 else if(act==='close-sheet')closeSheet();
  else if(act==='reset-demo'){Object.assign(S,{page:'home',nav:'home',q:'',tab:'name',mk:'',md:'',yr:'',vin:'',cart:[],orders:[],cancelledOrderParts:[],back:[],filters:{},query:{},ordersState:'default',orderReminder:false,productsCategory:'all',logged:false,phone:'',authState:'phone',authAttempts:0,authResends:0,address:null,merchantPlan:'free'});paint();toast('جاهزة لتجربة جديدة');}
});
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-action]');
 if(!button)return;
 const action=button.dataset.action;
 if(action==='offers'&&S.page!=='offers')S.offerCategory='all';
 if(action==='offer-reset')S.offerCategory='all';
 if(S.page==='offers'&&action==='products-category'){
  S.offerCategory=button.dataset.value||'all';
  S.offerState='default';
  paint(true);
  e.stopImmediatePropagation();
 }
},true);
document.addEventListener('input',e=>{if(e.target.id==='q'){S.q=e.target.value;const hint=$('#recognized-name');if(hint)hint.innerHTML=recognizedName(S.q);}if(e.target.id==='merchant-parts-search'){S.merchantPartsQuery=e.target.value;if(S.page==='merchant-parts')refreshMerchantPartsResults();}if(e.target.id==='vin'){
  const field=e.target;
  const value=field.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g,'').slice(0,17);
  if(S.page==='store')S.vin=value;
  else if($('#vin-help').hasAttribute('role')){
   field.removeAttribute('aria-invalid');
   $('#vin-help').removeAttribute('role');
   $('#vin-help').textContent='راجع مواصفات القطعة قبل الطلب.';
  }
  field.value=value;
  $('#vin-count').textContent=value.length+' / 17';
  document.querySelectorAll('.vin-meter i').forEach((x,i)=>x.classList.toggle('on',i<value.length));
 }
 authPreview.input(e.target);
});
document.addEventListener('change',e=>{const id=e.target.id,v=e.target.value;if(id==='make'){S.mk=v;S.md='';S.yr='';$('#search-panel').innerHTML=searchPanel();$('#model')?.focus();}if(id==='model'){S.md=v;S.yr='';$('#search-panel').innerHTML=searchPanel();$('#year')?.focus();}if(id==='year'){S.yr=v;$('#search-panel').innerHTML=searchPanel();$('#car-form .car-go')?.focus();}if(id==='merchant-parts-sort'){S.merchantPartsSort=v;paint(true);}if(id==='offer-sort'){S.sort=v;paint(true);}else if(id==='products-sort'){if(S.page==='products'&&v==='near'){e.target.value=S.sort;productsNear.open();return;}S.productsState='default';S.sort=v;paint(true);}else if(id==='sort'){S.sort=v;paint();}if(id==='palette'||id==='theme'){document.documentElement.dataset[id]=v;try{localStorage.setItem('spary-v12-'+id,v);}catch{}}});
document.addEventListener('submit',e=>{
  const form=e.target;if(!['name-form','car-form','vin-form','filters-form','auth-phone-form','auth-otp-form','checkout-form'].includes(form.id))return;e.preventDefault();
  if(form.id==='name-form'){S.q=$('#q').value.trim();if(S.page!=='store'&&form.closest('#offer-search-sheet,#products-search-sheet'))return changeCatalogSearch({query:S.q});if(form.closest('#products-search-sheet')){S.productsQuery=S.q;S.productsFilter='all';S.productsState='default';closeSheet();paint(true);if(S.q)revealCatalogResults();return;}if(S.q)search({text:S.q});}
  if(form.id==='car-form'){if(!S.mk||!S.md||!S.yr)return openCarPicker(!S.mk?'make':!S.md?'model':'year');if(S.page!=='store'&&form.closest('#offer-search-sheet,#products-search-sheet'))return changeCatalogSearch({vehicle:{mk:S.mk,md:S.md,yr:S.yr}});if($('#products-search-sheet')){S.productsVehicle={mk:S.mk,md:S.md,yr:S.yr};S.productsQuery='';S.productsFilter='car';S.productsState='default';closeSheet();paint(true);return;}search({mk:S.mk,md:S.md,year:S.yr,source:'car'});}
  if(form.id==='vin-form'){const found=form.querySelector('#vin').value==='KMHDH41EBDU468213';if(S.page!=='store')return submitCatalogVin(form,found);if($('#products-search-sheet')){if(found){S.productsVehicle={mk:'hyundai',md:'avante',yr:2013};S.productsFilter='car';S.productsQuery='';S.productsState='default';}else{S.productsFilter='all';S.productsQuery='';S.productsState='empty';}closeSheet();paint(true);return;}}
 if(form.id==='auth-phone-form'||form.id==='auth-otp-form')authPreview.submit(form);
 if(form.id==='filters-form')catalogFilters.submit(form);
 if(form.id==='checkout-form'){const data=Object.fromEntries(new FormData(form));const proceed=()=>{S.address=data;S.gov=data.gov;const order={id:1001+S.orders.length,items:[...S.cart],gov:data.gov,total:retailBill().total,freeShip:shipping()===0,cancelled:false};S.orders.unshift(order);S.cart=[];go('orders');toast('أُنشئ طلب المعاينة محليًا. لم يُرسل للتجار.');};
  if(S.logged && window.listingInquiry?.guard)listingInquiry.guard(S.cart,proceed);else proceed();
 }
});
document.addEventListener('keydown',e=>{if(e.target.closest('.search-tabs')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const tabs=['name','car','vin'];let i=tabs.indexOf(S.tab);i=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowLeft'?1:2))%3;selectTab(tabs[i]);$('#tab-'+tabs[i]).focus();}});
document.addEventListener('keydown',e=>{const rail=e.target.closest('.products-category-rail');if(!rail||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...rail.querySelectorAll('[role="tab"]')],current=tabs.indexOf(e.target);if(current<0)return;const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(current+(e.key==='ArrowLeft'?1:tabs.length-1))%tabs.length;tabs[next]?.focus();tabs[next]?.click();});
document.addEventListener('click',e=>{
 const catalogLink=e.target.closest('#page-catalog-open');
 if(catalogLink){
  if(e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();
  const option=$('#page-catalog-select')?.selectedOptions?.[0];
  openPagePreview(catalogLink.href,{id:option?.value?.split('/').pop()?.replace('-index.html','')||'',title:option?.textContent||''});
  return;
 }
 if(e.target.closest('#review-stage-home'))closePagePreview();
});

function refreshMerchantSpecialties(){
  // The specialty badge, campaigns, supplier cards and prices share one access decision.
  if(S.page==='home' && S.store && S.mode==='store')paint(true);
}
document.addEventListener('spary:specialties',refreshMerchantSpecialties);
window.addEventListener('storage',event=>{
  if(!event.key || event.key.startsWith('spary-specialties:'))refreshMerchantSpecialties();
});
$('#sheet-close').innerHTML=ic('x',21);$('#sheet-close').onclick=closeSheet;$('#sheet').addEventListener('click',e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet();}});
renderRoles();const studioLogo=$('#studio-logo');if(studioLogo)studioLogo.innerHTML=LOCKUP;
for(const id of ['palette','theme'])try{const stored=localStorage.getItem('spary-v12-'+id);if(stored&&[...$('#'+id).options].some(o=>o.value===stored)){document.documentElement.dataset[id]=stored;$('#'+id).value=stored;}}catch{}
{
 const askedHash=new URLSearchParams(location.hash.slice(1)).get('as');
 const asked=resolvedPersona;
 const askedMode=previewParams.get('mode');
 if(asked && (requestedPersona||asked!=='guest'||roleSession.signedOut())){
   setRole(asked,true);
   const mode=askedMode||((typeof merchantSurfacePreview!=='undefined'&&merchantSurfacePreview)?'merchant':'');
   if(mode&&typeof applyReviewMode==='function'&&applyReviewMode(mode,true))paint();
 }
}
accountPreview.attach();
const authPaint=paint;
paint=function(keep=false){authPaint(keep);authPreview.mounted();accountPreview.watch();document.dispatchEvent(new Event('spary:surface'));};
const directCatalogCriteria=['category','mk','md','year'].some(key=>previewParams.has(key)) &&
 ['category','mk','md','year','via'].every(key=>previewParams.getAll(key).length<=1) &&
 previewParams.get('via')!=='vin';
const catalogReview=initialPage==='products'&&!previewParams.has('vin')&&
 (previewParams.get('from')==='root-review'||directCatalogCriteria);
const catalogEntry=catalogReview?previewParams.get('via'):null;
if(catalogReview){
 const category=previewParams.get('category');
 const mk=previewParams.get('mk'),md=previewParams.get('md'),yr=previewParams.get('year')||'';
 const viaVin=catalogEntry==='vin';
 const context={text:viaVin?'':S.productsQuery};
 if(CATS.some(c=>c.id===category))context.category=category;
 // Category picks can finish at the model. Never infer a saved year for that path.
 if((!catalogEntry||catalogEntry==='car'||viaVin)&&modelOf(mk,md)&&
    ((!yr&&!viaVin)||/^(19|20)\d{2}$/.test(yr))){
  Object.assign(context,{mk,md,yr,source:viaVin?'vin':'car'});
 }
 Object.assign(S,productsCatalogParams(context),{productsState:S.productsState});
}
paint();
if(catalogReview&&(S.productsCategory!=='all'||S.productsVehicle?.source==='vin'||(catalogEntry==='name'&&S.productsQuery))){
 document.addEventListener('DOMContentLoaded',()=>revealCatalogResults(S.productsCategory!=='all'),{once:true});
}


retailDelivery.watch(()=>{
 if(['home','offers','products','results','store','checkout','detail'].includes(S.page))paint(true);
});
window.addEventListener('pageshow',event=>{
 if(!event.persisted || !['home','offers','products','store','detail','cart'].includes(S.page))return;
 S.cart=retailRows().map(row=>row.id);
 paint(true);
});
retailCatalog.watch(()=>{
  if (S.page==='merchant-part-editor') return merchantEditorRefreshPrice();
  if (!['home','offers','products','results','store','cart','checkout','detail','merchant-parts'].includes(S.page)) return;
  S.cart=S.cart.filter(id=>retailCatalog.find(id));
  paint(true);
});
