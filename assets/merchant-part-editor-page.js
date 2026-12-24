'use strict';

// MER-05 is the merchant's focused editor for a controlled part catalogue.
// Official part name/OEM and catalogue fitment data stay controlled by Spary lists.
const MERCHANT_EDITOR_ORIGINS = ['الأردن','كوريا','اليابان','تايوان','الصين','ألمانيا','الإمارات','تركيا','الولايات المتحدة'];
const MERCHANT_EDITOR_WARRANTIES = ['بلا كفالة','يومان','3 أيام','أسبوع','أسبوعان','15 يومًا','شهر','3 أشهر','6 أشهر','سنة'];
const MERCHANT_EDITOR_MANUFACTURERS = ['Mobis','Mando','Bosch','Denso','Valeo','Mahle','NGK','Gates','HQ'];
const merchantEditorEsc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));

let merchantEditorDraft = null;
let merchantEditorKey = '';
let merchantEditorFeedback = null;
let merchantEditorFormError = '';
let merchantEditorNameQuery = '';
let merchantEditorNameOpen = false;
let merchantEditorActiveTab = 'details';

function merchantEditorMode(){
  const params = new URLSearchParams(location.search);
  return S.merchantPartEditorMode || params.get('mode') || 'add';
}
function merchantEditorId(){
  const params = new URLSearchParams(location.search);
  return Number(S.merchantPartEditorId ?? params.get('id') ?? 0) || 0;
}
function merchantEditorPart(){
  const id = merchantEditorId();
  return id ? L.find(part => part.id === id) : null;
}
let merchantEditorCategory = '';
let merchantEditorManualOnly = false;
let merchantEditorPending = null;
let merchantEditorTabOffset = 0;

function merchantEditorDefault(mode,part){
  const item = part ? listingIdentity.fromPart(part) : listingIdentity.find('name|' + S.merchantPartEditorPrefillName);
  return {
    name:item?.name.id || '', reference:item?.key || '', manual:!!item?.manual, variant:item?.variant || '',
    condition:part?.cond || 'new', originality:['agency','original'].includes(part?.auth) ? 'original' : 'commercial',
    brand:part?.brand || '', origin:part?.origin || '', mk:item?.mk || '', md:item?.md || '',
    years:item?.years || '', manufacturer:part?.manufacturer || part?.company || '',
    universal:part?.universal===true || /كل السيارات|معظم سيارات|مقاس عام/.test(part?.cars || ''), special:!!part?.special, oem:item?.oem || '', sellerCode:'',
    price:part ? String(part.price ?? '') : '', warranty:part?.war || '',
    description:part?.desc || '', photos:part ? [photo(part)] : [], video:part?.video || '', saved:false
  };
}
function merchantEditorEnsureDraft(){
  const id=merchantEditorId(), key=merchantEditorMode()+':'+id;
  if (merchantEditorDraft && merchantEditorKey === key) return merchantEditorDraft;
  const previousToast=document.getElementById('toast');
  if(previousToast) previousToast.hidden=true;
  merchantEditorKey=key;
  merchantEditorSession={id,busy:false,destination:'',detached:false};
  merchantEditorPending=null;
  merchantEditorTabOffset=0;
  merchantEditorNameOpen=false;
  merchantEditorFeedback=null;
  merchantEditorFormError='';
  let record=null;
  const base=MERCHANT_PARTS.find(part=>part.id===id);
  if (id && merchantEditorAllowed()) {
    try {
      const branch=merchantListings.all().find(row=>row.sourceId===id && row.status==='draft');
      record=merchantListings.read(branch?.id || id);
      if (branch && record) {
        merchantEditorSession.id=record.id;
        merchantEditorSession.resumed=true;
      }
    }
    catch(error){ merchantEditorSession.unavailable=error.message; }
    if(!record && !base) merchantEditorSession.unavailable ||= 'لم نتمكّن من العثور على هذه القطعة. ارجع إلى قطع متجري.';
  }
  merchantEditorCategory=record?.category || '';
  merchantEditorManualOnly=!!record?.manualOnly;
  merchantEditorNameQuery=record?.query || '';
  merchantEditorActiveTab=record?.tab || 'details';
  merchantEditorDraft=record?.draft || merchantEditorDefault(merchantEditorMode(),base?merchantEditorPart():null);
  const sourceId=record?.sourceId || id;
  try {
    const locked=merchantListings.lock(sourceId);
    merchantEditorSession.priceLocked=!!locked;
    merchantEditorSession.sourceId=sourceId;
    if (locked) merchantEditorSession.pendingPrice=merchantEditorDraft.price;
    const original=locked?.original ?? (record?.status!=='draft' ? merchantListings.shared(sourceId)?.price : null);
    if (original) merchantEditorDraft.price=Number(original).toFixed(3);
  } catch (error) { merchantEditorSession.unavailable=error.message; }
  merchantEditorSession.existing=!!(record?.sourceId || (id && (record || base)?.status!=='draft'));
  merchantEditorSession.videoExpired=!!record?.videoExpired;
  if (S.merchantPartEditorPrefillName) S.merchantPartEditorPrefillName='';
  window.listingFitment.summary(merchantEditorDraft);
  if(merchantEditorDraft.name) listingDetails.init(merchantEditorDraft);
  merchantEditorSession.initial=structuredClone(merchantEditorSnapshot());
  return merchantEditorDraft;
}
function merchantEditorHeader(mode, part){
  return '<header class="merchant-editor-header merchant-surface-header" data-merchant-editor-header>' +
    '<button class="merchant-editor-header__back merchant-surface-header__back" type="button" data-action="merchant-editor-back" aria-label="رجوع">' + ic('back',21) + '</button>' +
    '<div class="merchant-surface-header__brand" aria-label="Spary">' + (typeof LOCKUP === 'string' ? LOCKUP : 'Spary') + '</div>' +
    '<div class="merchant-surface-header__actions">' + (typeof notificationButton === 'function' ? notificationButton(true) : '') + '</div>' +
  '</header>';
}

