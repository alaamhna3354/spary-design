'use strict';

// MER-05 is the merchant's focused editor for a controlled part catalogue.
// Official part name/OEM and catalogue fitment data stay controlled by Spary lists.
const MERCHANT_EDITOR_ORIGINS = ['الأردن','كوريا','اليابان','تايوان','الصين','ألمانيا','الإمارات','تركيا','الولايات المتحدة'];
const MERCHANT_EDITOR_WARRANTIES = ['يومان','3 أيام','أسبوع','أسبوعين'];
const MERCHANT_EDITOR_YEARS = ['كل السنوات','2010–2013','2011–2015','2014–2016','2017–2020','2021–2024'];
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
  return Number(S.merchantPartEditorId || params.get('id') || 0) || 0;
}
function merchantEditorPart(){
  const id = merchantEditorId();
  return id ? L.find(part => part.id === id) : null;
}
function merchantEditorNameOems(nameId){
  return [...new Set(L.filter(part => part.n === nameId && part.oem).map(part => String(part.oem).trim()).filter(Boolean))];
}
function merchantEditorNameOem(nameId, preferred){
  const oems = merchantEditorNameOems(nameId);
  return preferred && oems.includes(preferred) ? preferred : (oems[0] || '');
}
function merchantEditorNameIsUniversal(nameId){
  if (!nameId) return false;
  const catalogueParts = L.filter(part => part.n === nameId);
  return catalogueParts.length > 0 && catalogueParts.every(part => !part.mk);
}
function merchantEditorNameFitment(nameId, preferredOem){
  const catalogueParts = L.filter(part => part.n === nameId && part.mk && part.md);
  if (!catalogueParts.length) return null;
  const preferred = preferredOem && catalogueParts.find(part => String(part.oem || '').trim() === preferredOem);
  const source = preferred || catalogueParts[0];
  return {
    mk: source.mk,
    md: source.md,
    years: source.cars?.match(/\d{4}–\d{4}/)?.[0] || ''
  };
}
function merchantEditorDefault(mode, part){
  const selectedName = part?.n || S.merchantPartEditorPrefillName || '';
  const selectedOem = part?.oem || merchantEditorNameOem(selectedName);
  const selectedFitment = merchantEditorNameFitment(selectedName, selectedOem);
  return {
    name: selectedName,
    condition: part?.cond || 'new',
    originality: part?.auth === 'agency' ? 'original' : 'commercial',
    brand: part?.brand || '',
    origin: part?.origin || '',
    mk: part?.mk || selectedFitment?.mk || '',
    md: part?.md || selectedFitment?.md || '',
    years: part?.cars?.match(/\d{4}–\d{4}/)?.[0] || selectedFitment?.years || '',
    manufacturer: part?.manufacturer || part?.company || '',
    universal: merchantEditorNameIsUniversal(selectedName) || (mode === 'edit' && !part?.mk),
    oem: selectedOem,
    price: part ? String(part.price ?? '') : '',
    warranty: part?.war && MERCHANT_EDITOR_WARRANTIES.includes(part.war) ? part.war : '',
    description: part?.desc || '',
    photos: mode === 'edit' && part ? [photo(part)] : [],
    video: part?.video || '',
    saved: false
  };
}
function merchantEditorEnsureDraft(){
  const key = merchantEditorMode() + ':' + merchantEditorId();
  if (merchantEditorDraft && merchantEditorKey === key) return merchantEditorDraft;
  merchantEditorKey = key;
  merchantEditorFeedback = null;
  merchantEditorFormError = '';
  merchantEditorNameQuery = '';
  merchantEditorNameOpen = false;
  merchantEditorActiveTab = 'details';
  merchantEditorDraft = merchantEditorDefault(merchantEditorMode(), merchantEditorPart());
  if (S.merchantPartEditorPrefillName) S.merchantPartEditorPrefillName = '';
  return merchantEditorDraft;
}

