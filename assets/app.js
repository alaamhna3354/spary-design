'use strict';
const $=s=>document.querySelector(s);
const previewParams=new URLSearchParams(location.search);
const previewScreen=previewParams.get('screen');
const framePreview=previewParams.get('frame')==='1';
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
const previewAuthState=previewScreen==='auth'?previewParams.get('state')||'phone':'phone';
const previewAuthPhone=previewParams.get('phone')||(['phone-filled','phone-loading','phone-error','otp','otp-error','otp-loading','otp-expired','locked','success'].includes(previewAuthState)?'0790000142':'');
const previewOfferState=['loading','empty','error','expired'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewProductsState=['loading','empty','error'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewOrdersState=['loading','empty','error','outside-hours','confirmed','shipping','delivered','cancelled','part-cancelled','guest'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewMerchantOrdersState=['loading','empty','error','offline','permission','reminder','delivered','refused','customer-rating','customer-rated'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewMerchantSubscriptionState=['free','upgrade','transfer','review','premium','ending','expired','loading','offline','error','permission'].includes(previewParams.get('state'))?previewParams.get('state'):'default';
const previewDetailItem=Number(previewParams.get('item'))||13;
const previewStoreAgency=previewParams.get('agency')==='1';
const initialPage=previewScreen==='categories'?'categories':previewScreen==='services'?'services':previewScreen==='account'?'account':previewScreen==='auth'?'auth':previewScreen==='offers'?'offers':previewScreen==='products'?'products':previewScreen==='store'?'store':previewScreen==='orders'?'orders':previewScreen==='detail'?'detail':previewMerchantSubscription?'merchant-subscription':previewMerchantOrders?'merchant-orders':previewMerchantNameRequest?'merchant-part-name-request':previewMerchantPartEditor?'merchant-part-editor':previewMerchantParts?'merchant-parts':'home';
const previewAccountLogged=previewScreen==='account'&&previewParams.get('state')==='logged';
const merchantSurfacePreview=previewMerchantSpace||previewMerchantParts||previewMerchantPartEditor||previewMerchantNameRequest||previewMerchantOrders||previewMerchantSubscription;
if(framePreview)document.documentElement.classList.add('frame-mode');
const initialBasket=window.SparyShopping?.basket([])||[];
const S={page:initialPage,nav:['home','offers','products','services','account','merchant-parts','merchant-orders','merchant-subscription'].includes(initialPage)?initialPage:'home',tab:'name',q:'',mk:'',md:'',yr:'',vin:'',gov:'عمّان',cart:initialBasket.map(item=>item.id),cartRole:'customer',cartState:'default',filters:{},sort:initialPage==='offers'?'saving':'price',query:{},publicStoreId:previewParams.get('store')||'nash',publicStoreAgency:previewStoreAgency,item:previewScreen==='detail'?previewDetailItem:null,serviceType:'',offerFilter:'all',offerQuery:'',offerSearchTab:'name',offerVehicle:{mk:'',md:'',yr:''},offerState:previewScreen==='offers'?previewOfferState:'default',productsState:previewScreen==='products'||previewScreen==='store'?previewProductsState:'default',productsFilter:'all',productsCategory:'all',productsQuery:'',productsSearchTab:'name',productsVehicle:{mk:'',md:'',yr:''},ordersState:previewScreen==='orders'?previewOrdersState:'default',orderReminder:false,notificationUnread:3,logged:previewAccountLogged||merchantSurfacePreview,phone:previewAccountLogged||merchantSurfacePreview?'0790000142':previewAuthPhone,authState:previewAuthState,authAttempts:0,authResends:0,orders:[],cancelledOrderParts:[],back:[],store:merchantSurfacePreview,activeMode:merchantSurfacePreview?'merchant':'customer',mode:merchantSurfacePreview?'store':'shop',merchantState:previewMerchantState,merchantOrdersView:previewMerchantOrdersView,merchantPlan:previewMerchantPlan,merchantAgency:previewMerchantAgency,merchantAgencyInitials:previewMerchantAgencyInitials,merchantPartsState:previewMerchantPartsState,merchantPartsFilter:'all',merchantPartsQuery:'',merchantPartsSort:'recent',merchantOrdersState:previewMerchantOrders?previewMerchantOrdersState:'default',merchantOrdersFilter:'all',merchantOrderOverrides:{},merchantSubscriptionState:previewMerchantSubscription?previewMerchantSubscriptionState:'default',merchantPartEditorMode:previewMerchantPartEditor?(previewParams.get('mode')||'add'):'add',merchantPartEditorId:Number(previewParams.get('id'))||0,merchantPartEditorState:previewMerchantPartEditor&&['loading','permission','error','validation','offline'].includes(previewParams.get('state'))?previewParams.get('state'):'default',merchantPartEditorPrefillName:'',merchantNameRequestState:previewMerchantNameRequest&&['loading','permission','error','offline','review'].includes(previewParams.get('state'))?previewParams.get('state'):'default'};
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
function card(l){const t=TR[l.tr],added=S.cart.includes(l.id);return `<article class="product"><button class="product-open" data-action="product" data-id="${l.id}" aria-label="عرض ${nm(l.n).name} من ${t.name}"><div class="product-img"><img src="${photo(l)}" alt="${nm(l.n).name}" loading="lazy">${l.offer?`<span class="discount">خصم ${l.offer.pct}%</span>`:''}${l.feat?'<span class="paid-tag">مميّز</span>':''}</div><div class="product-body">${badges(l)}<h3>${productName(l)}</h3><span class="fit">${l.cars}</span>${detailPrice(l)}${l.offer?`<div class="ends">${ic('clock',12)}حتى ${l.offer.ends}</div>`:''}<div class="seller">${ic('store',12)}<span>${t.name}</span><b>${ic('star',10)}${t.rating}</b></div>${t.free?`<span class="fd-mini">${ic('truck',12)}توصيل مجاني بشروط</span>`:''}</div></button><button class="add ${added?'added':''}" data-action="add" data-id="${l.id}" aria-label="${added?'القطعة في السلة':'أضف '+nm(l.n).name+' للسلة'}">${ic(added?'check':'plus',16)}${added?'في السلة':'أضف للسلة'}</button></article>`;}
function serviceRow(s){return `<div class="service-row"><span class="service-symbol">${ic(s.icon,21)}</span><button class="service-copy" data-action="service" data-id="${s.id}"><b>${s.name}</b><small>${s.type} · ${s.area}</small></button><button class="wa" data-action="whatsapp" data-id="${s.id}" aria-label="تواصل مع ${s.name} عبر واتساب">${WHATSAPP_ICON}</button></div>`;}
function notificationButton(surface=false){if(!S.logged)return '';const cls=surface?'surface-top-action surface-top-action--accent surface-top-action--notification':'icon-btn',size=surface?19:20,unread=S.notificationUnread??3,context=window.sparyReviewContext?.()||{},mode=context.mode||'customer',roleName=mode==='merchant'?'حساب التاجر':mode==='supplier'?'حساب المورد':mode==='provider'?'حساب مزود الخدمة':'حساب الزبون';return `<button class="${cls}" data-action="notifications" aria-label="الإشعارات، ${unread} جديدة في ${roleName}">${ic('bell',size)}<span class="cart-badge notification-badge">${unread}</span></button>`;}
function accountPageHero(){const logged=S.logged;const context=logged?`<div class="surface-page-context account-page-context account-page-context--logged"><span class="surface-page-context__icon account-context-avatar"><b>أ</b></span><span class="surface-page-context__copy"><small>حساب زبون</small><b>أحمد</b></span><span class="account-context-status">مفعّل</span></div>`:`<button class="surface-page-context account-page-context" data-action="login"><span class="surface-page-context__icon">${ic('user',17)}</span><span class="surface-page-context__copy"><small>مساحة الزبون</small><b>الدخول برقم الموبايل</b></span>${ic('chev',15)}</button>`;return `<header class="surface-page-hero surface-page-hero--profile account-page-hero"><div class="surface-page-top"><button class="surface-top-action" data-action="back" aria-label="رجوع">${ic('back')}</button><div class="surface-page-brand surface-page-brand--page-title">${mark(24)}<span>حسابي</span></div><div class="surface-page-top-actions">${notificationButton(true)}<button class="surface-top-action surface-top-action--accent" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div></div><div class="surface-page-copy"><h1>${logged?'حسابك على <em>Spary.</em>':'كل شيء إلك، <em>بمكان واحد.</em>'}</h1><p>${logged?'كل نشاطك واضح، من طلباتك لإعداداتك.':'تصفّح كضيف أو سجّل دخولك حتى تحفظ طلباتك وعناوينك.'}</p></div>${context}</header>`;}
function header(title,sub='',back=true,brand='Spary'){if(title==='حسابي')return accountPageHero();return `<header class="surface-page-hero surface-page-hero--generic ${brand==='الفئات'?'surface-page-hero--categories':''}"><div class="surface-page-top">${back?`<button class="surface-top-action" data-action="back" aria-label="رجوع">${ic('back')}</button>`:'<span></span>'}<div class="surface-page-brand ${brand==='Spary'?'surface-page-brand--lockup':'surface-page-brand--page-title'}">${brand==='Spary'?LOCKUP:`${mark(24)}<span>${esc(brand)}</span>`}</div><div class="surface-page-top-actions">${notificationButton(true)}<button class="surface-top-action surface-top-action--accent" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div></div>${title?`<div class="surface-page-copy"><h1>${title}</h1>${sub?`<p>${esc(sub)}</p>`:''}</div>`:''}</header>`;}
function empty(icon,title,copy,action='home',label='ابدأ من الرئيسية'){return `<div class="empty"><div class="empty-icon">${ic(icon,34)}</div><h2>${title}</h2><p>${copy}</p><button class="primary" data-action="${action}">${label}${ic('chev',17)}</button></div>`;}
function searchPanel(tab=S.tab){
 if(tab==='car'){const mk=makeOf(S.mk),md=modelOf(S.mk,S.md),car=[mk?.name,md?.name,S.yr].filter(Boolean).join(' ');const steps=[['make','الصانع',mk?.name,true],['model','الموديل',md?.name,!!S.mk],['year','السنة',S.yr,!!S.md]];return `<form id="car-form"><div class="search-label">خلّينا نبدأ من سيارتك</div><div class="car-fields car-steps">${steps.map(([id,label,value,open],i)=>`<button type="button" class="car-step ${value?'done':open?'now':'locked'}" data-action="car-pick" data-value="${id}" ${open?'':'disabled'} aria-haspopup="dialog" aria-label="${label}: ${value||'اختَر'}"><span class="step-badge" aria-hidden="true">${value?ic('check',13):i+1}</span><span class="step-text" aria-hidden="true"><small>${label}</small><b>${value||'اختَر'}</b></span>${ic('down',13)}</button>`).join('')}</div><button class="primary car-go" type="submit">${ic('search',18)}${S.mk&&S.md?`شوف قطع ${car}`:'شوف قطع سيارتك'}</button></form>`;}
 if(tab==='vin')return `<form id="vin-form"><label class="search-label" for="vin">رقم الشاسيه <span id="vin-count">${S.vin.length} / 17</span></label><div class="search-input">${ic('vin',20)}<input id="vin" aria-describedby="vin-help" value="${esc(S.vin)}" placeholder="17 خانة" maxlength="17" pattern="[A-HJ-NPR-Z0-9]{17}" dir="ltr" autocomplete="off" autocapitalize="characters" required><button class="search-submit" type="submit">ابحث</button></div><div class="vin-meter" aria-hidden="true">${Array.from({length:17},(_,i)=>`<i class="${i<S.vin.length?'on':''}"></i>`).join('')}</div><div class="examples"><span>من رخصة السيارة أو أسفل الزجاج.</span><button data-action="vin-demo" type="button">جرّب مثالًا</button></div><p class="search-help" id="vin-help">نتائج الشاسيه تساعدك تعرف الملاءمة. تأكّد مع التاجر قبل الطلب.</p></form>`;
 return `<form id="name-form" role="search"><label class="search-label" for="q">شو القطعة اللي بتدور عليها؟</label><div class="search-input"><input id="q" value="${esc(S.q)}" type="search" placeholder="اسمها، اسمها الشعبي، أو رقم OEM" autocomplete="off" required aria-label="اسم القطعة أو رقم OEM"><button class="search-submit" type="submit" aria-label="ابحث">${ic('search',17)}<span>ابحث</span></button></div><div id="recognized-name" class="recognized-name" aria-live="polite">${recognizedName(S.q)}</div><div class="examples"><span>جرّب</span>${['فحمات بريك','دينمو','رديتر'].map(q=>`<button type="button" data-action="example" data-value="${q}">${q}</button>`).join('')}</div></form>`;
}
function home(){if(S.store&&S.mode==='store')return storeHome();const offers=L.filter(l=>l.offer).sort((a,b)=>a.offer.days-b.offer.days);const near=SVCS.filter(s=>s.gov===S.gov).slice(0,2);return `<section class="hero"><div class="hero-art" aria-hidden="true"><span class="hero-ring"></span><span class="hero-disc"></span><span class="hero-speed"></span><img class="hero-part hero-shock" src="assets/hero-shock.webp" alt=""><img class="hero-part hero-pads" src="assets/hero-pads.webp" alt=""><img class="hero-part hero-headlight" src="assets/hero-headlight.webp" alt="" fetchpriority="high"></div><header class="app-header"><div class="app-logo" aria-label="Spary">${LOCKUP}</div><div class="header-actions">${S.logged?'':`<button class="icon-btn" data-action="login" aria-label="تسجيل الدخول">${ic('user',20)}</button>`}${notificationButton()}<button class="icon-btn" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart',21)}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div></header>${capacitySwitch()}<button class="location" data-action="location">${ic('pin',14)}الأقرب إلى <b>${S.gov}</b>${ic('down',13)}</button><div class="hero-copy"><span class="eyebrow">كل قطعة. إلها وصلة.</span><h1>كل قطعة.<br><em>إلها وصلة.</em></h1><p>قطع جديدة ومستعملة، من تجّار الأردن.</p></div></section><section class="search-hub unified-search" aria-label="ابحث عن قطعتك">${myCarChip()}<div class="search-tabs" role="tablist" aria-label="طريقة البحث" data-active="${S.tab}"><span class="tab-ink" aria-hidden="true"></span>${[["name","اسم القطعة","search"],["car","السيارة","car"],["vin","الشاسيه","vin"]].map(([id,label,icon])=>`<button id="tab-${id}" role="tab" aria-selected="${S.tab===id}" aria-controls="search-panel" tabindex="${S.tab===id?0:-1}" data-action="search-tab" data-value="${id}"><span class="tab-icon">${ic(icon,15)}<i class="tab-fx"></i></span>${label}</button>`).join("")}</div><div id="search-panel" class="search-panel" role="tabpanel" aria-labelledby="tab-${S.tab}">${searchPanel()}</div></section>${orderTrack()}${advertisingBanner()}<div class="trust"><span><i class="trust-ico trust-track">${ic('orders',20)}</i>متابعة الطلب</span><span><i class="trust-ico trust-ship">${ic('truck',20)}</i>توصيل لبابك</span><span><i class="trust-ico trust-pay">${ic('cash',20)}</i>الدفع عند الاستلام</span></div>${shopByCategory()}<section class="section deals" aria-labelledby="deals-title">${dealsHead()}<div class="products-rail deals-rail">${offers.map(offerCard).join('')}</div></section><section class="section">${titleSection('خدمات حواليك','مساعدة لسيارتك، من القريب عليك.','services')}${roadsideCard()}</section>${featuredStores()}${featuredShelf()}${homeSign()}`;}
function categories(){return header('', '', true, 'الفئات')+categoryDirectory();}
function offerPageHero(){return `<header class="surface-page-hero surface-page-hero--offers offers-page-hero"><div class="surface-page-top"><button class="surface-top-action" data-action="back" aria-label="رجوع">${ic('back')}</button><div class="surface-page-brand surface-page-brand--page-title">${mark(24)}<span>العروض</span></div><button class="surface-top-action surface-top-action--accent" data-action="cart" aria-label="السلة، ${S.cart.length} قطع">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div><div class="surface-page-copy"><h1>سعر أخف.<br><em>قرار أوضح.</em></h1><p>عروض سارية من تجّار الأردن، مع تاريخ الانتهاء على كل قطعة.</p></div><button class="surface-page-context offers-page-context" data-action="location"><span class="surface-page-context__icon">${ic('pin',17)}</span><span class="surface-page-context__copy"><small>العروض الأقرب إلى</small><b>${S.gov}</b></span>${ic('down',15)}</button></header>`;}
function offerPageCard(l,i=0,expired=false){const t=TR[l.tr],now=lp(l),added=S.cart.includes(l.id),o=l.offer;return `<article class="offer-directory-card ${expired?'is-expired':''}" style="--offer-index:${i}"><button class="offer-directory-card__open" data-action="product" data-id="${l.id}" aria-label="عرض ${nm(l.n).name} من ${t.name}"><div class="offer-directory-card__media"><img src="${photo(l)}" alt="${nm(l.n).name}" loading="${i?'lazy':'eager'}"><span class="offer-directory-card__discount">${expired?'انتهى':'خصم '+o.pct+'%'}</span><div class="offer-directory-card__tags">${catalogMediaTags(l)}</div></div><div class="offer-directory-card__body"><div class="offer-directory-card__eyebrow">${ic('tag',13)}عرض على قطعة</div><h2>${productName(l)}</h2><p class="offer-directory-card__fit">${ic('car',14)}${l.cars}</p><div class="offer-directory-card__price"><div><small>سعر العرض</small><b>${price(now)}<i>د.أ</i></b></div><div><small>قبل العرض</small><s>${price(l.price)}</s></div></div><div class="offer-directory-card__meta"><span class="offer-directory-card__ends">${ic('clock',13)}${expired?'انتهى العرض':'ساري حتى '+o.ends}</span></div></button><div class="offer-directory-card__actions"><button class="offer-directory-card__add ${added?'is-added':''}" data-action="add" data-id="${l.id}" ${expired?'disabled':''}>${ic(expired?'clock':added?'check':'cart',17)}${expired?'انتهى العرض':added?'في السلة':'أضف للسلة'}</button><button class="offer-directory-card__share" data-action="share-offer" data-id="${l.id}" aria-label="شارك عرض ${nm(l.n).name}">${SHARE_ICON}</button></div></article>`;}
function offersMyCarChip(){const c=myCar();if(!S.logged)return '';if(!c)return `<button class="mycar-chip is-empty" type="button" data-action="mycar-add">${ic('car',18)}<span class="mycar-text"><b>أضف سيارتك</b><small>ومنطلّعلك العروض المطابقة لبياناتها</small></span><span class="mycar-plus">${ic('plus',16)}</span></button>`;return `<div class="mycar-row"><button class="mycar-chip" type="button" data-action="offer-mycar" aria-label="عروض سيارتي: ${myCarName(c)}">${makeLogo(c.mk)}<span class="mycar-text"><small>سيارتي</small><b>${myCarName(c)}</b></span><span class="mycar-go">عروضها${ic('chev',14)}</span></button><button class="mycar-edit" type="button" data-action="mycar-add" aria-label="غيّر سيارتك">${ic('swap',17)}</button></div>`;}
function offersSearchSheet(){if(S.offerSearchTab==='car'){const c=myCar(),v=S.offerVehicle?.mk?S.offerVehicle:c;if(v){S.mk=v.mk;S.md=v.md;S.yr=v.yr;}}S.tab=S.offerSearchTab;S.q=S.offerQuery;sheet('فلاتر البحث',`<section id="offers-search-sheet" class="offers-search-sheet unified-search" aria-label="فلاتر البحث ضمن العروض">${offersMyCarChip()}<div class="search-tabs" role="tablist" aria-label="طريقة البحث ضمن العروض" data-active="${S.offerSearchTab}"><span class="tab-ink" aria-hidden="true"></span>${[['name','اسم القطعة','search'],['car','السيارة','car'],['vin','الشاسيه','vin']].map(([id,label,icon])=>`<button id="tab-${id}" role="tab" aria-selected="${S.offerSearchTab===id}" aria-controls="search-panel" tabindex="${S.offerSearchTab===id?0:-1}" data-action="offer-search-tab" data-value="${id}"><span class="tab-icon">${ic(icon,15)}<i class="tab-fx"></i></span>${label}</button>`).join('')}</div><div id="search-panel" class="search-panel" role="tabpanel" aria-labelledby="tab-${S.offerSearchTab}">${searchPanel()}</div></section>`);}
function offersPage(){const car=myCar(),vehicle=S.offerVehicle?.mk?S.offerVehicle:car;let list=L.filter(l=>l.offer);if(S.offerFilter==='discount')list=list.filter(l=>l.offer.pct>=15);if(S.offerFilter==='ending')list=list.filter(l=>l.offer.days<=3);if(S.offerFilter==='new')list=list.filter(l=>l.cond==='new');if(S.offerFilter==='car')list=vehicle?list.filter(l=>l.mk===vehicle.mk&&l.md===vehicle.md&&matchesYear(l,vehicle.yr)):[];const f=S.filters;list=list.filter(l=>{if(f.cond&&l.cond!==f.cond)return false;if(f.auth&&l.auth!==f.auth)return false;if(f.origin&&l.origin!==f.origin)return false;if(f.brand&&l.brand!==f.brand)return false;if(f.gov&&TR[l.tr].gov!==f.gov)return false;if(f.tr&&l.tr!==f.tr)return false;if(f.min&&lp(l)<+f.min)return false;if(f.max&&lp(l)>+f.max)return false;if(S.offerQuery&&!norm([nm(l.n).name,nm(l.n).alt,l.brand,l.oem,TR[l.tr].name].join(' ')).includes(norm(S.offerQuery)))return false;return true;});if(['empty','error'].includes(S.offerState))list=[];const saving=l=>l.price-lp(l);list.sort((a,b)=>S.sort==='price'?lp(a)-lp(b):S.sort==='newest'?a.offer.days-b.offer.days:S.sort==='discount'?b.offer.pct-a.offer.pct:saving(b)-saving(a));const filterCount=Object.values(S.filters).filter(Boolean).length+(S.offerQuery?1:0)+(S.offerFilter==='car'?1:0);return `${offerPageHero()}<main class="offers-page-body"><section class="offers-page-intro"><div><span class="offers-page-kicker">OFR-04 / LIVE DEALS</span><h2>العروض الحالية</h2><p>اختار القطعة، شوف الفرق، وخلي تاريخ الانتهاء واضح قدامك.</p></div><span class="offers-page-count">${S.offerState==='loading'?'—':list.length+' عروض'}</span></section><div class="offers-toolbar"><div class="offers-sort-row"><button class="offers-filter-button" data-action="offers-search">${ic('search',16)}فلاتر البحث${filterCount?' · '+filterCount:''}</button><label class="sr-only" for="offer-sort">ترتيب العروض</label><select id="offer-sort" aria-label="ترتيب العروض"><option value="all" ${S.offerFilter==="all"?"selected":""}>كل العروض</option><option value="discount" ${S.offerFilter==="discount"?"selected":""}>الأعلى خصمًا</option><option value="ending" ${S.offerFilter==="ending"?"selected":""}>تنتهي قريبًا</option><option value="new" ${S.offerFilter==="new"?"selected":""}>قطع جديدة</option>${S.offerFilter==="car"||car?`<option value="car" ${S.offerFilter==="car"?"selected":""}>${car?"عروض سيارتي":"عروض السيارة المختارة"}</option>`:""}</select></div></div>${S.offerState==='loading'?`<section class="offers-loading" aria-label="جارٍ تحميل العروض"><div class="offer-skeleton offer-skeleton--media"></div><div class="offer-skeleton offer-skeleton--line"></div><div class="offer-skeleton offer-skeleton--line short"></div><div class="offer-skeleton offer-skeleton--button"></div><p>عم نحمّل العروض السارية…</p></section>`:S.offerState==='error'?`<section class="offers-error" role="alert"><span class="offers-error__icon">${ic('alert',28)}</span><h2>تعذّر تحميل العروض</h2><p>صار في مشكلة مؤقتة بالمصدر. جرّب مرة ثانية، وإذا كانت آخر عروضك محفوظة سنعرضها لك.</p><button class="secondary" data-action="offer-retry">إعادة المحاولة${ic('chev',16)}</button></section>`:list.length?`<section class="offers-list" aria-label="قائمة العروض">${list.map((l,i)=>offerPageCard(l,i,S.offerState==='expired'&&i===0)).join('')}</section>`:`<section class="offers-empty" role="status"><span class="offers-empty__icon">${ic('tag',28)}</span><h2>ما في عروض بهالفلتر</h2><p>جرّب ترتيبًا ثانيًا أو ارجع لكل العروض حتى تشوف القطع السارية.</p><button class="secondary" data-action="offer-reset">شوف كل العروض${ic('chev',16)}</button></section>`}<aside class="offers-note">${ic('info',17)}السعر النهائي والتوفر يؤكدهما التاجر قبل الطلب. تاريخ الانتهاء ظاهر على كل بطاقة.</aside></main>`;}
function directorySearchSheet(kind='products'){
 const isOffers=kind==='offers',tab=isOffers?S.offerSearchTab:S.productsSearchTab;
 if(tab==='car'){const c=myCar(),v=isOffers?(S.offerVehicle?.mk?S.offerVehicle:c):(S.productsVehicle?.mk?S.productsVehicle:c);if(v){S.mk=v.mk;S.md=v.md;S.yr=v.yr;}}
 S.tab=tab;S.q=isOffers?S.offerQuery:S.productsQuery;
 const prefix=isOffers?'offer':'products',sheetId=`${prefix}-search-sheet`,action=`${prefix}-search-tab`,label=isOffers?'فلاتر البحث ضمن العروض':'فلاتر البحث ضمن القطع',chip=isOffers?offersMyCarChip():productsMyCarChip();
 sheet('فلاتر البحث',`<section id="${sheetId}" class="${prefix}-search-sheet unified-search" aria-label="${label}">${chip}<div class="search-tabs" role="tablist" aria-label="طريقة البحث ضمن ${isOffers?'العروض':'القطع'}" data-active="${tab}"><span class="tab-ink" aria-hidden="true"></span>${[['name','اسم القطعة','search'],['car','السيارة','car'],['vin','الشاسيه','vin']].map(([id,text,icon])=>`<button id="tab-${prefix}-${id}" role="tab" aria-selected="${tab===id}" aria-controls="search-panel" tabindex="${tab===id?0:-1}" data-action="${action}" data-value="${id}"><span class="tab-icon">${ic(icon,15)}<i class="tab-fx"></i></span>${text}</button>`).join('')}</div><div id="search-panel" class="search-panel" role="tabpanel" aria-labelledby="tab-${prefix}-${tab}">${searchPanel()}</div></section>`);
}
productsSearchSheet=function(){directorySearchSheet('products');};
offersSearchSheet=function(){directorySearchSheet('offers');};

function offersPageUnified(){
 const car=myCar(),vehicle=S.offerVehicle?.mk?S.offerVehicle:car,selectedCategory=S.offerCategory||'all',activeCategory=CATS.find(c=>c.id===selectedCategory);
 let list=L.filter(l=>l.offer);
 if(activeCategory)list=list.filter(l=>activeCategory.parts.includes(l.n));
 if(S.offerFilter==='discount')list=list.filter(l=>l.offer.pct>=15);
 if(S.offerFilter==='ending')list=list.filter(l=>l.offer.days<=3);
 if(S.offerFilter==='new')list=list.filter(l=>l.cond==='new');
 if(S.offerFilter==='car')list=vehicle?list.filter(l=>l.mk===vehicle.mk&&l.md===vehicle.md&&matchesYear(l,vehicle.yr)):[];
 const f=S.filters;
 list=list.filter(l=>{if(f.cond&&l.cond!==f.cond)return false;if(f.auth&&l.auth!==f.auth)return false;if(f.origin&&l.origin!==f.origin)return false;if(f.brand&&l.brand!==f.brand)return false;if(f.gov&&TR[l.tr].gov!==f.gov)return false;if(f.tr&&l.tr!==f.tr)return false;if(f.min&&lp(l)<+f.min)return false;if(f.max&&lp(l)>+f.max)return false;if(S.offerQuery&&!norm([nm(l.n).name,nm(l.n).alt,l.brand,l.oem,TR[l.tr].name].join(' ')).includes(norm(S.offerQuery)))return false;return true;});
 if(['empty','error'].includes(S.offerState))list=[];
 const saving=l=>l.price-lp(l);
 list.sort((a,b)=>S.sort==='price'?lp(a)-lp(b):S.sort==='newest'?a.offer.days-b.offer.days:S.sort==='discount'?b.offer.pct-a.offer.pct:saving(b)-saving(a));
 const filterCount=Object.values(S.filters).filter(Boolean).length+(S.offerQuery?1:0)+(S.offerFilter==='car'?1:0)+(selectedCategory!=='all'?1:0);
 return `${offerPageHero()}<main class="offers-page-body"><section class="offers-page-intro"><div><h2>العروض الحالية</h2><p>اختار القطعة، شوف الفرق، وخلي تاريخ الانتهاء واضح قدامك.</p></div><span class="offers-page-count">${S.offerState==='loading'?'—':list.length+' عروض'}</span></section>${productsCategoryRail(selectedCategory)}<div class="products-toolbar"><div class="products-sort-row"><button class="products-filter-button" data-action="offers-search">${ic('search',16)}فلاتر البحث${filterCount?' · '+filterCount:''}</button><label class="sr-only" for="offer-sort">فرز وفلترة العروض</label><select id="offer-sort" aria-label="فرز وفلترة العروض"><option value="all" ${S.offerFilter==='all'?'selected':''}>كل العروض</option><option value="discount" ${S.offerFilter==='discount'?'selected':''}>الأعلى خصمًا</option><option value="ending" ${S.offerFilter==='ending'?'selected':''}>تنتهي قريبًا</option><option value="new" ${S.offerFilter==='new'?'selected':''}>قطع جديدة</option>${S.offerFilter==='car'||car?`<option value="car" ${S.offerFilter==='car'?'selected':''}>${car?'عروض سيارتي':'عروض السيارة المختارة'}</option>`:''}<option value="agency" ${S.filters.auth==='agency'?'selected':''}>قطع الوكالة المعتمدة</option></select></div></div>${S.offerState==='loading'?`<section class="offers-loading" aria-label="جارٍ تحميل العروض"><div class="offer-skeleton offer-skeleton--media"></div><div class="offer-skeleton offer-skeleton--line"></div><div class="offer-skeleton offer-skeleton--line short"></div><div class="offer-skeleton offer-skeleton--button"></div><p>عم نحمّل العروض السارية…</p></section>`:S.offerState==='error'?`<section class="offers-error" role="alert"><span class="offers-error__icon">${ic('alert',28)}</span><h2>تعذّر تحميل العروض</h2><p>صار في مشكلة مؤقتة بالمصدر. جرّب مرة ثانية، وإذا كانت آخر عروضك محفوظة سنعرضها لك.</p><button class="secondary" data-action="offer-retry">إعادة المحاولة${ic('chev',16)}</button></section>`:list.length?`<section class="offers-list" aria-label="قائمة العروض">${list.map((l,i)=>offerPageCard(l,i,S.offerState==='expired'&&i===0)).join('')}</section>`:`<section class="offers-empty" role="status"><span class="offers-empty__icon">${ic('tag',28)}</span><h2>ما في عروض بهالفلتر</h2><p>جرّب ترتيبًا ثانيًا أو ارجع لكل العروض حتى تشوف القطع السارية.</p><button class="secondary" data-action="offer-reset">شوف كل العروض${ic('chev',16)}</button></section>`}<aside class="offers-note">${ic('info',17)}السعر النهائي والتوفر يؤكدهما التاجر قبل الطلب. تاريخ الانتهاء ظاهر على كل بطاقة.</aside></main>`;
}
offersPage=offersPageUnified;
function matchesYear(l,y){if(!y)return true;const match=l.cars.match(/(\d{4})[–-](\d{4})/);return !match||(+y>=+match[1]&&+y<=+match[2]);}
function filtered(){const r=S.query,f=S.filters;let list=L.filter(l=>{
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
function storeBanner(id){const t=TR[id];return `<section class="store-banner"><img src="assets/stores/${id}.webp" alt="" onerror="this.remove()"><div class="store-banner-copy"><b>${t.name}</b><small>${ic('pin',12)}${t.area} · ${ic('star',11)}${t.rating}</small></div>${freeDeal(id,'fd fd-wide')}${t.free?`<button class="text-btn fd-more" data-action="free-terms" data-value="${id}">شروط التوصيل المجاني${ic('chev',14)}</button>`:''}</section>${S.query.mk?`<div class="result-intro">قطع هالمتجر المطابقة لبيانات <strong>${carName(S.query.mk,S.query.md)}${S.query.year?' '+S.query.year:''}</strong></div>`:''}`;}
function results(){const list=filtered(),offer=S.page==='offers',filterCount=Object.values(S.filters).filter(Boolean).length;return `${header(offer?'العروض':queryTitle(),`${list.length} قطعة${offer?' بسعر مخفّض':''}`)}<div class="page-body">${S.query.tr&&!offer?storeBanner(S.query.tr):''}${S.query.vin&&S.query.found?`<div class="notice">${ic('car',20)}<span>هيونداي أفانتي 2013<br>تأكد من ملاءمة القطعة مع التاجر قبل الطلب.</span></div>`:''}${S.query.part&&S.query.text?`<div class="result-intro">بحثت عن <strong>${esc(S.query.text)}</strong> — ${nm(S.query.part).name}</div>`:''}<div class="result-tools"><button data-action="filters">${ic('filter',18)}الفلاتر${filterCount?' · '+filterCount:''}</button><label class="sr-only" for="sort">ترتيب النتائج</label><select id="sort">${(offer?[['discount','الأعلى خصمًا'],['newest','الأحدث']]:[['price','الأرخص أولًا'],['rating','الأعلى تقييمًا'],['near','الأقرب للمحافظة']]).map(([v,t])=>`<option value="${v}" ${S.sort===v?'selected':''}>${t}</option>`).join('')}</select></div>${list.length?`<div class="product-grid">${list.map(card).join('')}</div>`:empty('search','ما لقينا القطعة بعد',S.query.vin?'جرّب البحث باسم القطعة، رقم OEM، أو بيانات سيارتك.':'جرّب اسمًا ثانيًا للقطعة أو خفّف الفلاتر.','search-again','جرّب بحثًا ثانيًا')}${filterCount&&!list.length?'<button class="secondary" data-action="clear-filters">مسح الفلاتر</button>':''}</div>`;}
function detail(){const l=L.find(x=>x.id===S.item),t=TR[l.tr],isOffer=!!l.offer,added=S.cart.includes(l.id),specs=[['الماركة',l.brand],['المنشأ',l.origin],['الكفالة',l.war],['رقم OEM',l.oem||'غير متوفر للمستعملة']];return `${header('', '', true)}<div class="detail-photo ${isOffer?'detail-photo--offer':''}"><img src="${photo(l)}" alt="${nm(l.n).name}">${isOffer?`<span class="detail-photo__offer">${ic('tag',14)}خصم ${l.offer.pct}%</span>`:''}${isOffer?`<span class="detail-photo__expiry">${ic('clock',13)}ساري حتى ${l.offer.ends}</span>`:''}<span class="detail-photo__index">1 / 1</span></div><div class="page-body detail-page-body ${isOffer?'detail-page-body--offer':''}"><div class="detail-lead">${badges(l)}<h2 class="detail-title">${nm(l.n).name}</h2><p class="detail-fit">${esc(l.cars)}</p></div>${isOffer?`<section class="detail-offer-summary" aria-label="سعر العرض"><div class="detail-offer-summary__main"><small>سعر العرض</small><strong><b>${price(lp(l))}</b><i>د.أ</i></strong></div><div class="detail-offer-summary__side"><span class="detail-offer-summary__discount">خصم ${l.offer.pct}%</span><small>السعر السابق</small><s>${price(l.price)} د.أ</s></div></section><p class="detail-offer-expiry">${ic('clock',13)}العرض ساري حتى ${l.offer.ends}</p>`:`<div class="detail-price--standard">${detailPrice(l)}</div>`}<div class="detail-fitment">${ic('car',18)}<div><b>الملاءمة للسيارة</b><span>${esc(l.cars)} · تأكد من رقم OEM مع التاجر قبل الطلب.</span></div></div><dl class="specs">${specs.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><section class="detail-description"><h3>عن القطعة</h3><p>${esc(l.desc)}</p></section>${askCard(l)}${l.special?'<div class="notice">'+ic('truck',18)+'شحن خاص للقطعة الكبيرة، بأجرة الشحن العادي للمنطقة نفسها.</div>':''}<section class="merchant detail-merchant"><div class="merchant-title"><span class="service-symbol">${ic('store',23)}</span><div><b>${t.name}</b><small>${t.area} · ${t.rating} ★ (${t.count} تقييمًا)</small></div></div><button class="secondary" data-action="merchant" data-value="${l.tr}">شوف قطع المتجر ${ic('chev',15)}</button>${t.free?`${freeDeal(l.tr,'fd fd-wide')}<button class="text-btn fd-more" data-action="free-terms" data-value="${l.tr}">شروط التوصيل المجاني${ic('chev',14)}</button>`:''}</section><div class="detail-actions"><button class="primary" data-action="add" data-id="${l.id}">${ic(added?'check':'cart',19)}${added?'القطعة في السلة':(isOffer?'أضف العرض للسلة · ':'أضف للسلة · ')+price(lp(l))+' د.أ'}</button><button class="text-btn" data-action="cart">اذهب إلى السلة ${ic('chev',15)}</button></div></div>`;
}
const cartItems=()=>S.cart.map(id=>L.find(l=>l.id===id));
function normalizeJordanPhone(val){
  if(!val) return '';
  let clean = String(val).replace(/[\s\-\(\)\.]/g,'');
  if(clean.startsWith('+962')) clean = clean.slice(4);
  else if(clean.startsWith('00962')) clean = clean.slice(5);
  else if(clean.startsWith('962')) clean = clean.slice(3);
  if(clean.length === 9 && clean.startsWith('7')) clean = '0' + clean;
  return clean;
}
function isValidJordanPhone(val){
  const clean = normalizeJordanPhone(val);
  return /^07[789][0-9]{7}$/.test(clean) || /^07[0-9]{8}$/.test(clean);
}
function legacyCart(){if(!S.cart.length)return header('السلة')+empty('cart','لسّه السلة فاضية','قطعتك الجاية بتستناك. ابحث عنها أو شوف العروض السارية.','offers','شوف العروض');const groups=[...new Set(cartItems().map(l=>l.tr))];return `${header('سلّتك',`${S.cart.length} قطع · طلب واحد`)}<div class="page-body">${groups.map(tr=>{const items=cartItems().filter(l=>l.tr===tr),sum=items.reduce((n,l)=>n+lp(l),0),t=TR[tr];return `<section class="cart-group"><h2>${ic('store',17)}${t.name}</h2>${items.map(l=>`<div class="cart-line"><img src="${photo(l)}" alt="${nm(l.n).name}"><div class="item-copy"><b>${nm(l.n).name}</b><small>${l.cars}</small><div class="line-price"><span class="num">${price(lp(l))}</span> <small>د.أ</small></div></div><button class="icon-btn" data-action="remove" data-id="${l.id}" aria-label="إزالة ${nm(l.n).name}">${ic('trash',17)}</button></div>`).join('')}${t.free?`${freeDeal(tr,'fd fd-cart')}${sum<t.free?`<button class="fd-more-shop" data-action="store-more" data-value="${tr}">${ic('plus',15)}كمّل من نفس المتجر</button>`:''}`:''}</section>`;}).join('')}<div class="summary-card"><div class="summary-row"><span>إجمالي أسعار القطع</span><b><span class="num">${price(cartSum())}</span> د.أ</b></div><div class="summary-row"><span>حصة الزبون من رسوم التوصيل</span><span class="subtle">تُحسب بعد تحديد العنوان</span></div><div class="summary-row total"><span>إجمالي الدفع عند الاستلام</span><span class="subtle">يرسله النظام بعد تثبيت العنوان</span></div></div><div class="notice">${ic('cash',19)}الدفع عند الاستلام. يؤكد كل تاجر توفر قطعتك قبل إرسال الطلب للتوصيل.</div><button class="primary" data-action="checkout">أكمل الطلب ${ic('chev',18)}</button><button class="text-btn" style="width:100%;justify-content:center" data-action="home">كمّل تصفّح</button></div>`;}
function cart(){return '<div id="cart-app" class="cart-app" aria-label="السلة"></div>';}
function services(){return servicesPage();}
function auth(){
  const otpStates=['otp','otp-error','otp-loading','otp-expired','locked','success'];
  const otp=otpStates.includes(S.authState);
  const phone=S.phone||(!['phone','phone-filled','phone-loading','phone-error'].includes(S.authState)?'0790000142':'');
  const phoneValue=esc(phone);
  const isPhoneLoading=S.authState==='phone-loading';
  const isPhoneError=S.authState==='phone-error';
  const isOtpLoading=S.authState==='otp-loading';
  const isOtpError=S.authState==='otp-error';
  const isExpired=S.authState==='otp-expired';
  const isLocked=S.authState==='locked';
  const isSuccess=S.authState==='success';

  if(isSuccess) {
    return `<div class="auth-flow auth-flow--success">
      <header class="auth-top">
        <button class="auth-back" data-action="auth-back" aria-label="رجوع">${ic('back',19)}</button>
        <div class="auth-brand">${mark(26)}<span>Spary</span></div>
        <span class="auth-step-pill auth-step-pill--success">${ic('check',12)}اكتمل</span>
      </header>
      <div class="auth-success-card">
        <div class="auth-success-badge">${ic('check',36)}</div>
        <h1>أهلاً بك في Spary!</h1>
        <p>تم تسجيل دخولك بنجاح. حسابك جاهز لتتابع طلباتك، عناوينك، وقطع سيارتك بكل سهولة.</p>
        <div class="auth-success-details">
          <span>${ic('phone',15)}رقم الحساب</span>
          <b dir="ltr">${phoneValue||'079 000 0142'}</b>
        </div>
        <button class="primary auth-submit" data-action="auth-continue">متابعة إلى Spary ${ic('chev',17)}</button>
      </div>
      <p class="auth-trust">${ic('shield',14)}حساب واحد. كل وصلة أقرب وبأمان تام.</p>
    </div>`;
  }

  if(isLocked) {
    return `<div class="auth-flow auth-flow--locked">
      <header class="auth-top">
        <button class="auth-back" data-action="auth-back" aria-label="رجوع">${ic('back',19)}</button>
        <div class="auth-brand">${mark(26)}<span>Spary</span></div>
        <span class="auth-step-pill auth-step-pill--error">${ic('lock',12)}حماية</span>
      </header>
      <main class="auth-main">
        <div class="auth-state-panel auth-state-panel--locked">
          <div class="auth-state-icon">${ic('shield',32)}</div>
          <h1>تم التوقف لحماية حسابك</h1>
          <p>تجاوزت عدد المحاولات المسموح بها لإدخال رمز التحقق. يرجى الانتظار 15 دقيقة أو طلب رمز جديد لاحقاً.</p>
          <div class="auth-locked-timer">${ic('clock',15)} يُفتح الدخول تلقائياً بعد 14:59 دقيقة</div>
        </div>
        <button class="secondary auth-submit" data-action="auth-back">الرجوع لرقم الموبايل</button>
      </main>
      <p class="auth-footnote">إذا لم تقم بطلب هذا الرمز، تأكد من عدم مشاركة أي رموز تصلك مع الآخرين.</p>
    </div>`;
  }

  return `<div class="auth-flow ${otp?'auth-flow--otp':''}">
    <header class="auth-top">
      <button class="auth-back" data-action="auth-back" aria-label="رجوع">${ic('back',19)}</button>
      <div class="auth-brand">${mark(26)}<span>Spary</span></div>
      <span class="auth-step-pill">الخطوة ${otp?'2':'1'} من 2</span>
    </header>

    <section class="auth-hero-banner">
      <div class="auth-hero-watermark">${mark(140)}</div>
      <div class="auth-hero-content">
        <span class="auth-hero-tag">${otp?'تأكيد الهوية':'تسجيل الدخول'}</span>
        <h1>${otp?'رمز التحقق السريع':'دخول سريع وآمن'}</h1>
        <p>${otp?`أدخل رمز التأكيد المرسل برسالة نصية إلى <b dir="ltr">${phoneValue}</b>`:'رقم هاتفك هو مفتاح حسابك؛ بدون كلمات مرور ولا تعقيد.'}</p>
      </div>
    </section>

    ${authProgress(otp?2:1)}

    <main class="auth-main">
      ${otp?`
        <form id="auth-otp-form" class="auth-form auth-form--otp">
          <div class="auth-phone-tag">
            <span class="auth-phone-tag__num" dir="ltr">${phoneValue}</span>
            <button type="button" class="auth-phone-tag__edit" data-action="auth-back" aria-label="تغيير الرقم">${ic('pen',13)}تعديل</button>
          </div>

          <label class="auth-field-label" for="auth-otp">رمز التحقق (6 أرقام)</label>
          <div class="auth-otp-wrapper ${isOtpError?'has-error':''}">
            <div class="auth-otp-input">
              <input id="auth-otp" value="" inputmode="numeric" dir="ltr" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="••••••" aria-describedby="auth-otp-help" ${isOtpLoading?'disabled':''} required autofocus>
              ${isOtpLoading?'<span class="auth-input-spinner" aria-hidden="true"></span>':''}
            </div>
            <div class="auth-otp-digits-preview" aria-hidden="true">
              <i></i><i></i><i></i><i></i><i></i><i></i>
            </div>
          </div>

          ${isOtpError?`<div class="auth-error" role="alert">${ic('alert',16)}الرمز المدخل غير صحيح. راجع الأرقام وحاول مرة أخرى.</div>`:''}
          ${isExpired?`<div class="auth-error" role="alert">${ic('clock',16)}انتهت صلاحية الرمز. اضغط أدناه لإعادة إرسال رمز جديد.</div>`:''}

          <div class="auth-helper-pill" id="auth-otp-help">
            ${ic('info',14)}<span>رمز المعاينة السريع: <b dir="ltr">123456</b></span>
          </div>

          <div class="auth-otp-meta">
            <span class="auth-timer ${isExpired?'is-expired':''}">
              ${ic('clock',13)}
              ${isExpired?'انتهت الصلاحية':isOtpError?'بقيت محاولات محدودة':'إعادة الإرسال بعد 00:42'}
            </span>
            <button type="button" class="auth-link" data-action="auth-resend" ${!isExpired?'disabled':''}>
              ${ic('ret',13)}إعادة إرسال الرمز
            </button>
          </div>

          <button class="primary auth-submit ${isOtpLoading?'is-loading':''}" type="submit" ${isOtpLoading?'disabled':''}>
            ${isOtpLoading?'<span class="button-spinner" aria-hidden="true"></span> جارٍ التحقق…':'تأكيد الدخول'}
            ${!isOtpLoading?ic('check',17):''}
          </button>
        </form>
      `:`
        <form id="auth-phone-form" class="auth-form auth-form--phone">
          <label class="auth-field-label" for="auth-phone">رقم الموبايل (الأردن)</label>
          <div class="auth-phone-input-group ${isPhoneError?'has-error':''}">
            <div class="auth-country-code" dir="ltr">
              <span class="auth-flag" aria-hidden="true">🇯🇴</span>
              <span class="auth-prefix">+962</span>
            </div>
            <input id="auth-phone" value="${phoneValue}" type="tel" inputmode="tel" dir="ltr" placeholder="07 9XXX XXXX" maxlength="14" autocomplete="tel-national" ${isPhoneLoading?'disabled':''} required>
          </div>

          ${isPhoneError?`<div class="auth-error" role="alert">${ic('alert',16)}تعذّر إرسال الرمز حالياً. تأكد من صحة رقم الموبايل (يبدأ بـ 07) وحاول مجدداً.</div>`:''}

          <p class="auth-helper">${ic('info',14)}سنرسل رمز تأكيد مكوناً من 6 أرقام برسالة نصية مجانية.</p>

          <div class="auth-legal-box">
            <span>${ic('shield',14)}</span>
            <p>بالمتابعة، أنت توافق على <button type="button" data-action="auth-terms">شروط الاستخدام</button> و<button type="button" data-action="auth-privacy">سياسة الخصوصية</button> الخاصة بـ Spary.</p>
          </div>

          <button class="primary auth-submit ${isPhoneLoading?'is-loading':''}" type="submit" ${isPhoneLoading||(!phone && S.authState!=='phone-filled')?'disabled':''}>
            ${isPhoneLoading?'<span class="button-spinner" aria-hidden="true"></span> جارٍ إرسال الرمز…':'إرسال رمز الدخول'}
            ${!isPhoneLoading?ic('chev',17):''}
          </button>
        </form>
      `}
    </main>

    <footer class="auth-footer-bar">
      <p class="auth-footnote">${ic('store',14)} حساب واحد يربطك كزبون، أو تاجر، أو مزوّد خدمة في كافة المحافظات.</p>
    </footer>
  </div>`;
}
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
function account(){const quick=[['box','طلباتي','تابع حالة كل طلب','orders'],['car','سيارتي','عيّن السيارة المفضّلة لبحث أدق','my-car'],['pin','عناوين التوصيل','عدّل العنوان قبل إتمام الطلب','addresses'],['store','افتح نشاطك على Spary','اختَر نشاطك وابدأ الطلب','join']];const settings=[['globe','اللغة','العربية','language'],['shield','الأمان والجلسات','إدارة جلساتك وتسجيل الخروج من كل الأجهزة','sessions'],['doc','تصدير بياناتي','اطلب نسخة قابلة للقراءة من بياناتك','export-data'],...(S.logged?[['trash','حذف الحساب','إجراء نهائي بعد التحقق من الطلبات المفتوحة','delete-account']]:[])];const quickAccess=S.logged?`<section class="account-section"><div class="account-section-head"><h2>وصول سريع</h2><span>${quick.length} مساحات</span></div><div class="account-list">${quick.map(([i,t,copy,a])=>`<button class="account-row${a==='join'?' account-row--business':''}" data-action="${a}"><span class="account-row-icon">${ic(i,20)}</span><span class="account-row-copy"><b>${t}</b><small>${copy}</small></span>${ic('chev',17)}</button>`).join('')}</div></section>`:'';return `${header('حسابي','كل شيء إلك، بمكان واحد',false)}<div class="page-body account-page-body"><section class="account-hero ${S.logged?'is-logged':''}"><div class="account-hero-top"><div class="account-avatar">${S.logged?'<span>أ</span>':ic('user',27)}</div><div class="account-identity"><span class="account-kicker">${S.logged?'حساب زبون':'مساحة الزبون'}</span><strong>${S.logged?'أحمد':'Spary'}</strong></div>${S.logged?'<span class="account-status">مفعّل</span>':''}</div><h2>${S.logged?'أهلًا، أحمد':'حسابك على Spary'}</h2><p>${S.logged?`<span dir="ltr">${esc(S.phone||'0790000142')}</span>`:'تصفّح كضيف أو سجّل دخولك حتى تحفظ طلباتك وعناوينك.'}</p>${!S.logged?'<button class="primary account-login" data-action="login">الدخول برقم الموبايل</button>':'<div class="account-hero-note">حساب واحد، وكل نشاط إله مساحته.</div>'}</section>${quickAccess}<section class="account-section"><div class="account-section-head"><h2>الحساب والخصوصية</h2><span>إعداداتك</span></div><div class="account-list">${settings.map(([i,t,copy,a])=>`<button class="account-row ${a==='delete-account'?'account-row--danger':''}" data-action="${a}"><span class="account-row-icon">${ic(i,20)}</span><span class="account-row-copy"><b>${t}</b><small>${copy}</small></span>${ic('chev',17)}</button>`).join('')}</div></section>${S.logged?'<button class="account-logout" data-action="logout">'+ic('logout',18)+'تسجيل الخروج من هذا الجهاز</button>':'<button class="account-help" data-action="help">'+ic('help',18)+'بحاجة لمساعدة؟ شوف الأسئلة الشائعة</button>'}<p class="home-end account-footer">كل قطعة. إلها وصلة.</p></div>`;}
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
function shipping(){const groups=[...new Set(cartItems().map(l=>l.tr))];const allFree=groups.every(tr=>TR[tr].free&&cartItems().filter(l=>l.tr===tr).reduce((n,l)=>n+lp(l),0)>=TR[tr].free);return allFree?0:null;}
function checkout(){if(!S.cart.length)return cart();const delivery=shipping()===0?0:2.750;return `${header('تأكيد الطلب','التوصيل لبابك · الدفع عند الاستلام')}<div class="page-body"><form id="checkout-form"><h2 style="font-size:18px;margin-bottom:16px">وين نوصل قطعك؟</h2><label class="form-field">الاسم<input name="name" autocomplete="name" required value="${esc(S.address?.name||'')}"></label><label class="form-field">المحافظة<select name="gov">${GOVS.map(g=>`<option ${g===S.gov?'selected':''}>${g}</option>`).join('')}</select></label><label class="form-field">المنطقة<input name="area" required autocomplete="address-level2" value="${esc(S.address?.area||'')}"></label><label class="form-field">العنوان التفصيلي<input name="address" required autocomplete="street-address" placeholder="الشارع، البناية، الطابق" value="${esc(S.address?.address||'')}"></label><div class="summary-card"><div class="summary-row"><span>إجمالي أسعار القطع (${S.cart.length})</span><span class="num">${price(cartSum())} د.أ</span></div><div class="summary-row"><span>حصة الزبون من رسوم التوصيل</span><span class="num">${price(delivery)} د.أ</span></div><div class="summary-row total"><span>إجمالي الدفع عند الاستلام</span><span class="num">${price(cartSum()+delivery)} د.أ</span></div></div><div class="notice">${ic('info',18)}يؤكد التجار توفر جميع القطع أولًا. تُرسل تفاصيل الطلب لشركة التوصيل بعد اكتمال التأكيد.</div><button type="submit" class="primary">تأكيد الطلب ${ic('check',18)}</button></form></div>`;}
function merchantAwareAccount(){const surface=account();return S.store?surface.replace('افتح نشاطك على Spary','مساحة التاجر').replace('تاجر، مورّد، أو مزوّد خدمة','إدارة قطعك وطلبات زبائنك').replace('data-action="join"','data-action="merchant-space"'):surface;}
const pages={home,results,offers:offersPage,products:productsPage,store:productsPage,detail,cart,services,account:merchantAwareAccount,auth,orders,checkout,categories,'merchant-parts':merchantPartsPage,'merchant-part-editor':merchantPartEditorPage,'merchant-part-name-request':merchantPartNameRequestPage,'merchant-orders':merchantOrdersPage,'merchant-subscription':merchantSubscriptionPage};
const merchantDockItems=()=>S.store&&S.mode==='store'?[['merchant-supplier-market','الموردون','supply'],['merchant-supply-market','التوريد','truck'],['home','متجري','store'],['merchant-orders','الطلبات','box'],['account','حسابي','user']]:[['products','القطع','box'],['offers','العروض','tag'],['home','الرئيسية','home'],['services','الخدمات','wrench'],['account','حسابي','user']];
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
 const query={};
 if(page==='auth')query.state=S.authState||'phone';
 if(page==='offers')query.state=S.offerState||'default';
 if(page==='products'){
  const source=params.query||{};
  if(source.text||source.oem)query.query=source.text||source.oem;
  if(source.category)query.category=source.category;
  if(source.mk)query.mk=source.mk;
  if(source.md)query.md=source.md;
  if(source.year||source.yr)query.year=source.year||source.yr;
  if(source.vin)query.vin=source.vin;
  query.state=params.productsState||'default';
 }
 if(page==='store')query.store=params.store||S.publicStoreId||'nash';
 if(page==='detail'&&params.item)query.item=params.item;
 if(page==='cart'){
  const capabilities=typeof PERSONA_CAPABILITIES!=='undefined'?(PERSONA_CAPABILITIES[role]||[]):[];
  const hasMerchant=capabilities.includes('merchant');
  query.account=hasMerchant?'dual':'customer';
  query.role=S.cartRole==='merchant'&&hasMerchant?'merchant':'customer';
  query.state=S.cartState||'default';
  query.basket=JSON.stringify(window.SparyShopping?.basket(null)||S.cart.map(id=>({id,qty:1})));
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
 if(page==='orders')query.state=S.ordersState||'default';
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
function handleEmbeddedPageBack(){
 const frame=$('#page-preview-frame');
 if(!frame)return;
 try{
  const base=Number(activePagePreview?.baseHistoryLength)||1;
  if(frame.contentWindow?.history.length>base+1){frame.contentWindow.history.back();return;}
 }catch{}
 closePagePreview();
}
function bindEmbeddedPageNavigation(frame){
 const doc=frame?.contentDocument;
 if(!doc||doc.documentElement.dataset.sparyPreviewNavigation==='bound')return;
 doc.documentElement.dataset.sparyPreviewNavigation='bound';
 doc.addEventListener('click',event=>{
  const back=event.target?.closest?.('[data-action="back"]');
  if(!back)return;
  event.preventDefault();
  event.stopImmediatePropagation();
  handleEmbeddedPageBack();
 },true);
}
function syncNestedPagePreviewContext(frame){
 const doc=frame?.contentDocument;
 if(!doc)return;
 const persona=typeof role!=='undefined'?role:new URLSearchParams(location.hash.slice(1)).get('as');
 const context=window.sparyReviewContext?.();
 doc.querySelectorAll('iframe[src*="index.html?screen="]').forEach(nested=>{
  try{
   const source=nested.getAttribute('src')||nested.src;
   const target=new URL(source,frame.contentWindow.location.href);
   let changed=false;
   if(persona&&target.searchParams.get('persona')!==persona){target.searchParams.set('persona',persona);changed=true;}
   if(context?.mode&&target.searchParams.get('mode')!==context.mode){target.searchParams.set('mode',context.mode);changed=true;}
   if(changed)nested.src=target.href;
  }catch{}
 });
}
function openPagePreview(url,meta={}){
 if(framePreview)return false;
 const frame=$('#page-preview-frame'),device=$('#device');
 if(!frame||!device)return false;
 if(!frame.dataset.bound){
  frame.addEventListener('load',()=>{
   try{
    const inner=new URL(frame.contentWindow.location.href),root=new URL('index.html',location.href);
    if(frame.hidden||inner.protocol==='about:')return;
    if(inner.pathname===root.pathname){
     const nextRole=new URLSearchParams(inner.hash.slice(1)).get('as');
     closePagePreview();
     if(nextRole&&typeof setRole==='function'&&nextRole!==role)setRole(nextRole,true);
     return;
    }
    syncNestedPagePreviewContext(frame);
    bindEmbeddedPageNavigation(frame);
    syncReviewStageMeta(inner.href,activePagePreview||{});
   }catch{}
  });
  frame.dataset.bound='1';
 }
 const target=new URL(url,location.href);
 target.searchParams.set('embedded','1');
 let baseHistoryLength=1;
 try{baseHistoryLength=frame.contentWindow?.history.length||1;}catch{}
 activePagePreview={url:target.href,id:meta.id||'',title:meta.title||'',baseHistoryLength};
 frame.hidden=false;
 device.classList.add('is-page-preview');
 $('#review-stage-home').hidden=false;
 syncReviewStageMeta(target.href,meta);
 frame.src=target.href;
 return true;
}
function refreshPagePreviewContext(){
 if(!activePagePreview)return;
 const frame=$('#page-preview-frame');
 if(!frame)return;
 const target=new URL(activePagePreview.url,location.href);
 const persona=typeof role!=='undefined'?role:new URLSearchParams(location.hash.slice(1)).get('as');
 const context=window.sparyReviewContext?.();
 if(persona)target.searchParams.set('persona',persona);
 if(context?.mode)target.searchParams.set('mode',context.mode);
 const entry=reviewCatalogEntry(target.href);
 if(entry?.id==='SUP-02')target.searchParams.set('roles',window.SparyRoleContext?.roleSetFor(persona,'supplier')||'supplier');
 if(entry?.id==='PRO-02')target.searchParams.set('roles',window.SparyRoleContext?.roleSetFor(persona,'provider')||'provider');
 activePagePreview.url=target.href;
 syncReviewStageMeta(target.href,activePagePreview);
 frame.src=target.href;
}
function closePagePreview(){
 const frame=$('#page-preview-frame'),device=$('#device');
 if(!frame||!device)return;
 activePagePreview=null;
 frame.hidden=true;
 frame.src='about:blank';
 device.classList.remove('is-page-preview');
 $('#review-stage-home').hidden=true;
 $('#review-stage-screen').textContent='SH-01';
 $('#review-stage-title').textContent='الصفحة الرئيسية';
 if(S.page!=='home'||S.nav!=='home'){S.page='home';S.nav='home';paint();}
}
function openPageOwner(page,params={}){
 if(framePreview||!pageOwnerPaths[page])return false;
 const url=new URL(pageOwnerPaths[page],location.href);
 url.searchParams.set('from','root-review');
 const persona=new URLSearchParams(location.hash.slice(1)).get('as');
 if(persona)url.searchParams.set('persona',persona);
 const reviewContext=window.sparyReviewContext?.();
 if(reviewContext?.mode)url.searchParams.set('mode',reviewContext.mode);
 Object.entries(pageOwnerQuery(page,params)).forEach(([key,value])=>{if(value!==undefined&&value!==null&&value!=='')url.searchParams.set(key,String(value));});
 return openPagePreview(url.href,{id:page});
}
function openRoleSurface(page,mode){
 const query=pageOwnerQuery(page,{roleMode:mode});
 const url=new URL(pageOwnerPaths[page],location.href);
 url.searchParams.set('from','root-role-switch');
 const persona=typeof role!=='undefined'?role:'guest';
 url.searchParams.set('persona',persona);
 url.searchParams.set('mode',mode);
 Object.entries(query).forEach(([key,value])=>{if(value!==undefined&&value!==null&&value!=='')url.searchParams.set(key,String(value));});
 if(framePreview&&window.parent!==window){window.parent.location.assign(url.href);return true;}
 return openPageOwner(page,{roleMode:mode});
}
function mountWorkflowCart(){
 const target=$('#cart-app');if(!target||!window.mountCartPage)return;
 const capabilities=typeof PERSONA_CAPABILITIES!=='undefined'?(PERSONA_CAPABILITIES[role]||[]):[];
 const hasMerchant=capabilities.includes('merchant');
 const cartRole=S.cartRole==='merchant'&&hasMerchant?'merchant':'customer';
 const account=hasMerchant?'dual':'customer';
 const state=cartRole==='customer'&&S.cartState==='default'&&!S.cart.length?'empty':S.cartState;
 window.mountCartPage({app:target,assetBase:'assets/',surface:'workflow',account,role:cartRole,state,customerItemIds:S.cart,syncUrl:false,onAction:(action,detail)=>{
  if(action==='remove'){S.cart=S.cart.filter(id=>id!==detail.id);return false;}
  if(action==='switch-role'){S.cartRole=detail.role;S.activeMode=detail.role==='merchant'?'merchant':'customer';S.mode=detail.role==='merchant'?'store':'shop';return false;}
  if(action==='primary'){if(detail.role==='customer'){if(!S.logged)login('checkout');else go('checkout');}else toast('الخطوة التالية: مراجعة طلب التوريد');return true;}
  if(action==='login'){login('checkout');return true;}
  if(action==='browse'){go('products');return true;}
  if(action==='browse-offers'){go('offers',{query:{},filters:{},sort:'saving',offerFilter:'all',offerQuery:'',offerSearchTab:'name',offerVehicle:{mk:'',md:'',yr:''},offerState:'default'});return true;}
  if(action==='supplier-market'){openMerchantCommercial('MER-11-supplier-market');return true;}
  if(action==='notifications'){if(!S.logged)login();else openNotifications();return true;}
  if(action==='back'){back();return true;}
  return false;
 }});
}
function paint(keep=false){const sc=$('#screen'),top=keep?sc.scrollTop:0;sc.innerHTML=pages[S.page]();if(S.page==='cart')mountWorkflowCart();sc.scrollTop=top;$('#app').classList.toggle('auth-mode',S.page==='auth');$('#app').classList.toggle('merchant-editor-active',S.page==='merchant-part-editor');$('#app').classList.toggle('merchant-name-request-active',S.page==='merchant-part-name-request');$('#app').classList.toggle('merchant-orders-active',S.page==='merchant-orders');$('#app').classList.toggle('merchant-subscription-active',S.page==='merchant-subscription');if(S.page==='home'){startSearchDemo();revealTrust();revealDeals();revealRoad();revealSign();revealOnce('.cats',120);revealOnce('.shelf',140);revealOnce('.stores',160);startAdAutoplay();if(S.store&&S.mode==='store')startMerchantAdAutoplay();if(!navSpun){navSpun=true;spinHomeDisc();}}startStoreClock();$('#dock').innerHTML=merchantDockItems().map(([page,t,i])=>`<button class="nav-item ${page==='home'?'nav-home':''}" data-action="${page}" ${S.nav===page?'aria-current="page"':''}>${page==='home'?`<span class="home-disc">${page==='home'&&S.store&&S.mode==='store'?ic('store',28):mark()}</span>`:ic(i,22)}<span class="nav-label">${t}</span></button>`).join('');document.title=`Spary — ${S.page==='home'?(S.store&&S.mode==='store'?'متجري':'قطعتك أقرب'):({results:'نتائج البحث',offers:'العروض',products:'القطع',store:'المتجر',detail:'القطعة',cart:'السلة',services:'الخدمات',account:'حسابي',auth:'تسجيل الدخول',orders:'طلباتي',checkout:'تأكيد الطلب',categories:'كل الفئات','merchant-parts':'قطع المتجر','merchant-part-editor':S.merchantPartEditorMode==='edit'?'تعديل القطعة':'إضافة قطعة','merchant-part-name-request':'طلب اسم قطعة','merchant-orders':'طلبات الزبائن','merchant-subscription':'الاشتراك والباقة'})[S.page]}`;}
function go(page,params={},push=true){if(openPageOwner(page,params))return;if(push)S.back.push({page:S.page,nav:S.nav,query:{...S.query},filters:{...S.filters},sort:S.sort,item:S.item,scroll:$('#screen').scrollTop});Object.assign(S,params,{page});if(['merchant-part-editor','merchant-part-name-request'].includes(page))S.nav='merchant-parts';else if(['home','offers','products','services','account'].includes(page)||(S.store&&['merchant-parts','merchant-orders','merchant-subscription','merchant-offers'].includes(page)))S.nav=page;paint();}
function back(){const prev=S.back.pop();if(!prev){go('home',{},false);return;}Object.assign(S,prev);paint();$('#screen').scrollTop=prev.scroll||0;}
let toastTimer;function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,3400);}
function sheet(title,body){$('#sheet').classList.remove('car-sheet','ask-sheet','directory-search-sheet','join-activity-sheet');if(body.includes('-search-sheet'))$('#sheet').classList.add('directory-search-sheet');if(body.includes('join-activity-sheet'))$('#sheet').classList.add('join-activity-sheet');$('#sheet-title').textContent=title;$('#sheet-body').innerHTML=body;if(!$('#sheet').open)$('#sheet').showModal();}
function closeSheet(){$('#sheet').close();}
function productsCatalogParams(query={}){
 const vehicle=query.mk?{mk:query.mk,md:query.md||'',yr:query.year||query.yr||''}:{mk:'',md:'',yr:''};
 const hasVehicle=!!vehicle.mk;
 const productsQuery=query.oem||query.text||(query.part?nm(query.part)?.name:'')||'';
 return {
  query:{...query},filters:{},sort:'price',productsFilter:hasVehicle?'car':'all',
  productsCategory:query.category||'all',productsQuery,productsSearchTab:query.vin?'vin':hasVehicle?'car':'name',
  productsVehicle:vehicle,productsState:query.vin&&!query.found?'empty':'default'
 };
}
function search(query){go('products',productsCatalogParams(query));}
function openStorePage(id='nash',query={}){const params={...productsCatalogParams({tr:id,...query}),store:id,publicStoreId:id,productsState:'default'};params.query={tr:id,...query};if(openPageOwner('store',params))return;go('store',params);}
function legacyMerchantResults(query){openStorePage(query?.tr||'nash',query);}
function login(next='account'){S.afterLogin=next;S.authState='phone';S.phone='';S.authAttempts=0;go('auth');}
function openNotifications(){
 const context=window.sparyReviewContext?.()||{};
 const mode=context.mode||'customer';
 const notificationRole=['merchant','supplier','provider'].includes(mode)?mode:'customer';
 const capabilities=(context.capabilities||[]).filter(item=>['customer','merchant','supplier','provider'].includes(item));
 const roles=[...new Set(capabilities.length?capabilities:['customer',notificationRole])];
 const query=`from=header&role=${notificationRole}&roles=${encodeURIComponent(roles.join(','))}${context.persona?`&persona=${encodeURIComponent(context.persona)}`:''}`;
 const target=`pages/SH-07-notifications/index.html?${query}`;
 if(framePreview&&window.parent!==window){window.parent.location.assign(new URL(`../SH-07-notifications/index.html?${query}`,window.parent.location.href));return;}
 window.location.assign(target);
}
function openAddresses(){const target='pages/SH-06-addresses/index.html?from=account';if(framePreview&&window.parent!==window){window.parent.location.assign(new URL('../SH-06-addresses/index.html?from=account',window.parent.location.href));return;}window.location.assign(target);}
function openMyCarPage(){let hasSaved=false;try{const c=JSON.parse(localStorage.getItem('spary-mycar')||'null');hasSaved=!!(c&&c.mk&&c.md&&c.yr);}catch{}const query=`from=account&state=${hasSaved?'default':'empty'}`;const target=`pages/SH-08-my-car/index.html?${query}`;if(framePreview&&window.parent!==window){window.parent.location.assign(new URL(`../SH-08-my-car/index.html?${query}`,window.parent.location.href));return;}window.location.assign(target);}
function openMerchantApplication(){const target='pages/MER-01-merchant-application/index.html?from=account';if(framePreview&&window.parent!==window){window.parent.location.assign(new URL('../MER-01-merchant-application/index.html?from=account',window.parent.location.href));return;}window.location.assign(target);}
function openProviderApplication(){const target='pages/PRO-01-provider-application/index.html?from=account';if(framePreview&&window.parent!==window){window.parent.location.assign(new URL('../PRO-01-provider-application/index.html?from=account',window.parent.location.href));return;}window.location.assign(target);}
function openSupplierApplication(){const target='pages/SUP-01-supplier-application/index.html?from=account';if(framePreview&&window.parent!==window){window.parent.location.assign(new URL('../SUP-01-supplier-application/index.html?from=account',window.parent.location.href));return;}window.location.assign(target);}
function openMerchantSpace(){if(openPageOwner('merchant-space',{state:'default'}))return;S.store=true;S.logged=true;S.activeMode='merchant';S.mode='store';S.back=[];go('home',{},false);$('#screen').scrollTop=0;}
function openMerchantSubscription(state){const next=state||(S.merchantPartsState==='subscription'?'expired':S.merchantPlan==='premium'?'premium':S.merchantPlan==='upgrade-review'?'review':'default');go('merchant-subscription',{merchantSubscriptionState:next});}
function openMerchantCommercial(route,query={}){const target=window.SparyShopping.url(`pages/${route}/index.html`,Object.assign({from:'merchant-space',account:'dual',role:'merchant',mode:'merchant'},query));if(openPagePreview(target))return;window.location.assign(target);}
function openMerchantSupplierOrders(){const target='pages/MER-12-supplier-orders/index.html?state=default&from=merchant-space';if(framePreview&&window.parent!==window){window.parent.location.assign(new URL('../MER-12-supplier-orders/index.html?state=default&from=merchant-space',window.parent.location.href));return;}window.location.assign(target);}
function merchantTransferSheet(){sheet('تحويل يدوي للباقة المميّزة',`<div class="merchant-plan-sheet"><p class="merchant-plan-sheet__copy">حوّل قيمة الاشتراك بالطريقة الموضّحة، ثم أرسل رقم العملية أو صورة الإيصال. تبقى باقتك المجانية فعّالة حتى تراجع الإدارة التحويل.</p><div class="merchant-plan-transfer"><span>بيانات التحويل <small>توضيحية للمعاينة</small></span><dl><dt>المستفيد</dt><dd>Spary Subscriptions</dd><dt>IBAN</dt><dd dir="ltr">JO00 SPAR 0000 0000 0000 0000</dd><dt>سبب التحويل</dt><dd>ترقية متجر — رقم الحساب</dd></dl></div><label class="merchant-plan-transfer__field">رقم العملية أو المرجع<input type="text" placeholder="مثال: TRX-2048" dir="ltr"></label><label class="merchant-plan-transfer__upload"><input type="file" accept="image/*,.pdf"><span>${ic('upload',18)}إرفاق إيصال التحويل</span><small>JPG أو PDF · اختياري في المعاينة</small></label><div class="notice">${ic('shield',18)}لا تتغيّر الباقة بمجرد الإرسال؛ التفعيل يحتاج تأكيد الإدارة.</div><div class="sheet-buttons"><button class="primary" data-action="plan-transfer-submit">أرسلت التحويل، أرسل الطلب</button><button class="secondary" data-action="close-sheet">رجوع</button></div></div>`);}
function merchantPlanSheet(){
  const premium=S.merchantPlan==='premium',review=S.merchantPlan==='upgrade-review';
  if(premium){sheet('الباقة المميّزة',`<div class="merchant-plan-sheet"><div class="merchant-plan-sheet__active"><span class="merchant-plan-sheet__icon">${ic('shield',22)}</span><div><small>الباقة الحالية</small><b>الباقة المميّزة</b></div><strong>مفعّلة</strong></div><div class="merchant-plan-sheet__summary"><span>القطع المنشورة</span><b>حتى ٢٠٠ قطعة</b><span>العروض</span><b>متاحة</b><span>الحالة</span><b>باقي ٢٣ يومًا</b></div><div class="notice">${ic('info',18)}التجديد يدوي، وستظهر لك تنبيهات قبل انتهاء المدة.</div><div class="sheet-buttons"><button class="secondary" data-action="close-sheet">تمام</button></div></div>`);return;}
  if(review){sheet('طلب ترقية الباقة',`<div class="merchant-plan-sheet"><div class="merchant-plan-sheet__active merchant-plan-sheet__active--pending"><span class="merchant-plan-sheet__icon">${ic('clock',22)}</span><div><small>الحالة الحالية</small><b>قيد مراجعة الإدارة</b></div><strong>قيد المراجعة</strong></div><p class="merchant-plan-sheet__copy">أرسلنا طلب الترقية وإيصال التحويل للمراجعة. تبقى الباقة المجانية فعّالة حتى تؤكد الإدارة التحويل.</p><div class="notice">${ic('shield',18)}في التطبيق الفعلي، الترقية لا تتفعّل إلا بعد مطابقة التحويل وتأكيد الخطة.</div><div class="sheet-buttons"><button class="primary" data-action="plan-upgrade-preview">معاينة بعد الموافقة</button><button class="secondary" data-action="close-sheet">إغلاق</button></div></div>`);return;}
  sheet('ترقية باقة متجرك',`<div class="merchant-plan-sheet"><div class="merchant-plan-sheet__active"><span class="merchant-plan-sheet__icon">${ic('shield',22)}</span><div><small>الباقة الحالية</small><b>الباقة المجانية</b></div><strong>مفعّلة</strong></div><article class="merchant-plan-card"><div class="merchant-plan-card__head"><div><span>لما يكبر متجرك</span><h3>الباقة المميّزة</h3></div><b>حتى ٢٠٠ قطعة</b></div><ul><li>${ic('check',15)}حدود نشر أكبر للقطع</li><li>${ic('check',15)}إنشاء عروض للزبائن</li><li>${ic('check',15)}ظهور مستمر حسب مدة الاشتراك</li></ul><p>الاشتراك يتم بتحويل بنكي يدوي. بعد التحويل أرسل المرجع أو الإيصال، ثم تنتظر تأكيد الإدارة.</p></article><div class="sheet-buttons"><button class="primary" data-action="plan-upgrade-request">تابع إلى تعليمات التحويل</button><button class="secondary" data-action="close-sheet">لاحقًا</button></div></div>`);
}
function filterSheet(){const opts=(arr,key)=>`<option value="">الكل</option>${arr.map(a=>{const [v,t]=Array.isArray(a)?a:[a,a];return `<option value="${esc(v)}" ${S.filters[key]===v?'selected':''}>${t}</option>`;}).join('')}`;sheet('فلتر القطع',`<form id="filters-form"><div class="filter-grid"><label>الحالة<select name="cond">${opts([['new','جديدة'],['used','مستعملة']],'cond')}</select></label><label>الأصالة<select name="auth">${opts([['agency','قطعة وكالة'],['trader','قطعة تاجر']],'auth')}</select></label><label>المنشأ<select name="origin">${opts([...new Set(L.map(l=>l.origin))],'origin')}</select></label><label>الماركة<select name="brand">${opts([...new Set(L.map(l=>l.brand))],'brand')}</select></label><label>المحافظة<select name="gov">${opts(GOVS,'gov')}</select></label><label>التاجر<select name="tr">${opts(Object.entries(TR).map(([k,t])=>[k,t.name]),'tr')}</select></label><label class="form-field">أقل سعر<input name="min" type="number" min="0" step="0.5" value="${S.filters.min||''}"></label><label class="form-field">أعلى سعر<input name="max" type="number" min="0" step="0.5" value="${S.filters.max||''}"></label></div><p class="form-error" id="filter-error"></p><div class="filter-footer"><button class="primary" type="submit">اعرض النتائج</button><button class="secondary" type="button" data-action="clear-filters">مسح</button></div></form>`);}
function selectTab(tab){S.tab=tab;const tabs=$('.search-tabs');if(tabs)tabs.dataset.active=tab;document.querySelectorAll('.search-tabs button').forEach(b=>{const selected=b.dataset.value===tab;b.setAttribute('aria-selected',selected);b.tabIndex=selected?0:-1;});$('#search-panel').innerHTML=searchPanel();$('#search-panel').setAttribute('aria-labelledby','tab-'+tab);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b||b.closest('#cart-app'))return;const act=b.dataset.action,id=+b.dataset.id,val=b.dataset.value;
  if(act==='products')go('products',{query:{},filters:{},sort:'price',productsFilter:'all',productsCategory:'all',productsQuery:'',productsSearchTab:'name',productsVehicle:{mk:'',md:'',yr:''},productsState:'default'});
 else if(['home','services','orders','account'].includes(act)){if(act==='services'){S.serviceType='';S.svcArea='';}go(act);}
  else if(act==='orders-login')login('orders');
  else if(act==='orders-retry'){S.ordersState='default';paint(true);toast('رجعت بيانات الطلبات للمعاينة');}
  else if(act==='order-reminder'){S.orderReminder=!S.orderReminder;paint(true);toast(S.orderReminder?'فعّلنا تذكير بداية المتابعة':'أوقفنا التذكير');}
  else if(act==='offers')go('offers',{query:{},filters:{},sort:'saving',offerFilter:'all',offerQuery:'',offerSearchTab:'name',offerVehicle:{mk:'',md:'',yr:''},offerState:'default'});
  else if(act==='products-search')productsSearchSheet();
   else if(act==='products-search-tab'){S.productsSearchTab=val;S.tab=val;productsSearchSheet();}
   else if(act==='products-category'){S.productsCategory=val||'all';S.productsState='default';paint(true);}
  else if(act==='products-mycar'){const c=myCar();if(c){S.productsVehicle={mk:c.mk,md:c.md,yr:c.yr};S.productsFilter='car';S.productsQuery='';S.productsState='default';closeSheet();paint(true);toast('عرضنا القطع المناسبة لسيارتك');}}
   else if(act==='products-reset'){S.productsFilter='all';S.productsCategory='all';S.productsState='default';S.productsQuery='';S.productsVehicle={mk:'',md:'',yr:''};S.filters={};S.sort='price';closeSheet();paint(true);}
  else if(act==='products-retry'){S.productsState='default';paint(true);toast('رجعت القطع للمعاينة');}
  else if(act==='offers-search')offersSearchSheet();
  else if(act==='offer-search-tab'){S.offerSearchTab=val;S.tab=val;offersSearchSheet();}
  else if(act==='offer-mycar'){const c=myCar();if(c){S.offerVehicle={mk:c.mk,md:c.md,yr:c.yr};S.offerFilter='car';S.offerQuery='';S.offerState='default';closeSheet();paint(true);toast('عرضنا العروض المناسبة لسيارتك');}}
  else if(act==='offer-reset'){S.offerFilter='all';S.offerState='default';S.filters={};S.offerQuery='';S.offerVehicle={mk:'',md:'',yr:''};S.sort='saving';paint(true);}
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
 else if(act==='mycar-add')openMyCar();
  else if(act==='mycar-search')searchMyCar();
 else if(act==='share-offer')shareOffer(id);
 else if(act==='share-product')shareProduct(id);
  else if(act==='store'){if(S.store&&S.mode==='store'){sheet('صفحة متجرك للزبائن',`<p>هي المعاينة العامة التي يشوفها الزبون: اسم المتجر، شارة الوكالة عند اعتمادها، وقطعك المنشورة.</p><div class="notice">مسار المتجر العام الموثق: <b>MER-03</b>. تبقى إدارة المتجر هنا، والمعاينة العامة منفصلة عن بيانات التاجر.</div><div class="sheet-buttons"><button class="primary" data-action="close-sheet">تمام</button></div>`);}else openStorePage(val||'nash');}
 else if(act==='free-terms')freeTermsSheet(val);
 else if(act==='store-more'){const c=S.logged&&myCar();const fit=c&&L.some(l=>l.tr===val&&l.mk===c.mk&&l.md===c.md&&matchesYear(l,c.yr)&&!S.cart.includes(l.id));openStorePage(val||'nash',fit?{mk:c.mk,md:c.md,year:c.yr}:{});}
 else if(act==='vin-demo'){S.vin='KMHDH41EBDU468213';$('#vin').value=S.vin;$('#vin-count').textContent='17 / 17';}
 else if(act==='product')go('detail',{item:id});
 else if(act==='add'){const basket=window.SparyShopping?.basket(null)||S.cart.map(id=>({id,qty:1}));if(basket.some(item=>item.id===id)){toast('القطعة موجودة في سلّتك');return;}basket.push({id,qty:1});window.SparyShopping?.save('basket',basket);S.cart=basket.map(item=>item.id);paint(true);toast('أضفنا القطعة لسلّتك');}
 else if(act==='remove'){S.cart=S.cart.filter(i=>i!==id);paint(true);toast('أُزيلت القطعة من السلة');}
 else if(act==='location')sheet('اختَر محافظتك',`<p style="margin-bottom:16px">نرتّب الخيارات على أساس المحافظة اللي بتختارها.</p><div class="location-grid">${GOVS.map(g=>`<button data-action="choose-gov" data-value="${g}" aria-pressed="${S.gov===g}">${g}</button>`).join('')}</div>`);
 else if(act==='choose-gov'){S.gov=val;S.gps=false;S.svcArea='';closeSheet();paint(true);toast('الخيارات حسب '+val);}
 else if(act==='filters')filterSheet();
 else if(act==='clear-filters'){S.filters={};closeSheet();paint();}
 else if(act==='search-again'){S.tab='name';go('home');$('#q')?.focus();}
 else if(act==='promo')legacyMerchantResults({tr:'husseini'});
 else if(act==='merchant')openStorePage(val||'nash');
 else if(act==='phone')sheet('تواصل مع التاجر',`<p>${TR[val].name}</p><h3 class="num" style="margin:18px 0;font-size:24px">${TR[val].phone}</h3><p>تأكد من ملاءمة القطعة لسيارتك قبل الطلب.</p><div class="notice">أرقام المتاجر في هذه المعاينة توضيحية، لذلك لا يُجرى اتصال فعلي.</div>`);
 else if(act==='service-type'){S.serviceType=val;go('services');}
 else if(act==='service-filter'){S.serviceType=val;if($('#sheet').open)closeSheet();paint(true);}
 else if(act==='svc-by'){svcBy=val;paint(true);}
 else if(act==='svc-area'){S.svcArea=val;paint(true);}
 else if(act==='svc-types')svcTypesSheet();
 else if(act==='svc-reset'){S.serviceType='';S.svcArea='';paint(true);}
 else if(act==='gps'){S.gps=!S.gps;if(S.gps)S.gov='عمّان';S.svcArea='';paint(true);toast(S.gps?'رتّبنا المزوّدين من الأقرب لموقعك':'رجعنا للترتيب حسب المحافظة');}
 else if(act==='svc-call'){const s=SVCS.find(x=>x.id===id);sheet('اتصل بـ'+s.name,`<p>${s.type} · ${s.area}، ${s.gov}</p><h3 class="num" style="margin:18px 0;font-size:24px" dir="ltr">${s.phone}</h3><div class="notice">أرقام المزوّدين في هذه المعاينة توضيحية، لذلك لا يُجرى اتصال فعلي.</div>`);}
 else if(act==='svc-map'){const s=SVCS.find(x=>x.id===id);sheet('موقع '+s.name,`<p>${s.area}، ${s.gov}${S.gps?` · على بعد <b class="num">${s.km}</b> كم منك`:''}</p><div class="notice">${ic('pin',18)}بيفتح موقع المزوّد بتطبيق الخرائط على جهازك. في هذه المعاينة ما بينفتح تطبيق خارجي.</div>`);}
 else if(act==='merchant-parts')go('merchant-parts',{merchantPartsState:'default',merchantPartsFilter:'all',merchantPartsQuery:'',merchantPartsSort:'recent'});
 else if(act==='merchant-orders')go('merchant-orders',{merchantOrdersState:'default',merchantOrdersFilter:'all'});
 else if(act==='merchant-orders-supplier')openMerchantSupplierOrders();
 else if(act==='merchant-offers')openMerchantCommercial('MER-10-offers');
 else if(act==='merchant-parts-filter'){S.merchantPartsFilter=val;paint(true);}
 else if(act==='merchant-parts-retry'){S.merchantPartsState='default';paint(true);toast('رجعت قطع متجرك للمعاينة');}
 else if(act==='merchant-part-toggle'){const part=MERCHANT_PARTS.find(p=>p.id===id),current=part&&merchantPartOverride(part);if(part&&['published','hidden'].includes(current)){S.merchantPartOverrides={...(S.merchantPartOverrides||{}),[id]:current==='published'?'hidden':'published'};paint(true);toast(current==='published'?'أخفينا القطعة من متجرك':'رجّعنا القطعة للنشر');}}
 else if(act==='merchant-part-reason')sheet('سبب عدم تفعيل القطعة',`<p>هذه القطعة محفوظة في متجرك لكنها لا تظهر للزبائن حاليًا.</p><div class="notice">${ic('info',18)}السبب النهائي تحدده قواعد النشر والإدارة. راجع بيانات القطعة ثم أرسلها للمراجعة عند الحاجة.</div><div class="sheet-buttons"><button class="primary" data-action="merchant-part-edit-start" data-id="${id}">فتح التعديل${ic('chev',17)}</button><button class="secondary" data-action="close-sheet">رجوع</button></div>`);
 else if(act==='merchant-part-add'){go('merchant-part-editor',{merchantPartEditorMode:'add',merchantPartEditorId:0,merchantPartEditorState:'default'});}
 else if(act==='merchant-part-start'){go('merchant-part-editor',{merchantPartEditorMode:'add',merchantPartEditorId:0,merchantPartEditorState:'default'});}
 else if(act==='merchant-part-edit'){if(MERCHANT_PARTS.some(part=>part.id===id))go('merchant-part-editor',{merchantPartEditorMode:'edit',merchantPartEditorId:id,merchantPartEditorState:'default'});}
 else if(act==='merchant-part-edit-start'){go('merchant-part-editor',{merchantPartEditorMode:'edit',merchantPartEditorId:id,merchantPartEditorState:'default'});}
 else if(act==='merchant-name-request'){go('merchant-part-name-request',{merchantNameRequestState:'default'});}
 else if(act==='merchant-name-request-submit'){const input=$('#merchant-name-request-input');if(!input?.value.trim()){input?.focus();toast('اكتب اسم القطعة أولًا');}else{closeSheet();toast('أرسلنا طلب الاسم للإدارة للمراجعة');}}
 else if(act==='merchant-retry'){S.merchantState='default';paint(true);toast('رجعنا بيانات متجرك للمعاينة');}
 else if(act==='mode'){
   const definition=typeof reviewModeDefinition==='function'?reviewModeDefinition(val):null;
   if(!definition)return;
   if(definition.owner==='supplier-space'){openRoleSurface('supplier-space',definition.id);return;}
   if(definition.owner==='provider-space'){openRoleSurface('provider-space',definition.id);return;}
   applyReviewMode(definition.id);
 }
 else if(act==='so-ok'||act==='so-sorry'){const o=STORE_ORDERS.find(x=>x.id===id);if(o&&o.state==='wait'){storeOrderConfirmId=id;storeOrderConfirmAction=act==='so-ok'?'accept':'decline';paint(true);}}
 else if(act==='so-confirm-cancel'){storeOrderConfirmId=0;storeOrderConfirmAction='';paint(true);}
 else if(act==='so-confirm-submit'){const o=STORE_ORDERS.find(x=>x.id===id);if(o&&o.state==='wait'){const accepting=storeOrderConfirmAction==='accept';o.state=accepting?'done':'sorry';storeOrderUndo[id]={action:accepting?'accept':'decline',expiresAt:Date.now()+STORE_ORDER_UNDO_MS,expired:false};storeOrderConfirmId=0;storeOrderConfirmAction='';paint(true);toast(accepting?'تم تأكيد توفر القطعة، وبلغنا الزبون.':'تم تسجيل الاعتذار، وبلغنا الزبون بخيار التاجر البديل.');}}
 else if(act==='so-undo'){const o=STORE_ORDERS.find(x=>x.id===id),record=storeOrderUndo[id];if(o&&record&&!record.expired&&record.expiresAt>Date.now()){o.state='wait';delete storeOrderUndo[id];paint(true);toast('تم التراجع عن الإجراء، وعاد الطلب بانتظار ردّك.');}else{if(record)record.expired=true;paint(true);toast('انتهت مهلة التراجع. تواصل مع دعم Spary لأي تعديل.');}}
 else if(act==='merchant-commission-info')sheet('نموذج العمولة',`<p>مساحة التاجر لا تعتمد على باقة اشتراك نشطة. تُحتسب العمولة على كل قطعة مباعة عبر Spary وفق القواعد المعتمدة.</p><div class="notice">${ic('shield',18)}الأهلية، ونسبة العمولة، وموعد التسوية، وسياسات الإلغاء والاسترداد يحددها النظام والإدارة؛ لا تتغير من هذه المعاينة.</div><div class="sheet-buttons"><button class="primary" data-action="close-sheet">تمام</button></div>`);
 else if(act==='st-plan')openMerchantSubscription();
 else if(act==='plan-upgrade-request')merchantTransferSheet();
 else if(act==='plan-transfer-submit'){S.merchantPlan='upgrade-review';closeSheet();paint(true);toast('تم إرسال طلب الترقية وإيصال التحويل للمراجعة');}
 else if(act==='plan-upgrade-preview'){S.merchantPlan='premium';closeSheet();paint(true);toast('تمت معاينة المتجر بعد قبول الترقية');}
 else if(act==='st-add'){go('merchant-part-editor',{merchantPartEditorMode:'add',merchantPartEditorId:0,merchantPartEditorState:'default'});}
 else if(act==='st-offer')openMerchantCommercial('MER-10-offers');
 else if(act==='st-free')openMerchantCommercial('MER-08-free-delivery');
 else if(act==='st-ad')openMerchantCommercial('MER-08-free-delivery');
 else if(act==='merchant-supplier-market')openMerchantCommercial('MER-11-supplier-market');
 else if(act==='merchant-supply-market')openMerchantCommercial('MER-11-supplier-market',{view:'market'});
 else if(act==='merchant-supplier-orders')openMerchantSupplierOrders();
 else if(act==='supplier-preview')openMerchantCommercial('MER-11-supplier-market');
 else if(act==='sup-order'){const d=SUP_DEALS[id];sheet('اطلب من المورّد',`<p><b>${nm(d.n).name}</b> · ${d.sup}</p><ul class="sup-tiers sup-tiers-sheet">${d.tiers.map(([q,p])=>`<li><span>من ${units(q)}</span><b><span class="num">${price(p)}</span> <small>د.أ للحبّة</small></b></li>`).join('')}</ul><div class="notice">${ic('info',18)}أقل طلب ${units(d.tiers[0][0])}. بيأكّد المورّد طلبك، والدفع والتوصيل بتتفقوا عليهم مباشرة.</div><div class="sheet-buttons"><button class="primary" data-action="close-sheet">تمام</button></div>`);}
 else if(act==='sup-bonus-order'){const d=SUP_BONUS[id];sheet('عرض بونص من المورّد',`<p><b>${nm(d.n).name}</b> · ${d.sup}</p><ul class="sup-tiers sup-tiers-sheet">${d.tiers.map(([q,g])=>`<li><span>اشترِ ${units(q)}</span><b><span class="num">${g}</span> <small>مجانًا</small></b></li>`).join('')}</ul><div class="notice">${ic('info',18)}التاجر يحدد الكمية عند إضافة القطعة إلى سلة التوريد، ويطبّق النظام شريحة البونص المناسبة تلقائيًا.</div><div class="sheet-buttons"><button class="primary" data-action="close-sheet">تمام</button></div>`);}
 else if(act==='service'){const s=SVCS.find(x=>x.id===id);sheet(s.name,`<img class="svc-sheet-photo" src="assets/services/${s.photo}.webp" alt=""><p>${s.type} · ${s.area}، ${s.gov}</p><p style="margin-top:12px"><b>${s.info}</b></p><p style="margin-top:8px">${s.text}</p><div class="sheet-buttons"><button class="primary" data-action="whatsapp" data-id="${s.id}">${WHATSAPP_ICON}تواصل عبر واتساب</button><button class="secondary" data-action="svc-call" data-id="${s.id}">${ic('phone',17)}اتصال</button></div>`);}
 else if(act==='whatsapp'){const s=SVCS.find(x=>x.id===id);sheet('التواصل مع '+s.name,`<p>رسالتك الجاهزة لصاحب الخدمة:</p><div class="notice">مرحبًا، وصلت لإعلانكم على Spary. أحتاج خدمة ${s.type} في ${S.gov}.${S.gps?'<br>موقعي على الخريطة: <span dir="ltr">maps.google.com/?q=31.99,35.97</span>':''}</div><p>هذه معاينة للرسالة. لن تُرسل رسالة أو تُفتح محادثة مع رقم تجريبي.</p><div class="sheet-buttons"><button class="secondary" data-action="close-sheet">رجوع</button></div>`);}
 else if(act==='login')login();
 else if(act==='auth-back'){if(['otp','otp-error','otp-loading','otp-expired','locked'].includes(S.authState)){S.authState='phone';paint();}else if(S.back.length)back();else go('account',{},false);}
 else if(act==='auth-resend'){S.authState='otp';S.authResends++;paint();toast('أرسلنا رمزًا جديدًا');}
 else if(act==='auth-terms')sheet('شروط الاستخدام',`<p>هذه المعاينة تعرض رابط الشروط ضمن تدفق الدخول. النص النهائي والسياسة المعتمدة يُداران من شاشة الشروط والخصوصية <b>SH-03</b>.</p>`);
 else if(act==='auth-privacy')sheet('سياسة الخصوصية',`<p>رقم الموبايل يستخدم للتحقق من الحساب وإدارة الجلسات وفق قواعد الخصوصية والأمان المعتمدة.</p>`);
  else if(act==='auth-continue'){S.logged=true;if(previewParams.get('from')==='checkout'){window.SparyShopping.go('pages/CUS-06-checkout/index.html',{state:'default',role:'customer'});return;}go(S.afterLogin||'account');toast('أهلًا فيك');}
 else if(act==='logout'){S.logged=false;S.phone='';go('account');toast('تم تسجيل الخروج من المعاينة');}
 else if(act==='checkout'){if(!S.logged)login('checkout');else go('checkout');}
 else if(act==='addresses'){if(!S.logged)login();else openAddresses();}
 else if(act==='my-car'){if(!S.logged)login();else openMyCarPage();}
 else if(act==='notifications'){if(!S.logged)login();else openNotifications();}
 else if(act==='language')sheet('لغة التطبيق',`<p>اللغة الحالية</p><div class="account-choice" aria-label="اختيار اللغة"><button class="account-choice__active" data-action="close-sheet">${ic('check',17)}العربية<span>RTL</span></button><button class="account-choice__disabled" disabled>${ic('globe',17)}English<span>قريبًا</span></button></div>`);
 else if(act==='sessions'){if(!S.logged)login();else sheet('الأمان والجلسات',`<p>تسجيل الخروج من كل الأجهزة يلغي الجلسات المفتوحة على الأجهزة الأخرى.</p><div class="notice">${ic('shield',18)}لن نعرض أي جلسة أو جهاز إلا بعد ربط الحساب بالمستخدم.</div><div class="sheet-buttons"><button class="primary" data-action="logout-all">تسجيل الخروج من كل الأجهزة</button></div>`);}
 else if(act==='logout-all'){closeSheet();S.logged=false;S.phone='';go('account');toast('تم تسجيل الخروج من كل الأجهزة في المعاينة');}
 else if(act==='export-data'){if(!S.logged)login();else sheet('تصدير بياناتي',`<p>يمكنك طلب نسخة قابلة للقراءة من بيانات حسابك، وفق سياسة الخصوصية.</p><div class="notice">${ic('doc',18)}في التطبيق الفعلي يصل الطلب إلى الإدارة؛ هذه المعاينة لا تنشئ ملفًا حقيقيًا.</div><div class="sheet-buttons"><button class="primary" data-action="export-request">اطلب نسخة البيانات</button></div>`);}
 else if(act==='export-request'){closeSheet();toast('سجّلنا طلب تصدير تجريبيًا');}
 else if(act==='delete-account'){if(!S.logged)login();else sheet('حذف الحساب',`<p>حذف الحساب إجراء نهائي. لا يمكن تنفيذه إذا كان لديك طلب مفتوح.</p><div class="notice">${ic('alert',18)}في التطبيق الفعلي سيظهر تحقق إضافي قبل التأكيد.</div><div class="sheet-buttons"><button class="secondary" data-action="close-sheet">إلغاء</button><button class="danger-button" data-action="delete-confirm">أفهم، أريد الحذف</button></div>`);}
 else if(act==='delete-confirm'){closeSheet();toast('الحذف يحتاج تأكيدًا من التطبيق الفعلي');}
  else if(act==='merchant-space')openMerchantSpace();
  else if(act==='join')sheet('افتح نشاطك على Spary',`<section class="join-activity-sheet" aria-labelledby="join-activity-title"><div class="join-activity-intro"><span class="join-activity-mark">${ic('store',22)}</span><div><span class="join-activity-kicker">مساحة أعمالك</span><h3 id="join-activity-title">اختَر نوع النشاط</h3><p>لكل نشاط مسار مستقل. ابدأ بالمسار الذي يطابق عملك، ثم جهّز بياناته للمراجعة.</p></div></div><div class="join-activity-grid"><button class="join-activity-card join-activity-card--merchant" data-action="join-info" data-value="تاجر قطع سيارات"><span class="join-activity-card__icon">${ic('store',20)}</span><span class="join-activity-card__copy"><b>تاجر قطع سيارات</b><small>اعرض قطعك واستقبل طلبات الزبائن.</small></span><span class="join-activity-card__action">ابدأ الطلب ${ic('chev',15)}</span></button><button class="join-activity-card" data-action="join-info" data-value="مورّد للتجار"><span class="join-activity-card__icon">${ic('supply',20)}</span><span class="join-activity-card__copy"><b>مورّد للتجار</b><small>قدّم أصناف الجملة للتجار المقبولين.</small></span><span class="join-activity-card__action">اعرف المسار ${ic('chev',15)}</span></button><button class="join-activity-card" data-action="join-info" data-value="مزوّد خدمات"><span class="join-activity-card__icon">${ic('wrench',20)}</span><span class="join-activity-card__copy"><b>مزوّد خدمات</b><small>اعرض خدماتك للزبائن ضمن Spary.</small></span><span class="join-activity-card__action">اعرف المسار ${ic('chev',15)}</span></button></div><div class="join-activity-note">${ic('shield',15)}<span>الإرسال يفتح طلبًا للمراجعة فقط؛ لا يتفعّل النشاط ولا تظهر بياناته العامة قبل موافقة الإدارة.</span></div></section>`);
  else if(act==='join-info'){if(val==='تاجر قطع سيارات'){closeSheet();openMerchantApplication();}else if(val==='مورّد للتجار'){closeSheet();openSupplierApplication();}else if(val==='مزوّد خدمات'){closeSheet();openProviderApplication();}}
 else if(act==='help')sheet('كيف نقدر نساعدك؟',`<div class="support-grid"><details open><summary>كيف بتأكد إن القطعة بتركب؟</summary><p>راجع بيانات السيارة ورقم OEM، واتصل بالتاجر قبل الطلب. نتائج البحث تساعد على معرفة الملاءمة ولا تضمنها.</p></details><details><summary>متى بدفع؟</summary><p>الدفع عند استلام القطعة. يؤكد التجار توفر الطلب أولًا.</p></details><details><summary>إذا صار عندي مشكلة؟</summary><p>تواصل مع صاحب المحل أولًا. إذا لم تُحل المشكلة يكون التواصل مع الإدارة الخطوة التالية.</p></details><details><summary>كيف برجع قطعة؟</summary><p>طلب الإرجاع يكون على القطعة، وشركة التوصيل تتولى استلامها ورد المبلغ. مدته ثلاثة أيام مبدئيًا، وفق سياسة المنصة المعتمدة.</p></details></div>`);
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
document.addEventListener('input',e=>{if(e.target.id==='q'){S.q=e.target.value;const hint=$('#recognized-name');if(hint)hint.innerHTML=recognizedName(S.q);}if(e.target.id==='merchant-parts-search'){S.merchantPartsQuery=e.target.value;if(S.page==='merchant-parts')refreshMerchantPartsResults();}if(e.target.id==='vin'){S.vin=e.target.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g,'').slice(0,17);e.target.value=S.vin;$('#vin-count').textContent=S.vin.length+' / 17';document.querySelectorAll('.vin-meter i').forEach((x,i)=>x.classList.toggle('on',i<S.vin.length));}if(e.target.id==='auth-phone'){
  const raw=e.target.value;
  const normalized=normalizeJordanPhone(raw);
  S.phone=normalized;
  const submit=$('#auth-phone-form .auth-submit');
  if(submit) {
    submit.disabled=!isValidJordanPhone(normalized);
  }
}});
document.addEventListener('change',e=>{const id=e.target.id,v=e.target.value;if(id==='make'){S.mk=v;S.md='';S.yr='';$('#search-panel').innerHTML=searchPanel();$('#model')?.focus();}if(id==='model'){S.md=v;S.yr='';$('#search-panel').innerHTML=searchPanel();$('#year')?.focus();}if(id==='year'){S.yr=v;$('#search-panel').innerHTML=searchPanel();$('#car-form .car-go')?.focus();}if(id==='merchant-parts-sort'){S.merchantPartsSort=v;paint(true);}if(id==='offer-sort'){if(v==='agency'){S.filters.auth='agency';S.offerFilter='all';}else{if(S.filters.auth==='agency')delete S.filters.auth;S.offerFilter=v;}S.sort={all:'saving',discount:'discount',ending:'newest',new:'saving'}[v]||'saving';S.offerState='default';paint(true);}else if(id==='products-sort'){S.productsState='default';if(v==='agency'){S.filters.auth='agency';S.sort='price';}else{if(S.filters.auth==='agency')delete S.filters.auth;S.sort=v;}paint(true);}else if(id==='sort'){S.sort=v;paint();}if(id==='palette'||id==='theme'){document.documentElement.dataset[id]=v;try{localStorage.setItem('spary-v12-'+id,v);}catch{}}});
document.addEventListener('submit',e=>{
  const form=e.target;if(!['name-form','car-form','vin-form','filters-form','login-form','otp-form','auth-phone-form','auth-otp-form','checkout-form'].includes(form.id))return;e.preventDefault();
  if(form.id==='name-form'){S.q=$('#q').value.trim();if($('#offers-search-sheet')){S.offerQuery=S.q;S.offerFilter='all';S.offerState='default';closeSheet();paint(true);return;}if($('#products-search-sheet')){S.productsQuery=S.q;S.productsFilter='all';S.productsState='default';closeSheet();paint(true);return;}if(S.q)search(parse(S.q));}
  if(form.id==='car-form'){if(!S.mk||!S.md||!S.yr)return openCarPicker(!S.mk?'make':!S.md?'model':'year');if($('#offers-search-sheet')){S.offerVehicle={mk:S.mk,md:S.md,yr:S.yr};S.offerQuery='';S.offerFilter='car';S.sort='saving';S.offerState='default';closeSheet();paint(true);return;}if($('#products-search-sheet')){S.productsVehicle={mk:S.mk,md:S.md,yr:S.yr};S.productsQuery='';S.productsFilter='car';S.productsState='default';closeSheet();paint(true);return;}search({mk:S.mk,md:S.md,year:S.yr});}
  if(form.id==='vin-form'){const found=S.vin==='KMHDH41EBDU468213';if($('#offers-search-sheet')){closeSheet();search({vin:S.vin,found,...(found?{mk:'hyundai',md:'avante',year:2013}:{})});return;}if($('#products-search-sheet')){if(found){S.productsVehicle={mk:'hyundai',md:'avante',yr:2013};S.productsFilter='car';S.productsQuery='';S.productsState='default';}else{S.productsFilter='all';S.productsQuery='';S.productsState='empty';}closeSheet();paint(true);return;}search({vin:S.vin,found,...(found?{mk:'hyundai',md:'avante',year:2013}:{})});}
 if(form.id==='auth-phone-form'){
   const input = $('#auth-phone');
   const val = input ? input.value : S.phone;
   const clean = normalizeJordanPhone(val);
   S.phone = clean;
   if(!isValidJordanPhone(clean)){
     S.authState='phone-error';
     paint();
     return;
   }
   S.authState='phone-loading';
   paint();
   setTimeout(()=>{
     S.authState='otp';
     paint();
   },650);
 }
 if(form.id==='auth-otp-form'){if($('#auth-otp').value!=='123456'){S.authAttempts++;S.authState=S.authAttempts>=5?'locked':'otp-error';paint();return;}S.authState='otp-loading';paint();setTimeout(()=>{S.authState='success';paint();},600);}
 if(form.id==='filters-form'){const data=Object.fromEntries(new FormData(form));if(data.min&&data.max&&+data.min>+data.max){$('#filter-error').textContent='أعلى سعر لازم يكون أكبر من أقل سعر.';return;}S.filters=data;closeSheet();paint();}
 if(form.id==='login-form'){S.phone=$('#mobile').value;sheet('رمز الدخول',`<p>أدخل الرمز المرتبط برقم <b dir="ltr">${esc(S.phone)}</b>.</p><form id="otp-form" style="margin-top:18px"><label class="form-field">رمز من 6 أرقام<input class="otp-code" id="otp" inputmode="numeric" dir="ltr" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></label><p class="form-error" id="otp-error"></p><button class="primary" type="submit">الدخول</button><p class="search-help">رمز المعاينة: 123456. لا تُرسل رسالة فعلية.</p></form>`);$('#otp').focus();}
 if(form.id==='otp-form'){if($('#otp').value!=='123456'){$('#otp-error').textContent='رمز التجربة غير صحيح. استخدم 123456.';return;}S.logged=true;closeSheet();go(S.afterLogin||'account');toast('أهلًا فيك');}
 if(form.id==='checkout-form'){const data=Object.fromEntries(new FormData(form));S.address=data;S.gov=data.gov;const order={id:1001+S.orders.length,items:[...S.cart],gov:data.gov,total:cartSum(),freeShip:shipping()===0,cancelled:false};S.orders.unshift(order);S.cart=[];go('orders');toast('أُنشئ طلب المعاينة محليًا. لم يُرسل للتجار.');}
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
document.addEventListener('spary:rolechange',()=>refreshPagePreviewContext());
$('#sheet-close').innerHTML=ic('x',21);$('#sheet-close').onclick=closeSheet;$('#sheet').addEventListener('click',e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet();}});
renderRoles();const studioLogo=$('#studio-logo');if(studioLogo)studioLogo.innerHTML=LOCKUP;
for(const id of ['palette','theme'])try{const stored=localStorage.getItem('spary-v12-'+id);if(stored&&[...$('#'+id).options].some(o=>o.value===stored)){document.documentElement.dataset[id]=stored;$('#'+id).value=stored;}}catch{}
{
 const askedHash=new URLSearchParams(location.hash.slice(1)).get('as');
 const asked=previewParams.get('persona')||askedHash;
 const askedMode=previewParams.get('mode');
 if(asked){
   setRole(asked,true);
   const mode=askedMode||((typeof merchantSurfacePreview!=='undefined'&&merchantSurfacePreview)?'merchant':'');
   if(mode&&typeof applyReviewMode==='function'&&applyReviewMode(mode,true))paint();
 }
}
const authBase=auth;
auth=function(){
  const state=S.authState,phoneVariant=['phone-invalid','phone-offline'].includes(state),otpVariant=['otp-resend','otp-resend-error','otp-offline','otp-rate-limit'].includes(state);
  if(phoneVariant&&!S.phone)S.phone=state==='phone-invalid'?'079000014':'0790000142';
  if(otpVariant)S.authState='otp';
  let html=authBase();
  S.authState=state;
  if(state==='phone-invalid')html=html.replace('<p class="auth-helper">','<div class="auth-error" role="alert">'+ic('alert',16)+'رقم الموبايل ناقص أو غير صالح. راجع الرقم وحاول مرة أخرى.</div><p class="auth-helper">');
  if(state==='phone-offline')html=html.replace('<p class="auth-helper">','<div class="auth-error" role="alert">'+ic('info',16)+'تعذّر الاتصال بالخدمة. تأكد من اتصال الإنترنت وحاول ثانية.</div><p class="auth-helper">');
  if(state==='otp-resend')html=html.replace('<div class="auth-helper-pill"','<div class="notice" role="status">'+ic('check',16)+'تم إرسال رمز جديد. استخدم آخر رمز وصلك.</div><div class="auth-helper-pill"');
  if(state==='otp-resend-error')html=html.replace('<div class="auth-helper-pill"','<div class="auth-error" role="alert">'+ic('alert',16)+'تعذّر إرسال رمز جديد حالياً. حاول بعد قليل.</div><div class="auth-helper-pill"');
  if(state==='otp-offline')html=html.replace('<div class="auth-helper-pill"','<div class="auth-error" role="alert">'+ic('info',16)+'انقطع الاتصال أثناء إرسال الرمز. افحص الإنترنت وأعد المحاولة.</div><div class="auth-helper-pill"');
  if(state==='otp-rate-limit')html=html.replace('<div class="auth-helper-pill"','<div class="auth-error" role="alert">'+ic('clock',16)+'وصلت للحد الأقصى لإعادة الإرسال. انتظر قليلاً لحماية حسابك.</div><div class="auth-helper-pill"');
  return html;
};
pages.auth=auth;
function syncAuthControls(){
  const form=$('#auth-otp-form'),input=$('#auth-otp'),submit=form?.querySelector('button[type="submit"]');
  if(form&&input&&submit&&!input.disabled)submit.disabled=input.value.length!==6;
  const phoneForm=$('#auth-phone-form'),phoneInput=$('#auth-phone'),phoneSubmit=phoneForm?.querySelector('button[type="submit"]');
  if(phoneSubmit){
    if(S.authState==='phone-invalid') phoneSubmit.disabled=true;
    else if(phoneInput && !phoneSubmit.classList.contains('is-loading')) {
      const clean = normalizeJordanPhone(phoneInput.value);
      phoneSubmit.disabled = !isValidJordanPhone(clean);
    }
  }
  const resend=$('[data-action="auth-resend"]');
  if(resend)resend.disabled=!['otp-expired','otp-resend-error','otp-offline'].includes(S.authState);
  const timer=$('.auth-timer');
  if(timer){timer.setAttribute('role','status');timer.setAttribute('aria-live','polite');}
  const success=$('.auth-success');
  if(success){success.setAttribute('role','status');success.setAttribute('aria-live','polite');}
  document.querySelectorAll('.auth-submit.is-loading').forEach(b=>b.setAttribute('aria-live','polite'));
}
function focusAuthControl(kind){const selectors={phone:'#auth-phone',otp:'#auth-otp',locked:'.auth-state-panel + .auth-submit',success:'.auth-success .auth-submit'};const el=$(selectors[kind]);if(el&&!el.disabled)requestAnimationFrame(()=>el.focus({preventScroll:true}));}
const authPaint=paint;
paint=function(keep=false){authPaint(keep);syncAuthControls();};
document.addEventListener('input',e=>{if(e.target.id!=='auth-otp')return;const clean=e.target.value.replace(/[^0-9]/g,'').slice(0,6);if(e.target.value!==clean)e.target.value=clean;syncAuthControls();});
document.addEventListener('submit',e=>{if(e.target.id!=='auth-otp-form')return;const input=$('#auth-otp');if(input&&input.value.length!==6){e.preventDefault();e.stopImmediatePropagation();syncAuthControls();focusAuthControl('otp');}},true);
document.addEventListener('submit',e=>{const id=e.target.id;if(id==='auth-phone-form'){setTimeout(()=>{if(S.authState==='otp')focusAuthControl('otp');},700);}if(id==='auth-otp-form'){if(S.authState==='otp-error')focusAuthControl('otp');if(S.authState==='locked')focusAuthControl('locked');if(S.authState==='otp-loading')setTimeout(()=>{if(S.authState==='success')focusAuthControl('success');},650);}});
document.addEventListener('click',e=>{const action=e.target.closest('[data-action]')?.dataset.action;if(action==='auth-back')setTimeout(()=>{if(S.page==='auth'&&S.authState==='phone')focusAuthControl('phone');},0);if(action==='auth-resend')setTimeout(()=>{if(S.page==='auth'&&S.authState==='otp')focusAuthControl('otp');},0);});
paint();