function merchantEditorControl(label, html, hint, required, id){
  return '<label class="merchant-editor-field' + (required ? ' is-required' : '') + '"' + (id ? ' for="' + id + '"' : '') + '><span class="merchant-editor-field__label">' + label + (required ? '<i>مطلوب</i>' : '') + '</span>' + html + (hint ? '<small class="merchant-editor-field__hint">' + hint + '</small>' : '') + '</label>';
}
function merchantEditorSelect(id, value, options, placeholder){
  return '<select id="' + id + '" data-editor-field="' + id.replace('merchant-editor-','') + '" aria-label="' + id + '"><option value="">' + (placeholder || 'اختَر') + '</option>' + options.map(option => {
    const item = typeof option === 'string' ? {value:option,label:option} : option;
    return '<option value="' + merchantEditorEsc(item.value) + '"' + (String(value) === String(item.value) ? ' selected' : '') + '>' + merchantEditorEsc(item.label) + '</option>';
  }).join('') + '</select>';
}
function merchantEditorManufacturerSelect(value){
  const options = [...new Set([value, ...MERCHANT_EDITOR_MANUFACTURERS].filter(Boolean))];
  return merchantEditorSelect('merchant-editor-manufacturer',value,options,'اختياري — اختَر الشركة المصنعة');
}
function merchantNameOptions(value,suggest=false){
  const {refs,named,near,exact} = listingIdentity.search(value);
  const options = partSearch.isCode(value) ? refs : exact.length ? exact : named.length ? named : suggest ? near : [];
  return {exact:exact.length>0,options};
}
function merchantNameMeta(name,oem,key){
  const v = listingIdentity.find(key);
  return v ? merchantEditorReferenceMeta(v) : merchantEditorEsc(name.name);
}
function merchantEditorReferenceMeta(v){
  const e = merchantEditorEsc;
  if (v.manual) return [e(listingIdentity.category(v.name.id)),'الاسم فقط · بلا رقم أو سيارة'].filter(Boolean).join(' · ');
  return [v.oem && '<bdi dir="ltr">'+e(v.oem)+'</bdi>', v.brand && '<bdi>'+e(v.brand)+'</bdi>',
    e(v.variant), e(listingIdentity.vehicle(v)).replace(/\d{4}–\d{4}/g,'<bdi dir="ltr">$&</bdi>')].filter(Boolean).join(' · ');
}
function merchantEditorChooseName(key, confirmed=false){
  const next = listingIdentity.find(key);
  if (!next) return;
  const draft = merchantEditorDraft;
  const changed = draft.reference !== key;
  if (changed && draft.reference && !confirmed) {
    merchantEditorPending = next;
    merchantEditorNameOpen = false;
    return;
  }
  if (changed) {
    if (confirmed && (merchantEditorSession.existing || merchantListings.shared(merchantEditorSession.sourceId))) merchantEditorSession.detached = true;
    merchantEditorSession.videoExpired=false;
    window.listingMedia.clear(draft);
    merchantEditorDraft = {...merchantEditorDefault('add',null), name:next.name.id, reference:key,
      manual:next.manual, oem:next.oem, brand:next.brand, variant:next.variant,
      mk:next.mk,md:next.md,years:next.years,universal:false};
    merchantEditorActiveTab = next.manual ? 'details' : 'pricing';
    merchantEditorTabOffset = 0;
  }
  merchantEditorPending = null;
  merchantEditorFeedback = null;
  merchantEditorFormError = '';
  merchantEditorNameOpen = false;
  merchantEditorNameQuery = '';
  merchantEditorManualOnly = false;
  merchantEditorCategory = '';
}

function merchantEditorNameResults(){
  const q = merchantEditorNameQuery.trim(), e = merchantEditorEsc;
  const {refs,named,near} = listingIdentity.search(q,merchantEditorCategory,merchantEditorManualOnly);
  const line = v => {
    const active = v.key === merchantEditorDraft.reference;
    return `<button type="button" class="listing-option${active?' is-current':''}" data-action="merchant-editor-name-select" data-value="${e(v.name.id)}" data-key="${e(v.key)}" data-oem="${e(v.oem)}">
      <span class="listing-option-icon">${ic(v.manual?'tag':'box',18)}</span><span><b>${e(v.name.name)}</b><small>${merchantEditorReferenceMeta(v)}</small></span>${ic(active?'check':'chev',16)}</button>`;
  };
  const group = (label,list) => list.length ? `<section class="listing-group"><h3>${label}</h3>${list.map(line).join('')}</section>` : '';
  const code = partSearch.isCode(q);
  const options = merchantEditorManualOnly || q ? named : [];
  const ambiguous = code && refs.length>1;
  const request = !code && q && !named.length && !refs.length;
  const catalogGroup = group(code && refs.length===1?'من كتالوج Spary':'نسخ من الكتالوج',refs);
  const manualGroup = group(merchantEditorManualOnly?'الأسماء المعتمدة':'إدخال يدوي بالاسم فقط',options);
  return (ambiguous ? '<p class="listing-hint" role="status">أكثر من نسخة تحمل هذا الرقم. اختَر النسخة المطابقة لقطعتك.</p>' : '') +
    (!refs.length && !options.length ? '<p class="listing-hint" role="status">'+
      (merchantEditorCategory ? 'لا توجد مطابقة في هذه الفئة. جرّب كلّ الفئات.' :
       code ? 'لم نجد هذا الرقم. ابحث بالاسم وتابع يدويًا، فالرقم اختياري.' : 'لم نجد الاسم في القائمة. تأكد من الكتابة أو اطلب إضافته.')+'</p>' : '') +
    (request ? '<button type="button" class="listing-request" data-action="merchant-editor-name-request">اطلب إضافة الاسم للإدارة '+ic('chev',15)+'</button>' : '') +
    group('أسماء قريبة',near) +
    (merchantEditorManualOnly ? manualGroup+catalogGroup : catalogGroup+manualGroup);
}
function merchantEditorNamePicker(){
  const filter = Object.entries(listingIdentity.categories).map(([value,label])=>`<option value="${value}"${value===merchantEditorCategory?' selected':''}>${label}</option>`).join('');
  return `<section class="merchant-editor-card listing-search">
    <div class="listing-search-head"><h2>اختَر القطعة</h2>${merchantEditorDraft.reference?'<button type="button" data-action="merchant-editor-change-cancel">رجوع</button>':''}</div>
    <div class="listing-switch"><button type="button" aria-pressed="${!merchantEditorManualOnly}" data-action="merchant-editor-catalog">من الكتالوج</button><button type="button" aria-pressed="${merchantEditorManualOnly}" data-action="merchant-editor-manual">إدخال يدوي</button></div>
    ${partSearch.field('merchant-editor-name-search',merchantEditorNameQuery,ic('search',18))}
    <label class="listing-category">${ic('filter',16)}<select id="merchant-editor-category" aria-label="تصفية حسب الفئة"><option value="">كل الفئات</option>${filter}</select></label>
    ${!merchantEditorDraft.reference?`<div class="merchant-search-save"><button type="button" data-action="merchant-editor-save-draft">حفظ كمسودة</button><small>يمكنك حفظ البحث قبل الاختيار حتى إغلاق التبويب.</small></div>`:''}
    <div id="merchant-editor-name-results">${merchantEditorNameResults()}</div>
  </section>`;
}
function merchantEditorIdentity(draft){
  const e = merchantEditorEsc;
  if (merchantEditorPending) {
    const next=merchantEditorPending;
    return `<section class="merchant-editor-card listing-review" tabindex="-1" aria-labelledby="listing-review-title">
      <h2 id="listing-review-title">تغيير القطعة؟</h2>
      <div><small>القطعة الحالية</small><b>${e(listingIdentity.byId(draft.name)?.name)}</b><p>${merchantEditorReferenceMeta(draft)}</p></div>
      <div><small>الاختيار الجديد</small><b>${e(next.name.name)}</b><p>${merchantEditorReferenceMeta(next)}</p></div>
      ${merchantEditorSession.existing ? '<p>يبدأ صنف آخر بإعلان جديد. لن تستبدل القطعة المنشورة.</p>' : ''}
      <p>ستبدأ بيانات جديدة لهذا الصنف. لن ينتقل السعر${draft.price?' ('+e(draft.price)+' د.أ)':''} أو الكفالة أو العروض أو الصور${draft.photos.length?' ('+draft.photos.length+')':''} أو الفيديو أو التوافق أو التفاصيل التي أدخلتها.</p>
      <button type="button" class="merchant-editor-primary" data-action="merchant-editor-change-accept">تأكيد تغيير القطعة</button>
      <button type="button" class="merchant-editor-secondary" data-action="merchant-editor-change-cancel">إلغاء التغيير</button>
    </section>`;
  }
  if (merchantEditorNameOpen || !draft.name) return merchantEditorNamePicker();
  const name = listingIdentity.byId(draft.name);
  const category = listingDetails.primaryLabel(draft);
  const fitment = window.listingFitment.summary(draft);
  const headline = [draft.oem && '<bdi dir="ltr">'+e(draft.oem)+'</bdi>',draft.brand && '<bdi>'+e(draft.brand)+'</bdi>',e(draft.variant)].filter(Boolean).join(' · ');
  return `<section class="merchant-editor-card listing-summary" aria-label="القطعة المختارة">
    <div><small>${draft.manual?'إدخال يدوي · اسم معتمد':'كتالوج Spary'}${category?' · '+e(category):''}</small>
    <h2>${e(name?.name)}</h2><p>${headline}</p></div>
    <button type="button" class="merchant-editor-combobox" data-action="merchant-editor-name-toggle">تغيير</button>
    <small class="listing-source">${e(fitment).replace(/\d{4}–\d{4}/g,'<bdi dir="ltr">$&</bdi>')} · ${window.listingMedia.hasCover(draft)?'صورة رئيسية مضافة':draft.manual?'صورة رئيسية مطلوبة':'صورك اختيارية'}${draft.special?' · شحن خاص':''}</small>
  </section>`;
}
function merchantEditorOriginalityLabel(draft){
  return draft.condition === 'used' ? 'بلدي' : 'نخب أول';
}

