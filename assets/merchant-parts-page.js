'use strict';

// MER-04 uses the same illustrative catalogue as the customer surfaces, but adds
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
  published: {label:'منشورة', tone:'good', action:'إخفاء من البيع'},
  hidden: {label:'مخفية', tone:'neutral', action:'إعادة النشر'},
  inactive: {label:'غير فعّالة', tone:'warm', action:'معرفة السبب'},
  draft: {label:'تحتاج إكمال', tone:'info', action:'أكمل البيانات'}
};

let merchantStorageError = '';
function merchantInventory() {
  let local = [];
  merchantStorageError = '';
  try { local = merchantListings.all(); }
  catch (error) { merchantStorageError = error.message; }
  const originals = MERCHANT_PARTS.filter(part => !local.some(row => row.id === part.id));
  return [...local.map(row => {
    const d = row.draft;
    const name = listingIdentity.byId(d.name);
    const title = name?.name || (row.query?.trim() ? 'بحث عن ' + row.query.trim() : 'قطعة دون اسم');
    const source = {
      id:row.id, title, confirmedName:!!name, aliases:name?.alt || [], oem:d.oem || d.sellerCode || '', brand:d.brand || '',
      origin:d.origin || '', price:Number(d.price) > 0 ? Number(d.price) : null, mk:d.mk, md:d.md,
      cars:listingFitment.summary(d), war:d.warranty, cond:d.condition, auth:d.originality,
      special:d.special, universal:d.universal, cover:d.photos?.[0], variant:d.variant || ''
    };
    const updated = new Date(row.updated).toLocaleString('ar-JO',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    return {id:row.id, status:row.status, sourceId:row.sourceId, source, updated};
  }), ...originals];
}
const merchantPartOverride = part => merchantListings.shared(part.id)?.status || (part.source ? part.status : S.merchantPartOverrides?.[part.id] || part.status);
const merchantPartSource = (id, list = merchantInventory()) => list.find(row => row.id === Number(id))?.source || L.find(part => part.id === Number(id));
const merchantPartStatus = part => MERCHANT_PART_STATUS[merchantPartOverride(part)] || MERCHANT_PART_STATUS.draft;
function merchantCardMedia(item, local) {
  const url = local ? item.cover : photo(item);
  const valid = !local || /^(?:data:image\/(?:webp|png|jpeg);base64,|assets\/[\w./-]+$)/i.test(url);
  return valid ? `<img src="${esc(url)}" alt="" loading="lazy">` :
    `<span class="merchant-part-no-photo">${ic('box',23)}بلا صورة</span>`;
}
function merchantCardTags(item, local) {
  if (!local) return catalogMediaTags(item);
  return partTagInfo(item)
    .filter(tag => (tag.kind !== 'universal' || item.universal) && item.confirmedName)
    .map(tag => mediaTag(tag.kind,esc(tag.label),tag.icon)).join('');
}

function merchantPartsHeader(){
  return `<header class="merchant-parts-header merchant-surface-header">
    <button class="merchant-parts-header__back merchant-surface-header__back" type="button" data-action="back" aria-label="رجوع">${ic('back',21)}</button>
    <div class="merchant-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : 'Spary'}</div>
    <div class="merchant-surface-header__actions">${typeof notificationButton === 'function' ? notificationButton(true) : ''}</div>
  </header>`;
}

function merchantPartsEligibility(){
  const rows=merchantInventory();
  const published=rows.filter(p=>merchantPartOverride(p)==='published').length;
  const attention=rows.filter(p=>['inactive','draft'].includes(merchantPartOverride(p))).length;
  return `<section class="merchant-parts-plan merchant-parts-eligibility" aria-label="حالة نشر قطع متجري">
    <div class="merchant-parts-plan__head"><span>${ic('shield',16)}حالة نشر القطع</span><b>مقبولة</b></div>
    <div class="merchant-parts-plan__meter"><span><strong>${published}</strong> منشورة</span><span><strong>${attention}</strong> تحتاج متابعة</span></div>
    <p class="merchant-parts-eligibility__note">النشر دون اشتراك. تُحسب العمولة على ثمن القطع المحصّل فقط.</p>
    <p class="merchant-parts-eligibility__note">الإخفاء يوقف بيع القطعة من متجرك فقط. تبقى طلباتك السابقة محفوظة وتقدر تعيد نشر القطعة إذا كانت مؤهلة.</p>
    <button type="button" class="merchant-parts-plan__link" data-action="merchant-commission-info">تفاصيل العمولة${ic('chev',14)}</button>
  </section>`;
}

function merchantPartCard(part){
  const local = !!part.source;
  const l = part.source || L.find(item => item.id === part.id);
  if (!l) return '';
  const state=merchantPartStatus(part), current=merchantPartOverride(part), isPublished=current==='published';
  const statusAction=current==='inactive'?'merchant-part-reason':'merchant-part-toggle';
  const statusLabel=state.tone==='warm'?'راجع السبب':state.action;
  const draft = current === 'draft';
  const title = local ? l.title : productName(l);
  const code = local && l.oem ? `<bdi dir="ltr">${esc(l.oem)}</bdi>` : '';
  const brand = [l.brand && `<bdi>${esc(l.brand)}</bdi>`,esc(l.origin)].filter(Boolean).join(' · ');
  const base=merchantListings.shared(part.id)?.price ?? l.price;
  let facets=[];
  try {
    const browse=merchantListings.browse(part.id);
    if (browse) facets=[browse.primaryCategory,...browse.extraCategories].map(key=>listingIdentity.categories[key]).filter(Boolean);
  } catch {}
  let locked=null;
  try { if (!draft) locked=merchantListings.lock(part.id); } catch {}
  const amount = base == null ? 'السعر غير محدّد' : `<bdi dir="ltr">${price(base)} د.أ</bdi>`;
  const manage=(isPublished && (merchantListings.shared(part.id) || local));
  const action = draft ? 'متابعة المسودة' : 'تعديل';
  const label = draft ? (part.sourceId ? 'مسودة تعديل' : 'مسودة') : state.label;
  return `<article class="merchant-part-card" data-part-card data-status="${current}">
    <button type="button" class="merchant-part-card__open" data-action="merchant-part-edit" data-id="${l.id}" aria-label="${action} ${esc(title)}">
      <span class="merchant-part-card__visual"><span class="merchant-part-card__media">${merchantCardMedia(l,local)}${l.feat?'<i class="merchant-part-card__featured">مميّز</i>':''}</span></span>
      <span class="merchant-part-card__copy"><span class="merchant-part-card__topline"><span class="merchant-part-status merchant-part-status--${state.tone}">${ic(state.tone==='good'?'check':state.tone==='warm'?'clock':state.tone==='info'?'alert':'eye',12)}${label}</span></span><strong>${esc(title)}</strong>
        ${local && (code || l.variant) ? `<small>${[code,esc(l.variant)].filter(Boolean).join(' · ')}</small>` : ''}
        <small>${esc(l.cars).replace(/\d{4}–\d{4}/g, '<bdi dir="ltr">$&</bdi>')}</small>
        ${locked?'<small>السعر الأساسي مقفل أثناء العرض</small>':''}
        ${facets.length?`<small>${esc(facets.join(' · '))}</small>`:''}
        <span class="merchant-part-meta"><b>${amount}</b>${brand ? `<span>${brand}</span>` : ''}</span></span>
      <span class="merchant-part-card__tags">${merchantCardTags(l,local)}</span>
    </button>
    <div class="merchant-part-card__footer"><span>${ic('clock',13)}${esc(part.updated)}</span><div>
      <button type="button" class="merchant-part-action merchant-part-action--edit" data-action="merchant-part-edit" data-id="${l.id}">${ic('edit',14)}${action}</button>
      ${manage ? `<button type="button" class="merchant-part-action" data-action="merchant-part-offer" data-id="${l.id}">${locked?'إدارة العرض':'عرض جديد'}</button>` : ''}
      ${draft ? '' : `<button type="button" class="merchant-part-action" data-action="${statusAction}" data-id="${l.id}">${ic(isPublished?'eye':'check',14)}${statusLabel}</button>`}
    </div></div>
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
    permission:{icon:'shield',title:'إدارة القطع للتاجر المقبول',copy:'لا يمكن عرض قطع المتجر قبل قبول صفة التاجر من الإدارة.'}
  };
    const item=states[state]; if(!item)return '';
    if(state==='loading')return `<section class="merchant-parts-loading" role="status" aria-live="polite"><div class="merchant-parts-loading__intro"><i></i><i></i><i></i></div>${[1,2,3].map(()=>'<div class="merchant-parts-loading__row"><i></i><span><b></b><small></small><em></em></span></div>').join('')}<p>عم نحمّل آخر حالة لقطعك…</p></section>`;
  if(state==='offline')return `<div class="merchant-parts-runtime merchant-parts-runtime--offline" role="status"><span>${ic(item.icon,25)}</span><div><b>${item.title}</b><p>${item.copy}</p></div><button type="button" data-action="merchant-parts-retry">تحديث${ic('chev',15)}</button></div>`;
  return `<section class="merchant-parts-state merchant-parts-state--${state}" role="${state==='error'?'alert':'status'}"><span>${ic(item.icon,31)}</span><h2>${item.title}</h2><p>${item.copy}</p><button type="button" class="primary" data-action="${state==='permission'?'account':'merchant-parts-retry'}">${state==='permission'?'راجع حسابك':'إعادة المحاولة'}${ic('chev',17)}</button></section>`;
}

function merchantPartsFiltered(){
  const matches = partSearch.matcher(S.merchantPartsQuery);
  const rows=merchantInventory();
  let list=rows.filter(part=>{
    const l=merchantPartSource(part.id,rows),status=merchantPartOverride(part);
    if(S.merchantPartsFilter!=='all'&&status!==S.merchantPartsFilter)return false;
    return matches(l.oem, [part.source ? l.title : productName(l), ...(l.aliases||[]), l.variant, l.brand, l.origin, l.cars]);
  });
  if(S.merchantPartsSort==='price')list.sort((a,b)=>(merchantListings.shared(b.id)?.price ?? merchantPartSource(b.id,rows).price)-(merchantListings.shared(a.id)?.price ?? merchantPartSource(a.id,rows).price));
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
  const rows=merchantInventory();
  const counts={all:rows.length,published:0,hidden:0,inactive:0,draft:0};
  rows.forEach(part=>counts[merchantPartOverride(part)]++);
  const runtime=S.merchantPartsState==='offline' ? '' : merchantPartsRuntime(S.merchantPartsState);
  return `${merchantStorageError ? `<p class="merchant-parts-storage" role="alert">${esc(merchantStorageError)}</p>` : rows.some(p=>p.source) ? '<p class="merchant-parts-storage">محاكاة المتجر محفوظة في هذا التبويب حتى إغلاقه.</p>' : ''}${runtime||`<section class="merchant-parts-directory" aria-labelledby="merchant-parts-directory-title"><div class="merchant-parts-directory__head"><div><span class="merchant-parts-section-label">كتالوج متجرك · <span data-bulk-total>${merchantPartsFiltered().length}</span> من ${counts.all}</span><h2 id="merchant-parts-directory-title">قطع متجري <em>بلمحة.</em></h2></div>${S.merchantPartsState==='default'?listingBulkUI.trigger('merchant'):''}</div><div class="merchant-parts-tools">${partSearch.field('merchant-parts-search', S.merchantPartsQuery || '', ic('search', 18))}<select id="merchant-parts-sort" aria-label="ترتيب القطع"><option value="recent" ${S.merchantPartsSort==='recent'?'selected':''}>الأحدث</option><option value="price" ${S.merchantPartsSort==='price'?'selected':''}>السعر الأعلى</option><option value="status" ${S.merchantPartsSort==='status'?'selected':''}>حسب الحالة</option></select></div><div class="merchant-parts-filters" role="tablist" aria-label="فلترة قطع المتجر">${[['all','الكل'],['published','منشورة'],['hidden','مخفية'],['inactive','غير فعّالة'],['draft','المسودات']].map(([value,label])=>`<button type="button" role="tab" data-action="merchant-parts-filter" data-value="${value}" aria-selected="${S.merchantPartsFilter===value}">${label}<small>${counts[value]}</small></button>`).join('')}</div>${merchantPartsList()}</section>`}`;
}

let merchantCardReturn = null;
document.addEventListener('click', event => {
  const filter = event.target.closest('.merchant-parts-filters button[data-action="merchant-parts-filter"]');
  if (filter) {
    merchantCardReturn = {stripLeft: filter.parentElement.scrollLeft};
    return;
  }
  const action = event.target.closest('.merchant-part-card button[data-action]');
  if (!action || !['merchant-part-edit', 'merchant-part-toggle'].includes(action.dataset.action)) return;
  const buttons = [...action.closest('.merchant-part-card').querySelectorAll('button')];
  merchantCardReturn = {
    id: action.dataset.id,
    index: buttons.indexOf(action),
    top: document.querySelector('#screen').scrollTop,
    stripLeft: document.querySelector('.merchant-parts-filters')?.scrollLeft || 0
  };
}, true);

function merchantPartsPage(){
  if (merchantCardReturn) {
    const {id, index, stripLeft, top} = merchantCardReturn;
    merchantCardReturn = null;
    requestAnimationFrame(() => {
      const strip = document.querySelector('.merchant-parts-filters');
      if (!strip) return;
      strip.scrollLeft = stripLeft;
      const button = id && document.querySelectorAll(`.merchant-part-card button[data-id="${CSS.escape(id)}"]`)[index];
      const target = button || strip.querySelector('[aria-selected="true"]');
      if (button) document.querySelector('#screen').scrollTop = top;
      target?.focus({preventScroll: true});
      target?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    });
  }
  const state=S.merchantPartsState;
  if(state==='permission'||!S.store||!S.logged) return `${merchantPartsHeader()}<main class="merchant-parts-page">${merchantPartsRuntime('permission')}</main>`;
  // The demo inventory belongs to nash. Never pass its rows to a different seller.
  if (previewParams.has('merchant') && (previewParams.get('merchant')!=='nash' || previewParams.getAll('merchant').length!==1)) {
    const content=listingInquiry.merchant() || merchantPartsRuntime(state==='default'?'permission':state);
    return `${merchantPartsHeader()}<main class="merchant-parts-page">${content}</main>`;
  }
  return `${merchantPartsHeader()}<main class="merchant-parts-page"><section class="merchant-parts-intro"><div><h2>قطع متجري، <em>جاهزة للعرض.</em></h2><p>أضف القطعة أو عدّل بياناتها وتحكّم بظهورها للزبون من مكان واحد.</p></div><button type="button" class="merchant-parts-add" data-action="merchant-part-add">${ic('plus',18)}إضافة قطعة</button></section>${merchantPartsEligibility()}${state==='offline'?merchantPartsRuntime('offline'):''}<section class="merchant-parts-name-request"><span class="merchant-parts-name-request__icon">${ic('search',20)}</span><div><b>ما لقيت اسم القطعة بالقائمة؟</b><small>اطلب إضافته للإدارة بدون وعد بمدة محددة.</small></div><button type="button" data-action="merchant-name-request" aria-label="اطلب اسم قطعة جديد">${ic('chev',17)}</button></section>${merchantPartsListMarkup()}</main>`;
}

function refreshMerchantPartsResults(){
  const root=document.querySelector('.merchant-parts-directory');
  const current=root?.querySelector('#merchant-parts-list, .merchant-parts-empty');
  if(!root||!current)return;
  const wrapper=document.createElement('div');
  wrapper.innerHTML=merchantPartsList();
  const total=root.querySelector('[data-bulk-total]');
  if (total) total.textContent=wrapper.querySelectorAll('[data-part-card]').length;
  const next=wrapper.firstElementChild;
  if(next)current.replaceWith(next);
}

listingBulkUI.register('merchant',{
  allowed:()=>S.page==='merchant-parts' && S.logged && S.store && S.merchantPartsState==='default'
    && (!previewParams.has('merchant') || previewParams.get('merchant')==='nash' && previewParams.getAll('merchant').length===1),
  ids:()=>merchantPartsFiltered().map(p=>p.id),
  scope:()=>[S.merchantPartsQuery,document.querySelector('.merchant-parts-filters [aria-selected=true]')?.firstChild.textContent].filter(Boolean).join(' · '),
  refresh:()=>{
    const left=document.querySelector('.merchant-parts-filters')?.scrollLeft || 0;
    paint(true);
    const strip=document.querySelector('.merchant-parts-filters');
    if(strip)strip.scrollLeft=left;
  }
});
