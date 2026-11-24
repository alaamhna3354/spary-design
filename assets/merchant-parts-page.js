'use strict';

// MER-04 uses the same illustrative catalog as the customer surfaces, but adds
// merchant-owned lifecycle states so the Flutter handoff can map each row to a
// real listing record without inventing a second product model.
const MERCHANT_PARTS = [
  {id:1, status:'published', updated:'اليوم، 09:42'},
  {id:9, status:'published', updated:'أمس، 16:20'},
  {id:12, status:'hidden', updated:'قبل يومين'},
  {id:14, status:'published', updated:'قبل 3 أيام'},
  {id:18, status:'draft', updated:'اليوم، 11:10'},
  {id:20, status:'inactive', updated:'قبل 5 أيام'}
];

const MERCHANT_PART_STATUS = {
  published: {label:'منشورة', tone:'good', action:'إخفاء القطعة'},
  hidden: {label:'مخفية', tone:'neutral', action:'إعادة النشر'},
  inactive: {label:'غير فعّالة', tone:'warm', action:'معرفة السبب'},
  draft: {label:'تحتاج إكمال', tone:'info', action:'أكمل البيانات'}
};

const merchantPartOverride = part => S.merchantPartOverrides?.[part.id] || part.status;
const merchantPartSource = id => L.find(part => part.id === Number(id));
const merchantPartStatus = part => MERCHANT_PART_STATUS[merchantPartOverride(part)] || MERCHANT_PART_STATUS.draft;
const merchantPartIsAgency = part => Boolean(part.auth === 'agency');

function merchantPartsHeader(){
  return `<header class="merchant-parts-header merchant-surface-header">
    <button class="merchant-parts-header__back merchant-surface-header__back" type="button" data-action="back" aria-label="رجوع">${ic('back',21)}</button>
    <div class="merchant-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : 'Spary'}</div>
    <div class="merchant-surface-header__actions">${typeof notificationButton === 'function' ? notificationButton(true) : ''}</div>
  </header>`;
}

function merchantPartsPlan(){
  const premium=S.merchantPlan==='premium', review=S.merchantPlan==='upgrade-review', expired=S.merchantPartsState==='subscription';
  const limit=premium?200:20;
  const published=MERCHANT_PARTS.filter(p=>merchantPartOverride(p)==='published').length;
  const label=expired?'الباقة المميّزة':premium?'الباقة المميّزة':review?'المجانية · طلب ترقية قيد المراجعة':'الباقة المجانية';
  const status=expired?'انتهت المهلة · القطع محفوظة':premium?'مفعّلة · باقي ٢٣ يومًا':review?'تبقى فعّالة حتى قرار الإدارة':'بدون انتهاء';
  return `<section class="merchant-parts-plan${premium?' is-premium':''}${review?' is-review':''}${expired?' is-expired':''}" aria-label="حالة باقة التاجر">
    <div class="merchant-parts-plan__head"><span>${ic('shield',16)}${label}</span><b>${status}</b></div>
    <div class="merchant-parts-plan__meter"><span><strong>${published}</strong> منشورة</span><span>الحد <strong>${limit}</strong></span><i style="--meter:${Math.min(published/limit,1)}"></i></div>
    <button type="button" class="merchant-parts-plan__link" data-action="st-plan">إدارة الباقة${ic('chev',14)}</button>
  </section>`;
}