function merchantEditorBasicBlock(draft,fields){
  return '<section class="merchant-editor-card" aria-labelledby="merchant-editor-basic-title">' +
    '<div class="merchant-editor-section-head"><div><h2 id="merchant-editor-basic-title">تفاصيل القطعة</h2></div><span class="merchant-editor-section-count">أساسي</span></div>' +
    (draft.manual ? merchantEditorControl('رقم القطعة','<input id="merchant-editor-seller-code" data-editor-field="sellerCode" dir="ltr" maxlength="60" value="' + merchantEditorEsc(draft.sellerCode) + '" placeholder="اختياري">','رقم تضيفه أنت، ولا يغيّر مرجع الكتالوج.',false,'merchant-editor-seller-code') : '') +
    fields.brand +
    '<div class="merchant-editor-segment-field"><span class="merchant-editor-field__label">حالة القطعة<i>مطلوب</i></span><div class="merchant-editor-segment" role="radiogroup" aria-label="حالة القطعة"><button type="button" role="radio" aria-checked="' + (draft.condition === 'new') + '" class="' + (draft.condition === 'new' ? 'is-selected' : '') + '" data-editor-choice="condition" data-value="new">جديدة</button><button type="button" role="radio" aria-checked="' + (draft.condition === 'used') + '" class="' + (draft.condition === 'used' ? 'is-selected' : '') + '" data-editor-choice="condition" data-value="used">مستعملة</button></div></div>' +
    '<div class="merchant-editor-segment-field"><span class="merchant-editor-field__label">الأصالة</span><div class="merchant-editor-segment" role="radiogroup" aria-label="أصالة القطعة"><button type="button" role="radio" aria-checked="' + (draft.originality === 'original') + '" class="' + (draft.originality === 'original' ? 'is-selected' : '') + '" data-editor-choice="originality" data-value="original">أصلي</button><button type="button" role="radio" aria-checked="' + (draft.originality === 'commercial') + '" class="' + (draft.originality === 'commercial' ? 'is-selected' : '') + '" data-editor-choice="originality" data-value="commercial">تجاري</button><button type="button" role="radio" aria-checked="' + (draft.originality === 'aftermarket') + '" class="' + (draft.originality === 'aftermarket' ? 'is-selected' : '') + '" data-editor-choice="originality" data-value="aftermarket">' + merchantEditorOriginalityLabel(draft) + '</button></div></div>' +
    (draft.originality === 'original' ? '<p class="merchant-editor-field__hint">وصف القطعة بأنها أصلية لا يمنح شارة الوكالة.</p>' : '') +
    '</section>';
}

function merchantEditorExtraDetails(draft){
  return '<section class="merchant-editor-card" aria-labelledby="merchant-editor-extra-title">' +
    '<div class="merchant-editor-section-head"><h2 id="merchant-editor-extra-title">تفاصيل إضافية</h2><span class="merchant-editor-section-count">اختيارية</span></div>' +
    merchantEditorControl('الشركة المصنّعة',merchantEditorManufacturerSelect(draft.manufacturer),'قد تختلف عن ماركة القطعة.',false,'merchant-editor-manufacturer') +
    merchantEditorControl('بلد الصنع',merchantEditorSelect('merchant-editor-origin',draft.origin,[...new Set([draft.origin,...MERCHANT_EDITOR_ORIGINS].filter(Boolean))],'اختَر الدولة'),'',false,'merchant-editor-origin') +
    '</section>';
}