function merchantEditorHeader(mode, part){
  return '<header class="merchant-editor-header merchant-surface-header">' +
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
function merchantEditorNameMatches(name, query){
  if (!query) return true;
  return norm([name.name, ...(name.alt || []), ...merchantEditorNameOems(name.id)].join(' ')).includes(norm(query));
}
function merchantEditorNameResults(value){
  const filtered = NAMES.filter(name => merchantEditorNameMatches(name, merchantEditorNameQuery));
  return '<div class="merchant-editor-name-menu__meta"><span>' + (filtered.length ? filtered.length + ' أسماء متاحة' : 'ما لقينا اسم مطابق') + '</span><small>الاسم الرسمي يظهر للزبون في كل مكان</small></div>' +
    '<div class="merchant-editor-name-options" role="listbox" aria-label="أسماء القطع">' +
      (filtered.length ? filtered.map(name => { const oem = merchantEditorNameOem(name.id); const fitment = merchantEditorNameIsUniversal(name.id) ? 'قطعة عامة' : 'توافق سيارة'; const meta = [fitment, (name.alt || []).slice(0, 2).join(' · '), oem ? 'OEM ' + oem : ''].filter(Boolean).join(' · '); return '<button type="button" class="merchant-editor-name-option' + (name.id === value ? ' is-selected' : '') + '" role="option" aria-selected="' + (name.id === value) + '" data-action="merchant-editor-name-select" data-value="' + merchantEditorEsc(name.id) + '"><span class="merchant-editor-name-option__thumb"><img src="' + img(name.img || 'tag', 'tile', 32) + '" alt=""></span><span class="merchant-editor-name-option__copy"><b>' + merchantEditorEsc(name.name) + '</b><small>' + merchantEditorEsc(meta || 'رقم OEM يحدده مرجع القطعة') + '</small></span>' + (name.id === value ? '<span class="merchant-editor-name-option__check">' + ic('check',16) + '</span>' : '') + '</button>'; }).join('') : '<div class="merchant-editor-name-empty">جرّب كلمة أقرب، مثل «دينمو» أو «58101-3XA30».</div>') +
    '</div>';
}
function merchantEditorNamePicker(value){
  const selected = NAMES.find(name => name.id === value);
  const selectedName = selected ? merchantEditorEsc(selected.name) : 'اختَر اسم القطعة';
  const selectedOem = selected ? (merchantEditorDraft?.oem || merchantEditorNameOem(selected.id)) : '';
  const selectedMeta = selected ? merchantEditorEsc([merchantEditorNameIsUniversal(selected.id) ? 'قطعة عامة' : 'توافق سيارة', (selected.alt || []).slice(0, 2).join(' · '), selectedOem ? 'OEM ' + selectedOem : ''].filter(Boolean).join(' · ')) : 'ابحث بالاسم أو رقم OEM';
  return '<div class="merchant-editor-name-picker' + (merchantEditorNameOpen ? ' is-open' : '') + '">' +
    '<input type="hidden" id="merchant-editor-name" data-editor-field="name" value="' + merchantEditorEsc(value) + '">' +
    '<button type="button" class="merchant-editor-combobox" data-action="merchant-editor-name-toggle" aria-haspopup="listbox" aria-expanded="' + merchantEditorNameOpen + '" aria-controls="merchant-editor-name-menu" aria-label="اسم القطعة أو رقم OEM من القائمة">' +
      '<span class="merchant-editor-combobox__icon">' + (selected ? '<img src="' + img(selected.img || 'tag', 'tile', 31) + '" alt="">' : ic('tag',18)) + '</span>' +
      '<span class="merchant-editor-combobox__copy"><b>' + selectedName + '</b><small>' + selectedMeta + '</small></span>' +
      '<span class="merchant-editor-combobox__chevron">' + ic('down',16) + '</span>' +
    '</button>' +
    (merchantEditorNameOpen ? '<div id="merchant-editor-name-menu" class="merchant-editor-name-menu" role="dialog" aria-label="اختيار اسم القطعة">' +
      '<label class="merchant-editor-name-search">' + ic('search',17) + '<span class="sr-only">ابحث عن اسم القطعة أو رقم OEM</span><input id="merchant-editor-name-search" type="search" value="' + merchantEditorEsc(merchantEditorNameQuery) + '" placeholder="اكتب اسم القطعة أو رقم OEM" autocomplete="off" aria-label="ابحث عن اسم القطعة أو رقم OEM"><button type="button" class="merchant-editor-name-search__clear" data-action="merchant-editor-name-clear" aria-label="مسح البحث"' + (merchantEditorNameQuery ? '' : ' disabled') + '>' + ic('x',15) + '</button></label>' +
      '<div id="merchant-editor-name-results">' + merchantEditorNameResults(value) + '</div>' +
    '</div>' : '') +
  '</div>';
}
function merchantEditorMakeOptions(value){
  return MAKES.map(make => '<option value="' + merchantEditorEsc(make.id) + '"' + (value === make.id ? ' selected' : '') + '>' + merchantEditorEsc(make.name) + '</option>').join('');
}
function merchantEditorModelOptions(value, makeId){
  const make = MAKES.find(item => item.id === makeId);
  return (make?.models || []).map(model => '<option value="' + merchantEditorEsc(model.id) + '"' + (value === model.id ? ' selected' : '') + '>' + merchantEditorEsc(model.name) + '</option>').join('');
}

function merchantEditorPhotoBlock(draft){
  const primary = draft.photos[0];
  return '<section class="merchant-editor-media" aria-labelledby="merchant-editor-media-title">' +
    '<div class="merchant-editor-section-head"><div><h2 id="merchant-editor-media-title">أضف صورة واضحة للقطعة.</h2></div><span class="merchant-editor-section-count">' + (draft.photos.length ? draft.photos.length + ' / 5' : 'اختياري الآن') + '</span></div>' +
    '<div class="merchant-editor-photo-grid">' +
      '<button class="merchant-editor-photo merchant-editor-photo--primary' + (primary ? ' has-photo' : '') + '" type="button" data-action="merchant-editor-add-photo" aria-label="إضافة صورة للقطعة">' +
        (primary ? '<img src="' + primary + '" alt=""><i>' + ic('edit',13) + '</i>' : '<span>' + ic('upload',24) + '</span><b>أضف صورة</b><small>صورة حقيقية للقطعة أفضل</small>') +
      '</button>' +
      [1,2,3,4].map(index => '<button class="merchant-editor-photo merchant-editor-photo--slot" type="button" data-action="merchant-editor-add-photo" aria-label="إضافة صورة إضافية">' + (draft.photos[index] ? '<img src="' + draft.photos[index] + '" alt="">' : ic('plus',19)) + '</button>').join('') +
    '</div><p class="merchant-editor-media-note">حتى 5 صور. لا تستخدم صورة كتالوج للقطعة المستعملة؛ صوّر القطعة نفسها.</p>' +
  '</section>';
}

function merchantEditorOriginalityLabel(draft){
  return draft.condition === 'used' ? 'بلدي' : 'نخب أول';
}

function merchantEditorBasicBlock(draft){
  return '<section class="merchant-editor-card" aria-labelledby="merchant-editor-basic-title">' +
    '<div class="merchant-editor-section-head"><div><h2 id="merchant-editor-basic-title">عرّف القطعة باسم واضح.</h2></div><span class="merchant-editor-section-count">أساسي</span></div>' +
    '<div class="merchant-editor-field merchant-editor-name-field"><span class="merchant-editor-field__label">اسم القطعة أو رقم OEM<i>مطلوب</i></span>' + merchantEditorNamePicker(draft.name) + '<small class="merchant-editor-field__hint">ابحث بالاسم أو رقم OEM؛ الرقم المرتبط يظهر تلقائيًا ولا يحتاج إدخالًا منفصلًا.</small></div>' +
    '<button class="merchant-editor-inline-link" type="button" data-action="merchant-editor-name-request">ما لقيت الاسم؟ اطلب إضافته للإدارة ' + ic('chev',14) + '</button>' +
    '<div class="merchant-editor-segment-field"><span class="merchant-editor-field__label">حالة القطعة<i>مطلوب</i></span><div class="merchant-editor-segment" role="radiogroup" aria-label="حالة القطعة"><button type="button" role="radio" aria-checked="' + (draft.condition === 'new') + '" class="' + (draft.condition === 'new' ? 'is-selected' : '') + '" data-editor-choice="condition" data-value="new">جديدة</button><button type="button" role="radio" aria-checked="' + (draft.condition === 'used') + '" class="' + (draft.condition === 'used' ? 'is-selected' : '') + '" data-editor-choice="condition" data-value="used">مستعملة</button></div></div>' +
    '<div class="merchant-editor-segment-field"><span class="merchant-editor-field__label">الأصالة</span><div class="merchant-editor-segment" role="radiogroup" aria-label="أصالة القطعة"><button type="button" role="radio" aria-checked="' + (draft.originality === 'original') + '" class="' + (draft.originality === 'original' ? 'is-selected' : '') + '" data-editor-choice="originality" data-value="original">أصلي</button><button type="button" role="radio" aria-checked="' + (draft.originality === 'commercial') + '" class="' + (draft.originality === 'commercial' ? 'is-selected' : '') + '" data-editor-choice="originality" data-value="commercial">تجاري</button><button type="button" role="radio" aria-checked="' + (draft.originality === 'aftermarket') + '" class="' + (draft.originality === 'aftermarket' ? 'is-selected' : '') + '" data-editor-choice="originality" data-value="aftermarket">' + merchantEditorOriginalityLabel(draft) + '</button></div></div>' +
    '</section>';
}

function merchantEditorFitmentBlock(draft){
  const modelOptions = merchantEditorModelOptions(draft.md,draft.mk);
  const name = NAMES.find(item => item.id === draft.name);
  const make = MAKES.find(item => item.id === draft.mk);
  const model = make?.models?.find(item => item.id === draft.md);
  const universal = merchantEditorNameIsUniversal(draft.name) || draft.universal;
  const fitment = universal ? 'يناسب معظم السيارات' : (make && model && draft.years ? make.name + ' · ' + model.name + ' · ' + draft.years : 'اختَر الماركة والموديل والسنوات');
  return '<section class="merchant-editor-card" aria-labelledby="merchant-editor-fitment-title">' +
    '<div class="merchant-editor-section-head"><div><h2 id="merchant-editor-fitment-title">وين بتركب القطعة؟</h2></div><span class="merchant-editor-section-count">' + (universal ? 'عامّة' : 'توافق محدد') + '</span></div>' +
    '<div class="merchant-editor-fitment-preview"><span class="merchant-editor-fitment-icon">' + ic('car',19) + '</span><div><b>' + merchantEditorEsc(name?.name || 'اختَر الاسم أولًا') + '</b><small>' + merchantEditorEsc(fitment) + '</small></div><span class="merchant-editor-fitment-type merchant-editor-fitment-type--' + (universal ? 'universal' : 'specific') + '">' + (universal ? 'قطعة عامة' : 'توافق سيارة') + '</span></div>' +
    (universal ? '<p class="merchant-editor-helper-box">هذه القطعة مصنّفة عامة تلقائيًا من الكتالوج، لذلك لا نطلب ماركة أو موديل أو سنوات. وضّح المقاس أو اللزوجة أو طريقة التركيب في الوصف.</p><div class="merchant-editor-field-grid merchant-editor-field-grid--fitment">' +
        merchantEditorControl('بلد المنشأ',merchantEditorSelect('merchant-editor-origin',draft.origin,MERCHANT_EDITOR_ORIGINS,'اختَر الدولة'),'اختيار من القائمة.',true,'merchant-editor-origin') +
        merchantEditorControl('الشركة المصنعة',merchantEditorManufacturerSelect(draft.manufacturer),'اختياري — اخترها إذا كانت مكتوبة على القطعة أو العلبة.',false,'merchant-editor-manufacturer') +
      '</div>' :
      '<div class="merchant-editor-field-grid merchant-editor-field-grid--fitment">' +
        merchantEditorControl('الماركة','<select id="merchant-editor-mk" data-editor-field="mk" required aria-required="true"><option value="">اختَر الماركة</option>' + merchantEditorMakeOptions(draft.mk) + '</select>','اختيار من القائمة.',true,'merchant-editor-mk') +
        merchantEditorControl('الموديل','<select id="merchant-editor-md" data-editor-field="md" required aria-required="true" ' + (draft.mk ? '' : 'disabled') + '><option value="">' + (draft.mk ? 'اختَر الموديل' : 'اختَر الماركة أولًا') + '</option>' + modelOptions + '</select>','اختيار من القائمة.',true,'merchant-editor-md') +
      '</div><div class="merchant-editor-field-grid merchant-editor-field-grid--fitment">' +
        merchantEditorControl('سنوات الصنع',merchantEditorSelect('merchant-editor-years',draft.years,MERCHANT_EDITOR_YEARS,'اختَر السنوات'),'يمكن توسيعها لاحقًا من التعديل.',true,'merchant-editor-years') +
        merchantEditorControl('بلد المنشأ',merchantEditorSelect('merchant-editor-origin',draft.origin,MERCHANT_EDITOR_ORIGINS,'اختَر الدولة'),'اختيار من القائمة.',true,'merchant-editor-origin') +
      '</div><div class="merchant-editor-field-grid merchant-editor-field-grid--manufacturer">' +
        merchantEditorControl('الشركة المصنعة',merchantEditorManufacturerSelect(draft.manufacturer),'اختياري — اخترها إذا كانت مكتوبة على القطعة أو العلبة.',false,'merchant-editor-manufacturer') +
      '</div>') +
  '</section>';
}

function merchantEditorCommercialBlock(draft){
  return '<section class="merchant-editor-card" aria-labelledby="merchant-editor-commercial-title">' +
    '<div class="merchant-editor-section-head"><div><h2 id="merchant-editor-commercial-title">خلّي القرار سهلًا على الزبون.</h2></div><span class="merchant-editor-section-count">آخر خطوة</span></div>' +
    '<div class="merchant-editor-field-grid merchant-editor-field-grid--price">' +
      merchantEditorControl('السعر','<div class="merchant-editor-input-with-suffix"><input id="merchant-editor-price" data-editor-field="price" type="number" min="0" step="0.01" inputmode="decimal" value="' + merchantEditorEsc(draft.price) + '" placeholder="0.00" dir="ltr" required aria-required="true"><span>د.أ</span></div>','السعر قبل أي عرض.',true,'merchant-editor-price') +
      merchantEditorControl('الكفالة',merchantEditorSelect('merchant-editor-warranty',draft.warranty,MERCHANT_EDITOR_WARRANTIES,'اختَر'),'وضّحها كما هي عند التسليم.','', 'merchant-editor-warranty') +
    '</div>' +
    '<div class="merchant-editor-trust-note">' + ic('shield',17) + '<span><b>بيانات واضحة = طلبات أقل إلغاءً.</b><small>لا نعرض القطعة قبل اكتمال الحقول الإلزامية ومراجعة حالة النشر.</small></span></div>' +
  '</section>';
}

function merchantEditorDescriptionBlock(draft){
  return '<section class="merchant-editor-card merchant-editor-description-card" aria-labelledby="merchant-editor-description-title">' +
    '<div class="merchant-editor-section-head"><div><h2 id="merchant-editor-description-title">أضف التفاصيل التي يحتاجها الزبون.</h2></div><span class="merchant-editor-section-count">آخر خطوة</span></div>' +
    merchantEditorControl('وصف القطعة','<textarea id="merchant-editor-description" data-editor-field="description" maxlength="240" placeholder="مثال: فحمات أمامية أصلية، علبة مغلقة، تركب على أفانتي MD…">' + merchantEditorEsc(draft.description) + '</textarea><span class="merchant-editor-character-count" id="merchant-editor-description-count">' + String(draft.description || '').length + ' / 240</span>','اذكر الحالة، الجهة، المقاس، وما يحتاجه الزبون قبل الطلب.',true,'merchant-editor-description') +
  '</section>';
}

function merchantEditorVideoBlock(draft){
  const hasVideo = Boolean(draft.video);
  return '<section class="merchant-editor-card merchant-editor-video-card" aria-labelledby="merchant-editor-video-title">' +
    '<div class="merchant-editor-section-head"><div><h2 id="merchant-editor-video-title">أضف فيديو عند الحاجة.</h2></div><span class="merchant-editor-section-count">اختياري</span></div>' +
    '<button type="button" class="merchant-editor-video-picker' + (hasVideo ? ' has-video' : '') + '" data-action="merchant-editor-add-video" aria-label="' + (hasVideo ? 'تعديل فيديو القطعة' : 'إضافة فيديو للقطعة') + '">' +
      '<span class="merchant-editor-video-picker__icon">' + ic(hasVideo ? 'check' : 'upload',20) + '</span><span><b>' + (hasVideo ? 'فيديو جاهز للمعاينة' : 'أضف فيديو قصير') + '</b><small>' + (hasVideo ? 'في التطبيق يمكنك استبداله من جهازك.' : 'لقطة توضّح حالة القطعة أو طريقة تركيبها.') + '</small></span><span class="merchant-editor-video-picker__chevron">' + ic('chev',15) + '</span>' +
    '</button>' +
    '<p class="merchant-editor-media-note">الفيديو اختياري، ولا يحلّ محل صور القطعة الأساسية.</p>' +
  '</section>';
}

function merchantEditorMediaBlock(draft){
  return merchantEditorPhotoBlock(draft) + merchantEditorVideoBlock(draft);
}

function merchantEditorTabs(){
  const tabs = [['details','تفاصيل القطعة'],['media','الصور والفيديو'],['pricing','السعر والكفالة']];
  return '<div class="merchant-editor-tabs" role="tablist" aria-label="أقسام بيانات القطعة">' + tabs.map(([value,label]) => '<button type="button" role="tab" class="merchant-editor-tab' + (merchantEditorActiveTab === value ? ' is-active' : '') + '" aria-selected="' + (merchantEditorActiveTab === value) + '" aria-controls="merchant-editor-panel-' + value + '" data-action="merchant-editor-tab" data-value="' + value + '">' + label + '</button>').join('') + '</div>';
}

function merchantEditorTabPanel(draft){
  if (merchantEditorActiveTab === 'media') return '<section id="merchant-editor-panel-media" class="merchant-editor-tab-panel" role="tabpanel" aria-label="الصور والفيديو">' + merchantEditorMediaBlock(draft) + '</section>';
  if (merchantEditorActiveTab === 'pricing') return '<section id="merchant-editor-panel-pricing" class="merchant-editor-tab-panel" role="tabpanel" aria-label="السعر والكفالة">' + merchantEditorCommercialBlock(draft) + '</section>';
  return '<section id="merchant-editor-panel-details" class="merchant-editor-tab-panel" role="tabpanel" aria-label="تفاصيل القطعة">' + merchantEditorBasicBlock(draft) + merchantEditorFitmentBlock(draft) + merchantEditorDescriptionBlock(draft) + '</section>';
}

function merchantEditorFeedbackMarkup(){
  if (!merchantEditorFeedback) return '';
  const type = merchantEditorFeedback.type || 'good';
  return '<div class="merchant-editor-feedback merchant-editor-feedback--' + type + '" role="' + (type === 'error' ? 'alert' : 'status') + '">' + ic(type === 'error' ? 'alert' : type === 'offline' ? 'info' : 'check',18) + '<span>' + merchantEditorEsc(merchantEditorFeedback.text) + '</span></div>';
}
function merchantEditorRuntime(state){
  const data = {loading:['clock','عم نجهّز نموذج القطعة','ثواني ونفتح لك الحقول المحفوظة بأمان.','جارٍ التحميل…'],permission:['shield','إضافة القطع للتاجر المقبول فقط','لا يمكن فتح محرر القطعة قبل قبول صفة التاجر من الإدارة.','راجع حسابك'],error:['alert','ما قدرنا نفتح القطعة','البيانات محفوظة محليًا، لكن نحتاج تحديثًا قبل تعديلها.','إعادة المحاولة']}[state];
  if (!data) return '';
  return '<section class="merchant-editor-runtime merchant-editor-runtime--' + state + '" role="' + (state === 'error' ? 'alert' : 'status') + '"><span class="merchant-editor-runtime__icon">' + ic(data[0],31) + '</span><span class="merchant-editor-eyebrow">MER-05 · محرر القطعة</span><h2>' + data[1] + '</h2><p>' + data[2] + '</p><button class="merchant-editor-primary" type="button" data-action="merchant-editor-retry">' + data[3] + ic('chev',16) + '</button></section>';
}

function merchantPartEditorPage(){
  const mode = merchantEditorMode();
  const part = merchantEditorPart();
  const draft = merchantEditorEnsureDraft();
  const initialState = S.merchantPartEditorState || new URLSearchParams(location.search).get('state') || 'default';
  if (['loading','permission','error'].includes(initialState)) return merchantEditorHeader(mode,part) + '<main class="merchant-part-editor-page">' + merchantEditorRuntime(initialState) + '</main>';
  if (initialState === 'validation' && !merchantEditorFormError) merchantEditorFormError = 'راجع الحقول المطلوبة قبل نشر القطعة. اختر اسمًا يحمل رقم OEM وأكمل الوصف.';
  if (initialState === 'offline' && !merchantEditorFeedback) merchantEditorFeedback = {type:'offline',text:'أنت بلا اتصال. بقيت المسودة محفوظة على هذا الجهاز، ولا ننشر قبل عودة الاتصال.'};
  const title = mode === 'edit' ? 'تعديل قطعة' : 'إضافة قطعة';
  return merchantEditorHeader(mode,part) + '<main class="merchant-part-editor-page"><section class="merchant-editor-hero"><div><h2>' + (mode === 'edit' ? 'حدّث القطعة،' : 'أضف القطعة،') + ' <em>وخليها جاهزة.</em></h2><p>' + (mode === 'edit' ? 'راجع البيانات التي يراها الزبون وعدّل ما تغيّر عندك.' : 'كمّل بياناتها مرة واحدة، ونحافظ على نفس الاسم والتوافق في كل مكان.') + '</p></div><span class="merchant-editor-hero-mark">' + ic(mode === 'edit' ? 'edit' : 'plus',22) + '</span></section>' + merchantEditorFeedbackMarkup() + (merchantEditorFormError ? '<div class="merchant-editor-feedback merchant-editor-feedback--error" role="alert">' + ic('alert',18) + '<span>' + merchantEditorEsc(merchantEditorFormError) + '</span></div>' : '') + '<form id="merchant-part-editor-form" class="merchant-editor-form" novalidate>' + merchantEditorTabs() + merchantEditorTabPanel(draft) + '<footer class="merchant-editor-actions"><div><span>' + (mode === 'edit' ? 'آخر تعديل محفوظ محليًا' : 'مسودة محلية') + '</span><small>يمكنك الرجوع إلى الكتالوج دون فقدان البيانات.</small></div><div class="merchant-editor-actions__buttons"><button type="button" class="merchant-editor-secondary" data-action="merchant-editor-save-draft">حفظ كمسودة</button><button type="submit" class="merchant-editor-primary" data-action="merchant-editor-publish">' + (mode === 'edit' ? 'حفظ التعديلات' : 'نشر القطعة') + ic('chev',16) + '</button></div></footer></form></main>';
}

function merchantEditorReadForm(){
  const root = document.querySelector('#merchant-part-editor-form');
  if (!root || !merchantEditorDraft) return;
  root.querySelectorAll('[data-editor-field]').forEach(field => { merchantEditorDraft[field.dataset.editorField] = field.value; });
}
function merchantEditorValidate(publish){
  merchantEditorReadForm();
  const d = merchantEditorDraft, missing = [];
  if (!publish) {
    merchantEditorFormError = '';
    return true;
  }
  if (!d.name) missing.push('اسم القطعة');
  if (!d.origin) missing.push('بلد المنشأ');
  if (!d.price || Number(d.price) <= 0) missing.push('السعر');
  if (!d.universal && (!d.mk || !d.md || !d.years)) missing.push('توافق السيارة');
  if (!d.oem) d.oem = merchantEditorNameOem(d.name);
  if (publish && d.condition === 'new' && !d.oem) missing.push('اختيار اسم قطعة يحمل رقم OEM');
  if (!d.description || d.description.trim().length < 12) missing.push('وصف مختصر');
  if (missing.length) {
    merchantEditorActiveTab = missing.some(item => ['اسم القطعة','اختيار اسم قطعة يحمل رقم OEM','بلد المنشأ','توافق السيارة','وصف مختصر'].includes(item)) ? 'details' : 'pricing';
    merchantEditorFormError = 'باقي ' + missing.join('، ') + ' حتى ' + (publish ? 'ننشر القطعة' : 'نحفظها بشكل كامل') + '.';
    merchantEditorFeedback = null;
    return false;
  }
  merchantEditorFormError = '';
  return true;
}
function merchantEditorRender(){
  const root = document.querySelector('#screen');
  if (!root || S.page !== 'merchant-part-editor') return;
  const active = document.activeElement, activeId = active?.id, selectionStart = active?.selectionStart;
  root.innerHTML = merchantPartEditorPage();
  const next = activeId && root.querySelector('#' + activeId);
  if (next && typeof selectionStart === 'number') { next.focus({preventScroll:true}); try { next.setSelectionRange(selectionStart,selectionStart); } catch {} }
}

document.addEventListener('input', event => {
  const target = event.target;
  if (S?.page !== 'merchant-part-editor' || !target.closest('#merchant-part-editor-form')) return;
  if (target.id === 'merchant-editor-name-search') {
    merchantEditorNameQuery = target.value;
    const results = document.querySelector('#merchant-editor-name-results');
    if (results) results.innerHTML = merchantEditorNameResults(merchantEditorDraft?.name || '');
    const clear = document.querySelector('.merchant-editor-name-search__clear');
    if (clear) clear.disabled = !merchantEditorNameQuery;
    return;
  }
  const key = target.dataset.editorField;
  if (key) merchantEditorDraft[key] = target.value;
  if (key === 'description') {
    const counter = document.querySelector('#merchant-editor-description-count');
    if (counter) counter.textContent = target.value.length + ' / 240';
  }
}, true);
document.addEventListener('change', event => {
  const target = event.target;
  if (S?.page !== 'merchant-part-editor' || !target.closest('#merchant-part-editor-form')) return;
  const key = target.dataset.editorField;
  if (key) merchantEditorDraft[key] = target.value;
  if (key === 'mk') { merchantEditorDraft.md = ''; merchantEditorRender(); }
}, true);
document.addEventListener('click', event => {
  const insideEditor = event.target.closest('#merchant-part-editor-form, .merchant-part-editor-page, .merchant-editor-header');
  if (!insideEditor) return;
  if (merchantEditorNameOpen && !event.target.closest('.merchant-editor-name-picker')) {
    merchantEditorNameOpen = false;
    merchantEditorNameQuery = '';
    merchantEditorRender();
  }
  const target = event.target.closest('[data-action], [data-editor-choice]');
  if (!target) return;
  const action = target.dataset.action;
  if (target.dataset.editorChoice) {
    merchantEditorReadForm();
    merchantEditorDraft[target.dataset.editorChoice] = target.dataset.value;
    merchantEditorRender();
    event.stopImmediatePropagation();
    return;
  }
  if (action === 'merchant-editor-tab') {
    merchantEditorReadForm();
    merchantEditorActiveTab = target.dataset.value || 'details';
    merchantEditorFormError = '';
    merchantEditorRender();
  } else if (action === 'merchant-editor-back') {
    merchantEditorReadForm();
    go('merchant-parts',{merchantPartEditorState:'default'});
  } else if (action === 'merchant-editor-toggle-universal') {
    merchantEditorDraft.universal = !merchantEditorDraft.universal;
    merchantEditorRender();
  } else if (action === 'merchant-editor-add-photo') {
    if (!merchantEditorDraft.photos.length) merchantEditorDraft.photos.push(img('pads','tile',8));
    else if (merchantEditorDraft.photos.length < 5) merchantEditorDraft.photos.push(img('pads','concrete',merchantEditorDraft.photos.length + 8));
    merchantEditorFeedback = {type:'good',text:'أضفنا صورة للمعاينة. في التطبيق تختارها من جهازك.'};
    merchantEditorRender();
  } else if (action === 'merchant-editor-add-video') {
    merchantEditorDraft.video = merchantEditorDraft.video ? '' : 'preview';
    merchantEditorFeedback = {type:'good',text:merchantEditorDraft.video ? 'أضفنا فيديو للمعاينة. في التطبيق تختاره من جهازك.' : 'أزلنا الفيديو من المسودة.'};
    merchantEditorRender();
  } else if (action === 'merchant-editor-name-toggle') {
    merchantEditorReadForm();
    merchantEditorNameOpen = !merchantEditorNameOpen;
    if (!merchantEditorNameOpen) merchantEditorNameQuery = '';
    merchantEditorRender();
    if (merchantEditorNameOpen) requestAnimationFrame(() => document.querySelector('#merchant-editor-name-search')?.focus({preventScroll:true}));
  } else if (action === 'merchant-editor-name-clear') {
    merchantEditorNameQuery = '';
    merchantEditorRender();
    requestAnimationFrame(() => document.querySelector('#merchant-editor-name-search')?.focus({preventScroll:true}));
  } else if (action === 'merchant-editor-name-select') {
    merchantEditorReadForm();
    merchantEditorDraft.name = target.dataset.value || '';
    merchantEditorDraft.oem = merchantEditorNameOem(merchantEditorDraft.name);
    merchantEditorDraft.universal = merchantEditorNameIsUniversal(merchantEditorDraft.name);
    const selectedFitment = merchantEditorNameFitment(merchantEditorDraft.name, merchantEditorDraft.oem);
    merchantEditorDraft.mk = selectedFitment?.mk || '';
    merchantEditorDraft.md = selectedFitment?.md || '';
    merchantEditorDraft.years = selectedFitment?.years || '';
    merchantEditorNameOpen = false;
    merchantEditorNameQuery = '';
    merchantEditorRender();
  } else if (action === 'merchant-editor-name-request') {
    merchantEditorNameOpen = false;
    merchantEditorNameQuery = '';
    merchantEditorReadForm();
    go('merchant-part-name-request',{merchantNameRequestState:'default'});
  } else if (action === 'merchant-editor-save-draft') {
    if (merchantEditorValidate(false)) { merchantEditorFeedback = {type:'good',text:'انحفظت المسودة محليًا. فيك ترجع تكملها بأي وقت.'}; merchantEditorDraft.saved = true; }
    merchantEditorRender();
  } else if (action === 'merchant-editor-retry') {
    S.merchantPartEditorState = 'default';
    merchantEditorFeedback = {type:'good',text:'رجعنا فتح نموذج القطعة.'};
    merchantEditorRender();
  }
  if (action && action.startsWith('merchant-editor-')) event.stopImmediatePropagation();
}, true);
document.addEventListener('keydown', event => {
  if (S?.page !== 'merchant-part-editor' || !merchantEditorNameOpen) return;
  if (event.key === 'Escape') {
    merchantEditorNameOpen = false;
    merchantEditorNameQuery = '';
    merchantEditorRender();
    event.preventDefault();
  }
}, true);
document.addEventListener('submit', event => {
  if (S?.page !== 'merchant-part-editor' || event.target.id !== 'merchant-part-editor-form') return;
  event.preventDefault();
  merchantEditorReadForm();
  const publish = event.submitter?.dataset.action === 'merchant-editor-publish';
  if (!merchantEditorValidate(publish)) { merchantEditorRender(); event.stopImmediatePropagation(); return; }
  merchantEditorFeedback = {type:'good',text:publish ? (merchantEditorMode() === 'edit' ? 'تم حفظ التعديلات. القطعة جاهزة للمراجعة والنشر.' : 'تم حفظ القطعة كمسودة جاهزة للنشر.') : 'انحفظت المسودة محليًا. فيك ترجع تكملها بأي وقت.'};
  merchantEditorDraft.saved = true;
  merchantEditorRender();
  event.stopImmediatePropagation();
}, true);