function merchantPartCard(part){
  const l=merchantPartSource(part.id); if(!l)return '';
    const state=merchantPartStatus(part), agency=merchantPartIsAgency(l), current=merchantPartOverride(part), isPublished=current==='published';
    const statusAction=['published','hidden'].includes(current)?'merchant-part-toggle':'merchant-part-edit';
  const statusLabel=state.tone==='warm'?'راجع السبب':state.action;
  return `<article class="merchant-part-card" data-part-card data-status="${merchantPartOverride(part)}">
    <button type="button" class="merchant-part-card__open" data-action="merchant-part-edit" data-id="${l.id}" aria-label="تعديل ${esc(productName(l))}">
      <span class="merchant-part-card__media"><img src="${photo(l)}" alt="" loading="lazy">${l.feat?'<i class="merchant-part-card__featured">مميّز</i>':''}</span>
      <span class="merchant-part-card__copy"><span class="merchant-part-card__topline"><span class="merchant-part-status merchant-part-status--${state.tone}">${ic(state.tone==='good'?'check':state.tone==='warm'?'clock':state.tone==='info'?'alert':'eye',12)}${state.label}</span>${agency?`<span class="merchant-part-agency">${ic('shield',12)}قطعة وكالة</span>`:''}</span><strong>${esc(productName(l))}</strong><small>${esc(l.cars)}</small><span class="merchant-part-meta"><b dir="ltr">${price(lp(l))} د.أ</b><span>${esc(l.brand)} · ${esc(l.origin)}</span></span></span>
    </button>
      <div class="merchant-part-card__footer"><span>${ic('clock',13)}${esc(part.updated)}</span><div><button type="button" class="merchant-part-action merchant-part-action--edit" data-action="merchant-part-edit" data-id="${l.id}">${ic('edit',14)}تعديل</button><button type="button" class="merchant-part-action ${statusAction==='merchant-part-edit'?'merchant-part-action--quiet':''}" data-action="${statusAction}" data-id="${l.id}">${ic(statusAction==='merchant-part-edit'?'edit':isPublished?'eye':'check',14)}${statusLabel}</button></div></div>
  </article>`;
}

function merchantPartsEmpty(title='ما في قطع بهالحالة',copy='جرّب تغيّر الفلتر، أو أضف أول قطعة لمتجرك.'){
  return `<section class="merchant-parts-empty" role="status"><span>${ic('box',30)}</span><h2>${title}</h2><p>${copy}</p><button type="button" class="primary" data-action="merchant-part-add">أضف قطعة جديدة${ic('plus',17)}</button></section>`;
}

function merchantPartsRuntime(state){
  const states={
    loading:{icon:'clock',title:'عم نحمّل قطعك',copy:'ثواني وبنجيب آخر حالة للنشر والظهور.'},
    error:{icon:'alert',title:'ما قدرنا نجيب القطع',copy:'صار عطل مؤقت. جرّب مرة ثانية بدون ما نخسر سياقك.'},
    offline:{icon:'info',title:'أنت بلا اتصال',copy:'آخر نسخة محفوظة معروضة. ارجع اتصل حتى نطبّق أي تغيير جديد.'},
    permission:{icon:'shield',title:'إدارة القطع للتاجر المقبول',copy:'لا يمكن عرض قطع المتجر قبل قبول صفة التاجر من الإدارة.'},
    subscription:{icon:'clock',title:'القطع محفوظة، والنشر متوقف',copy:'انتهت مهلة الباقة. جدّدها حتى تعود القطع للظهور، وتبقى بياناتك محفوظة.'}
  };
    const item=states[state]; if(!item)return '';
    if(state==='loading')return `<section class="merchant-parts-loading" role="status" aria-live="polite"><div class="merchant-parts-loading__intro"><i></i><i></i><i></i></div>${[1,2,3].map(()=>'<div class="merchant-parts-loading__row"><i></i><span><b></b><small></small><em></em></span></div>').join('')}<p>عم نحمّل آخر حالة لقطعك…</p></section>`;
  if(state==='offline')return `<div class="merchant-parts-runtime merchant-parts-runtime--offline" role="status"><span>${ic(item.icon,25)}</span><div><b>${item.title}</b><p>${item.copy}</p></div><button type="button" data-action="merchant-parts-retry">تحديث${ic('chev',15)}</button></div>`;
  return `<section class="merchant-parts-state merchant-parts-state--${state}" role="${state==='error'?'alert':'status'}"><span>${ic(item.icon,31)}</span><h2>${item.title}</h2><p>${item.copy}</p><button type="button" class="primary" data-action="${state==='permission'?'account':state==='subscription'?'st-plan':'merchant-parts-retry'}">${state==='permission'?'راجع حسابك':state==='subscription'?'إدارة الباقة':'إعادة المحاولة'}${ic('chev',17)}</button></section>`;
}

function merchantPartsFiltered(){
  const query=String(S.merchantPartsQuery||'').trim().toLowerCase();
  let list=MERCHANT_PARTS.filter(part=>{
    const l=merchantPartSource(part.id),status=merchantPartOverride(part);
    if(S.merchantPartsFilter!=='all'&&status!==S.merchantPartsFilter)return false;
    if(!query)return true;
    return [productName(l),l.brand,l.origin,l.oem,l.cars].filter(Boolean).some(value=>String(value).toLowerCase().includes(query));
  });
  if(S.merchantPartsSort==='price')list.sort((a,b)=>lp(merchantPartSource(b.id))-lp(merchantPartSource(a.id)));
  if(S.merchantPartsSort==='status')list.sort((a,b)=>merchantPartOverride(a).localeCompare(merchantPartOverride(b)));
  return list;
}