function merchantEditorWarranty(draft){
  const e=merchantEditorEsc;
  const current=draft.customWarranty?'custom':draft.warranty;
  const choices=[...new Set([...MERCHANT_EDITOR_WARRANTIES,current].filter(value=>value&&value!=='custom'))];
  const options=choices.map(value=>`<option${current===value?' selected':''}>${e(value)}</option>`).join('');
  return `<label class="merchant-editor-field"><span class="merchant-editor-field__label">الكفالة</span>
    <select id="merchant-editor-warranty"><option value="">اختَر</option>${options}<option value="custom"${current==='custom'?' selected':''}>مدة أخرى</option></select>
  </label>`;
}
function merchantEditorCustomWarranty(draft){
  if(!draft.customWarranty) return '';
  return `<div class="merchant-editor-field-grid merchant-editor-field-grid--price">
    <label class="merchant-editor-field"><span class="merchant-editor-field__label">مدة الكفالة</span>
      <input id="merchant-editor-duration" type="number" inputmode="numeric" min="1" step="1" dir="ltr" value="${merchantEditorEsc(draft.warrantyCount)}"></label>
    <label class="merchant-editor-field"><span class="merchant-editor-field__label">الوحدة</span><select id="merchant-editor-duration-unit">
      ${['يوم','أسبوع','شهر','سنة'].map(unit=>`<option${draft.warrantyUnit===unit?' selected':''}>${unit}</option>`).join('')}
    </select></label></div>`;
}
function merchantEditorUpdateWarranty(draft){
  const count=Number(draft.warrantyCount);
  const unit=draft.warrantyUnit || 'يوم';
  const units={'يوم':['يومان','أيام','يومًا'],'أسبوع':['أسبوعان','أسابيع','أسبوعًا'],'شهر':['شهران','أشهر','شهرًا'],'سنة':['سنتان','سنوات','سنة']};
  draft.warranty=!(count>0&&Number.isInteger(count)) ? '' : count===1 ? unit : count===2 ? units[unit][0] : count+' '+(count<=10 ? units[unit][1] : units[unit][2]);
}
function merchantEditorCommercialBlock(draft){
  const locked=merchantEditorSession.priceLocked && !merchantEditorSession.detached;
  return '<section class="merchant-editor-card" aria-labelledby="merchant-editor-commercial-title">' +
    '<div class="merchant-editor-section-head"><div><h2 id="merchant-editor-commercial-title">السعر والكفالة</h2></div></div>' +
    '<div class="merchant-editor-field-grid merchant-editor-field-grid--price">' +
      merchantEditorControl('السعر','<div class="merchant-editor-input-with-suffix"><input id="merchant-editor-price" data-editor-field="price" type="number" min="0.001" step="0.001" inputmode="decimal" ' + (locked?'readonly ':'') + ' value="' + merchantEditorEsc(draft.price) + '" placeholder="0.000" dir="ltr" required aria-required="true"><span>د.أ</span></div>',locked?'السعر مقفل حتى إيقاف العرض أو انتهائه.':'السعر قبل أي عرض، حتى ثلاث خانات عشرية.',true,'merchant-editor-price') +
      merchantEditorWarranty(draft) +
    '</div>' + merchantEditorCustomWarranty(draft) +
    '<label class="merchant-editor-special"><input type="checkbox" id="merchant-editor-special" ' + (draft.special?'checked':'') + '><span>تحتاج شحنًا خاصًا<small>لتجهيز نقل القطع الكبيرة دون زيادة الأجرة بسبب الحجم.</small></span></label>' +
  '</section>';
}

function merchantEditorDescriptionBlock(draft){
  return '<section class="merchant-editor-card merchant-editor-description-card" aria-labelledby="merchant-editor-description-title">' +
    '<div class="merchant-editor-section-head"><div><h2 id="merchant-editor-description-title">أضف التفاصيل التي يحتاجها الزبون.</h2></div></div>' +
    merchantEditorControl('وصف القطعة','<textarea id="merchant-editor-description" data-editor-field="description" maxlength="240" placeholder="مثال: فحمات أمامية أصلية، علبة مغلقة، تركب على أفانتي MD…">' + merchantEditorEsc(draft.description) + '</textarea><span class="merchant-editor-character-count" id="merchant-editor-description-count">' + String(draft.description || '').length + ' / 240</span>','اختياري. لا تكتب رقم هاتف أو رابط تواصل.',false,'merchant-editor-description') +
  '</section>';
}

function merchantEditorMediaBlock(draft){
  return window.listingMedia.render(draft,draft.manual,merchantEditorRender);
}

function merchantEditorTabs(){
  const tabs = [['details','التفاصيل'],['fitment','التوافق'],['media','الوسائط'],['pricing','السعر']];
  return '<div class="merchant-editor-tabs" role="tablist" aria-label="أقسام بيانات القطعة">' + tabs.map(([value,label]) => '<button type="button" role="tab" class="merchant-editor-tab' + (merchantEditorActiveTab === value ? ' is-active' : '') + '" aria-selected="' + (merchantEditorActiveTab === value) + '" aria-controls="merchant-editor-panel-' + value + '" data-action="merchant-editor-tab" data-value="' + value + '">' + label + '</button>').join('') + '</div>';
}

function merchantEditorSwitchTab(tab){
  merchantEditorReadForm();
  merchantEditorFeedback = null;
  merchantEditorFormError = '';
  merchantEditorActiveTab = tab;
  merchantEditorRender();
  document.querySelector('.merchant-editor-tab.is-active')?.focus({preventScroll:true});
  document.querySelector('.listing-summary')?.scrollIntoView({block:'start',behavior:'instant'});
}
function merchantEditorTabPanel(draft){
  if (merchantEditorActiveTab === 'fitment') return '<section id="merchant-editor-panel-fitment" class="merchant-editor-tab-panel" role="tabpanel" aria-label="توافق السيارة">' + window.listingFitment.render(draft,merchantEditorRender,()=>merchantEditorSwitchTab('media')) + '</section>';
  if (merchantEditorActiveTab === 'media') return '<section id="merchant-editor-panel-media" class="merchant-editor-tab-panel" role="tabpanel" aria-label="الصور والفيديو">' + merchantEditorMediaBlock(draft) + '</section>';
  if (merchantEditorActiveTab === 'pricing') return '<section id="merchant-editor-panel-pricing" class="merchant-editor-tab-panel" role="tabpanel" aria-label="السعر والكفالة">' + merchantEditorCommercialBlock(draft) + '</section>';
  const fields=listingDetails.render(draft,merchantEditorRender,merchantEditorCommit);
  return '<section id="merchant-editor-panel-details" class="merchant-editor-tab-panel" role="tabpanel" aria-label="تفاصيل القطعة">' + merchantEditorBasicBlock(draft,fields) + fields.fields + merchantEditorExtraDetails(draft) + merchantEditorDescriptionBlock(draft) + '</section>';
}

