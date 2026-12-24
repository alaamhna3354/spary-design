'use strict';
// Illustrative campaigns for the customer preview. Production placement and dates
// are controlled by the administration (srs-approved.md ADS-1 / ADS-2).
const HOME_ADS = [
  {title:'قطع الهايبرد،<br>من أهلها.',plain:'قطع الهايبرد من أهلها',copy:'الحسيني لقطع الهايبرد · الزرقاء',cta:'استكشف القطع',image:'offers/offer-1.webp',merchant:'husseini'},
  {title:'تفاصيل صغيرة.<br>فرق كبير.',plain:'قطع من أبو سليم',copy:'أبو سليم · قطع لسيارتك الكورية',cta:'شوف قطع المتجر',image:'offers/offer-2.webp',merchant:'saleem'},
  {title:'ضو جديد.<br>نظرة أوضح.',plain:'مصابيح من النشامى لقطع الكوري',copy:'النشامى لقطع الكوري · عمّان',cta:'استكشف المصابيح',image:'offers/offer-3.webp',merchant:'nash'}
];
let homeAdIndex = 0;
function advertisingBanner(){return `<section class="home-ads" aria-label="بانرات إعلانية" aria-roledescription="عارض شرائح"><div class="ad-stage">${HOME_ADS.map((ad,i)=>`<article class="ad-slide ad-slide-${i}" data-ad-slide="${i}" role="group" aria-roledescription="شريحة" aria-label="${i+1} من ${HOME_ADS.length}" ${i!==homeAdIndex?'hidden':''}><button class="ad-link" data-action="ad-open" data-id="${i}" aria-label="إعلان: ${ad.plain} — ${ad.cta}"><div class="ad-copy"><span class="ad-badge">إعلان</span><h2>${ad.title}</h2><p>${ad.copy}</p><span class="ad-cta">${ad.cta} ${ic('chev',14)}</span></div><div class="ad-art"><img src="assets/${ad.image}" alt="" ${i?'loading="lazy"':'fetchpriority="high"'}></div></button></article>`).join('')}</div><div class="ad-controls"><div class="ad-dots" role="group" aria-label="اختر إعلانًا">${HOME_ADS.map((ad,i)=>`<button data-action="ad-dot" data-id="${i}" aria-label="الإعلان ${i+1}: ${ad.plain}" ${i===homeAdIndex?'aria-current="true"':''}><span></span></button>`).join('')}</div><span id="ad-position" class="ad-position" aria-live="polite">${homeAdIndex+1} / ${HOME_ADS.length}</span></div></section>`;}
// Administration-approved supplier campaigns for the merchant home. These are illustrative placements for the UI review;
// a production campaign would be published by administration after the supplier's request is reviewed.
const MERCHANT_ADS = [
  {title:'زيوتك جاهزة.<br>بسعر الجملة.',plain:'زيوت بالجملة من مورد معتمد',copy:'مورد الأمانة للجملة · زيوت وفلاتر للمتاجر',cta:'تصفح قطع الموردين',image:'parts/oil-a.webp',supplier:'amana-wholesale'},
  {title:'فرامل لمتجرك.<br>وتوريد أوضح.',plain:'فرامل بالجملة للمتاجر',copy:'الريّان لتوزيع قطع الكوري · فرامل وتعليق',cta:'استكشف قطع الموردين',image:'offers/offer-1.webp',supplier:'rayyan'},
  {title:'بطاريات هايبرد.<br>للطلب بالجملة.',plain:'بطاريات هايبرد للتجار',copy:'هايبرد بلس للتوريد · بطاريات ومستلزمات',cta:'شوف سوق الموردين',image:'featured-hybrid-battery.webp',supplier:'hybrid-plus'}
];
let merchantAdIndex = 0;
function merchantAdvertisingBanner(){return `<section class="home-ads merchant-home-ads" aria-label="إعلانات الموردين المعتمدة من الإدارة" aria-roledescription="عارض شرائح"><div class="ad-stage">${MERCHANT_ADS.map((ad,i)=>`<article class="ad-slide ad-slide-${i}" data-merchant-ad-slide="${i}" role="group" aria-roledescription="شريحة" aria-label="${i+1} من ${MERCHANT_ADS.length}" ${i!==merchantAdIndex?'hidden':''}><button class="ad-link" data-action="merchant-ad-open" data-id="${i}" aria-label="${ad.plain} — ${ad.cta}"><div class="ad-copy"><span class="ad-badge">إعلان من الإدارة</span><h2>${ad.title}</h2><p>${ad.copy}</p><span class="ad-cta">${ad.cta} ${ic('chev',14)}</span></div><div class="ad-art"><img src="assets/${ad.image}" alt="" ${i?'loading="lazy"':'fetchpriority="high"'}></div></button></article>`).join('')}</div><div class="ad-controls"><div class="ad-dots" role="group" aria-label="اختر إعلان مورد">${MERCHANT_ADS.map((ad,i)=>`<button data-action="merchant-ad-dot" data-id="${i}" aria-label="الإعلان ${i+1}: ${ad.plain}" ${i===merchantAdIndex?'aria-current="true"':''}><span></span></button>`).join('')}</div><span id="merchant-ad-position" class="ad-position" aria-live="polite">${merchantAdIndex+1} / ${MERCHANT_ADS.length}</span></div></section>`;}
let adMotion=[];
function changeHomeAd(index){const prev=homeAdIndex,dir=Math.sign(index-prev)||1;homeAdIndex=(index+HOME_ADS.length)%HOME_ADS.length;adMotion.forEach(end=>end());adMotion=[];const box=document.querySelector('.home-ads:not(.merchant-home-ads)'),slides=[...(box?.querySelectorAll('[data-ad-slide]')||[])];slides.forEach((slide,i)=>slide.hidden=i!==homeAdIndex);if(slides[prev]&&slides[prev]!==slides[homeAdIndex]&&slides[prev].animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)slideAd(slides[prev],slides[homeAdIndex],dir);box?.querySelectorAll('[data-action="ad-dot"]').forEach((dot,i)=>{if(i===homeAdIndex)dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current');});const position=document.querySelector('#ad-position');if(position)position.textContent=`${homeAdIndex+1} / ${HOME_ADS.length}`;if(box?.classList.contains('auto')&&Date.now()>=adPausedUntil)queueAd();}
// RTL: the next advert enters from the left, the way a finger drags it in, while the current one
// slides out to the right underneath; the product art settles a beat later.
function slideAd(old,next,dir){
  const ease='cubic-bezier(.22,.9,.3,1)';
  old.hidden=false;old.classList.add('ad-leaving');
  const anims=[
    old.animate([{transform:'none',opacity:1},{transform:`translateX(${dir*40}%) scale(.94)`,opacity:0}],{duration:380,easing:ease}),
    next.animate([{transform:`translateX(${-dir*42}%)`,opacity:.3},{transform:'none',opacity:1}],{duration:460,easing:ease}),
    next.querySelector('.ad-art')?.animate([{transform:'scale(1.06)'},{transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.9,.3,1.35)'}),
    next.querySelector('.ad-copy')?.animate([{transform:`translateX(${-dir*18}px)`,opacity:0},{transform:'none',opacity:1}],{duration:440,delay:80,easing:ease,fill:'backwards'})
  ].filter(Boolean);
  let done=false;
  const end=()=>{if(done)return;done=true;anims.forEach(a=>a.cancel());old.classList.remove('ad-leaving');old.hidden=old.dataset.adSlide!=homeAdIndex;};
  anims[0].onfinish=end;setTimeout(end,700); // still settles when the browser throttles animation frames
  adMotion.push(end);
}
let merchantAdMotion=[];
function changeMerchantAd(index){const prev=merchantAdIndex,dir=Math.sign(index-prev)||1;merchantAdIndex=(index+MERCHANT_ADS.length)%MERCHANT_ADS.length;merchantAdMotion.forEach(end=>end());merchantAdMotion=[];const box=document.querySelector('.merchant-home-ads'),slides=[...(box?.querySelectorAll('[data-merchant-ad-slide]')||[])];slides.forEach((slide,i)=>slide.hidden=i!==merchantAdIndex);if(slides[prev]&&slides[prev]!==slides[merchantAdIndex]&&slides[prev].animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)slideMerchantAd(slides[prev],slides[merchantAdIndex],dir);box?.querySelectorAll('[data-action="merchant-ad-dot"]').forEach((dot,i)=>{if(i===merchantAdIndex)dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current');});const position=document.querySelector('#merchant-ad-position');if(position)position.textContent=`${merchantAdIndex+1} / ${MERCHANT_ADS.length}`;if(box?.classList.contains('auto')&&Date.now()>=merchantAdPausedUntil)queueMerchantAd();}
function slideMerchantAd(old,next,dir){const ease='cubic-bezier(.22,.9,.3,1)';old.hidden=false;old.classList.add('ad-leaving');const anims=[old.animate([{transform:'none',opacity:1},{transform:`translateX(${dir*40}%) scale(.94)`,opacity:0}],{duration:380,easing:ease}),next.animate([{transform:`translateX(${-dir*42}%)`,opacity:.3},{transform:'none',opacity:1}],{duration:460,easing:ease}),next.querySelector('.ad-art')?.animate([{transform:'scale(1.06)'},{transform:'none'}],{duration:620,easing:ease}),next.querySelector('.ad-copy')?.animate([{transform:`translateX(${-dir*18}px)`,opacity:0},{transform:'none',opacity:1}],{duration:440,delay:80,easing:ease,fill:'backwards'})].filter(Boolean);let done=false;const end=()=>{if(done)return;done=true;anims.forEach(a=>a.cancel());old.classList.remove('ad-leaving');old.hidden=old.dataset.merchantAdSlide!=merchantAdIndex;};anims[0].onfinish=end;setTimeout(end,700);merchantAdMotion.push(end);}
let merchantAdTimer=null,merchantAdPausedUntil=0;
function queueMerchantAd(ms=5000){clearTimeout(merchantAdTimer);merchantAdTimer=setTimeout(tickMerchantAd,ms);}
function tickMerchantAd(){const box=document.querySelector('.merchant-home-ads');if(!box)return clearTimeout(merchantAdTimer);const r=box.getBoundingClientRect();if(document.hidden||Date.now()<merchantAdPausedUntil||r.bottom<0||r.top>innerHeight)return queueMerchantAd(1000);box.classList.remove('paused');changeMerchantAd(merchantAdIndex+1);}
function startMerchantAdAutoplay(){const box=document.querySelector('.merchant-home-ads');if(!box)return clearTimeout(merchantAdTimer);box.classList.add('auto');if(!box.dataset.adBound){const hold=()=>{merchantAdPausedUntil=Date.now()+8000;box.classList.add('paused');queueMerchantAd(8000);};box.addEventListener('pointerdown',hold);box.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))hold();});box.dataset.adBound='true';}queueMerchantAd();}
// Trust strip (ORD-3, DLV-3): when it first scrolls into view, the route line draws between the three
// promises and each icon moves once in its own way. With reduced motion it simply shows.
// A plain position check on scroll (not IntersectionObserver) so the strip never stays hidden while on screen.
let trustShown=false; // once per visit: repaints (adding to the cart) do not replay it
function revealTrust(){
  const strip=$('.trust'),sc=$('#screen');if(!strip||trustShown||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const show=()=>{const r=strip.getBoundingClientRect(),dock=$('#dock')?.getBoundingClientRect(),limit=dock&&dock.top>0?dock.top:innerHeight;if(r.top+r.height*.6<limit&&r.bottom>0){trustShown=true;strip.classList.add('in');sc?.removeEventListener('scroll',show);}};
  strip.classList.add('armed');
  sc?.addEventListener('scroll',show,{passive:true});
  setTimeout(show,250);
}
// Services (SVC-1/3/4/5/7): a hi-vis roadside card in the safety-vest colour, barrier stripes on top and a road
// at its foot; the service types are dark tiles, then providers in the chosen governorate with a WhatsApp button.
// Services are adverts only: contact, no booking or payment (SVC-1/5). No distance is claimed (SVC-4, SRCH-11).
const ROAD_TYPES=['tow','tires','battery','electric'].map(id=>{
  const {short,icon,label}=serviceDirectory.types.find(item=>item.id===id);
  return [id==='battery'?'بطارية':short,icon,label];
});
function roadsideCard(){return `<div class="hivis"><div class="hivis-head"><span class="hivis-eyebrow">${ic('truck',15)}خدمات الطريق والسيارة</span><h2>وقفت؟ <em>إلها حل.</em></h2><p>ونش، بنشر، أو تشغيل بطارية. تواصل مباشرة مع صاحب الخدمة.</p></div><div class="hivis-types">${ROAD_TYPES.map(([n,i,type])=>`<button data-action="service-type" data-value="${type}"><span class="hivis-ico">${serviceIcon(i,22)}</span><b>${n}</b><small>${type}</small></button>`).join('')}</div><div class="hivis-more"><span>وكمان كراج، تكييف، غسيل ومفاتيح…</span><button data-action="services">كل الخدمات${ic('chev',14)}</button></div><div class="hivis-road" aria-hidden="true"><i class="hivis-truck">${TOW_SVG}</i></div></div>`;}
// Nearby providers as a route (owner: the list still looked classic and off-brand). The road at the foot of the
// roadside card carries on downward as the brand's dashed "connection" line; each provider is a stop on it with its
// service icon in a signal circle, then its type, name, area, short description, WhatsApp and details (SVC-3/5).
function nearbyProviders(near){return `<div class="nearby route-panel"><div class="nearby-head"><h3 class="nearby-title">${ic('pin',16)}بالقرب منك في <b>${S.gov}</b></h3><button class="nearby-change" data-action="location">غيّر المحافظة</button></div>${near.length?`<ol class="route">${near.map(s=>`<li class="stop"><span class="stop-pin" aria-hidden="true">${serviceIcon(s.icon,20)}</span><div class="stop-body"><button class="svc-main" data-action="service" data-id="${s.id}" aria-label="${s.name}، ${s.type}، ${s.area}"><span class="svc-type">${s.type}</span><b>${s.name}</b><span class="svc-area">${ic('pin',13)}${s.area}، ${s.gov}</span><span class="svc-info">${s.info}</span></button><div class="svc-actions"><button class="svc-wa" data-action="whatsapp" data-id="${s.id}" aria-label="تواصل مع ${s.name} عبر واتساب">${WHATSAPP_ICON}راسله على واتساب</button><button class="svc-more" data-action="service" data-id="${s.id}" aria-label="تفاصيل ${s.name}">التفاصيل${ic('chev',14)}</button></div></div></li>`).join('')}</ol>`:'<p class="route-empty">لا خدمات معروضة في المحافظة المختارة. جرّب تغيير المحافظة.</p>'}</div>`;}
let routeShown=false;
function revealRoute(){
  const panel=$('.route-panel'),sc=$('#screen');if(!panel||routeShown||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const show=()=>{const r=panel.getBoundingClientRect(),dock=$('#dock')?.getBoundingClientRect(),limit=dock&&dock.top>0?dock.top:innerHeight;if(r.top+140<limit&&r.bottom>0){routeShown=true;panel.classList.add('in');sc?.removeEventListener('scroll',show);}};
  panel.classList.add('armed');
  sc?.addEventListener('scroll',show,{passive:true});
  setTimeout(show,250);
}
// The road comes alive once when the card reaches the eye: the lane marks run and the tow truck pulls in.
let roadShown=false;
function revealRoad(){
  const card=$('.hivis'),sc=$('#screen');if(!card||roadShown||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const show=()=>{const r=card.getBoundingClientRect(),dock=$('#dock')?.getBoundingClientRect(),limit=dock&&dock.top>0?dock.top:innerHeight;if(r.bottom-20<limit&&r.bottom>0){roadShown=true;card.classList.add('in');sc?.removeEventListener('scroll',show);}};
  card.classList.add('armed');
  sc?.addEventListener('scroll',show,{passive:true});
  setTimeout(show,250);
}

// Page end (brief item 8: a light identity ending): two route lines meet at the mark — every part has its
// connection — then the line itself. It draws once when it comes into view, above the fixed navigation.
function platformAdSupportNotice(role='merchant'){
  const audience=role==='supplier'?'للتجّار':'للزبائن';
  return `<aside class="platform-ad-note" aria-label="إضافة بانر إعلاني"><span class="platform-ad-note__mark">${ic('tag',20)}</span><div class="platform-ad-note__copy"><span class="platform-ad-note__kicker">إعلانات المنصة</span><b>بدك تضيف بانر إعلاني؟</b><p>تواصل مع دعم المنصة حتى نراجع إعلانك وننشره ${audience} المناسبين.</p></div></aside>`;
}
function homeSign(){return `<footer class="home-sign"><div class="sign-route" aria-hidden="true"><i></i><span class="sign-mark">${mark(34)}</span><i></i></div><p class="sign-line">كل قطعة. <em>إلها وصلة.</em></p><span class="sign-word">SPARY / THE CONNECTION</span></footer>`;}
let signShown=false;
function revealSign(){
  const sign=$('.home-sign'),sc=$('#screen');if(!sign||signShown||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const show=()=>{const r=sign.getBoundingClientRect(),dock=$('#dock')?.getBoundingClientRect(),limit=dock&&dock.top>0?dock.top:innerHeight;if(r.top+70<limit&&r.bottom>0){signShown=true;sign.classList.add('in');sc?.removeEventListener('scroll',show);}};
  sign.classList.add('armed');
  sc?.addEventListener('scroll',show,{passive:true});
  setTimeout(show,250);
}

// Navigation: the Spary disc is a wheel. It spins once on the first visit and again whenever it is tapped.
let navSpun=false;
function spinHomeDisc(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;setTimeout(()=>{const d=$('.nav-home .home-disc');if(!d)return;d.classList.remove('spin');void d.offsetWidth;d.classList.add('spin');},60);}
document.addEventListener('click',e=>{if(e.target.closest('.nav-home'))spinHomeDisc();});

// Round of 2026-10-31 (owner's list): category bento, featured stores, tow truck, offer quantity and share,
// advert autoplay, and the services page in the brand.
const pieces=n=>n===1?'قطعة واحدة':n===2?'قطعتين':n<=10?`${n} قطع`:`${n} قطعة`;
const SHARE_ICON='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>';
function shareOffer(id){return shareListing(id,true);}
function shareProduct(id){return shareListing(id,false);}
async function shareListing(id,offer){
  const item=retailCatalog.find(id);
  if(!item || !Object.hasOwn(TR,item.tr) || (offer && (!item.offer || isExpiredOffer(item)))){
    return toast(offer?'العرض غير متاح للمشاركة.':'القطعة غير متاحة للمشاركة.');
  }
  const name=nm(item.n).name;
  const title=(offer?'عرض ':'')+name+' على Spary';
  const amount=price(lp(item))+' د.أ'+(offer?' بدل '+price(item.price)+' د.أ، '+offerValidity(item.offer):'');
  const text=[title,TR[item.tr].name,item.oem?'OEM '+item.oem:'',amount].filter(Boolean).join('\n');
  const data={title,text};
  if(['https:','http:'].includes(location.protocol)){
    // Build from the public preview directory only. Never carry role, search or account parameters.
    const page=new URL('./index.html',location.href);
    page.username=page.password='';
    page.search=new URLSearchParams({screen:'detail',frame:'1',item:id,store:item.tr}).toString();
    if (item.offer?.example) page.searchParams.set('scenario','active');
    data.url=page.href;
  }else{
    data.text+='\nفي معاينة Spary، ابحث في «كل القطع» عن SPARY-'+id;
  }
  if(navigator.share){
    try { await navigator.share(data); return; }
    catch(error){ if(error.name==='AbortError') return; }
  }
  const message=[data.text,data.url].filter(Boolean).join('\n');
  try{
    await navigator.clipboard.writeText(message);
    toast(data.url?'نسخنا التفاصيل والرابط.':'نسخنا التفاصيل ورمز البحث في المعاينة.');
  }catch{
    sheet('مشاركة '+(offer?'العرض':'القطعة'),`<p>تعذّر النسخ التلقائي. حدّد النص لنسخه.</p>
      <textarea aria-label="نص المشاركة" dir="auto" rows="7" style="width:100%;font:inherit;resize:none;line-height:1.6;padding:10px;border-radius:12px" readonly></textarea>
      <button class="secondary" type="button" data-action="product" data-id="${id}">${S.page==='detail'?'العودة للتفاصيل':'فتح التفاصيل'}</button>`);
    const box=document.querySelector('#sheet-body textarea');
    box.value=message;
    box.focus();
    box.select();
    box.nextElementSibling.addEventListener('click',event=>{
      if(S.page==='detail' && S.item===id)event.stopPropagation();
      closeSheet();
    },{once:true});
  }
}

// A side-view tow truck for the road under the roadside card: signal body, amber beacon, hook and spinning wheels.
const TOW_SVG='<svg class="tow" viewBox="0 0 80 44" aria-hidden="true"><path class="tow-boom" d="M17 21 7 8"/><path class="tow-hook" d="M7 8v6.5a2.6 2.6 0 1 1-2.6-2.6"/><rect class="tow-body" x="10" y="20" width="36" height="9" rx="2.5"/><path class="tow-body" d="M46 29V15a3 3 0 0 1 3-3h10.5a4 4 0 0 1 3.5 2.1l5.7 10.2a3 3 0 0 1 .3 1.4V29z"/><path class="tow-win" d="M51 15h8.6l4.7 8.4H51z"/><rect class="tow-beacon" x="51" y="8.5" width="9" height="3.2" rx="1.6"/><rect class="tow-chassis" x="8" y="28" width="64" height="4" rx="2"/><g class="tow-wheel"><circle cx="21" cy="34" r="7"/><path d="M21 28.6v10.8M15.6 34h10.8"/><circle class="tow-hub" cx="21" cy="34" r="2.2"/></g><g class="tow-wheel"><circle cx="60" cy="34" r="7"/><path d="M60 28.6v10.8M54.6 34h10.8"/><circle class="tow-hub" cx="60" cy="34" r="2.2"/></g></svg>';
// Reuse the road illustration in compact service contexts instead of drawing a second truck icon.
const towIcon=(size=22)=>{const width=size+9;return TOW_SVG.replace('class="tow"',`class="tow tow-icon" style="width:${width}px;height:${Math.round(width*44/80)}px"`);};
const serviceIcon=(name,size=20)=>name==='tow'?towIcon(size):ic(name,size);

// Shop by category: a bento of part families. Brakes, lights and suspension lead with product cut-outs; the other six
// are real photographs (Unsplash licence, ids in HOME-HANDOFF) in one grade, as a zig-zag of wide and square tiles.
// On each photo a marker loop circles the part, the way a mechanic marks it, and draws itself when the grid is seen.
// Choosing one asks only for the make and the model, then opens that family's parts.
const CATS=[
  {id:'oils',name:'الزيوت',part:'engine_oil',parts:['engine_oil'],shot:'oils',big:true,any:true,ring:[.25,.6,.4,.72],dims:[240,166]},
  {id:'accessories',name:'الإكسسوارات',part:'dashcam',parts:['dashcam','seat_cover'],shot:'accessories',tall:true,any:true,ring:[.52,.62,.78,.36],dims:[115,166]},
  {id:'brakes',name:'الفرامل',part:'pads_f',parts:['pads_f','pads_r'],art:'assets/hero-pads.webp'},
  {id:'lights',name:'الإضاءة',part:'headlight',parts:['headlight'],art:'assets/hero-headlight.webp'},
  {id:'suspension',name:'التعليق',part:'shock',parts:['shock'],art:'assets/hero-shock.webp'},
  {id:'exhaust',name:'العادم',part:'exhaust',parts:['exhaust'],shot:'exhaust',wide:true,ring:[.47,.6,.6,.84]},
  {id:'body',name:'الهيكل والمرايا',part:'mirror',parts:['mirror','bumper'],shot:'body',ring:[.54,.3,.66,.46]},
  {id:'filters',name:'الفلاتر',part:'filter',parts:['filter'],shot:'filters',ring:[.42,.47,.84,.84]},
  {id:'cooling',name:'التبريد',part:'radiator',parts:['radiator'],shot:'cooling',wide:true,ring:[.27,.38,.32,.66]},
  {id:'ac',name:'التكييف',part:'compressor',parts:['compressor'],shot:'ac',wide:true,ring:[.5,.52,.46,.84]},
  {id:'electric',name:'الكهرباء',part:'alt',parts:['alt','hybatt'],shot:'electric',ring:[.38,.44,.6,.62]}
];
const catImg=c=>c.shot?`assets/cats/${c.shot}.webp`:c.art;
// A hand-drawn loop that overshoots its start, like a marker pen. It is redrawn for each ring's proportions (an affine
// stretch of its points) so the line keeps one weight instead of being squashed with the box.
const ringPath=a=>{const x=n=>+(n*a).toFixed(1);return `M${x(70)} 6C${x(40)} 0 ${x(6)} 14 ${x(4)} 46s${x(30)} 52 ${x(56)} 49 ${x(39)}-29 ${x(36)}-55S${x(72)} 4 ${x(48)} 8`;};
const catRing=([x,y,w,h],wide,dims)=>{const [bw,bh]=dims||[wide?240:115,104],a=w*bw/(h*bh);return `<svg class="cat-ring" viewBox="0 0 ${+(100*a).toFixed(1)} 100" style="left:${(x-w/2)*100}%;top:${(y-h/2)*100}%;width:${w*100}%;height:${h*100}%;--sw:${(220/(h*(dims?dims[1]:104))).toFixed(2)}" aria-hidden="true"><path d="${ringPath(a)}" pathLength="100"/></svg>`;};
// No tile is recommended by default (review 2026-10-31: the big bright brakes tile with «ابدأ من هون» read as advice
// for everyone). The big tile keeps the composition in the same dark as the others; the light goes to the category
// the customer opened last.
const lastCat=()=>{if(S.lastCat)return S.lastCat;try{return localStorage.getItem('spary-lastcat');}catch{return null;}};
function categoryTile(c,i,full=false){const last=lastCat(),classes=full?`cat category-tile${c.art?' cat-art':''}${c.shot?' cat-pic':''}${c.any?' cat-hero':''}`:`cat${c.big?' cat-big':''}${c.id===last?' cat-last':''}${c.art?' cat-art':''}${c.shot?' cat-pic':''}${c.wide?' cat-wide':''}${c.tall?' cat-tall':''}${c.any?' cat-hero':''}`;return `<button class="${classes}" data-action="cat-pick" data-value="${c.id}" style="--i:${i}">${c.art?`<img class="cat-photo" src="${c.art}" alt="" loading="lazy">`:`<img class="cat-shot" src="${catImg(c)}" alt="" loading="lazy">${c.ring?catRing(c.ring,c.wide,c.dims):''}`}<b>${c.name}</b>${!full&&c.id===last?`<small class="cat-tag">${ic('clock',11)}آخر اختيارك</small>`:''}</button>`;}
function shopByCategory(){return `<section class="section cats" aria-labelledby="cats-title"><div class="cats-head"><span class="cats-kicker">${ic('search',14)}تسوّق حسب الفئة</span><h2 id="cats-title">شو بدّك <em>تصلّح؟</em></h2><p>اختار الفئة، وبعدين صانع سيارتك وموديلها.</p></div><div class="cats-grid">${CATS.map((c,i)=>categoryTile(c,i)).join('')}</div><button class="secondary cats-all" type="button" aria-label="عرض كل الفئات" data-action="categories">عرض كل الفئات${ic('chev',15)}</button></section>`;}
function categoryDirectory(){return `<div class="page-body categories-page-body"><div class="categories-grid">${CATS.map((c,i)=>categoryTile(c,i,true)).join('')}</div></div>`;}
// Plays a section's entrance once per visit when it reaches the eye above the navigation (same check as the trust strip).
const revealed=new Set();
function revealOnce(sel,depth){
  const el=$(sel),sc=$('#screen');if(!el||revealed.has(sel)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const show=()=>{const r=el.getBoundingClientRect(),dock=$('#dock')?.getBoundingClientRect(),limit=dock&&dock.top>0?dock.top:innerHeight;if(r.top+depth<limit&&r.bottom>0){revealed.add(sel);el.classList.add('in');sc?.removeEventListener('scroll',show);}};
  el.classList.add('armed');
  sc?.addEventListener('scroll',show,{passive:true});
  setTimeout(show,250);
}
let catFlow=null;
function openCategory(id){S.lastCat=id;try{localStorage.setItem('spary-lastcat',id);}catch{}const c=CATS.find(x=>x.id===id),car=S.logged&&myCar();if(c.any){search({category:c.id});return;}if(car){search({category:c.id,mk:car.mk,md:car.md,year:car.yr});return;}catFlow=c;openCarPicker('make');}

// Featured stores (owner: the striped-awning cards looked silly): each store is a cover photograph of a parts shop,
// then a round seal on the edge of the cover, the store's initial ringed by turning type, sitting on the brand's dashed
// route line. Below it the name, the area, the rating and parts count as two figures, and «زور المحل».
// The covers are illustrative stock photographs (Unsplash licence); in the app each store brings its own.
// Who appears: the merchants subscribed to the featured plan (owner 2026-10-31: «هنن التجار المشتركين بباقة مميزة»).
// Featured stores, third version (review 2026-10-31: the cards were large for what they said, «محلات مختارة» and the
// seal read as an endorsement). The stores are the featured-plan subscribers, said so under the rail; each card is the
// store's own photo with its name, area and rating on it, then its free-delivery offer (DLV-11) as the useful part:
// the threshold, «100 فأكثر» including 100, and once the cart holds parts from that store, what is left, on a line
// that fills. Stores with an offer first, lowest threshold first.
const FEATURED_STORES=['nash','saleem','amana','husseini'];
const retailRows=()=>window.SparyShopping?.basket(null) || S.cart.map(id=>({id,qty:1}));
const retailBill=()=>retailDelivery.bill(retailRows());
const storeCartSum=id=>retailBill().groups.find(g=>g.tr===id)?.subtotal || 0;
function deliveryChip(id){
  const {enabled,threshold}=retailDelivery.read(id);
  if (!enabled) return '';
  return `<span class="retail-delivery-chip">${ic('truck',14)}<span>توصيل المتجر مجاني${threshold?' من <bdi dir="ltr">'+price(threshold)+'</bdi> د.أ':''}</span></span>`;
}
function freeDeal(id,cls='fd'){
  const sum=storeCartSum(id);
  const {enabled,threshold,free:done,remaining,progress}=retailDelivery.quote(id,sum);
  if(!enabled)return `<div class="${cls} is-none"><span class="fd-ico">${ic('truck',16)}</span><div class="fd-copy"><b>التوصيل حسب منطقتك</b><small>لا يوجد عرض توصيل مجاني من هذا المتجر.</small></div></div>`;
  const p=done?1:Math.min(.95,progress/100);
  return `<div class="${cls}${done?' is-done':''}" style="--p:${p.toFixed(3)}">
    <span class="fd-ico">${ic(done?'check':'truck',16)}</span>
    <div class="fd-copy"><b>${done?'توصيل هذا المتجر مجاني':'توصيل مجاني من هذا المتجر'}</b>
      <small>${!threshold?'يتحمّل المتجر حصته مهما كانت قيمة الطلب.':done?'بلغت حدّ <bdi dir="ltr">'+price(threshold)+'</bdi> د.أ.':
        sum?'باقي <bdi dir="ltr">'+price(remaining)+'</bdi> د.أ لبلوغ <bdi dir="ltr">'+price(threshold)+'</bdi> د.أ':
        'عند شراء <bdi dir="ltr">'+price(threshold)+'</bdi> د.أ فأكثر'}</small></div>
    <i class="fd-line" aria-hidden="true"><i></i></i></div>`;
}
function featuredStores(){const list=[...FEATURED_STORES].sort((a,b)=>(retailDelivery.read(a).enabled?retailDelivery.read(a).threshold:Infinity)-(retailDelivery.read(b).enabled?retailDelivery.read(b).threshold:Infinity));return `<section class="section stores" aria-labelledby="stores-title"><div class="stores-head"><span class="stores-kicker">${ic('store',14)}متاجر مميّزة</span><h2 id="stores-title">من متجر واحد، <em>وفّر التوصيل</em></h2><p>تسوّق من متاجر مميّزة، وشوف تفاصيل التوصيل والعروض المتاحة عند كل متجر.</p></div><div class="stores-rail ms-rail">${list.map((id,i)=>{const t=TR[id];return `<article class="ms" style="--i:${i}"><span class="ms-cover"><img src="assets/stores/${id}.webp" alt="" loading="lazy"><span class="ms-tag">مميّز</span><span class="ms-id"><b>${t.name}</b><small>${ic('pin',12)}${t.area} · ${ic('star',11)}${t.rating}</small></span></span>${freeDeal(id)}<button class="ms-go" data-action="store" data-value="${id}" aria-label="تسوّق من ${t.name}">تسوّق من المتجر${ic('chev',14)}</button></article>`;}).join('')}</div></section>`;}
function freeTermsSheet(id){
  const {enabled,threshold}=retailDelivery.read(id);
  if(!enabled)return paint(true);
  sheet('توصيل مجاني من '+TR[id].name,`<ul class="fd-terms"><li>${threshold?'يبدأ التوصيل المجاني من <bdi dir="ltr">'+price(threshold)+'</bdi> د.أ.':'يتحمّل المتجر حصّته من التوصيل مهما كانت قيمة القطع.'}</li><li>تُحسب قطع هذا المتجر وحدها بعد الخصم، ولكل متجر حصّته.</li><li>يمكن للمتجر تغيير العرض أو إيقافه للطلبات الجديدة.</li></ul>${freeDeal(id,'fd fd-wide')}`);
}

// Featured parts by family (owner: «نعرض باخر الرئيسية مجموعة قطع مميزة مقسمة حسب التصنيفات»): a parts cabinet like
// the drawers behind a parts-shop counter. Each family is a drawer front with its picture, label and pull; the open
// drawer is pulled down and its tray holds up to four parts. Families with fewer than two parts get no drawer.
// «كل قطع …» opens every part of that family.
// New arrivals (owner 2026-10-31: the featured reason was weak, and outside the offers no ordinary part showed on the
// home): the cabinet now holds what merchants put up last, newest first, offers left to their own stage. It rests on
// CAT-11 (a part shows the moment it is published) and gives every merchant the same chance, paid plan or not.
let shelfCat=null;
// With a saved car the drawers hold only parts matching its make, model and year (review 2026-10-31: a hybrid battery
// for another car is noise); with no car, or nothing new for it, every new part.
let shelfCar=null;
const shelfFits=l=>!shelfCar||(l.mk===shelfCar.mk&&l.md===shelfCar.md&&matchesYear(l,shelfCar.yr));
const shelfItems=c=>retailCatalog.list().filter(l=>c.parts.includes(l.n)&&!l.offer&&shelfFits(l)).sort((a,b)=>a.days-b.days);
const ageAr=d=>d===0?'اليوم':d===1?'مبارح':d===2?'قبل يومين':d<=10?`قبل ${d} أيام`:`قبل ${d} يوم`;
function shelfCard(l,i){const t=TR[l.tr],now=lp(l),added=S.cart.includes(l.id);return `<article class="shelf-card" style="--i:${i}"><button class="shelf-open" data-action="product" data-id="${l.id}" aria-label="${productName(l)}، ${price(now)} دينار، من ${t.name}"><span class="shelf-media"><img src="${photo(l)}" alt="" loading="lazy"><span class="shelf-tag is-new">${ic('clock',11)}${ageAr(l.days)}</span></span><b>${productName(l)}</b><span class="shelf-fit">${productsFitLabel(l.cars)}</span><span class="shelf-price">${price(now)}<i>د.أ</i>${l.offer?`<s>${price(l.price)}</s>`:''}</span><span class="shelf-seller">${ic('store',12)}<span>${t.name}</span></span></button><div class="shelf-cta"><button class="shelf-add ${added?'added':''}" data-action="add" data-id="${l.id}" aria-label="${added?'القطعة في السلة':'أضف '+productName(l)+' للسلة'}">${ic(added?'check':'cart',18)}${added?'في السلة':'أضف للسلة'}</button><button class="shelf-share" data-action="share-product" data-id="${l.id}" aria-label="شارك ${productName(l)}">${SHARE_ICON}</button></div></article>`;}
function shelfTray(c){const items=shelfItems(c);return `<div class="shelf-tray" id="shelf-tray" role="tabpanel" aria-labelledby="drawer-${c.id}"><div class="shelf-grid">${items.slice(0,4).map(shelfCard).join('')}</div><button class="shelf-all" data-shelf-all="${c.id}">كل قطع ${c.name}<span>${pieces(items.length)}</span>${ic('chev',15)}</button></div>`;}
function featuredShelf(){
  shelfCar=S.logged&&myCar()||null;if(shelfCar&&!CATS.some(c=>shelfItems(c).length>1))shelfCar=null;
  const cats=CATS.filter(c=>shelfItems(c).length>1).sort((a,b)=>shelfItems(a)[0].days-shelfItems(b)[0].days);if(!cats.length)return '';
  const open=cats.find(c=>c.id===shelfCat)||cats[0];shelfCat=open.id;
  return `<section class="section shelf" aria-labelledby="shelf-title"><span class="shelf-watermark" aria-hidden="true">${ic('sparkle',190)}</span><div class="shelf-head"><span class="shelf-kicker">${ic('clock',14)}وصل جديد</span><h2 id="shelf-title">${shelfCar?'جديد <em>لسيارتك</em>':'نزل <em>جديد</em> عالرفوف'}</h2><p>${shelfCar?`آخر القطع المطابقة لبيانات ${myCarName(shelfCar)}، الأحدث أول.`:'آخر القطع اللي نزّلها التجار، الأحدث أول.'}</p></div><div class="shelf-drawers" role="tablist" aria-label="فئات القطع">${cats.map((c,i)=>`<button class="drawer" role="tab" id="drawer-${c.id}" data-shelf="${c.id}" aria-selected="${c===open}" aria-controls="shelf-tray" style="--i:${i}"><span class="drawer-thumb${c.shot?' is-photo':''}"><img src="${catImg(c)}" alt="" loading="lazy"></span><b>${c.name}</b><small>${pieces(shelfItems(c).length)}</small><i class="drawer-pull" aria-hidden="true"></i></button>`).join('')}</div>${shelfTray(open)}</section>`;
}
document.addEventListener('click',e=>{
  const all=e.target.closest('[data-shelf-all]');if(all){search({category:all.dataset.shelfAll,...(shelfCar?{mk:shelfCar.mk,md:shelfCar.md,year:shelfCar.yr}:{})});return;}
  const d=e.target.closest('[data-shelf]');if(!d||d.dataset.shelf===shelfCat)return;
  shelfCat=d.dataset.shelf;
  document.querySelectorAll('.drawer').forEach(b=>b.setAttribute('aria-selected',b===d));
  const tray=$('#shelf-tray');if(!tray)return;
  tray.outerHTML=shelfTray(CATS.find(c=>c.id===shelfCat));
  $('#shelf-tray').classList.add('pulled');
  d.scrollIntoView({block:'nearest',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
});


// Advert autoplay (owner request, «لساتو مش autoplay»): a new advert 5 seconds after the last change, always, while
// the slider is on screen; the current dot fills as the time runs. Every change, by hand or by the timer, restarts the
// count so the dot and the swap stay together. A touch or keyboard focus holds it for 8 seconds; the mouse resting on
// it does not (in the desktop preview that kept it still). With reduced motion it still advances, without the slide.
let adTimer=null,adPausedUntil=0;
function queueAd(ms=5000){clearTimeout(adTimer);adTimer=setTimeout(tickAd,ms);}
function tickAd(){
  const b=$('.home-ads:not(.merchant-home-ads)');if(!b)return clearTimeout(adTimer);
  const r=b.getBoundingClientRect();
  if(document.hidden||Date.now()<adPausedUntil||r.bottom<0||r.top>innerHeight)return queueAd(1000);
  b.classList.remove('paused');changeHomeAd(homeAdIndex+1);
}
function startAdAutoplay(){
  const box=$('.home-ads:not(.merchant-home-ads)');if(!box)return clearTimeout(adTimer);
  box.classList.add('auto');
  const hold=()=>{adPausedUntil=Date.now()+8000;box.classList.add('paused');queueAd(8000);};
  box.addEventListener('pointerdown',hold);
  box.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))hold();});
  queueAd();
}

// Every make (owner: «خلي الصانع بيحوي كل انواع السيارات»): with this many makes the make step becomes the same
// browser as the models: search in Arabic or Latin, the most requested makes as logo tiles, a letter strip, and every
// make in letter groups, each with its logo. A make without a published logo shows its Latin initials in the circle.

function makeBrowser(){
  const first=n=>n[0].replace(/[أإآ]/,'ا');
  const groups={};[...MAKES].sort((a,b)=>a.name.localeCompare(b.name,'ar')).forEach(m=>{(groups[first(m.name)]=groups[first(m.name)]||[]).push(m);});
  const letters=Object.keys(groups);
  const item=m=>`<button type="button" class="model-item make-item" data-action="car-choose" data-step="make" data-value="${m.id}" data-search="${esc(carCatalogTerm(m))}" aria-pressed="${S.mk===m.id}">${makeMark(m,'make-mark')}<span>${m.name}</span>${S.mk===m.id?ic('check',14):''}</button>`;
  return `<div class="model-browser"><label class="model-search">${ic('search',18)}<input id="model-q" type="search" placeholder="ابحث: مرسيدس، BMW…" autocomplete="off" aria-label="ابحث عن صانع السيارة"></label><div class="model-pop"><span class="model-label">الأكثر طلبًا</span><div class="pick-grid pick-make">${MAKES.filter(m=>m.pop).map((m,i)=>`<button type="button" class="pick-option" style="--i:${i}" data-action="car-choose" data-step="make" data-value="${m.id}" aria-pressed="${S.mk===m.id}">${makeMark(m)}<b>${m.name}</b>${S.mk===m.id?`<span class="pick-tick" aria-hidden="true">${ic('check',12)}</span>`:''}</button>`).join('')}</div></div><nav class="model-letters" aria-label="انتقل لحرف">${letters.map(l=>`<button type="button" data-letter="${l}">${l}</button>`).join('')}</nav><div class="model-all"><span class="model-label">كل الصانعين · ${MAKES.length}</span>${letters.map(l=>`<section class="model-group" data-group="${l}"><h4>${l}</h4><div class="model-list">${groups[l].map(item).join('')}</div></section>`).join('')}<p class="model-none" hidden>ما لقينا صانع بهالاسم. جرّب اسمه بالإنجليزي.</p></div></div>`;
}

// Many models (owner: «افرض موديلات السيارة 66 موديل»): when a make has more than twelve models the model step
// becomes a browser: a search field that understands Arabic and Latin names, the most requested models as large
// cards, a letter strip to jump, and every model in letter groups with sticky headings.
function modelBrowser(mk){
  const first=n=>n[0].replace(/[أإآ]/,'ا');
  const groups={};[...mk.models].sort((a,b)=>a.name.localeCompare(b.name,'ar')).forEach(m=>{(groups[first(m.name)]=groups[first(m.name)]||[]).push(m);});
  const letters=Object.keys(groups),tick=m=>S.md===m.id?`<span class="pick-tick" aria-hidden="true">${ic('check',12)}</span>`:'';
  const item=m=>`<button type="button" class="model-item" data-action="car-choose" data-step="model" data-value="${m.id}" data-search="${esc(carCatalogTerm(m))}" aria-pressed="${S.md===m.id}">${m.name}${S.md===m.id?ic('check',14):''}</button>`;
  return `<div class="model-browser"><label class="model-search">${ic('search',18)}<input id="model-q" type="search" placeholder="ابحث: كورولا، Hilux…" autocomplete="off" aria-label="ابحث عن موديل ${mk.name}"></label><div class="model-pop"><span class="model-label">الأكثر طلبًا</span><div class="pick-grid pick-model">${mk.models.filter(m=>m.pop).map((m,i)=>`<button type="button" class="pick-option" style="--i:${i}" data-action="car-choose" data-step="model" data-value="${m.id}" aria-pressed="${S.md===m.id}"><small>${mk.name}</small><b>${m.name}</b>${tick(m)}</button>`).join('')}</div></div><nav class="model-letters" aria-label="انتقل لحرف">${letters.map(l=>`<button type="button" data-letter="${l}">${l}</button>`).join('')}</nav><div class="model-all"><span class="model-label">كل الموديلات · ${mk.models.length}</span>${letters.map(l=>`<section class="model-group" data-group="${l}"><h4>${l}</h4><div class="model-list">${groups[l].map(item).join('')}</div></section>`).join('')}<p class="model-none" hidden>ما لقينا موديل بهالاسم. جرّب اسمه بالإنجليزي.</p></div></div>`;
}
document.addEventListener('input',e=>{
  if(e.target.id!=='model-q')return;
  const q=norm(e.target.value.trim()),box=e.target.closest('.model-browser');let any=false;
  box.querySelectorAll('.model-item').forEach(b=>{const hit=!q||b.dataset.search.includes(q);b.hidden=!hit;any=any||hit;});
  box.querySelectorAll('.model-group').forEach(g=>{g.hidden=!g.querySelector('.model-item:not([hidden])');});
  box.querySelector('.model-pop').hidden=!!q;box.querySelector('.model-letters').hidden=!!q;box.querySelector('.model-none').hidden=any;
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-letter]');if(!b)return;const g=document.querySelector(`[data-group="${b.dataset.letter}"]`);if(g)g.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});

// My car (owner: the customer can add his car). Kept on this device for the preview; the search card gets a one-tap
// «قطع سيارتي», the home page a section of parts that fit it, and categories go straight to it.
let carMode=null;
const carPersona=()=>!S.logged?'guest':role==='guest'?'customer':role;
const myCar=()=>carPreference.read(carPersona());
const myCarName=c=>[makeOf(c.mk)?.name,modelOf(c.mk,c.md)?.name,c.yr].filter(Boolean).join(' ');
const makeLogo=(mk,cls='mycar-logo')=>makeMark(makeOf(mk)||{id:mk},cls);
function openMyCar(){
  if(!carPreference.allowed(carPersona()))return;
  const saved=myCar();
  S.mk=saved?.mk||'';S.md=saved?.md||'';S.yr=saved?.yr||'';
  carMode='save';catFlow=null;openCarPicker('make');
}
function saveMyCar(){
  const c={mk:S.mk,md:S.md,yr:S.yr};
  if(!carPreference.save(carPersona(),c))return toast('تعذّر حفظ السيارة.');
  savedFromDetail=S.page==='detail'?{id:S.item,owner:role,car:c}:null;
  carMode=null;closeSheet();paint(true);toast(`حفظنا سيارتك: ${myCarName(c)}`);
}
function searchMyCar(){const c=myCar();if(c)search({mk:c.mk,md:c.md,year:c.yr});}
// Customers only (owner: guests see no «add my car»). The search card is the one place to add it; the garage
// section appears once a car is saved.
function myCarChip(){const c=myCar();if(!S.logged)return '';
  if(!c)return `<button class="mycar-chip is-empty" data-action="mycar-add">${ic('car',18)}<span class="mycar-text"><b>أضف سيارتك</b><small>لتسهيل البحث عن القطع</small></span><span class="mycar-plus">${ic('plus',16)}</span></button>`;
  return `<div class="mycar-row"><button class="mycar-chip" data-action="mycar-search" aria-label="قطع سيارتي: ${myCarName(c)}">${makeLogo(c.mk)}<span class="mycar-text"><small>سيارتي${c.cc?` · <bdi dir="ltr">${c.cc} cc</bdi>`:''}</small><b>${myCarName(c)}</b></span><span class="mycar-go">قطعها${ic('chev',14)}</span></button><button class="mycar-edit" data-action="mycar-add" aria-label="غيّر سيارتك">${ic('swap',17)}</button></div>`;}

// A drawn side view of a saloon, in the signal colour, for the garage card.
const CAR_SVG='<svg class="car-art" viewBox="0 0 230 84" aria-hidden="true"><path class="car-speed" d="M4 44h22M10 54h26M2 64h18"/><path class="car-body" d="M30 64c0-11 7-16 19-18l26-4c11-13 27-21 48-21h29c17 0 29 8 41 20l17 4c9 2 14 9 14 19z"/><path class="car-glass" d="M83 42c9-10 22-15 37-15h28c13 0 23 5 31 15z"/><path class="car-line" d="M128 27v15M52 52h22M196 52h10"/><g class="car-wheel"><circle cx="72" cy="64" r="14"/><circle class="car-hub" cx="72" cy="64" r="5"/></g><g class="car-wheel"><circle cx="186" cy="64" r="14"/><circle class="car-hub" cx="186" cy="64" r="5"/></g></svg>';
function fitCard(l){const now=lp(l),added=S.cart.includes(l.id);return `<article class="fit-card"><button class="fit-open" data-action="product" data-id="${l.id}" aria-label="${nm(l.n).name}، ${price(now)} دينار"><span class="fit-media"><img src="${photo(l)}" alt="" loading="lazy"><span class="fit-badge">${ic('check',12)}مطابقة لبيانات سيارتك</span></span><b>${productName(l)}</b><span class="fit-meta">${l.cond==='new'?'جديدة':'مستعملة'} · ${TR[l.tr].name}</span><span class="fit-price">${price(now)}<i>د.أ</i>${l.offer?`<s>${price(l.price)}</s>`:''}</span></button><button class="fit-add ${added?'added':''}" data-action="add" data-id="${l.id}" aria-label="${added?'القطعة في السلة':'أضف '+nm(l.n).name+' للسلة'}">${ic(added?'check':'plus',18)}</button></article>`;}
function myCarSection(){const c=myCar();
  if(!S.logged||!c)return '';
  const fits=retailCatalog.list().filter(l=>l.mk===c.mk&&l.md===c.md&&matchesYear(l,c.yr));
  return `<section class="section mycar-sec" aria-labelledby="mycar-title"><div class="garage">${CAR_SVG}<div class="garage-top">${makeLogo(c.mk,'garage-logo')}<button class="garage-change" data-action="mycar-add">${ic('swap',15)}غيّر</button></div><span class="garage-kicker">${ic('car',14)}سيارتك</span><h2 id="mycar-title">${myCarName(c)}</h2><p>${fits.length?`${fits.length} ${fits.length===1?'قطعة مطابقة':'قطع مطابقة'} لبياناتها هلّق، من تجّار الأردن.`:'ما في قطع معروضة لسيارتك هلّق، بس منعرضها هون أول ما تنزل.'}</p></div>${fits.length?`<div class="fit-rail">${fits.slice(0,8).map(fitCard).join('')}</div><p class="fit-note">${ic('info',14)}المطابقة حسب الصانع والموديل والسنة. راجع مواصفات القطعة قبل الطلب.</p><button class="fit-all" data-action="mycar-search">كل قطع سيارتي${ic('chev',15)}</button>`:''}</section>`;}

// Offers stage (OFR-1/2/3, CAT-2/6): a dark showroom with its own heading, the limited-time line and «كل العروض».
// Each card keeps the approved data only: photo, condition and authenticity as two words, name, car, offer price
// with the old price struck, the saving derived from both, the end date (no countdown), merchant and rating.
// Other pages keep the shared card().
function dealsHead(count){
  const title=count?'عروض <em>سارية</em>':'العروض';
  const label=count && retailCatalog.demo?'أمثلة عروض':'عروض القطع';
  return `<div class="deals-head"><div class="deals-top"><span class="deals-pill">${ic('clock',14)}${label}</span><button class="deals-all" data-action="offers">كل العروض${ic('chev',15)}</button></div><h2 id="deals-title">${title}</h2>${count?'<p>نفس القطعة، بسعر أخف. شوف مدّة كل عرض على البطاقة.</p>':''}</div>`;
}
// The cards glide in once when the stage reaches the eye (same position check as the trust strip).
let dealsShown=false;
function revealDeals(){
  const stage=$('.deals'),sc=$('#screen');if(!stage||dealsShown||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const show=()=>{const r=stage.getBoundingClientRect(),dock=$('#dock')?.getBoundingClientRect(),limit=dock&&dock.top>0?dock.top:innerHeight;if(r.top+160<limit&&r.bottom>0){dealsShown=true;stage.classList.add('in');sc?.removeEventListener('scroll',show);}};
  stage.classList.add('armed');
  sc?.addEventListener('scroll',show,{passive:true});
  setTimeout(show,250);
}
function offerCard(l,i=0){
  const t=TR[l.tr],now=lp(l),added=S.cart.includes(l.id),o=l.offer;
  return `<article class="deal" style="--i:${i}"><button class="deal-open" data-action="product" data-id="${l.id}" aria-label="عرض ${nm(l.n).name} من ${t.name}، بسعر العرض ${price(now)} دينار بدل ${price(l.price)}، ${offerValidity(o)}"><span class="deal-sticker" aria-hidden="true"><b>${o.percent?Number(o.percent)+'%':o.saving.toFixed(3)}</b><small>${o.percent?'خصم':'توفير · د.أ'}</small></span><div class="deal-media"><img src="${photo(l)}" alt="${nm(l.n).name}" loading="lazy"><div class="deal-tags"><span>${l.cond==='new'?'جديدة':'مستعملة'}</span><span>${l.auth==='agency'?'قطعة وكالة':'قطعة تاجر'}</span>${l.special?'<span>شحن خاص</span>':''}</div></div><div class="deal-body"><h3>${productName(l)}</h3><span class="deal-fit">${ic('car',14)}<span>${productsFitLabel(l.cars)}</span></span><div class="deal-price"><div class="now"><small>سعر العرض</small><b>${price(now)}<i>د.أ</i></b></div><div class="was"><small>قبل العرض</small><s>${price(l.price)}</s></div></div><div class="deal-stock"><div class="deal-stock-row"><span class="deal-ends">${ic('clock',13)}العرض ${offerValidity(o)}</span></div></div><div class="deal-shop">${ic('store',13)}<span>${t.name}</span><b>${ic('star',11)}${t.rating}</b></div>${deliveryChip(l.tr)}</div></button><div class="deal-cta"><button class="deal-add ${added?'added':''}" data-action="add" data-id="${l.id}" aria-label="${added?'القطعة في السلة':'أضف '+nm(l.n).name+' للسلة'}">${ic(added?'check':'cart',17)}${added?'في السلة':'أضف للسلة'}</button><button class="deal-share" data-action="share-offer" data-id="${l.id}" aria-label="شارك عرض ${nm(l.n).name}">${SHARE_ICON}</button></div></article>`;
}
// Manual controls avoid interrupting reading. Native horizontal swipes are also
// supported without preventing normal vertical page scrolling.
let bannerStart=null,merchantBannerStart=null;
document.addEventListener('pointerdown',e=>{if(e.target.closest('.merchant-home-ads .ad-stage'))merchantBannerStart={x:e.clientX,y:e.clientY};else if(e.target.closest('.home-ads:not(.merchant-home-ads) .ad-stage'))bannerStart={x:e.clientX,y:e.clientY};});
document.addEventListener('pointerup',e=>{const target=e.target.closest('.ad-stage');if(merchantBannerStart){const dx=e.clientX-merchantBannerStart.x,dy=e.clientY-merchantBannerStart.y;merchantBannerStart=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5&&target?.closest('.merchant-home-ads')){changeMerchantAd(merchantAdIndex+(dx>0?1:-1));window.sparySuppressAdClick=true;setTimeout(()=>window.sparySuppressAdClick=false,250);}return;}if(!bannerStart)return;const dx=e.clientX-bannerStart.x,dy=e.clientY-bannerStart.y;bannerStart=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5&&target?.closest('.home-ads:not(.merchant-home-ads)')){changeHomeAd(homeAdIndex+(dx>0?1:-1));window.sparySuppressAdClick=true;setTimeout(()=>window.sparySuppressAdClick=false,250);}});
document.addEventListener('pointercancel',()=>{bannerStart=null;merchantBannerStart=null;});

function recognizedName(text){
  if (!text.trim()) return '';
  if (S.page === 'home' || S.page === 'products' || S.page === 'offers') {
    const { labels } = customerPartSearch(text);
    return labels.length ? `<span>نبحث عن:</span> ${labels.map(label => `<strong>${esc(label)}</strong>`).join(' ')}` : '';
  }
  const result = parse(text);
  return result.part ? `<span>نبحث عن:</span> <strong>${esc(nm(result.part).name)}</strong>` : '';
}

// «جرّب» chips: the tapped word travels into the field, then fills it and shows what the search understood.
function flyExample(chip,val){
  const input=$('#q'),box=input.closest('.search-input'),row=chip.closest('.examples');
  const fill=()=>{S.q=val;input.value=val;$('#recognized-name').innerHTML=recognizedName(val);input.focus();box.classList.remove('just-filled');void box.offsetWidth;box.classList.add('just-filled');};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!chip.animate)return fill();
  const from=chip.getBoundingClientRect(),to=input.getBoundingClientRect(),base=row.getBoundingClientRect();
  const ghost=chip.cloneNode(true);ghost.removeAttribute('data-action');ghost.className='ex-ghost';ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;
  Object.assign(ghost.style,{left:from.left-base.left+'px',top:from.top-base.top+'px',width:from.width+'px',height:from.height+'px'});
  row.append(ghost);chip.classList.add('ex-sent');
  const dx=to.right-6-from.right,dy=to.top+to.height/2-(from.top+from.height/2);
  let done=false;const finish=()=>{if(done)return;done=true;ghost.remove();chip.classList.remove('ex-sent');fill();};
  ghost.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.6}px,${dy*.7}px) scale(1.06)`,opacity:1,offset:.55},{transform:`translate(${dx}px,${dy}px) scale(.92)`,opacity:0}],{duration:460,easing:'cubic-bezier(.45,0,.2,1)'}).onfinish=finish;
  setTimeout(finish,560); // the field fills even when the browser throttles animation frames
}

// Car picker (SRCH-4): make, model and year are chosen in one bottom sheet, step after step,
// from large options instead of the system list. Changing an earlier step clears the later ones, as before.
const CAR_STEPS=[['make','الصانع'],['model','الموديل'],['year','السنة']];
const CAR_TITLES={make:'اختَر الصانع',model:'اختَر الموديل',year:'اختَر سنة الصنع'};
function carPickerBody(step){
  const mk=makeOf(S.mk),md=modelOf(S.mk,S.md),value={make:mk?.name,model:md?.name,year:S.yr},open={make:true,model:!!S.mk,year:!!S.md};
  const catalog=catFlow||carMode==='category-car',yearOnly=carMode==='category-year';
  const steps=yearOnly?[]:catalog?CAR_STEPS.slice(0,2):CAR_STEPS;
  const shortcut=yearOnly?'<button type="button" class="category-pick-all" data-action="category-all-years">كل السنوات</button>':
    catalog?'<button type="button" class="category-pick-all" data-action="category-all-cars">كل السيارات</button>':'';
  const chain=shortcut+steps.map(([id,label],i)=>{const shown=value[id]&&id!==step;return `<button type="button" class="pick-step ${id===step?'now':shown?'done':''}" data-action="car-pick" data-value="${id}" ${open[id]?'':'disabled'} ${id===step?'aria-current="step"':''}><span>${shown?ic('check',12):i+1}</span>${shown?value[id]:label}</button>`;}).join('<i class="pick-link" aria-hidden="true"></i>');
  const opts=step==='make'?MAKES.map(m=>({v:m.id,t:m.name,logo:m.id,sel:S.mk===m.id})):step==='model'?(mk?.models||[]).map(m=>({v:m.id,t:m.name,sub:mk.name,sel:S.md===m.id})):Array.from({length:19},(_,i)=>2026-i).map(y=>({v:y,t:y,sel:+S.yr===y}));
  if(step==='make'&&MAKES.length>12)return `<div class="car-picker"><nav class="pick-chain" aria-label="خطوات اختيار السيارة">${chain}</nav>${makeBrowser()}</div>`;
  if(step==='model'&&mk&&mk.models.length>12)return `<div class="car-picker"><nav class="pick-chain" aria-label="خطوات اختيار السيارة">${chain}</nav>${modelBrowser(mk)}</div>`;
  return `<div class="car-picker"><nav class="pick-chain" aria-label="خطوات اختيار السيارة">${chain}</nav><div class="pick-grid pick-${step}">${opts.map((o,i)=>`<button type="button" class="pick-option" style="--i:${i}" data-action="car-choose" data-step="${step}" data-value="${o.v}" aria-pressed="${o.sel}">${o.logo?makeMark(makeOf(o.logo)):''}${o.sub?`<small>${o.sub}</small>`:''}<b>${o.t}</b>${o.sel?`<span class="pick-tick" aria-hidden="true">${ic('check',12)}</span>`:''}</button>`).join('')}</div></div>`;
}
function openCarPicker(step){
  const d=$('#sheet'),first=!d.open;
  sheet(carMode==='category-year'?`سنة ${carName(S.mk,S.md)}`:catFlow?`${catFlow.name} · ${CAR_TITLES[step]}`:carMode==='save'?`سيارتي · ${CAR_TITLES[step]}`:CAR_TITLES[step],carPickerBody(step));d.classList.add('car-sheet'); // sheet() clears it for every other sheet
  if(first)d.addEventListener('close',()=>{catFlow=null;carMode=null;if(document.activeElement===document.body)($('#car-form .car-step.now')||$('#car-form .car-go'))?.focus();},{once:true});
  const shortcut=d.querySelector('.category-pick-all');
  if(shortcut)d.scrollTop=0;
  (d.querySelector('.pick-option[aria-pressed=true]')||d.querySelector('.pick-option'))?.focus({preventScroll:!!shortcut});
}
function editCategoryCar(step){
 const current=S.productsFilter==='car'?S.productsVehicle:null;
 S.mk=current?.mk||'';S.md=current?.md||'';S.yr=current?.yr||'';
 carMode=step==='year'?'category-year':'category-car';
 openCarPicker(step);
}
function setCategoryCar(vehicle){
 const category=catFlow;
 catFlow=null;
 carMode=null;
 closeSheet();
 if(category)return search({category:category.id,...vehicle});
 S.productsVehicle=vehicle||{mk:'',md:'',yr:''};
 S.productsFilter=vehicle?'car':'all';
 S.productsSearchTab=vehicle?'car':'name';
 S.productsState='default';
 paint(true);
 revealCatalogResults(true);
}
function chooseCar(step,val){
  if(step==='make'){if(S.mk!==val){S.md='';S.yr='';}S.mk=val;}
  if(step==='model'){if(S.md!==val)S.yr='';S.md=val;}
  if(step==='year')S.yr=val;
  if(S.tab==='car'&&$('#search-panel'))$('#search-panel').innerHTML=searchPanel();
  if(catFlow||carMode==='category-car'){
    if(step==='make')return openCarPicker('model');
    return setCategoryCar({mk:S.mk,md:S.md,yr:''});
  }
  if(carMode==='category-year')return setCategoryCar({mk:S.mk,md:S.md,yr:S.yr});
  if(carMode==='save'){if(step==='year')return saveMyCar();return openCarPicker(step==='make'?'model':'year');}
  const next=step==='make'&&!S.md?'model':step==='model'&&!S.yr?'year':null;
  if(next)return openCarPicker(next);
  if(S.page==='offers'&&S.offerSearchTab==='car')directorySearchSheet('offers',true);
  else if(S.page==='products'&&S.productsSearchTab==='car')directorySearchSheet('products',true);
  else closeSheet();
  $('#car-form .car-go')?.focus();
}

// Search demo (NAM-1/3, SRCH-1/3): once per visit the empty name field types a popular
// name or an OEM number and shows what the search understands, inside the field.
// Decorative only (aria-hidden); it stops on any touch or focus and never runs with reduced motion.
const SEARCH_DEMO=['إشكمان','دينمو','58101-3XA30'];
let searchDemoDone=false;
function demoMeaning(text){const r=parse(text);if(r.part)return nm(r.part).name;const l=r.oem&&L.find(x=>x.oem===r.oem);return l?productName(l):'رقم OEM';}
function startSearchDemo(){
  if(searchDemoDone||S.tab!=='name'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const box=document.querySelector('#name-form .search-input'),input=document.querySelector('#q'),card=box&&box.closest('.unified-search');
  if(!box||!input||input.value)return;
  searchDemoDone=true;
  const layer=document.createElement('span');layer.className='search-demo';layer.setAttribute('aria-hidden','true');
  layer.innerHTML='<span class="demo-typed"></span><span class="demo-caret"></span><span class="demo-meaning"></span>';
  layer.style.left=input.offsetLeft+'px';layer.style.width=input.offsetWidth+'px';
  box.append(layer);box.classList.add('demoing');
  const typed=layer.querySelector('.demo-typed'),meaning=layer.querySelector('.demo-meaning'),timers=[];
  let stopped=false,t=900;
  const events=[[card,'pointerdown'],[card,'keydown'],[input,'focus'],[input,'input']];
  const stop=()=>{if(stopped)return;stopped=true;timers.forEach(clearTimeout);layer.remove();box.classList.remove('demoing');events.forEach(([el,type])=>el.removeEventListener(type,stop));};
  const at=(ms,fn)=>timers.push(setTimeout(()=>{if(!stopped&&layer.isConnected&&document.activeElement!==input)fn();else stop();},ms));
  events.forEach(([el,type])=>el.addEventListener(type,stop));
  SEARCH_DEMO.forEach(word=>{
    const chars=[...word];
    at(t,()=>{typed.dir=/^[0-9A-Z]/.test(word)?'ltr':'rtl';typed.textContent=word;meaning.textContent=demoMeaning(word);if(typed.offsetWidth+meaning.offsetWidth+14>layer.clientWidth)meaning.textContent='رقم OEM';typed.textContent='';});
    chars.forEach((_,i)=>at(t+=80,()=>typed.textContent=chars.slice(0,i+1).join('')));
    at(t+=300,()=>layer.classList.add('understood'));
    at(t+=1800,()=>layer.classList.remove('understood'));
    chars.forEach((_,i)=>at(t+=i?32:320,()=>typed.textContent=chars.slice(0,chars.length-i-1).join('')));
    t+=300;
  });
  at(t,stop);
}

// Review personas live outside the approved phone surface. They describe account
// capabilities; the active mode still decides which workspace is visible.
const ROLES=[
 ['guest','ضيف','user','يتصفّح ويبحث بلا تسجيل'],
 ['customer','زبون','car','سيارته محفوظة، وطلبه بالطريق'],
 ['customer-merchant','زبون عنده متجر','store','يتسوّق لنفسه، ومتجره بكبسة'],
 ['customer-merchant-supplier','زبون عنده متجر ومورد','supply','ثلاث مساحات بحساب واحد'],
 ['customer-supplier','زبون ومورد','supply','تسوّق شخصي ومساحة مورد'],
 ['customer-provider','زبون ومزود خدمة','wrench','تسوّق شخصي وإدارة خدمات']
];
const PERSONA_CAPABILITIES={
 guest:[],customer:['customer'],'customer-merchant':['customer','merchant'],
 'customer-merchant-supplier':['customer','merchant','supplier'],
 'customer-supplier':['customer','supplier'],'customer-provider':['customer','provider']
};
let role='guest';
const personaHas=cap=>(PERSONA_CAPABILITIES[role]||[]).includes(cap);
const reviewModes=()=>window.SparyRoleContext?.modesFor(role)||[];
const reviewMode=()=>S.activeMode||reviewModes()[0]?.id||'guest';
const reviewModeDefinition=mode=>reviewModes().find(item=>item.id===mode)||reviewModes()[0];
const reviewVisualMode=mode=>{
  if(reviewModes().length!==2)return mode;
  if(mode==='customer')return 'shop';
  if(mode==='merchant')return 'store';
  return mode;
};
window.sparyReviewContext=()=>({persona:role,mode:reviewMode(),capabilities:[...(PERSONA_CAPABILITIES[role]||[])]});
function applyReviewMode(mode,quiet=false){
  const definition=reviewModeDefinition(mode);if(!definition)return false;
  S.activeMode=definition.id;S.mode=definition.internal;
  if(!quiet){S.back=[];go('home',{},false);$('#screen').scrollTop=0;}
  return true;
}
function renderRoles(){const box=$('#roles');if(!box)return;box.innerHTML=`<span class="roles-kicker">شخصية المعاينة</span><h2 class="roles-title">راجع التجربة <em>كـ</em></h2><div class="roles-list" role="group" aria-label="راجع التجربة كـ">${ROLES.map(([id,t,i,d])=>`<button type="button" data-role="${id}" aria-pressed="${role===id}"><span class="role-ico">${ic(i,18)}</span><span class="role-copy"><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>`;}
function demoOrder(){const a=L.find(l=>l.id===1),b=L.find(l=>l.tr==='saleem'&&l.n!=='pads_f')||L[1];return {id:1042,items:[a.id,b.id],gov:'عمّان',total:lp(a)+lp(b),status:'pending',demo:true};}
function setRole(r,quiet){
  const aliases={merchant:'customer-merchant'};r=aliases[r]||r;
  role=ROLES.some(x=>x[0]===r)?r:'guest';
  const capabilities=PERSONA_CAPABILITIES[role]||[];
  const firstMode=window.SparyRoleContext?.modeFor(role)?.id||'guest';
  const firstInternal=window.SparyRoleContext?.modeFor(role)?.internal||'shop';
  const contextualPreview=typeof previewParams!=='undefined'&&previewParams.has('persona');
  const hasPreviewSurface=typeof previewScreen!=='undefined'&&previewScreen&&previewScreen!=='home';
  const merchantSurfaceAllowed=typeof merchantSurfacePreview!=='undefined'&&merchantSurfacePreview&&(!contextualPreview||capabilities.includes('merchant'));
  const preserveSurface=hasPreviewSurface&&(!merchantSurfacePreview||merchantSurfaceAllowed);
  Object.assign(S,{logged:role!=='guest',phone:role==='guest'?'':'0790000142',store:capabilities.includes('merchant'),activeMode:firstMode,mode:firstInternal,back:[],page:preserveSurface?S.page:'home',nav:preserveSurface?S.nav:'home'});
  S.orders=S.orders.filter(o=>!o.demo);if(role!=='guest')S.orders.unshift(demoOrder());
  try{const url=new URL(location.href);url.hash='as='+role;history.replaceState(null,'',url);}catch{}
  renderRoles();paint();document.dispatchEvent(new CustomEvent('spary:rolechange',{detail:{role,capabilities}}));if(!quiet)toast('المعاينة كـ'+ROLES.find(x=>x[0]===role)[1]);
}
document.addEventListener('click',e=>{const b=e.target.closest('#roles [data-role]');if(b)setRole(b.dataset.role);});

// The customer's order on its way (ORD-15): the brand's connection line from the merchant to the door, four stops,
// the current one lit. No delivery time is promised; payment stays on delivery (ORD-3).
const TRACK=[['أُرسل الطلب','box'],['تأكيد التجار','check'],['قيد التوصيل','truck'],['تمّ التسليم','home']];
const ORDER_STATUS={pending:'معلّق · بانتظار تأكيد التجار',confirmed:'مؤكّد',shipping:'قيد التوصيل',delivered:'تمّ التسليم'};
const countAr=(n,one,two,many)=>n===1?one:n===2?two:`${n} ${many}`;
function orderTrack(){
  if(!S.logged||S.mode==='store')return '';
  const o=S.orders.find(o=>!o.cancelled&&o.status&&o.status!=='delivered');if(!o)return '';
  const step={pending:1,confirmed:2,shipping:3}[o.status]??1,items=o.items.map(id=>L.find(l=>l.id===id)),traders=new Set(items.map(l=>l.tr)).size;
  return `<section class="track" aria-labelledby="track-title"><div class="track-top"><span class="track-kicker">${ic('box',14)}طلبك رقم <b class="num">${o.id}</b></span><span class="track-parts" aria-hidden="true">${items.slice(0,3).map(l=>`<img src="${photo(l)}" alt="">`).join('')}</span></div><h2 id="track-title">${o.status==='shipping'?'قطعك <em>بالطريق</em> إلك.':o.status==='confirmed'?'طلبك <em>تأكّد</em>.':'التجار <em>عم يأكّدوا</em> قطعك.'}</h2><p>${countAr(items.length,'قطعة وحدة','قطعتين','قطع')} من ${countAr(traders,'تاجر واحد','تاجرين','تجار')} · الدفع عند الاستلام</p><ol class="track-line" style="--step:${step}">${TRACK.map(([t,i],k)=>`<li class="${k<step?'done':k===step?'now':''}"><span class="track-dot">${ic(i,14)}</span><small>${t}</small></li>`).join('')}</ol><button class="track-go" data-action="orders">تابع طلبك${ic('chev',15)}</button></section>`;
}

// Capacity switch (ACC-7): every multi-role home exposes the accepted modes
// for the current preview persona, not only the merchant/customer pair.
// The store side carries the clock of the order closest to its 15-minute limit (ORD-5).
const MY_STORE='nash';
const STORE_ORDERS=[{id:1043,item:1,who:'أحمد',area:'ماركا، عمّان',secs:760,state:'wait'},{id:1044,item:18,who:'رنا',area:'حي معصوم، الزرقاء',secs:530,state:'wait'}];
let storeTick=null;
const mmss=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
function storeQueue(){
  if (S.merchantOrdersView==='empty') return [];
  try { return retailResponse.queue().filter(o=>o.state==='wait' && (!o.example || !businessSpace.profile(carPersona(),'merchant').name)); }
  catch { return []; }
}
const nextOrder=()=>storeQueue()[0];
function capacitySwitch(){
  const modes=reviewModes();if(modes.length<2)return '';
  const active=reviewMode(),visualMode=reviewVisualMode(active),o=active==='merchant'?nextOrder():null;
  return `<div class="capacity" role="group" aria-label="بأي صفة عم تستخدم Spary" data-mode="${visualMode}" data-count="${modes.length}"><span class="capacity-ink" aria-hidden="true"></span>${modes.map(mode=>`<button type="button" data-action="mode" data-value="${mode.id}" aria-pressed="${active===mode.id}">${ic(mode.icon,15)}${mode.label}${mode.id==='merchant'&&o?`<span class="capacity-clock" aria-label="أقرب مهلة رد">${ic('clock',11)}<b data-clock="next">${mmss(o.clock.remaining)}</b></span>`:''}</button>`).join('')}</div>`;
}
function startStoreClock(){
  clearInterval(storeTick);
  if(!S.store || S.mode!=='store' || S.page!=='home')return;
  const stamp=queue=>JSON.stringify([queue.length,queue[0]?.key,queue[0]?.who,queue[0]?.area,queue[0]?.clock.paused]);
  const initial=stamp(storeQueue());
  storeTick=setInterval(()=>{
    const queue=storeQueue(),n=queue[0];
    if(stamp(queue)!==initial)return paint(true);
    document.querySelectorAll('[data-clock="next"]').forEach(el=>el.textContent=n?mmss(n.clock.remaining):'');
  },1000);
}
const units=n=>n===1?'حبّة':n===2?'حبّتين':n<=10?`${n} حبّات`:`${n} حبّة`;
function supplierCampaigns(){
  const q = new URLSearchParams(location.search);
  if (['role','mode'].some(key=>q.has(key) && q.get(key)!=='merchant') ||
      ['rejected','suspended','blocked'].includes(q.get('state'))) return [];
  return supplierBanners.visible();
}
function supplierBannerCards(){
  return supplierCampaigns().map(({id,buy,get,start,end,items,image})=>`
    <article class="supplier-banner" data-banner="${esc(id)}">
      <img src="assets/${esc(image)}" alt="" style="width:100%;height:100px;object-fit:cover;border-radius:12px;margin-bottom:8px">
      <header><span>${ic('supply',16)}إعلان المورّد</span><strong>${esc(items[0].supplier)}</strong></header>
      <h2>اشترِ ${units(buy)} واحصل على ${units(get)} مجانًا</h2>
      <p>تُحسب الكمية لكل صنف على حدة.</p>
      <p class="supplier-banner__period">من <bdi dir="ltr">${esc(start)}</bdi> إلى <bdi dir="ltr">${esc(end)}</bdi></p>
      <ul>${items.map(item=>`<li><button type="button" data-action="supplier-banner-part" data-value="${esc(item.id)}">
        <span>${esc(item.item)}${item.oem?`<small><bdi dir="ltr">${esc(item.oem)}</bdi></small>`:''}</span>
        ${ic('chev',18)}
      </button></li>`).join('')}</ul>
      <p>راجع البونص الحالي في تفاصيل الصنف. الإعلان وحده لا يغيّر سعر السلة أو كمياتها.</p>
    </article>`).join('');
}
function refreshSupplierBanners(){
  const region=document.querySelector('[data-supplier-banners]');
  if (!region) return;
  const content=supplierBannerCards();
  if (region.innerHTML!==content) region.innerHTML=content;
}
window.addEventListener('supplier-banners-changed',refreshSupplierBanners);
window.addEventListener('pageshow',refreshSupplierBanners);
document.addEventListener('visibilitychange',refreshSupplierBanners);
document.addEventListener('spary:rolechange',refreshSupplierBanners);
function merchantSupplyPreview(){
  try{
    const {supplierDirectory:stores,supplierProducts:items}=supplyMarket.catalog();
    if(!stores.length)return '';
    const path=file=>file?.replace(/^(?:\.\.\/){2}assets\//,'assets/');
    const storeCards=stores.map((store,index)=>{
      const rows=items.filter(item=>item.supplierId===store.id),label=countAr(rows.length,'منتج واحد','منتجين','منتجات');
      return `<article class="supplier-card" style="--i:${index}"><button type="button" class="supplier-open" data-action="supplier-preview" data-value="${esc(store.id)}"><span class="supplier-visual"><img src="assets/${esc(store.image)}" alt=""><span class="supplier-visual-mark">${ic('supply',24)}</span><span class="supplier-visual-label">مورّد للتجّار</span></span><span class="supplier-card-body"><span class="supplier-name">${esc(store.name)}</span><span class="supplier-meta">${esc(store.area)}</span><span class="supplier-divider"></span><span class="supplier-info"><span class="supplier-focus">${ic('supply',14)}ضمن اختصاصاتك</span><b>${label}</b></span><span class="supplier-cta"><span>استكشف المورد</span><span class="supplier-cta-mark">${ic('chev',14)}</span></span></span></button></article>`;
    }).join('');
    function offers(bonus){
      const rows=items.filter(item=>bonus?item.bonusActive:item.pricingActive);
      if(!rows.length)return '';
      const cards=rows.map((item,index)=>{
        const until=bonus?item.bonusExpiry:item.pricingExpiry;
        const tiers=(bonus?item.bonus:item.tiers).slice(0,2).map(([min,n])=>{
          const q=supplyMarket.quote(item,min);
          if(!q.ok)throw Error();
          return `<li><span>من ${units(min)}</span><b><bdi dir="ltr">${bonus?n:q.unit.toFixed(3)}</bdi> <small>${bonus?'مجانًا':'د.أ'}</small></b></li>`;
        }).join('');
        const image=catalogMedia({src:path(item.imageSrc)||(item.image?'assets/'+item.image:''),illustration:item.illustration || item.id},item.item);
        return `<article class="sup-card" style="--i:${index}"><span class="sup-photo">${image}<span class="sup-pct">${bonus?'بونص':item.discount?'−'+item.discount+'٪':'عرض'}</span></span>
          <b class="sup-name">${esc(item.item)}</b><span class="sup-from">${ic('supply',13)}${esc(item.supplier)}</span>
          <ul class="sup-tiers">${tiers}</ul><span class="sup-ends">${ic('clock',12)}${until?'حتى <bdi dir="ltr">'+esc(until)+'</bdi>':'لا ينتهي'}</span>
          <button type="button" class="sup-go" data-action="supply-preview" data-value="${esc(item.id)}">تفاصيل العرض${ic('chev',14)}</button></article>`;
      }).join('');
      return `<section class="section sup"><div class="st-head"><h2>${bonus?'بونص':'خصومات'} <em>المورّدين</em></h2></div><div class="sup-rail">${cards}</div></section>`;
    }
    return `<section class="section suppliers" aria-labelledby="suppliers-title"><span class="suppliers-watermark" aria-hidden="true">${ic('supply',190)}</span><div class="st-head"><div><span class="st-label">${ic('supply',14)}للتاجر المقبول</span><h2 id="suppliers-title">مورّدون <em>لمتجرك</em></h2></div></div><p class="st-sub">يعرض كل مورّد القطع المطابقة لاختصاصاتك المعتمدة.</p><div class="supplier-rail">${storeCards}</div></section>${offers(false)}${offers(true)}`;
  }catch{return '';}
}
function merchantRuntimeState(){
  const state=S.merchantState;
  if(!state||state==='default')return '';
  const states={
    loading:['عم نجهّز متجرك','ثواني وبنجيب آخر الطلبات، القطع، والعروض من حسابك.','loading',''],
    empty:['مساحتك جاهزة','لسّه ما في نشاط ظاهر بمتجرك. أضف أول قطعة حتى يبدأ الزبائن يشوفوك.','empty','st-add'],
    error:['ما قدرنا نفتح متجرك','صار عطل مؤقت أثناء تحميل بيانات التاجر. جرّب مرة ثانية.','error','merchant-retry'],
    offline:['أنت بلا اتصال','بيانات متجرك محفوظة، لكن نحتاج اتصالًا حتى نحدّث الطلبات والأرقام.','offline','merchant-retry'],
    pending:['طلبك قيد المراجعة','رح نخبرك فور ما تكتمل مراجعة بيانات المتجر والمستندات.','pending','account'],
    unauthorized:['هذه المساحة للتاجر المقبول','سجّل دخولك بحساب التاجر المقبول أو راجع حالة طلب الصفة.','unauthorized','account'],
  };
  const [title,copy,kind,action]=states[state]||states.error;
  const label=action==='st-add'?'أضف أول قطعة':action==='account'?'راجع حسابك':action==='merchant-retry'?'إعادة المحاولة':'تابع';
  return `<section class="merchant-runtime-state merchant-runtime-state--${kind}" role="${['error','offline'].includes(kind)?'alert':'status'}"><div class="merchant-runtime-state__mark">${ic(kind==='error'?'alert':kind==='offline'?'info':kind==='pending'?'clock':kind==='unauthorized'?'shield':'store',30)}</div><span class="merchant-runtime-state__kicker">MER-02 · مساحة التاجر</span><h1>${title}</h1><p>${copy}</p>${action?`<button type="button" class="primary" data-action="${action}">${label}${ic('chev',17)}</button>`:''}</section>`;
}
function storeHome(){
  const businessProfile=businessSpace.profile(carPersona(),'merchant');
  const agency=Boolean(S.merchantAgency),t=TR[MY_STORE];
  const offers=retailCatalog.list().filter(l=>l.tr===MY_STORE&&l.offer).length;
  const waitingOrders=storeQueue(),wait=waitingOrders.length;
  const shownCount=t.count;
  const orderQueueEmpty=!wait;
  const orderSection=orderQueueEmpty?`<section class="section st-orders st-orders--empty" aria-labelledby="st-orders-title"><div class="st-head"><div><span class="st-label">${ic('bell',14)}طلبات جديدة</span><h2 id="st-orders-title">طابورك <em>هادئ.</em></h2></div><span class="st-count" role="group" aria-label="${SparyCount.text(0,'order')}"><b aria-hidden="true">0</b><span aria-hidden="true">الطلبات</span></span></div><p class="st-sub">ما في طلبات بانتظار ردّك الآن. سننبهك عندما يرسل أحد الزبائن طلبًا جديدًا.</p><button type="button" class="st-first-run__body" data-action="merchant-orders" aria-label="فتح طلبات الزبائن"><span class="st-first-run__icon">${ic('bell',22)}</span><span class="st-first-run__copy"><b>افتح طلبات الزبائن</b><p>كتالوجك جاهز لاستقبال الطلبات. راقب هذا القسم عند وصول أول طلب.</p></span><span class="st-first-run__arrow">${ic('chev',15)}</span></button></section>`:`<section class="section st-orders" aria-labelledby="st-orders-title"><div class="st-head"><div><span class="st-label">${ic('bell',14)}طلبات جديدة</span><h2 id="st-orders-title">بانتظار <em>ردّك</em></h2></div>${wait?`<span class="st-count" role="group" aria-label="${SparyCount.text(wait,'order')}"><b aria-hidden="true">${wait}</b><span aria-hidden="true">الطلبات</span></span>`:''}</div><p class="st-sub">أكّد توفّر القطعة خلال 15 دقيقة من أوقات العمل. بتشوف اسم الزبون ومنطقته بس، ورقمه وعنوانه بيروحوا لشركة التوصيل.</p><div class="so-list"><button type="button" class="st-first-run__body" data-action="merchant-orders"><span class="st-first-run__icon">${ic('clock',22)}</span><span class="st-first-run__copy merchant-order-next"><span class="sr-only">راجع طلبات الزبائن</span><b>${retailResponse.customerLabel(waitingOrders[0])}</b><p>أقرب مهلة · <bdi dir="ltr" data-clock="next">${mmss(waitingOrders[0].clock.remaining)}</bdi> ${waitingOrders[0].clock.paused?'· متوقفة خارج الدوام':''}</p></span><span class="st-first-run__arrow">${ic('chev',15)}</span></button></div></section>`;
  const agencyNote=agency?`<div class="st-agency-note">${ic('shield',17)}<span><b>وكالة معتمدة</b><small>ستظهر شارة «قطعة وكالة» تلقائيًا على القطع التي تضيفها من هذا المتجر.</small></span></div>`:'';
  const runtime=merchantRuntimeState();
  if(runtime)return runtime;
  const agencySeal=agency?`<svg viewBox="0 0 100 100"><path id="seal-mine" d="M50 50m-37 0a37 37 0 1 1 74 0a37 37 0 1 1-74 0" fill="none"/><text><textPath href="#seal-mine" textLength="229" lengthAdjust="spacing">وكالة • ${esc(S.merchantAgencyInitials||'وكالة')} • وكالة • </textPath></text></svg>`:'';
  return `<section class="st-hero"><img class="st-cover" src="assets/store-cover.webp" alt=""><header class="app-header"><div class="app-logo" aria-label="Spary">${LOCKUP}</div><div class="header-actions">${notificationButton()}<button class="icon-btn" data-action="cart" aria-label="السلة، ${SparyCount.text(S.cart.length,'part')}">${ic('cart',21)}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div></header>${capacitySwitch()}<div class="st-id"><span class="st-profile"><span class="my-seal" aria-hidden="true">${agencySeal}<b>${esc(businessProfile.name?.trim().charAt(0) || 'ن')}</b></span>${agency?`<span class="st-agency-badge">${ic('shield',13)}وكالة معتمدة</span>`:''}</span><div><span class="st-kicker">متجرك على Spary</span><h1>${esc(businessProfile.name || t.name)}</h1><p>${ic('pin',13)}${businessProfile.name?esc(businessProfile.governorate)+' · الكتالوج والطلبات أمثلة':`${t.area} · <b>${t.rating}</b> ${ic('star',12)}`}</p></div></div><div class="st-plan st-plan--eligibility" aria-label="أهلية التاجر: مقبولة"><span>${ic('shield',15)}أهلية التاجر</span><b>مقبولة</b></div>${businessSpace.entry(carPersona(),'merchant')}</section>${agencyNote}
  ${orderSection}
  ${merchantAdvertisingBanner()}
  <section class="section st-pulse" aria-labelledby="st-pulse-title"><span class="st-pulse-watermark" aria-hidden="true">${ic('store',190)}</span><div class="st-pulse-head"><h2 id="st-pulse-title">${businessProfile.name?'أرقام <em>تجريبية</em>':'متجرك <em>بالأرقام</em>'}</h2></div><div class="st-stats"><div class="st-stat"><span>قطعك المنشورة</span><b><span class="num">${shownCount}</span><small>قطعة</small></b></div><div class="st-stat st-stat--sales"><span>${ic('check',14)}المبيعات</span><b><span class="num">18</span><small>طلب مكتمل</small></b></div><div class="st-stat"><span>عروضك السارية</span><b class="num">${offers}</b></div><div class="st-stat"><span>تقييم زبائنك</span><b><span class="num">${t.rating}</span> ${ic('star',15)}</b></div></div><div class="st-quick" aria-label="إدارة متجرك">${[['box','قطع متجري','merchant-parts'],['plus','إضافة قطعة','st-add'],['tag','إنشاء عرض','st-offer'],['truck','التوصيل المجاني','st-free']].map(([i,txt,a])=>`<button type="button" data-action="${a}"><span>${ic(i,20)}</span>${txt}</button>`).join('')}</div></section>
  <div class="st-commission">${saleCommission.example()}</div>
  <div data-supplier-banners>${supplierBannerCards()}</div>
  ${merchantSupplyPreview()}${platformAdSupportNotice('merchant')}${homeSign()}`;
}

function servicePageHero(){const title=S.serviceType?esc(S.serviceType):'حلّ سيارتك <em>أقرب.</em>';const copy='تواصل مع المزوّد مباشرة للتأكّد من توافر الخدمة.';return `<header class="surface-page-hero surface-page-hero--services service-page-hero"><div class="surface-page-top service-page-top"><button class="surface-top-action service-top-action" data-action="back" aria-label="رجوع">${ic('back')}</button><div class="surface-page-brand surface-page-brand--page-title service-page-brand">${mark(24)}<span>خدمات السيارة</span></div><button class="surface-top-action surface-top-action--accent service-top-action service-cart-action" data-action="cart" aria-label="السلة، ${SparyCount.text(S.cart.length,'part')}">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button></div><div class="surface-page-copy service-page-copy"><h1>${title}</h1><p>${copy}</p></div><button class="surface-page-context service-page-location" data-action="location"><span class="surface-page-context__icon service-location-icon">${ic('pin',17)}</span><span class="surface-page-context__copy"><small>نبحث حول</small><b>${esc(S.gov)}</b></span>${ic('down',15)}</button></header>`;}

// Local catalogue assistant. Never use supplier records or a merchant contact channel.
const ASK_SUGS=['بتركب على سيارتي؟','شو يعني قطعة وكالة؟','شو بتغطّي الكفالة؟','في سعر أرخص لنفس القطعة؟','فيني أرجّعها؟','متوفرة هلّق؟'];
const assistantEnabled=()=>previewParams.get('assistant')!=='off';
const askFacts=rows=>`<dl class="msg-facts">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const askWarn=text=>`<p class="msg-warn">${ic('info',13)}<span>${text}</span></p>`;
const askNumber=value=>`<bdi dir="ltr">${esc(String(value))}</bdi>`;
const askCarQuestion=q=>/سيارتي|سيارتنا|سياره حسابي|سيار[هة] محفوظ|سيارتك المحفوظ/.test(norm(q));
const askCode=q=>norm(q).match(/\b[pbcu][a-f0-9]{4}\b/i)?.[0].toUpperCase();
function askCodeHelp(query){
 const code=askCode(query);
 if(!code)return '';
 return `<section class="ask-code-note" aria-label="أكواد الأعطال">
   <b>${ic('info',16)}هل تقصد كود العطل ${askNumber(code)}؟</b>
   <p>${assistantEnabled()?'لا يتوفّر شرح مُراجع لهذا الكود في المعاينة.':'مساعد Spary غير متاح حاليًا.'}
   الكود وحده لا يحدّد قطعة تالفة. يمكنك متابعة البحث بالاسم أو رقم القطعة.</p></section>`;
}
function askFitment(l,car){
 const facts=[['بيانات الإعلان',l.cars?productsFitLabel(l.cars):'لم تُذكر سيارة']];
 if(l.oem)facts.push(['رقم القطعة',askNumber(l.oem)]);
 if(car)facts.push(['سيارتك',esc(myCarName(car))]);
 const range=String(l.cars||'').match(/\b(\d{4})(?:[–-](\d{4}))?\b/);
 const mentioned=car&&l.mk===car.mk&&l.md===car.md&&range&&Number(car.yr)>=Number(range[1])&&Number(car.yr)<=Number(range[2]||range[1]);
 const statement=mentioned?'الصانع والطراز والسنة مذكورة في الإعلان. هذا لا يضمن التوافق.':
  'التوافق غير معلوم. '+(car?'غياب سيارتك عن بيانات الإعلان لا يعني أن القطعة غير مناسبة.':'راجع مواصفات السيارة والقطعة قبل الطلب.');
 const tip=l.cond==='used'?'يمكنك الاستفسار عن توافق هذه القطعة المستعملة من صفحة القطعة داخل Spary.':
  l.oem?'قارن رقم القطعة ومواصفاتها بقطعتك، فقد تختلف النسخ حسب المحرّك والتجهيزات.':'رقم القطعة غير مذكور. راجع مواصفات النسخة قبل الطلب.';
 return `<p>${statement}</p>${askFacts(facts)}${askWarn(tip)}`;
}
function askCompare(l){
 const amount=x=>askNumber(price(lp(x)))+' د.أ';
 const sameVersion=x=>x.id!==l.id&&Object.hasOwn(TR,x.tr)&&!isExpiredOffer(x)&&
  ['n','g','oem','brand','cond','auth','mk','md','cars'].every(field=>l[field]&&x[field]===l[field])&&
  ['variant','side','axle','origin','specs'].every(field=>JSON.stringify(x[field])===JSON.stringify(l[field]));
 if(isExpiredOffer(l))return '<p>انتهى هذا العرض. لا يمكن اعتماد سعره للمقارنة.</p>';
 const sellers=new Map();
 if(l.cond==='new'){
   for(const other of retailCatalog.list().filter(sameVersion)){
     if(other.tr===l.tr)continue;
     const previous=sellers.get(other.tr);
     if(!previous||lp(other)<lp(previous))sellers.set(other.tr,other);
   }
 }
 const count=sellers.size;
 const facts=[['السعر المعروض',amount(l)]];
 if(!count)return askFacts(facts)+askWarn('لا تتوفّر مقارنة موثوقة لهذه النسخة. تشابه الاسم أو الرقم وحده لا يكفي.');
 const best=[...sellers.values()].sort((a,b)=>lp(a)-lp(b))[0];
 facts.push(['متاجر أخرى',askNumber(count)],['أقل سعر بينها',amount(best)],['المتجر',esc(TR[best.tr].name)]);
 return askFacts(facts)+askWarn('المقارنة بين الإعلانات المطابقة للنسخة، قبل الشحن ولا تؤكد التوفّر.')+
  `<div class="msg-acts"><button type="button" data-ask-item="${best.id}">عرض تفاصيل القطعة${ic('chev',14)}</button></div>`;
}
function askAnswer(l,q){
 const text=norm(q), has=re=>re.test(text);
 if(!assistantEnabled())return '<p>المساعد غير متاح حاليًا. يمكنك متابعة البحث وتصفّح القطع.</p>';
 if(has(/هاتف|موبايل|جوال|تلفون|تليفون|واتس|اتصل|تواصل|رقم (?:ال)?(?:بائع|صاحب|تاجر|مورد|متجر|محل)/))return '<p>لا يشارك مساعد Spary بيانات الاتصال. يمكنك مراجعة بيانات الإعلان والطلب داخل التطبيق.</p>';
 if(askCode(q)||has(/عطل|اعطال|كود|صوت|بيصفر|بتصفر|بتطقطق|مشكله|حراره|بيهز|رجفه/))return '<p>لا أستطيع تشخيص الأعطال أو اقتراح شراء قطعة من الأعراض أو كود العطل وحده.</p>'+askWarn(askCode(q)?'لا يتوفّر شرح مُراجع لهذا الكود هنا.':'يلزم فحص السيارة لتحديد السبب.');
 if(has(/متوفر|موجود|متاح|كميه|بقي منها|في منها/))return '<p>لا تتوفر لديّ معلومات مؤكدة عن المخزون. يُؤكَّد التوفر عند مراجعة طلبك داخل Spary.</p>';
 if(askCarQuestion(q)||has(/تركب|يركب|مناسب|ملائم|تناسب|توافق|تطابق|بتمشي|بتزبط/))return askFitment(l,askCarQuestion(q)&&S.logged?myCar():null);
 if(has(/ارجاع|ارجع|رجع|استرجاع|استبدال/))return '<p>يمكنك طلب الإرجاع من تفاصيل الطلب خلال 3 أيام من الاستلام. تستلم شركة التوصيل القطعة وتردّ المبلغ وفق سياسة الإرجاع.</p>';
 if(has(/كفال|ضمان/))return `<p>الكفالة المسجّلة في الإعلان: <b>${esc(l.war||'غير مذكورة')}</b>.</p>`+askWarn('لا تتوفر هنا تفاصيل إضافية عن نطاق التغطية.');
 if(has(/oem|رقم/))return l.oem?`<p>رقم القطعة في الإعلان ${askNumber(l.oem)}.</p>${askWarn('قد يحمل الرقم أكثر من نسخة. راجع الماركة والمواصفات قبل الطلب.')}<div class="msg-acts"><button type="button" data-ask-go="oem">ابحث بنفس الرقم${ic('chev',14)}</button></div>`:'<p>رقم القطعة غير مذكور في الإعلان. قارن المواصفات قبل الطلب.</p>';
 if(has(/ارخص|سعر|بكم|غالي|عروض|قارن|مقارنه/))return askCompare(l);
 if(has(/توصيل|شحن|يوصل/))return '<p>تظهر أجرة التوصيل حسب منطقتك قبل تأكيد الطلب.</p>'+(l.special?askWarn('تحتاج القطعة شحنًا خاصًا بأجرة الشحن العادي للمنطقة نفسها.'):'');
 if(has(/وكاله|تجاري|اصلي|تقليد|بديل|ماركه|نوعيه|جوده/)){
   const tags=partTagInfo(l).filter(tag=>['new','used','agency','trader','first','baladi'].includes(tag.kind));
   return askFacts([['القطعة',tags.map(tag=>esc(tag.label)).join(' · ')],['الماركة',esc(l.brand||'غير مذكورة')]])+
    (has(/وكاله/)?askWarn('الوكالة صفة اعتماد. وصف القطعة بأنها أصلية لا يمنح الإعلان اعتماد الوكالة.'):'');
 }
 if(has(/منشا|صنع|بلد/))return askFacts([['المنشأ',esc(l.origin||'غير مذكور')],['الماركة',esc(l.brand||'غير مذكورة')]]);
 return '<p>لا أجد إجابة موثوقة في بيانات هذه القطعة. يمكنك السؤال عن رقمها أو كفالتها أو سعرها.</p>';
}

let askItem=null,askLog=[],askOwner='',pendingQuestion=null;
const askSession=()=>JSON.stringify([role,S.logged,S.phone,S.item]);
function resetAssistant(){
 if($('#sheet')?.open && $('#sheet').classList.contains('ask-sheet'))closeSheet();
 askItem=null;
 askOwner='';
 askLog=[];
 pendingQuestion=null;
 if(S.afterLogin==='detail')S.afterLogin='';
}
document.addEventListener('spary:rolechange',resetAssistant);
function askCard(l){
 if(!assistantEnabled())return '<p class="ask-code-note" role="status">مساعد Spary غير متاح حاليًا. يمكنك متابعة البحث والطلب كالمعتاد.</p>';
 return `<section class="ask-card" aria-labelledby="ask-title"><span class="ask-kicker">${ic('sparkle',14)}مساعد Spary</span>
   <h3 id="ask-title">عندك سؤال عن <em>هالقطعة</em>؟</h3><p>إجابات من بيانات الإعلان. سؤالك لا يُرسل للتاجر.</p>
   <div class="ask-chips">${ASK_SUGS.slice(0,3).map(q=>`<button type="button" data-ask="${q}">${q}</button>`).join('')}</div>
   <button type="button" class="ask-open" data-ask="">${ic('sparkle',15)}<span>اكتب سؤالك عن القطعة…</span><i>${ic('send',16)}</i></button></section>`;
}
function askRender(){
 const thread=$('#ask-thread');
 if(!thread || !askItem || askOwner!==askSession())return;
 thread.innerHTML=askLog.length?askLog.map(entry=>`<div class="msg me"><p>${esc(entry.q)}</p></div>
  <div class="msg bot"><span class="msg-who">${ic('sparkle',13)}مساعد Spary</span>
   <div class="msg-body">${entry.html}</div></div>`).join(''):
  `<div class="ask-hello">${ic('sparkle',22)}<b>اسألني عن ${esc(productName(askItem))}</b>
    <small>المواصفات والكفالة والأسعار والإرجاع.</small></div>`;
 $('#ask-sugs').innerHTML=ASK_SUGS.filter(q=>!askLog.some(m=>m.q===q)).slice(0,4)
    .map(q=>`<button type="button" data-ask="${q}">${q}</button>`).join('');
 thread.scrollTop=thread.scrollHeight;
}
function openAsk(q='',draft=''){
 const l=retailCatalog.find(S.item);
 if(!l||S.page!=='detail'||!assistantEnabled())return;
 askItem=l;
 askLog=[];
 askOwner=askSession();
 sheet('اسأل مساعد Spary',`<div class="ask">
   <div class="ask-part"><span class="ask-image">${catalogMedia({src:photo(l)},productName(l),true)}</span>
    <div><b>${esc(productName(l))}</b><small>${productsFitLabel(l.cars)} · ${esc(TR[l.tr].name)}</small></div></div>
   <p class="ask-rules">${ic('info',13)}<span>أجيب من بيانات الإعلان. لا أضمن التوافق أو التوفّر ولا أشخّص الأعطال.</span></p>
   <div class="ask-thread" id="ask-thread" aria-live="polite"></div><div class="ask-sugs" id="ask-sugs"></div>
   <form id="ask-form" class="ask-form"><input id="ask-q" type="text" placeholder="اكتب سؤالك…" autocomplete="off" aria-label="سؤالك عن القطعة" maxlength="160">
    <button type="submit" aria-label="أرسل السؤال">${ic('send',18)}</button></form></div>`);
 $('#sheet').classList.add('ask-sheet');
 askRender();
 if(q)askSend(q);
 else {$('#ask-q').value=draft;$('#ask-q').focus();}
}
function askSend(q){
 q=String(q||'').trim();
 if(!q||!askItem||askOwner!==askSession()||S.page!=='detail')return;
 if(askCarQuestion(q)&&!S.logged){
   pendingQuestion={q,id:S.item,role};
   closeSheet();
   login('detail');
   return;
 }
 askLog.push({q,html:askAnswer(askItem,q)});
 askRender();
}
function resumeDetailQuestion(authenticated){
 const saved=pendingQuestion;
 pendingQuestion=null;
 S.afterLogin='';
 back();
 if(S.page!=='detail')return;
 if(saved && saved.id===S.item && saved.role===role){
   if(authenticated)openAsk(saved.q);
   else openAsk('',saved.q);
 }else if(!saved) {
   const button=$('[data-inquiry-status]');
   button?.focus({preventScroll:true});
   button?.scrollIntoView({block:'center'});
 }
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-ask]');
 if(button){
  if(button.closest('.ask-sheet'))askSend(button.dataset.ask);
  else openAsk(button.dataset.ask);
  return;
 }
 if(!askItem || askOwner!==askSession())return;
 if(event.target.closest('[data-ask-go="oem"]')&&askItem.oem){
  closeSheet();search({oem:askItem.oem,text:askItem.oem});
 }
 const target=event.target.closest('[data-ask-item]');
 if(target){
  closeSheet();go('detail',{item:Number(target.dataset.askItem)});
 }
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='ask-form')return;
 e.preventDefault();
 const input=$('#ask-q'),q=input.value;
 input.value='';
 askSend(q);
});