function merchantPartsList(){
  const list=merchantPartsFiltered();
  if(!list.length)return merchantPartsEmpty(S.merchantPartsQuery?'ما لقينا قطعة مطابقة':'ما في قطع بهالحالة',S.merchantPartsQuery?'جرّب اسم القطعة أو رقم OEM مختلف.':'أضف قطعة جديدة أو بدّل الفلتر حتى تشوف باقي القطع.');
  return `<div class="merchant-parts-list" id="merchant-parts-list">${list.map(merchantPartCard).join('')}</div>`;
}

function merchantPartsListMarkup(){
  if(S.merchantPartsState==='empty')return merchantPartsEmpty('لسّه ما أضفت قطع','أضف أول قطعة لمتجرك، وبعدها بتظهر هون مع حالتها وإجراءاتها.');
  const counts={all:MERCHANT_PARTS.length,published:0,hidden:0,inactive:0,draft:0};
  MERCHANT_PARTS.forEach(part=>counts[merchantPartOverride(part)]++);
  const runtime=merchantPartsRuntime(S.merchantPartsState);
  return `${runtime||`<section class="merchant-parts-directory" aria-labelledby="merchant-parts-directory-title"><div class="merchant-parts-directory__head"><div><span class="merchant-parts-section-label">مخزون متجرك</span><h2 id="merchant-parts-directory-title">كل القطع <em>بلمحة.</em></h2></div><span class="merchant-parts-count"><b>${counts.all}</b> قطع</span></div><div class="merchant-parts-tools"><label class="merchant-parts-search">${ic('search',18)}<input id="merchant-parts-search" type="search" value="${esc(S.merchantPartsQuery||'')}" placeholder="ابحث باسم القطعة أو رقم OEM" autocomplete="off" aria-label="ابحث في قطع المتجر"></label><select id="merchant-parts-sort" aria-label="ترتيب القطع"><option value="recent" ${S.merchantPartsSort==='recent'?'selected':''}>الأحدث</option><option value="price" ${S.merchantPartsSort==='price'?'selected':''}>السعر الأعلى</option><option value="status" ${S.merchantPartsSort==='status'?'selected':''}>حسب الحالة</option></select></div><div class="merchant-parts-filters" role="tablist" aria-label="فلترة قطع المتجر">${[['all','الكل'],['published','منشورة'],['hidden','مخفية'],['inactive','غير فعّالة'],['draft','تحتاج إكمال']].map(([value,label])=>`<button type="button" role="tab" data-action="merchant-parts-filter" data-value="${value}" aria-selected="${S.merchantPartsFilter===value}">${label}<small>${counts[value]}</small></button>`).join('')}</div>${merchantPartsList()}</section>`}`;
}

function merchantPartsPage(){
  const state=S.merchantPartsState;
  return `${merchantPartsHeader()}<main class="merchant-parts-page"><section class="merchant-parts-intro"><div><h2>قطعك، <em>تحت السيطرة.</em></h2><p>راجع ظهور كل قطعة، وعدّل بياناتها، وخلي الزبون يلاقيها بالوقت الصح.</p></div><button type="button" class="merchant-parts-add" data-action="merchant-part-add">${ic('plus',18)}أضف قطعة</button></section>${merchantPartsPlan()}${state==='offline'?merchantPartsRuntime('offline'):''}<section class="merchant-parts-name-request"><span class="merchant-parts-name-request__icon">${ic('search',20)}</span><div><b>ما لقيت اسم القطعة بالقائمة؟</b><small>اطلب إضافته للإدارة بدون وعد بمدة محددة.</small></div><button type="button" data-action="merchant-name-request" aria-label="اطلب اسم قطعة جديد">${ic('chev',17)}</button></section>${state==='offline'?'':merchantPartsListMarkup()}</main>`;
}

function refreshMerchantPartsResults(){
  const root=document.querySelector('.merchant-parts-directory');
  const current=root?.querySelector('#merchant-parts-list, .merchant-parts-empty');
  if(!root||!current)return;
  const wrapper=document.createElement('div');
  wrapper.innerHTML=merchantPartsList();
  const next=wrapper.firstElementChild;
  if(next)current.replaceWith(next);
}