function merchantEditorFeedbackMarkup(){
  if (!merchantEditorFeedback) return '';
  const type = merchantEditorFeedback.type || 'good';
  return '<div class="merchant-editor-feedback merchant-editor-feedback--' + type + '" role="' + (type === 'error' ? 'alert' : 'status') + '">' + ic(type === 'error' ? 'alert' : type === 'offline' ? 'info' : 'check',18) + '<span>' + merchantEditorEsc(merchantEditorFeedback.text) + '</span></div>';
}
let merchantEditorSession = null;
const merchantEditorOffline = () => S.merchantPartEditorState === 'offline' || S.merchantPartsState === 'offline' || previewMerchantPartsState === 'offline' || !navigator.onLine;
const merchantEditorAllowed = () => S.store && S.logged && S.merchantPartsState !== 'permission' && previewMerchantPartsState !== 'permission' && !['permission','loading','error'].includes(S.merchantPartEditorState);

function merchantEditorSnapshot(){
  const d=merchantEditorDraft;
  return {
    'البحث':[merchantEditorNameQuery,merchantEditorCategory,merchantEditorManualOnly],
    'هوية القطعة':[d.reference,d.sellerCode,d.brand,d.brandLocal,d.variant],
    'الحالة والأصالة':[d.condition,d.originality],
    'التفاصيل':[d.manufacturer,d.origin,d.description,d.primaryCategory,d.extraCategories,d.specs],
    'التوافق':[d.universal,d.fitments,d.pausedFitments,d.fitmentEdit],
    'الوسائط':[d.photos,d.video],
    'السعر والكفالة والشحن':[d.price,d.warranty,d.customWarranty,d.warrantyCount,d.warrantyUnit,d.special]
  };
}
function merchantEditorChanges(){
  const now=merchantEditorSnapshot(), saved=merchantEditorSession.initial;
  return Object.keys(now).filter(key=>JSON.stringify(now[key])!==JSON.stringify(saved[key]));
}

function merchantEditorLeavePrompt(){
  const changed=merchantEditorChanges();
  return `<section class="merchant-editor-card listing-review merchant-exit" tabindex="-1" role="region" aria-labelledby="merchant-leave-title">
    <h2 id="merchant-leave-title">تغييرات غير محفوظة</h2>
    <p>عدّلت ${changed.join('، ')}. يمكنك حفظ ما أدخلته حتى لو لم يكتمل الإعلان.</p>
    <small>${merchantEditorSaveNote()}</small>
    <button type="button" class="merchant-editor-primary" data-action="merchant-editor-leave-save">حفظ المسودة والمغادرة</button>
    <button type="button" class="merchant-editor-secondary" data-action="merchant-editor-leave-stay">متابعة التحرير</button>
    <button type="button" class="merchant-editor-secondary merchant-discard" data-action="merchant-editor-leave-discard">مغادرة دون حفظ التغييرات</button>
  </section>`;
}
function merchantEditorFinish(id=0,message=''){
  merchantEditorDraft=null;
  merchantEditorSession=null;
  if(S.back.at(-1)?.page==='merchant-parts') back();
  else go('merchant-parts',{merchantPartEditorState:'default'},false);
  if(id) merchantListings.reveal(id);
  if(message) toast(message);
}
function merchantEditorGuardTap(point){
  if (!point) return;
  // A repeated tap at the same position must not activate the newly exposed card.
  const guard=event=>{
    if (event.detail && S.page==='merchant-parts' && Math.hypot(event.clientX-point.x,event.clientY-point.y)<16) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    window.removeEventListener('click',guard,true);
  };
  window.addEventListener('click',guard,true);
  setTimeout(()=>window.removeEventListener('click',guard,true),460);
}
function merchantEditorLeave(destination){
  if(merchantEditorSession?.busy) return;
  if(!merchantEditorSession || !merchantEditorAllowed() || merchantEditorSession.unavailable){
    merchantEditorFinish();
    return;
  }
  if(merchantEditorPending || (merchantEditorNameOpen && merchantEditorDraft.reference)){
    merchantEditorCancelChange();
    return;
  }
  if(merchantEditorSession.destination){
    merchantEditorStay();
    return;
  }
  merchantEditorReadForm();
  merchantEditorSession.destination=destination;
  if(!merchantEditorChanges().length) { merchantEditorFinish(); return; }
  merchantEditorSession.top=document.querySelector('#screen').scrollTop;
  merchantEditorFormError='';
  merchantEditorRender();
}
function merchantEditorStay(){
  merchantEditorSession.destination='';
  merchantEditorFormError='';
  merchantEditorRender();
  document.querySelector('#screen').scrollTop=merchantEditorSession.top || 0;
  const control=document.querySelector('.merchant-editor-tab.is-active,#merchant-editor-name-search');
  control?.focus({preventScroll:true});
}
function merchantEditorSaveNote(){
  const original=merchantEditorSession.existing && !merchantEditorSession.detached;
  return (original?'تبقى النسخة المنشورة دون تغيير عند حفظ المسودة. ':'') +
    'الحفظ داخل تبويب المعاينة حتى إغلاقه.' + (merchantEditorDraft.video?' أعد اختيار الفيديو بعد تحديث الصفحة.':'');
}
function merchantEditorSummary(draft){
  const e=merchantEditorEsc;
  const price=draft.price && Number(draft.price)>0 ? '<bdi dir="ltr">'+e(Number(draft.price).toFixed(3))+'</bdi> د.أ' : 'أضف السعر';
  const name=listingIdentity.byId(draft.name)?.name || '';
  const grade=draft.originality==='original'?'أصلي':draft.originality==='aftermarket'?merchantEditorOriginalityLabel(draft):'تجاري';
  const fit=draft.universal ? 'قطعة عامة' : draft.fitments?.length ? draft.fitments.map(row=>listingIdentity.vehicle(row)).join(' • ') : 'غير محدّد';
  const code=draft.oem||draft.sellerCode;
  const spec=[code && '<bdi dir="ltr">'+e(code)+'</bdi>', draft.brand&&'<bdi>'+e(draft.brand)+'</bdi>',e(draft.variant),
    draft.condition==='used'?'مستعملة':'جديدة',grade].filter(Boolean).join(' · ');
  const photos=draft.photos.length ? 'الصور المضافة ('+draft.photos.length+')' : draft.manual?'تحتاج صورة رئيسية':'بلا صور منك';
  return `<div class="merchant-preview-head"><h3>مراجعة الإعلان</h3><span>معاينة خاصة</span></div>
    <div class="merchant-preview-item"><div><b>${e(name)}</b><p>${spec}</p></div><strong>${price}</strong></div>
    <dl>
      <div><dt>التوافق</dt><dd>${e(fit).replace(/\d{4}(?:(?:–|،\s*)\d{4})*/g,'<bdi dir="ltr">$&</bdi>')}${draft.condition==='used'?' · غير مؤكّد':''}${draft.fitmentEdit?' · تعديل غير معتمد':''}</dd></div>
      <div><dt>الوسائط</dt><dd>${photos}${draft.video?' · فيديو محلي':''}</dd></div>
      <div><dt>الكفالة</dt><dd>${e(draft.warranty || 'غير محدّدة')}</dd></div>
      <div><dt>الشحن</dt><dd>${draft.special?'خاص دون زيادة بسبب الحجم':'عادي'}</dd></div>
    </dl>${draft.photos.length?'<small>الصور الجديدة لا تظهر للمشتري قبل المراجعة.</small>':''}`;
}
function merchantEditorFooter(draft){
  const off=merchantEditorOffline();
  const update=merchantEditorSession.existing&&!merchantEditorSession.detached;
  return `<section class="merchant-editor-card merchant-preview" id="merchant-editor-summary">${merchantEditorSummary(draft)}</section>
    <footer class="merchant-editor-actions merchant-save">
      <p>${merchantEditorSaveNote()} النشر تجريبي فقط.</p>
      ${off?'<p class="merchant-save-offline">النشر غير متاح دون اتصال. يمكنك حفظ مسودة.</p>':''}
      <div class="merchant-editor-actions__buttons">
        <button type="button" class="merchant-editor-secondary" data-action="merchant-editor-save-draft">حفظ كمسودة</button>
        <button type="button" class="merchant-editor-primary" data-action="merchant-editor-publish"${off?' disabled':''}>${update?'تأكيد التحديث':'تأكيد النشر'}${ic('chev',15)}</button>
      </div>
    </footer>`;
}
function merchantEditorSyncSummary(){
  const panel=document.getElementById('merchant-editor-summary');
  if(panel) panel.innerHTML=merchantEditorSummary(merchantEditorDraft);
}

async function merchantEditorSave(publish,event){
  const session=merchantEditorSession;
  const point=event?.detail?{x:event.clientX,y:event.clientY}:null;
  if (!session || session.busy || session.unavailable || merchantEditorPending) return;
  merchantEditorReadForm();
  if(!merchantEditorAllowed() || (publish && merchantEditorOffline())){
    merchantEditorFormError=publish && merchantEditorOffline()?'لا يمكن النشر دون اتصال. احفظ مسودة للمتابعة لاحقًا.':'لا تملك صلاحية تعديل هذه القطعة.';
    merchantEditorRender(true);
    return;
  }
  if (publish && (merchantEditorNameOpen || !merchantEditorDraft.reference || !merchantEditorValidate(true))){
    merchantEditorRender(true);
    return;
  }
  session.busy=true;
  const form=document.getElementById('merchant-part-editor-form');
  form.inert=true;
  form.setAttribute('aria-busy','true');
  let saved;
  try{
    saved=await merchantListings.save({
      id:session.detached?0:session.id,draft:merchantEditorDraft,status:publish?'published':'draft',
      tab:merchantEditorActiveTab,query:merchantEditorNameQuery,category:merchantEditorCategory,manualOnly:merchantEditorManualOnly
    });
    if(!saved?.id || saved.status!==(publish?'published':'draft')) throw Error('تعذّر تأكيد الحفظ. أعد المحاولة.');
  }catch(error){
    session.busy=false;
    session.destination='';
    merchantEditorFeedback=null;
    merchantEditorFormError=error.message || 'تعذّر الحفظ. مدخلاتك ما زالت هنا.';
    merchantEditorRender(true);
    return;
  }
  session.id=saved.id;
  session.busy=false;
  const result=publish?(session.existing&&!session.detached?'حُدّث الإعلان في المعاينة.':'نُشر الإعلان في المعاينة.'):
    'حُفظت المسودة في هذا التبويب حتى إغلاقه.'+(merchantEditorDraft.video?' اختر الفيديو مجددًا بعد التحديث.':'');
  merchantEditorGuardTap(point);
  merchantEditorFinish(saved.id,result);
}

function merchantEditorRuntime(state){
  const data = {loading:['clock','عم نجهّز نموذج القطعة','ثواني ونفتح لك الحقول المحفوظة بأمان.','جارٍ التحميل…'],permission:['shield','إضافة القطع للتاجر المقبول فقط','لا يمكن فتح محرر القطعة قبل قبول صفة التاجر من الإدارة.','راجع حسابك'],error:['alert','ما قدرنا نفتح القطعة','تعذّر فتح البيانات. أعد المحاولة أو ارجع إلى قائمة قطعك.','إعادة المحاولة']}[state];
  if (!data) return '';
  if (state==='error' && merchantEditorSession?.unavailable) data[2]=merchantEditorEsc(merchantEditorSession.unavailable);
  return '<section class="merchant-editor-runtime merchant-editor-runtime--' + state + '" role="' + (state === 'error' ? 'alert' : 'status') + '"><span class="merchant-editor-runtime__icon">' + ic(data[0],31) + '</span><span class="merchant-editor-eyebrow">MER-05 · محرر القطعة</span><h2>' + data[1] + '</h2><p>' + data[2] + '</p><button class="merchant-editor-primary" type="button" data-action="' + (state === 'permission' ? 'merchant-editor-account' : 'merchant-editor-retry') + '"' + (state==='loading'?' disabled':'') + '>' + data[3] + ic('chev',16) + '</button></section>';
}

function merchantPartEditorPage(){
  const state=S.merchantPartEditorState || 'default';
  const mode=merchantEditorMode();
  const header=merchantEditorHeader();
  const main='<main class="merchant-part-editor-page">';
  if (['loading','permission','error'].includes(state)|| !merchantEditorAllowed()){
    return header+main+merchantEditorRuntime(['error','loading'].includes(state)?state:'permission')+'</main>';
  }
  const draft=merchantEditorEnsureDraft(), session=merchantEditorSession;
  if(session.unavailable) return header+main+merchantEditorRuntime('error')+'</main>';
  if(state==='validation'&&!merchantEditorFormError&&!draft.name) merchantEditorFormError='اختَر القطعة وراجع الحقول المطلوبة قبل النشر.';
  const title=session.detached || !session.id ? 'أضف القطعة،' : session.existing ? 'حدّث القطعة،' : 'أكمل المسودة،';
  const copy=session.detached ? 'هذا إعلان جديد. بقيت القطعة السابقة كما هي.' : session.resumed ? 'تتابع مسودة التعديل المحفوظة. يبقى الإعلان المنشور كما هو حتى التأكيد.' : session.id ? 'راجع البيانات قبل تأكيد النشر في المعاينة.' : 'ابحث بالاسم أو الرقم. تقدر تبدأ بالاسم فقط.';
  const hero=`<section class="merchant-editor-hero"><div><h2>${title} <em>وخليها جاهزة.</em></h2><p>${copy}</p></div><span class="merchant-editor-hero-mark">${ic(mode==='edit'?'edit':'plus',22)}</span></section>`;
  const warning=merchantEditorOffline()?'<div class="merchant-editor-feedback merchant-editor-feedback--offline" role="status">أنت بلا اتصال. احفظ المسودة في هذا التبويب وتابع النشر عند عودة الاتصال.</div>':'';
  const video=session.videoExpired && !draft.video ? '<div class="merchant-editor-feedback merchant-editor-feedback--offline" role="status">انتهت معاينة الفيديو. أعد اختياره من جهازك إن رغبت.</div>' : '';
  const error=merchantEditorFormError?`<div class="merchant-editor-feedback merchant-editor-feedback--error" role="alert" tabindex="-1">${ic('alert',18)}<span>${merchantEditorEsc(merchantEditorFormError)}</span></div>`:'';
  const active=draft.name && !merchantEditorNameOpen && !merchantEditorPending;
  const content=session.destination?merchantEditorLeavePrompt():merchantEditorIdentity(draft)+(active?merchantEditorTabs()+merchantEditorTabPanel(draft)+merchantEditorFooter(draft):'');
  return header+main+hero+error+warning+video+merchantEditorFeedbackMarkup()+'<form id="merchant-part-editor-form" class="merchant-editor-form" novalidate>'+content+'</form></main>';
}
function merchantEditorReadForm(){
  const root = document.querySelector('#merchant-part-editor-form');
  if (!root || !merchantEditorDraft) return;
  root.querySelectorAll('[data-editor-field]').forEach(field => { merchantEditorDraft[field.dataset.editorField] = field.value; });
}
function merchantEditorValidate(publish){
  merchantEditorReadForm();
  const d = merchantEditorDraft;
  merchantEditorFormError = '';
  if (!publish) return true;
  const description = partSearch.normalize(d.description);
  const contact = /(?:https?:\/\/|www\.|@|(?:\+?\d[\s().-]*){7,}|(?:واتس|تلغرام|تليجرام|تواصل معي|للتواصل)|\b[\w-]+\.(?:com|net|org|me)\b)/i;
  const errors = [
    [!d.name, 'details','اختَر اسم القطعة أولًا.'],
    [!window.listingFitment.valid(d),'fitment',d.fitmentEdit&&!d.universal?'اعتمد السيارة أو ألغِ تعديلها قبل النشر.':'أضف سيارة وسنواتها أو اختر قطعة عامة.'],
    [contact.test(description),'details','احذف أرقام الهاتف وروابط التواصل من الوصف.'],
    [d.manual && !window.listingMedia.hasCover(d),'media','أضف صورة رئيسية للقطعة المدخلة يدويًا.'],
    [!d.price || Number(d.price)<=0,'pricing','أدخل سعر القطعة قبل النشر.'],
    [!/^\d+(?:\.\d{1,3})?$/.test(d.price),'pricing','أدخل السعر حتى ثلاث خانات عشرية.']
  ];
  const error = errors.find(([invalid])=>invalid);
  if (!error) return true;
  merchantEditorActiveTab = error[1];
  merchantEditorFormError = error[2];
  merchantEditorFeedback = null;
  return false;
}

function merchantEditorRender(showResult=false){
  const root = document.querySelector('#screen');
  if (!root || S.page !== 'merchant-part-editor') return;
  if (merchantEditorActiveTab === 'fitment' && !showResult && merchantEditorFormError && merchantEditorDraft && window.listingFitment.valid(merchantEditorDraft)) merchantEditorFormError = '';
  if (merchantEditorActiveTab === 'media' && merchantEditorDraft && !showResult) {
    if (window.listingMedia.hasCover(merchantEditorDraft)) merchantEditorFormError = '';
    if (merchantEditorFeedback?.type === 'good') merchantEditorFeedback = null;
  }
  const active = document.activeElement, activeId = active?.id, selectionStart = active?.selectionStart;
  const strip = root.querySelector('.merchant-editor-tabs');
  if (strip) merchantEditorTabOffset = strip.scrollLeft;
  root.innerHTML = merchantPartEditorPage();
  const tabs = root.querySelector('.merchant-editor-tabs');
  if (tabs) {
    tabs.scrollLeft = merchantEditorTabOffset;
    const tab = tabs.querySelector('[aria-selected=true]');
    const t=tab.getBoundingClientRect(), r=tabs.getBoundingClientRect();
    if (t.left<r.left) tabs.scrollLeft+=t.left-r.left-5;
    if (t.right>r.right) tabs.scrollLeft+=t.right-r.right+5;
  }
  const message = root.querySelector(showResult ? '.merchant-editor-feedback,.listing-review' : '.merchant-editor-feedback[role=alert],.listing-review');
  if(message){
    message.tabIndex = -1;
    message.focus({preventScroll:true});
    message.scrollIntoView({block:'center',behavior:'instant'});
    return;
  }
  const next = activeId && document.getElementById(activeId);
  if (next && typeof selectionStart === 'number') { next.focus({preventScroll:true}); try { next.setSelectionRange(selectionStart,selectionStart); } catch {} }
}
function merchantEditorReveal(selector){
  const field = document.querySelector(selector);
  if (!field) return;
  field.focus({preventScroll:true});
  field.scrollIntoView({block:'center',behavior:'instant'});
}
function merchantEditorCommit(key,confirmed){
  merchantEditorReadForm();
  merchantEditorChooseName(key,confirmed);
  merchantEditorRender();
  if (!merchantEditorPending) merchantEditorReveal(merchantEditorActiveTab==='pricing'?'#merchant-editor-price':'.merchant-editor-tab.is-active');
}
function merchantEditorCancelChange(){
  merchantEditorNameOpen = false;
  merchantEditorPending = null;
  merchantEditorNameQuery = '';
  merchantEditorCategory = '';
  merchantEditorManualOnly = false;
  merchantEditorRender();
  merchantEditorReveal('[data-action="merchant-editor-name-toggle"]');
}
document.addEventListener('input', event => {
  const target = event.target;
  if (S?.page !== 'merchant-part-editor' || !target.closest('#merchant-part-editor-form')) return;
  if (target.id === 'merchant-editor-name-search') {
    merchantEditorNameQuery = target.value;
    const results = document.querySelector('#merchant-editor-name-results');
    if (results) results.innerHTML = merchantEditorNameResults(merchantEditorDraft?.name || '');

    return;
  }
  const key = target.dataset.editorField;
  if(target.id==='merchant-editor-duration'||target.id==='merchant-editor-duration-unit'){
    merchantEditorDraft[target.id==='merchant-editor-duration'?'warrantyCount':'warrantyUnit']=target.value;
    merchantEditorUpdateWarranty(merchantEditorDraft);
  }
  if (key || target.closest('[data-listing-details]') || target.id==='merchant-editor-special'||target.id.startsWith('merchant-editor-duration')||target.id==='merchant-editor-warranty') {
    if(key) merchantEditorDraft[key] = target.value;
    merchantEditorFeedback = null;
    merchantEditorFormError = '';
    document.querySelector('.merchant-part-editor-page > .merchant-editor-feedback[role="alert"]')?.remove();
    merchantEditorSyncSummary();
  }
  if (key === 'description') {
    const counter = document.querySelector('#merchant-editor-description-count');
    if (counter) counter.textContent = target.value.length + ' / 240';
  }
}, true);
document.addEventListener('change', event => {
  const target = event.target;
  if (S?.page !== 'merchant-part-editor' || !target.closest('#merchant-part-editor-form')) return;
  const key = target.dataset.editorField;
  if (key) { merchantEditorDraft[key] = target.value; merchantEditorSyncSummary(); }
  if (target.id === 'merchant-editor-category') {
    merchantEditorCategory = target.value;
    document.querySelector('#merchant-editor-name-results').innerHTML = merchantEditorNameResults();
  }
  if (target.id === 'merchant-editor-special') {
    merchantEditorDraft.special = target.checked;
    merchantEditorRender();
    document.querySelector('#merchant-editor-special')?.focus({preventScroll:true});
  }
  if(target.id==='merchant-editor-warranty'){
    const d=merchantEditorDraft;
    d.customWarranty=target.value==='custom';
    if(d.customWarranty) merchantEditorUpdateWarranty(d);
    else d.warranty=target.value;
    merchantEditorRender();
    merchantEditorReveal(d.customWarranty?'#merchant-editor-duration':'#merchant-editor-warranty');
  }
}, true);
document.addEventListener('click', event => {
  const insideEditor = event.target.closest('#merchant-part-editor-form, .merchant-part-editor-page, .merchant-editor-header');
  if (!insideEditor) return;
  const target = event.target.closest('[data-action], [data-editor-choice]');
  if (!target) return;
  const action = target.dataset.action;
  if (target.dataset.editorChoice) {
    merchantEditorReadForm();
    merchantEditorFeedback = null;
    merchantEditorFormError = '';
    const d=merchantEditorDraft;
    if(target.dataset.editorChoice==='condition' && d.condition!==target.dataset.value){
      d.originalityByCondition ??= {};
      d.originalityByCondition[d.condition]=d.originality;
      d.originality=d.originalityByCondition[target.dataset.value] || (d.originality==='aftermarket'?'commercial':d.originality);
    }
    d[target.dataset.editorChoice] = target.dataset.value;
    merchantEditorRender();
    document.querySelector(`[data-editor-choice="${target.dataset.editorChoice}"][aria-checked="true"]`)?.focus({preventScroll:true});
    event.stopImmediatePropagation();
    return;
  }
  if (action === 'merchant-editor-tab') {
    merchantEditorSwitchTab(target.dataset.value || 'details');
  } else if (action === 'merchant-editor-back') {
    merchantEditorLeave('parts');
  } else if(action==='merchant-editor-account') {
    go('account',{},false);
  } else if(action==='merchant-editor-leave-stay') {
    merchantEditorStay();
  } else if(action==='merchant-editor-leave-discard') {
    merchantEditorFinish();
  } else if(action==='merchant-editor-publish') {
    merchantEditorSave(true,event);
  } else if (action === 'merchant-editor-name-toggle') {
    merchantEditorReadForm();
    merchantEditorNameOpen = true;
    merchantEditorFormError = '';
    merchantEditorFeedback = null;
    merchantEditorRender();
    merchantEditorReveal('#merchant-editor-name-search');
  } else if (action === 'merchant-editor-manual' || action === 'merchant-editor-catalog') {
    merchantEditorManualOnly = action === 'merchant-editor-manual';
    merchantEditorRender();
    merchantEditorReveal('#merchant-editor-name-search');
  } else if (action === 'merchant-editor-name-select') {
    merchantEditorCommit(target.dataset.key);
  } else if (action === 'merchant-editor-change-accept') {
    merchantEditorCommit(merchantEditorPending.key,true);
  } else if (action === 'merchant-editor-change-cancel') {
    merchantEditorCancelChange();
  } else if (action === 'merchant-editor-name-request') {
    merchantEditorReadForm();
    openMerchantNameRequest(merchantEditorNameQuery);
  } else if (action === 'merchant-editor-save-draft' || action === 'merchant-editor-leave-save') {
    merchantEditorSave(false,event);
  } else if (action === 'merchant-editor-retry') {
    if (S.merchantPartEditorState !== 'error' && !merchantEditorSession?.unavailable) return;
    S.merchantPartEditorState='default';
    if(S.merchantPartsState==='error') S.merchantPartsState='default';
    merchantEditorDraft=null;
    merchantEditorRender();
  }
  if (action && action.startsWith('merchant-editor-')) event.stopImmediatePropagation();
}, true);
document.addEventListener('keydown', event => {
  if (S?.page !== 'merchant-part-editor') return;
  if (event.key === 'Escape' && merchantEditorSession?.destination) {
    event.preventDefault();
    merchantEditorStay();
    return;
  }
  if (event.key === 'Escape' && merchantEditorDraft?.reference && (merchantEditorNameOpen || merchantEditorPending)) {
    event.preventDefault();
    merchantEditorCancelChange();
  }
  if (event.target.id !== 'merchant-editor-name-search' || event.key !== 'Enter' || event.isComposing) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const {direct}=listingIdentity.search(merchantEditorNameQuery,merchantEditorCategory,merchantEditorManualOnly);
  if (direct) merchantEditorCommit(direct.key);
}, true);
// Enter in a field must not trigger publishing.
document.addEventListener('submit', event => {
  if (event.target.id !== 'merchant-part-editor-form') return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
for(const signal of ['online','offline']) window.addEventListener(signal,()=>{
  if(S.page==='merchant-part-editor' && merchantEditorDraft && !merchantEditorSession?.busy) merchantEditorRender();
});


function merchantEditorRefreshPrice() {
  const session=merchantEditorSession;
  if (!session?.sourceId || session.detached || !merchantEditorDraft || session.busy) return;
  const locked=merchantListings.lock(session.sourceId);
  if (session.priceLocked===!!locked) return;
  if (locked) {
    session.pendingPrice=merchantEditorDraft.price;
    merchantEditorDraft.price=Number(locked.original).toFixed(3);
  } else {
    merchantEditorDraft.price=session.pendingPrice ?? merchantEditorDraft.price;
    delete session.pendingPrice;
  }
  session.priceLocked=!!locked;
  if (merchantEditorActiveTab==='pricing') merchantEditorRender();
  else merchantEditorSyncSummary();
}
